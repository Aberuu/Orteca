export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'WAITING_VERIFICATION'
  | 'PAID'
  | 'IN_PRODUCTION'
  | 'SHIPPED'
  | 'REJECTED'
  | 'CANCELLED';

export type AdminOrderAction =
  | 'APPROVE_PAID'
  | 'START_PRODUCTION'
  | 'MARK_SHIPPED'
  | 'REJECT_PROOF'
  | 'CANCEL';

export interface ShippingZoneOption {
  id: string;
  label: string;
  description: string;
  priceIdr: number;
}

export interface QrisSettings {
  enabled: boolean;
  qrisImageUrl: string;
  merchantName: string;
  instructions: string;
  useUniqueCode: boolean;
  paymentWindowHours: number;
}

export interface OrderItemSnapshot {
  productId: string;
  indexNumber: string;
  seriesTitle: string;
  printTitle: string;
  sizeLabel: string;
  teeType?: string;
  orderType: 'PURCHASE' | 'PRE-ORDER';
  quantity: number;
  unitPriceIdr: number;
  lineTotalIdr: number;
  image: string;
}

export type ProofStorageKind =
  | 'supabase_private'
  | 'vercel_blob'
  | 'local_private';

export interface StoreOrder {
  id: string;
  orderCode: string;
  status: OrderStatus;
  customerName: string;
  customerEmail: string;
  customerWhatsapp: string;
  shippingAddress: string;
  shippingCity: string;
  shippingZoneId: string;
  shippingZoneLabel: string;
  items: OrderItemSnapshot[];
  subtotalIdr: number;
  shippingCostIdr: number;
  uniqueCode: number;
  totalIdr: number;
  paymentMethod: 'QRIS_MANUAL';
  paymentProofUrl?: string;
  paymentProofStorage?: ProofStorageKind;
  proofUploadedAt?: string;
  trackingCourier?: string;
  trackingNumber?: string;
  customerNote?: string;
  adminNote?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
}

export interface AdminOrderView extends StoreOrder {
  paymentProofPreviewUrl?: string;
}

export interface PublicOrderStatusView {
  orderCode: string;
  status: OrderStatus;
  customerNameFirst: string;
  shippingCity: string;
  shippingZoneLabel: string;
  items: OrderItemSnapshot[];
  subtotalIdr: number;
  shippingCostIdr: number;
  uniqueCode: number;
  totalIdr: number;
  hasPaymentProof: boolean;
  proofUploadedAt?: string;
  trackingCourier?: string;
  trackingNumber?: string;
  rejectionReason?: string;
  customerNote?: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  qris?: {
    merchantName: string;
    qrisImageUrl: string;
    instructions: string;
  };
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; shortLabel: string; tone: 'muted' | 'accent' | 'light' | 'error' }
> = {
  PENDING_PAYMENT: {
    label: 'Menunggu Pembayaran QRIS',
    shortLabel: 'MENUNGGU BAYAR',
    tone: 'muted',
  },
  WAITING_VERIFICATION: {
    label: 'Bukti Terkirim, Menunggu Validasi Admin',
    shortLabel: 'PERLU VALIDASI',
    tone: 'accent',
  },
  PAID: {
    label: 'Pembayaran Lunas (Antrean PO)',
    shortLabel: 'LUNAS / PO',
    tone: 'light',
  },
  IN_PRODUCTION: {
    label: 'Sedang Diproses / Dicetak (Pre-Order)',
    shortLabel: 'PRODUKSI PO',
    tone: 'accent',
  },
  SHIPPED: {
    label: 'Dikirim ke Ekspedisi',
    shortLabel: 'DIKIRIM',
    tone: 'light',
  },
  REJECTED: {
    label: 'Bukti Ditolak, Unggah Ulang Bukti Valid',
    shortLabel: 'DITOLAK',
    tone: 'error',
  },
  CANCELLED: {
    label: 'Pesanan Dibatalkan',
    shortLabel: 'DIBATALKAN',
    tone: 'muted',
  },
};

export const DEFAULT_SHIPPING_ZONES: ShippingZoneOption[] = [
  {
    id: 'jabodetabek',
    label: 'Jabodetabek',
    description: 'Jakarta, Bogor, Depok, Tangerang, Bekasi',
    priceIdr: 0,
  },
  {
    id: 'jawa',
    label: 'Pulau Jawa',
    description: 'Jawa Barat, Jawa Tengah, DI Yogyakarta, Jawa Timur, Banten',
    priceIdr: 0,
  },
  {
    id: 'luar-jawa',
    label: 'Luar Pulau Jawa',
    description:
      'Sumatera, Kalimantan, Sulawesi, Bali, Nusa Tenggara, Maluku, Papua',
    priceIdr: 0,
  },
];

export const DEFAULT_QRIS_SETTINGS: QrisSettings = {
  enabled: true,
  qrisImageUrl: '',
  merchantName: 'ORTECA COMPANY',
  instructions:
    'Scan kode QRIS di atas via e-wallet atau m-banking, transfer tepat sesuai Total Tagihan, lalu unggah screenshot bukti pembayaran.',
  useUniqueCode: true,
  paymentWindowHours: 24,
};
