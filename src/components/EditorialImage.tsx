import { CSSProperties, useEffect, useState } from 'react';
import { Camera } from 'lucide-react';

interface EditorialImageProps {
  src: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
  fallbackTitle?: string;
  fetchPriority?: 'high' | 'low' | 'auto';
}

export function EditorialImage({
  src,
  alt,
  className = '',
  style,
  fallbackTitle,
  fetchPriority,
}: EditorialImageProps) {
  const [hasError, setHasError] = useState(false);

  // Clear previous image error state when admin swaps the photo source.
  useEffect(() => {
    setHasError(false);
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
      src={src}
      alt={alt}
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      style={style}
      className={className}
    />
  );
}
