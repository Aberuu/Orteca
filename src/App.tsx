import { useEffect, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { BagDrawer, BagItem } from './components/BagDrawer';
import { ColophonSection } from './components/ColophonSection';
import { GallerySection } from './components/GallerySection';
import { HeroSection } from './components/HeroSection';
import { LightboxModal } from './components/LightboxModal';
import { OnSaleSection } from './components/OnSaleSection';
import { PromoPopup } from './components/PromoPopup';
import {
  DEFAULT_STORE_DATA,
  FEATURED_ON_SALE_WORK,
  HERO_PROFILE_IMAGE,
  PhotoWork,
  PrintSizeOption,
  StoreData,
} from './data/portfolio';
import { fetchStoreData } from './lib/storeApi';

function checkIsAdminLocation(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hash === '#admin' ||
    window.location.pathname === '/admin' ||
    window.location.pathname === '/admin/'
  );
}

export default function App() {
  const [storeData, setStoreData] = useState<StoreData>(DEFAULT_STORE_DATA);
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(
    checkIsAdminLocation
  );
  const [selectedEditionWorkId, setSelectedEditionWorkId] = useState<string>(
    FEATURED_ON_SALE_WORK.id
  );
  const [lightboxWork, setLightboxWork] = useState<PhotoWork | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [bagItems, setBagItems] = useState<BagItem[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [popupDismissed, setPopupDismissed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchStoreData()
      .then((remoteStore) => {
        if (cancelled) return;
        setStoreData(remoteStore);
        setSelectedEditionWorkId((prevId) => {
          const exists = remoteStore.products.some((p) => p.id === prevId);
          return exists ? prevId : remoteStore.products[0]?.id ?? '';
        });
      })
      .catch(() => {
        // Keep bundled default catalog when static preview runs without Express backend.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const syncRoute = () => setIsAdminRoute(checkIsAdminLocation());
    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const handleOpenAdmin = () => {
    window.location.hash = 'admin';
    setIsAdminRoute(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleExitAdmin = () => {
    window.history.replaceState({}, '', '/');
    setIsAdminRoute(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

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

  const scrollToEditionWithWork = (work: PhotoWork) => {
    const matchedSeries =
      storeData.products.find((item) => item.id === work.id) ??
      storeData.products[0];
    if (matchedSeries) {
      setSelectedEditionWorkId(matchedSeries.id);
    }
    const editionEl = document.getElementById('edition');
    if (editionEl) {
      editionEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleNavigateFromPopup = (work: PhotoWork) => {
    setPopupDismissed(true);
    scrollToEditionWithWork(work);
  };

  if (isAdminRoute) {
    return (
      <AdminPanel
        storeData={storeData}
        onStoreUpdated={(next) => {
          setStoreData(next);
          setSelectedEditionWorkId((prevId) => {
            const exists = next.products.some((p) => p.id === prevId);
            return exists ? prevId : next.products[0]?.id ?? '';
          });
          setPopupDismissed(false);
        }}
        onExitAdmin={handleExitAdmin}
      />
    );
  }

  const selectedEditionWork =
    storeData.products.find((item) => item.id === selectedEditionWorkId) ??
    storeData.products[0] ??
    null;

  const bagCount = bagItems.reduce((sum, item) => sum + item.quantity, 0);
  const heroProfileWork: PhotoWork = {
    ...HERO_PROFILE_IMAGE,
    image: storeData.heroMedia.profileImage,
    printTitle: storeData.heroMedia.profileTitle,
    alt: storeData.heroMedia.profileAlt,
  };
  const allInspectableWorks = [heroProfileWork, ...storeData.products];

  return (
    <div className="min-h-screen bg-[#090909] text-[#F5F5F5] selection:bg-[#F5F5F5] selection:text-[#090909]">
      <HeroSection
        bagCount={bagCount}
        heroMedia={storeData.heroMedia}
        products={storeData.products}
        onOpenBag={() => setBagOpen(true)}
        onInspectWork={setLightboxWork}
      />

      <OnSaleSection
        works={storeData.products}
        selectedWork={selectedEditionWork}
        onSelectWork={(work) => setSelectedEditionWorkId(work.id)}
        onAddToBag={handleAddToBag}
      />

      <GallerySection
        works={storeData.products}
        onInspectWork={setLightboxWork}
      />

      <ColophonSection
        onOpenBag={() => setBagOpen(true)}
        onOpenAdmin={handleOpenAdmin}
      />

      {!popupDismissed && (
        <PromoPopup
          config={storeData.promoPopup}
          products={storeData.products}
          onNavigateToEdition={handleNavigateFromPopup}
          onDismiss={() => setPopupDismissed(true)}
        />
      )}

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
            className="font-mono text-[11px] uppercase text-[#5C85C7] hover:underline cursor-pointer"
          >
            OPEN BAG
          </button>
        </div>
      )}

      <LightboxModal
        work={lightboxWork}
        allWorks={allInspectableWorks}
        onClose={() => setLightboxWork(null)}
        onNavigate={setLightboxWork}
        onSelectForEdition={scrollToEditionWithWork}
        onAddToBag={handleAddToBag}
      />

      <BagDrawer
        isOpen={bagOpen}
        items={bagItems}
        orderEmail={storeData.orderEmail}
        onClose={() => setBagOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearBag={() => setBagItems([])}
      />
    </div>
  );
}
