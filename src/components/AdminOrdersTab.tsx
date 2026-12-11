import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Package,
  RefreshCw,
  Truck,
  XCircle,
} from 'lucide-react';
import {
  AdminOrderAction,
  AdminOrderView,
  ORDER_STATUS_META,
  OrderStatus,
} from '../data/orders';
import { buildWhatsappUrl, formatPriceIdr } from '../data/portfolio';
import { fetchAdminOrders, updateAdminOrder } from '../lib/storeApi';

interface AdminOrdersTabProps {
  onPendingCountChange?: (count: number) => void;
}

const FILTER_OPTIONS: { id: 'ALL' | OrderStatus; label: string }[] = [
  { id: 'ALL', label: 'SEMUA' },
  { id: 'WAITING_VERIFICATION', label: 'PERLU VALIDASI' },
  { id: 'PENDING_PAYMENT', label: 'MENUNGGU BAYAR' },
  { id: 'PAID', label: 'LUNAS / PO' },
  { id: 'IN_PRODUCTION', label: 'PRODUKSI' },
  { id: 'SHIPPED', label: 'DIKIRIM' },
  { id: 'REJECTED', label: 'DITOLAK' },
  { id: 'CANCELLED', label: 'DIBATALKAN' },
];

const PREORDER_CLOSE_DATE = '22 December 2026';

function buildCustomerWhatsappMessage(order: AdminOrderView): string {
  return [
    `Halo ${order.customerName}, terkait pesanan ${order.orderCode} di Orteca Company.`,
    '',
    'Terima kasih sudah memesan. Pesanan kamu sudah kami terima dan saat ini sedang kami proses.',
    '',
    'Informasi pengiriman:',
    `Pesanan akan dikirim 2 minggu setelah masa preorder ditutup (masa preorder ditutup pada ${PREORDER_CLOSE_DATE}).`,
    '',
    'Kami akan menghubungi kamu kembali begitu pesanan sudah dikirim, lengkap dengan nomor resi. Jika ada pertanyaan, silakan balas pesan ini.',
    '',
    'Salam,',
    'Orteca Company',
  ].join('\n');
}

export function AdminOrdersTab({ onPendingCountChange }: AdminOrdersTabProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [orders, setOrders] = useState<AdminOrderView[]>([]);
  const [counts, setCounts] = useState<Partial<Record<OrderStatus, number>>>(
    {}
  );
  const [selectedCode, setSelectedCode] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const [courierInput, setCourierInput] = useState('');
  const [resiInput, setResiInput] = useState('');
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [adminNoteInput, setAdminNoteInput] = useState('');

  const loadOrders = async (filter = statusFilter) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetchAdminOrders(filter);
      setOrders(res.orders);
      setCounts(res.counts);
      onPendingCountChange?.(res.counts?.WAITING_VERIFICATION ?? 0);
      setSelectedCode((prev) =>
        res.orders.some((o) => o.orderCode === prev)
          ? prev
          : res.orders[0]?.orderCode ?? ''
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat data pesanan.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders(statusFilter);
  }, [statusFilter]);

  const selectedOrder =
    orders.find((o) => o.orderCode === selectedCode) ?? orders[0] ?? null;

  useEffect(() => {
    if (!selectedOrder) return;
    setCourierInput(selectedOrder.trackingCourier || '');
    setResiInput(selectedOrder.trackingNumber || '');
    setRejectReasonInput(selectedOrder.rejectionReason || '');
    setAdminNoteInput(selectedOrder.adminNote || '');
    setActionMessage(null);
  }, [selectedOrder?.orderCode]);

  const runAction = async (action: AdminOrderAction) => {
    if (!selectedOrder || actionBusy) return;
    setError(null);
    setActionMessage(null);
    setActionBusy(true);
    try {
      const updated = await updateAdminOrder(selectedOrder.orderCode, {
        action,
        trackingCourier: courierInput.trim(),
        trackingNumber: resiInput.trim(),
        rejectionReason: rejectReasonInput.trim(),
        adminNote: adminNoteInput.trim(),
      });
      setOrders((prev) =>
        prev.map((item) =>
          item.orderCode === updated.orderCode ? updated : item
        )
      );
      setActionMessage(
        `Status ${updated.orderCode} diperbarui ke ${ORDER_STATUS_META[updated.status].shortLabel}.`
      );
      void loadOrders(statusFilter);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memperbarui status order.'
      );
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#242424] bg-[#101010] p-4">
        <div className="flex flex-wrap items-center gap-2">
          {FILTER_OPTIONS.map((opt) => {
            const active = statusFilter === opt.id;
            const count =
              opt.id === 'ALL' ? undefined : (counts[opt.id] ?? 0);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`min-h-[44px] px-3 border font-mono text-[10px] uppercase tracking-[0.4px] transition-colors ${
                  active
                    ? 'border-[#5C85C7] bg-[#234B8A] text-[#F5F5F5]'
                    : 'border-[#262626] bg-[#090909] text-[#A3A3A3] hover:text-[#F5F5F5]'
                }`}
              >
                {opt.label}
                {typeof count === 'number' ? ` (${count})` : ''}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => loadOrders(statusFilter)}
          disabled={isLoading}
          className="min-h-[44px] px-3 inline-flex items-center gap-1.5 border border-[#3A3A3A] bg-[#090909] font-mono text-[10px] uppercase text-[#F5F5F5] hover:border-[#F5F5F5] disabled:opacity-50"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>MUAT ULANG</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="border border-[#FFB4AB]/50 bg-[#240B0D] px-4 py-3 text-[13px] text-[#FFB4AB]"
        >
          {error}
        </div>
      )}

      {actionMessage && (
        <div
          role="status"
          className="border border-[#F5F5F5] bg-[#141414] px-4 py-3 font-mono text-[12px] text-[#F5F5F5]"
        >
          {actionMessage}
        </div>
      )}

      {isLoading && orders.length === 0 ? (
        <div className="border border-[#242424] bg-[#101010] p-10 text-center font-mono text-[12px] uppercase text-[#A3A3A3]">
          MEMUAT DAFTAR PESANAN...
        </div>
      ) : orders.length === 0 ? (
        <div className="border border-[#242424] bg-[#101010] p-10 text-center font-mono text-[12px] uppercase text-[#A3A3A3]">
          BELUM ADA PESANAN PADA FILTER INI.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 flex flex-col gap-2">
            {orders.map((order) => {
              const selected = order.orderCode === selectedOrder?.orderCode;
              const meta = ORDER_STATUS_META[order.status];
              return (
                <button
                  key={order.orderCode}
                  type="button"
                  onClick={() => setSelectedCode(order.orderCode)}
                  className={`w-full text-left border p-3.5 flex flex-col gap-1.5 transition-colors ${
                    selected
                      ? 'border-[#5C85C7] bg-[#141414]'
                      : 'border-[#242424] bg-[#101010] hover:border-[#3A3A3A]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[12px] text-[#F5F5F5]">
                      {order.orderCode}
                    </span>
                    <span className="font-mono text-[10px] uppercase px-2 py-0.5 border border-[#3A3A3A] text-[#5C85C7]">
                      {meta.shortLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="text-[#F5F5F5] truncate">
                      {order.customerName}
                    </span>
                    <span className="font-mono text-[12px] tabular-nums text-[#F5F5F5] shrink-0">
                      {formatPriceIdr(order.totalIdr)}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-[#A3A3A3]">
                    {order.shippingCity} · {order.items.length} item ·{' '}
                    {new Date(order.createdAt).toLocaleDateString('id-ID')}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedOrder && (
            <div className="lg:col-span-7 border border-[#242424] bg-[#101010] p-5 flex flex-col gap-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#242424] pb-4">
                <div>
                  <span className="font-mono text-[10px] uppercase text-[#5C85C7]">
                    {ORDER_STATUS_META[selectedOrder.status].label}
                  </span>
                  <h2 className="font-mono text-[20px] text-[#F5F5F5] mt-0.5">
                    {selectedOrder.orderCode}
                  </h2>
                </div>
                <a
                  href={buildWhatsappUrl(
                    selectedOrder.customerWhatsapp,
                    buildCustomerWhatsappMessage(selectedOrder)
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-3 inline-flex items-center gap-1.5 border border-[#F5F5F5] font-mono text-[10px] uppercase text-[#F5F5F5] hover:bg-[#F5F5F5] hover:text-[#090909]"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>CHAT PEMBELI</span>
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[12px]">
                <div className="border border-[#242424] bg-[#090909] p-3.5 flex flex-col gap-1">
                  <span className="font-mono text-[10px] uppercase text-[#A3A3A3]">
                    DATA PEMBELI
                  </span>
                  <p className="text-[#F5F5F5]">{selectedOrder.customerName}</p>
                  <p className="font-mono text-[#C4C4C4]">
                    +{selectedOrder.customerWhatsapp}
                  </p>
                  <p className="text-[#C4C4C4] break-all">
                    {selectedOrder.customerEmail}
                  </p>
                </div>

                <div className="border border-[#242424] bg-[#090909] p-3.5 flex flex-col gap-1">
                  <span className="font-mono text-[10px] uppercase text-[#A3A3A3]">
                    ALAMAT KIRIM ({selectedOrder.shippingZoneLabel})
                  </span>
                  <p className="text-[#F5F5F5]">
                    {selectedOrder.shippingAddress}
                  </p>
                  <p className="text-[#C4C4C4]">{selectedOrder.shippingCity}</p>
                  {selectedOrder.customerNote && (
                    <p className="text-[#5C85C7] mt-1">
                      Catatan: {selectedOrder.customerNote}
                    </p>
                  )}
                </div>
              </div>

              <div className="border border-[#242424] bg-[#090909] p-4 flex flex-col gap-2">
                <span className="font-mono text-[10px] uppercase text-[#A3A3A3]">
                  ITEM PRE-ORDER &amp; TAGIHAN
                </span>
                {selectedOrder.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between gap-2 text-[12px] border-b border-[#1E1E1E] pb-1.5"
                  >
                    <span className="text-[#F5F5F5]">
                      {item.printTitle} (
                      {item.teeType ? `${item.teeType}, ` : ''}Size{' '}
                      {item.sizeLabel}) x{item.quantity}
                    </span>
                    <span className="font-mono text-[#F5F5F5] tabular-nums">
                      {formatPriceIdr(item.lineTotalIdr)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between text-[12px] text-[#A3A3A3] pt-1">
                  <span>Ongkir ({selectedOrder.shippingZoneLabel})</span>
                  <span className="font-mono tabular-nums">
                    {formatPriceIdr(selectedOrder.shippingCostIdr, 'IDR 0')}
                  </span>
                </div>
                {selectedOrder.uniqueCode > 0 && (
                  <div className="flex justify-between text-[12px] text-[#A3A3A3]">
                    <span>Kode Unik</span>
                    <span className="font-mono tabular-nums">
                      IDR {selectedOrder.uniqueCode}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-[14px] text-[#F5F5F5] font-medium pt-1 border-t border-[#242424]">
                  <span>TOTAL TAGIHAN QRIS</span>
                  <span className="font-mono tabular-nums">
                    {formatPriceIdr(selectedOrder.totalIdr)}
                  </span>
                </div>
              </div>

              {/* Payment Proof Viewer */}
              <div className="border border-[#242424] bg-[#090909] p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] uppercase text-[#A3A3A3]">
                    BUKTI PEMBAYARAN PEMBELI
                  </span>
                  {selectedOrder.paymentProofPreviewUrl && (
                    <a
                      href={selectedOrder.paymentProofPreviewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[44px] px-2.5 inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#5C85C7] hover:underline"
                    >
                      <span>BUKA FULLSCREEN</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                </div>

                {selectedOrder.paymentProofPreviewUrl ? (
                  <img
                    src={selectedOrder.paymentProofPreviewUrl}
                    alt={`Bukti bayar ${selectedOrder.orderCode}`}
                    className="max-h-80 w-auto object-contain border border-[#242424] bg-[#050505]"
                  />
                ) : (
                  <p className="text-[12px] text-[#A3A3A3]">
                    Pembeli belum mengunggah screenshot bukti transfer QRIS.
                  </p>
                )}
              </div>

              {/* Admin Action Panel */}
              <div className="border-t border-[#242424] pt-4 flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => runAction('APPROVE_PAID')}
                    className="min-h-[44px] px-4 inline-flex items-center gap-1.5 bg-[#F5F5F5] text-[#090909] font-mono text-[11px] uppercase hover:bg-[#D4D4D4] disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>SETUJUI (LUNAS / MASUK PO)</span>
                  </button>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => runAction('START_PRODUCTION')}
                    className="min-h-[44px] px-4 inline-flex items-center gap-1.5 border border-[#5C85C7] bg-[#142238] text-[#F5F5F5] font-mono text-[11px] uppercase hover:bg-[#1E3352] disabled:opacity-50"
                  >
                    <Package className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>MULAI PRODUKSI (DICETAK)</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 border border-[#242424] bg-[#090909] p-3 items-end">
                  <div className="sm:col-span-4 flex flex-col gap-1">
                    <label
                      htmlFor="admin-tracking-courier"
                      className="font-mono text-[10px] uppercase text-[#B8B8B8]"
                    >
                      KURIR EKSPEDISI
                    </label>
                    <input
                      id="admin-tracking-courier"
                      type="text"
                      value={courierInput}
                      onChange={(e) => setCourierInput(e.target.value)}
                      placeholder="JNE / J&T / SICEPAT"
                      className="w-full min-h-[44px] bg-[#101010] border border-[#3A3A3A] px-3 py-2 text-[13px] text-[#F5F5F5] focus:border-[#F5F5F5] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-5 flex flex-col gap-1">
                    <label
                      htmlFor="admin-tracking-number"
                      className="font-mono text-[10px] uppercase text-[#B8B8B8]"
                    >
                      NOMOR RESI
                    </label>
                    <input
                      id="admin-tracking-number"
                      type="text"
                      value={resiInput}
                      onChange={(e) => setResiInput(e.target.value)}
                      placeholder="Masukkan nomor resi"
                      className="w-full min-h-[44px] bg-[#101010] border border-[#3A3A3A] px-3 py-2 font-mono text-[13px] text-[#F5F5F5] focus:border-[#F5F5F5] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => runAction('MARK_SHIPPED')}
                      className="w-full min-h-[44px] px-3 inline-flex items-center justify-center gap-1.5 border border-[#F5F5F5] text-[#F5F5F5] font-mono text-[10px] uppercase hover:bg-[#F5F5F5] hover:text-[#090909] disabled:opacity-50"
                    >
                      <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>KIRIM &amp; RESI</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 border border-[#242424] bg-[#090909] p-3 items-end">
                  <div className="sm:col-span-8 flex flex-col gap-1">
                    <label
                      htmlFor="admin-reject-reason"
                      className="font-mono text-[10px] uppercase text-[#B8B8B8]"
                    >
                      ALASAN PENOLAKAN BUKTI (BILA BUKTI TIDAK VALID)
                    </label>
                    <input
                      id="admin-reject-reason"
                      type="text"
                      value={rejectReasonInput}
                      onChange={(e) => setRejectReasonInput(e.target.value)}
                      placeholder="Contoh: Nominal transfer tidak sesuai atau foto buram"
                      className="w-full min-h-[44px] bg-[#101010] border border-[#3A3A3A] px-3 py-2 text-[13px] text-[#F5F5F5] focus:border-[#F5F5F5] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-4 flex gap-2">
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => runAction('REJECT_PROOF')}
                      className="flex-1 min-h-[44px] px-3 inline-flex items-center justify-center gap-1.5 border border-[#FFB4AB]/60 text-[#FFB4AB] font-mono text-[10px] uppercase hover:bg-[#240B0D] disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>TOLAK BUKTI</span>
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => runAction('CANCEL')}
                      className="min-h-[44px] px-3 border border-[#3A3A3A] text-[#A3A3A3] font-mono text-[10px] uppercase hover:text-[#F5F5F5] disabled:opacity-50"
                    >
                      BATALKAN
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
