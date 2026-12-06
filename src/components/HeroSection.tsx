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
  delayMs: string;
}[] = [
  { text: 'CREA', delayMs: '180ms' },
  { text: 'TIVITY', delayMs: '250ms' },
  { text: 'HAS NO', delayMs: '320ms' },
  { text: 'LIMIT.', delayMs: '390ms' },
];

export function HeroSection({
  heroMedia,
  products,
  onInspectWork,
  onOpenOrderLookup,
}: HeroSectionProps) {
  const baseProfileWork =
    products.find((p) => p.id === HERO_PROFILE_IMAGE.id) ??
    products[0] ??
    HERO_PROFILE_IMAGE;
  const profileWork: PhotoWork = {
    ...baseProfileWork,
    image: heroMedia.profileImage,
    printTitle: heroMedia.profileTitle || baseProfileWork.printTitle,
    alt: heroMedia.profileAlt || baseProfileWork.alt,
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

      <main className="relative flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-2.5 py-4 sm:py-6 items-stretch">
        <div className="lg:col-span-4 relative z-20 flex flex-col justify-between gap-6 lg:gap-8 lg:pr-2">
          <div className="relative grid grid-cols-12 gap-2.5 items-start">
            <div className="col-span-6">
              <h1
                aria-label="CREATIVITY HAS NO LIMIT."
                className="font-light uppercase text-[#F5F5F5] text-[clamp(2.1rem,9.2vw,2.9rem)] lg:text-[clamp(2.25rem,3.3vw,3.15rem)] leading-[0.94] tracking-[-0.03em] select-none"
              >
                <span className="sr-only">CREATIVITY HAS NO LIMIT.</span>
                {HERO_HEADLINE_LINES.map((line) => (
                  <span
                    key={line.text}
                    aria-hidden="true"
                    className="block overflow-hidden pb-[0.04em] -mb-[0.04em]"
                  >
                    <span
                      className="block hero-line-reveal whitespace-nowrap"
                      style={{ '--hero-line-delay': line.delayMs } as CSSProperties}
                    >
                      {line.text}
                    </span>
                  </span>
                ))}
              </h1>
            </div>

            <div className="col-span-6 relative">
              <button
                type="button"
                onClick={() => onInspectWork(profileWork)}
                aria-label={`Inspect ${profileWork.printTitle}`}
                className="hero-enter-back-left relative w-full aspect-[3/4] overflow-hidden border border-[#242424] group block focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#5C85C7]"
              >
                <div
                  className="w-full h-full"
                  style={getCropTransformStyle(
                    heroMedia.profileCrop,
                    DEFAULT_HERO_CROP
                  )}
                >
                  <EditorialImage
                    src={profileWork.image}
                    alt={profileWork.alt}
                    fallbackTitle={profileWork.printTitle}
                    style={getCropImageStyle(
                      heroMedia.profileCrop,
                      DEFAULT_HERO_CROP
                    )}
                    className="hero-card-img w-full h-full object-cover"
                  />
                </div>
              </button>

              <svg
                aria-hidden="true"
                viewBox="0 0 120 120"
                className="pointer-events-none absolute -bottom-8 -right-3 sm:-bottom-10 sm:-right-5 lg:-bottom-11 lg:-right-7 z-30 w-20 h-20 sm:w-24 sm:h-24 text-[#5C85C7] hero-chrome-top"
              >
                <path
                  d="M18 102 L102 18 M24 94 L94 24 M14 22 L104 98 M22 14 L98 104"
                  stroke="currentColor"
                  strokeWidth="11"
                  strokeLinecap="square"
                />
              </svg>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 pt-2 sm:pt-5 max-w-xs hero-chrome-bottom">
            <h2 className="text-[12px] sm:text-[13px] leading-[18px] tracking-[0.6px] uppercase text-[#F5F5F5]">
              &lsquo;STORIES BEHIND EVERY FABRIC&rsquo;
            </h2>
            <p className="text-[12px] sm:text-[13px] leading-[19px] text-[#A3A3A3] text-pretty">
              Orteca Company membawa ide, emosi, dan keresahan di balik kain serta pola, dibuat dengan intensi dan dipilih untuk kenyamanan.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onInspectWork(rightCardWork)}
          aria-label={`Inspect ${rightCardWork.printTitle}`}
          className="lg:col-span-4 relative min-h-[380px] sm:min-h-[480px] lg:min-h-[560px] xl:min-h-[620px] overflow-hidden border border-[#242424] group text-left hero-enter-back-right focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#5C85C7]"
        >
          <div
            className="w-full h-full"
            style={getCropTransformStyle(
              heroMedia.rightCardCrop,
              DEFAULT_HERO_CROP
            )}
          >
            <EditorialImage
              src={rightCardWork.image}
              alt={rightCardWork.alt}
              fallbackTitle={rightCardWork.printTitle}
              style={getCropImageStyle(
                heroMedia.rightCardCrop,
                DEFAULT_HERO_CROP
              )}
              className="hero-card-img absolute inset-0 w-full h-full object-cover"
            />
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(5,5,5,0.85)_0%,rgba(5,5,5,0.18)_32%,transparent_100%)]"
          />
        </button>

        <button
          type="button"
          onClick={() => onInspectWork(frontPortraitWork)}
          aria-label={`Inspect ${frontPortraitWork.printTitle}`}
          className="lg:col-span-4 relative min-h-[380px] sm:min-h-[480px] lg:min-h-[560px] xl:min-h-[620px] overflow-hidden border border-[#242424] group text-left hero-enter-front focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#5C85C7]"
        >
          <div
            className="w-full h-full"
            style={getCropTransformStyle(
              heroMedia.leftPortraitCrop,
              DEFAULT_HERO_CROP
            )}
          >
            <div className="w-full h-full hero-enter-photo-settle">
              <EditorialImage
                src={frontPortraitWork.image}
                alt={frontPortraitWork.alt}
                fallbackTitle={frontPortraitWork.printTitle}
                fetchPriority="high"
                style={getCropImageStyle(
                  heroMedia.leftPortraitCrop,
                  DEFAULT_HERO_CROP
                )}
                className="hero-card-img absolute inset-0 w-full h-full object-cover"
              />
            </div>
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(5,5,5,0.85)_0%,rgba(5,5,5,0.18)_32%,transparent_100%)]"
          />
        </button>
      </main>

      <footer className="hero-chrome-bottom flex flex-col sm:flex-row items-center justify-between gap-2 w-full pt-4 sm:pt-6">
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
