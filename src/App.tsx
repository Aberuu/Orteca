import { useEffect, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { BagDrawer, BagItem } from './components/BagDrawer';
import { CareFaqSection } from './components/CareFaqSection';
import { ColophonSection } from './components/ColophonSection';
import { GallerySection } from './components/GallerySection';
import { HeroSection } from './components/HeroSection';
import { LightboxModal } from './components/LightboxModal';
import { OnSaleSection } from './components/OnSaleSection';
import { OrderCheckoutModal } from './components/OrderCheckoutModal';
import { OrderLookupModal } from './components/OrderLookupModal';
import { PromoPopup } from './components/PromoPopup';
import { PublicOrderStatusView } from './data/orders';
import {
  DEFAULT_STORE_DATA,
  FEATURED_ON_SALE_WORK,
  HERO_PROFILE_IMAGE,
  PhotoWork,
  PrintSizeOption,
  StoreData,
  formatPriceIdr,
  getOptionPriceIdr,
  migrateLegacyStoreData,
  normalizePromoAutoHideSeconds,
} from './data/portfolio';
import { fetchStoreData } from './lib/storeApi';

const STORE_CACHE_KEY = 'orteca_store_cache_v1';

function readCachedStore(): StoreData | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    if (
      parsed &&
      Array.isArray(parsed.products) &&
      parsed.heroMedia &&
      parsed.promoPopup
    ) {
      return migrateLegacyStoreData({
        ...DEFAULT_STORE_DATA,
        ...(parsed as StoreData),
      });
    }
  } catch {
    // Ignore corrupted cache and fall back to network fetch.
  }
  return null;
}

function writeCachedStore(data: StoreData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORE_CACHE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors.
  }
}

function checkIsAdminLocation(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.location.hash === '#admin' ||
    window.location.pathname === '/admin' ||
    window.location.pathname === '/admin/'
  );
}

export default function App() {
  const [initialCache] = useState<StoreData | null>(() => readCachedStore());
  const [storeData, setStoreData] = useState<StoreData>(
    () => initialCache ?? DEFAULT_STORE_DATA
  );
  const [isStoreReady, setIsStoreReady] = useState<boolean>(
    () => initialCache !== null
  );
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(
    checkIsAdminLocation
  );
  const [selectedEditionWorkId, setSelectedEditionWorkId] = useState<string>(
    () =>
      initialCache?.products.some((p) => p.id === FEATURED_ON_SALE_WORK.id)
        ? FEATURED_ON_SALE_WORK.id
        : initialCache?.products[0]?.id ?? FEATURED_ON_SALE_WORK.id
  );
  const [lightboxState, setLightboxState] = useState<{
    work: PhotoWork;
    initialView: 'edition' | 'gallery';
  } | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [bagItems, setBagItems] = useState<BagItem[]>([]);
  const [activeOrder, setActiveOrder] = useState<PublicOrderStatusView | null>(
    null
  );
  const [orderContact, setOrderContact] = useState('');
  const [orderLookupOpen, setOrderLookupOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [popupDismissed, setPopupDismissed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchStoreData()
      .then((remoteStore) => {
        if (cancelled) return;
        writeCachedStore(remoteStore);
        setStoreData(remoteStore);
        setSelectedEditionWorkId((prevId) => {
          const exists = remoteStore.products.some((p) => p.id === prevId);
          return exists ? prevId : remoteStore.products[0]?.id ?? '';
        });
        setIsStoreReady(true);
      })
      .catch(() => {
        if (cancelled) return;
        // Keep bundled default catalog when static preview runs without backend.
        setIsStoreReady(true);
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
    const unitPrice = getOptionPriceIdr(size);
    const priceSuffix = unitPrice > 0 ? ` · ${formatPriceIdr(unitPrice)}` : '';
    setToastMessage(`${prefix} · SIZE ${size.label}${priceSuffix}`);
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

  if (!isStoreReady) {
    return <div className="min-h-screen bg-[#090909]" aria-busy="true" />;
  }

  if (isAdminRoute) {
    return (
      <AdminPanel
        storeData={storeData}
        onStoreUpdated={(next) => {
          writeCachedStore(next);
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

  const heroProfileWork: PhotoWork = {
    ...HERO_PROFILE_IMAGE,
    image: storeData.heroMedia.profileImage,
    printTitle: storeData.heroMedia.profileTitle,
    alt: storeData.heroMedia.profileAlt,
  };
  const allInspectableWorks = [heroProfileWork, ...storeData.products];

  return (
    <div className="min-h-screen overflow-x-clip bg-[#090909] text-[#F5F5F5] selection:bg-[#F5F5F5] selection:text-[#090909]">
      <HeroSection
        heroMedia={storeData.heroMedia}
        products={storeData.products}
        onInspectWork={(work) =>
          setLightboxState({ work, initialView: 'edition' })
        }
        onOpenOrderLookup={() => setOrderLookupOpen(true)}
      />

      <OnSaleSection
        works={storeData.products}
        selectedWork={selectedEditionWork}
        onSelectWork={(work) => setSelectedEditionWorkId(work.id)}
        onAddToBag={handleAddToBag}
      />

      <GallerySection
        works={storeData.products}
        onInspectWork={(work) =>
          setLightboxState({ work, initialView: 'gallery' })
        }
      />

      <CareFaqSection />

      <ColophonSection
        whatsappNumber={storeData.whatsappNumber}
        onOpenBag={() => setBagOpen(true)}
        onOpenOrderLookup={() => setOrderLookupOpen(true)}
        onOpenAdmin={handleOpenAdmin}
      />

      {!popupDismissed && (
        <PromoPopup
          key={`${storeData.promoPopup.position}-${storeData.promoPopup.targetWorkId}-${normalizePromoAutoHideSeconds(storeData.promoPopup.autoHideSeconds)}`}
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
          className="fixed top-4 inset-x-4 sm:inset-x-auto sm:top-8 sm:right-8 z-40 bg-[#090909] border border-[#F5F5F5] px-4 py-2 flex items-center justify-between gap-4"
        >
          <span className="font-mono text-[11px] leading-[14px] tracking-[0.4px] uppercase text-[#F5F5F5] min-w-0 truncate">
            {toastMessage}
          </span>
          <button
            type="button"
            onClick={() => {
              setToastMessage(null);
              setBagOpen(true);
            }}
            className="min-h-[44px] inline-flex items-center px-2 font-mono text-[11px] uppercase text-[#5C85C7] hover:underline shrink-0 cursor-pointer"
          >
            OPEN BAG
          </button>
        </div>
      )}

      <LightboxModal
        work={lightboxState?.work ?? null}
        initialView={lightboxState?.initialView ?? 'edition'}
        allWorks={allInspectableWorks}
        onClose={() => setLightboxState(null)}
        onNavigate={(work) =>
          setLightboxState((prev) => ({
            work,
            initialView: prev?.initialView ?? 'edition',
          }))
        }
        onSelectForEdition={scrollToEditionWithWork}
        onAddToBag={handleAddToBag}
      />

      <BagDrawer
        isOpen={bagOpen}
        items={bagItems}
        orderEmail={storeData.orderEmail}
        whatsappNumber={storeData.whatsappNumber}
        qrisSettings={storeData.qrisSettings}
        shippingZones={storeData.shippingZones}
        onClose={() => setBagOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearBag={() => setBagItems([])}
        onOrderCreated={(order, contact) => {
          setActiveOrder(order);
          setOrderContact(contact);
        }}
        onOpenOrderLookup={() => setOrderLookupOpen(true)}
      />

      <OrderCheckoutModal
        order={activeOrder}
        verificationContact={orderContact}
        whatsappNumber={storeData.whatsappNumber}
        onOrderUpdated={(updatedOrder, contact) => {
          setActiveOrder(updatedOrder);
          if (contact) setOrderContact(contact);
        }}
        onClose={() => setActiveOrder(null)}
      />

      <OrderLookupModal
        isOpen={orderLookupOpen}
        initialOrderCode={activeOrder?.orderCode}
        initialContact={orderContact}
        onOrderFound={(foundOrder, contact) => {
          setOrderLookupOpen(false);
          setActiveOrder(foundOrder);
          setOrderContact(contact);
        }}
        onClose={() => setOrderLookupOpen(false)}
      />
    </div>
  );
}
