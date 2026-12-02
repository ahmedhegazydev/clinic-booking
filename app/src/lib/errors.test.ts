import { errorText } from './errors';

describe('errorText', () => {
  it('translates known API messages to Arabic', () => {
    expect(errorText({ status: 409, data: { message: 'This slot is no longer available' } })).toBe(
      'الميعاد ده اتحجز حالًا، اختار ميعاد تاني',
    );
    expect(errorText({ status: 400, data: { message: ['phone must be an Egyptian mobile number'] } })).toBe(
      'اكتب رقم موبايل مصري صحيح (11 رقم)',
    );
  });

  it('explains network failures and rate limiting', () => {
    expect(errorText({ status: 'FETCH_ERROR' })).toContain('مفيش اتصال');
    expect(errorText({ status: 429 })).toContain('محاولات كتير');
  });

  it('falls back to a generic message', () => {
    expect(errorText({ status: 500, data: { message: 'Internal server error' } })).toBe('حصلت مشكلة، حاول تاني');
    expect(errorText(undefined)).toBe('حصلت مشكلة، حاول تاني');
  });
});
