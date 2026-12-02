import { Controller, Headers, HttpCode, Inject, Post, UnauthorizedException } from '@nestjs/common';
import { ApiExcludeController } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { timingSafeEqual } from 'node:crypto';
import { APP_CONFIG, type AppConfig } from '../config.js';
import { CmsClient } from './cms.client.js';

// Strapi calls this after editors change catalog content (see cms/src/index.ts).
@ApiExcludeController()
@SkipThrottle()
@Controller('cms')
export class CmsWebhookController {
  constructor(
    private readonly cms: CmsClient,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Post('webhook')
  @HttpCode(204)
  receive(@Headers('x-webhook-secret') secret?: string) {
    if (!secret || !safeEqual(secret, this.config.cmsWebhookSecret)) throw new UnauthorizedException();
    this.cms.invalidate();
  }
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
