import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import {
  DEFAULT_EDITION_CROP,
  DEFAULT_GALLERY_CROP,
  DEFAULT_HERO_CROP,
  DEFAULT_STORE_DATA,
  HeroMediaConfig,
  PhotoWork,
  PrintSizeOption,
  ProductSaleStatus,
  PromoPopupConfig,
  StoreData,
} from './src/data/portfolio';
import { clampCrop } from './src/lib/imageCrop';

dotenv.config({ path: '.env.local' });
dotenv.config();

const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST?.trim();
const DATA_DIR = path.resolve(process.env.ORTECA_DATA_DIR || 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const SECRET_FILE = path.join(DATA_DIR, '.session-secret');
const COOKIE_NAME = 'orteca_admin_session';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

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

function ensureStorageDirs(): void {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim()) {
    return process.env.SESSION_SECRET.trim();
  }
  ensureStorageDirs();
  if (fs.existsSync(SECRET_FILE)) {
    const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
    if (existing) return existing;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_FILE, generated, { encoding: 'utf8', mode: 0o600 });
  return generated;
}

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() || 'orteca-admin';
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

function verifySessionToken(token: string | undefined, secret: string): boolean {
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
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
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
    return [{ label: '50×70', dimensionsCm: '50 × 70 cm', priceGbp: 240 }];
  }
  const normalized: PrintSizeOption[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Partial<PrintSizeOption>;
    const price = Number(item.priceGbp);
    const label = sanitizeText(item.label, '50×70', 40);
    const dimensionsCm = sanitizeText(item.dimensionsCm, label, 80);
    normalized.push({
      label,
      dimensionsCm,
      priceGbp: Number.isFinite(price) && price >= 0 ? Math.round(price) : 0,
    });
  }
  return normalized.length > 0
    ? normalized
    : [{ label: '50×70', dimensionsCm: '50 × 70 cm', priceGbp: 240 }];
}

function normalizeStoreData(input: unknown): StoreData {
  const defaults = cloneDefaultStore();
  if (!input || typeof input !== 'object') return defaults;
  const raw = input as Partial<StoreData>;

  const products: PhotoWork[] = Array.isArray(raw.products)
    ? raw.products
        .filter((item): item is PhotoWork => Boolean(item && typeof item === 'object'))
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
              `SERIES ${idx + 1}`,
              60
            ),
            seriesTitle: sanitizeText(item.seriesTitle, 'UNTITLED SERIES', 100),
            printTitle: sanitizeText(item.printTitle, 'UNTITLED PRINT', 120),
            editionNumber: sanitizeText(
              item.editionNumber,
              'EDITION 01 / 25',
              60
            ),
            year: sanitizeText(item.year, '©2021', 20),
            location: sanitizeText(item.location, 'London', 120),
            image: sanitizeText(
              item.image,
              defaults.products[0].image,
              600
            ),
            ...(galleryImage ? { galleryImage } : {}),
            alt: sanitizeText(
              item.alt,
              `${sanitizeText(item.printTitle, 'Archival street photograph', 100)}`,
              240
            ),
            cameraSpecs: sanitizeText(
              item.cameraSpecs,
              '35mm Rangefinder Film',
              160
            ),
            paperStock: sanitizeText(
              item.paperStock,
              'Signed & numbered Hahnemühle Photo Rag 308gsm archival pigment print.',
              240
            ),
            curatorialNote: sanitizeText(
              item.curatorialNote,
              'Limited archival edition from the London collection.',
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
    targetWorkId: targetExists
      ? String(rawPopup.targetWorkId)
      : fallbackTarget,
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

  return { products, heroMedia, promoPopup, orderEmail };
}

function readStoreFile(): StoreData {
  ensureStorageDirs();
  if (!fs.existsSync(STORE_FILE)) {
    const initial = cloneDefaultStore();
    writeStoreFile(initial);
    return initial;
  }
  try {
    const text = fs.readFileSync(STORE_FILE, 'utf8');
    return normalizeStoreData(JSON.parse(text));
  } catch {
    return cloneDefaultStore();
  }
}

function writeStoreFile(data: StoreData): StoreData {
  ensureStorageDirs();
  const normalized = normalizeStoreData(data);
  const tmpFile = `${STORE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(normalized, null, 2), 'utf8');
  fs.renameSync(tmpFile, STORE_FILE);
  return normalized;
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

async function startServer() {
  ensureStorageDirs();
  const sessionSecret = getSessionSecret();
  const adminPassword = getAdminPassword();
  readStoreFile();

  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '15mb' }));

  const isAuthenticated = (req: Request): boolean => {
    const cookies = parseCookies(req.headers.cookie);
    return verifySessionToken(cookies[COOKIE_NAME], sessionSecret);
  };

  const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
    if (!isAuthenticated(req)) {
      res.status(401).json({ error: 'Unauthorized. Silakan login terlebih dahulu.' });
      return;
    }
    next();
  };

  app.get('/api/store', (_req, res) => {
    res.json(readStoreFile());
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

  app.put('/api/admin/store', requireAdmin, (req, res) => {
    const saved = writeStoreFile(req.body);
    res.json(saved);
  });

  app.post('/api/admin/reset', requireAdmin, (_req, res) => {
    const resetData = writeStoreFile(cloneDefaultStore());
    res.json(resetData);
  });

  app.post('/api/admin/upload', requireAdmin, (req, res) => {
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
    const cleaned = rawData.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
    if (!cleaned) {
      res.status(400).json({ error: 'Data gambar kosong.' });
      return;
    }

    const buffer = Buffer.from(cleaned, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({
        error: 'Ukuran file maksimal 8 MB.',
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
    const targetPath = path.join(UPLOADS_DIR, filename);
    fs.writeFileSync(targetPath, buffer);
    res.status(201).json({ url: `/uploads/${filename}` });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      maxAge: '7d',
      fallthrough: false,
    })
  );

  // Express error handler for missing upload or malformed JSON payloads
  app.use(
    (err: Error & { status?: number }, req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api')) {
        res.status(err.status || 400).json({ error: err.message || 'Bad request.' });
        return;
      }
      if (req.path.startsWith('/uploads')) {
        res.status(404).send('Image not found.');
        return;
      }
      next(err);
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve('dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Omit explicit host so Node binds dual-stack (IPv6 ::1 + IPv4 127.0.0.1) on Windows.
  const onListening = () => {
    const addr = httpServer.address();
    const activePort =
      typeof addr === 'object' && addr ? addr.port : PORT;
    console.log(
      `[orteca-server] Running on http://localhost:${activePort} (mode: ${process.env.NODE_ENV || 'development'})`
    );
    if (!process.env.ADMIN_PASSWORD) {
      console.log(
        '[orteca-server] ADMIN_PASSWORD not set in .env; using local default "orteca-admin".'
      );
    }
  };
  if (HOST) {
    httpServer.listen(PORT, HOST, onListening);
  } else {
    httpServer.listen(PORT, onListening);
  }
}

startServer().catch((err) => {
  console.error('[orteca-server] Failed to start:', err);
  process.exit(1);
});
