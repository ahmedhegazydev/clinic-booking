import type { Core } from '@strapi/strapi';

// Demo catalog, created once on an empty database. All names are fictional.
const SPECIALTIES = [
  { name: 'باطنة', slug: 'internal-medicine', icon: 'medkit' },
  { name: 'أطفال', slug: 'pediatrics', icon: 'happy' },
  { name: 'أسنان', slug: 'dentistry', icon: 'happy-outline' },
  { name: 'جلدية', slug: 'dermatology', icon: 'color-filter' },
  { name: 'عظام', slug: 'orthopedics', icon: 'body' },
  { name: 'نساء وتوليد', slug: 'obgyn', icon: 'female' },
];

const CLINICS = [
  { key: 'nasr', name: 'عيادات الشفاء', area: 'مدينة نصر', address: '12 شارع عباس العقاد، مدينة نصر', phone: '0222700001', lat: 30.0566, lng: 31.3302 },
  { key: 'maadi', name: 'مركز النخبة الطبي', area: 'المعادي', address: '5 شارع 9، المعادي', phone: '0225200002', lat: 29.9602, lng: 31.2569 },
  { key: 'zayed', name: 'عيادات الواحة', area: 'الشيخ زايد', address: 'المحور المركزي، الشيخ زايد', phone: '0238500003', lat: 30.0444, lng: 30.9821 },
];

type Weekday = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
const WEEKDAYS: Weekday[] = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday'];
const shift = (from: string, to: string, days: Weekday[] = WEEKDAYS) =>
  days.map((weekday) => ({ weekday, from, to }));

const DOCTORS = [
  { name: 'د. سارة محمود', title: 'استشاري الباطنة والسكر', specialty: 'internal-medicine', clinic: 'nasr', fee: 400, slotMinutes: 20, hours: shift('17:00', '21:00') },
  { name: 'د. كريم عادل', title: 'أخصائي طب الأطفال', specialty: 'pediatrics', clinic: 'nasr', fee: 350, slotMinutes: 30, hours: shift('10:00', '14:00', ['saturday', 'monday', 'wednesday']) },
  { name: 'د. منى فاروق', title: 'استشاري طب الأطفال وحديثي الولادة', specialty: 'pediatrics', clinic: 'maadi', fee: 500, slotMinutes: 30, hours: shift('16:00', '20:00') },
  { name: 'د. يوسف الشريف', title: 'أخصائي تجميل وتقويم الأسنان', specialty: 'dentistry', clinic: 'maadi', fee: 300, slotMinutes: 45, hours: shift('12:00', '18:00', ['saturday', 'sunday', 'tuesday', 'thursday']) },
  { name: 'د. ليلى حسن', title: 'استشاري الأمراض الجلدية والليزر', specialty: 'dermatology', clinic: 'zayed', fee: 450, slotMinutes: 20, hours: shift('18:00', '22:00') },
  { name: 'د. عمر نبيل', title: 'استشاري جراحة العظام والمفاصل', specialty: 'orthopedics', clinic: 'zayed', fee: 550, slotMinutes: 30, hours: shift('15:00', '19:00', ['saturday', 'monday', 'wednesday']) },
  { name: 'د. هالة سمير', title: 'استشاري النساء والتوليد', specialty: 'obgyn', clinic: 'nasr', fee: 500, slotMinutes: 30, hours: shift('11:00', '15:00') },
  { name: 'د. أحمد رمزي', title: 'أخصائي الباطنة والجهاز الهضمي', specialty: 'internal-medicine', clinic: 'maadi', fee: 350, slotMinutes: 20, hours: shift('09:00', '13:00', ['saturday', 'sunday', 'monday', 'tuesday', 'wednesday', 'thursday']) },
];

const ARTICLES = [
  {
    title: 'متى تحتاج لزيارة طبيب الباطنة؟',
    slug: 'when-to-see-internist',
    summary: 'علامات بسيطة تقول إن الوقت حان لفحص شامل عند طبيب الباطنة.',
    body: 'الإرهاق المستمر، فقدان الوزن بدون سبب، العطش الزائد، أو ارتفاع الضغط في القياسات المنزلية؛ كلها أسباب كافية لزيارة طبيب الباطنة.\n\n**نصيحة:** احمل معك آخر التحاليل وقائمة بالأدوية التي تتناولها.',
    specialty: 'internal-medicine',
  },
  {
    title: 'حرارة الأطفال: متى تقلق؟',
    slug: 'fever-in-children',
    summary: 'الحرارة دفاع طبيعي للجسم، لكن هناك حالات تستدعي الطبيب فورًا.',
    body: 'راجع الطبيب فورًا إذا كان عمر الطفل أقل من 3 أشهر وحرارته 38 أو أكثر، أو إذا استمرت الحرارة أكثر من 3 أيام، أو صاحبها خمول شديد أو صعوبة في التنفس.',
    specialty: 'pediatrics',
  },
  {
    title: '5 عادات يومية لأسنان صحية',
    slug: 'healthy-teeth-habits',
    summary: 'خطوات بسيطة تحمي أسنانك وتوفر عليك زيارات كثيرة.',
    body: '1. التنظيف مرتين يوميًا لمدة دقيقتين.\n2. خيط الأسنان مرة يوميًا.\n3. تقليل السكريات بين الوجبات.\n4. شرب الماء بعد الأكل.\n5. زيارة طبيب الأسنان كل 6 أشهر.',
    specialty: 'dentistry',
  },
];

export async function seed(strapi: Core.Strapi) {
  if (process.env.SEED_DEMO_DATA === 'false') return;
  const existing = await strapi.documents('api::specialty.specialty').count({});
  if (existing > 0) return;

  strapi.log.info('Seeding demo catalog…');
  const specialtyIds: Record<string, string> = {};
  for (const specialty of SPECIALTIES) {
    const doc = await strapi.documents('api::specialty.specialty').create({ data: specialty });
    specialtyIds[specialty.slug] = doc.documentId;
  }

  const clinicIds: Record<string, string> = {};
  for (const { key, ...clinic } of CLINICS) {
    const doc = await strapi.documents('api::clinic.clinic').create({ data: clinic });
    clinicIds[key] = doc.documentId;
  }

  for (const { specialty, clinic, hours, ...doctor } of DOCTORS) {
    await strapi.documents('api::doctor.doctor').create({
      data: {
        ...doctor,
        bio: `${doctor.title}. خبرة طويلة في التشخيص والمتابعة، ويحرص على شرح الحالة والعلاج بوضوح.`,
        specialty: specialtyIds[specialty],
        clinic: clinicIds[clinic],
        workingHours: hours,
      },
      status: 'published',
    });
  }

  for (const { specialty, ...article } of ARTICLES) {
    await strapi.documents('api::article.article').create({
      data: { ...article, specialty: specialtyIds[specialty] },
      status: 'published',
    });
  }
  strapi.log.info('Demo catalog ready.');
}
