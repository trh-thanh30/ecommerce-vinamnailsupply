import { Inject, Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { clientConfig } from 'app/config';
import { type ConfigType } from '@nestjs/config';

export interface PostcodeLookupResult {
  postcode: string;
  admin_district: string;
  region: string | null;
  european_electoral_region: string | null;
  country: string;
}

export interface PostcodeSearchResult {
  postcode: string;
  admin_district: string;
  region: string | null;
  european_electoral_region: string | null;
  country: string;
}

export interface FormattedUkArea {
  postcode: string;
  admin_district: string;
  region: string;
  country: string;
}

interface PostcodeAutocompleteResponse {
  result: string[] | null;
}

interface PostcodeLookupResponse {
  result: PostcodeLookupResult;
}

interface PostcodeSearchResponse {
  result: PostcodeSearchResult[] | null;
}

@Injectable()
export class CommonService {
  private readonly logger = new Logger(CommonService.name);

  constructor(
    private readonly httpService: HttpService,
    @Inject(clientConfig.KEY)
    private readonly clientCfg: ConfigType<typeof clientConfig>,
  ) {}

  async getUkAreas(query: string): Promise<FormattedUkArea[]> {
    if (!query || query.length < 2) return [];

    try {
      // 1. First try autocomplete to get potential postcodes
      const autocompleteUrl = `${this.clientCfg.postcodesApi}/postcodes/${query}/autocomplete`;
      const autocompleteRes = await firstValueFrom(
        this.httpService.get<PostcodeAutocompleteResponse>(autocompleteUrl),
      );

      const postcodes = autocompleteRes.data.result;
      if (!postcodes || postcodes.length === 0) {
        // If no matches, try a more general search if query looks like a full postcode
        const searchUrl = `${this.clientCfg.postcodesApi}/postcodes?q=${query}`;
        const searchRes = await firstValueFrom(
          this.httpService.get<PostcodeSearchResponse>(searchUrl),
        );
        return this.formatPostcodeResults(searchRes.data.result || []);
      }

      // 2. Fetch details for the first few matches
      // Limit to 5 to avoid overloading
      const details = await Promise.all(
        postcodes.map(async (pc: string) => {
          try {
            const lookupUrl = `${this.clientCfg.postcodesApi}/postcodes/${pc}`;
            const lookupRes = await firstValueFrom(
              this.httpService.get<PostcodeLookupResponse>(lookupUrl),
            );
            return lookupRes.data.result;
          } catch {
            return null;
          }
        }),
      );

      return this.formatPostcodeResults(
        details.filter((d): d is PostcodeLookupResult => d !== null),
      );
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unknown error';
      this.logger.error(`Error fetching UK areas: ${msg}`);
      return [];
    }
  }

  private formatPostcodeResults(
    results:
      | (PostcodeLookupResult | PostcodeSearchResult)
      | (PostcodeLookupResult | PostcodeSearchResult)[],
  ): FormattedUkArea[] {
    const resultsArray = Array.isArray(results) ? results : [results];

    return resultsArray.map((item) => ({
      postcode: item.postcode,
      admin_district: item.admin_district,
      region: (item.region || item.european_electoral_region || '').toString(),
      country: item.country,
    }));
  }
}
