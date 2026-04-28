import { HttpService } from '@nestjs/axios';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { clientConfig } from 'app/config';
import { firstValueFrom } from 'rxjs';

export interface AddressSearchResult {
  display_name: string;
  address_line1: string;
  address_line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
}

interface NominatimAddress {
  house_number?: string;
  road?: string;
  pedestrian?: string;
  footway?: string;
  path?: string;
  residential?: string;
  suburb?: string;
  neighbourhood?: string;
  village?: string;
  town?: string;
  city?: string;
  county?: string;
  state?: string;
  postcode?: string;
  country_code?: string;
}

interface NominatimSearchItem {
  display_name: string;
  class?: string;
  type?: string;
  address?: NominatimAddress;
}

const MIN_ADDRESS_QUERY_LENGTH = 1;
const ADDRESS_SEARCH_LIMIT = 20;
const UK_COUNTRY_CODE = 'gb';
const UK_POSTCODE_PATTERN = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;

@Injectable()
export class CommonService {
  private readonly logger = new Logger(CommonService.name);

  constructor(
    private readonly httpService: HttpService,
    @Inject(clientConfig.KEY)
    private readonly clientCfg: ConfigType<typeof clientConfig>,
  ) {}

  async search(query: string): Promise<AddressSearchResult[]> {
    const normalizedQuery = this.normalizeQuery(query);
    if (normalizedQuery.length < MIN_ADDRESS_QUERY_LENGTH) return [];

    try {
      const results = await this.searchAddressItems(normalizedQuery);
      return results.map((item) => this.mapNominatimAddress(item));
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Address search failed: ${msg}`);
      return [];
    }
  }

  private async searchAddressItems(
    query: string,
  ): Promise<NominatimSearchItem[]> {
    const primaryResults = (await this.callNominatim(query)).filter((item) =>
      this.isUkAddress(item),
    );
    if (primaryResults.length > 0) return primaryResults;

    if (this.isUkPostcode(query)) {
      return (
        await this.callNominatim(`${this.formatPostcode(query)} london`)
      ).filter((item) => this.isUkAddress(item));
    }

    return [];
  }

  private async callNominatim(query: string): Promise<NominatimSearchItem[]> {
    const { data } = await firstValueFrom(
      this.httpService.get<NominatimSearchItem[]>(
        `${this.clientCfg.nominatimBaseUrl}/search`,
        {
          params: {
            q: query,
            format: 'json',
            addressdetails: 1,
            countrycodes: UK_COUNTRY_CODE,
            limit: ADDRESS_SEARCH_LIMIT,
            dedupe: 1,
            extratags: 1,
          },
          headers: {
            'User-Agent': this.clientCfg.nominatimUserAgent,
          },
        },
      ),
    );

    return data ?? [];
  }

  private isUkAddress(item: NominatimSearchItem): boolean {
    const a = item.address;

    if (!a) return false;

    return (
      a.country_code?.toLowerCase() === 'gb' &&
      Boolean(a.postcode) &&
      (Boolean(this.getStreetName(a)) ||
        Boolean(a.city) ||
        Boolean(a.town) ||
        Boolean(a.village) ||
        Boolean(a.county))
    );
  }

  private mapNominatimAddress(item: NominatimSearchItem): AddressSearchResult {
    const address = item.address ?? {};
    const street = this.getStreetName(address);
    const addressLine1 =
      this.joinAddressParts([address.house_number, street], ' ') || street;
    const city =
      address.city || address.town || address.village || address.county || '';
    const state = address.state || address.county || '';

    return {
      display_name: item.display_name,
      address_line1: addressLine1,
      address_line2: this.joinAddressParts([
        address.neighbourhood,
        address.suburb,
      ]),
      city,
      state,
      postal_code: address.postcode ?? '',
      country: 'GB',
    };
  }

  private getStreetName(address: NominatimAddress): string {
    return (
      address.road ||
      address.pedestrian ||
      address.footway ||
      address.path ||
      address.residential ||
      ''
    );
  }

  private joinAddressParts(
    parts: Array<string | undefined>,
    separator = ', ',
  ): string {
    return parts
      .map((part) => part?.trim())
      .filter((part): part is string => Boolean(part))
      .join(separator);
  }

  private normalizeQuery(value?: string): string {
    return value?.trim() ?? '';
  }

  private isUkPostcode(value: string): boolean {
    return UK_POSTCODE_PATTERN.test(value.trim());
  }

  private formatPostcode(value: string): string {
    const compact = value.replace(/\s+/g, '').toUpperCase();
    if (compact.length <= 3) return compact;
    return `${compact.slice(0, -3)} ${compact.slice(-3)}`;
  }
}
