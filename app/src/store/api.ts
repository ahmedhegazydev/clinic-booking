import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { API_URL } from '../config';
import type { Appointment, Article, ArticleSummary, Doctor, Session, Slot, Specialty } from '../types';
import type { RootState } from '.';

// One RTK Query API for the whole app. Tags tie reads to writes:
// booking or cancelling invalidates "Appointments" and that doctor's "Slots", so those screens refetch.
export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({
    baseUrl: API_URL,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as RootState).session.session?.token;
      if (token) headers.set('Authorization', `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: ['Appointments', 'Slots'],
  endpoints: (build) => ({
    specialties: build.query<Specialty[], void>({ query: () => '/specialties' }),
    doctors: build.query<Doctor[], { specialty?: string; q?: string }>({
      query: ({ specialty, q }) => ({ url: '/doctors', params: { ...(specialty && { specialty }), ...(q && { q }) } }),
    }),
    doctor: build.query<Doctor, string>({ query: (id) => `/doctors/${id}` }),
    slots: build.query<Slot[], { doctorId: string; date: string }>({
      query: ({ doctorId, date }) => ({ url: `/doctors/${doctorId}/slots`, params: { date } }),
      providesTags: (_result, _error, { doctorId }) => [{ type: 'Slots', id: doctorId }],
    }),
    articles: build.query<ArticleSummary[], void>({ query: () => '/articles' }),
    article: build.query<Article, string>({ query: (slug) => `/articles/${slug}` }),

    login: build.mutation<Session, { phone: string; password: string }>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),
    register: build.mutation<Session, { name: string; phone: string; password: string }>({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
    }),

    myAppointments: build.query<Appointment[], void>({
      query: () => '/appointments/me',
      providesTags: ['Appointments'],
    }),
    book: build.mutation<Appointment, { doctorId: string; startsAt: string }>({
      query: (body) => ({ url: '/appointments', method: 'POST', body }),
      invalidatesTags: (_result, _error, { doctorId }) => ['Appointments', { type: 'Slots', id: doctorId }],
    }),
    cancel: build.mutation<Appointment, number>({
      query: (id) => ({ url: `/appointments/${id}/cancel`, method: 'POST' }),
      invalidatesTags: (result) => ['Appointments', ...(result ? [{ type: 'Slots' as const, id: result.doctorId }] : [])],
    }),
  }),
});

export const {
  useSpecialtiesQuery,
  useDoctorsQuery,
  useDoctorQuery,
  useSlotsQuery,
  useArticlesQuery,
  useArticleQuery,
  useLoginMutation,
  useRegisterMutation,
  useMyAppointmentsQuery,
  useBookMutation,
  useCancelMutation,
} = api;
