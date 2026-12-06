import { FormEvent, useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { PublicOrderStatusView } from '../data/orders';
import { lookupOrderStatus } from '../lib/storeApi';

interface OrderLookupModalProps {
  isOpen: boolean;
  initialOrderCode?: string;
  initialContact?: string;
  onOrderFound: (order: PublicOrderStatusView, contact: string) => void;
  onClose: () => void;
}

export function OrderLookupModal({
  isOpen,
  initialOrderCode = '',
  initialContact = '',
  onOrderFound,
  onClose,
}: OrderLookupModalProps) {
  const [orderCode, setOrderCode] = useState(initialOrderCode);
  const [contact, setContact] = useState(initialContact);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (initialOrderCode) setOrderCode(initialOrderCode);
    if (initialContact) setContact(initialContact);
  }, [isOpen, initialOrderCode, initialContact]);

  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanCode = orderCode.trim().toUpperCase();
    const cleanContact = contact.trim();
    if (!cleanCode || !cleanContact || isSearching) return;

    setError(null);
    setIsSearching(true);
    try {
      const order = await lookupOrderStatus(cleanCode, cleanContact);
      onOrderFound(order, cleanContact);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Pesanan tidak ditemukan atau kontak tidak sesuai.'
      );
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cek status pesanan Orteca"
      className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-[#090909] text-[#F5F5F5] border border-[#2A2A2A]">
        <header className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#242424]">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#5C85C7] block">
              ORDER TRACKING
            </span>
            <h2 className="text-[16px] font-light uppercase tracking-[0.5px] text-[#F5F5F5]">
              CEK STATUS PESANAN
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup cek pesanan"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-[#2C2C2C] text-[#F5F5F5] hover:border-[#F5F5F5]"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="p-5 flex flex-col gap-4">
          <p className="text-[13px] leading-[19px] text-[#B8B8B8]">
            Masukkan kode pesanan serta email atau nomor WhatsApp yang Anda
            gunakan saat checkout untuk melihat status validasi QRIS, progres
            produksi Pre-Order, atau mengunggah ulang bukti transfer.
          </p>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="lookup-order-code"
              className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#B8B8B8]"
            >
              KODE PESANAN
            </label>
            <input
              id="lookup-order-code"
              type="text"
              required
              autoFocus
              value={orderCode}
              onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
              placeholder="CONTOH: ORT-2026-K7M4P9"
              className="w-full min-h-[44px] bg-[#101010] border border-[#3A3A3A] px-3 py-2 font-mono text-[16px] sm:text-[13px] uppercase text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="lookup-contact"
              className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#B8B8B8]"
            >
              EMAIL ATAU NO. WHATSAPP
            </label>
            <input
              id="lookup-contact"
              type="text"
              required
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="email@domain.com atau 08xx..."
              className="w-full min-h-[44px] bg-[#101010] border border-[#3A3A3A] px-3 py-2 text-[16px] sm:text-[13px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="border border-[#FFB4AB]/50 bg-[#240B0D] px-3 py-2 text-[12px] text-[#FFB4AB]"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSearching}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-[#F5F5F5] text-[#090909] py-3 text-[12px] tracking-[0.8px] uppercase hover:bg-[#D4D4D4] transition-colors duration-150 disabled:opacity-60"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span>{isSearching ? 'MENCARI...' : 'LACAK PESANAN'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
