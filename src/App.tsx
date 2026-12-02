import { useEffect, useState } from 'react';
import { BagDrawer, BagItem } from './components/BagDrawer';
import { ColophonSection } from './components/ColophonSection';
import { GallerySection } from './components/GallerySection';
import { HeroSection } from './components/HeroSection';
import { LightboxModal } from './components/LightboxModal';
import { OnSaleSection } from './components/OnSaleSection';
import {
  FEATURED_ON_SALE_WORK,
  HERO_PROFILE_IMAGE,
  PhotoWork,
  PrintSizeOption,
  SERIES_WORKS,
} from './data/portfolio';

export default function App() {
  const [selectedEditionWork, setSelectedEditionWork] = useState<PhotoWork>(
    FEATURED_ON_SALE_WORK
  );
  const [lightboxWork, setLightboxWork] = useState<PhotoWork | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [bagItems, setBagItems] = useState<BagItem[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const handleAddToBag = (
    work: PhotoWork,
    size: PrintSizeOption,
    orderType: 'PURCHASE' | 'PRE-ORDER'
  ) => {
    const key = `${work.id}-${size.label}-${orderType}`;
    setBagItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { key, work, size, orderType, quantity: 1 }];
    });

    const prefix =
      orderType === 'PRE-ORDER' ? 'PRE-ORDER RESERVED' : 'ADDED TO BAG';
    setToastMessage(`${prefix} · £${size.priceGbp} (${size.label})`);
  };

  const handleUpdateQuantity = (key: string, delta: number) => {
    setBagItems((prev) =>
      prev
        .map((item) =>
          item.key === key
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setBagItems((prev) => prev.filter((item) => item.key !== key));
  };

  const handleSelectForEdition = (work: PhotoWork) => {
    const matchedSeries =
      SERIES_WORKS.find((item) => item.id === work.id) ??
      FEATURED_ON_SALE_WORK;
    setSelectedEditionWork(matchedSeries);
    const editionEl = document.getElementById('edition');
    if (editionEl) {
      editionEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const bagCount = bagItems.reduce((sum, item) => sum + item.quantity, 0);
  const allInspectableWorks = [HERO_PROFILE_IMAGE, ...SERIES_WORKS];

  return (
    <div className="min-h-screen bg-[#090909] text-[#F5F5F5] selection:bg-[#F5F5F5] selection:text-[#090909]">
      {/* Screen 1: Hero */}
      <HeroSection
        bagCount={bagCount}
        onOpenBag={() => setBagOpen(true)}
        onInspectWork={setLightboxWork}
      />

      {/* Screen 2: On Sale Product Showcase */}
      <OnSaleSection
        selectedWork={selectedEditionWork}
        onSelectWork={setSelectedEditionWork}
        onAddToBag={handleAddToBag}
      />

      {/* Screen 3: 4-Column Editorial Gallery */}
      <GallerySection onInspectWork={setLightboxWork} />

      {/* Colophon & Exhibitions */}
      <ColophonSection onOpenBag={() => setBagOpen(true)} />

      {/* Purchase Status Toast (matching Stitch 2_-_On_Sale_Product.html) */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-8 right-8 z-40 bg-[#090909] border border-[#F5F5F5] px-4 py-2 flex items-center gap-4"
        >
          <span className="font-mono text-[11px] leading-[14px] tracking-[0.4px] uppercase text-[#F5F5F5]">
            {toastMessage}
          </span>
          <button
            type="button"
            onClick={() => {
              setToastMessage(null);
              setBagOpen(true);
            }}
            className="font-mono text-[11px] uppercase text-[#C35624] hover:underline cursor-pointer"
          >
            OPEN BAG
          </button>
        </div>
      )}

      {/* Fullscreen Lightbox */}
      <LightboxModal
        work={lightboxWork}
        allWorks={allInspectableWorks}
        onClose={() => setLightboxWork(null)}
        onNavigate={setLightboxWork}
        onSelectForEdition={handleSelectForEdition}
        onAddToBag={handleAddToBag}
      />

      {/* Collector Print Bag Drawer */}
      <BagDrawer
        isOpen={bagOpen}
        items={bagItems}
        onClose={() => setBagOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearBag={() => setBagItems([])}
      />
    </div>
  );
}
