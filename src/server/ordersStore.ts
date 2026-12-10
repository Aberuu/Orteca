import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Redis } from '@upstash/redis';
import {
  OrderItemSnapshot,
  OrderStatus,
  ProofStorageKind,
  PublicOrderStatusView,
  QrisSettings,
  StoreOrder,
} from '../data/orders.js';
import { normalizeWhatsappNumber } from '../data/portfolio.js';

const IS_VERCEL = Boolean(process.env.VERCEL);
const REDIS_ORDERS_KEY = 'orteca:orders';

export class ProofStorageUnavailableError extends Error {
  readonly statusCode = 503;

  constructor(message: string) {
    super(message);
    this.name = 'ProofStorageUnavailableError';
  }
}

function isVercelRuntime(): boolean {
  return IS_VERCEL || Boolean(process.env.VERCEL);
}

function getDataDir(): string {
  return path.resolve(process.env.ORTECA_DATA_DIR || 'data');
}

function getOrdersFilePath(): string {
  return path.join(getDataDir(), 'orders.json');
}

export function getProofsDir(): string {
  return path.join(getDataDir(), 'proofs');
}

export function getSupabaseAdminConfig(): {
  url: string;
  serviceRoleKey: string;
} | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey };
}

// Supports both legacy JWT service_role keys (eyJ...) and modern Supabase sb_secret_ keys.
export function buildSupabaseAdminHeaders(
  serviceRoleKey: string,
  extra?: Record<string, string>
): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: serviceRoleKey,
  };
  if (!serviceRoleKey.startsWith('sb_secret_')) {
    headers.Authorization = `Bearer ${serviceRoleKey}`;
  }
  return extra ? { ...headers, ...extra } : headers;
}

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

function ensureLocalOrderDirs(): void {
  if (IS_VERCEL) return;
  fs.mkdirSync(getDataDir(), { recursive: true });
  fs.mkdirSync(getProofsDir(), { recursive: true });
}

interface SupabaseOrderRow {
  id: string;
  order_code: string;
  status: OrderStatus;
  customer_name: string;
  customer_email: string;
  customer_whatsapp: string;
  shipping_address: string;
  shipping_city: string;
  shipping_zone_id: string;
  shipping_zone_label: string;
  items: OrderItemSnapshot[];
  subtotal_idr: number;
  shipping_cost_idr: number;
  unique_code: number;
  total_idr: number;
  payment_method: 'QRIS_MANUAL';
  payment_proof_url: string | null;
  payment_proof_storage: ProofStorageKind | null;
  proof_uploaded_at: string | null;
  tracking_courier: string | null;
  tracking_number: string | null;
  customer_note: string | null;
  admin_note: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  expires_at: string;
}

function fromSupabaseRow(row: SupabaseOrderRow): StoreOrder {
  return {
    id: row.id,
    orderCode: row.order_code,
    status: row.status,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerWhatsapp: row.customer_whatsapp,
    shippingAddress: row.shipping_address,
    shippingCity: row.shipping_city,
    shippingZoneId: row.shipping_zone_id,
    shippingZoneLabel: row.shipping_zone_label,
    items: Array.isArray(row.items) ? row.items : [],
    subtotalIdr: Number(row.subtotal_idr) || 0,
    shippingCostIdr: Number(row.shipping_cost_idr) || 0,
    uniqueCode: Number(row.unique_code) || 0,
    totalIdr: Number(row.total_idr) || 0,
    paymentMethod: 'QRIS_MANUAL',
    ...(row.payment_proof_url ? { paymentProofUrl: row.payment_proof_url } : {}),
    ...(row.payment_proof_storage
      ? { paymentProofStorage: row.payment_proof_storage }
      : {}),
    ...(row.proof_uploaded_at ? { proofUploadedAt: row.proof_uploaded_at } : {}),
    ...(row.tracking_courier ? { trackingCourier: row.tracking_courier } : {}),
    ...(row.tracking_number ? { trackingNumber: row.tracking_number } : {}),
    ...(row.customer_note ? { customerNote: row.customer_note } : {}),
    ...(row.admin_note ? { adminNote: row.admin_note } : {}),
    ...(row.rejection_reason ? { rejectionReason: row.rejection_reason } : {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    expiresAt: row.expires_at,
  };
}

function toSupabaseRow(order: StoreOrder): SupabaseOrderRow {
  return {
    id: order.id,
    order_code: order.orderCode,
    status: order.status,
    customer_name: order.customerName,
    customer_email: order.customerEmail,
    customer_whatsapp: order.customerWhatsapp,
    shipping_address: order.shippingAddress,
    shipping_city: order.shippingCity,
    shipping_zone_id: order.shippingZoneId,
    shipping_zone_label: order.shippingZoneLabel,
    items: order.items,
    subtotal_idr: order.subtotalIdr,
    shipping_cost_idr: order.shippingCostIdr,
    unique_code: order.uniqueCode,
    total_idr: order.totalIdr,
    payment_method: order.paymentMethod,
    payment_proof_url: order.paymentProofUrl ?? null,
    payment_proof_storage: order.paymentProofStorage ?? null,
    proof_uploaded_at: order.proofUploadedAt ?? null,
    tracking_courier: order.trackingCourier ?? null,
    tracking_number: order.trackingNumber ?? null,
    customer_note: order.customerNote ?? null,
    admin_note: order.adminNote ?? null,
    rejection_reason: order.rejectionReason ?? null,
    created_at: order.createdAt,
    updated_at: order.updatedAt,
    expires_at: order.expiresAt,
  };
}

function readLocalOrdersFile(): StoreOrder[] {
  ensureLocalOrderDirs();
  const ordersFile = getOrdersFilePath();
  if (!fs.existsSync(ordersFile)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(ordersFile, 'utf8'));
    return Array.isArray(parsed) ? (parsed as StoreOrder[]) : [];
  } catch {
    return [];
  }
}

function writeLocalOrdersFile(orders: StoreOrder[]): void {
  ensureLocalOrderDirs();
  const ordersFile = getOrdersFilePath();
  const tmpFile = `${ordersFile}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(orders, null, 2), 'utf8');
  fs.renameSync(tmpFile, ordersFile);
}

export function matchesOrderContact(order: StoreOrder, rawContact: string): boolean {
  const trimmed = rawContact.trim();
  if (!trimmed) return false;

  if (trimmed.includes('@')) {
    return trimmed.toLowerCase() === order.customerEmail.trim().toLowerCase();
  }

  const normalizedInputDigits = trimmed.replace(/\D/g, '');
  if (normalizedInputDigits.length < 6) return false;
  return (
    normalizeWhatsappNumber(trimmed) ===
    normalizeWhatsappNumber(order.customerWhatsapp)
  );
}

export function toPublicOrderView(
  order: StoreOrder,
  qrisSettings: QrisSettings
): PublicOrderStatusView {
  const showQris =
    order.status === 'PENDING_PAYMENT' || order.status === 'REJECTED';
  const firstToken = order.customerName.trim().split(/\s+/)[0] || 'Pembeli';

  return {
    orderCode: order.orderCode,
    status: order.status,
    customerNameFirst: firstToken,
    shippingCity: order.shippingCity,
    shippingZoneLabel: order.shippingZoneLabel,
    items: order.items,
    subtotalIdr: order.subtotalIdr,
    shippingCostIdr: order.shippingCostIdr,
    uniqueCode: order.uniqueCode,
    totalIdr: order.totalIdr,
    hasPaymentProof: Boolean(order.paymentProofUrl),
    ...(order.proofUploadedAt ? { proofUploadedAt: order.proofUploadedAt } : {}),
    ...(order.trackingCourier ? { trackingCourier: order.trackingCourier } : {}),
    ...(order.trackingNumber ? { trackingNumber: order.trackingNumber } : {}),
    ...(order.rejectionReason ? { rejectionReason: order.rejectionReason } : {}),
    ...(order.customerNote ? { customerNote: order.customerNote } : {}),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    expiresAt: order.expiresAt,
    ...(showQris
      ? {
          qris: {
            merchantName: qrisSettings.merchantName,
            qrisImageUrl: qrisSettings.qrisImageUrl,
            instructions: qrisSettings.instructions,
          },
        }
      : {}),
  };
}

export async function listOrders(): Promise<StoreOrder[]> {
  const sb = getSupabaseAdminConfig();
  if (sb) {
    const res = await fetch(
      `${sb.url}/rest/v1/orteca_orders?select=*&order=created_at.desc`,
      {
        headers: buildSupabaseAdminHeaders(sb.serviceRoleKey),
      }
    );
    if (!res.ok) {
      throw new Error(`Supabase orders read failed (${res.status}).`);
    }
    const rows = (await res.json()) as SupabaseOrderRow[];
    return Array.isArray(rows) ? rows.map(fromSupabaseRow) : [];
  }

  const redis = getRedisClient();
  if (redis) {
    const stored = await redis.get<unknown>(REDIS_ORDERS_KEY);
    return Array.isArray(stored) ? (stored as StoreOrder[]) : [];
  }

  if (IS_VERCEL) {
    if (process.env.SUPABASE_URL) {
      throw new Error(
        'Tambahkan SUPABASE_SERVICE_ROLE_KEY di Vercel Environment Variables untuk mengaktifkan tabel orteca_orders.'
      );
    }
    throw new Error(
      'Database order belum terhubung. Tambahkan SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY atau Upstash Redis di Vercel.'
    );
  }

  return readLocalOrdersFile().sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
}

export async function getOrderByCode(
  orderCode: string
): Promise<StoreOrder | null> {
  const normalizedCode = orderCode.trim().toUpperCase();
  if (!normalizedCode) return null;

  const sb = getSupabaseAdminConfig();
  if (sb) {
    const res = await fetch(
      `${sb.url}/rest/v1/orteca_orders?order_code=eq.${encodeURIComponent(normalizedCode)}&select=*&limit=1`,
      {
        headers: buildSupabaseAdminHeaders(sb.serviceRoleKey),
      }
    );
    if (!res.ok) {
      throw new Error(`Supabase order lookup failed (${res.status}).`);
    }
    const rows = (await res.json()) as SupabaseOrderRow[];
    return Array.isArray(rows) && rows[0] ? fromSupabaseRow(rows[0]) : null;
  }

  const orders = await listOrders();
  return (
    orders.find((item) => item.orderCode.toUpperCase() === normalizedCode) ??
    null
  );
}

export async function insertOrder(order: StoreOrder): Promise<StoreOrder> {
  const sb = getSupabaseAdminConfig();
  if (sb) {
    const res = await fetch(`${sb.url}/rest/v1/orteca_orders`, {
      method: 'POST',
      headers: buildSupabaseAdminHeaders(sb.serviceRoleKey, {
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      }),
      body: JSON.stringify(toSupabaseRow(order)),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Gagal menyimpan pesanan ke Supabase (${res.status}): ${errText}`);
    }
    const rows = (await res.json()) as SupabaseOrderRow[];
    return Array.isArray(rows) && rows[0] ? fromSupabaseRow(rows[0]) : order;
  }

  const redis = getRedisClient();
  if (redis) {
    const existing = await listOrders();
    const next = [order, ...existing];
    await redis.set(REDIS_ORDERS_KEY, next);
    return order;
  }

  if (IS_VERCEL) {
    throw new Error(
      'Database order belum siap. Pastikan SUPABASE_SERVICE_ROLE_KEY sudah diisi di Vercel.'
    );
  }

  const existing = readLocalOrdersFile();
  writeLocalOrdersFile([order, ...existing]);
  return order;
}

export async function updateOrderByCode(
  orderCode: string,
  updater: (current: StoreOrder) => StoreOrder
): Promise<StoreOrder | null> {
  const current = await getOrderByCode(orderCode);
  if (!current) return null;
  const updated = updater(current);

  const sb = getSupabaseAdminConfig();
  if (sb) {
    const res = await fetch(
      `${sb.url}/rest/v1/orteca_orders?order_code=eq.${encodeURIComponent(updated.orderCode)}`,
      {
        method: 'PATCH',
        headers: buildSupabaseAdminHeaders(sb.serviceRoleKey, {
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        }),
        body: JSON.stringify(toSupabaseRow(updated)),
      }
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Gagal memperbarui pesanan di Supabase (${res.status}): ${errText}`);
    }
    const rows = (await res.json()) as SupabaseOrderRow[];
    return Array.isArray(rows) && rows[0] ? fromSupabaseRow(rows[0]) : updated;
  }

  const redis = getRedisClient();
  if (redis) {
    const existing = await listOrders();
    const next = existing.map((item) =>
      item.orderCode === updated.orderCode ? updated : item
    );
    await redis.set(REDIS_ORDERS_KEY, next);
    return updated;
  }

  const existing = readLocalOrdersFile();
  const next = existing.map((item) =>
    item.orderCode === updated.orderCode ? updated : item
  );
  writeLocalOrdersFile(next);
  return updated;
}

export async function saveOrderProofImage(
  orderCode: string,
  buffer: Buffer,
  mimeType: string,
  ext: string
): Promise<{ storage: ProofStorageKind; storedPath: string }> {
  const filename = `${orderCode.toLowerCase()}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;

  const sb = getSupabaseAdminConfig();
  if (sb) {
    const objectKey = `proofs/${filename}`;
    const res = await fetch(
      `${sb.url}/storage/v1/object/orteca-proofs/${objectKey}`,
      {
        method: 'POST',
        headers: buildSupabaseAdminHeaders(sb.serviceRoleKey, {
          'Content-Type': mimeType,
          'x-upsert': 'true',
        }),
        body: new Uint8Array(buffer),
      }
    );
    if (res.ok) {
      return { storage: 'supabase_private', storedPath: objectKey };
    }
    console.error(
      `[orteca-orders] Supabase private bucket orteca-proofs upload failed with HTTP ${res.status}. Refusing public fallback.`
    );
    throw new ProofStorageUnavailableError(
      'Storage privat bukti pembayaran sedang tidak tersedia. Silakan coba beberapa saat lagi.'
    );
  }

  // Never fall back to public Vercel Blob for private customer payment proofs.
  if (isVercelRuntime()) {
    throw new ProofStorageUnavailableError(
      'Storage privat bukti pembayaran belum terkonfigurasi. Hubungi admin untuk bantuan.'
    );
  }

  ensureLocalOrderDirs();
  const targetPath = path.join(getProofsDir(), path.basename(filename));
  fs.writeFileSync(targetPath, buffer);
  return { storage: 'local_private', storedPath: path.basename(filename) };
}

export async function resolveAdminProofPreviewUrl(
  order: StoreOrder
): Promise<string | undefined> {
  if (!order.paymentProofUrl) return undefined;

  if (order.paymentProofStorage === 'supabase_private') {
    const sb = getSupabaseAdminConfig();
    if (sb) {
      try {
        const res = await fetch(
          `${sb.url}/storage/v1/object/sign/orteca-proofs/${order.paymentProofUrl}`,
          {
            method: 'POST',
            headers: buildSupabaseAdminHeaders(sb.serviceRoleKey, {
              'Content-Type': 'application/json',
            }),
            body: JSON.stringify({ expiresIn: 300 }),
          }
        );
        if (res.ok) {
          const data = (await res.json()) as { signedURL?: string };
          if (data?.signedURL) {
            return data.signedURL.startsWith('http')
              ? data.signedURL
              : `${sb.url}/storage/v1${data.signedURL}`;
          }
        }
      } catch (err) {
        console.error('[orteca-orders] Signed URL creation failed:', err);
      }
    }
  }

  if (order.paymentProofStorage === 'local_private') {
    return `/api/admin/orders/${encodeURIComponent(order.orderCode)}/proof-image`;
  }

  return order.paymentProofUrl;
}

export function getLocalProofFilePath(order: StoreOrder): string | null {
  if (
    order.paymentProofStorage !== 'local_private' ||
    !order.paymentProofUrl
  ) {
    return null;
  }
  const safeName = path.basename(order.paymentProofUrl);
  const fullPath = path.join(getProofsDir(), safeName);
  return fs.existsSync(fullPath) ? fullPath : null;
}
