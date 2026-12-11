import { useEffect, useState } from 'react';
import { ArrowLeft, Minus, Plus, Search } from 'lucide-react';
import {
  PublicOrderStatusView,
  QrisSettings,
  ShippingZoneOption,
} from '../data/orders';
import {
  DEFAULT_EDITION_CROP,
  PhotoWork,
  formatPriceIdr,
  getOptionPriceIdr,
  resolveTeeVariantSelection,
} from '../data/portfolio';
import { getCropImageStyle, getCropTransformStyle } from '../lib/imageCrop';
import {
  CheckoutFormPanel,
  WhatsappFallbackCard,
  WhatsappFallbackOrder,
} from './CheckoutFormPanel';
import { EditorialImage } from './EditorialImage';
import wordmarkUrl from '../assets/logo/WORDMARK.svg';

interface DirectCheckoutPageProps {
  work: PhotoWork;
  sizeLabel: string;
  teeType?: string;
  quantity: number;
  whatsappNumber?: string;
  qrisSettings: QrisSettings;
  shippingZones: ShippingZoneOption[];
  resumableOrder?: PublicOrderStatusView | null;
  onChangeVariant: (nextSizeLabel: string, nextTeeType?: string) => void;
  onChangeQuantity: (nextQuantity: number) => void;
  onBack: () => void;
  onOpenOrderLookup: () => void;
  onResumeOrder?: () => void;
  onOrderCreated: (
    order: PublicOrderStatusView,
    verificationContact: string
  ) => void;
}

export function DirectCheckoutPage({
  work,
  sizeLabel,
  teeType,
  quantity,
  whatsappNumber,
  qrisSettings,
  shippingZones,
  resumableOrder,
  onChangeVariant,
  onChangeQuantity,
  onBack,
  onOpenOrderLookup,
  onResumeOrder,
  onOrderCreated,
}: DirectCheckoutPageProps) {
  const [waFallbackOrder, setWaFallbackOrder] =
    useState<WhatsappFallbackOrder | null>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (document.querySelector('[role="dialog"], [role="listbox"]')) return;
      onBack();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onBack]);

  const { variants, activeVariant, availableSizes, activeSize } =
    resolveTeeVariantSelection(work, teeType, sizeLabel);
  const unitPrice = activeSize ? getOptionPriceIdr(activeSize) : 0;
  const lineTotal = unitPrice * quantity;

  return (
    <div
      role="region"
      aria-label="Halaman checkout pre-order"
      className="min-h-screen bg-[#090909] text-[#F5F5F5] flex flex-col"
    >
      <header className="sticky top-0 z-30 border-b border-[#242424] bg-[#090909]/95 backdrop-blur-sm">
        <div className="max-w-screen-xl mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] inline-flex items-center gap-2 border border-[#3A3A3A] px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.6px] text-[#F5F5F5] hover:border-[#F5F5F5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>KEMBALI KE KATALOG</span>
          </button>

          <div className="hidden sm:flex items-center gap-3">
            <span
              aria-hidden="true"
              className="block h-[20px] aspect-[882/279] bg-[#F5F5F5]"
              style={{
                WebkitMaskImage: `url("${wordmarkUrl}")`,
                maskImage: `url("${wordmarkUrl}")`,
                WebkitMaskRepeat: 'no-repeat',
                maskRepeat: 'no-repeat',
                WebkitMaskPosition: 'center',
                maskPosition: 'center',
                WebkitMaskSize: 'contain',
                maskSize: 'contain',
              }}
            />
            <span className="font-mono text-[10px] uppercase tracking-[0.8px] text-[#5C85C7]">
              PRE-ORDER CHECKOUT
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenOrderLookup}
            className="min-h-[44px] px-3.5 inline-flex items-center gap-1.5 border border-[#242424] font-mono text-[11px] uppercase text-[#C4C4C4] hover:border-[#F5F5F5] hover:text-[#F5F5F5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span>CEK ORDER</span>
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-screen-xl mx-auto px-4 sm:px-8 py-6 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section
          aria-label="Ringkasan produk pre-order"
          className="lg:col-span-5 border border-[#242424] bg-[#101010] flex flex-col"
        >
          <div className="px-4 sm:px-5 py-3 border-b border-[#242424] flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.8px] text-[#5C85C7]">
              {work.status === 'PRE_ORDER' ? 'PRE-ORDER ITEM' : 'SELECTED ITEM'}
            </span>
            <span className="font-mono text-[10px] uppercase text-[#A3A3A3] tabular-nums">
              {work.editionNumber} · {work.year}
            </span>
          </div>

          <div className="aspect-[4/5] w-full overflow-hidden border-b border-[#242424] bg-[#090909]">
            <div
              className="w-full h-full"
              style={getCropTransformStyle(
                work.editionCrop,
                DEFAULT_EDITION_CROP
              )}
            >
              <EditorialImage
                src={work.image}
                alt={work.alt}
                fallbackTitle={work.printTitle}
                style={getCropImageStyle(work.editionCrop, DEFAULT_EDITION_CROP)}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h1 className="text-[20px] sm:text-[22px] font-light uppercase text-[#F5F5F5]">
                {work.printTitle}
              </h1>
              <p className="text-[13px] leading-[19px] text-[#A3A3A3]">
                {work.cameraSpecs}
              </p>
            </div>

            <div
              data-testid="checkout-variant-section"
              className="flex flex-col gap-3.5 border-t border-[#242424] pt-4"
            >
              {variants.length > 0 && activeVariant && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#A3A3A3]">
                      TIPE KAOS
                    </span>
                    {activeVariant.maxSizeLabel && (
                      <span className="font-mono text-[10px] uppercase tracking-[0.4px] text-[#5C85C7]">
                        MAKS. UKURAN {activeVariant.maxSizeLabel}
                      </span>
                    )}
                  </div>
                  <div
                    role="group"
                    aria-label="Tipe kaos pre-order"
                    className="grid grid-cols-2 gap-2"
                  >
                    {variants.map((variant) => {
                      const selected = activeVariant.id === variant.id;
                      return (
                        <button
                          key={variant.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => {
                            const nextSelection = resolveTeeVariantSelection(
                              work,
                              variant.id,
                              activeSize?.label
                            );
                            onChangeVariant(
                              nextSelection.activeSize?.label ??
                                availableSizes[0]?.label ??
                                'S',
                              variant.label
                            );
                          }}
                          className={`min-h-[44px] px-3 py-2 border font-mono text-[11px] uppercase tracking-[0.4px] transition-colors cursor-pointer ${
                            selected
                              ? 'border-[#F5F5F5] bg-[#F5F5F5] text-[#090909]'
                              : 'border-[#3A3A3A] bg-[#090909] text-[#F5F5F5] hover:border-[#F5F5F5]'
                          }`}
                        >
                          {variant.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#A3A3A3]">
                  UKURAN KAOS
                </span>
                <div
                  role="group"
                  aria-label="Ukuran pre-order"
                  className="flex flex-wrap gap-2"
                >
                  {availableSizes.map((sizeOpt, idx) => {
                    const selected = activeSize?.label === sizeOpt.label;
                    return (
                      <button
                        key={`${sizeOpt.label}-${idx}`}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          onChangeVariant(sizeOpt.label, activeVariant?.label)
                        }
                        className={`min-h-[44px] min-w-[44px] px-3 py-2 border font-mono text-[11px] uppercase tabular-nums transition-colors cursor-pointer ${
                          selected
                            ? 'border-[#F5F5F5] bg-[#F5F5F5] text-[#090909]'
                            : 'border-[#3A3A3A] bg-[#090909] text-[#F5F5F5] hover:border-[#F5F5F5]'
                        }`}
                      >
                        {sizeOpt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#242424]">
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#A3A3A3]">
                  JUMLAH
                </span>
                <div className="inline-flex items-center border border-[#3A3A3A] bg-[#090909]">
                  <button
                    type="button"
                    aria-label="Kurangi jumlah pre-order"
                    disabled={quantity <= 1}
                    onClick={() => onChangeQuantity(Math.max(1, quantity - 1))}
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#F5F5F5] hover:bg-[#1E1E1E] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <span
                    data-testid="direct-checkout-qty"
                    className="px-3.5 font-mono text-[12px] tabular-nums"
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Tambah jumlah pre-order"
                    disabled={quantity >= 20}
                    onClick={() => onChangeQuantity(Math.min(20, quantity + 1))}
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#F5F5F5] hover:bg-[#1E1E1E] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-end gap-0.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#A3A3A3]">
                  HARGA PRODUK
                </span>
                <span className="font-mono text-[16px] sm:text-[18px] tabular-nums text-[#F5F5F5]">
                  {unitPrice > 0 ? formatPriceIdr(lineTotal) : 'VIA WA'}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section
          aria-label="Form data pemesan dan pengiriman"
          className="lg:col-span-7 flex flex-col gap-5"
        >
          {!waFallbackOrder &&
            resumableOrder &&
            (resumableOrder.status === 'PENDING_PAYMENT' ||
              resumableOrder.status === 'REJECTED') &&
            onResumeOrder && (
              <div className="border border-[#234B8A] bg-[#0B111C] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-[10px] tracking-[0.8px] uppercase text-[#5C85C7]">
                    TAGIHAN AKTIF ({resumableOrder.orderCode})
                  </span>
                  <p className="text-[12px] leading-[17px] text-[#E5E5E5]">
                    Tagihan QRIS ini belum selesai dibayar. Buka kembali kode
                    QRIS sebelum membuat pesanan baru.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onResumeOrder}
                  className="min-h-[44px] bg-[#234B8A] hover:bg-[#1B3A6D] border border-[#5C85C7] text-[#F5F5F5] font-mono text-[11px] uppercase tracking-[0.6px] px-4 transition-colors cursor-pointer shrink-0"
                >
                  BUKA TAGIHAN {resumableOrder.orderCode}
                </button>
              </div>
            )}

          {waFallbackOrder ? (
            <WhatsappFallbackCard
              order={waFallbackOrder}
              whatsappNumber={whatsappNumber}
              backLabel="KEMBALI KE WEBSITE"
              onBack={() => {
                setWaFallbackOrder(null);
                onBack();
              }}
            />
          ) : (
            <>
              <div className="flex flex-col gap-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.8px] text-[#5C85C7]">
                  FORM DATA PENGIRIMAN &amp; CHECKOUT
                </span>
                <h2 className="text-[22px] sm:text-[26px] font-light uppercase tracking-[-0.02em] text-[#F5F5F5]">
                  LENGKAPI DATA PRE-ORDER
                </h2>
                <p className="text-[13px] leading-[19px] text-[#A3A3A3]">
                  Pilih Provinsi dan Kota/Kabupaten tujuan agar tarif ongkos
                  kirim dihitung otomatis sebelum melanjutkan pembayaran QRIS.
                </p>
              </div>

              {activeSize && (
                <CheckoutFormPanel
                  items={[
                    {
                      work,
                      size: activeSize,
                      ...(activeVariant
                        ? { teeType: activeVariant.label }
                        : {}),
                      orderType:
                        work.status === 'PRE_ORDER' ? 'PRE-ORDER' : 'PURCHASE',
                      quantity,
                    },
                  ]}
                  whatsappNumber={whatsappNumber}
                  qrisSettings={qrisSettings}
                  shippingZones={shippingZones}
                  layoutVariant="page"
                  subtotalLabel="SUBTOTAL PRODUK"
                  onQrisOrderCreated={onOrderCreated}
                  onWaOrderReady={setWaFallbackOrder}
                />
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
