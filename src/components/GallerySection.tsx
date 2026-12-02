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
              className="gallery-card-img absolute inset-0 w-full h-full object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(to_top,rgba(5,5,5,0.95)_0%,rgba(5,5,5,0.68)_22%,rgba(5,5,5,0.12)_50%,transparent_100%)] transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-80 group-focus-visible:opacity-80"
            />
            <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-2 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 group-focus-visible:-translate-y-0.5">
              <div className="flex flex-col gap-1">
                <span
                  aria-hidden="true"
                  className="gallery-accent-bar block h-px w-6 bg-[#C35624] mb-1"
                />
                <span className="font-mono text-[11px] leading-[14px] tracking-[0.4px] uppercase tabular-nums text-[#C4C4C4] group-hover:text-[#E27948] group-focus-visible:text-[#E27948] transition-colors duration-300">
                  {work.seriesLabel}
                </span>
                <span className="text-[12px] leading-[16px] tracking-[0.8px] uppercase text-[#F5F5F5]">
                  {work.seriesTitle}
                </span>
              </div>
              <span className="font-mono text-[11px] leading-[14px] tracking-[0.4px] tabular-nums text-[#F5F5F5] group-hover:text-[#E27948] transition-colors duration-300">
                {work.indexNumber}
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
