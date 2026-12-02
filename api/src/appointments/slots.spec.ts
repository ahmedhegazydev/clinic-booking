import { buildSlots, isBookableDate, localDate } from './slots.js';

const ZONE = 'Africa/Cairo'; // UTC+2 in December
const base = {
  workingHours: [{ weekday: 'saturday' as const, from: '09:00', to: '10:00' }],
  slotMinutes: 20,
  timeZone: ZONE,
  booked: new Set<string>(),
};

describe('buildSlots', () => {
  const now = new Date('2026-12-01T10:00:00Z');

  it('splits a shift into slots in clinic local time', () => {
    const slots = buildSlots({ ...base, date: '2026-12-05', now });
    expect(slots.map((slot) => slot.startsAt)).toEqual([
      '2026-12-05T07:00:00.000Z',
      '2026-12-05T07:20:00.000Z',
      '2026-12-05T07:40:00.000Z',
    ]);
    expect(slots.every((slot) => slot.available)).toBe(true);
  });

  it('returns nothing on days the doctor does not work', () => {
    expect(buildSlots({ ...base, date: '2026-12-06', now })).toEqual([]);
  });

  it('drops a last slot that would run past the end of the shift', () => {
    const slots = buildSlots({ ...base, slotMinutes: 25, date: '2026-12-05', now });
    expect(slots).toHaveLength(2); // 09:00, 09:25 (09:50 would end at 10:15)
  });

  it('marks booked slots and slots too close to now as unavailable', () => {
    const slots = buildSlots({
      ...base,
      date: '2026-12-05',
      now: new Date('2026-12-05T06:45:00Z'), // 08:45 local: 09:00 is less than 30 minutes away
      booked: new Set(['2026-12-05T07:20:00.000Z']),
    });
    expect(slots.map((slot) => slot.available)).toEqual([false, false, true]);
  });

  it('supports two shifts on the same day', () => {
    const slots = buildSlots({
      ...base,
      workingHours: [...base.workingHours, { weekday: 'saturday', from: '17:00', to: '17:40' }],
      date: '2026-12-05',
      now,
    });
    expect(slots).toHaveLength(5);
  });
});

describe('isBookableDate', () => {
  const now = new Date('2026-12-01T22:30:00Z'); // 00:30 on Dec 2 in Cairo

  it('uses the clinic time zone for "today"', () => {
    expect(isBookableDate('2026-12-01', ZONE, now)).toBe(false);
    expect(isBookableDate('2026-12-02', ZONE, now)).toBe(true);
    expect(localDate(now, ZONE)).toBe('2026-12-02');
  });

  it('limits booking to 30 days ahead', () => {
    expect(isBookableDate('2027-01-01', ZONE, now)).toBe(true);
    expect(isBookableDate('2027-01-02', ZONE, now)).toBe(false);
  });
});
