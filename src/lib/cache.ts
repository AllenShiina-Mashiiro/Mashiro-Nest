import { revalidateTag, unstable_cache } from "next/cache";
import { getRedis, hasRedis } from "@/lib/redis";

type Entry = { value: string; expiresAt: number };

const memory = new Map<string, Entry>();
const PREFIX = process.env.CACHE_PREFIX ?? "mizuki";

export function cacheEnabled() {
  return process.env.CACHE_DISABLED !== "1";
}

function redisKey(key: string) {
  return `${PREFIX}:${key}`;
}

/**
 * 没配 Redis 时，公开内容改走 Next.js Data Cache。
 * Serverless 每个实例的内存互不相通，换个实例缓存就空了；Data Cache 由部署平台
 * 持久化，实例之间共享。开发环境仍用内存，避免 db:seed 之后读到旧数据。
 */
export function dataCacheEnabled() {
  return cacheEnabled() && !hasRedis() && process.env.NODE_ENV === "production";
}

const DATA_CACHE_NAMESPACES = new Set(["content", "post", "settings"]);

/** 搜索词、个人关注关系等按访客变化的 key 数量不可控，只留在内存里。 */
function usesDataCache(key: string) {
  return (
    dataCacheEnabled() &&
    DATA_CACHE_NAMESPACES.has(key.split(":")[0]) &&
    !key.startsWith("content:moments")
  );
}

/** "content:posts:published" 会打上 content、content:posts、content:posts:published 三个标签。 */
function dataCacheTags(key: string) {
  const parts = key.split(":");
  return parts.map((_, index) => redisKey(parts.slice(0, index + 1).join(":")));
}

function expireDataCache(keyOrPrefix: string) {
  const key = keyOrPrefix.replace(/:$/, "");
  if (!usesDataCache(key)) return;
  try {
    revalidateTag(redisKey(key));
  } catch {
    // 不在 Server Action / Route Handler 里时不能主动失效，等 TTL 到期即可
  }
}

async function readDataCache<T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>,
): Promise<T> {
  let loaderStarted = false;
  try {
    const read = unstable_cache(
      async () => {
        loaderStarted = true;
        return JSON.stringify(await loader());
      },
      [redisKey(key)],
      { revalidate: ttlSeconds, tags: dataCacheTags(key) },
    );
    return JSON.parse(await read()) as T;
  } catch (error) {
    // 查库失败照常抛出；只有缓存本身出问题时才直接查库
    if (loaderStarted) throw error;
    return loader();
  }
}

export async function cacheGet(key: string): Promise<string | null> {
  if (!cacheEnabled()) return null;

  const redis = getRedis();
  if (redis) {
    try {
      return await redis.get(redisKey(key));
    } catch {
      // fall through to memory
    }
  }

  const hit = memory.get(key);
  if (!hit) return null;
  if (hit.expiresAt <= Date.now()) {
    memory.delete(key);
    return null;
  }
  return hit.value;
}

export async function cacheSet(key: string, value: string, ttlSeconds = 60) {
  if (!cacheEnabled()) return;

  const redis = getRedis();
  if (redis) {
    try {
      await redis.set(redisKey(key), value, "EX", ttlSeconds);
      return;
    } catch {
      // fall through to memory
    }
  }

  if (memory.size > 500) memory.clear();
  memory.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
}

export async function cacheDel(...keys: string[]) {
  const redis = getRedis();
  if (redis) {
    try {
      await redis.del(...keys.map(redisKey));
    } catch {
      // ignore
    }
  }
  for (const key of keys) {
    memory.delete(key);
    expireDataCache(key);
  }
}

export async function cacheDelByPrefix(prefix: string) {
  for (const key of [...memory.keys()]) {
    if (key.startsWith(prefix)) memory.delete(key);
  }
  expireDataCache(prefix);

  const redis = getRedis();
  if (!redis) return;
  try {
    let cursor = "0";
    do {
      const [next, found] = await redis.scan(
        cursor,
        "MATCH",
        redisKey(`${prefix}*`),
        "COUNT",
        200,
      );
      cursor = next;
      if (found.length) await redis.del(...found);
    } while (cursor !== "0");
  } catch {
    // ignore
  }
}

/** Read-through cache helper. Never throws because of a cache problem. */
export async function cached<T>(
  key: string,
  ttlSeconds: number,
  loader: () => Promise<T>,
): Promise<T> {
  if (usesDataCache(key)) return readDataCache(key, ttlSeconds, loader);

  const hit = await cacheGet(key);
  if (hit) {
    try {
      return JSON.parse(hit) as T;
    } catch {
      // corrupted payload, ignore
    }
  }

  const value = await loader();
  try {
    await cacheSet(key, JSON.stringify(value), ttlSeconds);
  } catch {
    // ignore
  }
  return value;
}

/** Best-effort cache invalidation used by the admin mutations. */
export async function invalidateContent() {
  await cacheDelByPrefix("content:");
  await cacheDelByPrefix("post:");
  await cacheDelByPrefix("search:");
}
