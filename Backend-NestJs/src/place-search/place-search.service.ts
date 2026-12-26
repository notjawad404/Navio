import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { PlaceSearchDto } from './place-search.dto.js';

const DEFAULT_URL = 'https://photon.komoot.io';
const MAX_RESULTS = 6;
const TIMEOUT_MS = 6000;

interface PhotonFeature {
  geometry: { coordinates: [lng: number, lat: number] };
  properties: {
    name?: string;
    street?: string;
    housenumber?: string;
    city?: string;
    country?: string;
  };
}

@Injectable()
export class PlaceSearchService {
  private readonly logger = new Logger(PlaceSearchService.name);
  private readonly endpoint: string;

  constructor(config: ConfigService) {
    const base = config.get<string>('PHOTON_URL') || DEFAULT_URL;
    this.endpoint = `${base.replace(/\/+$/, '')}/api/`;
  }

  async search({ q, lat, lng }: PlaceSearchDto) {
    const url = new URL(this.endpoint);
    url.searchParams.set('q', q);
    url.searchParams.set('limit', String(MAX_RESULTS));
    if (lat != null && lng != null) {
      url.searchParams.set('lat', String(lat));
      url.searchParams.set('lon', String(lng));
    }

    const features = await this.request(url);
    return features
      .filter(({ properties }) => properties.name)
      .map(({ geometry, properties: p }) => ({
        name: p.name,
        address: [
          [p.street, p.housenumber].filter(Boolean).join(' '),
          p.city,
          p.country,
        ]
          .filter(Boolean)
          .join(', '),
        lat: geometry.coordinates[1],
        lng: geometry.coordinates[0],
      }));
  }

  private async request(url: URL): Promise<PhotonFeature[]> {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Navio travel planner' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`status ${res.status}`);
      const data = (await res.json()) as { features: PhotonFeature[] };
      return data.features;
    } catch (err) {
      this.logger.warn(`Place search failed: ${String(err)}`);
      throw new ServiceUnavailableException(
        "Place search isn't available right now. Please try again in a moment.",
      );
    }
  }
}
