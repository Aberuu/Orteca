import { useState } from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { PhotoWork, PrintSizeOption } from '../data/portfolio';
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
  onClose: () => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearBag: () => void;
}

export function BagDrawer({
  isOpen,
  items,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearBag,
}: BagDrawerProps) {
  const [collectorName, setCollectorName] = useState('');
  const [collectorEmail, setCollectorEmail] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  if (!isOpen) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + item.size.priceGbp * item.quantity,
    0
  );

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectorName.trim() || !collectorEmail.trim()) return;
    const reference = `FG-2021-${Math.floor(1000 + Math.random() * 9000)}`;
    setSubmittedRef(reference);
    onClearBag();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Collector print bag"
      className="fixed inset-0 z-50 flex justify-end bg-black/75"
    >
      <div className="w-full max-w-md bg-[#090909] text-[#F5F5F5] border-l border-[#242424] h-full flex flex-col justify-between">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#242424]">
          <div className="flex items-center gap-3">
            <span className="text-[12px] tracking-[0.8px] uppercase text-[#F5F5F5]">
              COLLECTOR BAG
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[#A3A3A3]">
              ({items.reduce((acc, item) => acc + item.quantity, 0)})
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubmittedRef(null);
              onClose();
            }}
            aria-label="Close bag"
            className="p-1.5 border border-[#242424] hover:border-[#F5F5F5] text-[#F5F5F5] transition-colors duration-150 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {submittedRef ? (
            <div className="border border-[#242424] bg-[#101010] p-6 flex flex-col gap-4">
              <span className="font-mono text-[11px] uppercase text-[#C35624]">
                EDITION RESERVATION CONFIRMED
              </span>
              <h3 className="text-[20px] font-light uppercase text-[#F5F5F5]">
                REFERENCE {submittedRef}
              </h3>
              <p className="text-[13px] leading-[19px] text-[#A3A3A3]">
                Thank you, {collectorName}. A signed certificate of authenticity
                and dispatch timeline from the London darkroom have been queued
                for {collectorEmail}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmittedRef(null);
                  setCollectorName('');
                  setCollectorEmail('');
                  setShippingCity('');
                  onClose();
                }}
                className="mt-2 bg-[#F5F5F5] text-[#090909] px-4 py-2.5 text-[12px] tracking-[0.8px] uppercase hover:bg-[#A3A3A3] transition-colors duration-150 cursor-pointer"
              >
                RETURN TO PORTFOLIO
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-start justify-center gap-4 py-12">
              <span className="font-mono text-[11px] uppercase text-[#A3A3A3]">
                BAG EMPTY
              </span>
              <p className="text-[14px] leading-[20px] text-[#A3A3A3]">
                Select an archival pigment print from the Edition Showcase or any
                Gallery series to reserve a signed edition.
              </p>
              <a
                href="#edition"
                onClick={onClose}
                className="border border-[#F5F5F5] px-4 py-2 text-[12px] tracking-[0.8px] uppercase text-[#F5F5F5] hover:bg-[#F5F5F5] hover:text-[#090909] transition-colors duration-150"
              >
                BROWSE PRINT EDITION
              </a>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {items.map((item) => (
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
                      <div>
                        <span className="font-mono text-[10px] uppercase text-[#C35624] block">
                          {item.orderType} · {item.size.dimensionsCm}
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
                        className="text-[#A3A3A3] hover:text-[#F5F5F5] p-1 cursor-pointer"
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
                          className="p-1.5 text-[#F5F5F5] hover:bg-[#1E1E1E] cursor-pointer"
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
                          className="p-1.5 text-[#F5F5F5] hover:bg-[#1E1E1E] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="font-mono text-[13px] tabular-nums text-[#F5F5F5]">
                        £{item.size.priceGbp * item.quantity}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Checkout Footer */}
        {items.length > 0 && !submittedRef && (
          <form
            onSubmit={handleCheckout}
            className="border-t border-[#242424] px-6 py-5 bg-[#101010] flex flex-col gap-3"
          >
            <div className="flex items-center justify-between pb-2">
              <span className="text-[11px] tracking-[0.8px] uppercase text-[#A3A3A3]">
                EDITION SUBTOTAL
              </span>
              <span className="font-mono text-[20px] tabular-nums text-[#F5F5F5]">
                £{subtotal}
              </span>
            </div>

            <input
              type="text"
              required
              value={collectorName}
              onChange={(e) => setCollectorName(e.target.value)}
              placeholder="FULL NAME"
              aria-label="Collector full name"
              className="w-full bg-[#090909] border border-[#3A3A3A] px-3 py-2 text-[12px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="email"
                required
                value={collectorEmail}
                onChange={(e) => setCollectorEmail(e.target.value)}
                placeholder="EMAIL ADDRESS"
                aria-label="Collector email address"
                className="w-full bg-[#090909] border border-[#3A3A3A] px-3 py-2 text-[12px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none"
              />
              <input
                type="text"
                value={shippingCity}
                onChange={(e) => setShippingCity(e.target.value)}
                placeholder="DELIVERY CITY"
                aria-label="Delivery city"
                className="w-full bg-[#090909] border border-[#3A3A3A] px-3 py-2 text-[12px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-[#F5F5F5] text-[#090909] py-3 text-[12px] tracking-[0.8px] uppercase hover:bg-[#A3A3A3] transition-colors duration-150 cursor-pointer"
            >
              COMPLETE EDITION ORDER · £{subtotal}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
