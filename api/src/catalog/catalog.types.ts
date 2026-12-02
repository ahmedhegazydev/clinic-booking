// What the API returns for catalog content. Strapi's raw shapes stay inside CmsClient.
export type Weekday = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

export type WorkingHours = { weekday: Weekday; from: string; to: string };

export type Specialty = { slug: string; name: string; icon: string | null };

export type Clinic = {
  name: string;
  area: string;
  address: string;
  phone: string | null;
  lat: number | null;
  lng: number | null;
};

export type Doctor = {
  id: string;
  name: string;
  title: string;
  bio: string | null;
  photoUrl: string | null;
  fee: number;
  slotMinutes: number;
  specialty: Specialty | null;
  clinic: Clinic | null;
  workingHours: WorkingHours[];
};

export type ArticleSummary = {
  slug: string;
  title: string;
  summary: string;
  coverUrl: string | null;
  specialty: Specialty | null;
  publishedAt: string;
};

export type Article = ArticleSummary & { body: string };
