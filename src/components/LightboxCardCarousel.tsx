import {
  PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ChevronDown,
  ChevronUp,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { LightboxCarouselSlide } from '../data/portfolio';
import { ResilientImage } from './ResilientImage';

interface LightboxCardCarouselProps {
  workKey: string;
  slides: LightboxCarouselSlide[];
  alt: string;
  fallbackTitle: string;
  articleCode: string;
  articleLocation: string;
  requestedIndex?: { index: number; token: number } | null;
  requestedStep?: { delta: -1 | 1; token: number } | null;
  isFullscreen: boolean;
  onOpenFullscreen: () => void;
  onCloseFullscreen: () => void;
  onActiveIndexChange?: (logicalIndex: number) => void;
}

const SET_COUNT = 5;
const HOME_SET_IDX = 2;
const AUTO_SCROLL_INTERVAL_MS = 2800;
const INTERACTION_PAUSE_MS = 4000;
const SETTLE_DEBOUNCE_MS = 140;
const FULLSCREEN_WHEEL_COOLDOWN_MS = 320;

function getCenteredScrollTop(
  rail: HTMLDivElement,
  card: HTMLButtonElement
): number {
  return card.offsetTop - (rail.clientHeight - card.offsetHeight) / 2;
}

export function LightboxCardCarousel({
  workKey,
  slides,
  alt,
  fallbackTitle,
  articleCode,
  articleLocation,
  requestedIndex,
  requestedStep,
  isFullscreen,
  onOpenFullscreen,
  onCloseFullscreen,
  onActiveIndexChange,
}: LightboxCardCarouselProps) {
  const slideCount = slides.length;
  const virtualSlides = useMemo(
    () =>
      slideCount > 0
        ? Array.from({ length: SET_COUNT }, (_, setIdx) => setIdx).flatMap(
            (setIdx) =>
              slides.map((slide, logicalIdx) => ({
                slide,
                setIdx,
                logicalIdx,
                virtualIdx: setIdx * slideCount + logicalIdx,
              }))
          )
        : [],
    [slides, slideCount]
  );

  const initialVirtualIdx = HOME_SET_IDX * slideCount;
  const [activeVirtualIdx, setActiveVirtualIdx] =
    useState<number>(initialVirtualIdx);
  const [fullscreenZoom, setFullscreenZoom] = useState(false);
  const [isDesktopStage, setIsDesktopStage] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(min-width: 640px)').matches
      : true
  );

  const activeVirtualRef = useRef<number>(initialVirtualIdx);
  const railRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const isHoveredRef = useRef(false);
  const isFocusedRef = useRef(false);
  const isDraggingRef = useRef(false);
  const dragMovedRef = useRef(false);
  const dragStartYRef = useRef(0);
  const dragStartScrollTopRef = useRef(0);
  const isRepositioningRef = useRef(false);
  const pausedUntilRef = useRef(0);
  const settleTimerRef = useRef<number | null>(null);
  const stepRafRef = useRef<number | null>(null);
  const pendingSmoothTargetRef = useRef<{
    virtualIdx: number;
    expiresAt: number;
  } | null>(null);
  const fullscreenWheelAtRef = useRef(0);
  const initializedKeyRef = useRef<string>('');
  const lastRequestedIndexTokenRef = useRef<number | null>(null);
  const lastRequestedStepTokenRef = useRef<number | null>(null);
  const onActiveIndexChangeRef = useRef(onActiveIndexChange);
  onActiveIndexChangeRef.current = onActiveIndexChange;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 640px)');
    const syncBreakpoint = () => setIsDesktopStage(mq.matches);
    syncBreakpoint();
    mq.addEventListener('change', syncBreakpoint);
    return () => mq.removeEventListener('change', syncBreakpoint);
  }, []);

  const findNearestVirtualIdx = useCallback((): number | null => {
    const rail = railRef.current;
    if (!rail || slideCount === 0) return null;

    const viewportCenter = rail.scrollTop + rail.clientHeight / 2;
    let bestIdx: number | null = null;
    let bestDist = Infinity;

    for (let i = 0; i < slideCount * SET_COUNT; i += 1) {
      const card = cardRefs.current[i];
      if (!card) continue;
      const cardCenter = card.offsetTop + card.offsetHeight / 2;
      const dist = Math.abs(cardCenter - viewportCenter);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    return bestIdx;
  }, [slideCount]);

  const setActiveIdx = useCallback(
    (nextVirtual: number) => {
      activeVirtualRef.current = nextVirtual;
      setActiveVirtualIdx(nextVirtual);
      if (slideCount > 0) {
        onActiveIndexChangeRef.current?.(nextVirtual % slideCount);
      }
    },
    [slideCount]
  );

  const getCyclePeriodPx = useCallback((): number => {
    if (slideCount === 0) return 0;
    const firstHome = cardRefs.current[HOME_SET_IDX * slideCount];
    const firstNext = cardRefs.current[(HOME_SET_IDX + 1) * slideCount];
    if (!firstHome || !firstNext) return 0;
    return firstNext.offsetTop - firstHome.offsetTop;
  }, [slideCount]);

  // Translate scrollTop by whole cycles without animations so infinite loop wraps stay invisible.
  const silentShiftSets = useCallback(
    (
      setDelta: number,
      snapCenterIdx?: number,
      anchorIdx?: number
    ): number | null => {
      const rail = railRef.current;
      const period = getCyclePeriodPx();
      if (!rail || period <= 0 || setDelta === 0) return null;

      const baseIdx = anchorIdx ?? activeVirtualRef.current;
      const targetIdx =
        snapCenterIdx ?? baseIdx + setDelta * slideCount;
      if (targetIdx < 0 || targetIdx >= slideCount * SET_COUNT) return null;

      isRepositioningRef.current = true;
      rail.setAttribute('data-wrapping', 'true');
      rail.style.scrollSnapType = 'none';

      const targetCard =
        snapCenterIdx !== undefined ? cardRefs.current[snapCenterIdx] : null;
      if (targetCard) {
        rail.scrollTop = getCenteredScrollTop(rail, targetCard);
      } else {
        const deltaPx = setDelta * period;
        rail.scrollTop += deltaPx;
        if (isDraggingRef.current) {
          dragStartScrollTopRef.current += deltaPx;
        }
      }

      setActiveIdx(targetIdx);
      void rail.offsetHeight;

      requestAnimationFrame(() => {
        const curRail = railRef.current;
        if (curRail) {
          curRail.style.scrollSnapType = '';
        }
        isRepositioningRef.current = false;
        requestAnimationFrame(() => {
          railRef.current?.removeAttribute('data-wrapping');
        });
      });

      return targetIdx;
    },
    [getCyclePeriodPx, setActiveIdx, slideCount]
  );

  const clearSettleTimer = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  }, []);

  const scrollToVirtualIdx = useCallback(
    (targetVirtual: number, behavior: ScrollBehavior) => {
      clearSettleTimer();
      const rail = railRef.current;
      const card = cardRefs.current[targetVirtual];
      if (!rail || !card) return;

      const targetTop = getCenteredScrollTop(rail, card);
      if (behavior === 'instant') {
        pendingSmoothTargetRef.current = null;
        isRepositioningRef.current = true;
        rail.setAttribute('data-wrapping', 'true');
        rail.style.scrollSnapType = 'none';
        rail.scrollTop = targetTop;
        setActiveIdx(targetVirtual);
        void rail.offsetHeight;
        requestAnimationFrame(() => {
          if (railRef.current) {
            railRef.current.style.scrollSnapType = '';
          }
          isRepositioningRef.current = false;
          requestAnimationFrame(() => {
            railRef.current?.removeAttribute('data-wrapping');
          });
        });
      } else {
        // Guard against stale scrollend/settle events from a superseded scroll aborting this glide.
        pendingSmoothTargetRef.current = {
          virtualIdx: targetVirtual,
          expiresAt: Date.now() + 900,
        };
        setActiveIdx(targetVirtual);
        rail.scrollTo({ top: targetTop, behavior: 'smooth' });
      }
    },
    [clearSettleTimer, setActiveIdx]
  );

  // Advance relative to current position and rebase sets synchronously when nearing bounds.
  const stepSmooth = useCallback(
    (delta: -1 | 1) => {
      if (slideCount === 0) return;
      clearSettleTimer();
      if (stepRafRef.current !== null) {
        cancelAnimationFrame(stepRafRef.current);
        stepRafRef.current = null;
      }

      const current = activeVirtualRef.current;
      const candidate = current + delta;
      if (
        candidate >= slideCount &&
        candidate < slideCount * (SET_COUNT - 1)
      ) {
        scrollToVirtualIdx(candidate, 'smooth');
        return;
      }

      const targetHomeIdx = HOME_SET_IDX * slideCount + (current % slideCount);
      const setDelta = Math.round((targetHomeIdx - current) / slideCount);
      const rebased = setDelta !== 0 ? silentShiftSets(setDelta) : current;
      const nextTarget = (rebased ?? current) + delta;
      stepRafRef.current = requestAnimationFrame(() => {
        stepRafRef.current = requestAnimationFrame(() => {
          stepRafRef.current = null;
          scrollToVirtualIdx(nextTarget, 'smooth');
        });
      });
    },
    [clearSettleTimer, scrollToVirtualIdx, silentShiftSets, slideCount]
  );

  const normalizeLoopSet = useCallback(() => {
    if (isRepositioningRef.current || isDraggingRef.current || slideCount === 0) {
      return;
    }
    const nearest = findNearestVirtualIdx();
    if (nearest === null) return;

    const pending = pendingSmoothTargetRef.current;
    if (pending && Date.now() < pending.expiresAt && nearest !== pending.virtualIdx) {
      clearSettleTimer();
      settleTimerRef.current = window.setTimeout(() => {
        settleTimerRef.current = null;
        normalizeLoopSet();
      }, 120);
      return;
    }
    pendingSmoothTargetRef.current = null;

    const homeStart = HOME_SET_IDX * slideCount;
    const homeEnd = (HOME_SET_IDX + 1) * slideCount;
    if (nearest < homeStart || nearest >= homeEnd) {
      const normalized = homeStart + (nearest % slideCount);
      const setDelta = Math.round((normalized - nearest) / slideCount);
      silentShiftSets(setDelta, normalized);
    } else if (nearest !== activeVirtualRef.current) {
      setActiveIdx(nearest);
    }
  }, [clearSettleTimer, findNearestVirtualIdx, setActiveIdx, silentShiftSets, slideCount]);

  useLayoutEffect(() => {
    if (slideCount === 0) return;
    if (initializedKeyRef.current !== workKey) {
      initializedKeyRef.current = workKey;
      pausedUntilRef.current = 0;
      const startIdx = HOME_SET_IDX * slideCount;
      scrollToVirtualIdx(startIdx, 'instant');
      const raf = requestAnimationFrame(() => {
        scrollToVirtualIdx(startIdx, 'instant');
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [workKey, slideCount, scrollToVirtualIdx]);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail || slideCount === 0 || typeof ResizeObserver === 'undefined') {
      return;
    }
    const ro = new ResizeObserver(() => {
      if (isDraggingRef.current) return;
      const current = activeVirtualRef.current;
      const target = HOME_SET_IDX * slideCount + (current % slideCount);
      scrollToVirtualIdx(target, 'instant');
    });
    ro.observe(rail);
    return () => ro.disconnect();
  }, [slideCount, scrollToVirtualIdx]);

  useEffect(() => {
    if (
      !requestedIndex ||
      slideCount === 0 ||
      requestedIndex.token === lastRequestedIndexTokenRef.current
    ) {
      return;
    }
    lastRequestedIndexTokenRef.current = requestedIndex.token;
    const clampedLogical =
      ((requestedIndex.index % slideCount) + slideCount) % slideCount;
    pausedUntilRef.current = Date.now() + INTERACTION_PAUSE_MS;

    const current = activeVirtualRef.current;
    let bestTarget = HOME_SET_IDX * slideCount + clampedLogical;
    let bestDist = Infinity;
    for (let s = 1; s <= SET_COUNT - 2; s += 1) {
      const candidate = s * slideCount + clampedLogical;
      const dist = Math.abs(candidate - current);
      if (dist < bestDist) {
        bestDist = dist;
        bestTarget = candidate;
      }
    }
    scrollToVirtualIdx(bestTarget, 'smooth');
  }, [requestedIndex, slideCount, scrollToVirtualIdx]);

  const markManualInteraction = useCallback(() => {
    pausedUntilRef.current = Date.now() + INTERACTION_PAUSE_MS;
  }, []);

  const markManualViewportGesture = useCallback(() => {
    pendingSmoothTargetRef.current = null;
    markManualInteraction();
  }, [markManualInteraction]);

  const handleStep = useCallback(
    (delta: -1 | 1) => {
      markManualInteraction();
      stepSmooth(delta);
    },
    [markManualInteraction, stepSmooth]
  );

  useEffect(() => {
    if (
      !requestedStep ||
      slideCount === 0 ||
      requestedStep.token === lastRequestedStepTokenRef.current
    ) {
      return;
    }
    lastRequestedStepTokenRef.current = requestedStep.token;
    handleStep(requestedStep.delta);
  }, [requestedStep, slideCount, handleStep]);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;

    const handleScrollEnd = () => {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
      normalizeLoopSet();
    };

    rail.addEventListener('scrollend', handleScrollEnd);
    return () => {
      rail.removeEventListener('scrollend', handleScrollEnd);
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
      if (stepRafRef.current !== null) {
        cancelAnimationFrame(stepRafRef.current);
      }
    };
  }, [normalizeLoopSet]);

  useEffect(() => {
    if (slideCount === 0 || isFullscreen) return;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const timer = window.setInterval(() => {
      if (
        isHoveredRef.current ||
        isFocusedRef.current ||
        isDraggingRef.current ||
        isRepositioningRef.current ||
        Date.now() < pausedUntilRef.current
      ) {
        return;
      }
      stepSmooth(1);
    }, AUTO_SCROLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [slideCount, isFullscreen, stepSmooth]);

  useEffect(() => {
    setFullscreenZoom(false);
  }, [isFullscreen, activeVirtualIdx]);

  const handleScroll = () => {
    if (isRepositioningRef.current) return;
    const nearest = findNearestVirtualIdx();
    if (nearest !== null) {
      const pending = pendingSmoothTargetRef.current;
      if (nearest < slideCount) {
        pendingSmoothTargetRef.current = null;
        silentShiftSets(2, undefined, nearest);
      } else if (nearest >= slideCount * (SET_COUNT - 1)) {
        pendingSmoothTargetRef.current = null;
        silentShiftSets(-2, undefined, nearest);
      } else if (
        pending &&
        Date.now() < pending.expiresAt &&
        nearest !== pending.virtualIdx
      ) {
        // Keep active slide on the target while smooth scroll is in transit.
      } else {
        if (pending && nearest === pending.virtualIdx) {
          pendingSmoothTargetRef.current = null;
        }
        if (nearest !== activeVirtualRef.current) {
          setActiveIdx(nearest);
        }
      }
    }

    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
    }
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      normalizeLoopSet();
    }, SETTLE_DEBOUNCE_MS);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const rail = railRef.current;
    if (!rail) return;
    markManualViewportGesture();
    isDraggingRef.current = true;
    dragMovedRef.current = false;
    dragStartYRef.current = e.clientY;
    dragStartScrollTopRef.current = rail.scrollTop;
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const rail = railRef.current;
    if (!rail) return;
    const deltaY = e.clientY - dragStartYRef.current;
    if (Math.abs(deltaY) > 6 && !dragMovedRef.current) {
      dragMovedRef.current = true;
      rail.style.scrollSnapType = 'none';
    }
    if (dragMovedRef.current) {
      rail.scrollTop = dragStartScrollTopRef.current - deltaY;
    }
  };

  const handlePointerUp = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    const rail = railRef.current;
    if (!rail) return;
    rail.style.scrollSnapType = '';
    if (dragMovedRef.current) {
      const nearest = findNearestVirtualIdx();
      if (nearest !== null) {
        scrollToVirtualIdx(nearest, 'smooth');
      }
    }
  };

  if (slideCount === 0) return null;

  const logicalIdx = activeVirtualIdx % slideCount;
  const activeSlide = slides[logicalIdx] ?? slides[0];
  const nextLogicalIdx = (logicalIdx + 1) % slideCount;
  const lookNum = String(logicalIdx + 1).padStart(2, '0');
  const totalNum = String(slideCount).padStart(2, '0');
  const nextNum = String(nextLogicalIdx + 1).padStart(2, '0');

  return (
    <>
      <div
        className="flex-1 min-h-0 flex flex-col gap-2.5"
        onMouseEnter={() => {
          isHoveredRef.current = true;
        }}
        onMouseLeave={() => {
          isHoveredRef.current = false;
        }}
        onFocusCapture={() => {
          isFocusedRef.current = true;
        }}
        onBlurCapture={() => {
          isFocusedRef.current = false;
        }}
      >
        <div className="flex-1 min-h-0 flex items-stretch gap-2 sm:gap-4">
          {isDesktopStage && (
            <div
              className="flex flex-col justify-center py-4 shrink-0"
              role="tablist"
              aria-label="Look progress"
            >
              {slides.map((slide, idx) => {
                const active = idx === logicalIdx;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      markManualInteraction();
                      scrollToVirtualIdx(HOME_SET_IDX * slideCount + idx, 'smooth');
                    }}
                    aria-label={`Look ${String(idx + 1).padStart(2, '0')}`}
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center group focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <span
                      aria-hidden="true"
                      className={
                        active
                          ? 'block w-1 h-10 bg-accent-bright transition-all duration-150'
                          : 'block w-1 h-7 bg-outline group-hover:bg-on-surface-variant transition-all duration-150'
                      }
                    />
                  </button>
                );
              })}
            </div>
          )}

          <div
            data-testid="lightbox-carousel-frame"
            className="relative flex-1 min-h-[360px] h-[58svh] sm:h-[64vh] lg:h-full bg-transparent border-0 overflow-hidden select-none"
          >
            <div
              ref={railRef}
              role="region"
              aria-label="Galeri carousel foto produk vertical 3 banding 2"
              data-testid="lightbox-carousel-rail"
              tabIndex={0}
              onScroll={handleScroll}
              onWheel={markManualViewportGesture}
              onTouchStart={markManualViewportGesture}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="h-full w-full overflow-y-auto snap-y snap-mandatory overscroll-y-contain no-scrollbar lightbox-carousel-rail lightbox-carousel-mask flex flex-col items-center gap-4 sm:gap-5 px-3 py-5 cursor-grab active:cursor-grabbing focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent-bright"
            >
              {virtualSlides.map((entry) => {
                const isActive = entry.virtualIdx === activeVirtualIdx;
                return (
                  <button
                    key={`${entry.setIdx}-${entry.slide.id}`}
                    ref={(el) => {
                      cardRefs.current[entry.virtualIdx] = el;
                    }}
                    type="button"
                    data-testid={isActive ? 'lightbox-active-stage' : undefined}
                    data-virtual-index={entry.virtualIdx}
                    data-logical-index={entry.logicalIdx}
                    data-active-slide={isActive ? 'true' : undefined}
                    aria-label={
                      isActive
                        ? `Buka layar penuh foto ${entry.logicalIdx + 1} dari ${slideCount}`
                        : `Tampilkan foto ${entry.logicalIdx + 1} dari ${slideCount}`
                    }
                    aria-current={isActive ? 'true' : undefined}
                    onClick={() => {
                      if (dragMovedRef.current) {
                        dragMovedRef.current = false;
                        return;
                      }
                      markManualInteraction();
                      if (isActive) {
                        onOpenFullscreen();
                      } else {
                        scrollToVirtualIdx(entry.virtualIdx, 'smooth');
                      }
                    }}
                    className={`aspect-[2/3] h-[74%] max-w-[calc(100%-0.5rem)] shrink-0 snap-center snap-always relative overflow-hidden border bg-transparent lightbox-carousel-card group ${
                      isActive
                        ? 'border-accent-bright/90 z-10'
                        : 'border-transparent'
                    }`}
                  >
                    <ResilientImage
                      src={entry.slide.src}
                      alt={`${alt} - ${entry.slide.label}`}
                      fetchPriority={isActive ? 'high' : undefined}
                      className="w-full h-full object-cover pointer-events-none"
                      fallbackCode={articleCode}
                      fallbackTitle={entry.slide.label}
                    />

                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-gutter-sm right-gutter-sm min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-outline bg-surface-dim/80 text-on-surface opacity-85 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100 transition-opacity duration-150"
                      >
                        <Maximize2 className="w-4 h-4" aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-gutter-xs border-t border-outline-variant shrink-0">
          <div className="flex items-center gap-gutter-sm sm:gap-gutter-md min-w-0 font-mono text-mono-sm uppercase tabular-nums">
            <span
              data-testid="lightbox-carousel-counter"
              className="text-on-surface whitespace-nowrap shrink-0"
            >
              {lookNum} / {totalNum}
            </span>
            <span className="text-on-surface-variant whitespace-nowrap shrink-0">
              {activeSlide.label}
            </span>
            <span className="hidden lg:inline text-secondary truncate">
              {articleLocation}
            </span>
          </div>

          <div className="flex items-center gap-gutter-xs shrink-0">
            <button
              type="button"
              onClick={() => handleStep(1)}
              data-testid="lightbox-next-preview-label"
              aria-label={`Lanjut ke look ${nextNum}`}
              className="min-h-[44px] px-2.5 border border-outline bg-surface text-on-surface-variant hover:border-primary hover:text-on-surface font-mono text-mono-sm uppercase transition-colors cursor-pointer whitespace-nowrap"
            >
              NEXT: LOOK {nextNum} ↓
            </button>
            <button
              type="button"
              onClick={onOpenFullscreen}
              aria-label="Perbesar foto ke layar penuh"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-outline bg-surface-container-low text-on-surface hover:border-primary focus-visible:outline-2 focus-visible:outline-accent-bright transition-colors cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleStep(-1)}
              aria-label="Foto sebelumnya di carousel"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-outline bg-surface-container-low text-on-surface hover:border-primary focus-visible:outline-2 focus-visible:outline-accent-bright transition-colors cursor-pointer"
            >
              <ChevronUp className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label="Foto berikutnya di carousel"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-outline bg-surface-container-low text-on-surface hover:border-primary focus-visible:outline-2 focus-visible:outline-accent-bright transition-colors cursor-pointer"
            >
              <ChevronDown className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {isFullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Fullscreen view: ${fallbackTitle} ${activeSlide.label}`}
          onWheel={(e) => {
            if (Math.abs(e.deltaY) < 18) return;
            const now = Date.now();
            if (now - fullscreenWheelAtRef.current < FULLSCREEN_WHEEL_COOLDOWN_MS) {
              return;
            }
            fullscreenWheelAtRef.current = now;
            handleStep(e.deltaY > 0 ? 1 : -1);
          }}
          className="fixed inset-0 z-[60] bg-surface-dim flex flex-col justify-between p-4 sm:p-6 select-none"
        >
          <div className="flex items-center justify-between gap-3 border-b border-outline-variant pb-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0 font-mono text-mono-sm uppercase">
              <span className="text-accent-bright shrink-0">{articleCode}</span>
              <span className="text-on-surface truncate">{fallbackTitle}</span>
              <span className="text-on-surface-variant tabular-nums shrink-0">
                {lookNum} / {totalNum}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setFullscreenZoom((z) => !z)}
                aria-pressed={fullscreenZoom}
                aria-label={
                  fullscreenZoom
                    ? 'Reset zoom layar penuh'
                    : 'Zoom foto layar penuh'
                }
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-outline bg-surface text-on-surface hover:border-primary focus-visible:outline-2 focus-visible:outline-accent-bright transition-colors cursor-pointer"
              >
                {fullscreenZoom ? (
                  <ZoomOut className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ZoomIn className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={onCloseFullscreen}
                aria-label="Keluar dari layar penuh"
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 border border-outline bg-surface text-on-surface hover:border-primary focus-visible:outline-2 focus-visible:outline-accent-bright font-mono text-mono-sm uppercase transition-colors cursor-pointer whitespace-nowrap"
              >
                <Minimize2 className="w-4 h-4" aria-hidden="true" />
                <span>TUTUP</span>
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 flex items-center justify-center overflow-hidden py-3">
            <button
              type="button"
              onClick={() => setFullscreenZoom((z) => !z)}
              aria-label={
                fullscreenZoom
                  ? 'Reset zoom layar penuh'
                  : 'Zoom foto layar penuh'
              }
              data-testid="lightbox-fullscreen-image-wrap"
              className={`max-w-full max-h-full transition-[scale,transform] duration-300 ease-out flex items-center justify-center focus-visible:outline-2 focus-visible:outline-accent-bright ${
                fullscreenZoom ? 'scale-150 cursor-zoom-out' : 'scale-100 cursor-zoom-in'
              }`}
            >
              <ResilientImage
                key={`fs-${activeSlide.id}`}
                src={activeSlide.src}
                alt={`${alt} - ${activeSlide.label}`}
                className="max-w-full max-h-[calc(100dvh-150px)] w-auto h-auto object-contain pointer-events-none"
                fallbackCode={articleCode}
                fallbackTitle={activeSlide.label}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-outline-variant pt-3 shrink-0">
            <span className="font-mono text-mono-sm uppercase text-on-surface-variant truncate">
              {activeSlide.label} · {articleLocation}
            </span>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Look sebelumnya di layar penuh"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-outline bg-surface-container-low text-on-surface hover:border-primary focus-visible:outline-2 focus-visible:outline-accent-bright transition-colors cursor-pointer"
              >
                <ChevronUp className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label="Look berikutnya di layar penuh"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-outline bg-surface-container-low text-on-surface hover:border-primary focus-visible:outline-2 focus-visible:outline-accent-bright transition-colors cursor-pointer"
              >
                <ChevronDown className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
