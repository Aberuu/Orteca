import {
  PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { LightboxCarouselSlide } from '../data/portfolio';
import { EditorialImage } from './EditorialImage';

interface LightboxCardCarouselProps {
  workKey: string;
  slides: LightboxCarouselSlide[];
  alt: string;
  fallbackTitle: string;
  requestedIndex?: { index: number; token: number } | null;
  onActiveIndexChange?: (logicalIndex: number) => void;
}

const SET_COUNT = 5;
const HOME_SET_IDX = 2;
const AUTO_SCROLL_INTERVAL_MS = 2800;
const INTERACTION_PAUSE_MS = 4000;
const SETTLE_DEBOUNCE_MS = 140;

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
  requestedIndex,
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
  const initializedKeyRef = useRef<string>('');
  const onActiveIndexChangeRef = useRef(onActiveIndexChange);
  onActiveIndexChangeRef.current = onActiveIndexChange;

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

  // Translate scrollTop by whole cycles cleanly without animations so loop wraps stay invisible.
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

      const targetCard = snapCenterIdx !== undefined ? cardRefs.current[snapCenterIdx] : null;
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

  const scrollToVirtualIdx = useCallback(
    (targetVirtual: number, behavior: ScrollBehavior) => {
      const rail = railRef.current;
      const card = cardRefs.current[targetVirtual];
      if (!rail || !card) return;

      const targetTop = getCenteredScrollTop(rail, card);
      if (behavior === 'instant') {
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
        setActiveIdx(targetVirtual);
        rail.scrollTo({ top: targetTop, behavior: 'smooth' });
      }
    },
    [setActiveIdx]
  );

  // Advance relative to current position and only rebase sets synchronously when nearing bounds.
  const stepSmooth = useCallback(
    (delta: -1 | 1) => {
      if (slideCount === 0) return;
      if (stepRafRef.current !== null) {
        cancelAnimationFrame(stepRafRef.current);
        stepRafRef.current = null;
      }

      const current = activeVirtualRef.current;
      const candidate = current + delta;
      if (candidate >= slideCount && candidate < slideCount * (SET_COUNT - 1)) {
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
    [scrollToVirtualIdx, silentShiftSets, slideCount]
  );

  const normalizeLoopSet = useCallback(() => {
    if (isRepositioningRef.current || isDraggingRef.current || slideCount === 0) {
      return;
    }
    const nearest = findNearestVirtualIdx();
    if (nearest === null) return;

    const homeStart = HOME_SET_IDX * slideCount;
    const homeEnd = (HOME_SET_IDX + 1) * slideCount;
    if (nearest < homeStart || nearest >= homeEnd) {
      const normalized = homeStart + (nearest % slideCount);
      const setDelta = Math.round((normalized - nearest) / slideCount);
      silentShiftSets(setDelta, normalized);
    } else if (nearest !== activeVirtualRef.current) {
      setActiveIdx(nearest);
    }
  }, [findNearestVirtualIdx, setActiveIdx, silentShiftSets, slideCount]);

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
    if (!requestedIndex || slideCount === 0) return;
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
    if (slideCount === 0) return;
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
  }, [slideCount, stepSmooth]);

  const markManualInteraction = () => {
    pausedUntilRef.current = Date.now() + INTERACTION_PAUSE_MS;
  };

  const handleScroll = () => {
    if (isRepositioningRef.current) return;
    const nearest = findNearestVirtualIdx();
    if (nearest !== null) {
      // Shift mid-scroll before hitting Set 0 or Set 4 walls so continuous scrolling stays infinite.
      if (nearest < slideCount) {
        silentShiftSets(2, undefined, nearest);
      } else if (nearest >= slideCount * (SET_COUNT - 1)) {
        silentShiftSets(-2, undefined, nearest);
      } else if (nearest !== activeVirtualRef.current) {
        setActiveIdx(nearest);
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

  const handleStep = (delta: -1 | 1) => {
    markManualInteraction();
    stepSmooth(delta);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const rail = railRef.current;
    if (!rail) return;
    markManualInteraction();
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

  return (
    <div
      className="flex flex-col gap-2.5"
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
      <div
        data-testid="lightbox-carousel-frame"
        className="relative w-full h-[56svh] sm:h-[60vh] lg:h-[min(74vh,650px)] bg-transparent border-0 overflow-hidden select-none"
      >
        <div
          ref={railRef}
          role="region"
          aria-label="Galeri carousel foto produk vertical 3 banding 2"
          data-testid="lightbox-carousel-rail"
          tabIndex={0}
          onScroll={handleScroll}
          onWheel={markManualInteraction}
          onTouchStart={markManualInteraction}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              handleStep(-1);
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              handleStep(1);
            }
          }}
          className="h-full w-full overflow-y-auto snap-y snap-mandatory overscroll-y-contain no-scrollbar lightbox-carousel-rail lightbox-carousel-mask flex flex-col items-center gap-4 sm:gap-5 px-4 py-5 cursor-grab active:cursor-grabbing focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#5C85C7]"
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
                data-virtual-index={entry.virtualIdx}
                data-logical-index={entry.logicalIdx}
                data-active-slide={isActive ? 'true' : undefined}
                aria-label={`Tampilkan foto ${entry.logicalIdx + 1} dari ${slideCount}`}
                aria-current={isActive ? 'true' : undefined}
                onClick={() => {
                  if (dragMovedRef.current) {
                    dragMovedRef.current = false;
                    return;
                  }
                  markManualInteraction();
                  if (!isActive) {
                    scrollToVirtualIdx(entry.virtualIdx, 'smooth');
                  }
                }}
                className={`aspect-[2/3] h-[72%] max-w-[calc(100%-0.5rem)] shrink-0 snap-center snap-always relative overflow-hidden border bg-transparent lightbox-carousel-card ${
                  isActive
                    ? 'border-[#5C85C7]/85 z-10'
                    : 'border-transparent'
                }`}
              >
                <EditorialImage
                  src={entry.slide.src}
                  alt={`${alt} - ${entry.slide.label}`}
                  fallbackTitle={fallbackTitle}
                  className="w-full h-full object-cover pointer-events-none"
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 font-mono text-[11px] uppercase tracking-[0.4px] tabular-nums">
          <span
            data-testid="lightbox-carousel-counter"
            className="text-[#F5F5F5]"
          >
            {String(logicalIdx + 1).padStart(2, '0')} /{' '}
            {String(slideCount).padStart(2, '0')}
          </span>
          <span className="text-[#A3A3A3] truncate">{activeSlide.label}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleStep(-1)}
            aria-label="Foto sebelumnya di carousel"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-[#2A2A2A] bg-[#090909] text-[#F5F5F5] hover:border-[#F5F5F5] transition-colors cursor-pointer"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleStep(1)}
            aria-label="Foto berikutnya di carousel"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-[#2A2A2A] bg-[#090909] text-[#F5F5F5] hover:border-[#F5F5F5] transition-colors cursor-pointer"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
