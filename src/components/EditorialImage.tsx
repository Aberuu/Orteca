import { CSSProperties, useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';

interface EditorialImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  fallbackTitle?: string;
  fetchPriority?: 'high' | 'low' | 'auto';
  onImageLoad?: (dimensions: { width: number; height: number }) => void;
}

export function EditorialImage({
  src,
  alt,
  className = '',
  style,
  fallbackTitle,
  fetchPriority,
  onImageLoad,
}: EditorialImageProps) {
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const onImageLoadRef = useRef(onImageLoad);
  onImageLoadRef.current = onImageLoad;

  // Clear previous image error state and notify cached dimensions when source updates.
  useEffect(() => {
    setHasError(false);
    const img = imgRef.current;
    if (
      onImageLoadRef.current &&
      img &&
      img.complete &&
      img.naturalWidth > 0 &&
      img.naturalHeight > 0
    ) {
      onImageLoadRef.current({
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
    }
  }, [src]);

  if (hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[#141414] border border-[#242424] text-[#A3A3A3] p-4 text-center ${className}`}
      >
        <Camera className="w-5 h-5 mb-2 text-[#5C85C7]" aria-hidden="true" />
        <span className="font-mono text-[11px] uppercase tracking-[0.4px] text-[#F5F5F5]">
          {fallbackTitle ?? 'Archival Frame'}
        </span>
      </div>
    );
  }

  return (
    <img
      ref={imgRef}
      src={src}
      alt={alt}
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onLoad={(e) => {
        if (
          onImageLoadRef.current &&
          e.currentTarget.naturalWidth > 0 &&
          e.currentTarget.naturalHeight > 0
        ) {
          onImageLoadRef.current({
            width: e.currentTarget.naturalWidth,
            height: e.currentTarget.naturalHeight,
          });
        }
      }}
      onError={() => setHasError(true)}
      style={style}
      className={className}
    />
  );
}
