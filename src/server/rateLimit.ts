import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import {
  buildSupabaseAdminHeaders,
  getSupabaseAdminConfig,
} from './ordersStore.js';

export interface RateLimitResult {
  allowed: boolean;
  currentCount: number;
  retryAfterSeconds: number;
}

interface MemoryBucket {
  count: number;
  resetAtMs: number;
}

const memoryBuckets = new Map<string, MemoryBucket>();

function pruneMemoryBuckets(nowMs: number): void {
  if (memoryBuckets.size < 500) return;
  for (const [key, entry] of memoryBuckets.entries()) {
    if (entry.resetAtMs <= nowMs) {
      memoryBuckets.delete(key);
    }
  }
}

function firstHeaderToken(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return (value[0] || '').split(',')[0]?.trim() || '';
  }
  if (typeof value === 'string') {
    return value.split(',')[0]?.trim() || '';
  }
  return '';
}

export function getClientIp(req: Request): string {
  // Prefer Vercel's edge-injected header so clients cannot spoof x-forwarded-for in production.
  const raw =
    firstHeaderToken(req.headers['x-vercel-forwarded-for']) ||
    firstHeaderToken(req.headers['x-real-ip']) ||
    firstHeaderToken(req.headers['x-forwarded-for']) ||
    req.socket?.remoteAddress ||
    req.ip ||
    'unknown';

  return raw.replace(/^::ffff:/, '').trim() || 'unknown';
}

function buildBucketKey(scope: string, identity: string): string {
  const hash = crypto
    .createHash('sha256')
    .update(identity.trim().toLowerCase(), 'utf8')
    .digest('hex')
    .slice(0, 24);
  return `${scope}:${hash}`;
}

function hitMemoryRateLimit(
  bucketKey: string,
  limit: number,
  windowSeconds: number
): RateLimitResult {
  const nowMs = Date.now();
  pruneMemoryBuckets(nowMs);

  const existing = memoryBuckets.get(bucketKey);
  if (!existing || existing.resetAtMs <= nowMs) {
    const resetAtMs = nowMs + Math.max(1, windowSeconds) * 1000;
    memoryBuckets.set(bucketKey, { count: 1, resetAtMs });
    return {
      allowed: 1 <= limit,
      currentCount: 1,
      retryAfterSeconds: Math.max(1, windowSeconds),
    };
  }

  existing.count += 1;
  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((existing.resetAtMs - nowMs) / 1000)
  );
  return {
    allowed: existing.count <= limit,
    currentCount: existing.count,
    retryAfterSeconds,
  };
}

function peekMemoryRateLimit(
  bucketKey: string,
  limit: number
): RateLimitResult {
  const nowMs = Date.now();
  const existing = memoryBuckets.get(bucketKey);
  if (!existing || existing.resetAtMs <= nowMs) {
    if (existing) memoryBuckets.delete(bucketKey);
    return { allowed: true, currentCount: 0, retryAfterSeconds: 0 };
  }

  return {
    allowed: existing.count < limit,
    currentCount: existing.count,
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((existing.resetAtMs - nowMs) / 1000)
    ),
  };
}

interface SupabaseRateLimitRow {
  allowed?: boolean;
  current_count?: number;
  retry_after_seconds?: number;
}

async function callSupabaseRpc(
  rpcName: string,
  payload: Record<string, unknown>
): Promise<SupabaseRateLimitRow | null> {
  const sb = getSupabaseAdminConfig();
  if (!sb) return null;

  const res = await fetch(`${sb.url}/rest/v1/rpc/${rpcName}`, {
    method: 'POST',
    headers: buildSupabaseAdminHeaders(sb.serviceRoleKey, {
      'Content-Type': 'application/json',
    }),
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    throw new Error(`Supabase RPC ${rpcName} returned HTTP ${res.status}`);
  }

  if (res.status === 204) return {};
  const data = (await res.json().catch(() => null)) as
    | SupabaseRateLimitRow
    | SupabaseRateLimitRow[]
    | null;
  if (Array.isArray(data)) {
    return data[0] ?? {};
  }
  return data;
}

export async function hitRateLimit(
  scope: string,
  identity: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const bucketKey = buildBucketKey(scope, identity);
  const sb = getSupabaseAdminConfig();

  if (sb) {
    try {
      const row = await callSupabaseRpc('orteca_hit_rate_limit', {
        p_key: bucketKey,
        p_limit: limit,
        p_window_seconds: windowSeconds,
      });
      if (row && typeof row.allowed === 'boolean') {
        return {
          allowed: row.allowed,
          currentCount: Number(row.current_count) || 1,
          retryAfterSeconds: Math.max(1, Number(row.retry_after_seconds) || 1),
        };
      }
    } catch (err) {
      console.error(
        '[orteca-ratelimit] Supabase hit RPC failed, using memory fallback:',
        err
      );
    }
  }

  return hitMemoryRateLimit(bucketKey, limit, windowSeconds);
}

export async function peekRateLimit(
  scope: string,
  identity: string,
  limit: number
): Promise<RateLimitResult> {
  const bucketKey = buildBucketKey(scope, identity);
  const sb = getSupabaseAdminConfig();

  if (sb) {
    try {
      const row = await callSupabaseRpc('orteca_peek_rate_limit', {
        p_key: bucketKey,
        p_limit: limit,
      });
      if (row && typeof row.allowed === 'boolean') {
        return {
          allowed: row.allowed,
          currentCount: Number(row.current_count) || 0,
          retryAfterSeconds: Math.max(0, Number(row.retry_after_seconds) || 0),
        };
      }
    } catch (err) {
      console.error(
        '[orteca-ratelimit] Supabase peek RPC failed, using memory fallback:',
        err
      );
    }
  }

  return peekMemoryRateLimit(bucketKey, limit);
}

export async function resetRateLimit(
  scope: string,
  identity: string
): Promise<void> {
  const bucketKey = buildBucketKey(scope, identity);
  memoryBuckets.delete(bucketKey);

  const sb = getSupabaseAdminConfig();
  if (sb) {
    try {
      await callSupabaseRpc('orteca_reset_rate_limit', { p_key: bucketKey });
    } catch (err) {
      console.error('[orteca-ratelimit] Supabase reset RPC failed:', err);
    }
  }
}

export function sendRateLimitResponse(
  res: Response,
  retryAfterSeconds: number,
  message: string
): void {
  const safeRetryAfter = Math.max(1, Math.ceil(retryAfterSeconds));
  res.setHeader('Retry-After', String(safeRetryAfter));
  res.status(429).json({
    error: message,
    retryAfterSeconds: safeRetryAfter,
  });
}
