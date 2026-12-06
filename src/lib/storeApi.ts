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

const MAX_CLIENT_UPLOAD_BYTES = 8 * 1024 * 1024;
const MAX_PROOF_SOURCE_BYTES = 12 * 1024 * 1024;

async function parseErrorMessage(
  response: Response,
  fallback: string
): Promise<string> {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return 'Server Express (/api) belum aktif di port ini. Hentikan proses Vite lama lalu jalankan ulang npm run dev.';
  }
  try {
    const data = (await response.json()) as { error?: string };
    if (data?.error) return data.error;
  } catch {
    // Ignore malformed JSON responses and fall back to default message.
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

export async function saveStoreData(store: StoreData): Promise<StoreData> {
  const response = await fetch('/api/admin/store', {
    method: 'PUT',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(store),
  });
  if (!response.ok) {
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
  if (!response.ok) {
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

export async function uploadImageFile(file: File): Promise<string> {
  if (
    !ALLOWED_UPLOAD_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_UPLOAD_MIME_TYPES)[number]
    )
  ) {
    throw new Error('Format gambar harus JPG, PNG, atau WEBP.');
  }
  if (file.size === 0 || file.size > MAX_CLIENT_UPLOAD_BYTES) {
    throw new Error('Ukuran file maksimal 8 MB.');
  }

  const dataBase64 = await readFileAsDataUrl(file);
  const response = await fetch('/api/admin/upload', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mimeType: file.type,
      dataBase64,
    }),
  });
  if (!response.ok) {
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

// Downscale large phone screenshots cleanly so base64 payloads stay below Vercel's 4.5 MB function limit.
async function compressProofImage(
  file: File
): Promise<{ mimeType: string; dataBase64: string }> {
  if (file.size <= 900 * 1024) {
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
      el.onerror = () => reject(new Error('Gagal memuat preview gambar bukti bayar.'));
      el.src = objectUrl;
    });

    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return {
        mimeType: file.type,
        dataBase64: await readFileAsDataUrl(file),
      };
    }
    ctx.drawImage(img, 0, 0, width, height);
    const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.84);
    return {
      mimeType: 'image/jpeg',
      dataBase64: jpegDataUrl,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export interface CreateOrderPayload {
  customerName: string;
  customerEmail: string;
  customerWhatsapp: string;
  shippingAddress: string;
  shippingCity: string;
  shippingZoneId: string;
  customerNote?: string;
  items: {
    productId: string;
    sizeLabel: string;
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
  if (!response.ok) {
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
  if (!response.ok) {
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
    throw new Error('Ukuran file bukti pembayaran terlalu besar (maksimal 12 MB sebelum kompresi).');
  }

  const compressed = await compressProofImage(file);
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
  if (!response.ok) {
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
  if (!response.ok) {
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
  if (!response.ok) {
    await throwAdminRequestError(response, 'Gagal memperbarui status pesanan.');
  }
  const data = (await response.json()) as { order?: AdminOrderView };
  if (!data.order) {
    throw new Error('Server tidak mengembalikan data pesanan yang diperbarui.');
  }
  return data.order;
}
