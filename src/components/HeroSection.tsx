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
}

export function HeroSection({
  heroMedia,
  products,
  onInspectWork,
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
      className="min-h-screen bg-[#090909] text-[#F5F5F5] flex flex-col justify-between px-4 sm:px-8 py-6 max-w-screen-xl mx-auto"
    >
      <header className="flex items-center justify-between gap-4 w-full">
        <a
          href="#top"
          className="min-h-[44px] inline-flex items-center text-[11px] sm:text-[12px] leading-[16px] tracking-[0.8px] uppercase text-[#F5F5F5] hover:text-[#5C85C7] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#5C85C7]"
        >
          FRANCESCO GIOIA
        </a>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-5 sm:gap-7 text-[11px] sm:text-[12px] leading-[16px] tracking-[0.8px] uppercase text-[#F5F5F5]"
        >
          <a
            href="#gallery"
            className="min-h-[44px] inline-flex items-center hover:text-[#5C85C7] hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#5C85C7]"
          >
            GALLERY
          </a>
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
          <div className="relative w-[250px] sm:w-[320px] md:w-[360px] lg:w-[390px] h-[330px] sm:h-[420px] md:h-[470px] lg:h-[510px] mx-auto">
            <button
              type="button"
              onClick={() => onInspectWork(profileWork)}
              aria-label={`Inspect ${profileWork.printTitle}`}
              className="absolute inset-0 z-[1] -rotate-[7deg] -translate-x-2 -translate-y-4 overflow-hidden group focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#5C85C7]"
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

            <button
              type="button"
              onClick={() => onInspectWork(rightCardWork)}
              aria-label={`Inspect ${rightCardWork.printTitle}`}
              className="absolute inset-0 z-[2] rotate-[8deg] translate-x-5 -translate-y-1 overflow-hidden shadow-[0_12px_32px_rgba(0,0,0,0.55)] group focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#5C85C7]"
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

            <button
              type="button"
              onClick={() => onInspectWork(frontPortraitWork)}
              aria-label={`Inspect ${frontPortraitWork.printTitle}`}
              className="absolute inset-0 z-[5] overflow-hidden shadow-[0_18px_45px_rgba(0,0,0,0.7)] group focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#5C85C7]"
            >
              <div
                className="w-full h-full"
                style={getCropTransformStyle(heroMedia.leftPortraitCrop, DEFAULT_HERO_CROP)}
              >
                <EditorialImage
                  src={frontPortraitWork.image}
                  alt={frontPortraitWork.alt}
                  fallbackTitle={frontPortraitWork.printTitle}
                  fetchPriority="high"
                  style={getCropImageStyle(heroMedia.leftPortraitCrop, DEFAULT_HERO_CROP)}
                  className="hero-card-img w-full h-full object-cover"
                />
              </div>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(9,9,9,0.72)_0%,rgba(9,9,9,0.28)_48%,transparent_100%)]"
              />
            </button>
          </div>

          <div className="-mt-20 sm:-mt-32 md:-mt-40 lg:-mt-44 relative z-10 w-full pointer-events-none select-none">
            <h1 className="hero-ref-type text-[#F5F5F5]">
              <span className="block text-left whitespace-nowrap">
                HELLO, I&apos;M
              </span>
              <span className="block pl-[16%] sm:pl-[24%] whitespace-nowrap">
                FRANCESCO
              </span>
              <span className="block pl-[26%] sm:pl-[36%] whitespace-nowrap">
                GIOIA
              </span>
            </h1>
          </div>
        </div>
      </main>

      <footer className="flex flex-col sm:flex-row items-center justify-between gap-3 w-full pt-6">
        <span className="text-[10px] leading-[14px] tracking-[0.6px] uppercase text-[#F5F5F5] whitespace-nowrap">
          FRANCESCO GIOIA
        </span>
        <p className="text-[10px] leading-[14px] tracking-[0.6px] uppercase text-[#F5F5F5] text-center">
          <span className="block">A STREET PHOTOGRAPHER</span>
          <span className="block">BASED IN LONDON</span>
        </p>
        <span className="font-mono text-[10px] leading-[14px] tracking-[0.6px] uppercase text-[#F5F5F5] tabular-nums whitespace-nowrap">
          ©2021
        </span>
      </footer>
    </section>
  );
}
