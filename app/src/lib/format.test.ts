import { isoDateIn, isUpcoming, upcomingDays } from './format';

describe('isoDateIn', () => {
  it('returns the calendar date in the clinic time zone, not UTC', () => {
    // 23:30 UTC on Dec 1 is already 01:30 on Dec 2 in Cairo.
    expect(isoDateIn(new Date('2026-12-01T23:30:00Z'))).toBe('2026-12-02');
    expect(isoDateIn(new Date('2026-12-01T20:00:00Z'))).toBe('2026-12-01');
  });
});

describe('upcomingDays', () => {
  it('starts with today and tomorrow and lists consecutive dates', () => {
    const days = upcomingDays(new Date('2026-12-30T10:00:00Z'), 4);
    expect(days.map((day) => day.date)).toEqual(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect(days[0].weekday).toBe('اليوم');
    expect(days[1].weekday).toBe('غدًا');
  });
});

describe('isUpcoming', () => {
  const now = new Date('2026-12-01T10:00:00Z');
  it('is true only for booked appointments in the future', () => {
    expect(isUpcoming({ status: 'BOOKED', startsAt: '2026-12-02T10:00:00Z' }, now)).toBe(true);
    expect(isUpcoming({ status: 'CANCELLED', startsAt: '2026-12-02T10:00:00Z' }, now)).toBe(false);
    expect(isUpcoming({ status: 'BOOKED', startsAt: '2026-11-30T10:00:00Z' }, now)).toBe(false);
  });
});
