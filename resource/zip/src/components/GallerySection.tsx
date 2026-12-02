import { PhotoWork, SERIES_WORKS } from '../data/portfolio';
import { EditorialImage } from './EditorialImage';

interface GallerySectionProps {
  onInspectWork: (work: PhotoWork) => void;
}

export function GallerySection({ onInspectWork }: GallerySectionProps) {
  return (
    <section
      id="gallery"
      aria-label="Photography series gallery"
      className="relative min-h-screen bg-[#090909] text-[#F5F5F5] overflow-hidden border-t border-[#242424]"
    >
      {/* 4 Full-Height Vertical Photo Rectangles Filling the Web Viewport */}
      <div className="relative min-h-screen grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1 bg-[#050505]">
        {SERIES_WORKS.map((work) => (
          <button
            key={work.id}
            type="button"
            onClick={() => onInspectWork(work)}
            aria-label={`Open ${work.seriesLabel}: ${work.seriesTitle}`}
            className="relative min-h-[50vh] lg:min-h-screen overflow-hidden group text-left cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C35624] focus-visible:-outline-offset-2"
          >
            <EditorialImage
              src={work.image}
              alt={work.alt}
              fallbackTitle={work.seriesTitle}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent transition-opacity duration-200 group-hover:opacity-90"
            />
            <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-2">
              <div className="flex flex-col gap-1 bg-black/80 px-2 py-1 border border-transparent group-hover:border-[#C35624] transition-colors duration-150">
                <span className="font-mono text-[11px] leading-[14px] tracking-[0.4px] uppercase tabular-nums text-[#F5F5F5]">
                  {work.seriesLabel}
                </span>
                <span className="text-[12px] leading-[16px] tracking-[0.8px] uppercase text-[#F5F5F5]">
                  {work.seriesTitle}
                </span>
              </div>
              <span className="font-mono text-[11px] leading-[14px] tracking-[0.4px] tabular-nums text-[#F5F5F5] bg-black/80 px-2 py-1">
                {work.indexNumber}
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
