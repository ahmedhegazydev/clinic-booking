import type { Core } from '@strapi/strapi';
import { seed } from './seed';

// Content the mobile app reads (through the API). It is a public catalog, so anyone may read it;
// only admins can change it, from the Strapi admin panel.
const PUBLIC_READ = ['specialty', 'clinic', 'doctor', 'article'];

async function allowPublicRead(strapi: Core.Strapi) {
  const role = await strapi.db
    .query('plugin::users-permissions.role')
    .findOne({ where: { type: 'public' } });
  if (!role) return;
  for (const name of PUBLIC_READ) {
    for (const verb of ['find', 'findOne']) {
      const action = `api::${name}.${name}.${verb}`;
      const exists = await strapi.db
        .query('plugin::users-permissions.permission')
        .findOne({ where: { action, role: role.id } });
      if (!exists) {
        await strapi.db
          .query('plugin::users-permissions.permission')
          .create({ data: { action, role: role.id } });
      }
    }
  }
}

// Tells the API to drop its cache whenever an editor changes catalog content,
// so the app shows the change right away instead of after the cache expires.
function notifyApiOnChange(strapi: Core.Strapi) {
  const url = process.env.API_WEBHOOK_URL;
  const secret = process.env.API_WEBHOOK_SECRET;
  if (!url || !secret) {
    strapi.log.warn('API_WEBHOOK_URL / API_WEBHOOK_SECRET not set: the API will rely on its cache TTL.');
    return;
  }
  const watched = new Set(PUBLIC_READ.map((name) => `api::${name}.${name}`));
  const writes = new Set(['create', 'update', 'delete', 'publish', 'unpublish', 'discardDraft']);

  strapi.documents.use(async (context, next) => {
    const result = await next();
    if (watched.has(context.uid) && writes.has(context.action)) {
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-webhook-secret': secret },
        body: JSON.stringify({ model: context.uid.split('.').pop(), action: context.action }),
      }).catch((error) => strapi.log.warn(`Could not notify the API: ${error.message}`));
    }
    return result;
  });
}

export default {
  register({ strapi }: { strapi: Core.Strapi }) {
    notifyApiOnChange(strapi);
  },

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await allowPublicRead(strapi);
    await seed(strapi);
  },
};
