import type { CSSProperties } from 'react';

export interface ImageCrop {
  x: number;
  y: number;
  zoom: number;
}

export const CROP_MIN_ZOOM = 1;
export const CROP_MAX_ZOOM = 2.5;

export const DEFAULT_EDITION_CROP: ImageCrop = {
  x: 50,
  y: 22,
  zoom: 1,
};

export const DEFAULT_GALLERY_CROP: ImageCrop = {
  x: 50,
  y: 20,
  zoom: 1,
};

export const DEFAULT_HERO_CROP: ImageCrop = {
  x: 50,
  y: 18,
  zoom: 1,
};

function clampNumber(value: unknown, min: number, max: number, fallback: number, decimals: number): number {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return fallback;
  }
  const bounded = Math.min(max, Math.max(min, numeric));
  const factor = 10 ** decimals;
  return Math.round(bounded * factor) / factor;
}

export function clampCrop(raw: unknown, fallback: ImageCrop = DEFAULT_EDITION_CROP): ImageCrop {
  if (!raw || typeof raw !== 'object') {
    return { ...fallback };
  }
  const candidate = raw as Record<string, unknown>;
  return {
    x: clampNumber(candidate.x, 0, 100, fallback.x, 1),
    y: clampNumber(candidate.y, 0, 100, fallback.y, 1),
    zoom: clampNumber(candidate.zoom, CROP_MIN_ZOOM, CROP_MAX_ZOOM, fallback.zoom, 2),
  };
}

export function getCropTransformStyle(
  crop: ImageCrop | undefined,
  fallback: ImageCrop = DEFAULT_EDITION_CROP
): CSSProperties {
  const resolved = clampCrop(crop, fallback);
  return {
    transform: `scale(${resolved.zoom})`,
    transformOrigin: `${resolved.x}% ${resolved.y}%`,
  };
}

export function getCropImageStyle(
  crop: ImageCrop | undefined,
  fallback: ImageCrop = DEFAULT_EDITION_CROP
): CSSProperties {
  const resolved = clampCrop(crop, fallback);
  return {
    objectPosition: `${resolved.x}% ${resolved.y}%`,
  };
}

export interface CropPanMetrics {
  canPanX: boolean;
  canPanY: boolean;
  maxPanX: number;
  maxPanY: number;
}

export function getCropPanMetrics(
  containerWidth: number,
  containerHeight: number,
  naturalWidth: number,
  naturalHeight: number,
  zoom: number
): CropPanMetrics {
  if (
    containerWidth <= 0 ||
    containerHeight <= 0 ||
    naturalWidth <= 0 ||
    naturalHeight <= 0
  ) {
    return {
      canPanX: true,
      canPanY: true,
      maxPanX: containerWidth > 0 ? containerWidth : 300,
      maxPanY: containerHeight > 0 ? containerHeight : 300,
    };
  }

  const safeZoom = clampNumber(zoom, CROP_MIN_ZOOM, CROP_MAX_ZOOM, 1, 2);
  const coverScale = Math.max(containerWidth / naturalWidth, containerHeight / naturalHeight);
  const renderedWidth = naturalWidth * coverScale * safeZoom;
  const renderedHeight = naturalHeight * coverScale * safeZoom;

  const maxPanX = Math.max(0, renderedWidth - containerWidth);
  const maxPanY = Math.max(0, renderedHeight - containerHeight);

  return {
    canPanX: maxPanX > 2,
    canPanY: maxPanY > 2,
    maxPanX,
    maxPanY,
  };
}

export function formatAspectRatioLabel(aspect: number): string {
  if (!Number.isFinite(aspect) || aspect <= 0) {
    return '16:10';
  }
  if (Math.abs(aspect - 16 / 9) < 0.05) {
    return '16:9';
  }
  if (Math.abs(aspect - 16 / 10) < 0.05) {
    return '16:10';
  }
  if (Math.abs(aspect - 4 / 3) < 0.05) {
    return '4:3';
  }
  return `${aspect.toFixed(2)}:1`;
}
