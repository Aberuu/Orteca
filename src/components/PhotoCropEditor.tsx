import {
  KeyboardEvent,
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import {
  Eye,
  EyeOff,
  Grid3x3,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  PhotoWork,
  formatPriceIdr,
  getOptionPriceIdr,
} from '../data/portfolio';
import {
  CROP_MAX_ZOOM,
  CROP_MIN_ZOOM,
  CropPanMetrics,
  DEFAULT_EDITION_CROP,
  DEFAULT_GALLERY_CROP,
  DEFAULT_HERO_CROP,
  ImageCrop,
  clampCrop,
  formatAspectRatioLabel,
  getCropImageStyle,
  getCropPanMetrics,
  getCropTransformStyle,
} from '../lib/imageCrop';
import { EditorialImage } from './EditorialImage';

export type CropEditorMode = 'edition' | 'gallery' | 'hero';
type ScreenPreset = 'auto' | '16:9' | '16:10';

interface PhotoCropEditorProps {
  mode: CropEditorMode;
  imageSrc: string;
  imageAlt?: string;
  fallbackTitle?: string;
  crop?: ImageCrop;
  onChange: (nextCrop: ImageCrop) => void;
  product?: PhotoWork;
  siblingProducts?: PhotoWork[];
  heroTitle?: string;
  isFrontHeroCard?: boolean;
}

const DEFAULT_CROP_BY_MODE: Record<CropEditorMode, ImageCrop> = {
  edition: DEFAULT_EDITION_CROP,
  gallery: DEFAULT_GALLERY_CROP,
  hero: DEFAULT_HERO_CROP,
};

const GALLERY_COLS_EXACT: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
};

function readViewportAspect(): number {
  if (typeof window === 'undefined' || window.innerHeight <= 0) {
    return 16 / 10;
  }
  const raw = window.innerWidth / window.innerHeight;
  return Math.min(2.2, Math.max(1.25, raw));
}

function GalleryCardOverlay({ item }: { item: PhotoWork }) {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[10] bg-[linear-gradient(to_top,rgba(5,5,5,0.95)_0%,rgba(5,5,5,0.68)_22%,rgba(5,5,5,0.12)_50%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[12] p-3 lg:p-4 flex items-end justify-between gap-2"
      >
        <div className="min-w-0">
          <span className="block h-px w-5 bg-[#234B8A] mb-1" />
          <p className="font-mono text-[9px] uppercase tracking-[0.4px] text-[#C4C4C4] truncate">
            {item.seriesLabel}
          </p>
          <p className="text-[11px] uppercase tracking-[0.6px] text-[#F5F5F5] truncate">
            {item.seriesTitle}
          </p>
        </div>
        <span className="font-mono text-[9px] text-[#F5F5F5] shrink-0">
          {item.indexNumber}
        </span>
      </div>
    </>
  );
}

export function PhotoCropEditor({
  mode,
  imageSrc,
  imageAlt = '',
  fallbackTitle,
  crop,
  onChange,
  product,
  siblingProducts = [],
  heroTitle,
  isFrontHeroCard = false,
}: PhotoCropEditorProps) {
  const defaultCrop = DEFAULT_CROP_BY_MODE[mode];
  const resolvedCrop = clampCrop(crop, defaultCrop);

  const [screenPreset, setScreenPreset] = useState<ScreenPreset>('auto');
  const [windowAspect, setWindowAspect] = useState<number>(readViewportAspect);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [showOverlayText, setShowOverlayText] = useState(true);
  const [showGuides, setShowGuides] = useState(false);
  const [previewGalleryColor, setPreviewGalleryColor] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [lockedHint, setLockedHint] = useState<string | null>(null);

  const [naturalSize, setNaturalSize] = useState<{
    width: number;
    height: number;
  } | null>(null);
  const [canvasSize, setCanvasSize] = useState<{
    width: number;
    height: number;
  }>({ width: 0, height: 0 });

  const inlineCanvasRef = useRef<HTMLDivElement | null>(null);
  const fullscreenCanvasRef = useRef<HTMLDivElement | null>(null);
  const dragSessionRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    initialCrop: ImageCrop;
    metrics: CropPanMetrics;
  } | null>(null);

  const zoomInputId = useId();
  const xInputId = useId();
  const yInputId = useId();

  useEffect(() => {
    setNaturalSize(null);
  }, [imageSrc]);

  useEffect(() => {
    const handleResize = () => setWindowAspect(readViewportAspect());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!lockedHint) return;
    const timer = window.setTimeout(() => setLockedHint(null), 3200);
    return () => window.clearTimeout(timer);
  }, [lockedHint]);

  useEffect(() => {
    const target = isFullscreen
      ? fullscreenCanvasRef.current
      : inlineCanvasRef.current;
    if (!target) return;

    const updateRect = () => {
      const rect = target.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCanvasSize({ width: rect.width, height: rect.height });
      }
    };
    updateRect();

    if (typeof ResizeObserver === 'undefined') {
      return;
    }
    const observer = new ResizeObserver(updateRect);
    observer.observe(target);
    return () => observer.disconnect();
  }, [isFullscreen, mode, screenPreset, windowAspect, siblingProducts.length]);

  useEffect(() => {
    if (!isFullscreen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullscreen]);

  const handleActiveImageLoad = useCallback(
    (dims: { width: number; height: number }) => {
      setNaturalSize((prev) =>
        prev && prev.width === dims.width && prev.height === dims.height
          ? prev
          : dims
      );
    },
    []
  );

  const previewAspect =
    screenPreset === '16:9'
      ? 16 / 9
      : screenPreset === '16:10'
        ? 16 / 10
        : windowAspect;

  const panMetrics = getCropPanMetrics(
    canvasSize.width,
    canvasSize.height,
    naturalSize?.width ?? 0,
    naturalSize?.height ?? 0,
    resolvedCrop.zoom
  );

  const updateCrop = (partial: Partial<ImageCrop>) => {
    setLockedHint(null);
    onChange(clampCrop({ ...resolvedCrop, ...partial }, defaultCrop));
  };

  const applyPreset = (preset: ImageCrop) => {
    setLockedHint(null);
    onChange(clampCrop(preset, defaultCrop));
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) {
      return;
    }
    const target = event.currentTarget;
    const rect = target.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    const startMetrics = getCropPanMetrics(
      rect.width,
      rect.height,
      naturalSize?.width ?? 0,
      naturalSize?.height ?? 0,
      resolvedCrop.zoom
    );

    target.setPointerCapture(event.pointerId);
    dragSessionRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      initialCrop: resolvedCrop,
      metrics: startMetrics,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const session = dragSessionRef.current;
    if (!session || session.pointerId !== event.pointerId) {
      return;
    }

    const deltaX = event.clientX - session.startX;
    const deltaY = event.clientY - session.startY;
    const { canPanX, canPanY, maxPanX, maxPanY } = session.metrics;

    // Move photo 1:1 with pointer using real pixel overflow on each unlocked axis.
    const nextX = canPanX
      ? session.initialCrop.x - (deltaX / maxPanX) * 100
      : session.initialCrop.x;
    const nextY = canPanY
      ? session.initialCrop.y - (deltaY / maxPanY) * 100
      : session.initialCrop.y;

    if (!canPanY && Math.abs(deltaY) > 12 && Math.abs(deltaY) > Math.abs(deltaX)) {
      setLockedHint('Naikkan Zoom (misal 125%) agar foto bisa digeser atas-bawah.');
    } else if (!canPanX && Math.abs(deltaX) > 12 && Math.abs(deltaX) > Math.abs(deltaY)) {
      setLockedHint('Naikkan Zoom (misal 125%) agar foto bisa digeser kiri-kanan.');
    }

    onChange(
      clampCrop(
        {
          ...session.initialCrop,
          x: nextX,
          y: nextY,
        },
        defaultCrop
      )
    );
  };

  const endDragSession = (event: ReactPointerEvent<HTMLDivElement>) => {
    const session = dragSessionRef.current;
    if (!session || session.pointerId !== event.pointerId) {
      return;
    }
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragSessionRef.current = null;
    setIsDragging(false);
  };

  const handleCanvasKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 5 : 2;
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        if (panMetrics.canPanX) updateCrop({ x: resolvedCrop.x - step });
        break;
      case 'ArrowRight':
        event.preventDefault();
        if (panMetrics.canPanX) updateCrop({ x: resolvedCrop.x + step });
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (panMetrics.canPanY) updateCrop({ y: resolvedCrop.y - step });
        break;
      case 'ArrowDown':
        event.preventDefault();
        if (panMetrics.canPanY) updateCrop({ y: resolvedCrop.y + step });
        break;
      case '+':
      case '=':
        event.preventDefault();
        updateCrop({ zoom: resolvedCrop.zoom + 0.05 });
        break;
      case '-':
      case '_':
        event.preventDefault();
        updateCrop({ zoom: resolvedCrop.zoom - 0.05 });
        break;
      case '0':
        event.preventDefault();
        applyPreset(defaultCrop);
        break;
      default:
        break;
    }
  };

  const showRuleOfThirds = showGuides || isDragging;
  const ruleOfThirdsGuides = showRuleOfThirds ? (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[15]">
      <div className="absolute inset-y-0 left-1/3 w-px border-l border-dashed border-[#F5F5F5]/25" />
      <div className="absolute inset-y-0 left-2/3 w-px border-l border-dashed border-[#F5F5F5]/25" />
      <div className="absolute inset-x-0 top-1/3 h-px border-t border-dashed border-[#F5F5F5]/25" />
      <div className="absolute inset-x-0 top-2/3 h-px border-t border-dashed border-[#F5F5F5]/25" />
    </div>
  ) : null;

  const editionTabs = (siblingProducts.length > 0 ? siblingProducts : product ? [product] : []).slice(0, 4);
  const galleryItems = (siblingProducts.length > 0 ? siblingProducts : product ? [product] : []).slice(0, 4);
  const galleryColsExact =
    GALLERY_COLS_EXACT[Math.max(1, galleryItems.length)] ?? 'grid-cols-4';
  const zoomPercent = Math.round(resolvedCrop.zoom * 100);

  const renderInteractiveViewport = (fullscreenViewport: boolean) => {
    const canvasRefToBind = fullscreenViewport ? fullscreenCanvasRef : inlineCanvasRef;
    const canvasTestId = fullscreenViewport
      ? 'crop-fullscreen-canvas'
      : 'crop-drag-canvas';

    if (mode === 'edition') {
      return (
        <div
          ref={canvasRefToBind}
          role="application"
          tabIndex={0}
          data-testid={canvasTestId}
          aria-label="Kanvas geser crop foto section Edition. Klik dan geser foto atau gunakan tombol panah."
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDragSession}
          onPointerCancel={endDragSession}
          onKeyDown={handleCanvasKeyDown}
          style={
            fullscreenViewport
              ? { touchAction: 'none' }
              : { aspectRatio: String(previewAspect), touchAction: 'none' }
          }
          className={`relative w-full ${
            fullscreenViewport ? 'h-full' : ''
          } bg-[#090909] border border-[#2C2C2C] overflow-hidden select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5C85C7] ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div
            className="absolute inset-0"
            style={getCropTransformStyle(resolvedCrop, defaultCrop)}
          >
            <EditorialImage
              src={imageSrc}
              alt={imageAlt || product?.alt || 'Preview Section Edition'}
              fallbackTitle={fallbackTitle || product?.printTitle}
              onImageLoad={handleActiveImageLoad}
              style={getCropImageStyle(resolvedCrop, defaultCrop)}
              className="w-full h-full object-cover pointer-events-none select-none"
            />
          </div>

          {ruleOfThirdsGuides}

          {showOverlayText && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[10] bg-[linear-gradient(to_top,rgba(5,5,5,0.96)_0%,rgba(5,5,5,0.84)_24%,rgba(5,5,5,0.22)_52%,rgba(5,5,5,0.72)_100%)]"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 z-[12] px-4 sm:px-6 pt-4 flex items-center justify-between gap-3"
              >
                <span className="font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.8px] text-[#E5E5E5] hidden sm:inline">
                  ORTECA COMPANY
                </span>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 mx-auto sm:mx-0">
                  {editionTabs.map((item, idx) => {
                    const isCurrent = product ? item.id === product.id : idx === 0;
                    const labelText =
                      item.seriesTitle || item.printTitle || `ARTICLE ${idx + 1}`;
                    return (
                      <span
                        key={item.id}
                        className={`font-mono text-[9px] uppercase tracking-[0.6px] pb-0.5 border-b ${
                          isCurrent
                            ? 'text-[#F5F5F5] border-[#F5F5F5]'
                            : 'text-[#B8B8B8] border-transparent'
                        }`}
                      >
                        {`${item.indexNumber || String(idx + 1).padStart(2, '0')} ${labelText}`}
                      </span>
                    );
                  })}
                </div>
                <span className="font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.4px] text-[#E5E5E5] hidden md:inline">
                  {product?.editionNumber || 'ARTICLE 01 / 04'}
                </span>
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-[12] px-4 sm:px-6 pb-4 pt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3"
              >
                <div className="min-w-0 sm:max-w-[46%]">
                  <p className="font-mono text-[9px] uppercase tracking-[0.6px] text-[#E5E5E5]">
                    {`${product?.seriesLabel || 'ARTICLE 01'} \u00B7 ${product?.year || '©2026'}`}
                  </p>
                  <p className="mt-1 text-[16px] sm:text-[20px] font-light leading-[1.05] tracking-[-0.02em] uppercase text-[#F5F5F5] truncate">
                    {product?.printTitle || fallbackTitle || 'ORTECA ARTICLE'}
                  </p>
                  <p className="mt-0.5 text-[10px] sm:text-[11px] text-[#C4C4C4] truncate">
                    {product?.paperStock ||
                      "Cotton combed 24's & Enzyme wash 24s."}
                  </p>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-end gap-1.5 shrink-0">
                  <div className="pr-1 shrink-0">
                    <p className="font-mono text-[8px] uppercase tracking-[0.5px] text-[#C4C4C4] whitespace-nowrap">
                      {getOptionPriceIdr(product?.sizes?.[0]) > 0
                        ? 'EDITION PRICE'
                        : product?.status === 'SOLD_OUT'
                          ? 'ARCHIVE'
                          : 'PRE-ORDER'}
                    </p>
                    <p className="font-mono text-[13px] sm:text-[15px] text-[#F5F5F5] whitespace-nowrap">
                      {formatPriceIdr(
                        getOptionPriceIdr(product?.sizes?.[0]),
                        product?.status === 'SOLD_OUT' ? 'ARCHIVE' : 'VIA WA'
                      )}
                    </p>
                  </div>
                  {(product?.sizes?.length
                    ? product.sizes.slice(0, 4)
                    : [{ label: 'S' }, { label: 'M' }, { label: 'L' }, { label: 'XL' }]
                  ).map((sz, i) => (
                    <span
                      key={sz.label}
                      className={`px-1.5 py-1 font-mono text-[8px] uppercase tracking-[0.4px] whitespace-nowrap ${
                        i === 0
                          ? 'bg-[#F5F5F5] text-[#090909]'
                          : 'border border-[#5A5A5A] bg-[#101010] text-[#E5E5E5]'
                      }`}
                    >
                      {sz.label}
                    </span>
                  ))}
                  {product?.status === 'SOLD_OUT' ? (
                    <span className="px-2 py-1 border border-[#5A5A5A] text-[#C4C4C4] font-mono text-[8px] sm:text-[9px] uppercase tracking-[0.5px] whitespace-nowrap">
                      SOLD OUT
                    </span>
                  ) : (
                    <span className="px-2 py-1 bg-[#F5F5F5] text-[#090909] font-mono text-[8px] sm:text-[9px] font-medium uppercase tracking-[0.5px] whitespace-nowrap">
                      {product?.status === 'PRE_ORDER' ? 'PRE-ORDER' : 'ORDER NOW'}
                    </span>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      );
    }

    if (mode === 'gallery') {
      return (
        <div
          style={fullscreenViewport ? undefined : { aspectRatio: String(previewAspect) }}
          className={`relative w-full ${
            fullscreenViewport ? 'h-full' : 'min-h-[220px]'
          } overflow-hidden bg-[#050505] border border-[#2C2C2C]`}
        >
          <div className={`absolute inset-0 grid ${galleryColsExact} gap-[2px]`}>
            {galleryItems.map((item, idx) => {
              const isCurrent = product ? item.id === product.id : idx === 0;
              if (isCurrent) {
                return (
                  <div
                    key={item.id}
                    ref={canvasRefToBind}
                    role="application"
                    tabIndex={0}
                    data-testid={canvasTestId}
                    aria-label="Kanvas geser crop kolom Gallery aktif. Klik dan geser atau gunakan tombol panah."
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={endDragSession}
                    onPointerCancel={endDragSession}
                    onKeyDown={handleCanvasKeyDown}
                    style={{ touchAction: 'none' }}
                    className={`relative h-full w-full min-h-0 overflow-hidden outline outline-2 outline-[#5C85C7] -outline-offset-2 select-none focus-visible:outline-[#F5F5F5] ${
                      isDragging ? 'cursor-grabbing' : 'cursor-grab'
                    }`}
                  >
                    <div
                      className="absolute inset-0"
                      style={getCropTransformStyle(resolvedCrop, defaultCrop)}
                    >
                      <EditorialImage
                        src={imageSrc || item.galleryImage || item.image}
                        alt={imageAlt || item.alt}
                        fallbackTitle={fallbackTitle || item.seriesTitle}
                        onImageLoad={handleActiveImageLoad}
                        style={getCropImageStyle(resolvedCrop, defaultCrop)}
                        className={`w-full h-full object-cover pointer-events-none select-none transition-[filter] duration-200 ${
                          previewGalleryColor
                            ? 'grayscale-0 contrast-100'
                            : 'grayscale contrast-[1.04]'
                        }`}
                      />
                    </div>

                    {ruleOfThirdsGuides}

                    {showOverlayText && <GalleryCardOverlay item={item} />}
                  </div>
                );
              }

              return (
                <div
                  key={item.id}
                  aria-hidden="true"
                  className="relative h-full w-full min-h-0 overflow-hidden opacity-75"
                >
                  <div
                    className="absolute inset-0"
                    style={getCropTransformStyle(item.galleryCrop, DEFAULT_GALLERY_CROP)}
                  >
                    <EditorialImage
                      src={item.galleryImage || item.image}
                      alt=""
                      fallbackTitle={item.seriesTitle}
                      style={getCropImageStyle(item.galleryCrop, DEFAULT_GALLERY_CROP)}
                      className={`w-full h-full object-cover transition-[filter] duration-200 ${
                        previewGalleryColor
                          ? 'grayscale-0 contrast-100'
                          : 'grayscale contrast-[1.04]'
                      }`}
                    />
                  </div>
                  {showOverlayText && <GalleryCardOverlay item={item} />}
                </div>
              );
            })}
          </div>
        </div>
      );
    }

    return (
      <div className="flex justify-center bg-[#060606] border border-[#1E1E1E] py-4 px-3">
        <div
          ref={canvasRefToBind}
          role="application"
          tabIndex={0}
          data-testid={canvasTestId}
          aria-label={`Kanvas geser crop foto hero ${heroTitle || ''}. Gunakan drag mouse atau tombol panah untuk menggeser.`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDragSession}
          onPointerCancel={endDragSession}
          onKeyDown={handleCanvasKeyDown}
          style={{ touchAction: 'none' }}
          className={`relative w-full max-w-[270px] aspect-[390/510] bg-[#090909] border border-[#2C2C2C] overflow-hidden select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5C85C7] ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div
            className="absolute inset-0"
            style={getCropTransformStyle(resolvedCrop, defaultCrop)}
          >
            <EditorialImage
              src={imageSrc}
              alt={imageAlt || heroTitle || 'Preview Foto Hero'}
              fallbackTitle={fallbackTitle || heroTitle}
              onImageLoad={handleActiveImageLoad}
              style={getCropImageStyle(resolvedCrop, defaultCrop)}
              className="w-full h-full object-cover pointer-events-none select-none"
            />
          </div>

          {ruleOfThirdsGuides}

          {showOverlayText && (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[10] bg-[linear-gradient(to_top,rgba(9,9,9,0.72)_0%,rgba(9,9,9,0.28)_48%,transparent_100%)]"
              />
              {isFrontHeroCard && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-3 z-[12] px-3 flex flex-col items-center uppercase font-light text-[20px] leading-[0.92] tracking-[-0.04em] text-[#F5F5F5]"
                >
                  <span className="self-start">CREATIVITY</span>
                  <span>HAS NO</span>
                  <span>LIMIT.</span>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      data-testid={`crop-editor-${mode}`}
      className="bg-[#0B0B0B] border border-[#242424] p-4 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E1E1E] pb-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.4px] text-[#5C85C7]">
            PREVIEW 1:1 WEBSITE ASLI
          </p>
          <p className="text-[12px] text-[#A3A3A3]">
            {mode === 'edition'
              ? 'Geser foto langsung atau pakai tombol di bawah hingga wajah dan judul pas.'
              : mode === 'gallery'
                ? 'Ukuran dan proporsi kolom sudah disamakan 1:1 dengan tampilan 4 kolom website.'
                : 'Klik dan geser langsung pada foto untuk memposisikan bingkai Hero.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowOverlayText((prev) => !prev)}
            aria-pressed={showOverlayText}
            className={`min-h-[44px] px-3 inline-flex items-center gap-2 border font-mono text-[10px] uppercase tracking-[0.4px] transition-colors ${
              showOverlayText
                ? 'border-[#5C85C7] bg-[#142238] text-[#F5F5F5]'
                : 'border-[#262626] bg-[#121212] text-[#A3A3A3] hover:text-[#F5F5F5]'
            }`}
          >
            {showOverlayText ? (
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>Teks Website</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGuides((prev) => !prev)}
            aria-pressed={showGuides}
            className={`min-h-[44px] px-3 inline-flex items-center gap-2 border font-mono text-[10px] uppercase tracking-[0.4px] transition-colors ${
              showGuides
                ? 'border-[#5C85C7] bg-[#142238] text-[#F5F5F5]'
                : 'border-[#262626] bg-[#121212] text-[#A3A3A3] hover:text-[#F5F5F5]'
            }`}
          >
            <Grid3x3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Garis Bantu</span>
          </button>

          {mode === 'gallery' && (
            <button
              type="button"
              onClick={() => setPreviewGalleryColor((prev) => !prev)}
              aria-pressed={previewGalleryColor}
              className={`min-h-[44px] px-3 inline-flex items-center border font-mono text-[10px] uppercase tracking-[0.4px] transition-colors ${
                previewGalleryColor
                  ? 'border-[#5C85C7] bg-[#142238] text-[#F5F5F5]'
                  : 'border-[#262626] bg-[#121212] text-[#A3A3A3] hover:text-[#F5F5F5]'
              }`}
            >
              {previewGalleryColor ? 'Mode Hover Warna' : 'Mode BNW'}
            </button>
          )}

          {mode !== 'hero' && (
            <button
              type="button"
              data-testid="crop-fullscreen-open"
              onClick={() => setIsFullscreen(true)}
              className="min-h-[44px] px-3 inline-flex items-center gap-1.5 border border-[#5C85C7] bg-[#142238] text-[#F5F5F5] hover:bg-[#1D3254] font-mono text-[10px] uppercase tracking-[0.4px] transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>LAYAR PENUH</span>
            </button>
          )}
        </div>
      </div>

      {mode !== 'hero' && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Pilih proporsi layar preview">
            <span className="font-mono text-[10px] uppercase tracking-[0.4px] text-[#A3A3A3] mr-1">
              PROPORSI LAYAR:
            </span>
            {(
              [
                {
                  id: 'auto',
                  label: `Layar Anda (${formatAspectRatioLabel(windowAspect)})`,
                },
                { id: '16:9', label: '16:9' },
                { id: '16:10', label: '16:10' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={screenPreset === opt.id}
                onClick={() => setScreenPreset(opt.id)}
                className={`min-h-[36px] px-2.5 border font-mono text-[10px] uppercase tracking-[0.4px] transition-colors ${
                  screenPreset === opt.id
                    ? 'border-[#5C85C7] bg-[#142238] text-[#F5F5F5]'
                    : 'border-[#262626] bg-[#121212] text-[#A3A3A3] hover:text-[#F5F5F5]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <span className="font-mono text-[10px] uppercase tracking-[0.4px] text-[#A3A3A3]">
            Klik &amp; geser langsung pada foto
          </span>
        </div>
      )}

      <div>
        {mode === 'gallery' && (
          <div className="bg-[#101010] border-x border-t border-[#2C2C2C] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-block w-2 h-2 bg-[#5C85C7]" aria-hidden="true" />
              <span className="font-mono text-[10px] uppercase tracking-[0.4px] text-[#F5F5F5]">
                {`Kolom Aktif: ${product?.indexNumber || '01'} ${product?.seriesTitle || fallbackTitle || ''}`}
              </span>
            </div>
            <span className="text-[11px] text-[#A3A3A3]">
              Geser di dalam kolom berbingkai biru
            </span>
          </div>
        )}

        {renderInteractiveViewport(false)}
      </div>

      {lockedHint && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 border border-[#5C85C7]/60 bg-[#142238]/70 px-3 py-2 text-[12px] text-[#F5F5F5]"
        >
          <span>{lockedHint}</span>
          <button
            type="button"
            onClick={() => updateCrop({ zoom: Math.max(resolvedCrop.zoom, 1.25) })}
            className="min-h-[36px] px-3 bg-[#F5F5F5] text-[#090909] font-mono text-[10px] uppercase tracking-[0.4px] hover:bg-[#D4D4D4]"
          >
            Zoom 125%
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              applyPreset({
                x: 50,
                y: 18,
                zoom: Math.max(resolvedCrop.zoom, 1.25),
              })
            }
            className="min-h-[44px] px-3 border border-[#262626] bg-[#121212] hover:border-[#5C85C7] font-mono text-[10px] uppercase tracking-[0.4px] text-[#F5F5F5] transition-colors"
          >
            FOKUS WAJAH
          </button>
          <button
            type="button"
            onClick={() => applyPreset({ x: 50, y: 50, zoom: 1 })}
            className="min-h-[44px] px-3 border border-[#262626] bg-[#121212] hover:border-[#5C85C7] font-mono text-[10px] uppercase tracking-[0.4px] text-[#F5F5F5] transition-colors"
          >
            TENGAH
          </button>
          <button
            type="button"
            onClick={() => applyPreset({ x: 50, y: 82, zoom: 1 })}
            className="min-h-[44px] px-3 border border-[#262626] bg-[#121212] hover:border-[#5C85C7] font-mono text-[10px] uppercase tracking-[0.4px] text-[#F5F5F5] transition-colors"
          >
            BAWAH
          </button>
        </div>

        <button
          type="button"
          onClick={() => applyPreset(defaultCrop)}
          className="min-h-[44px] px-3 inline-flex items-center gap-1.5 border border-[#2C2C2C] bg-[#0F0F0F] hover:border-[#5C85C7] font-mono text-[10px] uppercase tracking-[0.4px] text-[#B8B8B8] hover:text-[#F5F5F5] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>RESET</span>
        </button>
      </div>

      <div
        className={`grid gap-4 border-t border-[#1E1E1E] pt-4 ${
          mode === 'hero' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'
        }`}
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={zoomInputId}
              className="font-mono text-[11px] uppercase tracking-[0.4px] text-[#B8B8B8]"
            >
              Zoom
            </label>
            <span className="font-mono text-[11px] text-[#F5F5F5] tabular-nums">
              {`${resolvedCrop.zoom.toFixed(2)}x (${zoomPercent}%)`}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => updateCrop({ zoom: resolvedCrop.zoom - 0.1 })}
              disabled={resolvedCrop.zoom <= CROP_MIN_ZOOM}
              aria-label="Perkecil zoom"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-[#262626] bg-[#121212] text-[#F5F5F5] hover:border-[#5C85C7] disabled:opacity-40"
            >
              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <input
              id={zoomInputId}
              type="range"
              min={CROP_MIN_ZOOM}
              max={CROP_MAX_ZOOM}
              step={0.05}
              value={resolvedCrop.zoom}
              onChange={(event) => updateCrop({ zoom: Number(event.target.value) })}
              className="flex-1 min-h-[44px] accent-[#5C85C7] cursor-pointer"
            />
            <button
              type="button"
              onClick={() => updateCrop({ zoom: resolvedCrop.zoom + 0.1 })}
              disabled={resolvedCrop.zoom >= CROP_MAX_ZOOM}
              aria-label="Perbesar zoom"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-[#262626] bg-[#121212] text-[#F5F5F5] hover:border-[#5C85C7] disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {(
          [
            {
              key: 'x',
              inputId: xInputId,
              label: 'Posisi Kiri / Kanan',
              value: resolvedCrop.x,
              enabled: panMetrics.canPanX,
              minLabel: 'Kiri (0%)',
              maxLabel: 'Kanan (100%)',
              lockedMessage: 'Naikkan Zoom dulu agar bisa geser kiri-kanan.',
            },
            {
              key: 'y',
              inputId: yInputId,
              label: 'Posisi Atas / Bawah',
              value: resolvedCrop.y,
              enabled: panMetrics.canPanY,
              minLabel: 'Atas (0%)',
              maxLabel: 'Bawah (100%)',
              lockedMessage: 'Naikkan Zoom dulu agar bisa geser atas-bawah.',
            },
          ] as const
        ).map((axis) => (
          <div key={axis.key} className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={axis.inputId}
                className="font-mono text-[11px] uppercase tracking-[0.4px] text-[#B8B8B8]"
              >
                {axis.label}
              </label>
              <span className="font-mono text-[11px] text-[#F5F5F5] tabular-nums">
                {axis.enabled ? `${Math.round(axis.value)}%` : 'Terkunci'}
              </span>
            </div>
            <input
              id={axis.inputId}
              type="range"
              min={0}
              max={100}
              step={1}
              disabled={!axis.enabled}
              value={axis.value}
              onChange={(event) =>
                updateCrop(
                  axis.key === 'x'
                    ? { x: Number(event.target.value) }
                    : { y: Number(event.target.value) }
                )
              }
              className="w-full min-h-[44px] accent-[#5C85C7] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            />
            {axis.enabled ? (
              <div className="flex justify-between font-mono text-[9px] uppercase tracking-[0.3px] text-[#8E8E8E]">
                <span>{axis.minLabel}</span>
                <span>{axis.maxLabel}</span>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#A3A3A3]">
                <span>{axis.lockedMessage}</span>
                <button
                  type="button"
                  onClick={() => updateCrop({ zoom: 1.25 })}
                  className="min-h-[36px] px-2.5 shrink-0 border border-[#5C85C7] bg-[#142238] text-[#F5F5F5] font-mono text-[10px] uppercase hover:bg-[#1D3254]"
                >
                  Zoom 125%
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {isFullscreen && mode !== 'hero' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau crop layar penuh"
          className="fixed inset-0 z-[80] bg-[#050505] select-none"
        >
          <div className="w-full h-full">
            {renderInteractiveViewport(true)}
          </div>

          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[90] w-[94vw] max-w-3xl flex flex-col items-center gap-2 pointer-events-none">
            <div className="pointer-events-auto bg-[#090909]/92 border border-[#3A3A3A] px-3 py-2 flex flex-wrap items-center justify-center gap-2 shadow-[0_12px_40px_rgba(0,0,0,0.75)]">
              <button
                type="button"
                onClick={() => updateCrop({ zoom: resolvedCrop.zoom - 0.1 })}
                disabled={resolvedCrop.zoom <= CROP_MIN_ZOOM}
                aria-label="Perkecil zoom layar penuh"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-[#2C2C2C] bg-[#121212] text-[#F5F5F5] hover:border-[#5C85C7] disabled:opacity-40"
              >
                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              <span className="font-mono text-[11px] text-[#F5F5F5] tabular-nums px-1.5">
                {`${zoomPercent}%`}
              </span>

              <button
                type="button"
                onClick={() => updateCrop({ zoom: resolvedCrop.zoom + 0.1 })}
                disabled={resolvedCrop.zoom >= CROP_MAX_ZOOM}
                aria-label="Perbesar zoom layar penuh"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-[#2C2C2C] bg-[#121212] text-[#F5F5F5] hover:border-[#5C85C7] disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() =>
                  applyPreset({
                    x: 50,
                    y: 18,
                    zoom: Math.max(resolvedCrop.zoom, 1.25),
                  })
                }
                className="min-h-[44px] px-3 border border-[#2C2C2C] bg-[#121212] text-[#F5F5F5] hover:border-[#5C85C7] font-mono text-[10px] uppercase tracking-[0.4px]"
              >
                FOKUS WAJAH
              </button>

              <button
                type="button"
                onClick={() => applyPreset(defaultCrop)}
                className="min-h-[44px] px-3 inline-flex items-center gap-1.5 border border-[#2C2C2C] bg-[#121212] text-[#B8B8B8] hover:text-[#F5F5F5] hover:border-[#5C85C7] font-mono text-[10px] uppercase tracking-[0.4px]"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>RESET</span>
              </button>

              {mode === 'gallery' && (
                <button
                  type="button"
                  onClick={() => setPreviewGalleryColor((prev) => !prev)}
                  className={`min-h-[44px] px-3 border font-mono text-[10px] uppercase tracking-[0.4px] ${
                    previewGalleryColor
                      ? 'border-[#5C85C7] bg-[#142238] text-[#F5F5F5]'
                      : 'border-[#2C2C2C] bg-[#121212] text-[#B8B8B8] hover:text-[#F5F5F5]'
                  }`}
                >
                  {previewGalleryColor ? 'Mode Hover Warna' : 'Mode BNW'}
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="min-h-[44px] px-4 inline-flex items-center gap-1.5 bg-[#F5F5F5] text-[#090909] hover:bg-[#D4D4D4] font-mono text-[11px] font-medium uppercase tracking-[0.5px]"
              >
                <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>SELESAI</span>
              </button>
            </div>

            {lockedHint && (
              <div className="pointer-events-auto bg-[#090909]/92 border border-[#5C85C7]/60 px-3 py-1.5 flex items-center gap-2 text-[11px] text-[#F5F5F5]">
                <span>{lockedHint}</span>
                <button
                  type="button"
                  onClick={() => updateCrop({ zoom: Math.max(resolvedCrop.zoom, 1.25) })}
                  className="px-2 py-1 bg-[#F5F5F5] text-[#090909] font-mono text-[10px] uppercase"
                >
                  Zoom 125%
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
