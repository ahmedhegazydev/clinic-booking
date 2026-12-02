// Shapes returned by the API (see api/src/catalog/catalog.types.ts).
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
  workingHours: { weekday: string; from: string; to: string }[];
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

export type Slot = { startsAt: string; endsAt: string; available: boolean };

export type Appointment = {
  id: number;
  doctorId: string;
  doctorName: string;
  specialtyName: string;
  clinicName: string;
  clinicAddress: string;
  fee: number;
  startsAt: string;
  endsAt: string;
  status: 'BOOKED' | 'CANCELLED';
  cancelledAt: string | null;
};

export type User = { id: number; name: string; phone: string };
export type Session = { token: string; user: User };
