import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  PhotoWork,
  PrintSizeOption,
  buildLightboxCarouselSlides,
  formatPriceIdr,
  getOptionPriceIdr,
} from '../data/portfolio';
import { LightboxCardCarousel } from './LightboxCardCarousel';
import { ResilientImage } from './ResilientImage';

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
  onStartPreOrder?: (work: PhotoWork, size: PrintSizeOption) => void;
}

export function LightboxModal({
  work,
  initialView = 'edition',
  allWorks,
  onClose,
  onNavigate,
  onSelectForEdition,
  onAddToBag,
  onStartPreOrder,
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
  const [requestedStep, setRequestedStep] = useState<{
    delta: -1 | 1;
    token: number;
  } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const actionTokenRef = useRef(0);

  const activeSlideIndex =
    activeSlideState.key === selectionKey ? activeSlideState.index : 0;

  // Exit photo fullscreen cleanly whenever modal switches article or closes.
  useEffect(() => {
    setIsFullscreen(false);
  }, [selectionKey]);

  const dispatchStep = useCallback((delta: -1 | 1) => {
    actionTokenRef.current += 1;
    setRequestedStep({ delta, token: actionTokenRef.current });
  }, []);

  const dispatchIndex = useCallback((index: number) => {
    actionTokenRef.current += 1;
    setRequestedSlide({ index, token: actionTokenRef.current });
  }, []);

  useEffect(() => {
    if (!work) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const currentIndex = allWorks.findIndex((item) => item.id === work.id);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (isFullscreen) {
          setIsFullscreen(false);
        } else {
          onClose();
        }
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        dispatchStep(1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        dispatchStep(-1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        if (isFullscreen) {
          dispatchStep(1);
        } else if (allWorks.length > 1) {
          const nextIndex = (currentIndex + 1) % allWorks.length;
          onNavigate(allWorks[nextIndex]);
        }
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        if (isFullscreen) {
          dispatchStep(-1);
        } else if (allWorks.length > 1) {
          const prevIndex =
            (currentIndex - 1 + allWorks.length) % allWorks.length;
          onNavigate(allWorks[prevIndex]);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [work, allWorks, isFullscreen, onClose, onNavigate, dispatchStep]);

  if (!work) return null;

  const currentIndex = allWorks.findIndex((item) => item.id === work.id);
  const prevWork =
    allWorks[(currentIndex - 1 + allWorks.length) % allWorks.length];
  const nextWork = allWorks[(currentIndex + 1) % allWorks.length];
  const defaultSize = work.sizes[0];
  const activeSlide = slides[activeSlideIndex] ?? slides[0];
  const backdropWorks = allWorks.slice(0, 4);
  const unitPriceIdr = getOptionPriceIdr(defaultSize);
  const primaryActionLabel =
    work.status === 'PRE_ORDER'
      ? `PRE-ORDER SIZE ${defaultSize.label}`
      : `ORDER SIZE ${defaultSize.label}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${work.printTitle} full view`}
      className="fixed inset-0 z-50 w-screen h-[100dvh] overflow-y-auto lg:overflow-hidden bg-surface text-on-surface"
    >
      {/* Dimmed 4-Column Gallery Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 grid grid-cols-2 sm:grid-cols-4 gap-gutter-xs bg-surface-dim opacity-15 pointer-events-none"
      >
        {backdropWorks.map((item) => (
          <ResilientImage
            key={item.id}
            src={item.galleryImage || item.image}
            alt=""
            className="w-full h-full object-cover grayscale"
            fallbackCode="ORTECA"
            fallbackTitle={item.seriesTitle}
          />
        ))}
      </div>

      {/* Edge-to-Edge Fullscreen Lightbox Shell */}
      <div className="relative z-10 w-full min-h-[100dvh] lg:h-[100dvh] bg-surface-dim/90 flex flex-col justify-between px-4 sm:px-8 lg:px-10 py-4 sm:py-5">
        <header className="flex items-center justify-between gap-gutter-md border-b border-outline-variant pb-3 shrink-0">
          <div className="flex items-center gap-gutter-md min-w-0">
            <span className="font-mono text-mono-sm uppercase text-accent-bright tabular-nums whitespace-nowrap shrink-0">
              {work.seriesLabel}
            </span>
            <span className="font-label text-label-sm uppercase text-on-surface truncate">
              {work.seriesTitle}
            </span>
          </div>

          <div className="flex items-center gap-gutter-xs shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(prevWork)}
              aria-label="Previous article photograph"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center border border-outline bg-surface text-on-surface hover:border-primary focus-visible:outline-2 focus-visible:outline-accent-bright transition-colors duration-150"
            >
              <ChevronLeft className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate(nextWork)}
              aria-label="Next article photograph"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center border border-outline bg-surface text-on-surface hover:border-primary focus-visible:outline-2 focus-visible:outline-accent-bright transition-colors duration-150"
            >
              <ChevronRight className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close lightbox"
              className="min-h-[44px] inline-flex items-center gap-gutter-xs border border-outline bg-surface text-on-surface px-gutter-md font-mono text-mono-sm uppercase hover:border-primary focus-visible:outline-2 focus-visible:outline-accent-bright transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              <span>ESC</span>
              <X className="w-[16px] h-[16px]" aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 py-3 lg:py-4 items-center">
          <div className="lg:col-span-8 lg:h-full min-h-0 flex flex-col justify-between gap-2.5">
            <LightboxCardCarousel
              key={selectionKey}
              workKey={selectionKey}
              slides={slides}
              alt={work.alt}
              fallbackTitle={work.printTitle}
              articleCode={work.seriesLabel}
              articleLocation={work.location}
              requestedIndex={requestedSlide}
              requestedStep={requestedStep}
              isFullscreen={isFullscreen}
              onOpenFullscreen={() => setIsFullscreen(true)}
              onCloseFullscreen={() => setIsFullscreen(false)}
              onActiveIndexChange={(idx) =>
                setActiveSlideState({ key: selectionKey, index: idx })
              }
            />

            {hasSeparateGalleryPhoto && (
              <div
                role="group"
                aria-label="Pilih foto tampilan Lightbox"
                className="flex flex-wrap items-center gap-gutter-sm shrink-0"
              >
                <button
                  type="button"
                  aria-pressed={activeSlide?.sourceType === 'gallery'}
                  onClick={() => {
                    const targetIdx = slides.findIndex(
                      (slide) => slide.sourceType === 'gallery'
                    );
                    if (targetIdx >= 0) {
                      dispatchIndex(targetIdx);
                    }
                  }}
                  className={`min-h-[44px] px-3.5 border font-mono text-mono-sm uppercase transition-colors cursor-pointer ${
                    activeSlide?.sourceType === 'gallery'
                      ? 'border-accent-bright bg-accent text-on-accent'
                      : 'border-outline bg-surface text-on-surface-variant hover:border-primary hover:text-on-surface'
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
                      dispatchIndex(targetIdx);
                    }
                  }}
                  className={`min-h-[44px] px-3.5 border font-mono text-mono-sm uppercase transition-colors cursor-pointer ${
                    activeSlide?.sourceType === 'edition'
                      ? 'border-accent-bright bg-accent text-on-accent'
                      : 'border-outline bg-surface text-on-surface-variant hover:border-primary hover:text-on-surface'
                  }`}
                >
                  FOTO EDITION
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 min-h-0 lg:max-h-full lg:overflow-y-auto flex flex-col gap-gutter-lg lg:pr-2 py-1">
            <div className="flex flex-col gap-gutter-sm">
              <span className="font-mono text-mono-sm uppercase text-on-surface-variant tabular-nums">
                {work.editionNumber} · {work.location} · {work.year}
              </span>
              <h3 className="font-headline text-headline-lg-mobile sm:text-headline-lg uppercase text-on-surface text-balance">
                {work.printTitle}
              </h3>
              <div className="flex flex-col gap-3">
                {work.curatorialNote
                  .split(/\n{2,}/)
                  .map((para) => para.trim())
                  .filter(Boolean)
                  .map((para, idx) => (
                    <p
                      key={idx}
                      className="font-body text-body-md text-on-surface-variant max-w-prose text-pretty leading-relaxed"
                    >
                      {para}
                    </p>
                  ))}
              </div>
            </div>

            <div className="border-t border-b border-outline-variant py-gutter-md flex flex-col gap-gutter-xs">
              <span className="font-mono text-mono-sm uppercase text-on-surface-variant">
                GARMENT &amp; FABRIC NOTES
              </span>
              <span className="font-mono text-mono-sm text-on-surface">
                {work.cameraSpecs}
              </span>
              <p className="font-body text-body-md text-on-surface-variant text-pretty">
                {work.paperStock}
              </p>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <button
                type="button"
                onClick={() => {
                  onSelectForEdition(work);
                  onClose();
                }}
                className="min-h-[48px] inline-flex items-center justify-center border border-primary bg-surface text-on-surface px-gutter-md font-mono text-mono-sm uppercase hover:bg-primary hover:text-on-primary focus-visible:outline-2 focus-visible:outline-accent-bright transition-colors duration-150 whitespace-nowrap"
              >
                VIEW IN ARTICLE SHOWCASE
              </button>

              {work.status === 'SOLD_OUT' ? (
                <div className="min-h-[44px] inline-flex items-center justify-center border border-outline bg-surface-container-low text-on-surface-variant px-gutter-md font-mono text-mono-sm uppercase whitespace-nowrap">
                  EDITION SOLD OUT
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    work.status === 'PRE_ORDER' && onStartPreOrder
                      ? onStartPreOrder(work, defaultSize)
                      : onAddToBag(
                          work,
                          defaultSize,
                          work.status === 'PRE_ORDER' ? 'PRE-ORDER' : 'PURCHASE'
                        )
                  }
                  className="min-h-[44px] inline-flex items-center justify-center border border-accent-bright bg-accent text-on-accent px-gutter-md font-mono text-mono-sm uppercase hover:bg-accent-bright hover:text-on-accent-bright focus-visible:outline-2 focus-visible:outline-primary transition-colors duration-150 whitespace-nowrap"
                >
                  {primaryActionLabel}
                  {unitPriceIdr > 0
                    ? ` · ${formatPriceIdr(unitPriceIdr)}`
                    : ''}
                </button>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
