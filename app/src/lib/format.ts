import { CLINIC_TIME_ZONE } from '../config';

const locale = 'ar-EG';

export const money = (amount: number) => `${amount.toLocaleString(locale)} ج.م`;

export const time = (iso: string) =>
  new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone: CLINIC_TIME_ZONE }).format(new Date(iso));

export const longDate = (iso: string) =>
  new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: CLINIC_TIME_ZONE }).format(
    new Date(iso),
  );

// "YYYY-MM-DD" of an instant in the clinic time zone.
export function isoDateIn(instant: Date, timeZone = CLINIC_TIME_ZONE) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(
    instant,
  );
  const get = (type: string) => parts.find((part) => part.type === type)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

const RELATIVE_DAYS = ['اليوم', 'غدًا'];

// The next `count` days (today first), as YYYY-MM-DD plus short Arabic labels for the date picker.
export function upcomingDays(now: Date, count: number, timeZone = CLINIC_TIME_ZONE) {
  const days = [];
  for (let i = 0; i < count; i += 1) {
    // Noon UTC avoids landing on the wrong day near midnight.
    const date = isoDateIn(new Date(now.getTime() + i * 86_400_000), timeZone);
    const noon = new Date(`${date}T12:00:00Z`);
    days.push({
      date,
      weekday: RELATIVE_DAYS[i] ?? new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(noon),
      day: new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(noon),
    });
  }
  return days;
}

export const isUpcoming = (appointment: { status: string; startsAt: string }, now: Date) =>
  appointment.status === 'BOOKED' && new Date(appointment.startsAt) > now;

// Avatar fallback: first letters of the first two names, without the "د." title.
export const initials = (name: string) =>
  name
    .replace(/^د\.\s*/, '')
    .split(' ')
    .slice(0, 2)
    .map((part) => part[0])
    .join(' ');
