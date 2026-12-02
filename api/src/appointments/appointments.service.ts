import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Appointment, Prisma } from '@prisma/client';
import { CmsClient } from '../catalog/cms.client.js';
import { Clock } from '../common/clock.js';
import { APP_CONFIG, type AppConfig } from '../config.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { buildSlots, isBookableDate, localDate } from './slots.js';

// Cancelling later than this before the visit is not allowed (the slot can't be re-booked in time).
export const CANCEL_BEFORE_HOURS = 2;
// Keeps one account from blocking many slots.
export const MAX_UPCOMING_PER_USER = 3;

@Injectable()
export class AppointmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cms: CmsClient,
    private readonly clock: Clock,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async slots(doctorId: string, date: string) {
    const doctor = await this.cms.doctor(doctorId);
    if (!doctor) throw new NotFoundException('Doctor not found');
    const now = this.clock.now();
    if (!isBookableDate(date, this.config.timeZone, now)) return [];

    const taken = await this.prisma.appointment.findMany({
      where: { doctorId, status: 'BOOKED', startsAt: { gte: dayStart(date), lt: dayEnd(date) } },
      select: { startsAt: true },
    });
    return buildSlots({
      date,
      workingHours: doctor.workingHours,
      slotMinutes: doctor.slotMinutes,
      timeZone: this.config.timeZone,
      now,
      booked: new Set(taken.map((row) => row.startsAt.toISOString())),
    });
  }

  async book(userId: number, doctorId: string, startsAtInput: string) {
    const startsAt = new Date(startsAtInput);
    const doctor = await this.cms.doctor(doctorId);
    if (!doctor) throw new NotFoundException('Doctor not found');

    // The slot must be one the doctor actually offers and still free.
    const slot = (await this.slots(doctorId, localDate(startsAt, this.config.timeZone))).find(
      (candidate) => candidate.startsAt === startsAt.toISOString(),
    );
    if (!slot) throw new BadRequestException('This time is not one of the doctor’s slots');
    if (!slot.available) throw new ConflictException('This slot is no longer available');

    const upcoming = await this.prisma.appointment.findMany({
      where: { userId, status: 'BOOKED', startsAt: { gt: this.clock.now() } },
      select: { doctorId: true, startsAt: true },
    });
    if (upcoming.some((row) => row.doctorId === doctorId)) {
      throw new ConflictException('You already have an upcoming appointment with this doctor');
    }
    if (upcoming.some((row) => row.startsAt.getTime() === startsAt.getTime())) {
      throw new ConflictException('You already have another appointment at this time');
    }
    if (upcoming.length >= MAX_UPCOMING_PER_USER) {
      throw new ConflictException(`You can have at most ${MAX_UPCOMING_PER_USER} upcoming appointments`);
    }

    try {
      return await this.prisma.appointment.create({
        data: {
          userId,
          doctorId,
          doctorName: doctor.name,
          specialtyName: doctor.specialty?.name ?? '',
          clinicName: doctor.clinic?.name ?? '',
          clinicAddress: doctor.clinic?.address ?? '',
          fee: doctor.fee,
          startsAt,
          endsAt: new Date(slot.endsAt),
          slotKey: slotKey(doctorId, startsAt),
        },
      }).then(view);
    } catch (error) {
      // Two patients pressed "Book" on the same slot at the same moment: the UNIQUE index lets only one win.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('This slot is no longer available');
      }
      throw error;
    }
  }

  async mine(userId: number) {
    const rows = await this.prisma.appointment.findMany({ where: { userId }, orderBy: { startsAt: 'desc' } });
    return rows.map(view);
  }

  async cancel(userId: number, id: number) {
    const appointment = await this.prisma.appointment.findFirst({ where: { id, userId } });
    if (!appointment) throw new NotFoundException('Appointment not found');
    if (appointment.status !== 'BOOKED') throw new ConflictException('This appointment is already cancelled');
    const hoursLeft = (appointment.startsAt.getTime() - this.clock.now().getTime()) / 3_600_000;
    if (hoursLeft < CANCEL_BEFORE_HOURS) {
      throw new ConflictException(`Appointments can be cancelled up to ${CANCEL_BEFORE_HOURS} hours before`);
    }
    const updated = await this.prisma.appointment.update({
      where: { id },
      // Clearing slotKey frees the slot for other patients.
      data: { status: 'CANCELLED', cancelledAt: this.clock.now(), slotKey: null },
    });
    return view(updated);
  }
}

const slotKey = (doctorId: string, startsAt: Date) => `${doctorId}@${startsAt.toISOString()}`;

// Wide UTC bounds around the local date (any time zone fits); buildSlots keeps only that day's slots.
const DAY_MS = 86_400_000;
const dayStart = (date: string) => new Date(Date.parse(`${date}T00:00:00Z`) - DAY_MS);
const dayEnd = (date: string) => new Date(Date.parse(`${date}T00:00:00Z`) + 2 * DAY_MS);

const view = ({ slotKey: _key, fee, ...appointment }: Appointment) => ({ ...appointment, fee: Number(fee) });
