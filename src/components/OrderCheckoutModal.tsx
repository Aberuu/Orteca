import { ChangeEvent, useEffect, useId, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  PackageCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  ORDER_STATUS_META,
  PublicOrderStatusView,
} from '../data/orders';
import {
  buildWhatsappUrl,
  formatPriceIdr,
  formatWhatsappDisplay,
} from '../data/portfolio';
import { uploadOrderProof } from '../lib/storeApi';
import { QrisPlaceholderGraphic } from './QrisPlaceholderGraphic';

interface OrderCheckoutModalProps {
  order: PublicOrderStatusView | null;
  verificationContact: string;
  whatsappNumber?: string;
  onOrderUpdated: (nextOrder: PublicOrderStatusView, contact?: string) => void;
  onClose: () => void;
}

const PO_PIPELINE_STEPS = [
  { key: 'PENDING_PAYMENT', label: '1. BAYAR QRIS' },
  { key: 'WAITING_VERIFICATION', label: '2. VALIDASI ADMIN' },
  { key: 'IN_PRODUCTION', label: '3. PROSES PO' },
  { key: 'SHIPPED', label: '4. DIKIRIM' },
] as const;

function getStepIndex(status: PublicOrderStatusView['status']): number {
  switch (status) {
    case 'PENDING_PAYMENT':
    case 'REJECTED':
      return 0;
    case 'WAITING_VERIFICATION':
      return 1;
    case 'PAID':
    case 'IN_PRODUCTION':
      return 2;
    case 'SHIPPED':
      return 3;
    default:
      return -1;
  }
}

export function OrderCheckoutModal({
  order,
  verificationContact,
  whatsappNumber,
  onOrderUpdated,
  onClose,
}: OrderCheckoutModalProps) {
  const proofInputId = useId();
  const modalBodyRef = useRef<HTMLDivElement | null>(null);
  const [contactInput, setContactInput] = useState(verificationContact);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submittedInSessionCode, setSubmittedInSessionCode] = useState<string | null>(
    null
  );
  const [copiedField, setCopiedField] = useState<
    'code' | 'total' | 'resi' | null
  >(null);

  useEffect(() => {
    setContactInput(verificationContact);
  }, [verificationContact, order?.orderCode]);

  useEffect(() => {
    setSelectedFile(null);
    setUploadError(null);
    setSubmittedInSessionCode(null);
  }, [order?.orderCode]);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  useEffect(() => {
    if (!order) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [order, onClose]);

  if (!order) return null;

  const statusMeta = ORDER_STATUS_META[order.status];
  const stepIndex = getStepIndex(order.status);
  const canUploadProof =
    order.status === 'PENDING_PAYMENT' || order.status === 'REJECTED';
  const effectiveContact = (
    verificationContact.trim() || contactInput.trim()
  ).trim();
  const waDisplay = formatWhatsappDisplay(whatsappNumber);
  const waFollowupHref = buildWhatsappUrl(
    whatsappNumber,
    `Halo Admin Orteca Company, saya ingin konfirmasi pesanan ${order.orderCode} (${statusMeta.label}).`
  );

  const handleCopy = async (
    value: string,
    field: 'code' | 'total' | 'resi'
  ) => {
    if (!navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2200);
    } catch {
      // Ignore clipboard permission denials cleanly.
    }
  };

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    e.target.value = '';
    setUploadError(null);
    setSelectedFile(file);
  };

  const handleSubmitProof = async () => {
    if (!selectedFile || isUploading) return;
    if (!effectiveContact) {
      setUploadError('Masukkan email atau nomor WhatsApp pemesan untuk verifikasi.');
      return;
    }
    setUploadError(null);
    setIsUploading(true);
    try {
      const updated = await uploadOrderProof(
        order.orderCode,
        effectiveContact,
        selectedFile
      );
      setSelectedFile(null);
      setSubmittedInSessionCode(updated.orderCode);
      onOrderUpdated(updated, effectiveContact);
      const reduceMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.requestAnimationFrame(() => {
        modalBodyRef.current?.scrollTo({
          top: 0,
          behavior: reduceMotion ? 'auto' : 'smooth',
        });
      });
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Gagal mengunggah bukti pembayaran.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pembayaran dan status pesanan ${order.orderCode}`}
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div className="w-full max-w-2xl bg-[#090909] text-[#F5F5F5] border border-[#2A2A2A] max-h-[92svh] flex flex-col">
        <header className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-[#242424]">
          <div className="min-w-0">
            <span className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#5C85C7] block">
              INVOICE &amp; STATUS PRE-ORDER
            </span>
            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
              <h2 className="font-mono text-[16px] sm:text-[18px] tracking-[0.4px] uppercase text-[#F5F5F5]">
                {order.orderCode}
              </h2>
              <button
                type="button"
                onClick={() => handleCopy(order.orderCode, 'code')}
                aria-label="Salin kode pesanan"
                className="min-h-[44px] px-2.5 inline-flex items-center gap-1 border border-[#2C2C2C] font-mono text-[10px] uppercase text-[#C4C4C4] hover:border-[#F5F5F5] hover:text-[#F5F5F5]"
              >
                {copiedField === 'code' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#5C85C7]" aria-hidden="true" />
                    <span>TERSALIN</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>SALIN</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal pesanan"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-[#2C2C2C] text-[#F5F5F5] hover:border-[#F5F5F5] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div
          ref={modalBodyRef}
          className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 flex flex-col gap-5"
        >
          {order.status === 'WAITING_VERIFICATION' && (
            <section
              data-testid="order-proof-confirmation"
              aria-label="Konfirmasi checkout dan bukti pembayaran berhasil"
              className="border border-[#5C85C7] bg-[#142238]/75 p-4 sm:p-5 flex flex-col gap-4"
            >
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="w-5 h-5 text-[#5C85C7] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.6px] text-[#5C85C7]">
                    {submittedInSessionCode === order.orderCode
                      ? 'CHECKOUT & BUKTI TRANSFER BERHASIL'
                      : 'BUKTI TRANSFER SUDAH TERKIRIM'}
                  </span>
                  <h3 className="text-[17px] sm:text-[19px] font-light leading-[24px] uppercase tracking-[0.3px] text-[#F5F5F5]">
                    {submittedInSessionCode === order.orderCode
                      ? 'PESANAN & BUKTI TRANSFER BERHASIL'
                      : 'PEMBAYARAN BERHASIL DIKIRIM'}
                  </h3>
                  <p className="text-[13px] leading-[20px] text-[#E5E5E5] text-pretty">
                    Bukti pembayaran Anda sudah tersimpan di sistem. Pesanan{' '}
                    <strong className="font-mono text-[#F5F5F5]">
                      {order.orderCode}
                    </strong>{' '}
                    berhasil diproses, sekarang Anda tinggal menunggu chat dari
                    Admin ke WhatsApp Anda jika sudah di-ACC.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-[#5C85C7]/35 pt-3 text-[11px] font-mono">
                <div className="border border-[#2A2A2A] bg-[#090909]/90 px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[#A3A3A3] uppercase">KODE ORDER</span>
                  <span className="text-[#F5F5F5] tabular-nums">
                    {order.orderCode}
                  </span>
                </div>
                <div className="border border-[#2A2A2A] bg-[#090909]/90 px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[#A3A3A3] uppercase">TOTAL TRANSFER</span>
                  <span className="text-[#F5F5F5] tabular-nums">
                    {formatPriceIdr(order.totalIdr)}
                  </span>
                </div>
              </div>

              <p className="text-[12px] leading-[18px] text-[#B8B8B8]">
                Simpan kode pesanan di atas untuk memantau status validasi,
                proses PO, atau nomor resi sewaktu-waktu melalui menu{' '}
                <strong className="font-mono font-normal text-[#F5F5F5]">
                  CEK ORDER
                </strong>
                .
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center bg-[#F5F5F5] text-[#090909] font-mono text-[11px] uppercase tracking-[0.7px] hover:bg-[#D4D4D4] transition-colors duration-150 cursor-pointer whitespace-nowrap"
                >
                  SELESAI &amp; KEMBALI KE KATALOG
                </button>
                <a
                  href={waFollowupHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2.5 inline-flex items-center justify-center gap-2 border border-[#F5F5F5]/70 bg-[#090909]/80 font-mono text-[11px] uppercase text-[#F5F5F5] hover:bg-[#F5F5F5] hover:text-[#090909] transition-colors duration-150 whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>CHAT ADMIN WA ({waDisplay})</span>
                </a>
              </div>
            </section>
          )}

          {/* Status Banner & Pipeline */}
          <div className="border border-[#242424] bg-[#101010] p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.4px] text-[#A3A3A3]">
                STATUS SAAT INI
              </span>
              <span
                className={`px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.4px] border ${
                  statusMeta.tone === 'error'
                    ? 'border-[#FFB4AB] text-[#FFB4AB] bg-[#240B0D]'
                    : statusMeta.tone === 'accent'
                      ? 'border-[#5C85C7] text-[#F5F5F5] bg-[#142238]'
                      : statusMeta.tone === 'light'
                        ? 'border-[#F5F5F5] bg-[#F5F5F5] text-[#090909]'
                        : 'border-[#3A3A3A] text-[#D4D4D4] bg-[#090909]'
                }`}
              >
                {statusMeta.shortLabel}
              </span>
            </div>
            <p className="text-[13px] leading-[19px] text-[#F5F5F5]">
              {statusMeta.label}
            </p>

            {order.status !== 'CANCELLED' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
                {PO_PIPELINE_STEPS.map((step, idx) => {
                  const done = stepIndex > idx;
                  const active = stepIndex === idx;
                  return (
                    <div
                      key={step.key}
                      className={`px-2 py-2 border font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.3px] ${
                        done
                          ? 'border-[#F5F5F5] bg-[#1A1A1A] text-[#F5F5F5]'
                          : active
                            ? 'border-[#5C85C7] bg-[#142238] text-[#F5F5F5]'
                            : 'border-[#242424] bg-[#090909] text-[#737373]'
                      }`}
                    >
                      {step.label}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {order.status === 'REJECTED' && order.rejectionReason && (
            <div
              role="alert"
              className="border border-[#FFB4AB]/60 bg-[#240B0D] p-3.5 text-[12px] leading-[18px] text-[#FFB4AB]"
            >
              <strong className="font-mono uppercase block text-[10px] mb-1">
                ALASAN PENOLAKAN ADMIN
              </strong>
              <span>{order.rejectionReason}</span>
            </div>
          )}

          {order.status === 'SHIPPED' && order.trackingNumber && (
            <div className="border border-[#F5F5F5] bg-[#141414] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <PackageCheck
                  className="w-5 h-5 text-[#5C85C7] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <span className="font-mono text-[10px] uppercase text-[#5C85C7] block">
                    PESANAN TELAH DIKIRIM ({order.trackingCourier || 'KURIR'})
                  </span>
                  <p className="font-mono text-[15px] text-[#F5F5F5] mt-0.5">
                    {order.trackingNumber}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(order.trackingNumber || '', 'resi')}
                className="min-h-[44px] px-3 inline-flex items-center gap-1.5 border border-[#3A3A3A] font-mono text-[10px] uppercase text-[#F5F5F5] hover:border-[#F5F5F5]"
              >
                {copiedField === 'resi' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#5C85C7]" aria-hidden="true" />
                    <span>RESI DISALIN</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>SALIN RESI</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* QRIS & Proof Upload Section (when waiting payment or re-uploading rejected proof) */}
          {canUploadProof && order.qris && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 border border-[#242424] bg-[#101010] p-4 sm:p-5">
              <div className="md:col-span-5 flex flex-col items-center gap-3">
                <QrisPlaceholderGraphic
                  qrisImageUrl={order.qris.qrisImageUrl}
                  merchantName={order.qris.merchantName}
                />
              </div>

              <div className="md:col-span-7 flex flex-col justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#5C85C7]">
                    TOTAL YANG HARUS DIBAYAR
                  </span>
                  <div className="flex flex-wrap items-center justify-between gap-2 border border-[#2A2A2A] bg-[#090909] px-3.5 py-2.5">
                    <span className="font-mono text-[22px] sm:text-[24px] tabular-nums text-[#F5F5F5]">
                      {formatPriceIdr(order.totalIdr)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(String(order.totalIdr), 'total')}
                      className="min-h-[44px] px-3 inline-flex items-center gap-1.5 border border-[#3A3A3A] font-mono text-[10px] uppercase text-[#F5F5F5] hover:border-[#F5F5F5]"
                    >
                      {copiedField === 'total' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#5C85C7]" aria-hidden="true" />
                          <span>TERSALIN</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>SALIN NOMINAL</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-[12px] leading-[18px] text-[#B8B8B8]">
                    {order.qris.instructions}
                  </p>
                </div>

                <div className="border-t border-[#242424] pt-4 flex flex-col gap-3">
                  {!verificationContact.trim() && (
                    <input
                      type="text"
                      value={contactInput}
                      onChange={(e) => setContactInput(e.target.value)}
                      placeholder="EMAIL / NO. WHATSAPP SAAT ORDER"
                      aria-label="Verifikasi email atau WhatsApp pemesan"
                      className="w-full min-h-[44px] bg-[#090909] border border-[#3A3A3A] px-3 py-2 text-[16px] sm:text-[13px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none"
                    />
                  )}

                  <div className="flex flex-wrap items-center gap-2.5">
                    <label
                      htmlFor={proofInputId}
                      className="min-h-[44px] inline-flex items-center gap-2 border border-[#F5F5F5] bg-[#090909] px-4 py-2 font-mono text-[11px] uppercase text-[#F5F5F5] hover:bg-[#1E1E1E] cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {selectedFile
                          ? 'GANTI SCREENSHOT BUKTI'
                          : 'PILIH SCREENSHOT BUKTI'}
                      </span>
                    </label>
                    <input
                      id={proofInputId}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFilePick}
                      className="sr-only"
                    />
                    {selectedFile && (
                      <span className="font-mono text-[10px] text-[#C4C4C4] truncate max-w-[200px]">
                        {selectedFile.name}
                      </span>
                    )}
                  </div>

                  {previewUrl && (
                    <div className="border border-[#242424] bg-[#050505] p-2 flex items-center gap-3">
                      <img
                        src={previewUrl}
                        alt="Pratinjau bukti pembayaran"
                        className="w-16 h-20 object-cover border border-[#242424] shrink-0"
                      />
                      <span className="text-[12px] text-[#C4C4C4]">
                        Gambar siap dikirim (dikompresi otomatis saat upload).
                      </span>
                    </div>
                  )}

                  {uploadError && (
                    <p
                      role="alert"
                      className="border border-[#FFB4AB]/50 bg-[#240B0D] px-3 py-2 text-[12px] text-[#FFB4AB]"
                    >
                      {uploadError}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={!selectedFile || isUploading}
                    onClick={handleSubmitProof}
                    className="w-full min-h-[44px] inline-flex items-center justify-center bg-[#F5F5F5] text-[#090909] px-4 py-2.5 text-[12px] tracking-[0.8px] uppercase hover:bg-[#D4D4D4] transition-colors duration-150 disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    {isUploading
                      ? 'MENGUNGGAH BUKTI...'
                      : 'KIRIM BUKTI PEMBAYARAN'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Order Items & Cost Breakdown */}
          <div className="border border-[#242424] bg-[#101010] p-4 flex flex-col gap-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#A3A3A3]">
              RINCIAN ARTIKEL PRE-ORDER ({order.shippingCity})
            </span>
            <div className="flex flex-col gap-2">
              {order.items.map((item, idx) => (
                <div
                  key={`${item.productId}-${item.sizeLabel}-${idx}`}
                  className="flex items-center justify-between gap-3 border-b border-[#242424] pb-2 text-[12px]"
                >
                  <div className="min-w-0">
                    <span className="text-[#F5F5F5] uppercase block truncate">
                      {item.printTitle}
                    </span>
                    <span className="font-mono text-[10px] text-[#A3A3A3]">
                      {item.teeType ? `${item.teeType} · ` : ''}Size{' '}
                      {item.sizeLabel} x{item.quantity} ({item.orderType})
                    </span>
                  </div>
                  <span className="font-mono text-[12px] tabular-nums text-[#F5F5F5] shrink-0">
                    {formatPriceIdr(item.lineTotalIdr)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-1.5 text-[12px] pt-1">
              <div className="flex justify-between text-[#A3A3A3]">
                <span>Subtotal Produk</span>
                <span className="font-mono tabular-nums">
                  {formatPriceIdr(order.subtotalIdr)}
                </span>
              </div>
              <div className="flex justify-between text-[#A3A3A3]">
                <span>Ongkir ({order.shippingZoneLabel})</span>
                <span className="font-mono tabular-nums">
                  {order.shippingCostIdr > 0
                    ? formatPriceIdr(order.shippingCostIdr)
                    : 'IDR 0 (Konfirmasi Admin)'}
                </span>
              </div>
              {order.uniqueCode > 0 && (
                <div className="flex justify-between text-[#A3A3A3]">
                  <span>Kode Unik Transfer</span>
                  <span className="font-mono tabular-nums">
                    IDR {order.uniqueCode}
                  </span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-[#242424] text-[#F5F5F5] font-medium">
                <span className="uppercase tracking-[0.5px]">Total</span>
                <span className="font-mono text-[14px] tabular-nums">
                  {formatPriceIdr(order.totalIdr)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
