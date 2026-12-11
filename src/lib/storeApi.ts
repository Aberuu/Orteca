import {
  AdminOrderAction,
  AdminOrderView,
  OrderStatus,
  PublicOrderStatusView,
} from '../data/orders';
import { StoreData } from '../data/portfolio';

export const ALLOWED_UPLOAD_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

const MAX_CLIENT_UPLOAD_BYTES = 15 * 1024 * 1024;
const MAX_PROOF_SOURCE_BYTES = 15 * 1024 * 1024;
// Keep decoded image payload <= 2.6 MB so base64 JSON stays below Vercel's 4.5 MB body limit.
const MAX_SAFE_BINARY_BYTES = Math.floor(2.6 * 1024 * 1024);

function stripHtmlTags(raw: string): string {
  return raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function estimateBase64Bytes(dataUrlOrB64: string): number {
  const cleaned = dataUrlOrB64.replace(/^data:[^;]+;base64,/, '');
  return Math.floor((cleaned.length * 3) / 4);
}

async function parseErrorMessage(
  response: Response,
  fallback: string
): Promise<string> {
  const contentType = response.headers.get('content-type') || '';
  const bodyText = await response.text().catch(() => '');

  if (contentType.includes('application/json') && bodyText) {
    try {
      const data = JSON.parse(bodyText) as { error?: string };
      if (data?.error) return data.error;
    } catch {
      // Ignore malformed JSON responses and fall back cleanly below.
    }
  }

  if (response.status === 413) {
    return 'Ukuran gambar melebihi batas payload server (4.5 MB di Vercel). Perkecil file atau ulangi agar sistem mengompresi lebih kecil.';
  }

  if (response.ok && /<!doctype html|<div id="root"/i.test(bodyText)) {
    return 'Server Express (/api) belum aktif di port ini. Hentikan proses Vite lama lalu jalankan ulang npm run dev.';
  }

  if (!response.ok) {
    const snippet = stripHtmlTags(bodyText).slice(0, 140);
    return snippet
      ? `${fallback} (HTTP ${response.status}: ${snippet})`
      : `${fallback} (HTTP ${response.status})`;
  }

  return fallback;
}

export interface AdminSessionStatus {
  authenticated: boolean;
  expiresAt: number | null;
  ttlSeconds: number;
}

export class AdminSessionExpiredError extends Error {
  constructor(message = 'Sesi admin telah berakhir. Silakan login kembali.') {
    super(message);
    this.name = 'AdminSessionExpiredError';
  }
}

const DEFAULT_SESSION_TTL_SECONDS = 45 * 60;
const sessionExpiredListeners = new Set<(message: string) => void>();

export function onAdminSessionExpired(
  listener: (message: string) => void
): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

async function throwAdminRequestError(
  response: Response,
  fallback: string
): Promise<never> {
  if (response.status === 401) {
    const message = await parseErrorMessage(
      response,
      'Sesi admin telah berakhir. Silakan login kembali.'
    );
    for (const listener of sessionExpiredListeners) {
      listener(message);
    }
    throw new AdminSessionExpiredError(message);
  }
  throw new Error(await parseErrorMessage(response, fallback));
}

export async function fetchStoreData(): Promise<StoreData> {
  const response = await fetch('/api/store', {
    credentials: 'same-origin',
  });
  const contentType = response.headers.get('content-type') || '';
  if (!response.ok || !contentType.includes('application/json')) {
    throw new Error(
      await parseErrorMessage(response, 'Gagal memuat data toko dari server.')
    );
  }
  return (await response.json()) as StoreData;
}

export async function checkAdminSession(): Promise<AdminSessionStatus> {
  const response = await fetch('/api/admin/session', {
    credentials: 'same-origin',
  });
  if (!response.ok) {
    return {
      authenticated: false,
      expiresAt: null,
      ttlSeconds: DEFAULT_SESSION_TTL_SECONDS,
    };
  }
  const data = (await response.json()) as {
    authenticated?: boolean;
    expiresAt?: number | null;
    ttlSeconds?: number;
  };
  const authenticated = Boolean(data.authenticated);
  return {
    authenticated,
    expiresAt:
      authenticated && typeof data.expiresAt === 'number'
        ? data.expiresAt
        : null,
    ttlSeconds:
      typeof data.ttlSeconds === 'number' && data.ttlSeconds > 0
        ? data.ttlSeconds
        : DEFAULT_SESSION_TTL_SECONDS,
  };
}

export async function loginAdmin(password: string): Promise<AdminSessionStatus> {
  const response = await fetch('/api/admin/login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  const contentType = response.headers.get('content-type') || '';
  if (!response.ok || !contentType.includes('application/json')) {
    throw new Error(await parseErrorMessage(response, 'Login admin gagal.'));
  }
  const data = (await response.json()) as {
    authenticated?: boolean;
    expiresAt?: number | null;
    ttlSeconds?: number;
  };
  const ttlSeconds =
    typeof data.ttlSeconds === 'number' && data.ttlSeconds > 0
      ? data.ttlSeconds
      : DEFAULT_SESSION_TTL_SECONDS;
  return {
    authenticated: true,
    expiresAt:
      typeof data.expiresAt === 'number'
        ? data.expiresAt
        : Date.now() + ttlSeconds * 1000,
    ttlSeconds,
  };
}

export async function logoutAdmin(): Promise<void> {
  await fetch('/api/admin/logout', {
    method: 'POST',
    credentials: 'same-origin',
  });
}

function isJsonResponse(response: Response): boolean {
  const contentType = response.headers.get('content-type') || '';
  return response.ok && contentType.includes('application/json');
}

export async function saveStoreData(store: StoreData): Promise<StoreData> {
  const response = await fetch('/api/admin/store', {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(store),
  });
  if (!isJsonResponse(response)) {
    await throwAdminRequestError(
      response,
      'Gagal menyimpan perubahan ke server.'
    );
  }
  return (await response.json()) as StoreData;
}

export async function resetStoreData(): Promise<StoreData> {
  const response = await fetch('/api/admin/reset', {
    method: 'POST',
    credentials: 'same-origin',
  });
  if (!isJsonResponse(response)) {
    await throwAdminRequestError(response, 'Gagal mereset data katalog.');
  }
  return (await response.json()) as StoreData;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

async function prepareImageUploadPayload(
  file: File,
  options: {
    thresholdBytes: number;
    maxDim: number;
    targetMaxBytes: number;
  }
): Promise<{ mimeType: string; dataBase64: string }> {
  if (file.size <= options.thresholdBytes) {
    return {
      mimeType: file.type,
      dataBase64: await readFileAsDataUrl(file),
    };
  }

  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return {
      mimeType: file.type,
      dataBase64: await readFileAsDataUrl(file),
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal memuat preview gambar.'));
      el.src = objectUrl;
    });

    const preserveAlpha = file.type === 'image/png' || file.type === 'image/webp';
    const attempts: { dimCap: number; mime: string; quality: number }[] =
      preserveAlpha
        ? [
            { dimCap: options.maxDim, mime: 'image/webp', quality: 0.9 },
            { dimCap: options.maxDim, mime: 'image/webp', quality: 0.8 },
            {
              dimCap: Math.min(1600, options.maxDim),
              mime: 'image/webp',
              quality: 0.72,
            },
            { dimCap: options.maxDim, mime: 'image/jpeg', quality: 0.86 },
            {
              dimCap: Math.min(1600, options.maxDim),
              mime: 'image/jpeg',
              quality: 0.78,
            },
            {
              dimCap: Math.min(1280, options.maxDim),
              mime: 'image/jpeg',
              quality: 0.7,
            },
          ]
        : [
            { dimCap: options.maxDim, mime: 'image/jpeg', quality: 0.88 },
            { dimCap: options.maxDim, mime: 'image/jpeg', quality: 0.78 },
            {
              dimCap: Math.min(1600, options.maxDim),
              mime: 'image/jpeg',
              quality: 0.76,
            },
            {
              dimCap: Math.min(1280, options.maxDim),
              mime: 'image/jpeg',
              quality: 0.68,
            },
          ];

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        mimeType: file.type,
        dataBase64: await readFileAsDataUrl(file),
      };
    }

    let lastCandidate: { mimeType: string; dataBase64: string } | null = null;
    for (const step of attempts) {
      const scale = Math.min(1, step.dimCap / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      canvas.width = width;
      canvas.height = height;
      ctx.clearRect(0, 0, width, height);
      if (step.mime === 'image/jpeg') {
        ctx.fillStyle = '#090909';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL(step.mime, step.quality);
      const semiIdx = dataUrl.indexOf(';');
      const outMime = dataUrl.startsWith(`data:${step.mime}`)
        ? step.mime
        : semiIdx > 5
          ? dataUrl.slice(5, semiIdx)
          : step.mime;
      lastCandidate = { mimeType: outMime, dataBase64: dataUrl };
      if (estimateBase64Bytes(dataUrl) <= options.targetMaxBytes) {
        return lastCandidate;
      }
    }

    if (lastCandidate) {
      return lastCandidate;
    }
    return {
      mimeType: file.type,
      dataBase64: await readFileAsDataUrl(file),
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadImageFile(file: File): Promise<string> {
  if (
    !ALLOWED_UPLOAD_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_UPLOAD_MIME_TYPES)[number]
    )
  ) {
    throw new Error('Format gambar harus JPG, PNG, atau WEBP.');
  }
  if (file.size === 0 || file.size > MAX_CLIENT_UPLOAD_BYTES) {
    throw new Error('Ukuran file maksimal 15 MB sebelum kompresi.');
  }

  const prepared = await prepareImageUploadPayload(file, {
    thresholdBytes: Math.floor(1.5 * 1024 * 1024),
    maxDim: 2200,
    targetMaxBytes: MAX_SAFE_BINARY_BYTES,
  });
  if (estimateBase64Bytes(prepared.dataBase64) > MAX_SAFE_BINARY_BYTES) {
    throw new Error(
      'Ukuran foto masih terlalu besar setelah kompresi (batas aman Vercel 2.6 MB). Pilih file resolusi lebih kecil.'
    );
  }

  const response = await fetch('/api/admin/upload', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mimeType: prepared.mimeType,
      dataBase64: prepared.dataBase64,
    }),
  });
  if (!isJsonResponse(response)) {
    await throwAdminRequestError(
      response,
      'Gagal mengunggah gambar ke server.'
    );
  }
  const payload = (await response.json()) as { url?: string };
  if (!payload.url) {
    throw new Error('Server tidak mengembalikan URL gambar.');
  }
  return payload.url;
}

export interface CreateOrderPayload {
  customerName: string;
  customerEmail: string;
  customerWhatsapp: string;
  shippingAddress: string;
  shippingProvince?: string;
  shippingCity: string;
  shippingZoneId: string;
  customerNote?: string;
  items: {
    productId: string;
    sizeLabel: string;
    teeType?: string;
    quantity: number;
  }[];
}

export async function createOrder(
  payload: CreateOrderPayload
): Promise<PublicOrderStatusView> {
  const response = await fetch('/api/orders', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!isJsonResponse(response)) {
    throw new Error(
      await parseErrorMessage(response, 'Gagal membuat pesanan QRIS.')
    );
  }
  const data = (await response.json()) as { order?: PublicOrderStatusView };
  if (!data.order) {
    throw new Error('Server tidak mengembalikan data pesanan.');
  }
  return data.order;
}

export async function lookupOrderStatus(
  orderCode: string,
  contact: string
): Promise<PublicOrderStatusView> {
  const response = await fetch('/api/orders/lookup', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderCode, contact }),
  });
  if (!isJsonResponse(response)) {
    throw new Error(
      await parseErrorMessage(
        response,
        'Pesanan tidak ditemukan atau kontak tidak sesuai.'
      )
    );
  }
  const data = (await response.json()) as { order?: PublicOrderStatusView };
  if (!data.order) {
    throw new Error('Data pesanan tidak tersedia.');
  }
  return data.order;
}

export async function uploadOrderProof(
  orderCode: string,
  contact: string,
  file: File
): Promise<PublicOrderStatusView> {
  if (
    !ALLOWED_UPLOAD_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_UPLOAD_MIME_TYPES)[number]
    )
  ) {
    throw new Error('Format bukti pembayaran harus JPG, PNG, atau WEBP.');
  }
  if (file.size === 0 || file.size > MAX_PROOF_SOURCE_BYTES) {
    throw new Error('Ukuran file bukti pembayaran terlalu besar (maksimal 15 MB sebelum kompresi).');
  }

  const compressed = await prepareImageUploadPayload(file, {
    thresholdBytes: 900 * 1024,
    maxDim: 1600,
    targetMaxBytes: Math.floor(1.8 * 1024 * 1024),
  });
  if (estimateBase64Bytes(compressed.dataBase64) > MAX_SAFE_BINARY_BYTES) {
    throw new Error(
      'Ukuran bukti bayar masih terlalu besar setelah kompresi. Gunakan screenshot lebih kecil.'
    );
  }
  const response = await fetch(
    `/api/orders/${encodeURIComponent(orderCode)}/proof`,
    {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contact,
        mimeType: compressed.mimeType,
        dataBase64: compressed.dataBase64,
      }),
    }
  );
  if (!isJsonResponse(response)) {
    throw new Error(
      await parseErrorMessage(response, 'Gagal mengunggah bukti pembayaran.')
    );
  }
  const data = (await response.json()) as { order?: PublicOrderStatusView };
  if (!data.order) {
    throw new Error('Server tidak mengembalikan pembaruan pesanan.');
  }
  return data.order;
}

export interface AdminOrdersResponse {
  orders: AdminOrderView[];
  counts: Record<OrderStatus, number>;
  totalCount: number;
}

export async function fetchAdminOrders(
  statusFilter = 'ALL'
): Promise<AdminOrdersResponse> {
  const query =
    statusFilter && statusFilter !== 'ALL'
      ? `?status=${encodeURIComponent(statusFilter)}`
      : '';
  const response = await fetch(`/api/admin/orders${query}`, {
    credentials: 'same-origin',
  });
  if (!isJsonResponse(response)) {
    await throwAdminRequestError(
      response,
      'Gagal memuat daftar pesanan admin.'
    );
  }
  return (await response.json()) as AdminOrdersResponse;
}

export async function updateAdminOrder(
  orderCode: string,
  patch: {
    action: AdminOrderAction;
    trackingCourier?: string;
    trackingNumber?: string;
    rejectionReason?: string;
    adminNote?: string;
  }
): Promise<AdminOrderView> {
  const response = await fetch(
    `/api/admin/orders/${encodeURIComponent(orderCode)}`,
    {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    }
  );
  if (!isJsonResponse(response)) {
    await throwAdminRequestError(response, 'Gagal memperbarui status pesanan.');
  }
  const data = (await response.json()) as { order?: AdminOrderView };
  if (!data.order) {
    throw new Error('Server tidak mengembalikan data pesanan yang diperbarui.');
  }
  return data.order;
}
