import { useState } from 'react';
import { PhotoWork, PrintSizeOption, SERIES_WORKS } from '../data/portfolio';
import { EditorialImage } from './EditorialImage';

interface OnSaleSectionProps {
  selectedWork: PhotoWork;
  onSelectWork: (work: PhotoWork) => void;
  onAddToBag: (
    work: PhotoWork,
    size: PrintSizeOption,
    orderType: 'PURCHASE' | 'PRE-ORDER'
  ) => void;
}

export function OnSaleSection({
  selectedWork,
  onSelectWork,
  onAddToBag,
}: OnSaleSectionProps) {
  const [selectedSizeIndex, setSelectedSizeIndex] = useState<number>(0);
  const currentSize =
    selectedWork.sizes[selectedSizeIndex] ?? selectedWork.sizes[0];

  return (
    <section
      id="edition"
      aria-label="Archival print edition showcase"
      className="relative min-h-screen bg-[#090909] text-[#F5F5F5] overflow-hidden border-t border-[#242424]"
    >
      {/* Full-Bleed Photo Filling the Viewport */}
      <div className="absolute inset-0 bg-[#050505]">
        <EditorialImage
          src={selectedWork.image}
          alt={selectedWork.alt}
          fallbackTitle={selectedWork.printTitle}
          className="w-full h-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/40"
        />
      </div>

      {/* Editorial Product Foreground */}
      <div className="relative z-10 min-h-screen flex flex-col justify-between px-4 sm:px-8 py-6 max-w-screen-xl mx-auto">
        {/* Minimal Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 w-full">
          <span className="text-[12px] leading-[16px] tracking-[0.8px] uppercase text-[#F5F5F5] bg-black/80 px-2 py-1 whitespace-nowrap shrink-0">
            FRANCESCO GIOIA
          </span>

          {/* Clean Edition Switcher */}
          <div
            role="tablist"
            aria-label="Select archival print edition"
            className="hidden md:flex items-center gap-1 bg-black/80 border border-[#242424] p-1"
          >
            {SERIES_WORKS.map((work) => {
              const isActive = work.id === selectedWork.id;
              return (
                <button
                  key={work.id}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => onSelectWork(work)}
                  className={`px-2.5 py-1 font-mono text-[11px] leading-[14px] tracking-[0.4px] uppercase tabular-nums transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#F5F5F5] text-[#090909]'
                      : 'text-[#A3A3A3] hover:text-[#F5F5F5]'
                  }`}
                >
                  {work.indexNumber} {work.seriesTitle}
                </button>
              );
            })}
          </div>

          <span className="font-mono text-[11px] leading-[14px] tracking-[0.4px] uppercase tabular-nums text-[#F5F5F5] bg-black/80 px-2 py-1 whitespace-nowrap shrink-0">
            {selectedWork.editionNumber}
          </span>
        </header>

        {/* Bottom Product Purchase Bar */}
        <section
          aria-label="Product purchase"
          className="w-full flex flex-col lg:flex-row lg:items-end justify-between gap-6 pt-12"
        >
          <div className="flex flex-col gap-1 max-w-xl bg-[#090909]/90 border border-[#242424] p-4">
            <span className="text-[10px] leading-[14px] tracking-[0.6px] uppercase text-[#F5F5F5]">
              LIMITED ARCHIVAL PRINT · {selectedWork.year}
            </span>
            <h2 className="headline-lg-type text-[#F5F5F5]">
              {selectedWork.printTitle}
            </h2>
            <p className="text-[13px] leading-[18px] tracking-[0.2px] text-[#A3A3A3]">
              {selectedWork.paperStock}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-[#090909]/90 border border-[#242424] p-4">
            <div className="flex flex-col gap-1 pr-4">
              <span className="text-[10px] leading-[14px] tracking-[0.6px] uppercase text-[#A3A3A3]">
                EDITION PRICE
              </span>
              <span
                id="product-price"
                className="font-mono text-[24px] leading-[28px] tracking-[-0.5px] tabular-nums text-[#F5F5F5]"
              >
                £{currentSize.priceGbp}
              </span>
            </div>

            <div
              className="flex items-center gap-1"
              role="group"
              aria-label="Print size"
            >
              {selectedWork.sizes.map((sizeOption, idx) => {
                const isSelected = idx === selectedSizeIndex;
                return (
                  <button
                    key={sizeOption.label}
                    type="button"
                    onClick={() => setSelectedSizeIndex(idx)}
                    aria-pressed={isSelected}
                    className={`px-2.5 py-1.5 border font-mono text-[11px] leading-[14px] tracking-[0.4px] tabular-nums uppercase transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#F5F5F5] ${
                      isSelected
                        ? 'border-[#F5F5F5] bg-[#F5F5F5] text-[#090909]'
                        : 'border-[#3A3A3A] text-[#F5F5F5] bg-[#090909] hover:border-[#F5F5F5]'
                    }`}
                  >
                    {sizeOption.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onAddToBag(selectedWork, currentSize, 'PURCHASE')}
                className="inline-flex items-center justify-center bg-[#F5F5F5] text-[#090909] px-6 py-2.5 text-[12px] leading-[16px] tracking-[0.8px] uppercase hover:bg-[#A3A3A3] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#F5F5F5]"
              >
                BUY PRINT
              </button>

              <button
                type="button"
                onClick={() =>
                  onAddToBag(selectedWork, currentSize, 'PRE-ORDER')
                }
                className="inline-flex items-center justify-center border border-[#F5F5F5] bg-[#090909] text-[#F5F5F5] px-6 py-2.5 text-[12px] leading-[16px] tracking-[0.8px] uppercase hover:bg-[#F5F5F5] hover:text-[#090909] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#F5F5F5]"
              >
                PRE-ORDER
              </button>
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
