import { AnimationEvent, CSSProperties, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  PhotoWork,
  PromoPopupConfig,
  formatPriceIdr,
  getLowestPriceIdr,
  normalizePromoAutoHideSeconds,
} from '../data/portfolio';
import { EditorialImage } from './EditorialImage';

const PROMO_POPUP_APPEAR_DELAY_MS = 2000;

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
  const [isReady, setIsReady] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  // Delay mount so hero entrance animations settle before showing the popup.
  useEffect(() => {
    if (!config.enabled) {
      setIsReady(false);
      return;
    }
    const appearTimer = window.setTimeout(() => {
      setIsReady(true);
    }, PROMO_POPUP_APPEAR_DELAY_MS);
    return () => window.clearTimeout(appearTimer);
  }, [config.enabled]);

  useEffect(() => {
    if (!isExiting) return;
    const fallbackTimer = window.setTimeout(() => {
      onDismiss();
    }, 460);
    return () => window.clearTimeout(fallbackTimer);
  }, [isExiting, onDismiss]);

  if (!config.enabled || !isReady) return null;

  const activeProducts = products.filter((item) => item.status !== 'SOLD_OUT');
  if (activeProducts.length === 0) return null;

  const targetWork =
    activeProducts.find((item) => item.id === config.targetWorkId) ??
    activeProducts[0];

  const lowestPrice = getLowestPriceIdr(targetWork.sizes);
  const priceLabel =
    lowestPrice > 0 ? `FROM ${formatPriceIdr(lowestPrice)}` : 'PRE-ORDER VIA WA';
  const positionClass =
    config.position === 'bottom-left'
      ? 'left-4 sm:left-6'
      : 'right-4 sm:right-6';
  const durationSeconds = normalizePromoAutoHideSeconds(config.autoHideSeconds);

  const handleProgressAnimationEnd = (e: AnimationEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.target !== e.currentTarget) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    setIsExiting(true);
  };

  const handleAsideAnimationEnd = (e: AnimationEvent<HTMLElement>) => {
    if (e.target !== e.currentTarget || !isExiting) return;
    onDismiss();
  };

  return (
    <aside
      aria-label="Notifikasi edisi dan pre-order"
      data-position={config.position}
      data-state={isExiting ? 'exiting' : 'open'}
      onAnimationEnd={handleAsideAnimationEnd}
      style={{ '--promo-duration': `${durationSeconds * 1000}ms` } as CSSProperties}
      className={`${
        isExiting ? 'promo-popup-exit' : 'promo-popup-enter'
      } promo-popup-card fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] inset-x-3 sm:inset-x-auto sm:bottom-6 ${positionClass} z-40 sm:w-[336px] sm:max-w-[calc(100vw-2rem)] bg-[#0F0F0F] border border-[#2A2A2A] border-t-0 text-[#F5F5F5] shadow-[0_16px_40px_rgba(0,0,0,0.65)] overflow-hidden`}
    >
      <div
        aria-hidden="true"
        className="w-full h-[2px] bg-[#18202C] overflow-hidden"
      >
        <div
          className="promo-popup-progress h-full w-full bg-[#234B8A]"
          onAnimationEnd={handleProgressAnimationEnd}
        />
      </div>

      <div className="flex items-center sm:block">
        <div className="order-2 sm:order-none shrink-0 flex items-center justify-between sm:border-b sm:border-[#242424] sm:pl-3.5 pr-1">
          <span className="hidden sm:block font-mono text-[10px] leading-[14px] tracking-[0.5px] uppercase text-[#5C85C7] truncate py-2">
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
          className="order-1 sm:order-none flex-1 min-w-0 w-full p-2.5 sm:p-3.5 flex items-center gap-3 sm:gap-3.5 text-left hover:bg-[#161616] transition-colors duration-200 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#F5F5F5]"
        >
          <EditorialImage
            src={targetWork.image}
            alt={targetWork.alt}
            fallbackTitle={targetWork.printTitle}
            className="w-11 h-14 sm:w-16 sm:h-20 object-cover shrink-0 border border-[#242424]"
          />
          <div className="min-w-0 flex-1 flex flex-col gap-0.5 sm:gap-1">
            <span className="font-mono text-[10px] leading-[14px] tracking-[0.4px] uppercase text-[#B8B8B8] truncate">
              {targetWork.indexNumber} {targetWork.seriesTitle}
            </span>
            <span className="text-[12px] sm:text-[13px] leading-[16px] sm:leading-[17px] tracking-[0.4px] uppercase text-[#F5F5F5] truncate">
              {targetWork.printTitle}
            </span>
            <p className="hidden sm:block text-[12px] leading-[16px] text-[#C4C4C4] line-clamp-2">
              {config.headline}
            </p>
            <div className="flex items-center justify-between gap-2 pt-0.5 sm:pt-1.5">
              <span className="font-mono text-[11px] sm:text-[12px] tabular-nums text-[#F5F5F5]">
                {priceLabel}
              </span>
              <span className="font-mono text-[10px] tracking-[0.5px] uppercase text-[#5C85C7] underline underline-offset-4 whitespace-nowrap">
                {config.ctaLabel || 'VIEW ARTICLE'}
              </span>
            </div>
          </div>
        </button>
      </div>
    </aside>
  );
}
