import { CSSProperties } from 'react';
import {
  DEFAULT_HERO_CROP,
  HERO_CROSSWALK_WORK,
  HERO_NIGHT_WORK,
  HERO_PROFILE_IMAGE,
  HeroMediaConfig,
} from '../data/portfolio';
import { getCropImageStyle, getCropTransformStyle } from '../lib/imageCrop';
import { EditorialImage } from './EditorialImage';
import wordmarkUrl from '../../assets/Logo/WORDMARK.svg';

interface HeroSectionProps {
  heroMedia: HeroMediaConfig;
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
  onOpenOrderLookup,
}: HeroSectionProps) {
  const profilePhoto = {
    image: heroMedia.profileImage,
    alt: heroMedia.profileAlt || HERO_PROFILE_IMAGE.alt,
    fallbackTitle: heroMedia.profileTitle || HERO_PROFILE_IMAGE.printTitle,
  };

  const rightCardPhoto = {
    image: heroMedia.rightCardImage,
    alt: heroMedia.rightCardAlt || HERO_CROSSWALK_WORK.alt,
    fallbackTitle: heroMedia.rightCardTitle || HERO_CROSSWALK_WORK.printTitle,
  };

  const frontPortraitPhoto = {
    image: heroMedia.leftPortraitImage,
    alt: heroMedia.leftPortraitAlt || HERO_NIGHT_WORK.alt,
    fallbackTitle: heroMedia.leftPortraitTitle || HERO_NIGHT_WORK.printTitle,
  };

  return (
    <section
      id="top"
      className="min-h-[100svh] lg:min-h-screen overflow-x-clip bg-[#090909] text-[#F5F5F5] flex flex-col justify-between px-4 sm:px-8 py-5 sm:py-6 max-w-screen-xl mx-auto"
    >
      <header className="hero-chrome-top flex items-center justify-between gap-2 sm:gap-4 w-full">
        <a
          href="#top"
          aria-label="Orteca Company"
          className="group min-h-[44px] inline-flex items-center shrink-0 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#5C85C7]"
        >
          <span className="sr-only">ORTECA COMPANY</span>
          <span
            data-testid="hero-brand-wordmark"
            aria-hidden="true"
            className="block h-[22px] sm:h-[26px] aspect-[882/279] shrink-0 bg-[#F5F5F5] group-hover:bg-[#5C85C7] group-focus-visible:bg-[#5C85C7] transition-colors duration-150"
            style={{
              WebkitMaskImage: `url("${wordmarkUrl}")`,
              maskImage: `url("${wordmarkUrl}")`,
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
              WebkitMaskPosition: 'left center',
              maskPosition: 'left center',
              WebkitMaskSize: 'contain',
              maskSize: 'contain',
            }}
          />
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
        <div className="lg:col-span-4 flex flex-col justify-between gap-6 lg:gap-8 lg:pr-2">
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
              <figure
                data-testid="hero-media-frame"
                className="hero-enter-back-left relative w-full aspect-[3/4] overflow-hidden border border-[#242424] block select-none"
              >
                <div
                  className="w-full h-full"
                  style={getCropTransformStyle(
                    heroMedia.profileCrop,
                    DEFAULT_HERO_CROP
                  )}
                >
                  <EditorialImage
                    src={profilePhoto.image}
                    alt={profilePhoto.alt}
                    fallbackTitle={profilePhoto.fallbackTitle}
                    style={getCropImageStyle(
                      heroMedia.profileCrop,
                      DEFAULT_HERO_CROP
                    )}
                    className="w-full h-full object-cover pointer-events-none"
                  />
                </div>
              </figure>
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

        <figure
          data-testid="hero-media-frame"
          className="lg:col-span-4 relative min-h-[380px] sm:min-h-[480px] lg:min-h-[560px] xl:min-h-[620px] overflow-hidden border border-[#242424] hero-enter-back-right select-none"
        >
          <div
            className="w-full h-full"
            style={getCropTransformStyle(
              heroMedia.rightCardCrop,
              DEFAULT_HERO_CROP
            )}
          >
            <EditorialImage
              src={rightCardPhoto.image}
              alt={rightCardPhoto.alt}
              fallbackTitle={rightCardPhoto.fallbackTitle}
              style={getCropImageStyle(
                heroMedia.rightCardCrop,
                DEFAULT_HERO_CROP
              )}
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(5,5,5,0.85)_0%,rgba(5,5,5,0.18)_32%,transparent_100%)]"
          />
        </figure>

        <figure
          data-testid="hero-media-frame"
          className="lg:col-span-4 relative min-h-[380px] sm:min-h-[480px] lg:min-h-[560px] xl:min-h-[620px] overflow-hidden border border-[#242424] hero-enter-front select-none"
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
                src={frontPortraitPhoto.image}
                alt={frontPortraitPhoto.alt}
                fallbackTitle={frontPortraitPhoto.fallbackTitle}
                fetchPriority="high"
                style={getCropImageStyle(
                  heroMedia.leftPortraitCrop,
                  DEFAULT_HERO_CROP
                )}
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              />
            </div>
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(5,5,5,0.85)_0%,rgba(5,5,5,0.18)_32%,transparent_100%)]"
          />
        </figure>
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
