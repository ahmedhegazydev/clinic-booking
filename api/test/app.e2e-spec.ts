import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import type { Doctor } from '../src/catalog/catalog.types.js';
import { CmsClient } from '../src/catalog/cms.client.js';
import { Clock } from '../src/common/clock.js';
import { APP_CONFIG, type AppConfig } from '../src/config.js';
import { configureApp } from '../src/setup.js';

// Runs the real API against the clinic_test database. Strapi is replaced by a fake catalog
// and time is frozen, so the tests don't depend on a running CMS or on today's date.
const NOW = new Date('2026-12-01T10:00:00Z'); // Tuesday 12:00 in Cairo
const doctor: Doctor = {
  id: 'doc-1',
  name: 'Dr. Test',
  title: 'Internist',
  bio: null,
  photoUrl: null,
  fee: 400,
  slotMinutes: 30,
  specialty: { slug: 'internal-medicine', name: 'Internal medicine', icon: null },
  clinic: { name: 'Clinic', area: 'Nasr City', address: '1 Street', phone: null, lat: null, lng: null },
  workingHours: [
    { weekday: 'tuesday', from: '13:00', to: '15:00' }, // today, from 1 hour after NOW
    { weekday: 'saturday', from: '09:00', to: '11:00' },
  ],
};
const otherDoctor: Doctor = { ...doctor, id: 'doc-2', name: 'Dr. Other' };
const SATURDAY_9 = '2026-12-05T07:00:00.000Z';
const TODAY_13 = '2026-12-01T11:00:00.000Z';

const fakeCms = {
  invalidated: 0,
  doctors: async () => [doctor, otherDoctor],
  doctor: async (id: string) => [doctor, otherDoctor].find((d) => d.id === id) ?? null,
  specialties: async () => [doctor.specialty],
  invalidate() {
    this.invalidated += 1;
  },
};

describe('Clinic booking API (e2e)', () => {
  let app: INestApplication;
  const prisma = new PrismaClient();
  let phoneSeq = 0;

  const register = async () => {
    phoneSeq += 1;
    const phone = `0100000${String(phoneSeq).padStart(4, '0')}`;
    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ name: 'Test patient', phone, password: 'password123' })
      .expect(201);
    return { token: res.body.token as string, phone };
  };
  const book = (token: string, doctorId: string, startsAt: string) =>
    request(app.getHttpServer()).post('/appointments').set('Authorization', `Bearer ${token}`).send({ doctorId, startsAt });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(CmsClient)
      .useValue(fakeCms)
      .overrideProvider(Clock)
      .useValue({ now: () => NOW })
      .compile();
    app = moduleRef.createNestApplication();
    configureApp(app, app.get<AppConfig>(APP_CONFIG));
    await app.init();
  });

  beforeEach(async () => {
    await prisma.appointment.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await app.close();
    await prisma.$disconnect();
  });

  describe('auth', () => {
    it('registers, logs in and returns the profile without the password hash', async () => {
      const { token, phone } = await register();
      const me = await request(app.getHttpServer()).get('/auth/me').set('Authorization', `Bearer ${token}`).expect(200);
      expect(me.body).toEqual({ id: expect.any(Number), name: 'Test patient', phone });

      await request(app.getHttpServer()).post('/auth/login').send({ phone, password: 'password123' }).expect(200);
      await request(app.getHttpServer()).post('/auth/login').send({ phone, password: 'wrong-password' }).expect(401);
    });

    it('rejects a duplicate phone, invalid input and unknown fields', async () => {
      const { phone } = await register();
      await request(app.getHttpServer()).post('/auth/register').send({ name: 'Again', phone, password: 'password123' }).expect(409);
      await request(app.getHttpServer()).post('/auth/register').send({ name: 'X', phone: '12345', password: 'short' }).expect(400);
      await request(app.getHttpServer())
        .post('/auth/register')
        .send({ name: 'Extra', phone: '01099999999', password: 'password123', role: 'admin' })
        .expect(400);
    });

    it('rate-limits sign-in attempts', async () => {
      const limit = process.env.AUTH_RATE_LIMIT;
      process.env.AUTH_RATE_LIMIT = '2';
      try {
        const attempts = [];
        for (let i = 0; i < 3; i += 1) {
          attempts.push((await request(app.getHttpServer()).post('/auth/login').send({ phone: '01011111111', password: 'x' })).status);
        }
        expect(attempts).toContain(429);
      } finally {
        process.env.AUTH_RATE_LIMIT = limit;
      }
    });

    it('protects patient routes', async () => {
      await request(app.getHttpServer()).get('/appointments/me').expect(401);
      await request(app.getHttpServer()).get('/appointments/me').set('Authorization', 'Bearer not-a-token').expect(401);
    });
  });

  describe('slots and booking', () => {
    it('lists slots in clinic time and hides ones that are too soon', async () => {
      const today = await request(app.getHttpServer()).get('/doctors/doc-1/slots?date=2026-12-01').expect(200);
      expect(today.body.map((s: { startsAt: string }) => s.startsAt)).toEqual([
        '2026-12-01T11:00:00.000Z',
        '2026-12-01T11:30:00.000Z',
        '2026-12-01T12:00:00.000Z',
        '2026-12-01T12:30:00.000Z',
      ]);
      await request(app.getHttpServer()).get('/doctors/doc-1/slots?date=2026-11-30').expect(200, []);
      await request(app.getHttpServer()).get('/doctors/doc-1/slots?date=tomorrow').expect(400);
      await request(app.getHttpServer()).get('/doctors/missing/slots?date=2026-12-05').expect(404);
    });

    it('books a slot, copies the doctor details, and marks the slot as taken', async () => {
      const { token } = await register();
      const res = await book(token, 'doc-1', SATURDAY_9).expect(201);
      expect(res.body).toMatchObject({ doctorName: 'Dr. Test', clinicName: 'Clinic', fee: 400, status: 'BOOKED' });
      expect(res.body).not.toHaveProperty('slotKey');

      const slots = await request(app.getHttpServer()).get('/doctors/doc-1/slots?date=2026-12-05').expect(200);
      expect(slots.body[0]).toMatchObject({ startsAt: SATURDAY_9, available: false });
    });

    it('lets only one of two patients win the same slot at the same moment', async () => {
      const [first, second] = await Promise.all([register(), register()]);
      const results = await Promise.all([book(first.token, 'doc-1', SATURDAY_9), book(second.token, 'doc-1', SATURDAY_9)]);
      expect(results.map((r) => r.status).sort((a, b) => a - b)).toEqual([201, 409]);
      expect(await prisma.appointment.count({ where: { status: 'BOOKED' } })).toBe(1);
    });

    it('rejects times that are not slots, and a second visit to the same doctor', async () => {
      const { token } = await register();
      await book(token, 'doc-1', '2026-12-05T07:10:00.000Z').expect(400);
      await book(token, 'doc-1', SATURDAY_9).expect(201);
      await book(token, 'doc-1', '2026-12-05T07:30:00.000Z').expect(409);
      // Same time with another doctor: the patient can't be in two places.
      await book(token, 'doc-2', SATURDAY_9).expect(409);
    });
  });

  describe('cancelling', () => {
    it('cancels and frees the slot for someone else', async () => {
      const first = await register();
      const { body } = await book(first.token, 'doc-1', SATURDAY_9).expect(201);
      const res = await request(app.getHttpServer())
        .post(`/appointments/${body.id}/cancel`)
        .set('Authorization', `Bearer ${first.token}`)
        .expect(200);
      expect(res.body.status).toBe('CANCELLED');

      const second = await register();
      await book(second.token, 'doc-1', SATURDAY_9).expect(201);
    });

    it('refuses to cancel less than 2 hours before the visit', async () => {
      const { token } = await register();
      const { body } = await book(token, 'doc-1', TODAY_13).expect(201); // 1 hour from NOW
      await request(app.getHttpServer()).post(`/appointments/${body.id}/cancel`).set('Authorization', `Bearer ${token}`).expect(409);
    });

    it("does not let a patient see or cancel someone else's appointment", async () => {
      const owner = await register();
      const stranger = await register();
      const { body } = await book(owner.token, 'doc-1', SATURDAY_9).expect(201);
      await request(app.getHttpServer()).post(`/appointments/${body.id}/cancel`).set('Authorization', `Bearer ${stranger.token}`).expect(404);
      const mine = await request(app.getHttpServer()).get('/appointments/me').set('Authorization', `Bearer ${stranger.token}`).expect(200);
      expect(mine.body).toEqual([]);
    });
  });

  describe('CMS webhook', () => {
    it('clears the catalog cache only with the right secret', async () => {
      const before = fakeCms.invalidated;
      await request(app.getHttpServer()).post('/cms/webhook').set('x-webhook-secret', 'wrong').expect(401);
      await request(app.getHttpServer()).post('/cms/webhook').expect(401);
      await request(app.getHttpServer()).post('/cms/webhook').set('x-webhook-secret', process.env.CMS_WEBHOOK_SECRET!).expect(204);
      expect(fakeCms.invalidated).toBe(before + 1);
    });
  });
});
