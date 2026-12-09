import { useEffect, useState } from 'react';
import { Minus, Plus, Search, Trash2, X } from 'lucide-react';
import {
  PublicOrderStatusView,
  QrisSettings,
  ShippingZoneOption,
} from '../data/orders';
import {
  PhotoWork,
  PrintSizeOption,
  formatPriceIdr,
  getOptionPriceIdr,
} from '../data/portfolio';
import {
  CheckoutFormPanel,
  WhatsappFallbackCard,
  WhatsappFallbackOrder,
} from './CheckoutFormPanel';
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
  const [waFallbackOrder, setWaFallbackOrder] =
    useState<WhatsappFallbackOrder | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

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
            <WhatsappFallbackCard
              order={waFallbackOrder}
              whatsappNumber={whatsappNumber}
              backLabel="KEMBALI KE WEBSITE"
              onBack={() => {
                setWaFallbackOrder(null);
                onClose();
              }}
            />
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
          <CheckoutFormPanel
            items={items}
            whatsappNumber={whatsappNumber}
            qrisSettings={qrisSettings}
            shippingZones={shippingZones}
            layoutVariant="drawer"
            onQrisOrderCreated={(order, verificationContact) => {
              onClearBag();
              onClose();
              onOrderCreated(order, verificationContact);
            }}
            onWaOrderReady={(waOrder) => {
              setWaFallbackOrder(waOrder);
              onClearBag();
            }}
          />
        )}
      </div>
    </div>
  );
}
