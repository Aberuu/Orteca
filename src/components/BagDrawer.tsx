import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  MessageCircle,
  Minus,
  Plus,
  QrCode,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  PublicOrderStatusView,
  QrisSettings,
  ShippingZoneOption,
} from '../data/orders';
import {
  INDONESIA_PROVINCES,
  findCityInProvince,
  findProvinceByName,
  findRegionMatch,
  resolveAutoShippingZone,
} from '../data/indonesiaRegions';
import {
  PhotoWork,
  PrintSizeOption,
  buildWhatsappUrl,
  formatPriceIdr,
  formatWhatsappDisplay,
  getOptionPriceIdr,
} from '../data/portfolio';
import {
  CheckoutFormDraft,
  clearCheckoutDraft,
  readCheckoutDraft,
  writeCheckoutDraft,
} from '../lib/checkoutStorage';
import { createOrder } from '../lib/storeApi';
import { EditorialImage } from './EditorialImage';
import { SearchableRegionSelect } from './SearchableRegionSelect';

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
  qrisSettings: QrisSettings;
  shippingZones: ShippingZoneOption[];
  onClose: () => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearBag: () => void;
  onOrderCreated: (order: PublicOrderStatusView, verificationContact: string) => void;
  onOpenOrderLookup: () => void;
  resumableOrder?: PublicOrderStatusView | null;
  onResumeOrder?: () => void;
}

interface WhatsappFallbackOrder {
  reference: string;
  customerName: string;
  whatsappHref: string;
  summaryText: string;
}

function buildWhatsappSummary(
  items: BagItem[],
  subtotalIdr: number,
  hasAllPriced: boolean,
  customerName: string,
  customerWhatsapp: string,
  shippingAddress: string,
  shippingCity: string,
  zoneLabel: string,
  zonePriceIdr: number,
  reference: string
): string {
  const lines = items.map((item, idx) => {
    const unit = getOptionPriceIdr(item.size);
    const linePrice =
      unit > 0
        ? formatPriceIdr(unit * item.quantity)
        : 'Konfirmasi harga ke Admin';
    return `${idx + 1}. ${item.work.printTitle} (${item.orderType}, Size ${item.size.label}) x${item.quantity} - ${linePrice}`;
  });
  const subtotalLine =
    hasAllPriced && subtotalIdr > 0
      ? formatPriceIdr(subtotalIdr)
      : 'Konfirmasi total ke Admin';

  return [
    'Halo Admin Orteca Company, saya ingin konfirmasi pesanan:',
    `Order Ref: ${reference}`,
    `Nama: ${customerName}`,
    `WhatsApp: ${customerWhatsapp}`,
    `Alamat: ${shippingAddress || '-'}`,
    `Kota / Zona: ${shippingCity || '-'} (${zoneLabel}${zonePriceIdr > 0 ? `, Ongkir ${formatPriceIdr(zonePriceIdr)}` : ''})`,
    '',
    'Detail Item:',
    ...lines,
    '',
    `Estimasi Subtotal Produk: ${subtotalLine}`,
  ].join('\n');
}

export function BagDrawer({
  isOpen,
  items,
  whatsappNumber,
  qrisSettings,
  shippingZones,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearBag,
  onOrderCreated,
  onOpenOrderLookup,
  resumableOrder,
  onResumeOrder,
}: BagDrawerProps) {
  const provinceOptions = useMemo(
    () => INDONESIA_PROVINCES.map((prov) => prov.name),
    []
  );
  const [initialDraft] = useState<CheckoutFormDraft | null>(() =>
    readCheckoutDraft()
  );
  const [customerName, setCustomerName] = useState(
    () => initialDraft?.customerName ?? ''
  );
  const [customerEmail, setCustomerEmail] = useState(
    () => initialDraft?.customerEmail ?? ''
  );
  const [customerWhatsapp, setCustomerWhatsapp] = useState(
    () => initialDraft?.customerWhatsapp ?? ''
  );
  const [shippingAddress, setShippingAddress] = useState(
    () => initialDraft?.shippingAddress ?? ''
  );
  const [shippingProvince, setShippingProvince] = useState(() => {
    if (initialDraft?.shippingProvince) {
      const prov = findProvinceByName(initialDraft.shippingProvince);
      if (prov) return prov.name;
    }
    if (initialDraft?.shippingCity) {
      const matched = findRegionMatch(initialDraft.shippingCity);
      if (matched) return matched.province.name;
    }
    return '';
  });
  const [shippingCity, setShippingCity] = useState(() => {
    const provName =
      findProvinceByName(initialDraft?.shippingProvince ?? '')?.name ??
      findRegionMatch(initialDraft?.shippingCity ?? '')?.province.name ??
      '';
    if (!provName || !initialDraft?.shippingCity) return '';
    return findCityInProvince(provName, initialDraft.shippingCity) ?? '';
  });
  const [customerNote, setCustomerNote] = useState(
    () => initialDraft?.customerNote ?? ''
  );
  const [isSubmittingQris, setIsSubmittingQris] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [waFallbackOrder, setWaFallbackOrder] =
    useState<WhatsappFallbackOrder | null>(null);

  const selectedProvinceObj = useMemo(
    () => findProvinceByName(shippingProvince),
    [shippingProvince]
  );
  const cityOptions = selectedProvinceObj?.cities ?? [];
  const resolvedCity =
    selectedProvinceObj && shippingCity
      ? findCityInProvince(selectedProvinceObj.name, shippingCity) ?? ''
      : '';
  const resolvedAutoZone =
    selectedProvinceObj && resolvedCity
      ? resolveAutoShippingZone(
          selectedProvinceObj.name,
          resolvedCity,
          shippingZones
        )
      : undefined;

  useEffect(() => {
    const hasDraftInput =
      Boolean(customerName) ||
      Boolean(customerEmail) ||
      Boolean(customerWhatsapp) ||
      Boolean(shippingAddress) ||
      Boolean(shippingProvince) ||
      Boolean(shippingCity) ||
      Boolean(customerNote);

    if (!hasDraftInput) {
      clearCheckoutDraft();
      return;
    }

    writeCheckoutDraft({
      customerName,
      customerEmail,
      customerWhatsapp,
      shippingAddress,
      shippingProvince,
      shippingCity,
      selectedZoneId: resolvedAutoZone?.id ?? '',
      customerNote,
    });
  }, [
    customerName,
    customerEmail,
    customerWhatsapp,
    shippingAddress,
    shippingProvince,
    shippingCity,
    resolvedAutoZone?.id,
    customerNote,
  ]);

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
  const canCheckoutQris = qrisSettings.enabled && hasAllPriced && subtotalIdr > 0;
  const hasCompleteRegion = Boolean(selectedProvinceObj && resolvedCity);
  const selectedZone = resolvedAutoZone;
  const shippingCostIdr = selectedZone?.priceIdr ?? 0;
  const estimatedTotal = subtotalIdr + shippingCostIdr;

  const handleProvinceChange = (nextProvince: string) => {
    setShippingProvince(nextProvince);
    setSubmitError(null);
    if (!nextProvince) {
      setShippingCity('');
      return;
    }
    if (shippingCity && !findCityInProvince(nextProvince, shippingCity)) {
      setShippingCity('');
    }
  };

  const handleCityChange = (nextCity: string) => {
    setShippingCity(nextCity);
    setSubmitError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCheckoutQris) {
      handleOpenWhatsappOrder();
      return;
    }
    if (!selectedProvinceObj || !resolvedCity) {
      setSubmitError(
        'Pilih Provinsi dan Kota / Kabupaten pengiriman dari daftar terlebih dahulu.'
      );
      return;
    }
    if (isSubmittingQris) return;

    setSubmitError(null);
    setIsSubmittingQris(true);
    try {
      const order = await createOrder({
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        customerWhatsapp: customerWhatsapp.trim(),
        shippingAddress: shippingAddress.trim(),
        shippingProvince: selectedProvinceObj.name,
        shippingCity: `${resolvedCity}, ${selectedProvinceObj.name}`,
        shippingZoneId: selectedZone?.id || 'jabodetabek',
        customerNote: customerNote.trim() || undefined,
        items: items.map((item) => ({
          productId: item.work.id,
          sizeLabel: item.size.label,
          quantity: item.quantity,
        })),
      });
      const verificationContact =
        customerEmail.trim() || customerWhatsapp.trim();
      setCustomerNote('');
      onClearBag();
      onClose();
      onOrderCreated(order, verificationContact);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Gagal membuat pesanan QRIS.'
      );
    } finally {
      setIsSubmittingQris(false);
    }
  };

  const handleOpenWhatsappOrder = () => {
    const trimmedName = customerName.trim();
    const trimmedWa = customerWhatsapp.trim();
    const trimmedAddress = shippingAddress.trim();
    if (!trimmedName || !trimmedWa) {
      setSubmitError('Lengkapi Nama Lengkap dan No. WhatsApp terlebih dahulu.');
      return;
    }
    if (!selectedProvinceObj || !resolvedCity) {
      setSubmitError(
        'Pilih Provinsi dan Kota / Kabupaten pengiriman dari daftar terlebih dahulu.'
      );
      return;
    }

    const formattedLocation = `${resolvedCity}, ${selectedProvinceObj.name}`;
    const reference = `ORT-WA-${Math.floor(1000 + Math.random() * 9000)}`;
    const summaryText = buildWhatsappSummary(
      items,
      subtotalIdr,
      hasAllPriced,
      trimmedName,
      trimmedWa,
      trimmedAddress,
      formattedLocation,
      selectedZone?.label || 'Standard',
      shippingCostIdr,
      reference
    );
    const whatsappHref = buildWhatsappUrl(whatsappNumber, summaryText);
    window.open(whatsappHref, '_blank', 'noopener,noreferrer');

    setWaFallbackOrder({
      reference,
      customerName: trimmedName,
      whatsappHref,
      summaryText,
    });
    setCopiedSummary(false);
    onClearBag();
  };

  const handleCopySummary = async () => {
    if (!waFallbackOrder?.summaryText || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(waFallbackOrder.summaryText);
      setCopiedSummary(true);
    } catch {
      // Ignore clipboard failures in restricted contexts.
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
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-[#242424]">
          <div className="flex items-center gap-3">
            <span className="text-[12px] tracking-[0.8px] uppercase text-[#F5F5F5]">
              ORDER BAG
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[#A3A3A3]">
              ({items.reduce((acc, item) => acc + item.quantity, 0)})
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenOrderLookup();
              }}
              className="min-h-[44px] px-2.5 inline-flex items-center gap-1.5 border border-[#242424] font-mono text-[10px] uppercase text-[#C4C4C4] hover:border-[#F5F5F5] hover:text-[#F5F5F5]"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>CEK ORDER</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setWaFallbackOrder(null);
                setCopiedSummary(false);
                setSubmitError(null);
                onClose();
              }}
              aria-label="Close bag"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-[#242424] hover:border-[#F5F5F5] text-[#F5F5F5] transition-colors duration-150 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5">
          {!waFallbackOrder &&
            resumableOrder &&
            (resumableOrder.status === 'PENDING_PAYMENT' ||
              resumableOrder.status === 'REJECTED') &&
            onResumeOrder && (
              <div className="mb-5 border border-[#234B8A] bg-[#0B111C] p-4 flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-[10px] tracking-[0.8px] uppercase text-[#5C85C7]">
                    TAGIHAN AKTIF ({resumableOrder.orderCode})
                  </span>
                  <p className="text-[12px] leading-[17px] text-[#E5E5E5]">
                    Tagihan QRIS ini belum selesai dibayar. Buka kembali kode
                    QRIS sebelum membuat pesanan baru agar tidak terjadi
                    duplikasi order.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onResumeOrder();
                  }}
                  className="min-h-[44px] w-full bg-[#234B8A] hover:bg-[#1B3A6D] border border-[#5C85C7] text-[#F5F5F5] font-mono text-[11px] uppercase tracking-[0.6px] px-4 transition-colors cursor-pointer"
                >
                  BUKA TAGIHAN {resumableOrder.orderCode}
                </button>
              </div>
            )}

          {waFallbackOrder ? (
            <div className="border border-[#242424] bg-[#101010] p-5 sm:p-6 flex flex-col gap-4">
              <span className="font-mono text-[11px] uppercase text-[#5C85C7]">
                ORDER READY FOR WHATSAPP
              </span>
              <h3 className="text-[20px] font-light uppercase text-[#F5F5F5]">
                REFERENCE {waFallbackOrder.reference}
              </h3>
              <p className="text-[13px] leading-[19px] text-[#A3A3A3]">
                Terima kasih, {waFallbackOrder.customerName}. Jika jendela WhatsApp
                Admin ({waDisplay}) belum terbuka otomatis, gunakan tombol di
                bawah atau salin ringkasan pesanan Anda.
              </p>

              <a
                href={waFallbackOrder.whatsappHref}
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
                  setWaFallbackOrder(null);
                  setCopiedSummary(false);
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
                Pilih artikel dan ukuran kaos dari Article Showcase atau
                Lookbook Gallery untuk memulai Pre-Order via QRIS maupun
                WhatsApp Admin.
              </p>
              <div className="flex flex-wrap gap-2">
                <a
                  href="#edition"
                  onClick={onClose}
                  className="min-h-[44px] inline-flex items-center justify-center border border-[#F5F5F5] px-4 py-2 text-[12px] tracking-[0.8px] uppercase text-[#F5F5F5] hover:bg-[#F5F5F5] hover:text-[#090909] transition-colors duration-150"
                >
                  BROWSE ARTICLES
                </a>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenOrderLookup();
                  }}
                  className="min-h-[44px] inline-flex items-center justify-center border border-[#3A3A3A] px-4 py-2 font-mono text-[11px] uppercase text-[#C4C4C4] hover:border-[#F5F5F5] hover:text-[#F5F5F5]"
                >
                  CEK STATUS PESANAN
                </button>
              </div>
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

        {items.length > 0 && !waFallbackOrder && (
          <form
            onSubmit={handleSubmit}
            className="border-t border-[#242424] px-4 sm:px-6 py-4 bg-[#101010] flex flex-col gap-2.5 max-h-[62svh] overflow-y-auto"
          >
            <div className="flex flex-col gap-1 pb-1 border-b border-[#242424]">
              <div className="flex items-center justify-between text-[11px] text-[#A3A3A3]">
                <span className="uppercase tracking-[0.5px]">SUBTOTAL PO</span>
                <span className="font-mono tabular-nums text-[#F5F5F5]">
                  {hasAllPriced ? formatPriceIdr(subtotalIdr) : 'VIA WA ADMIN'}
                </span>
              </div>
              {canCheckoutQris && (
                <div className="flex items-center justify-between text-[11px] text-[#A3A3A3]">
                  <span className="uppercase tracking-[0.5px]">
                    {hasCompleteRegion && selectedZone
                      ? `ONGKIR (${selectedZone.label})`
                      : 'ONGKIR'}
                  </span>
                  <span className="font-mono tabular-nums text-[#F5F5F5]">
                    {!hasCompleteRegion
                      ? 'PILIH LOKASI'
                      : shippingCostIdr > 0
                        ? formatPriceIdr(shippingCostIdr)
                        : 'IDR 0'}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] tracking-[0.8px] uppercase text-[#A3A3A3]">
                  {canCheckoutQris ? 'ESTIMASI TOTAL QRIS' : 'KONFIRMASI'}
                </span>
                <span className="font-mono text-[16px] sm:text-[18px] tabular-nums text-[#F5F5F5]">
                  {canCheckoutQris
                    ? formatPriceIdr(estimatedTotal)
                    : 'CONFIRM VIA WA'}
                </span>
              </div>
              {canCheckoutQris && qrisSettings.useUniqueCode && (
                <span className="font-mono text-[10px] text-[#5C85C7]">
                  + Kode unik 3 digit ditambahkan saat invoice QRIS dibuat
                </span>
              )}
            </div>

            {submitError && (
              <p
                role="alert"
                className="border border-[#FFB4AB]/50 bg-[#240B0D] px-3 py-2 text-[12px] text-[#FFB4AB]"
              >
                {submitError}
              </p>
            )}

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
                type="email"
                required={canCheckoutQris}
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="EMAIL (NOTIFIKASI)"
                aria-label="Alamat email pembeli"
                className="w-full min-h-[44px] bg-[#090909] border border-[#3A3A3A] px-3 py-2 text-[16px] sm:text-[13px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none"
              />
              <input
                type="tel"
                required
                value={customerWhatsapp}
                onChange={(e) => setCustomerWhatsapp(e.target.value)}
                placeholder="NO. WHATSAPP (08XX)"
                aria-label="Nomor WhatsApp pemesan"
                className="w-full min-h-[44px] bg-[#090909] border border-[#3A3A3A] px-3 py-2 text-[16px] sm:text-[13px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none"
              />
            </div>

            <input
              type="text"
              required={canCheckoutQris}
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="ALAMAT LENGKAP (JALAN, RT/RW, KECAMATAN)"
              aria-label="Alamat pengiriman lengkap"
              className="w-full min-h-[44px] bg-[#090909] border border-[#3A3A3A] px-3 py-2 text-[16px] sm:text-[13px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none"
            />

            <div className="flex flex-col gap-2">
              <SearchableRegionSelect
                ariaLabel="Provinsi pengiriman"
                placeholder="CARI / PILIH PROVINSI TUJUAN"
                value={shippingProvince}
                options={provinceOptions}
                required
                onChange={handleProvinceChange}
              />
              <SearchableRegionSelect
                ariaLabel="Kota pengiriman"
                placeholder={
                  shippingProvince
                    ? `CARI / PILIH KOTA DI ${shippingProvince.toUpperCase()}`
                    : 'PILIH PROVINSI TERLEBIH DAHULU'
                }
                value={resolvedCity}
                options={cityOptions}
                disabled={!selectedProvinceObj}
                required
                onChange={handleCityChange}
              />
              <div
                data-testid="auto-shipping-zone-summary"
                className="border border-[#242424] bg-[#0B0B0B] px-3 py-2 flex items-center justify-between gap-2 text-[11px]"
              >
                {hasCompleteRegion && selectedZone ? (
                  <>
                    <span className="font-mono uppercase text-[#C4C4C4] truncate">
                      ZONA OTOMATIS · {selectedZone.label}
                    </span>
                    <span className="font-mono tabular-nums text-[#5C85C7] shrink-0">
                      {shippingCostIdr > 0
                        ? formatPriceIdr(shippingCostIdr)
                        : 'IDR 0'}
                    </span>
                  </>
                ) : (
                  <span className="font-mono text-[#A3A3A3]">
                    Ongkir dihitung otomatis setelah Provinsi dan Kota dipilih.
                  </span>
                )}
              </div>
            </div>

            {canCheckoutQris && (
              <input
                type="text"
                value={customerNote}
                onChange={(e) => setCustomerNote(e.target.value)}
                placeholder="CATATAN TAMBAHAN (OPSIONAL)"
                aria-label="Catatan pesanan"
                className="w-full min-h-[44px] bg-[#090909] border border-[#2A2A2A] px-3 py-2 text-[16px] sm:text-[13px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none"
              />
            )}

            {canCheckoutQris ? (
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="submit"
                  disabled={isSubmittingQris}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#F5F5F5] text-[#090909] py-3 text-[12px] tracking-[0.8px] uppercase hover:bg-[#D4D4D4] transition-colors duration-150 cursor-pointer disabled:opacity-60"
                >
                  <QrCode className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {isSubmittingQris
                      ? 'MEMBUAT INVOICE QRIS...'
                      : 'CHECKOUT & BAYAR QRIS'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenWhatsappOrder}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 border border-[#3A3A3A] text-[#C4C4C4] py-2.5 text-[11px] font-mono tracking-[0.6px] uppercase hover:border-[#F5F5F5] hover:text-[#F5F5F5] transition-colors duration-150 cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>ATAU TANYA VIA WHATSAPP ({waDisplay})</span>
                </button>
              </div>
            ) : (
              <button
                type="submit"
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#F5F5F5] text-[#090909] py-3 text-[12px] tracking-[0.8px] uppercase hover:bg-[#D4D4D4] transition-colors duration-150 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>ORDER VIA WHATSAPP ({waDisplay})</span>
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
