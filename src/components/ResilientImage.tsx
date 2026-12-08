import { useEffect, useState } from 'react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackCode?: string;
  fallbackTitle?: string;
  fetchPriority?: 'high' | 'low' | 'auto';
}

export function ResilientImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackCode = 'ORTECA',
  fallbackTitle = 'ARCHIVAL FRAME',
  fetchPriority,
}: ResilientImageProps) {
  const [hasError, setHasError] = useState(false);

  // Reset error fallback whenever the target image source changes.
  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (hasError) {
    return (
      <div
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        className="w-full h-full bg-surface-container-low border border-outline-variant flex flex-col items-center justify-center p-6 text-center select-none"
      >
        <div className="w-12 h-12 border border-outline flex items-center justify-center mb-3">
          <span className="font-mono text-mono-sm text-accent-bright">OC</span>
        </div>
        <span className="font-mono text-mono-sm uppercase text-accent-bright tracking-wider">
          {fallbackCode}
        </span>
        <span className="font-headline text-title-md uppercase text-on-surface mt-1">
          {fallbackTitle}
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
      className={className}
    />
  );
}
