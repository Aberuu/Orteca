import { useEffect, useState } from 'react';
import {
  DEFAULT_EDITION_CROP,
  PhotoWork,
  PrintSizeOption,
  formatPriceIdr,
  getOptionPriceIdr,
} from '../data/portfolio';
import { getCropImageStyle, getCropTransformStyle } from '../lib/imageCrop';
import { EditorialImage } from './EditorialImage';

interface OnSaleSectionProps {
  works: PhotoWork[];
  selectedWork: PhotoWork | null;
  onSelectWork: (work: PhotoWork) => void;
  onAddToBag: (
    work: PhotoWork,
    size: PrintSizeOption,
    orderType: 'PURCHASE' | 'PRE-ORDER'
  ) => void;
  onStartPreOrder?: (work: PhotoWork, size: PrintSizeOption) => void;
}

export function OnSaleSection({
  works,
  selectedWork,
  onSelectWork,
  onAddToBag,
  onStartPreOrder,
}: OnSaleSectionProps) {
  const [selectedSizeIndex, setSelectedSizeIndex] = useState<number>(0);

  useEffect(() => {
    setSelectedSizeIndex(0);
  }, [selectedWork?.id]);

  if (!selectedWork || works.length === 0) {
    return (
      <section
        id="edition"
        aria-label="Orteca article release showcase"
        className="relative min-h-[60vh] bg-[#090909] text-[#F5F5F5] border-t border-[#242424] flex flex-col items-center justify-center px-6 py-16 text-center"
      >
        <p className="font-mono text-[12px] uppercase tracking-[0.4px] text-[#A3A3A3]">
          Belum ada artikel yang ditampilkan. Tambahkan artikel di Panel Admin.
        </p>
      </section>
    );
  }

  const safeIndex = Math.min(
    selectedSizeIndex,
    Math.max(0, selectedWork.sizes.length - 1)
  );
  const currentSize = selectedWork.sizes[safeIndex] ?? selectedWork.sizes[0];
  const currentPriceIdr = getOptionPriceIdr(currentSize);
  const priceDisplay = formatPriceIdr(
    currentPriceIdr,
    selectedWork.status === 'SOLD_OUT' ? 'ARCHIVE' : 'VIA WA ADMIN'
  );
  const showBuy =
    selectedWork.status === 'BOTH' || selectedWork.status === 'ON_SALE';
  const showPreOrder =
    selectedWork.status === 'BOTH' || selectedWork.status === 'PRE_ORDER';

  return (
    <section
      id="edition"
      aria-label="Orteca article release showcase"
      className="relative min-h-[100svh] lg:min-h-screen bg-[#090909] text-[#F5F5F5] overflow-hidden border-t border-[#242424]"
    >
      <div className="absolute inset-0 bg-[#050505]">
        {works.map((work) => {
          const isActive = work.id === selectedWork.id;
          return (
            <div
              key={work.id}
              data-active={isActive}
              aria-hidden={!isActive}
              className="edition-crossfade-layer absolute inset-0 overflow-hidden"
            >
              <div
                className="w-full h-full"
                style={getCropTransformStyle(work.editionCrop, DEFAULT_EDITION_CROP)}
              >
                <EditorialImage
                  src={work.image}
                  alt={isActive ? work.alt : ''}
                  fallbackTitle={work.printTitle}
                  style={getCropImageStyle(work.editionCrop, DEFAULT_EDITION_CROP)}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          );
        })}
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[1] bg-[linear-gradient(to_top,rgba(5,5,5,0.96)_0%,rgba(5,5,5,0.84)_24%,rgba(5,5,5,0.22)_52%,rgba(5,5,5,0.72)_100%)]"
        />
      </div>

      <div className="relative z-10 min-h-[100svh] lg:min-h-screen flex flex-col justify-between px-4 sm:px-8 py-5 sm:py-6 max-w-screen-xl mx-auto">
        <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 w-full">
          <span className="text-[12px] leading-[16px] tracking-[0.8px] uppercase text-[#F5F5F5] whitespace-nowrap shrink-0">
            ORTECA COMPANY
          </span>

          <div
            role="tablist"
            aria-label="Select Orteca article"
            className="order-3 w-full md:order-none md:w-auto flex items-center md:justify-center gap-4 md:gap-x-5 md:gap-y-2 overflow-x-auto no-scrollbar border-t border-[#F5F5F5]/15 md:border-0 pt-2 md:pt-0"
          >
            {works.map((work) => {
              const isActive = work.id === selectedWork.id;
              return (
                <button
                  key={work.id}
                  role="tab"
                  aria-selected={isActive}
                  type="button"
                  onClick={() => onSelectWork(work)}
                  className={`min-h-[44px] px-1 font-mono text-[11px] leading-[14px] tracking-[0.4px] uppercase tabular-nums transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer border-b ${
                    isActive
                      ? 'text-[#F5F5F5] border-[#F5F5F5]'
                      : 'text-[#B8B8B8] border-transparent hover:text-[#F5F5F5]'
                  }`}
                >
                  {work.indexNumber} {work.seriesTitle}
                </button>
              );
            })}
          </div>

          <span className="font-mono text-[11px] leading-[14px] tracking-[0.4px] uppercase tabular-nums text-[#F5F5F5] whitespace-nowrap shrink-0">
            {selectedWork.editionNumber}
          </span>
        </header>

        <section
          aria-label="Product purchase"
          className="w-full flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-6 pt-8 sm:pt-12 pb-2"
        >
          <div
            key={selectedWork.id}
            className="edition-text-fade flex flex-col gap-1.5 flex-1 min-w-0 max-w-md xl:max-w-lg"
          >
            <span className="text-[11px] leading-[14px] tracking-[0.6px] uppercase text-[#F5F5F5]">
              {selectedWork.seriesLabel} &middot; {selectedWork.year}
            </span>
            <h2 className="headline-lg-type text-[#F5F5F5]">
              {selectedWork.printTitle}
            </h2>
            <p className="text-[13px] sm:text-[14px] leading-[20px] tracking-[0.2px] text-[#C4C4C4]">
              {selectedWork.paperStock}
            </p>
          </div>

          <div className="flex flex-col md:flex-row md:items-end gap-4 md:gap-5 w-full lg:w-auto lg:shrink-0">
            <div className="flex flex-wrap sm:flex-nowrap items-end justify-between sm:justify-start gap-x-4 gap-y-3 shrink-0">
              <div className="flex flex-col gap-1 pr-1 shrink-0">
                <span className="text-[11px] leading-[14px] tracking-[0.6px] uppercase text-[#C4C4C4]">
                  {currentPriceIdr > 0
                    ? 'EDITION PRICE'
                    : selectedWork.status === 'SOLD_OUT'
                      ? 'ARCHIVE STATUS'
                      : 'PRE-ORDER STATUS'}
                </span>
                <span
                  id="product-price"
                  className="font-mono text-[20px] sm:text-[24px] leading-[28px] tracking-[-0.4px] tabular-nums text-[#F5F5F5] whitespace-nowrap"
                >
                  {priceDisplay}
                </span>
              </div>

              <div
                className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0"
                role="group"
                aria-label="Garment size"
              >
                {selectedWork.sizes.map((sizeOption, idx) => {
                  const isSelected = idx === safeIndex;
                  return (
                    <button
                      key={`${sizeOption.label}-${idx}`}
                      type="button"
                      onClick={() => setSelectedSizeIndex(idx)}
                      aria-pressed={isSelected}
                      className={`min-h-[44px] min-w-[44px] px-3 py-2 border font-mono text-[11px] leading-[14px] tracking-[0.4px] tabular-nums uppercase transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#F5F5F5] ${
                        isSelected
                          ? 'border-[#F5F5F5] bg-[#F5F5F5] text-[#090909]'
                          : 'border-[#3A3A3A] text-[#F5F5F5] bg-[#090909]/80 hover:border-[#F5F5F5]'
                      }`}
                    >
                      {sizeOption.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="w-full sm:w-auto flex items-end gap-2.5">
              {showBuy && (
                <button
                  type="button"
                  onClick={() => onAddToBag(selectedWork, currentSize, 'PURCHASE')}
                  className="flex-1 sm:flex-none min-h-[54px] sm:min-h-[58px] inline-flex items-center justify-center bg-[#F5F5F5] text-[#090909] px-6 sm:px-8 py-2 text-[13px] sm:text-[14px] leading-[18px] tracking-[1px] uppercase hover:bg-[#D4D4D4] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#F5F5F5]"
                >
                  ORDER NOW
                </button>
              )}

              {showPreOrder && (
                <button
                  type="button"
                  onClick={() =>
                    onStartPreOrder
                      ? onStartPreOrder(selectedWork, currentSize)
                      : onAddToBag(selectedWork, currentSize, 'PRE-ORDER')
                  }
                  className="flex-1 sm:flex-none min-h-[54px] sm:min-h-[58px] inline-flex items-center justify-center border border-[#5C85C7] bg-[#234B8A] text-[#F5F5F5] px-8 sm:px-12 py-2 text-[14px] sm:text-[15px] font-medium leading-[18px] tracking-[1.4px] uppercase hover:bg-[#F5F5F5] hover:text-[#090909] hover:border-[#F5F5F5] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#F5F5F5]"
                >
                  PRE-ORDER
                </button>
              )}

              {selectedWork.status === 'SOLD_OUT' && (
                <span className="flex-1 sm:flex-none min-h-[44px] inline-flex items-center justify-center border border-[#3A3A3A] bg-[#090909]/80 text-[#A3A3A3] px-6 py-2.5 font-mono text-[11px] leading-[16px] tracking-[0.8px] uppercase whitespace-nowrap shrink-0">
                  EDITION SOLD OUT
                </span>
              )}
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}
