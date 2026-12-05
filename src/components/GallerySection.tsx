import {
  DEFAULT_GALLERY_CROP,
  PhotoWork,
} from '../data/portfolio';
import { getCropImageStyle, getCropTransformStyle } from '../lib/imageCrop';
import { EditorialImage } from './EditorialImage';

interface GallerySectionProps {
  works: PhotoWork[];
  onInspectWork: (work: PhotoWork) => void;
}

const DESKTOP_COLUMN_CLASS: Record<number, string> = {
  1: 'lg:grid-cols-1',
  2: 'lg:grid-cols-2',
  3: 'lg:grid-cols-3',
};

export function GallerySection({ works, onInspectWork }: GallerySectionProps) {
  const desktopCols = DESKTOP_COLUMN_CLASS[works.length] ?? 'lg:grid-cols-4';

  return (
    <section
      id="gallery"
      aria-label="Orteca lookbook archive gallery"
      className="relative lg:min-h-screen bg-[#090909] text-[#F5F5F5] overflow-hidden border-t border-[#242424]"
    >
      {works.length === 0 ? (
        <div className="min-h-[60vh] flex items-center justify-center px-6 py-16 text-center">
          <p className="font-mono text-[12px] uppercase tracking-[0.4px] text-[#A3A3A3]">
            Belum ada artikel di galeri.
          </p>
        </div>
      ) : (
        <div
          className={`relative lg:min-h-screen grid grid-cols-1 sm:grid-cols-2 ${desktopCols} gap-1 bg-[#050505]`}
        >
          {works.map((work) => (
            <button
              key={work.id}
              type="button"
              onClick={() => onInspectWork(work)}
              aria-label={`Open ${work.seriesLabel}: ${work.seriesTitle}`}
              className="relative aspect-[3/4] w-full lg:aspect-auto lg:min-h-screen overflow-hidden group text-left cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5C85C7] focus-visible:-outline-offset-2"
            >
              <div
                className="absolute inset-0 w-full h-full"
                style={getCropTransformStyle(work.galleryCrop, DEFAULT_GALLERY_CROP)}
              >
                <EditorialImage
                  src={work.galleryImage || work.image}
                  alt={work.alt}
                  fallbackTitle={work.seriesTitle}
                  style={getCropImageStyle(work.galleryCrop, DEFAULT_GALLERY_CROP)}
                  className="gallery-card-img w-full h-full object-cover"
                />
              </div>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-[linear-gradient(to_top,rgba(5,5,5,0.95)_0%,rgba(5,5,5,0.68)_22%,rgba(5,5,5,0.12)_50%,transparent_100%)] transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-80 group-focus-visible:opacity-80"
            />
            <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 flex items-end justify-between gap-2 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 group-focus-visible:-translate-y-0.5">
              <div className="flex flex-col gap-1">
                <span
                  aria-hidden="true"
                  className="gallery-accent-bar block h-px w-6 bg-[#234B8A] mb-1"
                />
                <span className="font-mono text-[11px] leading-[14px] tracking-[0.4px] uppercase tabular-nums text-[#C4C4C4] group-hover:text-[#5C85C7] group-focus-visible:text-[#5C85C7] transition-colors duration-300">
                  {work.seriesLabel}
                </span>
                <span className="text-[12px] leading-[16px] tracking-[0.8px] uppercase text-[#F5F5F5]">
                  {work.seriesTitle}
                </span>
              </div>
              <span className="font-mono text-[11px] leading-[14px] tracking-[0.4px] tabular-nums text-[#F5F5F5] group-hover:text-[#5C85C7] transition-colors duration-300">
                {work.indexNumber}
              </span>
            </div>
          </button>
          ))}
        </div>
      )}
    </section>
  );
}
