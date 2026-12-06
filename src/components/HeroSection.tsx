import { CSSProperties } from 'react';
import {
  DEFAULT_HERO_CROP,
  HERO_CROSSWALK_WORK,
  HERO_NIGHT_WORK,
  HERO_PROFILE_IMAGE,
  HeroMediaConfig,
  PhotoWork,
} from '../data/portfolio';
import { getCropImageStyle, getCropTransformStyle } from '../lib/imageCrop';
import { EditorialImage } from './EditorialImage';

interface HeroSectionProps {
  heroMedia: HeroMediaConfig;
  products: PhotoWork[];
  onInspectWork: (work: PhotoWork) => void;
  onOpenOrderLookup: () => void;
}

const HERO_HEADLINE_LINES: {
  text: string;
  indentClass: string;
  delayMs: string;
}[] = [
  { text: 'CREATIVITY', indentClass: 'text-left', delayMs: '300ms' },
  { text: 'HAS NO', indentClass: 'pl-[12%] sm:pl-[24%]', delayMs: '390ms' },
  { text: 'LIMIT.', indentClass: 'pl-[20%] sm:pl-[36%]', delayMs: '480ms' },
];

export function HeroSection({
  heroMedia,
  products,
  onInspectWork,
  onOpenOrderLookup,
}: HeroSectionProps) {
  const profileWork: PhotoWork = {
    ...HERO_PROFILE_IMAGE,
    image: heroMedia.profileImage,
    printTitle: heroMedia.profileTitle,
    alt: heroMedia.profileAlt,
  };

  const baseRightWork =
    products.find((p) => p.id === HERO_CROSSWALK_WORK.id) ??
    products[products.length - 1] ??
    HERO_CROSSWALK_WORK;
  const rightCardWork: PhotoWork = {
    ...baseRightWork,
    image: heroMedia.rightCardImage,
    printTitle: heroMedia.rightCardTitle || baseRightWork.printTitle,
    alt: heroMedia.rightCardAlt || baseRightWork.alt,
  };

  const baseFrontWork =
    products.find((p) => p.id === HERO_NIGHT_WORK.id) ??
    products[0] ??
    HERO_NIGHT_WORK;
  const frontPortraitWork: PhotoWork = {
    ...baseFrontWork,
    image: heroMedia.leftPortraitImage,
    printTitle: heroMedia.leftPortraitTitle || baseFrontWork.printTitle,
    alt: heroMedia.leftPortraitAlt || baseFrontWork.alt,
  };

  return (
    <section
      id="top"
      className="min-h-[100svh] lg:min-h-screen overflow-x-clip bg-[#090909] text-[#F5F5F5] flex flex-col justify-between px-4 sm:px-8 py-5 sm:py-6 max-w-screen-xl mx-auto"
    >
      <header className="hero-chrome-top flex items-center justify-between gap-2 sm:gap-4 w-full">
        <a
          href="#top"
          className="min-h-[44px] inline-flex items-center text-[11px] sm:text-[12px] leading-[16px] tracking-[0.8px] uppercase text-[#F5F5F5] hover:text-[#5C85C7] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#5C85C7]"
        >
          ORTECA COMPANY
        </a>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-3 sm:gap-7 text-[11px] sm:text-[12px] leading-[16px] tracking-[0.6px] sm:tracking-[0.8px] uppercase text-[#F5F5F5]"
        >
          <a
            href="#gallery"
            className="min-h-[44px] inline-flex items-center hover:text-[#5C85C7] hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#5C85C7]"
          >
            GALLERY
          </a>
          <button
            type="button"
            onClick={onOpenOrderLookup}
            className="min-h-[44px] inline-flex items-center hover:text-[#5C85C7] hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0 uppercase tracking-[0.6px] sm:tracking-[0.8px] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#5C85C7]"
          >
            CEK ORDER
          </button>
          <a
            href="#about"
            className="min-h-[44px] inline-flex items-center hover:text-[#5C85C7] hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#5C85C7]"
          >
            CONTACT
          </a>
        </nav>
      </header>

      <main className="relative flex-1 flex flex-col items-center justify-center py-6 sm:py-8">
        <div className="relative w-full max-w-[960px] mx-auto flex flex-col items-center">
          <div className="relative w-[228px] min-[400px]:w-[250px] sm:w-[320px] md:w-[360px] lg:w-[390px] h-[300px] min-[400px]:h-[330px] sm:h-[420px] md:h-[470px] lg:h-[510px] mx-auto hero-deck">
            <div className="absolute inset-0 z-[1] hero-enter-back-left">
              <button
                type="button"
                onClick={() => onInspectWork(profileWork)}
                aria-label={`Inspect ${profileWork.printTitle}`}
                className="hero-card-back-left absolute inset-0 w-full h-full overflow-hidden group focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#5C85C7]"
              >
                <div
                  className="w-full h-full"
                  style={getCropTransformStyle(heroMedia.profileCrop, DEFAULT_HERO_CROP)}
                >
                  <EditorialImage
                    src={profileWork.image}
                    alt={profileWork.alt}
                    fallbackTitle={profileWork.printTitle}
                    style={getCropImageStyle(heroMedia.profileCrop, DEFAULT_HERO_CROP)}
                    className="hero-card-img w-full h-full object-cover"
                  />
                </div>
              </button>
            </div>

            <div className="absolute inset-0 z-[2] hero-enter-back-right">
              <button
                type="button"
                onClick={() => onInspectWork(rightCardWork)}
                aria-label={`Inspect ${rightCardWork.printTitle}`}
                className="hero-card-back-right absolute inset-0 w-full h-full overflow-hidden shadow-[0_12px_32px_rgba(0,0,0,0.55)] group focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#5C85C7]"
              >
                <div
                  className="w-full h-full"
                  style={getCropTransformStyle(heroMedia.rightCardCrop, DEFAULT_HERO_CROP)}
                >
                  <EditorialImage
                    src={rightCardWork.image}
                    alt={rightCardWork.alt}
                    fallbackTitle={rightCardWork.printTitle}
                    style={getCropImageStyle(heroMedia.rightCardCrop, DEFAULT_HERO_CROP)}
                    className="hero-card-img w-full h-full object-cover"
                  />
                </div>
              </button>
            </div>

            <div className="absolute inset-0 z-[5] hero-enter-front">
              <button
                type="button"
                onClick={() => onInspectWork(frontPortraitWork)}
                aria-label={`Inspect ${frontPortraitWork.printTitle}`}
                className="hero-card-front absolute inset-0 w-full h-full overflow-hidden shadow-[0_18px_45px_rgba(0,0,0,0.7)] group focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#5C85C7]"
              >
                <div
                  className="w-full h-full"
                  style={getCropTransformStyle(heroMedia.leftPortraitCrop, DEFAULT_HERO_CROP)}
                >
                  <div className="w-full h-full hero-enter-photo-settle">
                    <EditorialImage
                      src={frontPortraitWork.image}
                      alt={frontPortraitWork.alt}
                      fallbackTitle={frontPortraitWork.printTitle}
                      fetchPriority="high"
                      style={getCropImageStyle(heroMedia.leftPortraitCrop, DEFAULT_HERO_CROP)}
                      className="hero-card-img w-full h-full object-cover"
                    />
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(9,9,9,0.72)_0%,rgba(9,9,9,0.28)_48%,transparent_100%)]"
                />
              </button>
            </div>
          </div>

          <div className="-mt-16 min-[400px]:-mt-20 sm:-mt-32 md:-mt-40 lg:-mt-44 relative z-10 w-full pointer-events-none select-none">
            <h1 className="hero-ref-type text-[#F5F5F5]">
              {HERO_HEADLINE_LINES.map((line) => (
                <span
                  key={line.text}
                  className="block overflow-hidden pb-[0.06em] -mb-[0.06em]"
                >
                  <span
                    className={`block hero-line-reveal whitespace-nowrap ${line.indentClass}`}
                    style={{ '--hero-line-delay': line.delayMs } as CSSProperties}
                  >
                    {line.text}
                  </span>
                </span>
              ))}
            </h1>
          </div>
        </div>
      </main>

      <footer className="hero-chrome-bottom flex flex-col sm:flex-row items-center justify-between gap-3 w-full pt-6">
        <span className="text-[10px] leading-[14px] tracking-[0.6px] uppercase text-[#F5F5F5] whitespace-nowrap">
          ORTECA COMPANY
        </span>
        <p className="text-[10px] leading-[14px] tracking-[0.6px] uppercase text-[#F5F5F5] text-center">
          <span className="block">PRE-ORDER BASED</span>
          <span className="block">INDONESIA · EST. 2024</span>
        </p>
        <span className="font-mono text-[10px] leading-[14px] tracking-[0.6px] uppercase text-[#F5F5F5] tabular-nums whitespace-nowrap">
          ©2026
        </span>
      </footer>
    </section>
  );
}
