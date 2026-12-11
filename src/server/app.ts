import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Redis } from '@upstash/redis';
import { put } from '@vercel/blob';
import dotenv from 'dotenv';
import express, { Express, NextFunction, Request, Response } from 'express';
import {
  AdminOrderAction,
  DEFAULT_QRIS_SETTINGS,
  DEFAULT_SHIPPING_ZONES,
  OrderItemSnapshot,
  OrderStatus,
  QrisSettings,
  ShippingZoneOption,
  StoreOrder,
} from '../data/orders.js';
import {
  DEFAULT_EDITION_CROP,
  DEFAULT_GALLERY_CROP,
  DEFAULT_HERO_CROP,
  DEFAULT_WHATSAPP_NUMBER,
  DEFAULT_STORE_DATA,
  HeroMediaConfig,
  PhotoWork,
  PrintSizeOption,
  ProductSaleStatus,
  PromoPopupConfig,
  StoreData,
  TeeVariantOption,
  buildArticle4TeeVariants,
  filterSizesUpToL,
  getOptionPriceIdr,
  migrateLegacyStoreData,
  normalizePromoAutoHideSeconds,
  normalizeWhatsappNumber,
  resolveWorkTeeVariants,
} from '../data/portfolio.js';
import { clampCrop } from '../lib/imageCrop.js';
import {
  findRegionMatch,
  resolveAutoShippingZone,
} from '../data/indonesiaRegions.js';
import {
  notifyOrderCreated,
  notifyOrderStatusChanged,
  notifyProofUploaded,
} from './notifications.js';
import {
  ProofStorageUnavailableError,
  getLocalProofFilePath,
  getOrderByCode,
  insertOrder,
  listOrders,
  matchesOrderContact,
  resolveAdminProofPreviewUrl,
  saveOrderProofImage,
  toPublicOrderView,
  updateOrderByCode,
} from './ordersStore.js';
import {
  getClientIp,
  hitRateLimit,
  peekRateLimit,
  resetRateLimit,
  sendRateLimitResponse,
} from './rateLimit.js';

dotenv.config({ path: '.env.local' });
dotenv.config();

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = path.resolve(process.env.ORTECA_DATA_DIR || 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const SECRET_FILE = path.join(DATA_DIR, '.session-secret');
const REDIS_STORE_KEY = 'orteca:store';
const COOKIE_NAME = 'orteca_admin_session';
const MAX_ADMIN_SESSION_TTL_MS = 45 * 60 * 1000;

function resolveAdminSessionTtlMs(): number {
  const rawMs = process.env.ADMIN_SESSION_TTL_MS?.trim();
  if (rawMs) {
    const parsedMs = Number(rawMs);
    if (Number.isFinite(parsedMs) && parsedMs >= 1000) {
      return Math.min(MAX_ADMIN_SESSION_TTL_MS, Math.round(parsedMs));
    }
  }
  const rawMinutes = process.env.ADMIN_SESSION_TTL_MINUTES?.trim();
  if (rawMinutes) {
    const parsedMin = Number(rawMinutes);
    if (Number.isFinite(parsedMin) && parsedMin >= 1) {
      return Math.min(
        MAX_ADMIN_SESSION_TTL_MS,
        Math.round(parsedMin * 60 * 1000)
      );
    }
  }
  return MAX_ADMIN_SESSION_TTL_MS;
}
const MAX_UPLOAD_BYTES = IS_VERCEL ? 3 * 1024 * 1024 : 8 * 1024 * 1024;
const MAX_PROOF_BYTES = IS_VERCEL
  ? Math.round(2.5 * 1024 * 1024)
  : 6 * 1024 * 1024;
const ORDER_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const VALID_ADMIN_ACTIONS = new Set<AdminOrderAction>([
  'APPROVE_PAID',
  'START_PRODUCTION',
  'MARK_SHIPPED',
  'REJECT_PROOF',
  'CANCEL',
]);

const ALLOWED_IMAGE_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const VALID_STATUSES = new Set<ProductSaleStatus>([
  'BOTH',
  'ON_SALE',
  'PRE_ORDER',
  'SOLD_OUT',
]);

function getRedisClient(): Redis | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL?.trim() ||
    process.env.KV_REST_API_URL?.trim();
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim() ||
    process.env.KV_REST_API_TOKEN?.trim();
  if (!url || !token) return null;
  return new Redis({ url, token });
}

function hasBlobToken(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

function ensureLocalStorageDirs(): void {
  if (IS_VERCEL) return;
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() || 'orteca-admin';
}

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret) return envSecret;

  if (IS_VERCEL) {
    // Deterministic fallback across serverless cold starts when SESSION_SECRET is unset.
    const seed = `${getAdminPassword()}:${process.env.VERCEL_PROJECT_ID || process.env.VERCEL_URL || 'orteca-vercel'}`;
    return crypto.createHash('sha256').update(seed, 'utf8').digest('hex');
  }

  ensureLocalStorageDirs();
  if (fs.existsSync(SECRET_FILE)) {
    const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
    if (existing) return existing;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_FILE, generated, { encoding: 'utf8', mode: 0o600 });
  return generated;
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function safeEqualStrings(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

interface VerifiedAdminSession {
  authenticated: true;
  expiresAt: number;
}

function signSessionToken(
  secret: string,
  ttlMs: number
): { token: string; expiresAt: number } {
  const now = Date.now();
  const effectiveTtlMs = Math.min(
    MAX_ADMIN_SESSION_TTL_MS,
    Math.max(1000, ttlMs)
  );
  const expiresAt = now + effectiveTtlMs;
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      iat: now,
      exp: expiresAt,
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

function parseSessionToken(
  token: string | undefined,
  secret: string,
  maxTtlMs: number
): VerifiedAdminSession | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as { role?: string; exp?: number };
    const now = Date.now();
    if (
      parsed.role !== 'admin' ||
      typeof parsed.exp !== 'number' ||
      !Number.isFinite(parsed.exp)
    ) {
      return null;
    }
    // Reject expired tokens and legacy 24h tokens that exceed the 45-minute cap.
    if (parsed.exp <= now || parsed.exp - now > maxTtlMs + 5000) {
      return null;
    }
    return { authenticated: true, expiresAt: parsed.exp };
  } catch {
    return null;
  }
}

function parseCookies(
  cookieHeader: string | undefined
): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

function cloneDefaultStore(): StoreData {
  return JSON.parse(JSON.stringify(DEFAULT_STORE_DATA)) as StoreData;
}

function sanitizeText(value: unknown, fallback: string, maxLen = 400): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

function normalizeSizes(input: unknown): PrintSizeOption[] {
  if (!Array.isArray(input) || input.length === 0) {
    return DEFAULT_STORE_DATA.products[0].sizes.map((item) => ({ ...item }));
  }
  const normalized: PrintSizeOption[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Partial<PrintSizeOption>;
    const rawGbp = Number(item.priceGbp);
    const priceIdr = getOptionPriceIdr({
      label: sanitizeText(item.label, 'M', 40),
      priceIdr: item.priceIdr,
      priceGbp: Number.isFinite(rawGbp) && rawGbp >= 0 ? Math.round(rawGbp) : 0,
    });
    const label = sanitizeText(item.label, 'M', 40);
    const dimensionsCm = sanitizeText(
      item.dimensionsCm,
      'Size Chart di Highlight IG @orteca.company',
      80
    );
    normalized.push({
      label,
      dimensionsCm,
      priceGbp: priceIdr,
      priceIdr,
    });
  }
  return normalized.length > 0
    ? normalized
    : DEFAULT_STORE_DATA.products[0].sizes.map((item) => ({ ...item }));
}

function normalizeStoreData(input: unknown): StoreData {
  const defaults = cloneDefaultStore();
  if (!input || typeof input !== 'object') return defaults;
  const raw = input as Partial<StoreData>;

  const products: PhotoWork[] = Array.isArray(raw.products)
    ? raw.products
        .filter((item): item is PhotoWork =>
          Boolean(item && typeof item === 'object')
        )
        .map((item, idx) => {
          const indexStr = sanitizeText(
            item.indexNumber,
            String(idx + 1).padStart(2, '0'),
            12
          );
          const galleryImage =
            typeof item.galleryImage === 'string' && item.galleryImage.trim()
              ? item.galleryImage.trim().slice(0, 600)
              : undefined;
          const carouselImages = Array.isArray(item.carouselImages)
            ? Array.from(
                new Set(
                  item.carouselImages
                    .map((url) =>
                      typeof url === 'string' ? url.trim().slice(0, 600) : ''
                    )
                    .filter(Boolean)
                )
              ).slice(0, 12)
            : undefined;
          const status: ProductSaleStatus = VALID_STATUSES.has(item.status)
            ? item.status
            : 'BOTH';
          const normalizedSizes = normalizeSizes(item.sizes);
          const id = sanitizeText(item.id, `work-${idx + 1}`, 80);

          let teeVariants: TeeVariantOption[] | undefined;
          if (id === 'series-4') {
            teeVariants = buildArticle4TeeVariants(normalizedSizes);
          } else if (
            Array.isArray(item.teeVariants) &&
            item.teeVariants.length > 0
          ) {
            const cleaned: TeeVariantOption[] = [];
            for (const rawVar of item.teeVariants.slice(0, 6)) {
              if (!rawVar || typeof rawVar !== 'object') continue;
              const v = rawVar as Partial<TeeVariantOption>;
              const vId = sanitizeText(v.id || v.label, 'REGULER', 40).toUpperCase();
              const vLabel = sanitizeText(v.label || v.id, vId, 40).toUpperCase();
              const rawMax = sanitizeText(v.maxSizeLabel, '', 16).toUpperCase();
              const isBabyTee = vId === 'BABY TEE' || rawMax === 'L';
              const variantSizes = isBabyTee
                ? filterSizesUpToL(
                    Array.isArray(v.sizes) && v.sizes.length > 0
                      ? normalizeSizes(v.sizes)
                      : normalizedSizes
                  )
                : normalizeSizes(
                    Array.isArray(v.sizes) && v.sizes.length > 0
                      ? v.sizes
                      : normalizedSizes
                  );
              cleaned.push({
                id: vId,
                label: vLabel,
                ...(rawMax || isBabyTee ? { maxSizeLabel: rawMax || 'L' } : {}),
                sizes: variantSizes,
              });
            }
            if (cleaned.length > 0) {
              teeVariants = cleaned;
            }
          }

          return {
            id,
            indexNumber: indexStr,
            seriesLabel: sanitizeText(
              item.seriesLabel,
              `ARTICLE ${String(idx + 1).padStart(2, '0')}`,
              60
            ),
            seriesTitle: sanitizeText(item.seriesTitle, 'UNTITLED ARTICLE', 100),
            printTitle: sanitizeText(item.printTitle, 'UNTITLED GARMENT', 120),
            editionNumber: sanitizeText(
              item.editionNumber,
              `ARTICLE ${String(idx + 1).padStart(2, '0')}`,
              60
            ),
            year: sanitizeText(item.year, '©2026', 20),
            location: sanitizeText(item.location, 'Pre-Order Based', 120),
            image: sanitizeText(
              item.image,
              defaults.products[0].image,
              600
            ),
            ...(galleryImage ? { galleryImage } : {}),
            ...(carouselImages !== undefined ? { carouselImages } : {}),
            alt: sanitizeText(
              item.alt,
              `${sanitizeText(item.printTitle, 'Orteca apparel lookbook', 100)}`,
              240
            ),
            cameraSpecs: sanitizeText(
              item.cameraSpecs,
              "Cotton combed 24's · Plastisol screen print",
              160
            ),
            paperStock: sanitizeText(
              item.paperStock,
              'Produced on pre-order batches by Orteca Company.',
              240
            ),
            curatorialNote: sanitizeText(
              item.curatorialNote,
              'Creativity has no limit. Pre-order release by Orteca Company.',
              3000
            ),
            status,
            sizes: normalizedSizes,
            ...(teeVariants ? { teeVariants } : {}),
            ...(item.editionCrop
              ? { editionCrop: clampCrop(item.editionCrop, DEFAULT_EDITION_CROP) }
              : {}),
            ...(item.galleryCrop
              ? { galleryCrop: clampCrop(item.galleryCrop, DEFAULT_GALLERY_CROP) }
              : {}),
          };
        })
    : defaults.products;

  const rawHero = (raw.heroMedia || {}) as Partial<HeroMediaConfig>;
  const heroMedia: HeroMediaConfig = {
    profileImage: sanitizeText(
      rawHero.profileImage,
      defaults.heroMedia.profileImage,
      600
    ),
    profileTitle: sanitizeText(
      rawHero.profileTitle,
      defaults.heroMedia.profileTitle,
      120
    ),
    profileAlt: sanitizeText(
      rawHero.profileAlt,
      defaults.heroMedia.profileAlt,
      240
    ),
    ...(rawHero.profileCrop
      ? { profileCrop: clampCrop(rawHero.profileCrop, DEFAULT_HERO_CROP) }
      : {}),
    rightCardImage: sanitizeText(
      rawHero.rightCardImage,
      defaults.heroMedia.rightCardImage,
      600
    ),
    rightCardTitle: sanitizeText(
      rawHero.rightCardTitle,
      defaults.heroMedia.rightCardTitle,
      120
    ),
    rightCardAlt: sanitizeText(
      rawHero.rightCardAlt,
      defaults.heroMedia.rightCardAlt,
      240
    ),
    ...(rawHero.rightCardCrop
      ? { rightCardCrop: clampCrop(rawHero.rightCardCrop, DEFAULT_HERO_CROP) }
      : {}),
    leftPortraitImage: sanitizeText(
      rawHero.leftPortraitImage,
      defaults.heroMedia.leftPortraitImage,
      600
    ),
    leftPortraitTitle: sanitizeText(
      rawHero.leftPortraitTitle,
      defaults.heroMedia.leftPortraitTitle,
      120
    ),
    leftPortraitAlt: sanitizeText(
      rawHero.leftPortraitAlt,
      defaults.heroMedia.leftPortraitAlt,
      240
    ),
    ...(rawHero.leftPortraitCrop
      ? { leftPortraitCrop: clampCrop(rawHero.leftPortraitCrop, DEFAULT_HERO_CROP) }
      : {}),
  };

  const rawPopup = (raw.promoPopup || {}) as Partial<PromoPopupConfig>;
  const fallbackTarget = products[0]?.id ?? '';
  const targetExists = products.some((p) => p.id === rawPopup.targetWorkId);
  const promoPopup: PromoPopupConfig = {
    enabled: Boolean(rawPopup.enabled ?? defaults.promoPopup.enabled),
    position:
      rawPopup.position === 'bottom-left' ? 'bottom-left' : 'bottom-right',
    targetWorkId: targetExists ? String(rawPopup.targetWorkId) : fallbackTarget,
    badgeText: sanitizeText(
      rawPopup.badgeText,
      defaults.promoPopup.badgeText,
      80
    ),
    headline: sanitizeText(
      rawPopup.headline,
      defaults.promoPopup.headline,
      180
    ),
    ctaLabel: sanitizeText(
      rawPopup.ctaLabel,
      defaults.promoPopup.ctaLabel,
      40
    ),
    autoHideSeconds: normalizePromoAutoHideSeconds(rawPopup.autoHideSeconds),
  };

  const orderEmail = sanitizeText(raw.orderEmail, defaults.orderEmail, 160);
  const whatsappNumber = normalizeWhatsappNumber(
    typeof raw.whatsappNumber === 'string' && raw.whatsappNumber.trim()
      ? raw.whatsappNumber
      : DEFAULT_WHATSAPP_NUMBER
  );

  const rawQris = (raw.qrisSettings || {}) as Partial<QrisSettings>;
  const qrisSettings: QrisSettings = {
    enabled: Boolean(rawQris.enabled ?? DEFAULT_QRIS_SETTINGS.enabled),
    qrisImageUrl: sanitizeText(
      rawQris.qrisImageUrl,
      DEFAULT_QRIS_SETTINGS.qrisImageUrl,
      600
    ),
    merchantName: sanitizeText(
      rawQris.merchantName,
      DEFAULT_QRIS_SETTINGS.merchantName,
      80
    ),
    instructions: sanitizeText(
      rawQris.instructions,
      DEFAULT_QRIS_SETTINGS.instructions,
      400
    ),
    useUniqueCode: Boolean(
      rawQris.useUniqueCode ?? DEFAULT_QRIS_SETTINGS.useUniqueCode
    ),
    paymentWindowHours:
      typeof rawQris.paymentWindowHours === 'number' &&
      Number.isFinite(rawQris.paymentWindowHours) &&
      rawQris.paymentWindowHours > 0
        ? Math.min(168, Math.round(rawQris.paymentWindowHours))
        : DEFAULT_QRIS_SETTINGS.paymentWindowHours,
  };

  const shippingZones: ShippingZoneOption[] =
    Array.isArray(raw.shippingZones) && raw.shippingZones.length > 0
      ? raw.shippingZones
          .filter((z): z is ShippingZoneOption =>
            Boolean(z && typeof z === 'object')
          )
          .slice(0, 12)
          .map((z, idx) => {
            const rawPrice = Number(z.priceIdr);
            return {
              id: sanitizeText(z.id, `zone-${idx + 1}`, 40),
              label: sanitizeText(z.label, `Zona ${idx + 1}`, 80),
              description: sanitizeText(z.description, '', 180),
              priceIdr:
                Number.isFinite(rawPrice) && rawPrice >= 0
                  ? Math.round(rawPrice)
                  : 0,
            };
          })
      : DEFAULT_SHIPPING_ZONES.map((z) => ({ ...z }));

  return migrateLegacyStoreData({
    products,
    heroMedia,
    promoPopup,
    orderEmail,
    whatsappNumber,
    qrisSettings,
    shippingZones:
      shippingZones.length > 0
        ? shippingZones
        : DEFAULT_SHIPPING_ZONES.map((z) => ({ ...z })),
  });
}

function readLocalStoreFile(): StoreData {
  ensureLocalStorageDirs();
  if (!fs.existsSync(STORE_FILE)) {
    const initial = cloneDefaultStore();
    writeLocalStoreFile(initial);
    return initial;
  }
  try {
    const text = fs.readFileSync(STORE_FILE, 'utf8');
    return normalizeStoreData(JSON.parse(text));
  } catch {
    return cloneDefaultStore();
  }
}

function writeLocalStoreFile(data: StoreData): StoreData {
  ensureLocalStorageDirs();
  const normalized = normalizeStoreData(data);
  const tmpFile = `${STORE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(normalized, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
  return normalized;
}

function getSupabaseConfig(): {
  url: string;
  anonKey: string;
  writeSecret: string;
} | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const anonKey = process.env.SUPABASE_ANON_KEY?.trim();
  const writeSecret = process.env.ORTECA_SUPABASE_WRITE_SECRET?.trim() || '';
  if (!url || !anonKey) return null;
  return { url, anonKey, writeSecret };
}

async function readSupabaseStore(cfg: {
  url: string;
  anonKey: string;
}): Promise<StoreData | null> {
  const res = await fetch(
    `${cfg.url}/rest/v1/orteca_store?id=eq.main&select=data`,
    {
      headers: {
        apikey: cfg.anonKey,
        Authorization: `Bearer ${cfg.anonKey}`,
      },
    }
  );
  if (!res.ok) {
    throw new Error(`Supabase read error (${res.status})`);
  }
  const rows = (await res.json()) as Array<{ data?: unknown }>;
  if (Array.isArray(rows) && rows.length > 0 && rows[0]?.data) {
    return normalizeStoreData(rows[0].data);
  }
  return null;
}

async function writeSupabaseStore(
  cfg: { url: string; anonKey: string; writeSecret: string },
  data: StoreData
): Promise<StoreData> {
  if (!cfg.writeSecret) {
    throw new Error(
      'ORTECA_SUPABASE_WRITE_SECRET belum diatur di Vercel Environment Variables.'
    );
  }
  const res = await fetch(`${cfg.url}/rest/v1/rpc/orteca_set_store`, {
    method: 'POST',
    headers: {
      apikey: cfg.anonKey,
      Authorization: `Bearer ${cfg.anonKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      p_write_secret: cfg.writeSecret,
      p_data: data,
    }),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gagal menyimpan ke Supabase (${res.status}): ${errText}`);
  }
  return data;
}

async function readStoreData(): Promise<StoreData> {
  const supabase = getSupabaseConfig();
  if (supabase) {
    try {
      const existing = await readSupabaseStore(supabase);
      if (existing) return existing;
      const initial = cloneDefaultStore();
      if (supabase.writeSecret) {
        await writeSupabaseStore(supabase, initial).catch((err) => {
          console.error('[orteca-api] Supabase initial seed failed:', err);
        });
      }
      return initial;
    } catch (err) {
      console.error('[orteca-api] Supabase read failed:', err);
      return cloneDefaultStore();
    }
  }

  const redis = getRedisClient();
  if (redis) {
    try {
      const stored = await redis.get<unknown>(REDIS_STORE_KEY);
      if (stored) {
        return normalizeStoreData(stored);
      }
      const initial = cloneDefaultStore();
      await redis.set(REDIS_STORE_KEY, initial);
      return initial;
    } catch (err) {
      console.error('[orteca-api] Redis read failed:', err);
      return cloneDefaultStore();
    }
  }

  if (IS_VERCEL) {
    return cloneDefaultStore();
  }

  return readLocalStoreFile();
}

async function writeStoreData(data: StoreData): Promise<StoreData> {
  const normalized = normalizeStoreData(data);

  const supabase = getSupabaseConfig();
  if (supabase) {
    return writeSupabaseStore(supabase, normalized);
  }

  const redis = getRedisClient();
  if (redis) {
    await redis.set(REDIS_STORE_KEY, normalized);
    return normalized;
  }

  if (IS_VERCEL) {
    throw new Error(
      'Database katalog belum terhubung. Tambahkan Supabase (SUPABASE_URL, SUPABASE_ANON_KEY, ORTECA_SUPABASE_WRITE_SECRET) atau Upstash Redis di Vercel Project Settings.'
    );
  }

  return writeLocalStoreFile(normalized);
}

function hasValidImageSignature(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

export function createApiApp(): Express {
  const sessionSecret = getSessionSecret();
  const adminPassword = getAdminPassword();
  const sessionTtlMs = resolveAdminSessionTtlMs();
  const sessionTtlSeconds = Math.max(1, Math.ceil(sessionTtlMs / 1000));

  const app = express();
  app.use(express.json({ limit: '15mb' }));

  const getAdminSession = (req: Request): VerifiedAdminSession | null => {
    const cookies = parseCookies(req.headers.cookie);
    return parseSessionToken(cookies[COOKIE_NAME], sessionSecret, sessionTtlMs);
  };

  const buildCookieFlags = (req: Request, maxAgeSeconds: number): string => {
    const isSecure =
      req.secure || req.headers['x-forwarded-proto'] === 'https';
    const parts = [
      'HttpOnly',
      'Path=/',
      'SameSite=Lax',
      `Max-Age=${maxAgeSeconds}`,
    ];
    if (isSecure) parts.push('Secure');
    return parts.join('; ');
  };

  const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    if (!getAdminSession(req)) {
      res.status(401).json({
        error: 'Sesi admin berakhir atau belum login. Silakan login kembali.',
      });
      return;
    }
    next();
  };

  app.get('/api/store', async (_req, res) => {
    try {
      const store = await readStoreData();
      res.json(store);
    } catch (err) {
      console.error('[orteca-api] GET /api/store failed:', err);
      res.status(500).json({ error: 'Gagal memuat data toko.' });
    }
  });

  app.get('/api/admin/session', (req, res) => {
    const cookies = parseCookies(req.headers.cookie);
    const session = parseSessionToken(
      cookies[COOKIE_NAME],
      sessionSecret,
      sessionTtlMs
    );
    if (!session) {
      if (cookies[COOKIE_NAME]) {
        res.setHeader(
          'Set-Cookie',
          `${COOKIE_NAME}=; ${buildCookieFlags(req, 0)}`
        );
      }
      res.json({
        authenticated: false,
        expiresAt: null,
        ttlSeconds: sessionTtlSeconds,
      });
      return;
    }
    res.json({
      authenticated: true,
      expiresAt: session.expiresAt,
      ttlSeconds: sessionTtlSeconds,
    });
  });

  app.post('/api/admin/login', async (req, res) => {
    const clientIp = getClientIp(req);
    const totalCheck = await hitRateLimit('admin_login_total', clientIp, 20, 900);
    if (!totalCheck.allowed) {
      sendRateLimitResponse(
        res,
        totalCheck.retryAfterSeconds,
        'Terlalu banyak percobaan login. Coba lagi dalam beberapa menit.'
      );
      return;
    }

    const failLock = await peekRateLimit('admin_login_fail', clientIp, 5);
    if (!failLock.allowed) {
      sendRateLimitResponse(
        res,
        failLock.retryAfterSeconds,
        'Akses login dikunci sementara karena terlalu banyak percobaan gagal. Coba lagi dalam beberapa menit.'
      );
      return;
    }

    const submitted =
      typeof req.body?.password === 'string' ? req.body.password : '';
    if (!submitted || !safeEqualStrings(submitted, adminPassword)) {
      await hitRateLimit('admin_login_fail', clientIp, 5, 900);
      res.status(401).json({ error: 'Password admin tidak sesuai.' });
      return;
    }

    await resetRateLimit('admin_login_fail', clientIp);
    const { token, expiresAt } = signSessionToken(sessionSecret, sessionTtlMs);
    res.setHeader(
      'Set-Cookie',
      `${COOKIE_NAME}=${encodeURIComponent(token)}; ${buildCookieFlags(req, sessionTtlSeconds)}`
    );
    res.json({
      authenticated: true,
      expiresAt,
      ttlSeconds: sessionTtlSeconds,
    });
  });

  app.post('/api/admin/logout', (req, res) => {
    res.setHeader(
      'Set-Cookie',
      `${COOKIE_NAME}=; ${buildCookieFlags(req, 0)}`
    );
    res.json({ authenticated: false, expiresAt: null });
  });

  app.put('/api/admin/store', requireAdmin, async (req, res) => {
    try {
      const saved = await writeStoreData(req.body);
      res.json(saved);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal menyimpan data katalog.';
      const status = /Upstash Redis/i.test(message) ? 503 : 500;
      console.error('[orteca-api] PUT /api/admin/store failed:', err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/admin/reset', requireAdmin, async (_req, res) => {
    try {
      const resetData = await writeStoreData(cloneDefaultStore());
      res.json(resetData);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Gagal mereset data katalog.';
      const status = /Upstash Redis/i.test(message) ? 503 : 500;
      console.error('[orteca-api] POST /api/admin/reset failed:', err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/admin/upload', requireAdmin, async (req, res) => {
    const mimeType =
      typeof req.body?.mimeType === 'string'
        ? req.body.mimeType.toLowerCase()
        : '';
    const ext = ALLOWED_IMAGE_MIME[mimeType];
    if (!ext) {
      res.status(400).json({
        error: 'Format gambar harus JPG, PNG, atau WEBP.',
      });
      return;
    }

    const rawData =
      typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64 : '';
    const cleaned = rawData.replace(
      /^data:image\/[a-zA-Z0-9.+-]+;base64,/,
      ''
    );
    if (!cleaned) {
      res.status(400).json({ error: 'Data gambar kosong.' });
      return;
    }

    const buffer = Buffer.from(cleaned, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      const maxMb = Math.round(MAX_UPLOAD_BYTES / (1024 * 1024));
      res.status(400).json({
        error: `Ukuran file maksimal ${maxMb} MB.`,
      });
      return;
    }

    if (!hasValidImageSignature(buffer, mimeType)) {
      res.status(400).json({
        error: 'Isi file tidak sesuai format gambar yang diizinkan.',
      });
      return;
    }

    const filename = `img-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

    if (hasBlobToken()) {
      try {
        const blob = await put(`uploads/${filename}`, buffer, {
          access: 'public',
          contentType: mimeType,
        });
        res.status(201).json({ url: blob.url });
        return;
      } catch (err) {
        console.error('[orteca-api] Blob upload failed:', err);
        res
          .status(500)
          .json({ error: 'Gagal mengunggah gambar ke Vercel Blob.' });
        return;
      }
    }

    if (IS_VERCEL) {
      res.status(503).json({
        error:
          'Storage upload belum terhubung. Aktifkan Vercel Blob (BLOB_READ_WRITE_TOKEN) di Vercel Project Settings.',
      });
      return;
    }

    ensureLocalStorageDirs();
    const targetPath = path.join(UPLOADS_DIR, filename);
    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ url: `/uploads/${filename}` });
  });

  const generateOrderCode = (existingCodes: Set<string>): string => {
    const year = new Date().getFullYear();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      let suffix = '';
      for (let i = 0; i < 6; i += 1) {
        suffix +=
          ORDER_CODE_ALPHABET[
            crypto.randomInt(0, ORDER_CODE_ALPHABET.length)
          ];
      }
      const candidate = `ORT-${year}-${suffix}`;
      if (!existingCodes.has(candidate)) return candidate;
    }
    return `ORT-${year}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  };

  app.post('/api/orders', async (req, res) => {
    try {
      const rateLimit = await hitRateLimit(
        'orders_create',
        getClientIp(req),
        8,
        600
      );
      if (!rateLimit.allowed) {
        sendRateLimitResponse(
          res,
          rateLimit.retryAfterSeconds,
          'Terlalu banyak permintaan pembuatan pesanan. Tunggu sebentar sebelum mencoba lagi.'
        );
        return;
      }

      const store = await readStoreData();
      if (!store.qrisSettings.enabled) {
        res.status(400).json({
          error:
            'Checkout QRIS sedang dinonaktifkan oleh admin. Gunakan konfirmasi WhatsApp.',
        });
        return;
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const customerName = sanitizeText(body.customerName, '', 120);
      const customerEmail = sanitizeText(body.customerEmail, '', 160);
      const customerWhatsappRaw = sanitizeText(body.customerWhatsapp, '', 40);
      const shippingAddress = sanitizeText(body.shippingAddress, '', 350);
      const shippingProvinceInput = sanitizeText(body.shippingProvince, '', 100);
      const shippingCityInput = sanitizeText(body.shippingCity, '', 120);
      const shippingZoneId = sanitizeText(body.shippingZoneId, '', 40);
      const customerNote = sanitizeText(body.customerNote, '', 300);

      if (!customerName || customerName.length < 2) {
        res.status(400).json({ error: 'Nama lengkap wajib diisi.' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
        res.status(400).json({ error: 'Format email tidak valid.' });
        return;
      }
      const waDigits = customerWhatsappRaw.replace(/\D/g, '');
      if (waDigits.length < 8 || waDigits.length > 16) {
        res.status(400).json({ error: 'Nomor WhatsApp tidak valid.' });
        return;
      }
      if (!shippingAddress || shippingAddress.length < 6) {
        res.status(400).json({
          error: 'Alamat pengiriman lengkap wajib diisi.',
        });
        return;
      }
      if (!shippingCityInput) {
        res.status(400).json({ error: 'Kota / kabupaten wajib diisi.' });
        return;
      }
      const matchedRegion = findRegionMatch(
        shippingCityInput,
        shippingProvinceInput
      );
      if (!matchedRegion) {
        res.status(400).json({
          error:
            'Provinsi atau kota / kabupaten pengiriman tidak ditemukan di daftar wilayah resmi Indonesia.',
        });
        return;
      }
      const shippingCity = `${matchedRegion.city}, ${matchedRegion.province.name}`;

      const rawItems = Array.isArray(body.items) ? body.items : [];
      if (rawItems.length === 0 || rawItems.length > 20) {
        res.status(400).json({ error: 'Daftar item pesanan kosong atau tidak valid.' });
        return;
      }

      const authoritativeItems: OrderItemSnapshot[] = [];
      let subtotalIdr = 0;

      for (const rawItem of rawItems) {
        if (!rawItem || typeof rawItem !== 'object') {
          res.status(400).json({ error: 'Item pesanan tidak valid.' });
          return;
        }
        const entry = rawItem as Record<string, unknown>;
        const productId = sanitizeText(entry.productId, '', 80);
        const sizeLabel = sanitizeText(entry.sizeLabel, '', 40);
        const requestedTeeType = sanitizeText(entry.teeType, '', 40);
        const qtyRaw = Number(entry.quantity);
        if (
          !productId ||
          !sizeLabel ||
          !Number.isInteger(qtyRaw) ||
          qtyRaw < 1 ||
          qtyRaw > 20
        ) {
          res.status(400).json({ error: 'Jumlah atau ukuran item tidak valid.' });
          return;
        }

        const product = store.products.find((p) => p.id === productId);
        if (!product) {
          res.status(400).json({ error: 'Artikel produk tidak ditemukan di katalog.' });
          return;
        }
        if (product.status === 'SOLD_OUT') {
          res.status(400).json({
            error: `Artikel ${product.printTitle} berstatus SOLD OUT.`,
          });
          return;
        }

        const productVariants = resolveWorkTeeVariants(product);
        let authoritativeTeeType: string | undefined;
        let allowedSizes = product.sizes;

        if (productVariants.length > 0) {
          const matchedVariant = requestedTeeType
            ? productVariants.find(
                (v) =>
                  v.id.trim().toLowerCase() === requestedTeeType.toLowerCase() ||
                  v.label.trim().toLowerCase() === requestedTeeType.toLowerCase()
              )
            : productVariants[0];

          if (!matchedVariant) {
            res.status(400).json({
              error: `Tipe kaos ${requestedTeeType} tidak tersedia pada ${product.printTitle}.`,
            });
            return;
          }

          authoritativeTeeType = matchedVariant.label;
          allowedSizes = matchedVariant.sizes;
        } else if (requestedTeeType) {
          res.status(400).json({
            error: `Artikel ${product.printTitle} tidak memiliki opsi tipe kaos.`,
          });
          return;
        }

        const sizeOpt = allowedSizes.find(
          (s) => s.label.trim().toLowerCase() === sizeLabel.toLowerCase()
        );
        if (!sizeOpt) {
          const maxCapNote =
            authoritativeTeeType && authoritativeTeeType.toUpperCase() === 'BABY TEE'
              ? ' (maksimal ukuran L)'
              : '';
          res.status(400).json({
            error: authoritativeTeeType
              ? `Ukuran ${sizeLabel} tidak tersedia untuk tipe ${authoritativeTeeType}${maxCapNote} pada ${product.printTitle}.`
              : `Ukuran ${sizeLabel} tidak tersedia pada ${product.printTitle}.`,
          });
          return;
        }

        const unitPriceIdr = getOptionPriceIdr(sizeOpt);
        if (unitPriceIdr <= 0) {
          res.status(400).json({
            error: `Harga untuk ${product.printTitle} (${sizeOpt.label}) belum diatur admin. Gunakan order via WhatsApp.`,
          });
          return;
        }

        const lineTotalIdr = unitPriceIdr * qtyRaw;
        subtotalIdr += lineTotalIdr;
        authoritativeItems.push({
          productId: product.id,
          indexNumber: product.indexNumber,
          seriesTitle: product.seriesTitle,
          printTitle: product.printTitle,
          sizeLabel: sizeOpt.label,
          ...(authoritativeTeeType ? { teeType: authoritativeTeeType } : {}),
          orderType: product.status === 'PRE_ORDER' ? 'PRE-ORDER' : 'PURCHASE',
          quantity: qtyRaw,
          unitPriceIdr,
          lineTotalIdr,
          image: product.image,
        });
      }

      const selectedZone =
        resolveAutoShippingZone(
          matchedRegion.province.name,
          matchedRegion.city,
          store.shippingZones
        ) ??
        store.shippingZones.find((z) => z.id === shippingZoneId) ??
        store.shippingZones[0];
      const shippingCostIdr = selectedZone ? Math.max(0, selectedZone.priceIdr) : 0;

      const existingOrders = await listOrders();
      const existingCodes = new Set(existingOrders.map((o) => o.orderCode));
      const activeTotals = new Set(
        existingOrders
          .filter(
            (o) =>
              o.status === 'PENDING_PAYMENT' ||
              o.status === 'WAITING_VERIFICATION'
          )
          .map((o) => o.totalIdr)
      );

      let uniqueCode = 0;
      const baseTotal = subtotalIdr + shippingCostIdr;
      if (store.qrisSettings.useUniqueCode && baseTotal > 0) {
        for (let attempt = 0; attempt < 25; attempt += 1) {
          const candidate = crypto.randomInt(101, 999);
          if (!activeTotals.has(baseTotal + candidate)) {
            uniqueCode = candidate;
            break;
          }
        }
        if (uniqueCode === 0) {
          uniqueCode = crypto.randomInt(101, 999);
        }
      }

      const totalIdr = baseTotal + uniqueCode;
      const now = new Date();
      const expiresAt = new Date(
        now.getTime() + store.qrisSettings.paymentWindowHours * 60 * 60 * 1000
      );

      const order: StoreOrder = {
        id: crypto.randomUUID(),
        orderCode: generateOrderCode(existingCodes),
        status: 'PENDING_PAYMENT',
        customerName,
        customerEmail,
        customerWhatsapp: normalizeWhatsappNumber(customerWhatsappRaw),
        shippingAddress,
        shippingCity,
        shippingZoneId: selectedZone?.id || 'standard',
        shippingZoneLabel: selectedZone?.label || 'Standard',
        items: authoritativeItems,
        subtotalIdr,
        shippingCostIdr,
        uniqueCode,
        totalIdr,
        paymentMethod: 'QRIS_MANUAL',
        ...(customerNote ? { customerNote } : {}),
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
      };

      const saved = await insertOrder(order);
      void notifyOrderCreated(saved, store.orderEmail);
      res.status(201).json({
        order: toPublicOrderView(saved, store.qrisSettings),
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal membuat pesanan QRIS.';
      console.error('[orteca-api] POST /api/orders failed:', err);
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/orders/lookup', async (req, res) => {
    try {
      const rateLimit = await hitRateLimit(
        'orders_lookup',
        getClientIp(req),
        20,
        600
      );
      if (!rateLimit.allowed) {
        sendRateLimitResponse(
          res,
          rateLimit.retryAfterSeconds,
          'Terlalu banyak percobaan cek pesanan. Coba lagi dalam beberapa menit.'
        );
        return;
      }

      const orderCode = sanitizeText(req.body?.orderCode, '', 40).toUpperCase();
      const contact = sanitizeText(req.body?.contact, '', 160);
      if (!orderCode || !contact) {
        res.status(400).json({
          error: 'Masukkan kode pesanan dan email atau nomor WhatsApp Anda.',
        });
        return;
      }

      const order = await getOrderByCode(orderCode);
      if (!order || !matchesOrderContact(order, contact)) {
        res.status(404).json({
          error: 'Pesanan tidak ditemukan atau email/WhatsApp tidak sesuai.',
        });
        return;
      }

      const store = await readStoreData();
      res.json({ order: toPublicOrderView(order, store.qrisSettings) });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal mencari pesanan.';
      console.error('[orteca-api] POST /api/orders/lookup failed:', err);
      res.status(500).json({ error: msg });
    }
  });

  app.post('/api/orders/:code/proof', async (req, res) => {
    try {
      const rateLimit = await hitRateLimit(
        'orders_proof',
        getClientIp(req),
        8,
        600
      );
      if (!rateLimit.allowed) {
        sendRateLimitResponse(
          res,
          rateLimit.retryAfterSeconds,
          'Terlalu banyak percobaan unggah bukti pembayaran. Coba lagi sebentar lagi.'
        );
        return;
      }

      const orderCode = sanitizeText(req.params.code, '', 40).toUpperCase();
      const contact = sanitizeText(req.body?.contact, '', 160);
      if (!orderCode || !contact) {
        res.status(400).json({
          error: 'Kode pesanan dan verifikasi kontak wajib diisi.',
        });
        return;
      }

      const order = await getOrderByCode(orderCode);
      if (!order || !matchesOrderContact(order, contact)) {
        res.status(404).json({
          error: 'Pesanan tidak ditemukan atau kontak verifikasi tidak cocok.',
        });
        return;
      }

      if (order.status !== 'PENDING_PAYMENT' && order.status !== 'REJECTED') {
        res.status(400).json({
          error: `Bukti bayar tidak dapat diunggah untuk status pesanan ${order.status}.`,
        });
        return;
      }

      const mimeType =
        typeof req.body?.mimeType === 'string'
          ? req.body.mimeType.toLowerCase()
          : '';
      const ext = ALLOWED_IMAGE_MIME[mimeType];
      if (!ext) {
        res.status(400).json({
          error: 'Format bukti transfer harus JPG, PNG, atau WEBP.',
        });
        return;
      }

      const rawData =
        typeof req.body?.dataBase64 === 'string' ? req.body.dataBase64 : '';
      const cleaned = rawData.replace(
        /^data:image\/[a-zA-Z0-9.+-]+;base64,/,
        ''
      );
      if (!cleaned) {
        res.status(400).json({ error: 'File bukti pembayaran kosong.' });
        return;
      }

      const buffer = Buffer.from(cleaned, 'base64');
      if (buffer.length === 0 || buffer.length > MAX_PROOF_BYTES) {
        const maxMb = (MAX_PROOF_BYTES / (1024 * 1024)).toFixed(1);
        res.status(400).json({
          error: `Ukuran file bukti bayar maksimal ${maxMb} MB.`,
        });
        return;
      }

      if (!hasValidImageSignature(buffer, mimeType)) {
        res.status(400).json({
          error: 'Isi file tidak sesuai format gambar JPG, PNG, atau WEBP.',
        });
        return;
      }

      const savedProof = await saveOrderProofImage(
        order.orderCode,
        buffer,
        mimeType,
        ext
      );
      const nowIso = new Date().toISOString();
      const updated = await updateOrderByCode(order.orderCode, (current) => ({
        ...current,
        status: 'WAITING_VERIFICATION',
        paymentProofUrl: savedProof.storedPath,
        paymentProofStorage: savedProof.storage,
        proofUploadedAt: nowIso,
        rejectionReason: undefined,
        updatedAt: nowIso,
      }));

      if (!updated) {
        res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
        return;
      }

      const store = await readStoreData();
      void notifyProofUploaded(updated, store.orderEmail);
      res.json({ order: toPublicOrderView(updated, store.qrisSettings) });
    } catch (err) {
      if (err instanceof ProofStorageUnavailableError) {
        console.error('[orteca-api] POST /api/orders/:code/proof storage unavailable:', err);
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      const msg =
        err instanceof Error ? err.message : 'Gagal mengunggah bukti bayar.';
      console.error('[orteca-api] POST /api/orders/:code/proof failed:', err);
      res.status(500).json({ error: msg });
    }
  });

  app.get('/api/admin/orders', requireAdmin, async (req, res) => {
    try {
      const statusFilterRaw =
        typeof req.query?.status === 'string'
          ? req.query.status.trim().toUpperCase()
          : '';
      const allOrders = await listOrders();
      const filtered =
        statusFilterRaw && statusFilterRaw !== 'ALL'
          ? allOrders.filter((o) => o.status === statusFilterRaw)
          : allOrders;

      const orders = await Promise.all(
        filtered.map(async (order) => ({
          ...order,
          paymentProofPreviewUrl: await resolveAdminProofPreviewUrl(order),
        }))
      );

      const counts: Record<OrderStatus, number> = {
        PENDING_PAYMENT: 0,
        WAITING_VERIFICATION: 0,
        PAID: 0,
        IN_PRODUCTION: 0,
        SHIPPED: 0,
        REJECTED: 0,
        CANCELLED: 0,
      };
      for (const order of allOrders) {
        counts[order.status] = (counts[order.status] ?? 0) + 1;
      }

      res.json({ orders, counts, totalCount: allOrders.length });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal memuat daftar pesanan.';
      console.error('[orteca-api] GET /api/admin/orders failed:', err);
      res.status(500).json({ error: msg });
    }
  });

  app.get(
    '/api/admin/orders/:code/proof-image',
    requireAdmin,
    async (req, res) => {
      try {
        const orderCode = sanitizeText(req.params.code, '', 40).toUpperCase();
        const order = await getOrderByCode(orderCode);
        if (!order) {
          res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
          return;
        }
        const filePath = getLocalProofFilePath(order);
        if (!filePath) {
          res.status(404).json({ error: 'File bukti bayar tidak tersedia.' });
          return;
        }
        const ext = path.extname(filePath).toLowerCase();
        const mime =
          ext === '.png'
            ? 'image/png'
            : ext === '.webp'
              ? 'image/webp'
              : 'image/jpeg';
        res.setHeader('Content-Type', mime);
        res.setHeader('Cache-Control', 'private, no-store');
        res.sendFile(filePath);
      } catch (err) {
        console.error('[orteca-api] GET proof-image failed:', err);
        res.status(500).json({ error: 'Gagal membuka gambar bukti bayar.' });
      }
    }
  );

  app.patch('/api/admin/orders/:code', requireAdmin, async (req, res) => {
    try {
      const orderCode = sanitizeText(req.params.code, '', 40).toUpperCase();
      const action = sanitizeText(req.body?.action, '', 40) as AdminOrderAction;
      if (!VALID_ADMIN_ACTIONS.has(action)) {
        res.status(400).json({ error: 'Aksi validasi pesanan tidak valid.' });
        return;
      }

      const current = await getOrderByCode(orderCode);
      if (!current) {
        res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
        return;
      }

      const trackingCourier = sanitizeText(req.body?.trackingCourier, '', 80);
      const trackingNumber = sanitizeText(req.body?.trackingNumber, '', 120);
      const rejectionReason = sanitizeText(req.body?.rejectionReason, '', 240);
      const adminNote = sanitizeText(req.body?.adminNote, '', 300);

      if (action === 'REJECT_PROOF' && !rejectionReason) {
        res.status(400).json({
          error: 'Tuliskan alasan penolakan agar pembeli tahu apa yang harus diperbaiki.',
        });
        return;
      }
      if (action === 'MARK_SHIPPED' && (!trackingCourier || !trackingNumber)) {
        res.status(400).json({
          error: 'Nama kurir dan nomor resi pengiriman wajib diisi.',
        });
        return;
      }

      const nextStatusMap: Record<AdminOrderAction, OrderStatus> = {
        APPROVE_PAID: 'PAID',
        START_PRODUCTION: 'IN_PRODUCTION',
        MARK_SHIPPED: 'SHIPPED',
        REJECT_PROOF: 'REJECTED',
        CANCEL: 'CANCELLED',
      };
      const nextStatus = nextStatusMap[action];
      const nowIso = new Date().toISOString();

      const updated = await updateOrderByCode(current.orderCode, (prev) => ({
        ...prev,
        status: nextStatus,
        ...(action === 'APPROVE_PAID' ? { rejectionReason: undefined } : {}),
        ...(action === 'REJECT_PROOF' ? { rejectionReason } : {}),
        ...(action === 'MARK_SHIPPED'
          ? { trackingCourier, trackingNumber }
          : {}),
        ...(adminNote ? { adminNote } : {}),
        updatedAt: nowIso,
      }));

      if (!updated) {
        res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
        return;
      }

      if (current.status !== updated.status) {
        void notifyOrderStatusChanged(updated);
      }

      res.json({
        order: {
          ...updated,
          paymentProofPreviewUrl: await resolveAdminProofPreviewUrl(updated),
        },
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal memperbarui status pesanan.';
      console.error('[orteca-api] PATCH /api/admin/orders/:code failed:', err);
      res.status(500).json({ error: msg });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use(
    (
      err: Error & { status?: number },
      req: Request,
      res: Response,
      next: NextFunction
    ) => {
      if (req.path.startsWith('/api')) {
        res
          .status(err.status || 400)
          .json({ error: err.message || 'Bad request.' });
        return;
      }
      next(err);
    }
  );

  return app;
}
