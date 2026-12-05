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
