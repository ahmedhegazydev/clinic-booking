import { Module } from '@nestjs/common';
import { CatalogController } from './catalog.controller.js';
import { CmsClient } from './cms.client.js';
import { CmsWebhookController } from './cms-webhook.controller.js';

@Module({
  controllers: [CatalogController, CmsWebhookController],
  providers: [CmsClient],
  exports: [CmsClient],
})
export class CatalogModule {}
