import { storeInstance } from "@/lib/data";
import { dedupeMedia, keyFromUrl, listMedia } from "@/lib/media";
import type { MediaItem } from "@/lib/types";

/**
 * Orphan detection: anything in `uploads/` that no post, moment, user, friend,
 * anime entry or site setting references can be deleted safely.
 */

export type OrphanReport = {
  total: number;
  referenced: number;
  orphans: Array<MediaItem & { copies: number }>;
  duplicates: number;
  bytes: number;
};

export async function referencedKeys() {
  const store = await storeInstance();
  const references = await store.listMediaReferences();
  const keys = new Set<string>();
  for (const url of references) {
    const key = keyFromUrl(url);
    if (key) keys.add(key);
  }
  return keys;
}

function buildReport(items: MediaItem[], keys: Set<string>): OrphanReport {
  const unique = dedupeMedia(items);
  const orphans = unique.filter((item) => !keys.has(item.key));
  const duplicates = items.length - unique.length;

  return {
    total: items.length,
    referenced: unique.length - orphans.length,
    orphans,
    duplicates,
    bytes: orphans.reduce((total, item) => total + item.size, 0),
  };
}

export async function scanMedia(): Promise<OrphanReport> {
  const [items, keys] = await Promise.all([listMedia(), referencedKeys()]);
  return buildReport(items, keys);
}

function withUsage(items: MediaItem[], keys: Set<string>) {
  return dedupeMedia(items).map((item) => ({ ...item, used: keys.has(item.key) }));
}

/** Media list plus an "is it used" flag, for the library grid. */
export async function listMediaWithUsage() {
  const [items, keys] = await Promise.all([listMedia(), referencedKeys()]);
  return withUsage(items, keys);
}

/** 媒体库页面用：列表和孤儿报告共用同一次扫描，不再各扫一遍。 */
export async function loadMediaLibrary() {
  const [items, keys] = await Promise.all([listMedia(), referencedKeys()]);
  return { items: withUsage(items, keys), report: buildReport(items, keys) };
}
