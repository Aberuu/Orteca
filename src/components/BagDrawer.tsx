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
  orderEmail?: string;
  onClose: () => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearBag: () => void;
}

const DEFAULT_ORDER_RECIPIENT_EMAIL =
  import.meta.env.VITE_ORDER_EMAIL || 'abelagaphe@gmail.com';

interface SubmittedOrder {
  reference: string;
  collectorName: string;
  collectorEmail: string;
}

function buildOrderSummary(
  items: BagItem[],
  subtotal: number,
  collectorName: string,
  collectorEmail: string,
  shippingCity: string,
  reference: string
): string {
  const lines = items.map(
    (item, idx) =>
      `${idx + 1}. ${item.work.printTitle} (${item.orderType}, ${item.size.dimensionsCm}) x${item.quantity} - GBP ${item.size.priceGbp * item.quantity}`
  );
  return [
    `Order Reference: ${reference}`,
    `Collector: ${collectorName}`,
    `Email: ${collectorEmail}`,
    `Delivery City: ${shippingCity || 'Not provided'}`,
    '',
    'Items:',
    ...lines,
    '',
    `Subtotal: GBP ${subtotal}`,
  ].join('\n');
}

export function BagDrawer({
  isOpen,
  items,
  orderEmail,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearBag,
}: BagDrawerProps) {
  const recipientEmail =
    orderEmail?.trim() || DEFAULT_ORDER_RECIPIENT_EMAIL;
  const formsubmitEndpoint = `https://formsubmit.co/ajax/${encodeURIComponent(
    recipientEmail
  )}`;
  const [collectorName, setCollectorName] = useState('');
  const [collectorEmail, setCollectorEmail] = useState('');
  const [shippingCity, setShippingCity] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastOrderSummary, setLastOrderSummary] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState<SubmittedOrder | null>(
    null
  );

  if (!isOpen) return null;

  const subtotal = items.reduce(
    (sum, item) => sum + item.size.priceGbp * item.quantity,
    0
  );

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = collectorName.trim();
    const trimmedEmail = collectorEmail.trim();
    const trimmedCity = shippingCity.trim();
    if (!trimmedName || !trimmedEmail || isSubmitting) return;

    const reference = `FG-2021-${Math.floor(1000 + Math.random() * 9000)}`;
    const summaryText = buildOrderSummary(
      items,
      subtotal,
      trimmedName,
      trimmedEmail,
      trimmedCity,
      reference
    );
    setLastOrderSummary(summaryText);
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(formsubmitEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          _replyto: trimmedEmail,
          _subject: `[Edition Order ${reference}] ${trimmedName} - £${subtotal}`,
          _template: 'table',
          _captcha: 'false',
          Reference: reference,
          Collector_Name: trimmedName,
          Collector_Email: trimmedEmail,
          Delivery_City: trimmedCity || '-',
          Order_Items: items
            .map(
              (item, idx) =>
                `${idx + 1}. ${item.work.printTitle} (${item.orderType} | ${item.size.dimensionsCm}) x${item.quantity} (£${item.size.priceGbp * item.quantity})`
            )
            .join('\n'),
          Subtotal: `£${subtotal}`,
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        success?: string | boolean;
        message?: string;
      } | null;

      const isSuccess =
        response.ok &&
        payload?.success !== false &&
        payload?.success !== 'false';

      if (!isSuccess) {
        const serverMsg = payload?.message?.trim();
        if (serverMsg && /activat/i.test(serverMsg)) {
          throw new Error(
            `Aktivasi satu kali diperlukan: buka inbox ${recipientEmail} (cek Spam/Promotions), klik link "Activate Form" dari FormSubmit, lalu kirim ulang pesanan.`
          );
        }
        throw new Error(
          serverMsg || `Order email endpoint returned status ${response.status}.`
        );
      }

      setSubmittedOrder({
        reference,
        collectorName: trimmedName,
        collectorEmail: trimmedEmail,
      });
      onClearBag();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Failed to send order email. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const mailtoFallbackHref = `mailto:${recipientEmail}?subject=${encodeURIComponent(
    `[Edition Order] ${collectorName.trim() || 'Collector'} - GBP ${subtotal}`
  )}&body=${encodeURIComponent(
    lastOrderSummary ||
      buildOrderSummary(
        items,
        subtotal,
        collectorName.trim(),
        collectorEmail.trim(),
        shippingCity.trim(),
        'DRAFT'
      )
  )}`;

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
              setSubmittedOrder(null);
              setSubmitError(null);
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
          {submittedOrder ? (
            <div className="border border-[#242424] bg-[#101010] p-6 flex flex-col gap-4">
              <span className="font-mono text-[11px] uppercase text-[#5C85C7]">
                EDITION RESERVATION SENT
              </span>
              <h3 className="text-[20px] font-light uppercase text-[#F5F5F5]">
                REFERENCE {submittedOrder.reference}
              </h3>
              <p className="text-[13px] leading-[19px] text-[#A3A3A3]">
                Thank you, {submittedOrder.collectorName}. Your order details
                have been dispatched to {recipientEmail} with reply contact{' '}
                {submittedOrder.collectorEmail}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmittedOrder(null);
                  setSubmitError(null);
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
                        <span className="font-mono text-[10px] uppercase text-[#5C85C7] block">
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
        {items.length > 0 && !submittedOrder && (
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

            {submitError && (
              <div
                role="alert"
                className="border border-[#234B8A] bg-[#090909] p-3 text-[12px] leading-[18px] text-[#F5F5F5] flex flex-col gap-2"
              >
                <span>{submitError}</span>
                <a
                  href={mailtoFallbackHref}
                  className="font-mono text-[11px] uppercase underline text-[#F5F5F5] hover:text-[#5C85C7] w-fit"
                >
                  OR SEND VIA EMAIL APP
                </a>
              </div>
            )}

            <input
              type="text"
              required
              disabled={isSubmitting}
              value={collectorName}
              onChange={(e) => setCollectorName(e.target.value)}
              placeholder="FULL NAME"
              aria-label="Collector full name"
              className="w-full bg-[#090909] border border-[#3A3A3A] px-3 py-2 text-[12px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none disabled:opacity-60"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="email"
                required
                disabled={isSubmitting}
                value={collectorEmail}
                onChange={(e) => setCollectorEmail(e.target.value)}
                placeholder="EMAIL ADDRESS"
                aria-label="Collector email address"
                className="w-full bg-[#090909] border border-[#3A3A3A] px-3 py-2 text-[12px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none disabled:opacity-60"
              />
              <input
                type="text"
                disabled={isSubmitting}
                value={shippingCity}
                onChange={(e) => setShippingCity(e.target.value)}
                placeholder="DELIVERY CITY"
                aria-label="Delivery city"
                className="w-full bg-[#090909] border border-[#3A3A3A] px-3 py-2 text-[12px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none disabled:opacity-60"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[44px] bg-[#F5F5F5] text-[#090909] py-3 text-[12px] tracking-[0.8px] uppercase hover:bg-[#A3A3A3] transition-colors duration-150 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting
                ? 'SENDING ORDER...'
                : `COMPLETE EDITION ORDER · £${subtotal}`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
