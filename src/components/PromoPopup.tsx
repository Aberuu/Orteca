import { X } from 'lucide-react';
import { PhotoWork, PromoPopupConfig } from '../data/portfolio';
import { EditorialImage } from './EditorialImage';

interface PromoPopupProps {
  config: PromoPopupConfig;
  products: PhotoWork[];
  onNavigateToEdition: (work: PhotoWork) => void;
  onDismiss: () => void;
}

function getStatusBadgeLabel(
  work: PhotoWork,
  customBadge: string
): string {
  if (customBadge.trim()) return customBadge;
  if (work.status === 'PRE_ORDER') return 'PRE-ORDER OPEN';
  if (work.status === 'ON_SALE') return 'ON SALE NOW';
  return 'AVAILABLE & PRE-ORDER';
}

export function PromoPopup({
  config,
  products,
  onNavigateToEdition,
  onDismiss,
}: PromoPopupProps) {
  if (!config.enabled) return null;

  const activeProducts = products.filter((item) => item.status !== 'SOLD_OUT');
  if (activeProducts.length === 0) return null;

  const targetWork =
    activeProducts.find((item) => item.id === config.targetWorkId) ??
    activeProducts[0];

  const lowestPrice = Math.min(
    ...targetWork.sizes.map((size) => size.priceGbp)
  );
  const positionClass =
    config.position === 'bottom-left'
      ? 'left-4 sm:left-6'
      : 'right-4 sm:right-6';

  return (
    <aside
      aria-label="Notifikasi edisi dan pre-order"
      className={`promo-popup-enter fixed bottom-4 sm:bottom-6 ${positionClass} z-40 w-[336px] max-w-[calc(100vw-2rem)] bg-[#0F0F0F] border border-[#2A2A2A] border-t-2 border-t-[#234B8A] text-[#F5F5F5] shadow-[0_16px_40px_rgba(0,0,0,0.65)]`}
    >
      <div className="flex items-center justify-between border-b border-[#242424] pl-3.5 pr-1">
        <span className="font-mono text-[10px] leading-[14px] tracking-[0.5px] uppercase text-[#5C85C7] truncate py-2">
          {getStatusBadgeLabel(targetWork, config.badgeText)}
        </span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup notifikasi promosi"
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-[#A3A3A3] hover:text-[#F5F5F5] transition-colors duration-150 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#F5F5F5]"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onNavigateToEdition(targetWork)}
        className="w-full p-3.5 flex items-center gap-3.5 text-left hover:bg-[#161616] transition-colors duration-200 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#F5F5F5]"
      >
        <EditorialImage
          src={targetWork.image}
          alt={targetWork.alt}
          fallbackTitle={targetWork.printTitle}
          className="w-16 h-20 object-cover shrink-0 border border-[#242424]"
        />
        <div className="min-w-0 flex-1 flex flex-col gap-1">
          <span className="font-mono text-[10px] leading-[14px] tracking-[0.4px] uppercase text-[#B8B8B8]">
            {targetWork.indexNumber} {targetWork.seriesTitle}
          </span>
          <span className="text-[13px] leading-[17px] tracking-[0.4px] uppercase text-[#F5F5F5] truncate">
            {targetWork.printTitle}
          </span>
          <p className="text-[12px] leading-[16px] text-[#C4C4C4] line-clamp-2">
            {config.headline}
          </p>
          <div className="flex items-center justify-between gap-2 pt-1.5">
            <span className="font-mono text-[12px] tabular-nums text-[#F5F5F5]">
              FROM £{lowestPrice}
            </span>
            <span className="font-mono text-[10px] tracking-[0.5px] uppercase text-[#5C85C7] underline underline-offset-4">
              {config.ctaLabel || 'VIEW EDITION'}
            </span>
          </div>
        </div>
      </button>
    </aside>
  );
}
