import rawFeed from './externalFeed.json';
import type { ArticleCategory, ExternalDispatch, ExternalFeedData } from '../types';

const VALID_CATEGORIES = new Set<ArticleCategory>([
  'Existential Risk',
  'Misalignment',
  'Social Impact',
  'Autonomous Weapons',
  'Governance',
]);

function isSafeHttpUrl(url: string): boolean {
  return /^https?:\/\/.+/.test(url);
}

const rawData = rawFeed as Partial<ExternalFeedData>;

export const EXTERNAL_FEED_LAST_UPDATED: string | null =
  typeof rawData.lastUpdated === 'string' ? rawData.lastUpdated : null;

export const EXTERNAL_FEED_SOURCES: string[] = Array.isArray(rawData.sources)
  ? rawData.sources.filter((s): s is string => typeof s === 'string')
  : [];

export const EXTERNAL_DISPATCHES: ExternalDispatch[] = Array.isArray(rawData.items)
  ? rawData.items
      .filter(
        (item): item is ExternalDispatch =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.title === 'string' &&
          typeof item.url === 'string' &&
          isSafeHttpUrl(item.url) &&
          typeof item.source === 'string' &&
          typeof item.summary === 'string' &&
          typeof item.publishedAt === 'string' &&
          VALID_CATEGORIES.has(item.category),
      )
      .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
  : [];

export function formatIsoDateShort(iso: string | null | undefined): string {
  if (!iso) return 'Recent';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Recent';
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
