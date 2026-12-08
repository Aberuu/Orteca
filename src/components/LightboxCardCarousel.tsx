import { useEffect, useRef, useState, type WheelEvent } from 'react';
import { ChevronDown, ChevronUp, ZoomIn, ZoomOut } from 'lucide-react';
import { LightboxCarouselSlide } from '../data/portfolio';
import { ResilientImage } from './ResilientImage';

interface LightboxCardCarouselProps {
  workKey: string;
  slides: LightboxCarouselSlide[];
  activeIndex: number;
  articleCode: string;
  articleLocation: string;
  alt: string;
  onSelectIndex: (nextIndex: number) => void;
  onStepLook: (delta: number) => void;
}

const WHEEL_COOLDOWN_MS = 320;
const WHEEL_THRESHOLD_PX = 18;

export function LightboxCardCarousel({
  workKey,
  slides,
  activeIndex,
  articleCode,
  articleLocation,
  alt,
  onSelectIndex,
  onStepLook,
}: LightboxCardCarouselProps) {
  const totalLooks = slides.length;
  const safeLookIdx =
    totalLooks > 0 ? ((activeIndex % totalLooks) + totalLooks) % totalLooks : 0;
  const prevIdx =
    totalLooks > 0 ? (safeLookIdx - 1 + totalLooks) % totalLooks : 0;
  const nextIdx = totalLooks > 0 ? (safeLookIdx + 1) % totalLooks : 0;

  const activeSlide = slides[safeLookIdx];
  const prevSlide = slides[prevIdx];
  const nextSlide = slides[nextIdx];

  const [isZoomed, setIsZoomed] = useState(false);
  const [isDesktopStage, setIsDesktopStage] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 640px)').matches
      : true
  );
  const lastWheelAtRef = useRef<number>(0);

  // Sync breakpoint so hidden vertical tab buttons never remain zero-sized in mobile DOM.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 640px)');
    const syncBreakpoint = () => setIsDesktopStage(mq.matches);
    syncBreakpoint();
    mq.addEventListener('change', syncBreakpoint);
    return () => mq.removeEventListener('change', syncBreakpoint);
  }, []);

  // Reset image zoom whenever user steps to another look or article.
  useEffect(() => {
    setIsZoomed(false);
  }, [workKey, safeLookIdx]);

  if (totalLooks === 0 || !activeSlide || !prevSlide || !nextSlide) {
    return null;
  }

  const handleStageWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (Math.abs(event.deltaY) < WHEEL_THRESHOLD_PX) return;
    const now = Date.now();
    if (now - lastWheelAtRef.current < WHEEL_COOLDOWN_MS) return;
    lastWheelAtRef.current = now;
    if (event.deltaY > 0) {
      onStepLook(1);
    } else {
      onStepLook(-1);
    }
  };

  const lookNum = String(safeLookIdx + 1).padStart(2, '0');
  const totalNum = String(totalLooks).padStart(2, '0');
  const nextNum = String(nextIdx + 1).padStart(2, '0');

  return (
    <div className="flex flex-col gap-gutter-sm">
      <div
        data-testid="lightbox-carousel-rail"
        className="flex items-stretch gap-gutter-md"
        onWheel={handleStageWheel}
      >
        {isDesktopStage && (
          <div
            className="flex flex-col justify-center py-gutter-lg"
            role="tablist"
            aria-label="Look progress"
          >
            {slides.map((slide, idx) => {
              const active = idx === safeLookIdx;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectIndex(idx)}
                  aria-label={`Look ${String(idx + 1).padStart(2, '0')}`}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center group focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <span
                    aria-hidden="true"
                    className={
                      active
                        ? 'block w-1 h-12 bg-accent-bright transition-all duration-150'
                        : 'block w-1 h-8 bg-outline group-hover:bg-on-surface-variant transition-all duration-150'
                    }
                  />
                </button>
              );
            })}
          </div>
        )}

        <div className="flex-1 flex flex-col gap-gutter-xs overflow-hidden">
          <button
            type="button"
            onClick={() => onStepLook(-1)}
            aria-label="Preview previous look"
            className="relative w-full h-14 bg-surface-container-low border border-outline-variant overflow-hidden group text-left focus-visible:outline-2 focus-visible:outline-accent-bright"
          >
            <ResilientImage
              key={`prev-${prevSlide.id}`}
              src={prevSlide.src}
              alt=""
              className="w-full h-full object-cover object-[50%_22%] blur-sm scale-105 opacity-20 group-hover:opacity-40 transition-opacity duration-150"
              fallbackCode={articleCode}
              fallbackTitle={prevSlide.label}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-surface-dim/20 via-surface-dim/70 to-surface-dim"
            />
          </button>

          <button
            type="button"
            data-testid="lightbox-active-stage"
            data-active-slide="true"
            data-logical-index={safeLookIdx}
            onClick={() => setIsZoomed((z) => !z)}
            aria-label={isZoomed ? 'Reset image zoom' : 'Zoom active look'}
            aria-pressed={isZoomed}
            className="relative w-full h-[380px] sm:h-[520px] bg-surface-container-low border border-accent-bright overflow-hidden group text-left block focus-visible:outline-2 focus-visible:outline-primary"
          >
            <ResilientImage
              key={`active-${activeSlide.id}`}
              src={activeSlide.src}
              alt={`${alt} - ${activeSlide.label}`}
              fetchPriority="high"
              className={`w-full h-full object-cover object-[50%_22%] transition-[scale,transform] duration-300 ease-out ${
                isZoomed
                  ? 'scale-125 cursor-zoom-out'
                  : 'scale-100 cursor-zoom-in'
              }`}
              fallbackCode={articleCode}
              fallbackTitle={activeSlide.label}
            />

            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-gutter-sm right-gutter-sm min-h-[44px] min-w-[44px] inline-flex items-center justify-center border border-outline bg-surface-dim/85 text-on-surface opacity-85 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100 transition-opacity duration-150"
            >
              {isZoomed ? (
                <ZoomOut className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ZoomIn className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onStepLook(1)}
            aria-label="Preview next look"
            className="relative w-full h-24 bg-surface-container-low border border-outline-variant overflow-hidden group text-left focus-visible:outline-2 focus-visible:outline-accent-bright"
          >
            <ResilientImage
              key={`next-${nextSlide.id}`}
              src={nextSlide.src}
              alt=""
              className="w-full h-full object-cover object-[50%_22%] blur-sm scale-105 opacity-25 group-hover:opacity-45 transition-opacity duration-150"
              fallbackCode={articleCode}
              fallbackTitle={nextSlide.label}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-surface-dim/20 via-surface-dim/75 to-surface-dim"
            />
            <span
              data-testid="lightbox-next-preview-label"
              className="absolute bottom-gutter-xs left-gutter-sm font-mono text-mono-sm uppercase text-on-surface-variant group-hover:text-on-surface transition-colors duration-150"
            >
              NEXT: LOOK {nextNum} ↓
            </span>
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between pt-gutter-xs border-t border-outline-variant">
        <div className="flex items-center gap-gutter-md min-w-0">
          <span
            data-testid="lightbox-carousel-counter"
            className="font-mono text-mono-sm uppercase tabular-nums text-on-surface whitespace-nowrap shrink-0"
          >
            {lookNum} / {totalNum}
          </span>
          <span className="font-mono text-mono-sm uppercase text-on-surface-variant whitespace-nowrap shrink-0">
            {activeSlide.label}
          </span>
          <span className="hidden md:inline font-mono text-mono-sm text-secondary truncate">
            {articleLocation}
          </span>
        </div>

        <div className="flex items-center gap-gutter-xs shrink-0">
          <button
            type="button"
            onClick={() => onStepLook(-1)}
            aria-label="Scroll up to previous look"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center border border-outline bg-surface-container-low text-on-surface hover:border-primary focus-visible:outline-2 focus-visible:outline-accent-bright transition-colors duration-150"
          >
            <ChevronUp className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onStepLook(1)}
            aria-label="Scroll down to next look"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center border border-outline bg-surface-container-low text-on-surface hover:border-primary focus-visible:outline-2 focus-visible:outline-accent-bright transition-colors duration-150"
          >
            <ChevronDown className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
