// Reads and checks the environment once at startup, so a missing secret fails fast.
function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}`);
  return value;
}

export function loadConfig() {
  return {
    port: Number(process.env.PORT ?? 3100),
    jwtSecret: required('JWT_SECRET'),
    cmsUrl: required('CMS_URL').replace(/\/$/, ''),
    cmsApiToken: process.env.CMS_API_TOKEN || undefined,
    cmsWebhookSecret: required('CMS_WEBHOOK_SECRET'),
    cmsCacheTtlMs: Number(process.env.CMS_CACHE_TTL_SECONDS ?? 300) * 1000,
    timeZone: process.env.CLINIC_TIME_ZONE ?? 'Africa/Cairo',
    corsOrigins: (process.env.CORS_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean),
  };
}

export type AppConfig = ReturnType<typeof loadConfig>;
export const APP_CONFIG = Symbol('APP_CONFIG');
