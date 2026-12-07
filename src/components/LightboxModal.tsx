import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  PhotoWork,
  PrintSizeOption,
  buildLightboxCarouselSlides,
  formatPriceIdr,
  getOptionPriceIdr,
} from '../data/portfolio';
import { LightboxCardCarousel } from './LightboxCardCarousel';

interface LightboxModalProps {
  work: PhotoWork | null;
  initialView?: 'edition' | 'gallery';
  allWorks: PhotoWork[];
  onClose: () => void;
  onNavigate: (work: PhotoWork) => void;
  onSelectForEdition: (work: PhotoWork) => void;
  onAddToBag: (
    work: PhotoWork,
    size: PrintSizeOption,
    orderType: 'PURCHASE' | 'PRE-ORDER'
  ) => void;
}

export function LightboxModal({
  work,
  initialView = 'edition',
  allWorks,
  onClose,
  onNavigate,
  onSelectForEdition,
  onAddToBag,
}: LightboxModalProps) {
  const hasSeparateGalleryPhoto = Boolean(
    work?.galleryImage?.trim() &&
      work.galleryImage.trim() !== work.image.trim()
  );
  const selectionKey = work ? `${work.id}:${initialView}` : '';
  const slides = useMemo(
    () => (work ? buildLightboxCarouselSlides(work, initialView) : []),
    [work, initialView]
  );
  const [activeSlideState, setActiveSlideState] = useState<{
    key: string;
    index: number;
  }>({ key: '', index: 0 });
  const [requestedSlide, setRequestedSlide] = useState<{
    index: number;
    token: number;
  } | null>(null);
  const activeSlideIndex =
    activeSlideState.key === selectionKey ? activeSlideState.index : 0;

  useEffect(() => {
    if (!work) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const currentIndex = allWorks.findIndex((item) => item.id === work.id);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && allWorks.length > 1) {
        const nextIndex = (currentIndex + 1) % allWorks.length;
        onNavigate(allWorks[nextIndex]);
      } else if (e.key === 'ArrowLeft' && allWorks.length > 1) {
        const prevIndex =
          (currentIndex - 1 + allWorks.length) % allWorks.length;
        onNavigate(allWorks[prevIndex]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [work, allWorks, onClose, onNavigate]);

  if (!work) return null;

  const currentIndex = allWorks.findIndex((item) => item.id === work.id);
  const prevWork =
    allWorks[(currentIndex - 1 + allWorks.length) % allWorks.length];
  const nextWork = allWorks[(currentIndex + 1) % allWorks.length];
  const defaultSize = work.sizes[0];
  const activeSlide = slides[activeSlideIndex] ?? slides[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${work.printTitle} full view`}
      className="fixed inset-0 z-50 bg-[#090909]/95 flex flex-col justify-between p-4 sm:p-8"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3 border-b border-[#242424] pb-3 sm:pb-4">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <span className="font-mono text-[11px] uppercase tabular-nums text-[#5C85C7] shrink-0">
            {work.seriesLabel}
          </span>
          <span className="text-[12px] uppercase tracking-[0.8px] text-[#F5F5F5] truncate">
            {work.seriesTitle}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate(prevWork)}
            aria-label="Previous article photograph"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-[#242424] text-[#F5F5F5] hover:border-[#F5F5F5] transition-colors duration-150 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate(nextWork)}
            aria-label="Next article photograph"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-[#242424] text-[#F5F5F5] hover:border-[#F5F5F5] transition-colors duration-150 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lightbox"
            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-[#3A3A3A] text-[#F5F5F5] hover:border-[#F5F5F5] font-mono text-[11px] uppercase transition-colors duration-150 cursor-pointer"
          >
            <span>ESC</span>
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 py-4 sm:py-6 overflow-y-auto items-center max-w-screen-xl mx-auto w-full">
        <div className="lg:col-span-7 flex flex-col gap-3">
          <LightboxCardCarousel
            key={selectionKey}
            workKey={selectionKey}
            slides={slides}
            alt={work.alt}
            fallbackTitle={work.printTitle}
            requestedIndex={requestedSlide}
            onActiveIndexChange={(idx) =>
              setActiveSlideState({ key: selectionKey, index: idx })
            }
          />

          {hasSeparateGalleryPhoto && (
            <div
              role="group"
              aria-label="Pilih foto tampilan Lightbox"
              className="flex flex-wrap items-center gap-2"
            >
              <button
                type="button"
                aria-pressed={activeSlide?.sourceType === 'gallery'}
                onClick={() => {
                  const targetIdx = slides.findIndex(
                    (slide) => slide.sourceType === 'gallery'
                  );
                  if (targetIdx >= 0) {
                    setRequestedSlide({ index: targetIdx, token: Date.now() });
                  }
                }}
                className={`min-h-[44px] px-3.5 border font-mono text-[11px] uppercase tracking-[0.4px] transition-colors cursor-pointer ${
                  activeSlide?.sourceType === 'gallery'
                    ? 'border-[#5C85C7] bg-[#142238] text-[#F5F5F5]'
                    : 'border-[#2A2A2A] bg-[#090909] text-[#C4C4C4] hover:border-[#F5F5F5] hover:text-[#F5F5F5]'
                }`}
              >
                FOTO GALLERY
              </button>
              <button
                type="button"
                aria-pressed={activeSlide?.sourceType === 'edition'}
                onClick={() => {
                  const targetIdx = slides.findIndex(
                    (slide) => slide.sourceType === 'edition'
                  );
                  if (targetIdx >= 0) {
                    setRequestedSlide({ index: targetIdx, token: Date.now() });
                  }
                }}
                className={`min-h-[44px] px-3.5 border font-mono text-[11px] uppercase tracking-[0.4px] transition-colors cursor-pointer ${
                  activeSlide?.sourceType === 'edition'
                    ? 'border-[#5C85C7] bg-[#142238] text-[#F5F5F5]'
                    : 'border-[#2A2A2A] bg-[#090909] text-[#C4C4C4] hover:border-[#F5F5F5] hover:text-[#F5F5F5]'
                }`}
              >
                FOTO EDITION
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between gap-6">
          <div className="flex flex-col gap-3">
            <span className="font-mono text-[11px] uppercase tabular-nums text-[#A3A3A3]">
              {work.editionNumber} · {work.location} · {work.year}
            </span>
            <h3 className="headline-lg-type text-[#F5F5F5]">
              {work.printTitle}
            </h3>
            <p className="text-[13px] leading-[20px] text-[#A3A3A3]">
              {work.curatorialNote}
            </p>
          </div>

          <div className="border-t border-b border-[#242424] py-4 flex flex-col gap-2">
            <span className="text-[10px] tracking-[0.6px] uppercase text-[#A3A3A3]">
              GARMENT &amp; FABRIC NOTES
            </span>
            <span className="font-mono text-[11px] leading-[18px] text-[#F5F5F5]">
              {work.cameraSpecs}
            </span>
            <span className="text-[12px] leading-[18px] text-[#A3A3A3]">
              {work.paperStock}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            {work.status === 'SOLD_OUT' ? (
              <span className="flex-1 min-h-[44px] inline-flex items-center justify-center border border-[#3A3A3A] text-[#A3A3A3] px-5 py-3 text-center font-mono text-[12px] tracking-[0.8px] uppercase whitespace-nowrap">
                EDITION SOLD OUT
              </span>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onAddToBag(
                    work,
                    defaultSize,
                    work.status === 'PRE_ORDER' ? 'PRE-ORDER' : 'PURCHASE'
                  )
                }
                className="flex-1 min-h-[44px] inline-flex items-center justify-center bg-[#F5F5F5] text-[#090909] px-5 py-3 text-[12px] tracking-[0.8px] uppercase hover:bg-[#A3A3A3] transition-colors duration-150 whitespace-nowrap cursor-pointer"
              >
                {work.status === 'PRE_ORDER' ? 'PRE-ORDER' : 'ORDER'} SIZE{' '}
                {defaultSize.label}
                {getOptionPriceIdr(defaultSize) > 0
                  ? ` · ${formatPriceIdr(getOptionPriceIdr(defaultSize))}`
                  : ''}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onSelectForEdition(work);
                onClose();
              }}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center border border-[#F5F5F5] bg-[#090909] text-[#F5F5F5] px-5 py-3 text-[12px] tracking-[0.8px] uppercase hover:bg-[#F5F5F5] hover:text-[#090909] transition-colors duration-150 whitespace-nowrap cursor-pointer"
            >
              VIEW IN ARTICLE SHOWCASE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
