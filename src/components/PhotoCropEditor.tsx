import {
  KeyboardEvent,
  PointerEvent as ReactPointerEvent,
  useId,
  useRef,
  useState,
} from 'react';
import { Eye, EyeOff, Grid3x3, Minus, Move, Plus, RotateCcw } from 'lucide-react';
import { PhotoWork } from '../data/portfolio';
import {
  CROP_MAX_ZOOM,
  CROP_MIN_ZOOM,
  DEFAULT_EDITION_CROP,
  DEFAULT_GALLERY_CROP,
  DEFAULT_HERO_CROP,
  ImageCrop,
  clampCrop,
  getCropImageStyle,
  getCropTransformStyle,
} from '../lib/imageCrop';
import { EditorialImage } from './EditorialImage';

export type CropEditorMode = 'edition' | 'gallery' | 'hero';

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

const GALLERY_COLS_BY_COUNT: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-2 sm:grid-cols-3',
  4: 'grid-cols-2 lg:grid-cols-4',
};

function GalleryCardOverlay({ item }: { item: PhotoWork }) {
  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[10] bg-[linear-gradient(to_top,rgba(5,5,5,0.95)_0%,rgba(5,5,5,0.68)_22%,rgba(5,5,5,0.12)_50%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[12] p-3 flex items-end justify-between gap-2"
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

  const [showOverlayText, setShowOverlayText] = useState(true);
  const [showGuides, setShowGuides] = useState(true);
  const [previewGalleryColor, setPreviewGalleryColor] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const dragSessionRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    initialCrop: ImageCrop;
    width: number;
    height: number;
  } | null>(null);

  const zoomInputId = useId();
  const xInputId = useId();
  const yInputId = useId();

  const updateCrop = (partial: Partial<ImageCrop>) => {
    onChange(clampCrop({ ...resolvedCrop, ...partial }, defaultCrop));
  };

  const applyPreset = (preset: ImageCrop) => {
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

    target.setPointerCapture(event.pointerId);
    dragSessionRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      initialCrop: resolvedCrop,
      width: Math.max(rect.width, 120),
      height: Math.max(rect.height, 120),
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
    // Scale drag sensitivity inversely with zoom so visual pan tracks pointer naturally.
    const panScale = 100 / Math.max(session.initialCrop.zoom, 1);

    updateCrop({
      x: session.initialCrop.x - (deltaX / session.width) * panScale,
      y: session.initialCrop.y - (deltaY / session.height) * panScale,
    });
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
        updateCrop({ x: resolvedCrop.x - step });
        break;
      case 'ArrowRight':
        event.preventDefault();
        updateCrop({ x: resolvedCrop.x + step });
        break;
      case 'ArrowUp':
        event.preventDefault();
        updateCrop({ y: resolvedCrop.y - step });
        break;
      case 'ArrowDown':
        event.preventDefault();
        updateCrop({ y: resolvedCrop.y + step });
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

  const ruleOfThirdsGuides = showGuides ? (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[15]"
    >
      <div className="absolute inset-y-0 left-1/3 w-px border-l border-dashed border-[#F5F5F5]/30" />
      <div className="absolute inset-y-0 left-2/3 w-px border-l border-dashed border-[#F5F5F5]/30" />
      <div className="absolute inset-x-0 top-1/3 h-px border-t border-dashed border-[#F5F5F5]/30" />
      <div className="absolute inset-x-0 top-2/3 h-px border-t border-dashed border-[#F5F5F5]/30" />
      <div
        className="absolute w-3 h-3 -translate-x-1/2 -translate-y-1/2 border border-[#5C85C7] bg-[#090909]/70"
        style={{ left: `${resolvedCrop.x}%`, top: `${resolvedCrop.y}%` }}
      />
    </div>
  ) : null;

  const editionTabs = (siblingProducts.length > 0 ? siblingProducts : product ? [product] : []).slice(0, 4);
  const galleryItems = (siblingProducts.length > 0 ? siblingProducts : product ? [product] : []).slice(0, 4);
  const galleryColsClass = GALLERY_COLS_BY_COUNT[Math.max(1, galleryItems.length)] ?? 'grid-cols-2 lg:grid-cols-4';
  const zoomPercent = Math.round(resolvedCrop.zoom * 100);

  return (
    <div
      data-testid={`crop-editor-${mode}`}
      className="bg-[#0B0B0B] border border-[#242424] p-4 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E1E1E] pb-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.4px] text-[#5C85C7]">
            PREVIEW REAL WEBSITE
          </p>
          <p className="text-[12px] text-[#A3A3A3]">
            {mode === 'edition'
              ? 'Gambar 1: Section Edition (layar penuh atas-bawah). Geser foto atau atur slider di bawah.'
              : mode === 'gallery'
                ? 'Gambar 2: Section Gallery 4 Kolom. Klik dan geser kolom bertanda biru.'
                : 'Section Hero: Kartu potret halaman depan. Geser foto hingga subjek pas.'}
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
        </div>
      </div>

      {mode === 'edition' && (
        <div
          role="application"
          tabIndex={0}
          data-testid="crop-drag-canvas"
          aria-label="Kanvas geser crop foto section Edition. Gunakan drag mouse atau tombol panah untuk menggeser."
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDragSession}
          onPointerCancel={endDragSession}
          onKeyDown={handleCanvasKeyDown}
          style={{ touchAction: 'none' }}
          className={`relative w-full aspect-[16/10] bg-[#090909] border border-[#2C2C2C] overflow-hidden select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5C85C7] ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div
            className="w-full h-full"
            style={getCropTransformStyle(resolvedCrop, defaultCrop)}
          >
            <EditorialImage
              src={imageSrc}
              alt={imageAlt || product?.alt || 'Preview Section Edition'}
              fallbackTitle={fallbackTitle || product?.printTitle}
              style={getCropImageStyle(resolvedCrop, defaultCrop)}
              className="w-full h-full object-cover pointer-events-none select-none"
            />
          </div>

          {ruleOfThirdsGuides}

          <div
            className={`pointer-events-none absolute left-3 z-[16] inline-flex items-center gap-1.5 bg-[#090909]/90 border border-[#2C2C2C] px-2.5 py-1 transition-[top] duration-150 ${
              showOverlayText ? 'top-10' : 'top-3'
            }`}
          >
            <Move className="w-3 h-3 text-[#5C85C7]" aria-hidden="true" />
            <span className="font-mono text-[10px] uppercase tracking-[0.4px] text-[#F5F5F5]">
              Geser Foto Langsung
            </span>
          </div>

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
                  FRANCESCO GIOIA
                </span>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 mx-auto sm:mx-0">
                  {editionTabs.map((item, idx) => {
                    const isCurrent = product ? item.id === product.id : idx === 0;
                    const labelText =
                      item.seriesTitle || item.printTitle || `SERIES ${idx + 1}`;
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
                  {product?.editionNumber || 'EDITION 01 / 25'}
                </span>
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-[12] px-4 sm:px-6 pb-4 pt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3"
              >
                <div className="min-w-0 sm:max-w-[46%]">
                  <p className="font-mono text-[9px] uppercase tracking-[0.6px] text-[#E5E5E5]">
                    {`LIMITED ARCHIVAL PRINT \u00B7 ${product?.year || '2021'}`}
                  </p>
                  <p className="mt-1 text-[16px] sm:text-[20px] font-light leading-[1.05] tracking-[-0.02em] uppercase text-[#F5F5F5] truncate">
                    {product?.printTitle || fallbackTitle || 'ARCHIVAL EDITION'}
                  </p>
                  <p className="mt-0.5 text-[10px] sm:text-[11px] text-[#C4C4C4] truncate">
                    {product?.paperStock ||
                      'Signed archival Hahnemuhle Photo Rag 308gsm print.'}
                  </p>
                </div>

                <div className="flex flex-wrap sm:flex-nowrap items-end gap-1.5 shrink-0">
                  <div className="pr-1 shrink-0">
                    <p className="font-mono text-[8px] uppercase tracking-[0.5px] text-[#C4C4C4] whitespace-nowrap">
                      EDITION PRICE
                    </p>
                    <p className="font-mono text-[14px] sm:text-[16px] text-[#F5F5F5] whitespace-nowrap">
                      {`£${product?.sizes?.[0]?.priceGbp ?? 240}`}
                    </p>
                  </div>
                  {(product?.sizes?.length
                    ? product.sizes.slice(0, 2)
                    : [{ label: '50x70' }, { label: '70x100' }]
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
                  <span className="px-2 py-1 bg-[#F5F5F5] text-[#090909] font-mono text-[8px] sm:text-[9px] font-medium uppercase tracking-[0.5px] whitespace-nowrap">
                    BUY PRINT
                  </span>
                  <span className="px-2 py-1 border border-[#F5F5F5]/60 text-[#F5F5F5] font-mono text-[8px] sm:text-[9px] uppercase tracking-[0.5px] whitespace-nowrap">
                    PRE-ORDER
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {mode === 'gallery' && (
        <div className={`grid ${galleryColsClass} gap-1 bg-[#050505] border border-[#2C2C2C]`}>
          {galleryItems.map((item, idx) => {
            const isCurrent = product ? item.id === product.id : idx === 0;
            if (isCurrent) {
              return (
                <div
                  key={item.id}
                  role="application"
                  tabIndex={0}
                  data-testid="crop-drag-canvas"
                  aria-label="Kanvas geser crop kolom Gallery aktif. Gunakan drag mouse atau tombol panah untuk menggeser."
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endDragSession}
                  onPointerCancel={endDragSession}
                  onKeyDown={handleCanvasKeyDown}
                  style={{ touchAction: 'none' }}
                  className={`relative aspect-[9/14] min-h-[240px] overflow-hidden outline outline-2 outline-[#5C85C7] -outline-offset-2 select-none focus-visible:outline-[#F5F5F5] ${
                    isDragging ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                >
                  <div
                    className="w-full h-full"
                    style={getCropTransformStyle(resolvedCrop, defaultCrop)}
                  >
                    <EditorialImage
                      src={imageSrc || item.galleryImage || item.image}
                      alt={imageAlt || item.alt}
                      fallbackTitle={fallbackTitle || item.seriesTitle}
                      style={getCropImageStyle(resolvedCrop, defaultCrop)}
                      className={`w-full h-full object-cover pointer-events-none select-none transition-[filter] duration-200 ${
                        previewGalleryColor
                          ? 'grayscale-0 contrast-100'
                          : 'grayscale contrast-[1.05]'
                      }`}
                    />
                  </div>

                  {ruleOfThirdsGuides}

                  <div className="pointer-events-none absolute top-2 left-2 z-[16] bg-[#234B8A] px-2 py-0.5">
                    <span className="font-mono text-[9px] uppercase tracking-[0.4px] text-[#F5F5F5]">
                      SEDANG DIATUR
                    </span>
                  </div>

                  {showOverlayText && <GalleryCardOverlay item={item} />}
                </div>
              );
            }

            return (
              <div
                key={item.id}
                aria-hidden="true"
                className="relative aspect-[9/14] min-h-[240px] overflow-hidden opacity-65"
              >
                <div
                  className="w-full h-full"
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
                        : 'grayscale contrast-[1.05]'
                    }`}
                  />
                </div>
                {showOverlayText && <GalleryCardOverlay item={item} />}
              </div>
            );
          })}
        </div>
      )}

      {mode === 'hero' && (
        <div className="flex justify-center bg-[#060606] border border-[#1E1E1E] py-4 px-3">
          <div
            role="application"
            tabIndex={0}
            data-testid="crop-drag-canvas"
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
              className="w-full h-full"
              style={getCropTransformStyle(resolvedCrop, defaultCrop)}
            >
              <EditorialImage
                src={imageSrc}
                alt={imageAlt || heroTitle || 'Preview Foto Hero'}
                fallbackTitle={fallbackTitle || heroTitle}
                style={getCropImageStyle(resolvedCrop, defaultCrop)}
                className="w-full h-full object-cover pointer-events-none select-none"
              />
            </div>

            {ruleOfThirdsGuides}

            <div className="pointer-events-none absolute top-2.5 left-2.5 z-[16] inline-flex items-center gap-1.5 bg-[#090909]/85 border border-[#2C2C2C] px-2 py-1">
              <Move className="w-3 h-3 text-[#5C85C7]" aria-hidden="true" />
              <span className="font-mono text-[9px] uppercase tracking-[0.4px] text-[#F5F5F5]">
                Geser Foto
              </span>
            </div>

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
                    <span className="self-start">HELLO, I&apos;M</span>
                    <span>FRANCESCO</span>
                    <span>GIOIA</span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => applyPreset({ x: 50, y: 18, zoom: Math.max(resolvedCrop.zoom, 1.15) })}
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

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={xInputId}
              className="font-mono text-[11px] uppercase tracking-[0.4px] text-[#B8B8B8]"
            >
              Posisi Kiri / Kanan
            </label>
            <span className="font-mono text-[11px] text-[#F5F5F5] tabular-nums">
              {`${Math.round(resolvedCrop.x)}%`}
            </span>
          </div>
          <input
            id={xInputId}
            type="range"
            min={0}
            max={100}
            step={1}
            value={resolvedCrop.x}
            onChange={(event) => updateCrop({ x: Number(event.target.value) })}
            className="w-full min-h-[44px] accent-[#5C85C7] cursor-pointer"
          />
          <div className="flex justify-between font-mono text-[9px] uppercase tracking-[0.3px] text-[#8E8E8E]">
            <span>Kiri (0%)</span>
            <span>Kanan (100%)</span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor={yInputId}
              className="font-mono text-[11px] uppercase tracking-[0.4px] text-[#B8B8B8]"
            >
              Posisi Atas / Bawah
            </label>
            <span className="font-mono text-[11px] text-[#F5F5F5] tabular-nums">
              {`${Math.round(resolvedCrop.y)}%`}
            </span>
          </div>
          <input
            id={yInputId}
            type="range"
            min={0}
            max={100}
            step={1}
            value={resolvedCrop.y}
            onChange={(event) => updateCrop({ y: Number(event.target.value) })}
            className="w-full min-h-[44px] accent-[#5C85C7] cursor-pointer"
          />
          <div className="flex justify-between font-mono text-[9px] uppercase tracking-[0.3px] text-[#8E8E8E]">
            <span>Atas (0%)</span>
            <span>Bawah (100%)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
