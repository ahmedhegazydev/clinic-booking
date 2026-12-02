// The API answers in English; the app is Arabic. Known messages get a translation.
const ARABIC: [RegExp, string][] = [
  [/already registered/i, 'رقم الموبايل ده مسجّل قبل كده'],
  [/wrong phone number or password/i, 'رقم الموبايل أو كلمة السر غلط'],
  [/egyptian mobile/i, 'اكتب رقم موبايل مصري صحيح (11 رقم)'],
  [/password must be longer|password.*8/i, 'كلمة السر لازم تكون 8 حروف أو أكتر'],
  [/no longer available/i, 'الميعاد ده اتحجز حالًا، اختار ميعاد تاني'],
  [/upcoming appointment with this doctor/i, 'عندك ميعاد قادم مع نفس الدكتور'],
  [/another appointment at this time/i, 'عندك ميعاد تاني في نفس الوقت'],
  [/at most \d+ upcoming/i, 'وصلت للحد الأقصى من المواعيد القادمة (3)'],
  [/cancelled up to/i, 'الإلغاء متاح لحد ساعتين قبل الميعاد'],
  [/temporarily unavailable/i, 'البيانات مش متاحة دلوقتي، حاول تاني بعد شوية'],
  [/too many requests/i, 'محاولات كتير، استنى دقيقة وحاول تاني'],
];

type ApiError = { status?: number | string; data?: { message?: string | string[] } };

export function errorText(error: unknown): string {
  const { status, data } = (error ?? {}) as ApiError;
  if (status === 'FETCH_ERROR') return 'مفيش اتصال بالسيرفر. اتأكد من الإنترنت وحاول تاني';
  if (status === 429) return 'محاولات كتير، استنى دقيقة وحاول تاني';
  const raw = Array.isArray(data?.message) ? data.message.join(' ') : (data?.message ?? '');
  const match = ARABIC.find(([pattern]) => pattern.test(raw));
  return match ? match[1] : 'حصلت مشكلة، حاول تاني';
}
