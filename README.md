# Clinic Booking

A doctor-appointment app: patients find a doctor, see free times, book, and get a reminder an hour before the visit. Clinic staff manage doctors, schedules and health articles without touching code.

**Three parts:**
- **CMS (Strapi 5):** staff edit specialties, clinics, doctors, working hours and articles.
- **API (NestJS 12):** patient accounts, available slots, booking and cancelling. Reads the catalog from Strapi and caches it.
- **Mobile app (Ionic React + Capacitor 9):** one codebase for Android, iOS and the web. Arabic, right-to-left.

```
Strapi (content)  ──REST──▶  NestJS API  ◀──REST──  Capacitor app
     │  webhook on change ──▶ (clears cache)
     └──────── PostgreSQL ────────┘
```

## Features

**Patients**
- Browse specialties and health articles; search doctors by name, title or area.
- Doctor page: clinic, fee, visit length, and free times for the next 14 days.
- Book a slot. Sign-in is asked only when booking.
- My appointments: upcoming and past, with cancel.
- A local notification one hour before each visit. It is cancelled if the visit is cancelled.

**Booking rules** (enforced by the API)
- Slots come from the doctor's working hours in Strapi, split by visit length, in Cairo time.
- A slot must start at least 30 minutes from now; booking is open up to 30 days ahead.
- A slot can be booked only once, even when two patients press "Book" at the same moment: a unique index in the database lets only one win.
- One upcoming visit per doctor, no two visits at the same time, and at most 3 upcoming visits per patient.
- Cancelling is allowed until 2 hours before the visit; it frees the slot for others.
- The doctor's name, clinic and fee are copied into the booking, so later CMS edits don't change it.

**Staff (Strapi admin)**
- Specialties, clinics, doctors (photo, fee, visit length, several shifts per day), articles in Markdown.
- Draft and publish for doctors and articles: nothing shows in the app until it is published.
- Every change reaches the app right away: Strapi calls the API's webhook, which clears its cache.

## Tech stack

| Part | Tools |
|---|---|
| CMS | Strapi 5, TypeScript, PostgreSQL |
| API | NestJS 12, TypeScript, Prisma 6, PostgreSQL 17, JWT, class-validator, Swagger, Throttler, Helmet, Luxon |
| App | Ionic React 9, Capacitor 9, React 19, Redux Toolkit + RTK Query, React Router 6 |
| Native | Local Notifications, secure storage (iOS Keychain / Android Keystore) |
| Tests | Vitest + Supertest (API against a real database), Vitest + Testing Library (app) |
| DevOps | Docker Compose, multi-stage Dockerfiles |

```
cms/   Strapi: content types, seed data, webhook to the API
api/   NestJS: auth, catalog (cached Strapi client), appointments, Prisma schema
app/   Ionic React + Capacitor: Android and iOS projects in app/android and app/ios
```

## Run it locally

Requirements: Docker, Node 22 (API and CMS) and Node 24 (Capacitor CLI), Android Studio and/or Xcode for the native apps.

**1. Database**

```bash
docker compose up -d db
```

**2. CMS**

```bash
cd cms
cp .env.example .env        # fill in the Strapi secrets (any long random strings)
npm install
npm run develop             # http://localhost:1337/admin
```

On first start it creates the demo catalog (6 specialties, 3 clinics, 8 doctors, 3 articles; all names are fictional) and lets the public role read it. Create your admin user at `/admin`.

**3. API**

```bash
cd api
cp .env.example .env        # CMS_WEBHOOK_SECRET must equal API_WEBHOOK_SECRET in cms/.env
npm install
npm run db:migrate
npm run start:dev           # http://localhost:3100, API docs at /docs
```

**4. App**

```bash
cd app
npm install
npm run dev                 # browser: http://localhost:5175

# Native (Capacitor needs Node 24)
npm run build && npx cap sync
npx cap open android        # or: npx cap open ios
```

The Android emulator reaches the API at `http://10.0.2.2:3100`, the iOS simulator at `http://localhost:3100`. For a real phone, set `VITE_API_URL` in `app/.env` to your computer's IP address.

**Everything in Docker:** `docker compose up --build` starts the database, Strapi and the API (migrations run on start).

## Tests

```bash
cd api && npm test          # unit tests: slot building, time zones, booking window
cd api && npm run test:e2e  # API tests on the clinic_test database: auth, rate limit, slots, concurrent booking, cancel rules, webhook
cd app && npm test          # date helpers, Arabic error messages, safe Markdown rendering
```

The e2e tests replace Strapi with a fake catalog and freeze the clock, so they don't depend on a running CMS or on today's date.

## Security notes

- Passwords are hashed with bcrypt. Sign-in and sign-up are limited to 10 attempts per minute per client.
- The same error is returned for an unknown phone and a wrong password, so the API doesn't reveal who is registered.
- Requests with unknown fields are rejected, so nobody can set fields such as a role.
- The app keeps its token in the iOS Keychain / Android Keystore.
- Patients can only see and cancel their own appointments.
- The CMS webhook is checked with a shared secret (constant-time comparison).
- Article Markdown is rendered as React elements, never as raw HTML, so CMS content can't run scripts in the app.
- Strapi's public role can only read the catalog; editing needs an admin login.

## Limits of this first version

- Payment is at the clinic; online payment isn't included.
- Reminders are local notifications. Push notifications (for example when a clinic cancels) need FCM/APNs.
- Local development uses plain http between the app and the API. Production must use https and remove the cleartext settings in `app/capacitor.config.ts`.
- The API caches the catalog in memory. With several API instances, move the cache to Redis.
