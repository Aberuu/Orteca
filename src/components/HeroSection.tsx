import {
  HERO_CROSSWALK_WORK,
  HERO_PROFILE_IMAGE,
  HERO_SCARF_WORK,
  HeroMediaConfig,
  PhotoWork,
} from '../data/portfolio';
import { EditorialImage } from './EditorialImage';

interface HeroSectionProps {
  bagCount: number;
  heroMedia: HeroMediaConfig;
  products: PhotoWork[];
  onOpenBag: () => void;
  onInspectWork: (work: PhotoWork) => void;
}

export function HeroSection({
  bagCount,
  heroMedia,
  products,
  onOpenBag,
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

  const baseLeftWork =
    products.find((p) => p.id === HERO_SCARF_WORK.id) ??
    products[0] ??
    HERO_SCARF_WORK;
  const leftPortraitWork: PhotoWork = {
    ...baseLeftWork,
    image: heroMedia.leftPortraitImage,
    printTitle: heroMedia.leftPortraitTitle || baseLeftWork.printTitle,
    alt: heroMedia.leftPortraitAlt || baseLeftWork.alt,
  };
  return (
    <section
      id="top"
      className="min-h-screen bg-[#090909] text-[#F5F5F5] flex flex-col justify-between px-4 sm:px-8 py-6 max-w-screen-xl mx-auto"
    >
      {/* Top Navigation Bar — 3-Zone Contract */}
      <header className="flex items-center justify-between gap-8 w-full">
        <a
          href="#top"
          className="text-[12px] leading-[16px] tracking-[0.8px] uppercase text-[#F5F5F5] hover:text-[#A3A3A3] transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#F5F5F5]"
        >
          FRANCESCO GIOIA
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-[12px] leading-[16px] tracking-[0.8px] uppercase text-[#A3A3A3]"
        >
          <a
            href="#top"
            className="text-[#F5F5F5] hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Overview
          </a>
          <a
            href="#edition"
            className="hover:text-[#F5F5F5] hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Edition
          </a>
          <a
            href="#gallery"
            className="hover:text-[#F5F5F5] hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Gallery
          </a>
          <a
            href="#about"
            className="hover:text-[#F5F5F5] hover:underline underline-offset-4 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Colophon
          </a>
        </nav>

        <button
          type="button"
          onClick={onOpenBag}
          className="font-mono text-[11px] leading-[16px] tracking-[0.8px] uppercase text-[#F5F5F5] border border-[#3A3A3A] px-3 py-1.5 hover:border-[#F5F5F5] hover:bg-[#F5F5F5] hover:text-[#090909] transition-colors duration-150 tabular-nums whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#F5F5F5]"
        >
          BAG ({bagCount})
        </button>
      </header>

      {/* Main Editorial Hero */}
      <main className="relative flex-1 flex flex-col justify-center py-12">
        {/* Top-Right Photo Cluster */}
        <div className="flex justify-end items-end gap-0 mb-2 pr-2 sm:pr-8">
          <div className="relative flex items-end">
            <button
              type="button"
              onClick={() => onInspectWork(profileWork)}
              aria-label={`Inspect ${profileWork.printTitle}`}
              className="relative z-20 -mr-4 -mb-6 block cursor-pointer group focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#F5F5F5]"
            >
              <EditorialImage
                src={profileWork.image}
                alt={profileWork.alt}
                fallbackTitle={profileWork.printTitle}
                className="hero-card-img w-20 h-24 object-cover"
              />
            </button>
            <button
              type="button"
              onClick={() => onInspectWork(rightCardWork)}
              aria-label={`Inspect ${rightCardWork.printTitle}`}
              className="relative z-10 block cursor-pointer group focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#F5F5F5]"
            >
              <EditorialImage
                src={rightCardWork.image}
                alt={rightCardWork.alt}
                fallbackTitle={rightCardWork.printTitle}
                className="hero-card-img w-36 h-44 object-cover"
              />
            </button>
          </div>
        </div>

        {/* Monumental Display Typography & Left Portrait */}
        <div className="relative w-full">
          {/* Line 1: FRANCESCO- */}
          <div className="relative z-20">
            <h1 className="display-xl-type text-[#F5F5F5]">FRANCESCO-</h1>
          </div>

          {/* Line 2: Bio Block + GIOIA */}
          <div className="grid grid-cols-12 items-center gap-4 relative z-20 mt-1">
            <div className="col-span-12 lg:col-span-6 flex justify-start lg:justify-end lg:pr-8">
              <p className="text-[10px] leading-[14px] tracking-[0.6px] uppercase text-[#F5F5F5] text-left">
                <span className="block">A STREET</span>
                <span className="block pl-2">PHOTOGRAPHER</span>
                <span className="block pl-4">BASED IN LONDON</span>
              </p>
            </div>
            <div className="col-span-12 lg:col-span-6 flex justify-start lg:justify-end">
              <span className="display-xl-type text-[#F5F5F5]">GIOIA</span>
            </div>
          </div>

          {/* Line 3 & 4: Left Portrait + PERSONAL WEBSITE + ©2021 */}
          <div className="grid grid-cols-12 items-center gap-4 mt-1 relative">
            {/* Left Editorial Portrait */}
            <div className="col-span-12 lg:col-span-4 relative z-10 lg:-mt-8">
              <button
                type="button"
                onClick={() => onInspectWork(leftPortraitWork)}
                aria-label={`Inspect ${leftPortraitWork.printTitle}`}
                className="block w-full max-w-xs cursor-pointer group focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#F5F5F5]"
              >
                <EditorialImage
                  src={leftPortraitWork.image}
                  alt={leftPortraitWork.alt}
                  fallbackTitle={leftPortraitWork.printTitle}
                  className="hero-card-img w-full max-w-xs h-80 object-cover"
                />
              </button>
            </div>

            {/* Right Display Stack: PERSONAL / WEBSITE */}
            <div className="col-span-12 lg:col-span-8 flex flex-col justify-between relative z-20">
              <div className="flex justify-start lg:-ml-8">
                <span className="display-xl-type italic text-[#F5F5F5]">
                  PERSONAL
                </span>
              </div>

              <div className="flex items-center justify-between lg:justify-end gap-8 mt-2">
                <span className="font-mono text-[10px] leading-[14px] tracking-[0.6px] uppercase text-[#F5F5F5] tabular-nums">
                  ©2021
                </span>
                <span className="display-xl-type text-[#F5F5F5]">WEBSITE</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Metadata */}
      <footer className="flex items-center justify-between w-full pt-6">
        <a
          href="#edition"
          className="text-[10px] leading-[14px] tracking-[0.6px] uppercase text-[#A3A3A3] hover:text-[#F5F5F5] transition-colors duration-150 whitespace-nowrap"
        >
          ARCHIVE EDITIONS ↓
        </a>
        <span className="text-[10px] leading-[14px] tracking-[0.6px] uppercase text-[#F5F5F5]">
          OCTOBER, 2021
        </span>
      </footer>
    </section>
  );
}
