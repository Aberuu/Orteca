import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Redis } from '@upstash/redis';
import { put } from '@vercel/blob';
import dotenv from 'dotenv';
import express, { Express, NextFunction, Request, Response } from 'express';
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
  getOptionPriceIdr,
  migrateLegacyStoreData,
  normalizeWhatsappNumber,
} from '../data/portfolio.js';
import { clampCrop } from '../lib/imageCrop.js';

dotenv.config({ path: '.env.local' });
dotenv.config();

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = path.resolve(process.env.ORTECA_DATA_DIR || 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const SECRET_FILE = path.join(DATA_DIR, '.session-secret');
const REDIS_STORE_KEY = 'orteca:store';
const COOKIE_NAME = 'orteca_admin_session';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_UPLOAD_BYTES = IS_VERCEL ? 3 * 1024 * 1024 : 8 * 1024 * 1024;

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

function signSessionToken(secret: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      exp: Date.now() + SESSION_TTL_MS,
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(
  token: string | undefined,
  secret: string
): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as { role?: string; exp?: number };
    return (
      parsed.role === 'admin' &&
      typeof parsed.exp === 'number' &&
      parsed.exp > Date.now()
    );
  } catch {
    return false;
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
          const status: ProductSaleStatus = VALID_STATUSES.has(item.status)
            ? item.status
            : 'BOTH';

          return {
            id: sanitizeText(item.id, `work-${idx + 1}`, 80),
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
              600
            ),
            status,
            sizes: normalizeSizes(item.sizes),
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
  };

  const orderEmail = sanitizeText(raw.orderEmail, defaults.orderEmail, 160);
  const whatsappNumber = normalizeWhatsappNumber(
    typeof raw.whatsappNumber === 'string' && raw.whatsappNumber.trim()
      ? raw.whatsappNumber
      : DEFAULT_WHATSAPP_NUMBER
  );

  return migrateLegacyStoreData({
    products,
    heroMedia,
    promoPopup,
    orderEmail,
    whatsappNumber,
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

  const app = express();
  app.use(express.json({ limit: '15mb' }));

  const isAuthenticated = (req: Request): boolean => {
    const cookies = parseCookies(req.headers.cookie);
    return verifySessionToken(cookies[COOKIE_NAME], sessionSecret);
  };

  const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    if (!isAuthenticated(req)) {
      res
        .status(401)
        .json({ error: 'Unauthorized. Silakan login terlebih dahulu.' });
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
    res.json({ authenticated: isAuthenticated(req) });
  });

  app.post('/api/admin/login', (req, res) => {
    const submitted =
      typeof req.body?.password === 'string' ? req.body.password : '';
    if (!submitted || !safeEqualStrings(submitted, adminPassword)) {
      res.status(401).json({ error: 'Password admin tidak sesuai.' });
      return;
    }
    const token = signSessionToken(sessionSecret);
    const isSecure =
      req.secure || req.headers['x-forwarded-proto'] === 'https';
    const cookieParts = [
      `${COOKIE_NAME}=${encodeURIComponent(token)}`,
      'HttpOnly',
      'Path=/',
      'SameSite=Lax',
      `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
    ];
    if (isSecure) cookieParts.push('Secure');
    res.setHeader('Set-Cookie', cookieParts.join('; '));
    res.json({ authenticated: true });
  });

  app.post('/api/admin/logout', (_req, res) => {
    res.setHeader(
      'Set-Cookie',
      `${COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`
    );
    res.json({ authenticated: false });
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
