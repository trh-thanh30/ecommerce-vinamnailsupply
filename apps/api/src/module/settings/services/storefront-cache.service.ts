import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { customer_tier } from '@prisma/client';
import type { StorefrontHomepageData } from '@repo/shared/core';
import { storefrontConfig } from 'app/config';
import { RedisService } from 'app/database/redis/redis.service';
import {
  STOREFRONT_HOMEPAGE_CACHE_PREFIX,
  STOREFRONT_HOMEPAGE_CACHE_TTL_SECONDS,
} from '../constants/storefront-setting.constants';

@Injectable()
export class StorefrontCacheService {
  private readonly logger = new Logger(StorefrontCacheService.name);

  constructor(
    private readonly redisService: RedisService,
    @Inject(storefrontConfig.KEY)
    private readonly config: ConfigType<typeof storefrontConfig>,
  ) {}

  async getHomepage(
    tier?: customer_tier,
  ): Promise<StorefrontHomepageData | null> {
    try {
      const cached = await this.redisService.get(this.getHomepageKey(tier));
      return cached ? (JSON.parse(cached) as StorefrontHomepageData) : null;
    } catch (error) {
      this.logger.warn(
        `Unable to read storefront homepage cache: ${this.errorMessage(error)}`,
      );
      return null;
    }
  }

  async setHomepage(
    data: StorefrontHomepageData,
    tier?: customer_tier,
  ): Promise<void> {
    try {
      await this.redisService.set(
        this.getHomepageKey(tier),
        JSON.stringify(data),
        STOREFRONT_HOMEPAGE_CACHE_TTL_SECONDS,
      );
    } catch (error) {
      this.logger.warn(
        `Unable to write storefront homepage cache: ${this.errorMessage(error)}`,
      );
    }
  }

  async invalidate(): Promise<void> {
    await this.clearHomepage();

    const storefrontUrl = this.config.internalUrl?.replace(/\/$/, '');
    const secret = this.config.revalidationSecret;
    if (!storefrontUrl || !secret) {
      this.logger.warn(
        'Storefront cache revalidation skipped because STOREFRONT_INTERNAL_URL/FRONTEND_URL or its secret is not configured',
      );
      return;
    }

    try {
      const response = await fetch(
        `${storefrontUrl}/api/revalidate/storefront-setting`,
        {
          method: 'POST',
          headers: { 'x-storefront-revalidation-secret': secret },
          signal: AbortSignal.timeout(3000),
        },
      );
      if (!response.ok) {
        throw new Error(`Storefront responded with HTTP ${response.status}`);
      }
    } catch (error) {
      this.logger.warn(
        `Unable to revalidate storefront settings cache: ${this.errorMessage(error)}`,
      );
    }
  }

  private getHomepageKey(tier?: customer_tier): string {
    return `${STOREFRONT_HOMEPAGE_CACHE_PREFIX}:${tier ?? 'guest'}`;
  }

  private async clearHomepage(): Promise<void> {
    const keys = [
      this.getHomepageKey(),
      ...Object.values(customer_tier).map((tier) => this.getHomepageKey(tier)),
    ];
    try {
      await Promise.all(keys.map((key) => this.redisService.del(key)));
    } catch (error) {
      this.logger.warn(
        `Unable to clear storefront homepage cache: ${this.errorMessage(error)}`,
      );
    }
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
