import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { BagDrawer, BagItem } from './components/BagDrawer';
import { CareFaqSection } from './components/CareFaqSection';
import { ColophonSection } from './components/ColophonSection';
import { DirectCheckoutPage } from './components/DirectCheckoutPage';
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
  ORDER_STATUS_META,
  PhotoWork,
  PrintSizeOption,
  StoreData,
  formatPriceIdr,
  getOptionPriceIdr,
  migrateLegacyStoreData,
  normalizePromoAutoHideSeconds,
  resolveTeeVariantSelection,
} from './data/portfolio';
import {
  SavedDirectPreOrder,
  clearDirectPreOrder,
  clearSavedActiveOrder,
  readDirectPreOrder,
  readOrderCodeFromUrl,
  readSavedActiveOrder,
  readSavedBagEntries,
  syncOrderCodeInUrl,
  writeDirectPreOrder,
  writeSavedActiveOrder,
  writeSavedBagEntries,
} from './lib/checkoutStorage';
import { fetchStoreData, lookupOrderStatus } from './lib/storeApi';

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

function checkIsCheckoutLocation(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hash === '#checkout';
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
  const [bagBannerDismissed, setBagBannerDismissed] = useState(false);
  const [activeOrder, setActiveOrder] = useState<PublicOrderStatusView | null>(
    null
  );
  const [resumableOrder, setResumableOrder] =
    useState<PublicOrderStatusView | null>(null);
  const [orderContact, setOrderContact] = useState('');
  const [urlOrderCodePrefill, setUrlOrderCodePrefill] = useState<string | null>(
    () => readOrderCodeFromUrl()
  );
  const [orderLookupOpen, setOrderLookupOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [popupDismissed, setPopupDismissed] = useState(false);
  const [directPreOrder, setDirectPreOrder] =
    useState<SavedDirectPreOrder | null>(() =>
      checkIsCheckoutLocation() ? readDirectPreOrder() : null
    );
  const bagHydratedRef = useRef(false);
  const orderRecoveryAttemptedRef = useRef(false);

  const syncOrderPersistence = (
    order: PublicOrderStatusView | null,
    contact?: string
  ) => {
    const resolvedContact = (contact ?? orderContact).trim();
    if (!order || order.status === 'SHIPPED' || order.status === 'CANCELLED') {
      setResumableOrder(null);
      setUrlOrderCodePrefill(null);
      clearSavedActiveOrder();
      syncOrderCodeInUrl(null);
      return;
    }

    setResumableOrder(order);
    setUrlOrderCodePrefill(order.orderCode);
    if (resolvedContact) {
      writeSavedActiveOrder(order.orderCode, resolvedContact);
    }
    syncOrderCodeInUrl(order.orderCode);
  };

  useEffect(() => {
    if (!isStoreReady || bagHydratedRef.current) return;
    bagHydratedRef.current = true;

    const savedEntries = readSavedBagEntries();
    if (savedEntries.length === 0) return;

    const restoredItems: BagItem[] = [];
    for (const entry of savedEntries) {
      const work = storeData.products.find((p) => p.id === entry.productId);
      if (!work || work.status === 'SOLD_OUT') continue;
      const size = work.sizes.find((s) => s.label === entry.sizeLabel);
      if (!size) continue;

      const isAllowedType =
        entry.orderType === 'PRE-ORDER'
          ? work.status === 'BOTH' || work.status === 'PRE_ORDER'
          : work.status === 'BOTH' || work.status === 'ON_SALE';
      if (!isAllowedType) continue;

      const key = `${work.id}-${size.label}-${entry.orderType}`;
      if (restoredItems.some((item) => item.key === key)) continue;

      restoredItems.push({
        key,
        work,
        size,
        orderType: entry.orderType,
        quantity: entry.quantity,
      });
    }

    if (restoredItems.length > 0) {
      setBagItems(restoredItems);
    } else {
      writeSavedBagEntries([]);
    }
  }, [isStoreReady, storeData.products]);

  useEffect(() => {
    if (!bagHydratedRef.current) return;
    writeSavedBagEntries(
      bagItems.map((item) => ({
        productId: item.work.id,
        sizeLabel: item.size.label,
        orderType: item.orderType,
        quantity: item.quantity,
      }))
    );
  }, [bagItems]);

  useEffect(() => {
    if (!isStoreReady || isAdminRoute || orderRecoveryAttemptedRef.current) {
      return;
    }
    orderRecoveryAttemptedRef.current = true;

    const urlOrderCode = readOrderCodeFromUrl();
    const savedOrder = readSavedActiveOrder();

    if (savedOrder && (!urlOrderCode || urlOrderCode === savedOrder.orderCode)) {
      let active = true;
      lookupOrderStatus(savedOrder.orderCode, savedOrder.contact)
        .then((latestOrder) => {
          if (!active) return;
          if (
            latestOrder.status === 'SHIPPED' ||
            latestOrder.status === 'CANCELLED'
          ) {
            setResumableOrder(null);
            setUrlOrderCodePrefill(null);
            clearSavedActiveOrder();
            syncOrderCodeInUrl(null);
            return;
          }

          setOrderContact(savedOrder.contact);
          setResumableOrder(latestOrder);
          setUrlOrderCodePrefill(latestOrder.orderCode);
          writeSavedActiveOrder(latestOrder.orderCode, savedOrder.contact);
          syncOrderCodeInUrl(latestOrder.orderCode);

          if (
            latestOrder.status === 'PENDING_PAYMENT' ||
            latestOrder.status === 'REJECTED'
          ) {
            setActiveOrder(latestOrder);
          }
        })
        .catch((err) => {
          if (!active) return;
          const message = err instanceof Error ? err.message.toLowerCase() : '';
          if (
            message.includes('tidak ditemukan') ||
            message.includes('tidak cocok')
          ) {
            clearSavedActiveOrder();
            syncOrderCodeInUrl(null);
          }
        });
      return () => {
        active = false;
      };
    }

    if (urlOrderCode) {
      if (savedOrder && savedOrder.orderCode !== urlOrderCode) {
        clearSavedActiveOrder();
      }
      setUrlOrderCodePrefill(urlOrderCode);
      setOrderLookupOpen(true);
    }
  }, [isStoreReady, isAdminRoute]);

  const handleOpenResumableOrder = () => {
    if (!resumableOrder) return;
    setActiveOrder(resumableOrder);
    const contact = orderContact.trim();
    if (!contact) return;

    lookupOrderStatus(resumableOrder.orderCode, contact)
      .then((latest) => {
        syncOrderPersistence(latest, contact);
        setActiveOrder(latest);
      })
      .catch(() => {
        // Keep cached resumableOrder visible if background refresh fails
      });
  };

  const handleDismissResumableOrder = () => {
    setResumableOrder(null);
    setOrderContact('');
    setUrlOrderCodePrefill(null);
    clearSavedActiveOrder();
    syncOrderCodeInUrl(null);
  };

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
    const syncRoute = () => {
      setIsAdminRoute(checkIsAdminLocation());
      setDirectPreOrder(
        checkIsCheckoutLocation() ? readDirectPreOrder() : null
      );
    };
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

  const directPreOrderWork = directPreOrder
    ? storeData.products.find(
        (item) =>
          item.id === directPreOrder.productId && item.status !== 'SOLD_OUT'
      ) ?? null
    : null;

  useEffect(() => {
    if (!isStoreReady || !directPreOrder || directPreOrderWork) return;
    clearDirectPreOrder();
    setDirectPreOrder(null);
    if (window.location.hash === '#checkout') {
      window.history.replaceState(
        {},
        '',
        `${window.location.pathname}${window.location.search}`
      );
    }
  }, [isStoreReady, directPreOrder, directPreOrderWork]);

  const handleStartPreOrder = (work: PhotoWork, size: PrintSizeOption) => {
    const resolved = resolveTeeVariantSelection(work, undefined, size.label);
    const nextEntry: SavedDirectPreOrder = {
      productId: work.id,
      sizeLabel: resolved.activeSize?.label ?? size.label,
      ...(resolved.activeVariant
        ? { teeType: resolved.activeVariant.label }
        : {}),
      quantity: 1,
    };
    setLightboxState(null);
    setBagOpen(false);
    setToastMessage(null);
    writeDirectPreOrder(nextEntry);
    setDirectPreOrder(nextEntry);
    if (window.location.hash !== '#checkout') {
      window.history.pushState(
        { view: 'checkout' },
        '',
        `${window.location.pathname}${window.location.search}#checkout`
      );
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleUpdateDirectPreOrder = (patch: Partial<SavedDirectPreOrder>) => {
    setDirectPreOrder((prev) => {
      if (!prev) return prev;
      const next: SavedDirectPreOrder = { ...prev, ...patch };
      writeDirectPreOrder(next);
      return next;
    });
  };

  const handleExitDirectPreOrder = () => {
    clearDirectPreOrder();
    setDirectPreOrder(null);
    if (window.location.hash === '#checkout') {
      window.history.replaceState(
        {},
        '',
        `${window.location.pathname}${window.location.search}`
      );
    }
  };

  const handleAddToBag = (
    work: PhotoWork,
    size: PrintSizeOption,
    orderType: 'PURCHASE' | 'PRE-ORDER'
  ) => {
    setBagBannerDismissed(false);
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

  return (
    <div className="min-h-screen overflow-x-clip bg-[#090909] text-[#F5F5F5] selection:bg-[#F5F5F5] selection:text-[#090909]">
      {directPreOrder && directPreOrderWork ? (
        <DirectCheckoutPage
          work={directPreOrderWork}
          sizeLabel={directPreOrder.sizeLabel}
          teeType={directPreOrder.teeType}
          quantity={directPreOrder.quantity}
          whatsappNumber={storeData.whatsappNumber}
          qrisSettings={storeData.qrisSettings}
          shippingZones={storeData.shippingZones}
          resumableOrder={resumableOrder}
          onChangeVariant={(sizeLabel, teeType) =>
            handleUpdateDirectPreOrder({ sizeLabel, teeType })
          }
          onChangeQuantity={(quantity) =>
            handleUpdateDirectPreOrder({ quantity })
          }
          onBack={handleExitDirectPreOrder}
          onOpenOrderLookup={() => setOrderLookupOpen(true)}
          onResumeOrder={handleOpenResumableOrder}
          onOrderCreated={(order, contact) => {
            setActiveOrder(order);
            setOrderContact(contact);
            syncOrderPersistence(order, contact);
            handleExitDirectPreOrder();
          }}
        />
      ) : (
        <>
          <HeroSection
            heroMedia={storeData.heroMedia}
            onOpenOrderLookup={() => setOrderLookupOpen(true)}
          />

          <OnSaleSection
            works={storeData.products}
            selectedWork={selectedEditionWork}
            onSelectWork={(work) => setSelectedEditionWorkId(work.id)}
            onAddToBag={handleAddToBag}
            onStartPreOrder={handleStartPreOrder}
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

          {!popupDismissed &&
            !activeOrder &&
            !resumableOrder &&
            (bagItems.length === 0 || bagBannerDismissed) && (
              <PromoPopup
                key={`${storeData.promoPopup.position}-${storeData.promoPopup.targetWorkId}-${normalizePromoAutoHideSeconds(storeData.promoPopup.autoHideSeconds)}`}
                config={storeData.promoPopup}
                products={storeData.products}
                onNavigateToEdition={handleNavigateFromPopup}
                onDismiss={() => setPopupDismissed(true)}
              />
            )}
        </>
      )}

      {!directPreOrderWork && (() => {
        if (activeOrder || bagOpen || toastMessage) return null;

        const barConfig = resumableOrder
          ? {
              ariaLabel: 'Pengingat pesanan aktif',
              borderClass: 'border-[#234B8A]',
              kickerClass: 'text-[#5C85C7]',
              kicker:
                resumableOrder.status === 'PENDING_PAYMENT' ||
                resumableOrder.status === 'REJECTED'
                  ? `TAGIHAN AKTIF · ${resumableOrder.orderCode}`
                  : `STATUS PO · ${resumableOrder.orderCode}`,
              subtitle: `${ORDER_STATUS_META[resumableOrder.status].shortLabel} · ${formatPriceIdr(resumableOrder.totalIdr)}`,
              actionLabel: 'LANJUTKAN',
              actionClass:
                'bg-[#234B8A] hover:bg-[#1B3A6D] border border-[#5C85C7] text-[#F5F5F5]',
              onAction: handleOpenResumableOrder,
              dismissAriaLabel: 'Tutup pengingat pesanan',
              onDismiss: handleDismissResumableOrder,
            }
          : bagItems.length > 0 && !bagBannerDismissed
            ? {
                ariaLabel: 'Pengingat tas belanja',
                borderClass: 'border-[#3A3A3A]',
                kickerClass: 'text-[#F5F5F5]',
                kicker: `TAS TERSIMPAN · ${bagItems.reduce((sum, item) => sum + item.quantity, 0)} ITEM`,
                subtitle: 'Draf pesanan siap dilanjutkan',
                actionLabel: 'BUKA BAG',
                actionClass: 'bg-[#F5F5F5] hover:bg-[#D4D4D4] text-[#090909]',
                onAction: () => setBagOpen(true),
                dismissAriaLabel: 'Tutup pengingat tas',
                onDismiss: () => setBagBannerDismissed(true),
              }
            : null;

        if (!barConfig) return null;

        return (
          <div
            role="region"
            aria-label={barConfig.ariaLabel}
            className={`fixed bottom-4 inset-x-4 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:min-w-[460px] sm:max-w-[540px] z-40 bg-[#090909] border ${barConfig.borderClass} shadow-[0_12px_36px_rgba(0,0,0,0.75)] px-4 py-3 grid grid-cols-[minmax(0,1fr)_auto] sm:flex sm:items-center sm:justify-between gap-x-3 gap-y-2.5`}
          >
            <div className="min-w-0 flex flex-col gap-0.5 sm:flex-1">
              <span
                className={`font-mono text-[10px] leading-[14px] tracking-[0.7px] uppercase ${barConfig.kickerClass} truncate`}
              >
                {barConfig.kicker}
              </span>
              <span className="font-mono text-[11px] leading-[15px] tracking-[0.3px] uppercase text-[#E5E5E5] truncate">
                {barConfig.subtitle}
              </span>
            </div>
            <button
              type="button"
              onClick={barConfig.onDismiss}
              aria-label={barConfig.dismissAriaLabel}
              className="sm:order-3 min-w-[44px] min-h-[44px] inline-flex items-center justify-center border border-[#2A2A2A] hover:border-[#F5F5F5] text-[#A3A3A3] hover:text-[#F5F5F5] transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={barConfig.onAction}
              className={`col-span-2 sm:col-span-1 sm:order-2 min-h-[44px] px-4 ${barConfig.actionClass} font-mono text-[11px] uppercase tracking-[0.6px] transition-colors cursor-pointer whitespace-nowrap shrink-0`}
            >
              {barConfig.actionLabel}
            </button>
          </div>
        );
      })()}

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
        allWorks={storeData.products}
        onClose={() => setLightboxState(null)}
        onNavigate={(work) =>
          setLightboxState((prev) => ({
            work,
            initialView: prev?.initialView ?? 'edition',
          }))
        }
        onSelectForEdition={scrollToEditionWithWork}
        onAddToBag={handleAddToBag}
        onStartPreOrder={handleStartPreOrder}
      />

      <BagDrawer
        isOpen={bagOpen}
        items={bagItems}
        orderEmail={storeData.orderEmail}
        whatsappNumber={storeData.whatsappNumber}
        qrisSettings={storeData.qrisSettings}
        shippingZones={storeData.shippingZones}
        resumableOrder={resumableOrder}
        onResumeOrder={handleOpenResumableOrder}
        onClose={() => setBagOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearBag={() => setBagItems([])}
        onOrderCreated={(order, contact) => {
          setActiveOrder(order);
          setOrderContact(contact);
          syncOrderPersistence(order, contact);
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
          syncOrderPersistence(updatedOrder, contact);
        }}
        onClose={() => setActiveOrder(null)}
      />

      <OrderLookupModal
        isOpen={orderLookupOpen}
        initialOrderCode={
          activeOrder?.orderCode ??
          resumableOrder?.orderCode ??
          urlOrderCodePrefill ??
          undefined
        }
        initialContact={orderContact}
        onOrderFound={(foundOrder, contact) => {
          setOrderLookupOpen(false);
          setActiveOrder(foundOrder);
          setOrderContact(contact);
          syncOrderPersistence(foundOrder, contact);
        }}
        onClose={() => setOrderLookupOpen(false)}
      />
    </div>
  );
}
