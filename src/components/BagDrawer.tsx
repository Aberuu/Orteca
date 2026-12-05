import { useEffect, useState } from 'react';
import { Check, Copy, MessageCircle, Minus, Plus, Trash2, X } from 'lucide-react';
import {
  PhotoWork,
  PrintSizeOption,
  buildWhatsappUrl,
  formatPriceIdr,
  formatWhatsappDisplay,
  getOptionPriceIdr,
} from '../data/portfolio';
import { EditorialImage } from './EditorialImage';

export interface BagItem {
  key: string;
  work: PhotoWork;
  size: PrintSizeOption;
  orderType: 'PURCHASE' | 'PRE-ORDER';
  quantity: number;
}

interface BagDrawerProps {
  isOpen: boolean;
  items: BagItem[];
  orderEmail?: string;
  whatsappNumber?: string;
  onClose: () => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearBag: () => void;
}

interface SubmittedOrder {
  reference: string;
  customerName: string;
  customerWhatsapp: string;
  whatsappHref: string;
  summaryText: string;
}

function buildOrderSummary(
  items: BagItem[],
  subtotalIdr: number,
  hasAllPriced: boolean,
  customerName: string,
  customerWhatsapp: string,
  shippingCity: string,
  reference: string
): string {
  const lines = items.map((item, idx) => {
    const unit = getOptionPriceIdr(item.size);
    const linePrice =
      unit > 0 ? formatPriceIdr(unit * item.quantity) : 'Konfirmasi harga ke Admin';
    return `${idx + 1}. ${item.work.printTitle} (${item.orderType}, Size ${item.size.label}) x${item.quantity} - ${linePrice}`;
  });
  const subtotalLine = hasAllPriced && subtotalIdr > 0
    ? formatPriceIdr(subtotalIdr)
    : 'Konfirmasi total ke Admin';

  return [
    'Halo Admin Orteca Company, saya ingin konfirmasi pesanan:',
    `Order Ref: ${reference}`,
    `Nama: ${customerName}`,
    `WhatsApp: ${customerWhatsapp}`,
    `Kota / Alamat Kirim: ${shippingCity || '-'}`,
    '',
    'Detail Item:',
    ...lines,
    '',
    `Estimasi Subtotal: ${subtotalLine}`,
  ].join('\n');
}

export function BagDrawer({
  isOpen,
  items,
  whatsappNumber,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearBag,
}: BagDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerWhatsapp, setCustomerWhatsapp] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState<SubmittedOrder | null>(
    null
  );

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const waDisplay = formatWhatsappDisplay(whatsappNumber);
  const hasAnyUnpriced = items.some((item) => getOptionPriceIdr(item.size) <= 0);
  const subtotalIdr = items.reduce(
    (sum, item) => sum + getOptionPriceIdr(item.size) * item.quantity,
    0
  );
  const hasAllPriced = items.length > 0 && !hasAnyUnpriced;
  const subtotalDisplay = hasAllPriced
    ? formatPriceIdr(subtotalIdr)
    : 'CONFIRM VIA WA';

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = customerName.trim();
    const trimmedWa = customerWhatsapp.trim();
    const trimmedCity = shippingCity.trim();
    if (!trimmedName || !trimmedWa) return;

    const reference = `ORT-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const summaryText = buildOrderSummary(
      items,
      subtotalIdr,
      hasAllPriced,
      trimmedName,
      trimmedWa,
      trimmedCity,
      reference
    );
    const whatsappHref = buildWhatsappUrl(whatsappNumber, summaryText);

    window.open(whatsappHref, '_blank', 'noopener,noreferrer');

    setSubmittedOrder({
      reference,
      customerName: trimmedName,
      customerWhatsapp: trimmedWa,
      whatsappHref,
      summaryText,
    });
    setCopiedSummary(false);
    onClearBag();
  };

  const handleCopySummary = async () => {
    if (!submittedOrder?.summaryText || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(submittedOrder.summaryText);
      setCopiedSummary(true);
    } catch {
      // Ignore clipboard failures in restricted embedded frames.
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Orteca order bag"
      className="fixed inset-0 z-50 flex justify-end bg-black/75"
    >
      <div className="w-full max-w-md bg-[#090909] text-[#F5F5F5] border-l border-[#242424] h-full flex flex-col justify-between">
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-[#242424]">
          <div className="flex items-center gap-3">
            <span className="text-[12px] tracking-[0.8px] uppercase text-[#F5F5F5]">
              ORDER BAG
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[#A3A3A3]">
              ({items.reduce((acc, item) => acc + item.quantity, 0)})
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubmittedOrder(null);
              setCopiedSummary(false);
              onClose();
            }}
            aria-label="Close bag"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-[#242424] hover:border-[#F5F5F5] text-[#F5F5F5] transition-colors duration-150 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 sm:py-6">
          {submittedOrder ? (
            <div className="border border-[#242424] bg-[#101010] p-5 sm:p-6 flex flex-col gap-4">
              <span className="font-mono text-[11px] uppercase text-[#5C85C7]">
                ORDER READY FOR WHATSAPP
              </span>
              <h3 className="text-[20px] font-light uppercase text-[#F5F5F5]">
                REFERENCE {submittedOrder.reference}
              </h3>
              <p className="text-[13px] leading-[19px] text-[#A3A3A3]">
                Terima kasih, {submittedOrder.customerName}. Jika jendela WhatsApp
                Admin ({waDisplay}) belum terbuka otomatis, gunakan tombol di
                bawah atau salin ringkasan pesanan Anda.
              </p>

              <a
                href={submittedOrder.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#F5F5F5] text-[#090909] px-4 py-2.5 text-[12px] tracking-[0.8px] uppercase hover:bg-[#D4D4D4] transition-colors duration-150"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>OPEN WHATSAPP ADMIN</span>
              </a>

              <button
                type="button"
                onClick={handleCopySummary}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 border border-[#3A3A3A] text-[#F5F5F5] px-4 py-2.5 text-[11px] font-mono uppercase hover:border-[#F5F5F5] transition-colors duration-150 cursor-pointer"
              >
                {copiedSummary ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#5C85C7]" aria-hidden="true" />
                    <span>RINGKASAN DISALIN</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>SALIN RINGKASAN ORDER</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setSubmittedOrder(null);
                  setCopiedSummary(false);
                  setCustomerName('');
                  setCustomerWhatsapp('');
                  setShippingCity('');
                  onClose();
                }}
                className="mt-1 min-h-[44px] inline-flex items-center justify-center border border-[#242424] text-[#A3A3A3] px-4 py-2.5 text-[11px] font-mono uppercase hover:text-[#F5F5F5] hover:border-[#F5F5F5] transition-colors duration-150 cursor-pointer"
              >
                KEMBALI KE WEBSITE
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-start justify-center gap-4 py-12">
              <span className="font-mono text-[11px] uppercase text-[#A3A3A3]">
                BAG EMPTY
              </span>
              <p className="text-[14px] leading-[20px] text-[#A3A3A3]">
                Pilih artikel dan ukuran kaos dari etalase Article Showcase atau
                Lookbook Gallery untuk memulai Pre-Order melalui WhatsApp Admin.
              </p>
              <a
                href="#edition"
                onClick={onClose}
                className="min-h-[44px] inline-flex items-center justify-center border border-[#F5F5F5] px-4 py-2 text-[12px] tracking-[0.8px] uppercase text-[#F5F5F5] hover:bg-[#F5F5F5] hover:text-[#090909] transition-colors duration-150"
              >
                BROWSE ARTICLES
              </a>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {items.map((item) => {
                const unitPrice = getOptionPriceIdr(item.size);
                return (
                  <div
                    key={item.key}
                    className="flex gap-4 border-b border-[#242424] pb-4"
                  >
                    <EditorialImage
                      src={item.work.image}
                      alt={item.work.alt}
                      fallbackTitle={item.work.printTitle}
                      className="w-20 h-24 object-cover shrink-0 border border-[#242424]"
                    />
                    <div className="flex-1 flex flex-col justify-between min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] uppercase text-[#5C85C7] block truncate">
                            {item.orderType} · SIZE {item.size.label}
                          </span>
                          <h4 className="text-[13px] uppercase text-[#F5F5F5] truncate">
                            {item.work.printTitle}
                          </h4>
                          <span className="font-mono text-[10px] text-[#A3A3A3]">
                            {item.work.editionNumber}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.key)}
                          aria-label={`Remove ${item.work.printTitle}`}
                          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center -mr-2 text-[#A3A3A3] hover:text-[#F5F5F5] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <div className="flex items-center border border-[#3A3A3A]">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.key, -1)}
                            aria-label="Decrease quantity"
                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#F5F5F5] hover:bg-[#1E1E1E] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-3 font-mono text-[11px] tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.key, 1)}
                            aria-label="Increase quantity"
                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#F5F5F5] hover:bg-[#1E1E1E] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <span className="font-mono text-[12px] sm:text-[13px] tabular-nums text-[#F5F5F5]">
                          {unitPrice > 0
                            ? formatPriceIdr(unitPrice * item.quantity)
                            : 'VIA WA'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {items.length > 0 && !submittedOrder && (
          <form
            onSubmit={handleCheckout}
            className="border-t border-[#242424] px-4 sm:px-6 py-4 sm:py-5 bg-[#101010] flex flex-col gap-3"
          >
            <div className="flex items-center justify-between pb-1">
              <span className="text-[11px] tracking-[0.8px] uppercase text-[#A3A3A3]">
                {hasAllPriced ? 'ORDER SUBTOTAL' : 'TOTAL PEMBAYARAN'}
              </span>
              <span className="font-mono text-[16px] sm:text-[18px] tabular-nums text-[#F5F5F5]">
                {subtotalDisplay}
              </span>
            </div>

            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="NAMA LENGKAP"
              aria-label="Nama lengkap pemesan"
              className="w-full min-h-[44px] bg-[#090909] border border-[#3A3A3A] px-3 py-2 text-[16px] sm:text-[13px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="tel"
                required
                value={customerWhatsapp}
                onChange={(e) => setCustomerWhatsapp(e.target.value)}
                placeholder="NO. WHATSAPP (08XX)"
                aria-label="Nomor WhatsApp pemesan"
                className="w-full min-h-[44px] bg-[#090909] border border-[#3A3A3A] px-3 py-2 text-[16px] sm:text-[13px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none"
              />
              <input
                type="text"
                value={shippingCity}
                onChange={(e) => setShippingCity(e.target.value)}
                placeholder="KOTA PENGIRIMAN"
                aria-label="Kota pengiriman"
                className="w-full min-h-[44px] bg-[#090909] border border-[#3A3A3A] px-3 py-2 text-[16px] sm:text-[13px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#F5F5F5] text-[#090909] py-3 text-[12px] tracking-[0.8px] uppercase hover:bg-[#D4D4D4] transition-colors duration-150 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>ORDER VIA WHATSAPP ({waDisplay})</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
