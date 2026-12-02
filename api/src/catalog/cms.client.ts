import { Inject, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../config.js';
import type { Article, ArticleSummary, Clinic, Doctor, Specialty, WorkingHours } from './catalog.types.js';

type StrapiMedia = { url: string } | null | undefined;
type StrapiSpecialty = { slug: string; name: string; icon?: string | null };
type StrapiDoctor = {
  documentId: string;
  name: string;
  title: string;
  bio?: string | null;
  photo?: StrapiMedia;
  fee: string | number;
  slotMinutes: number;
  specialty?: StrapiSpecialty | null;
  clinic?: (Clinic & { lat?: string | number | null; lng?: string | number | null }) | null;
  workingHours?: WorkingHours[];
};
type StrapiArticle = {
  slug: string;
  title: string;
  summary: string;
  body: string;
  cover?: StrapiMedia;
  specialty?: StrapiSpecialty | null;
  publishedAt: string;
};

type CacheEntry = { expiresAt: number; value: Promise<unknown> };

// Reads the catalog from Strapi's REST API and keeps it in memory.
// - Each Strapi query is cached for CMS_CACHE_TTL_SECONDS, and concurrent callers share one request.
// - Strapi calls the API's webhook on every content change, which clears the cache (see CmsWebhookController).
// - If Strapi is down, the last good copy is served instead of failing.
@Injectable()
export class CmsClient {
  private readonly logger = new Logger(CmsClient.name);
  private readonly cache = new Map<string, CacheEntry>();
  private readonly lastGood = new Map<string, unknown>();

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  async specialties(): Promise<Specialty[]> {
    const rows = await this.get<StrapiSpecialty[]>('/api/specialties?sort=name&pagination[pageSize]=100');
    return rows.map(toSpecialty);
  }

  async doctors(): Promise<Doctor[]> {
    const rows = await this.get<StrapiDoctor[]>(
      '/api/doctors?populate[specialty]=true&populate[clinic]=true&populate[workingHours]=true&populate[photo]=true&sort=name&pagination[pageSize]=100',
    );
    return rows.map((row) => this.toDoctor(row));
  }

  async doctor(id: string): Promise<Doctor | null> {
    return (await this.doctors()).find((doctor) => doctor.id === id) ?? null;
  }

  async articles(): Promise<ArticleSummary[]> {
    const rows = await this.get<StrapiArticle[]>(
      '/api/articles?populate[specialty]=true&populate[cover]=true&sort=publishedAt:desc&pagination[pageSize]=50',
    );
    return rows.map((row) => {
      const { body: _body, ...summary } = this.toArticle(row);
      return summary;
    });
  }

  async article(slug: string): Promise<Article | null> {
    const rows = await this.get<StrapiArticle[]>(
      `/api/articles?filters[slug][$eq]=${encodeURIComponent(slug)}&populate[specialty]=true&populate[cover]=true`,
    );
    return rows[0] ? this.toArticle(rows[0]) : null;
  }

  invalidate() {
    this.cache.clear();
  }

  private get<T>(path: string): Promise<T> {
    const hit = this.cache.get(path);
    if (hit && hit.expiresAt > Date.now()) return hit.value as Promise<T>;

    const value = this.fetchJson<T>(path)
      .then((data) => {
        this.lastGood.set(path, data);
        return data;
      })
      .catch((error: Error) => {
        this.cache.delete(path);
        if (this.lastGood.has(path)) {
          this.logger.warn(`CMS unavailable (${error.message}); serving the last good copy of ${path}`);
          return this.lastGood.get(path) as T;
        }
        throw new ServiceUnavailableException('The catalog is temporarily unavailable');
      });
    this.cache.set(path, { expiresAt: Date.now() + this.config.cmsCacheTtlMs, value });
    return value;
  }

  private async fetchJson<T>(path: string): Promise<T> {
    const response = await fetch(`${this.config.cmsUrl}${path}`, {
      headers: this.config.cmsApiToken ? { Authorization: `Bearer ${this.config.cmsApiToken}` } : {},
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`CMS responded ${response.status}`);
    const body = (await response.json()) as { data: T };
    return body.data;
  }

  private mediaUrl(media: StrapiMedia) {
    if (!media?.url) return null;
    return media.url.startsWith('http') ? media.url : `${this.config.cmsUrl}${media.url}`;
  }

  private toDoctor(row: StrapiDoctor): Doctor {
    const clinic = row.clinic
      ? {
          name: row.clinic.name,
          area: row.clinic.area,
          address: row.clinic.address,
          phone: row.clinic.phone ?? null,
          lat: row.clinic.lat == null ? null : Number(row.clinic.lat),
          lng: row.clinic.lng == null ? null : Number(row.clinic.lng),
        }
      : null;
    return {
      id: row.documentId,
      name: row.name,
      title: row.title,
      bio: row.bio ?? null,
      photoUrl: this.mediaUrl(row.photo),
      fee: Number(row.fee),
      slotMinutes: row.slotMinutes,
      specialty: row.specialty ? toSpecialty(row.specialty) : null,
      clinic,
      workingHours: (row.workingHours ?? []).map(({ weekday, from, to }) => ({ weekday, from, to })),
    };
  }

  private toArticle(row: StrapiArticle): Article {
    return {
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      body: row.body,
      coverUrl: this.mediaUrl(row.cover),
      specialty: row.specialty ? toSpecialty(row.specialty) : null,
      publishedAt: row.publishedAt,
    };
  }
}

const toSpecialty = ({ slug, name, icon }: StrapiSpecialty): Specialty => ({ slug, name, icon: icon ?? null });
