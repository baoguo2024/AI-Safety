#!/usr/bin/env node
/**
 * Fetches latest public AI risk, safety, ethics, and governance articles from
 * reputable RSS/Atom feeds and writes sanitized JSON to src/data/externalFeed.json.
 * Zero external dependencies — uses Node.js native fetch.
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = path.resolve(__dirname, '../src/data/externalFeed.json');
const MAX_TOTAL_ITEMS = 40;
const MAX_PER_FEED = 8;

const FEEDS = [
  {
    name: 'The Guardian — AI',
    url: 'https://www.theguardian.com/technology/artificialintelligenceai/rss',
    defaultCategory: 'Social Impact',
    filterKeywords: [
      'ai',
      'artificial intelligence',
      'risk',
      'safety',
      'job',
      'worker',
      'regulation',
      'deepfake',
      'weapon',
      'extinction',
      'bias',
      'copyright',
      'privacy',
      'warn',
      'threat',
      'law',
      'ban',
      'surveillance',
      'misinformation',
    ],
  },
  {
    name: 'Future of Life Institute',
    url: 'https://futureoflife.org/feed/',
    defaultCategory: 'Existential Risk',
    filterKeywords: [],
  },
  {
    name: 'Alignment Forum (Curated)',
    url: 'https://www.alignmentforum.org/feed.xml?view=curated-rss',
    defaultCategory: 'Misalignment',
    filterKeywords: [],
  },
  {
    name: 'Electronic Frontier Foundation',
    url: 'https://www.eff.org/rss/updates.xml',
    defaultCategory: 'Governance',
    filterKeywords: [
      'ai',
      'artificial intelligence',
      'algorithm',
      'facial recognition',
      'surveillance',
      'deepfake',
      'automated',
      'generative',
      'llm',
      'machine learning',
    ],
  },
  {
    name: 'arXiv — Computers & Society',
    url: 'https://rss.arxiv.org/rss/cs.CY',
    defaultCategory: 'Governance',
    filterKeywords: [
      'risk',
      'safety',
      'alignment',
      'governance',
      'regulation',
      'disinformation',
      'deepfake',
      'labor',
      'work',
      'weapon',
      'surveillance',
      'harm',
      'existential',
    ],
  },
];

function decodeEntities(text) {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function stripHtml(raw) {
  if (!raw) return '';
  return decodeEntities(raw)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block, tag) {
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i');
  const match = block.match(regex);
  return match ? match[1] : '';
}

function extractAtomLink(block) {
  const hrefMatch = block.match(/<link[^>]+rel=["']alternate["'][^>]+href=["']([^"']+)["']/i)
    || block.match(/<link[^>]+href=["']([^"']+)["']/i);
  if (hrefMatch) return decodeEntities(hrefMatch[1]).trim();
  return decodeEntities(extractTag(block, 'link')).trim();
}

function safeUrl(raw) {
  try {
    const u = new URL(raw.trim());
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
    return '';
  } catch {
    return '';
  }
}

function classifyCategory(title, summary, fallback) {
  const text = `${title} ${summary}`.toLowerCase();
  if (/\b(weapon|drone|lethal|military|autonomous weapon|warfare)\b/.test(text)) {
    return 'Autonomous Weapons';
  }
  if (/\b(extinction|existential|doom|x-risk|catastroph|superintellig)\b/.test(text)) {
    return 'Existential Risk';
  }
  if (/\b(alignment|misalign|deceptive|reward hacking|interpretability|specification|control problem)\b/.test(text)) {
    return 'Misalignment';
  }
  if (/\b(regulation|treaty|act|bill|law|policy|governance|audit|congress|eu|ban|oversight|liability)\b/.test(text)) {
    return 'Governance';
  }
  if (/\b(job|labor|worker|layoff|deepfake|misinformation|disinformation|copyright|art|bias|privacy|surveillance)\b/.test(text)) {
    return 'Social Impact';
  }
  return fallback;
}

function normalizeDate(raw) {
  if (!raw) return '';
  const d = new Date(decodeEntities(raw).trim());
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString();
}

function stableId(url) {
  let hash = 5381;
  for (let i = 0; i < url.length; i += 1) {
    hash = ((hash << 5) + hash + url.charCodeAt(i)) >>> 0;
  }
  return `feed-${hash.toString(36)}`;
}

function parseFeedXml(xml, feed) {
  const items = [];
  const rssBlocks = [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)];
  const atomBlocks = rssBlocks.length === 0
    ? [...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi)]
    : [];
  const blocks = rssBlocks.length > 0 ? rssBlocks : atomBlocks;

  for (const m of blocks) {
    const block = m[1];
    const title = stripHtml(extractTag(block, 'title')).slice(0, 180);
    const url = safeUrl(rssBlocks.length > 0 ? extractTag(block, 'link') : extractAtomLink(block));
    if (!title || !url) continue;

    const rawDesc =
      extractTag(block, 'description') ||
      extractTag(block, 'summary') ||
      extractTag(block, 'content:encoded') ||
      extractTag(block, 'content');
    const summaryFull = stripHtml(rawDesc);
    const summary = summaryFull.length > 260 ? `${summaryFull.slice(0, 257).trimEnd()}…` : summaryFull;

    const lowerText = `${title} ${summary}`.toLowerCase();
    if (feed.filterKeywords.length > 0) {
      const matched = feed.filterKeywords.some((kw) => {
        const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`\\b${escaped}\\b`, 'i').test(lowerText);
      });
      if (!matched) continue;
    }

    if (feed.name === 'The Guardian — AI') {
      if (/\b(cake|recipe|cartoon|sport|football|movie review|podcast|quiz)\b/i.test(title)) {
        continue;
      }
    }

    const publishedAt =
      normalizeDate(extractTag(block, 'pubDate')) ||
      normalizeDate(extractTag(block, 'published')) ||
      normalizeDate(extractTag(block, 'updated')) ||
      normalizeDate(extractTag(block, 'dc:date')) ||
      new Date().toISOString();

    items.push({
      id: stableId(url),
      title,
      url,
      source: feed.name,
      category: classifyCategory(title, summary, feed.defaultCategory),
      summary: summary || 'Read the full dispatch at the original source.',
      publishedAt,
    });

    if (items.length >= MAX_PER_FEED) break;
  }

  return items;
}

async function fetchSingleFeed(feed) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(feed.url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'HumanThresholdFeedBot/1.0 (+https://github.com)',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9',
      },
    });
    if (!res.ok) {
      console.warn(`[skip] ${feed.name}: HTTP ${res.status}`);
      return [];
    }
    const xml = await res.text();
    const parsed = parseFeedXml(xml, feed);
    console.log(`[ok] ${feed.name}: ${parsed.length} items`);
    return parsed;
  } catch (err) {
    console.warn(`[skip] ${feed.name}: ${err instanceof Error ? err.message : String(err)}`);
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function readExisting() {
  try {
    const raw = await fs.readFile(OUTPUT_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed.items) ? parsed.items : [];
  } catch {
    return [];
  }
}

async function main() {
  const existing = await readExisting();
  const results = await Promise.all(FEEDS.map(fetchSingleFeed));
  const fresh = results.flat();

  if (fresh.length === 0) {
    console.log('No new feed items retrieved; keeping existing file intact.');
    return;
  }

  const byUrl = new Map();
  for (const item of [...fresh, ...existing]) {
    if (!item?.url || !item?.title) continue;
    const key = item.url.replace(/\/+$/, '').toLowerCase();
    if (!byUrl.has(key)) {
      byUrl.set(key, item);
    }
  }

  const merged = [...byUrl.values()]
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, MAX_TOTAL_ITEMS);

  const payload = {
    lastUpdated: new Date().toISOString(),
    sources: FEEDS.map((f) => f.name),
    items: merged,
  };

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  console.log(`Saved ${merged.length} dispatches to ${OUTPUT_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
