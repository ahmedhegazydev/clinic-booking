import { DateTime } from 'luxon';
import type { WorkingHours } from '../catalog/catalog.types.js';

export type Slot = { startsAt: string; endsAt: string; available: boolean };

export type SlotInput = {
  date: string; // YYYY-MM-DD in the clinic's time zone
  workingHours: WorkingHours[];
  slotMinutes: number;
  timeZone: string;
  now: Date;
  booked: Set<string>; // ISO start times already taken
};

// A slot must start at least this long from now, so the clinic has time to prepare.
export const MIN_LEAD_MINUTES = 30;
// Patients can book up to this many days ahead.
export const BOOKING_WINDOW_DAYS = 30;

// Splits the doctor's working hours on that date into fixed-length slots.
// Pure function: everything it depends on (including "now") is passed in, so it is easy to test.
export function buildSlots({ date, workingHours, slotMinutes, timeZone, now, booked }: SlotInput): Slot[] {
  const day = DateTime.fromISO(date, { zone: timeZone });
  if (!day.isValid) return [];
  const weekday = day.setLocale('en').weekdayLong!.toLowerCase();
  const earliest = DateTime.fromJSDate(now).plus({ minutes: MIN_LEAD_MINUTES });

  const slots: Slot[] = [];
  for (const shift of workingHours.filter((hours) => hours.weekday === weekday)) {
    const shiftEnd = atTime(day, shift.to);
    for (let start = atTime(day, shift.from); start.plus({ minutes: slotMinutes }) <= shiftEnd; start = start.plus({ minutes: slotMinutes })) {
      const startsAt = start.toUTC().toISO()!;
      slots.push({
        startsAt,
        endsAt: start.plus({ minutes: slotMinutes }).toUTC().toISO()!,
        available: start >= earliest && !booked.has(startsAt),
      });
    }
  }
  return slots.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

// Is the date inside [today, today + BOOKING_WINDOW_DAYS] in the clinic's time zone?
export function isBookableDate(date: string, timeZone: string, now: Date) {
  const day = DateTime.fromISO(date, { zone: timeZone }).startOf('day');
  const today = DateTime.fromJSDate(now, { zone: timeZone }).startOf('day');
  return day.isValid && day >= today && day <= today.plus({ days: BOOKING_WINDOW_DAYS });
}

export function localDate(instant: Date, timeZone: string) {
  return DateTime.fromJSDate(instant, { zone: timeZone }).toISODate()!;
}

function atTime(day: DateTime, hhmm: string) {
  const [hour, minute] = hhmm.split(':').map(Number);
  return day.set({ hour, minute, second: 0, millisecond: 0 });
}
