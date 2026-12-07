import { CSSProperties, useEffect, useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { CARE_FAQ_CATEGORIES, CareFaqCategory } from '../data/careFaq';

export function CareFaqSection() {
  const [activeCategoryId, setActiveCategoryId] =
    useState<CareFaqCategory['id']>('care');
  const [openItemId, setOpenItemId] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const target = sectionRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const activeCategory =
    CARE_FAQ_CATEGORIES.find((cat) => cat.id === activeCategoryId) ??
    CARE_FAQ_CATEGORIES[0];

  const handleSelectCategory = (categoryId: CareFaqCategory['id']) => {
    setActiveCategoryId(categoryId);
    setOpenItemId(null);
  };

  return (
    <section
      ref={sectionRef}
      id="faq"
      aria-label="Product care and how to order information"
      className="bg-[#090909] text-[#F5F5F5] border-t border-[#242424] py-12 sm:py-24 overflow-hidden"
    >
      <div
        role="tablist"
        aria-label="Informasi perawatan produk dan cara pemesanan"
        className="max-w-screen-xl mx-auto px-4 sm:px-8 flex flex-col gap-2 sm:gap-3"
      >
        {CARE_FAQ_CATEGORIES.map((category) => {
          const isSelected = category.id === activeCategory.id;
          const isCountLeft = category.align === 'count-left';

          return (
            <button
              key={category.id}
              id={`faq-tab-${category.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`faq-panel-${category.id}`}
              onClick={() => handleSelectCategory(category.id)}
              className={`w-full min-h-[44px] flex items-baseline justify-between gap-3 sm:gap-6 text-left care-tab-display transition-colors duration-200 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#5C85C7] ${
                isSelected
                  ? 'text-[#F5F5F5]'
                  : 'text-[#3D3D3D] hover:text-[#9A9A9A] focus-visible:text-[#F5F5F5]'
              }`}
            >
              {isCountLeft ? (
                <>
                  <span className="tabular-nums shrink-0">{category.countLabel}</span>
                  <span className="text-right whitespace-nowrap">{category.heading}</span>
                </>
              ) : (
                <>
                  <span className="text-left whitespace-nowrap">{category.heading}</span>
                  <span className="tabular-nums shrink-0">{category.countLabel}</span>
                </>
              )}
            </button>
          );
        })}
      </div>

      <div
        id={`faq-panel-${activeCategory.id}`}
        role="tabpanel"
        aria-labelledby={`faq-tab-${activeCategory.id}`}
        className="mt-10 sm:mt-14 border-b border-[#242424]"
      >
        {activeCategory.items.map((item, idx) => {
          const isOpen = openItemId === item.id;
          const contentId = `faq-answer-${item.id}`;

          return (
            <div
              key={`${activeCategory.id}-${item.id}`}
              style={
                isVisible
                  ? ({ '--care-delay': `${idx * 45}ms` } as CSSProperties)
                  : undefined
              }
              className={`border-t border-[#242424] ${
                isVisible ? 'care-row-enter' : 'opacity-0'
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={contentId}
                onClick={() => setOpenItemId(isOpen ? null : item.id)}
                className={`group w-full min-h-[60px] sm:min-h-[68px] text-[#F5F5F5] hover:bg-[#F5F5F5] hover:text-[#090909] active:bg-[#F5F5F5] active:text-[#090909] focus-visible:bg-[#F5F5F5] focus-visible:text-[#090909] transition-colors duration-75 focus-visible:outline-none ${
                  isOpen ? 'bg-[#141414]' : 'bg-[#090909]'
                }`}
              >
                <div className="max-w-screen-xl mx-auto px-4 sm:px-8 py-4 sm:py-5 flex items-center justify-between gap-4 text-left">
                  <div className="flex items-baseline gap-4 sm:gap-8 min-w-0">
                    <span className="font-mono text-[11px] sm:text-[12px] tracking-[0.5px] tabular-nums text-[#B8B8B8] group-hover:text-[#090909] group-active:text-[#090909] group-focus-visible:text-[#090909] shrink-0">
                      {item.indexNumber}
                    </span>
                    <span className="text-[12px] sm:text-[14px] leading-[1.35] tracking-[0.8px] uppercase text-[#F5F5F5] group-hover:text-[#090909] group-active:text-[#090909] group-focus-visible:text-[#090909]">
                      {item.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 sm:gap-6 shrink-0">
                    <span className="font-mono text-[11px] sm:text-[12px] tracking-[0.5px] uppercase text-[#B8B8B8] group-hover:text-[#090909] group-active:text-[#090909] group-focus-visible:text-[#090909] tabular-nums">
                      {item.tag}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-[#A3A3A3] group-hover:text-[#090909] group-active:text-[#090909] group-focus-visible:text-[#090909]"
                    >
                      {isOpen ? (
                        <Minus className="w-3.5 h-3.5" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                    </span>
                  </div>
                </div>
              </button>

              <div
                id={contentId}
                data-open={isOpen}
                className="care-accordion-panel bg-[#0D0D0D]"
              >
                <div className="care-accordion-inner">
                  <div className="max-w-screen-xl mx-auto px-4 sm:px-8 pb-6 pt-2">
                    <p className="border-l-2 border-[#234B8A] pl-4 sm:pl-6 sm:ml-11 max-w-4xl text-[13px] sm:text-[14px] leading-[1.7] text-[#D4D4D4]">
                      {item.answer}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
