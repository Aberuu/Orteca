import {
  ChangeEvent,
  FormEvent,
  ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DEFAULT_GARMENT_SIZES,
  DEFAULT_PROMO_AUTO_HIDE_SECONDS,
  DEFAULT_WHATSAPP_NUMBER,
  HeroMediaConfig,
  ImageCrop,
  MAX_PROMO_AUTO_HIDE_SECONDS,
  MIN_LIGHTBOX_CAROUSEL_SLIDES,
  MIN_PROMO_AUTO_HIDE_SECONDS,
  PhotoWork,
  PrintSizeOption,
  ProductSaleStatus,
  SERIES_WORKS,
  StoreData,
  formatIdrNumber,
  formatPriceIdr,
  getLowestPriceIdr,
  getOptionPriceIdr,
  normalizePromoAutoHideSeconds,
  parseIdrDigits,
  syncArticle4TeeVariants,
} from '../data/portfolio';
import {
  DEFAULT_QRIS_SETTINGS,
  DEFAULT_SHIPPING_ZONES,
  QrisSettings,
  ShippingZoneOption,
} from '../data/orders';
import {
  checkAdminSession,
  fetchAdminOrders,
  loginAdmin,
  logoutAdmin,
  onAdminSessionExpired,
  resetStoreData,
  saveStoreData,
  uploadImageFile,
} from '../lib/storeApi';
import { AdminOrdersTab } from './AdminOrdersTab';
import { EditorialImage } from './EditorialImage';
import { PhotoCropEditor } from './PhotoCropEditor';
import { QrisPlaceholderGraphic } from './QrisPlaceholderGraphic';

interface AdminPanelProps {
  storeData: StoreData;
  onStoreUpdated: (next: StoreData) => void;
  onExitAdmin: () => void;
}

type AdminTab = 'products' | 'hero' | 'popup' | 'orders';

const SESSION_WARNING_THRESHOLD_MS = 5 * 60 * 1000;
const DEFAULT_MAX_SESSION_MINUTES = 45;

function formatSessionCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

const STATUS_OPTIONS: { value: ProductSaleStatus; label: string }[] = [
  { value: 'BOTH', label: 'Ready & Pre-Order (ORDER NOW + PRE-ORDER)' },
  { value: 'ON_SALE', label: 'Ready Stock (ORDER NOW saja)' },
  { value: 'PRE_ORDER', label: 'Pre-Order Saja (PRE-ORDER saja)' },
  { value: 'SOLD_OUT', label: 'Habis / Sold Out (Arsip)' },
];

const HERO_SLOT_DEFS: {
  keyPrefix: 'profile' | 'rightCard' | 'leftPortrait';
  heading: string;
  helper: string;
  imageField: 'profileImage' | 'rightCardImage' | 'leftPortraitImage';
  titleField: 'profileTitle' | 'rightCardTitle' | 'leftPortraitTitle';
  altField: 'profileAlt' | 'rightCardAlt' | 'leftPortraitAlt';
  cropField: 'profileCrop' | 'rightCardCrop' | 'leftPortraitCrop';
}[] = [
  {
    keyPrefix: 'leftPortrait',
    heading: 'Hero Kanan Utama (Frame Tinggi)',
    helper: 'Foto potret tinggi pada kolom kanan bagian Hero (Section 1).',
    imageField: 'leftPortraitImage',
    titleField: 'leftPortraitTitle',
    altField: 'leftPortraitAlt',
    cropField: 'leftPortraitCrop',
  },
  {
    keyPrefix: 'rightCard',
    heading: 'Hero Tengah Utama (Frame Tinggi)',
    helper: 'Foto potret tinggi pada kolom tengah bagian Hero (Section 1).',
    imageField: 'rightCardImage',
    titleField: 'rightCardTitle',
    altField: 'rightCardAlt',
    cropField: 'rightCardCrop',
  },
  {
    keyPrefix: 'profile',
    heading: 'Hero Kiri Inset (Dekat Headline)',
    helper: 'Foto rasio 3:4 kecil di sebelah headline CREATIVITY HAS NO LIMIT.',
    imageField: 'profileImage',
    titleField: 'profileTitle',
    altField: 'profileAlt',
    cropField: 'profileCrop',
  },
];

interface IdrCurrencyInputProps {
  id?: string;
  value: number;
  ariaLabel?: string;
  onChange: (nextValue: number) => void;
}

function IdrCurrencyInput({
  id,
  value,
  ariaLabel,
  onChange,
}: IdrCurrencyInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const formatted = formatIdrNumber(value);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const caret = e.target.selectionStart ?? raw.length;
    const digitsBeforeCaret = raw.slice(0, caret).replace(/\D/g, '').length;
    const nextNumber = parseIdrDigits(raw);
    const nextFormatted = formatIdrNumber(nextNumber);

    onChange(nextNumber);

    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el || document.activeElement !== el) return;
      if (nextNumber === 0) {
        el.setSelectionRange(nextFormatted.length, nextFormatted.length);
        return;
      }
      let digitsSeen = 0;
      let nextPos = nextFormatted.length;
      for (let i = 0; i < nextFormatted.length; i += 1) {
        if (/\d/.test(nextFormatted[i])) {
          digitsSeen += 1;
        }
        if (digitsSeen >= digitsBeforeCaret) {
          nextPos = digitsBeforeCaret === 0 ? 0 : i + 1;
          break;
        }
      }
      el.setSelectionRange(nextPos, nextPos);
    });
  };

  return (
    <input
      ref={inputRef}
      id={id}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={formatted}
      onChange={handleChange}
      aria-label={ariaLabel}
      className="w-full min-h-[44px] bg-[#101010] border border-[#3A3A3A] px-3 py-2 font-mono tabular-nums text-[16px] sm:text-[13px] text-[#F5F5F5] focus:border-[#F5F5F5] focus:outline-none"
    />
  );
}

interface ImageUploadFieldProps {
  label: string;
  helper?: string;
  value: string;
  previewSrc?: string;
  placeholder?: string;
  fallbackTitle: string;
  statusBadge?: { label: string; active: boolean };
  headerAction?: ReactNode;
  onChange: (nextUrl: string) => void;
  onUploaded?: (nextUrl: string) => void;
}

function ImageUploadField({
  label,
  helper,
  value,
  previewSrc,
  placeholder = '/src/assets/images/... atau https://...',
  fallbackTitle,
  statusBadge,
  headerAction,
  onChange,
  onUploaded,
}: ImageUploadFieldProps) {
  const inputId = useId();
  const fileId = useId();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);
    setIsUploading(true);
    try {
      const uploadedUrl = await uploadImageFile(file);
      onChange(uploadedUrl);
      onUploaded?.(uploadedUrl);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Gagal mengunggah gambar.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="border border-[#242424] bg-[#090909] p-3.5 flex flex-col justify-between gap-3 h-full">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <label
            htmlFor={inputId}
            className="block font-mono text-[11px] uppercase tracking-[0.4px] text-[#F5F5F5]"
          >
            {label}
          </label>
          {helper && (
            <p className="text-[12px] leading-[17px] text-[#A3A3A3] mt-0.5">
              {helper}
            </p>
          )}
        </div>
        {statusBadge && (
          <span
            className={`px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.4px] border shrink-0 ${
              statusBadge.active
                ? 'border-[#5C85C7] bg-[#142238] text-[#F5F5F5]'
                : 'border-[#2C2C2C] bg-[#101010] text-[#C4C4C4]'
            }`}
          >
            {statusBadge.label}
          </span>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-start">
        <EditorialImage
          src={previewSrc ?? value}
          alt={fallbackTitle}
          fallbackTitle={fallbackTitle}
          className="w-24 h-28 object-cover shrink-0 border border-[#242424]"
        />
        <div className="flex-1 w-full flex flex-col gap-2.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor={fileId}
              className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 border border-[#F5F5F5] text-[11px] font-mono uppercase tracking-[0.4px] transition-colors duration-150 ${
                isUploading
                  ? 'opacity-60 cursor-wait bg-[#141414] text-[#A3A3A3]'
                  : 'bg-[#F5F5F5] text-[#090909] hover:bg-[#D4D4D4] cursor-pointer'
              }`}
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isUploading ? 'MENGUNGGAH...' : 'UPLOAD FOTO'}</span>
            </label>
            <input
              id={fileId}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={isUploading}
              onChange={handleFileChange}
              className="sr-only"
            />
            {headerAction}
          </div>

          <input
            id={inputId}
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full min-h-[44px] bg-[#101010] border border-[#3A3A3A] px-3 py-2 font-mono text-[16px] sm:text-[11px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none"
          />

          {uploadError && (
            <p role="alert" className="text-[12px] text-[#FFB4AB]">
              {uploadError}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

interface TextFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  multiline = false,
}: TextFieldProps) {
  const id = useId();
  const baseClass =
    'w-full bg-[#101010] border border-[#3A3A3A] px-3 py-2 text-[13px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none';

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#B8B8B8]"
      >
        {label}
      </label>
      {multiline ? (
        <textarea
          id={id}
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={baseClass}
        />
      ) : (
        <input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`${baseClass} min-h-[44px]`}
        />
      )}
    </div>
  );
}

function createNewProduct(existingCount: number): PhotoWork {
  const nextNum = String(existingCount + 1).padStart(2, '0');
  const uniqueSuffix = Date.now().toString(36).slice(-4);
  return {
    id: `article-${nextNum}-${uniqueSuffix}`,
    indexNumber: nextNum,
    seriesLabel: `ARTICLE ${nextNum}`,
    seriesTitle: `NEW ARTICLE ${nextNum}`,
    printTitle: `UNTITLED GARMENT ${nextNum}`,
    editionNumber: `ARTICLE ${nextNum}`,
    year: `©${new Date().getFullYear()}`,
    location: 'Pre-Order Based',
    image: SERIES_WORKS[3]?.image || '/src/assets/images/edition_onsale_img0450.jpg',
    alt: `Article ${nextNum}: Orteca Company lookbook apparel`,
    cameraSpecs: "Cotton combed 24's · Plastisol screen print",
    paperStock: 'Oversized garment silhouette crafted for everyday comfort.',
    curatorialNote:
      'Creativity has no limit. Pre-order release by Orteca Company.',
    status: 'PRE_ORDER',
    sizes: DEFAULT_GARMENT_SIZES.map((item) => ({ ...item })),
  };
}

export function AdminPanel({
  storeData,
  onStoreUpdated,
  onExitAdmin,
}: AdminPanelProps) {
  const [authChecking, setAuthChecking] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [sessionExpiresAt, setSessionExpiresAt] = useState<number | null>(null);
  const [sessionTtlMinutes, setSessionTtlMinutes] = useState<number>(
    DEFAULT_MAX_SESSION_MINUTES
  );
  const [remainingMs, setRemainingMs] = useState<number>(0);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState<
    string | null
  >(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [draft, setDraft] = useState<StoreData>(storeData);
  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [cropMode, setCropMode] = useState<'edition' | 'gallery'>('edition');
  const [selectedProductId, setSelectedProductId] = useState<string>(
    storeData.products[0]?.id ?? ''
  );
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);

  const lockExpiredSession = useCallback(
    (reason?: string) => {
      setAuthenticated(false);
      setSessionExpiresAt(null);
      setRemainingMs(0);
      setPendingOrdersCount(0);
      setConfirmReset(false);
      setIsDirty(false);
      setDraft(storeData);
      setFeedback(null);
      setSessionExpiredNotice(
        reason ||
          `Sesi admin berakhir setelah batas maksimal ${sessionTtlMinutes} menit. Silakan login kembali.`
      );
    },
    [sessionTtlMinutes, storeData]
  );

  useEffect(() => {
    let cancelled = false;
    checkAdminSession()
      .then((status) => {
        if (cancelled) return;
        const mins = Math.max(1, Math.round(status.ttlSeconds / 60));
        setSessionTtlMinutes(mins);
        setAuthenticated(status.authenticated);
        setSessionExpiresAt(status.expiresAt);
        setRemainingMs(
          status.authenticated && status.expiresAt
            ? Math.max(0, status.expiresAt - Date.now())
            : 0
        );
        setAuthChecking(false);
      })
      .catch(() => {
        if (!cancelled) {
          setAuthenticated(false);
          setSessionExpiresAt(null);
          setRemainingMs(0);
          setAuthChecking(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return onAdminSessionExpired((message) => {
      lockExpiredSession(message);
    });
  }, [lockExpiredSession]);

  useEffect(() => {
    if (!authenticated || sessionExpiresAt === null) return;

    const tick = () => {
      const left = sessionExpiresAt - Date.now();
      if (left <= 0) {
        void logoutAdmin().catch(() => {});
        lockExpiredSession(
          `Sesi admin berakhir setelah batas maksimal ${sessionTtlMinutes} menit. Silakan login kembali.`
        );
        return;
      }
      setRemainingMs(left);
    };

    tick();
    const timerId = window.setInterval(tick, 500);

    const syncWithServer = () => {
      if (document.visibilityState === 'hidden') return;
      checkAdminSession()
        .then((status) => {
          if (!status.authenticated) {
            lockExpiredSession(
              `Sesi admin berakhir setelah batas maksimal ${sessionTtlMinutes} menit. Silakan login kembali.`
            );
            return;
          }
          if (status.expiresAt !== null) {
            setSessionExpiresAt(status.expiresAt);
            setRemainingMs(Math.max(0, status.expiresAt - Date.now()));
          }
        })
        .catch(() => {});
    };

    document.addEventListener('visibilitychange', syncWithServer);
    window.addEventListener('focus', syncWithServer);

    return () => {
      window.clearInterval(timerId);
      document.removeEventListener('visibilitychange', syncWithServer);
      window.removeEventListener('focus', syncWithServer);
    };
  }, [authenticated, sessionExpiresAt, sessionTtlMinutes, lockExpiredSession]);

  useEffect(() => {
    if (!authenticated) {
      setPendingOrdersCount(0);
      return;
    }
    let cancelled = false;
    fetchAdminOrders('WAITING_VERIFICATION')
      .then((res) => {
        if (!cancelled) {
          setPendingOrdersCount(
            res.counts?.WAITING_VERIFICATION ?? res.orders.length
          );
        }
      })
      .catch(() => {
        // Errors are surfaced explicitly when opening Tab 04
      });
    return () => {
      cancelled = true;
    };
  }, [authenticated]);

  useEffect(() => {
    if (!isDirty) {
      setDraft(storeData);
    }
  }, [storeData, isDirty]);

  const updateDraft = (updater: (prev: StoreData) => StoreData) => {
    setDraft((prev) => updater(prev));
    setIsDirty(true);
    setFeedback(null);
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!passwordInput.trim() || isLoggingIn) return;
    setLoginError(null);
    setSessionExpiredNotice(null);
    setIsLoggingIn(true);
    try {
      const status = await loginAdmin(passwordInput);
      const mins = Math.max(1, Math.round(status.ttlSeconds / 60));
      setSessionTtlMinutes(mins);
      setAuthenticated(true);
      setSessionExpiresAt(status.expiresAt);
      setRemainingMs(
        status.expiresAt ? Math.max(0, status.expiresAt - Date.now()) : 0
      );
      setFeedback(null);
      setPasswordInput('');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login gagal.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logoutAdmin();
    setAuthenticated(false);
    setSessionExpiresAt(null);
    setRemainingMs(0);
    setSessionExpiredNotice(null);
    setFeedback(null);
  };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setFeedback(null);
    try {
      const saved = await saveStoreData(draft);
      setDraft(saved);
      setIsDirty(false);
      onStoreUpdated(saved);
      setFeedback({
        type: 'success',
        text: 'Perubahan tersimpan permanen dan langsung aktif di website.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal menyimpan perubahan ke server.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    setIsSaving(true);
    setFeedback(null);
    try {
      const resetData = await resetStoreData();
      setDraft(resetData);
      setSelectedProductId(resetData.products[0]?.id ?? '');
      setIsDirty(false);
      setConfirmReset(false);
      onStoreUpdated(resetData);
      setFeedback({
        type: 'success',
        text: 'Katalog berhasil dikembalikan ke pengaturan default.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mereset katalog.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#090909] text-[#F5F5F5] flex items-center justify-center p-6">
        <span className="font-mono text-[12px] uppercase tracking-[0.6px] text-[#A3A3A3]">
          MEMERIKSA SESI ADMIN...
        </span>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#090909] text-[#F5F5F5] flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md border border-[#242424] bg-[#101010] p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex items-center justify-between gap-4 border-b border-[#242424] pb-4">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.6px] text-[#5C85C7] block">
                STUDIO MANAGEMENT
              </span>
              <h1 className="text-[22px] font-light uppercase tracking-[-0.02em] text-[#F5F5F5] mt-1">
                ADMIN LOGIN
              </h1>
            </div>
            <button
              type="button"
              onClick={onExitAdmin}
              className="min-h-[44px] inline-flex items-center gap-1.5 border border-[#3A3A3A] px-3 py-2 font-mono text-[11px] uppercase text-[#F5F5F5] hover:border-[#F5F5F5] transition-colors duration-150"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>WEB</span>
            </button>
          </div>

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            {sessionExpiredNotice && (
              <p
                role="status"
                className="border border-[#FFB4AB]/60 bg-[#240B0D] px-3 py-2 text-[12px] leading-[18px] text-[#FFB4AB]"
              >
                {sessionExpiredNotice}
              </p>
            )}

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="admin-password"
                className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#B8B8B8]"
              >
                PASSWORD ADMIN
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoFocus
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="Masukkan password admin"
                className="w-full min-h-[44px] bg-[#090909] border border-[#3A3A3A] px-3 py-2 text-[16px] sm:text-[13px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/70 focus:border-[#F5F5F5] focus:outline-none"
              />
            </div>

            {loginError && (
              <p
                role="alert"
                className="border border-[#234B8A] bg-[#090909] px-3 py-2 text-[12px] text-[#FFB4AB]"
              >
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full min-h-[44px] bg-[#F5F5F5] text-[#090909] px-5 py-2.5 text-[12px] uppercase tracking-[0.8px] hover:bg-[#D4D4D4] transition-colors duration-150 disabled:opacity-60"
            >
              {isLoggingIn ? 'MEMVERIFIKASI...' : 'MASUK PANEL ADMIN'}
            </button>

            <p className="text-[11px] leading-[17px] text-[#A3A3A3]">
              Batas sesi login admin maksimal {sessionTtlMinutes} menit per sesi. Atur password kustom lewat variabel{' '}
              <code className="font-mono text-[#F5F5F5]">ADMIN_PASSWORD</code> di{' '}
              <code className="font-mono text-[#F5F5F5]">.env.local</code>.
            </p>
          </form>
        </div>
      </div>
    );
  }

  const activeProductIndex = Math.max(
    0,
    draft.products.findIndex((p) => p.id === selectedProductId)
  );
  const selectedProduct = draft.products[activeProductIndex] ?? null;

  const updateProduct = (
    productId: string,
    updater: (work: PhotoWork) => PhotoWork
  ) => {
    updateDraft((prev) => ({
      ...prev,
      products: prev.products.map((item) =>
        item.id === productId ? updater(item) : item
      ),
    }));
  };

  const handleAddProduct = () => {
    const newItem = createNewProduct(draft.products.length);
    updateDraft((prev) => ({
      ...prev,
      products: [...prev.products, newItem],
    }));
    setSelectedProductId(newItem.id);
    setActiveTab('products');
  };

  const handleDeleteProduct = (productId: string) => {
    if (draft.products.length <= 1) {
      setFeedback({
        type: 'error',
        text: 'Minimal harus ada 1 produk di katalog.',
      });
      return;
    }
    const nextProducts = draft.products.filter((item) => item.id !== productId);
    updateDraft((prev) => ({
      ...prev,
      products: nextProducts,
      promoPopup:
        prev.promoPopup.targetWorkId === productId
          ? { ...prev.promoPopup, targetWorkId: nextProducts[0]?.id ?? '' }
          : prev.promoPopup,
    }));
    setSelectedProductId(nextProducts[0]?.id ?? '');
  };

  const handleMoveProduct = (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= draft.products.length) return;
    updateDraft((prev) => {
      const next = [...prev.products];
      const [moved] = next.splice(index, 1);
      next.splice(targetIdx, 0, moved);
      return { ...prev, products: next };
    });
  };

  const applySyncedSizes = (
    work: PhotoWork,
    nextSizes: PrintSizeOption[]
  ): PhotoWork => ({
    ...work,
    sizes: nextSizes,
    ...(work.id === 'series-4' ||
    (Array.isArray(work.teeVariants) && work.teeVariants.length > 0)
      ? { teeVariants: syncArticle4TeeVariants(nextSizes) }
      : {}),
  });

  const updateSizeRow = (
    productId: string,
    sizeIdx: number,
    patch: Partial<PrintSizeOption>
  ) => {
    updateProduct(productId, (work) =>
      applySyncedSizes(
        work,
        work.sizes.map((s, i) => (i === sizeIdx ? { ...s, ...patch } : s))
      )
    );
  };

  const addSizeRow = (productId: string) => {
    updateProduct(productId, (work) =>
      applySyncedSizes(work, [
        ...work.sizes,
        {
          label: 'XXL',
          dimensionsCm: 'Size Chart di Highlight IG @orteca.company',
          priceGbp: 0,
          priceIdr: 0,
        },
      ])
    );
  };

  const removeSizeRow = (productId: string, sizeIdx: number) => {
    updateProduct(productId, (work) => {
      if (work.sizes.length <= 1) return work;
      return applySyncedSizes(
        work,
        work.sizes.filter((_, idx) => idx !== sizeIdx)
      );
    });
  };

  const activePromoCandidates = draft.products.filter(
    (p) => p.status !== 'SOLD_OUT'
  );
  const previewWork =
    activePromoCandidates.find((p) => p.id === draft.promoPopup.targetWorkId) ??
    activePromoCandidates[0];
  const previewMinPrice = previewWork
    ? getLowestPriceIdr(previewWork.sizes)
    : 0;

  const isSessionExpiringSoon =
    authenticated &&
    sessionExpiresAt !== null &&
    remainingMs > 0 &&
    remainingMs <= SESSION_WARNING_THRESHOLD_MS;

  return (
    <div className="min-h-screen bg-[#090909] text-[#F5F5F5]">
      <header className="sticky top-0 z-30 border-b border-[#242424] bg-[#090909] px-4 sm:px-8 py-4">
        <div className="max-w-screen-xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onExitAdmin}
              className="min-h-[44px] inline-flex items-center gap-2 border border-[#3A3A3A] px-3 py-2 font-mono text-[11px] uppercase text-[#F5F5F5] hover:border-[#F5F5F5] transition-colors duration-150"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>LIHAT WEBSITE</span>
            </button>
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#5C85C7] block">
                ORTECA COMPANY ARCHIVE
              </span>
              <h1 className="text-[18px] font-light uppercase tracking-[0.4px] text-[#F5F5F5]">
                PANEL ADMIN KATALOG &amp; PROMO
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {sessionExpiresAt !== null && (
              <span
                aria-live="off"
                data-testid="admin-session-timer"
                title={`Sesi berakhir pukul ${new Date(sessionExpiresAt).toLocaleTimeString('id-ID')}`}
                className={`min-h-[44px] inline-flex items-center px-3 font-mono text-[11px] uppercase tracking-[0.4px] tabular-nums border ${
                  isSessionExpiringSoon
                    ? 'border-[#FFB4AB]/70 bg-[#240B0D] text-[#FFB4AB]'
                    : 'border-[#2C2C2C] bg-[#101010] text-[#C4C4C4]'
                }`}
              >
                SESI {formatSessionCountdown(remainingMs)}
              </span>
            )}
            {isDirty && (
              <span className="font-mono text-[10px] uppercase tracking-[0.4px] text-[#5C85C7] border border-[#234B8A] px-2.5 py-2">
                BELUM DISIMPAN
              </span>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="min-h-[44px] inline-flex items-center gap-2 bg-[#F5F5F5] text-[#090909] px-5 py-2 text-[12px] uppercase tracking-[0.8px] hover:bg-[#D4D4D4] transition-colors duration-150 disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isSaving ? 'MENYIMPAN...' : 'SIMPAN PERUBAHAN'}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Logout admin"
              className="min-h-[44px] inline-flex items-center gap-1.5 border border-[#3A3A3A] px-3 py-2 font-mono text-[11px] uppercase text-[#A3A3A3] hover:text-[#F5F5F5] hover:border-[#F5F5F5] transition-colors duration-150"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>KELUAR</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-screen-xl mx-auto px-4 sm:px-8 py-6 flex flex-col gap-6">
        {isSessionExpiringSoon && (
          <div
            role="status"
            aria-live="polite"
            className="border border-[#FFB4AB]/60 bg-[#240B0D] px-4 py-3 text-[12px] sm:text-[13px] text-[#FFB4AB] flex flex-wrap items-center justify-between gap-3"
          >
            <span>
              Sesi admin tersisa{' '}
              <strong className="font-mono tabular-nums text-[#F5F5F5]">
                {formatSessionCountdown(remainingMs)}
              </strong>{' '}
              (batas maksimal {sessionTtlMinutes} menit). Simpan perubahan Anda sebelum keluar otomatis.
            </span>
            {isDirty && (
              <button
                type="button"
                onClick={handleSave}
                disabled={isSaving}
                className="min-h-[44px] px-3 border border-[#FFB4AB] text-[#F5F5F5] font-mono text-[11px] uppercase hover:bg-[#3A1418] transition-colors"
              >
                {isSaving ? 'MENYIMPAN...' : 'SIMPAN SEKARANG'}
              </button>
            )}
          </div>
        )}
        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className={`border px-4 py-3 text-[13px] flex items-center justify-between gap-4 ${
              feedback.type === 'success'
                ? 'border-[#F5F5F5] bg-[#141414] text-[#F5F5F5]'
                : 'border-[#234B8A] bg-[#141414] text-[#FFB4AB]'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={onExitAdmin}
              className="font-mono text-[11px] uppercase underline text-[#5C85C7] whitespace-nowrap"
            >
              BUKA STOREFRONT
            </button>
          </div>
        )}

        <div
          role="tablist"
          aria-label="Menu pengaturan admin"
          className="flex flex-wrap border-b border-[#242424] gap-2"
        >
          {(
            [
              { id: 'products', label: '01 KATALOG, FOTO SEC 2 & 3, HARGA' },
              { id: 'hero', label: '02 FOTO HERO (SECTION 1)' },
              { id: 'popup', label: '03 POP-UP NOTIFIKASI & TOKO' },
              {
                id: 'orders',
                label:
                  pendingOrdersCount > 0
                    ? `04 PESANAN & VALIDASI (${pendingOrdersCount})`
                    : '04 PESANAN & VALIDASI',
              },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.5px] border-b-2 transition-colors duration-150 ${
                  active
                    ? 'border-[#234B8A] text-[#F5F5F5] bg-[#141414]'
                    : 'border-transparent text-[#A3A3A3] hover:text-[#F5F5F5]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'products' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 border border-[#242424] bg-[#101010] p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#242424]">
                <span className="font-mono text-[11px] uppercase text-[#A3A3A3]">
                  DAFTAR PRODUK ({draft.products.length})
                </span>
                <button
                  type="button"
                  onClick={handleAddProduct}
                  className="min-h-[44px] inline-flex items-center gap-1.5 bg-[#F5F5F5] text-[#090909] px-3 py-2 font-mono text-[11px] uppercase hover:bg-[#D4D4D4] transition-colors duration-150"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>TAMBAH PRODUK</span>
                </button>
              </div>

              <div className="flex flex-col gap-2">
                {draft.products.map((product, index) => {
                  const isSelected = product.id === selectedProduct?.id;
                  const minPrice = getLowestPriceIdr(product.sizes);
                  const minPriceLabel = formatPriceIdr(
                    minPrice,
                    product.status === 'SOLD_OUT' ? 'ARCHIVE' : 'KONFIRMASI WA'
                  );
                  return (
                    <div
                      key={product.id}
                      className={`border transition-colors duration-150 ${
                        isSelected
                          ? 'border-[#234B8A] bg-[#141414]'
                          : 'border-[#242424] bg-[#090909]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedProductId(product.id)}
                        className="w-full p-3 flex items-center gap-3 text-left"
                      >
                        <EditorialImage
                          src={product.image}
                          alt={product.alt}
                          fallbackTitle={product.printTitle}
                          className="w-12 h-14 object-cover shrink-0 border border-[#242424]"
                        />
                        <div className="min-w-0 flex-1">
                          <span className="font-mono text-[10px] uppercase text-[#5C85C7] block">
                            {product.indexNumber} {product.seriesTitle} · {product.status}
                          </span>
                          <span className="text-[13px] uppercase text-[#F5F5F5] block truncate">
                            {product.printTitle}
                          </span>
                          <span className="font-mono text-[11px] text-[#A3A3A3]">
                            {minPrice > 0 ? `MULAI ${minPriceLabel}` : minPriceLabel} ·{' '}
                            {product.sizes.length} UKURAN
                          </span>
                        </div>
                      </button>
                      <div className="flex items-center justify-between border-t border-[#242424] px-2 py-1">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => handleMoveProduct(index, -1)}
                            aria-label={`Naikkan ${product.printTitle}`}
                            className="p-2 text-[#A3A3A3] hover:text-[#F5F5F5] disabled:opacity-30"
                          >
                            <ChevronUp className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={index === draft.products.length - 1}
                            onClick={() => handleMoveProduct(index, 1)}
                            aria-label={`Turunkan ${product.printTitle}`}
                            className="p-2 text-[#A3A3A3] hover:text-[#F5F5F5] disabled:opacity-30"
                          >
                            <ChevronDown className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(product.id)}
                          aria-label={`Hapus ${product.printTitle}`}
                          className="inline-flex items-center gap-1 px-2 py-1.5 font-mono text-[10px] uppercase text-[#A3A3A3] hover:text-[#FFB4AB]"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>HAPUS</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {selectedProduct ? (
              <div className="lg:col-span-8 border border-[#242424] bg-[#101010] p-5 sm:p-6 flex flex-col gap-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#242424] pb-4">
                  <div>
                    <span className="font-mono text-[10px] uppercase text-[#5C85C7]">
                      EDITING PRODUCT
                    </span>
                    <h2 className="text-[20px] font-light uppercase text-[#F5F5F5]">
                      {selectedProduct.printTitle}
                    </h2>
                  </div>

                  <div className="flex flex-col gap-1 min-w-[240px]">
                    <label
                      htmlFor="product-status-select"
                      className="font-mono text-[10px] uppercase text-[#B8B8B8]"
                    >
                      STATUS PENJUALAN
                    </label>
                    <select
                      id="product-status-select"
                      value={selectedProduct.status}
                      onChange={(e) =>
                        updateProduct(selectedProduct.id, (w) => ({
                          ...w,
                          status: e.target.value as ProductSaleStatus,
                        }))
                      }
                      className="min-h-[44px] bg-[#090909] border border-[#3A3A3A] px-3 py-2 text-[12px] text-[#F5F5F5] focus:border-[#F5F5F5] focus:outline-none"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {(() => {
                  const hasSeparateGalleryPhoto = Boolean(
                    selectedProduct.galleryImage?.trim() &&
                      selectedProduct.galleryImage.trim() !==
                        selectedProduct.image.trim()
                  );
                  const galleryPreviewSrc = selectedProduct.galleryImage?.trim()
                    ? selectedProduct.galleryImage
                    : selectedProduct.image;

                  return (
                    <div className="flex flex-col gap-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-mono text-[11px] uppercase tracking-[0.5px] text-[#F5F5F5]">
                          FOTO SECTION 2 (#EDITION / GAMBAR 1) &amp; SECTION 3 (#GALLERY / GAMBAR 2)
                        </h3>
                        <span
                          className={`px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.4px] border ${
                            hasSeparateGalleryPhoto
                              ? 'border-[#5C85C7] bg-[#142238] text-[#F5F5F5]'
                              : 'border-[#2C2C2C] bg-[#090909] text-[#A3A3A3]'
                          }`}
                        >
                          {hasSeparateGalleryPhoto
                            ? 'STATUS: 2 FOTO TERPISAH'
                            : 'STATUS: 1 FOTO BERSAMA'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 items-stretch">
                        <ImageUploadField
                          label="Foto Utama: Section 2 (#edition, Gambar 1)"
                          helper="Dipakai di Section 2 (#edition), Pop-up Promo, dan fallback default Section 3."
                          value={selectedProduct.image}
                          fallbackTitle={selectedProduct.printTitle}
                          statusBadge={{
                            label: 'SECTION 2 · EDITION',
                            active: true,
                          }}
                          onChange={(url) =>
                            updateProduct(selectedProduct.id, (w) => ({
                              ...w,
                              image: url,
                            }))
                          }
                          onUploaded={() => setCropMode('edition')}
                        />

                        <ImageUploadField
                          label="Foto Khusus: Section 3 (#gallery, Gambar 2)"
                          helper="Upload atau tempel URL foto berbeda khusus untuk kartu Section 3 (#gallery)."
                          value={selectedProduct.galleryImage ?? ''}
                          previewSrc={galleryPreviewSrc}
                          placeholder="Kosong = ikuti Foto Edition, atau upload / tempel URL foto Gallery"
                          fallbackTitle={selectedProduct.seriesTitle}
                          statusBadge={
                            hasSeparateGalleryPhoto
                              ? { label: 'FOTO TERPISAH AKTIF', active: true }
                              : { label: 'MENGIKUTI EDITION', active: false }
                          }
                          headerAction={
                            hasSeparateGalleryPhoto ? (
                              <button
                                type="button"
                                onClick={() =>
                                  updateProduct(selectedProduct.id, (w) => ({
                                    ...w,
                                    galleryImage: undefined,
                                  }))
                                }
                                className="min-h-[44px] px-3 border border-[#3A3A3A] bg-[#101010] font-mono text-[10px] uppercase text-[#C4C4C4] hover:border-[#F5F5F5] hover:text-[#F5F5F5] transition-colors whitespace-nowrap"
                              >
                                SAMAKAN DENGAN EDITION
                              </button>
                            ) : undefined
                          }
                          onChange={(url) =>
                            updateProduct(selectedProduct.id, (w) => ({
                              ...w,
                              galleryImage: url.trim() ? url : undefined,
                            }))
                          }
                          onUploaded={() => setCropMode('gallery')}
                        />
                      </div>

                      <div className="border border-[#242424] bg-[#090909] p-4 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h4 className="font-mono text-[11px] uppercase tracking-[0.5px] text-[#F5F5F5]">
                          ATUR CROP &amp; POSISI FOTO (PREVIEW 1:1 WEBSITE)
                        </h4>
                        <p className="text-[12px] text-[#A3A3A3] mt-0.5">
                          Geser langsung foto atau atur Zoom agar tampilan pas di website untuk Section Edition (Gambar 1) dan Galeri 4 Kolom (Gambar 2).
                        </p>
                      </div>

                      <div
                        role="tablist"
                        aria-label="Pilih preview crop section website"
                        className="flex flex-wrap items-center gap-2"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={cropMode === 'edition'}
                          onClick={() => setCropMode('edition')}
                          className={`min-h-[44px] px-3 border font-mono text-[10px] uppercase tracking-[0.4px] transition-colors ${
                            cropMode === 'edition'
                              ? 'border-[#5C85C7] bg-[#234B8A] text-[#F5F5F5]'
                              : 'border-[#262626] bg-[#121212] text-[#A3A3A3] hover:text-[#F5F5F5]'
                          }`}
                        >
                          GAMBAR 1: SECTION EDITION
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={cropMode === 'gallery'}
                          onClick={() => setCropMode('gallery')}
                          className={`min-h-[44px] px-3 border font-mono text-[10px] uppercase tracking-[0.4px] transition-colors ${
                            cropMode === 'gallery'
                              ? 'border-[#5C85C7] bg-[#234B8A] text-[#F5F5F5]'
                              : 'border-[#262626] bg-[#121212] text-[#A3A3A3] hover:text-[#F5F5F5]'
                          }`}
                        >
                          GAMBAR 2: SECTION GALLERY (4 KOLOM)
                        </button>
                      </div>
                    </div>

                    <PhotoCropEditor
                      mode={cropMode}
                      imageSrc={
                        cropMode === 'edition'
                          ? selectedProduct.image
                          : selectedProduct.galleryImage || selectedProduct.image
                      }
                      imageAlt={selectedProduct.alt}
                      fallbackTitle={
                        cropMode === 'edition'
                          ? selectedProduct.printTitle
                          : selectedProduct.seriesTitle
                      }
                      crop={
                        cropMode === 'edition'
                          ? selectedProduct.editionCrop
                          : selectedProduct.galleryCrop
                      }
                      product={selectedProduct}
                      siblingProducts={draft.products}
                      onChange={(nextCrop: ImageCrop) =>
                        updateProduct(selectedProduct.id, (w) => ({
                          ...w,
                          ...(cropMode === 'edition'
                            ? { editionCrop: nextCrop }
                            : { galleryCrop: nextCrop }),
                        }))
                      }
                    />
                  </div>
                </div>
                  );
                })()}

                {(() => {
                  const MAX_CAROUSEL_SLOTS = 12;
                  const carouselList = Array.isArray(selectedProduct.carouselImages)
                    ? selectedProduct.carouselImages
                    : [];
                  const effectiveTotal = new Set(
                    [
                      selectedProduct.galleryImage || selectedProduct.image,
                      selectedProduct.image,
                      ...carouselList,
                    ]
                      .map((url) => url.trim())
                      .filter(Boolean)
                  ).size;

                  const updateCarouselSlot = (slotIndex: number, nextUrl: string) => {
                    updateProduct(selectedProduct.id, (w) => {
                      const current = Array.isArray(w.carouselImages)
                        ? [...w.carouselImages]
                        : [];
                      current[slotIndex] = nextUrl;
                      return { ...w, carouselImages: current };
                    });
                  };

                  const removeCarouselSlot = (slotIndex: number) => {
                    updateProduct(selectedProduct.id, (w) => {
                      const current = Array.isArray(w.carouselImages)
                        ? [...w.carouselImages]
                        : [];
                      current.splice(slotIndex, 1);
                      return { ...w, carouselImages: current };
                    });
                  };

                  const addCarouselSlot = () => {
                    updateProduct(selectedProduct.id, (w) => {
                      const current = Array.isArray(w.carouselImages)
                        ? [...w.carouselImages]
                        : [];
                      if (current.length >= MAX_CAROUSEL_SLOTS) return w;
                      return { ...w, carouselImages: [...current, ''] };
                    });
                  };

                  return (
                    <div
                      data-testid="admin-carousel-manager"
                      className="border border-[#242424] bg-[#090909] p-4 flex flex-col gap-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-mono text-[11px] uppercase tracking-[0.5px] text-[#F5F5F5]">
                              FOTO CAROUSEL LIGHTBOX (VERTICAL 3:2 · MIN. {MIN_LIGHTBOX_CAROUSEL_SLIDES} FOTO)
                            </h4>
                            <span
                              data-testid="admin-carousel-count-badge"
                              className={`px-2 py-0.5 border font-mono text-[10px] uppercase tracking-[0.4px] ${
                                effectiveTotal >= MIN_LIGHTBOX_CAROUSEL_SLIDES
                                  ? 'border-[#5C85C7] bg-[#234B8A] text-[#F5F5F5]'
                                  : 'border-[#3A3A3A] bg-[#141414] text-[#D4D4D4]'
                              }`}
                            >
                              {carouselList.length} / {MIN_LIGHTBOX_CAROUSEL_SLIDES}+ FOTO ({effectiveTotal} SLIDE AKTIF)
                            </span>
                          </div>
                          <p className="text-[12px] text-[#A3A3A3] mt-0.5">
                            Foto vertikal rasio 2:3 untuk card carousel di Lightbox. Jika total foto di bawah {MIN_LIGHTBOX_CAROUSEL_SLIDES}, carousel melengkapi slot otomatis agar looping tetap halus.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={addCarouselSlot}
                          disabled={carouselList.length >= MAX_CAROUSEL_SLOTS}
                          className="min-h-[44px] inline-flex items-center gap-2 px-3 border border-[#5C85C7] bg-[#234B8A] hover:bg-[#1B3A6B] disabled:opacity-45 disabled:cursor-not-allowed font-mono text-[11px] uppercase tracking-[0.5px] text-[#F5F5F5] transition-colors shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>TAMBAH FOTO CAROUSEL</span>
                        </button>
                      </div>

                      {carouselList.length === 0 ? (
                        <p className="font-mono text-[11px] text-[#A3A3A3] border border-dashed border-[#2A2A2A] bg-[#111111] px-3 py-4">
                          Belum ada foto carousel tambahan. Klik &ldquo;TAMBAH FOTO CAROUSEL&rdquo; untuk menambahkan foto vertikal 2:3.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                          {carouselList.map((carouselUrl, slotIdx) => (
                            <ImageUploadField
                              key={`carousel-${selectedProduct.id}-${slotIdx}`}
                              label={`CAROUSEL SLOT ${String(slotIdx + 1).padStart(2, '0')}`}
                              value={carouselUrl}
                              previewSrc={
                                carouselUrl ||
                                selectedProduct.galleryImage ||
                                selectedProduct.image
                              }
                              fallbackTitle={`${selectedProduct.printTitle || selectedProduct.seriesTitle} #${slotIdx + 1}`}
                              statusBadge={{
                                label: carouselUrl.trim() ? 'TERISI' : 'KOSONG',
                                active: Boolean(carouselUrl.trim()),
                              }}
                              headerAction={
                                <button
                                  type="button"
                                  onClick={() => removeCarouselSlot(slotIdx)}
                                  aria-label={`Hapus slot carousel ${slotIdx + 1}`}
                                  className="min-h-[44px] inline-flex items-center gap-1.5 px-2.5 border border-[#3A3A3A] bg-[#141414] hover:border-[#F87171] hover:text-[#F87171] font-mono text-[10px] uppercase tracking-[0.4px] text-[#D4D4D4] transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>HAPUS</span>
                                </button>
                              }
                              onChange={(nextUrl) => updateCarouselSlot(slotIdx, nextUrl)}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <TextField
                    label="JUDUL PRODUK (ARTICLE TITLE)"
                    value={selectedProduct.printTitle}
                    onChange={(val) =>
                      updateProduct(selectedProduct.id, (w) => ({
                        ...w,
                        printTitle: val,
                      }))
                    }
                  />
                  <TextField
                    label="NAMA ARTIKEL (TAB & GALERI)"
                    value={selectedProduct.seriesTitle}
                    onChange={(val) =>
                      updateProduct(selectedProduct.id, (w) => ({
                        ...w,
                        seriesTitle: val,
                      }))
                    }
                  />
                  <TextField
                    label="NOMOR INDEKS TAB (CONTOH: 01)"
                    value={selectedProduct.indexNumber}
                    onChange={(val) =>
                      updateProduct(selectedProduct.id, (w) => ({
                        ...w,
                        indexNumber: val,
                      }))
                    }
                  />
                  <TextField
                    label="LABEL ARTIKEL GALERI (CONTOH: ARTICLE 01)"
                    value={selectedProduct.seriesLabel}
                    onChange={(val) =>
                      updateProduct(selectedProduct.id, (w) => ({
                        ...w,
                        seriesLabel: val,
                      }))
                    }
                  />
                  <TextField
                    label="BADGE KODE (CONTOH: ARTICLE 01 / 04)"
                    value={selectedProduct.editionNumber}
                    onChange={(val) =>
                      updateProduct(selectedProduct.id, (w) => ({
                        ...w,
                        editionNumber: val,
                      }))
                    }
                  />
                  <TextField
                    label="TAHUN RILIS (CONTOH: ©2026)"
                    value={selectedProduct.year}
                    onChange={(val) =>
                      updateProduct(selectedProduct.id, (w) => ({
                        ...w,
                        year: val,
                      }))
                    }
                  />
                  <TextField
                    label="SILUET & WARNA"
                    value={selectedProduct.location}
                    onChange={(val) =>
                      updateProduct(selectedProduct.id, (w) => ({
                        ...w,
                        location: val,
                      }))
                    }
                  />
                  <TextField
                    label="BAHAN & TEKNIK SABLON"
                    value={selectedProduct.cameraSpecs}
                    onChange={(val) =>
                      updateProduct(selectedProduct.id, (w) => ({
                        ...w,
                        cameraSpecs: val,
                      }))
                    }
                  />
                  <div className="sm:col-span-2">
                    <TextField
                      label="DESKRIPSI KAIN & DETAIL SINGKAT"
                      value={selectedProduct.paperStock}
                      onChange={(val) =>
                        updateProduct(selectedProduct.id, (w) => ({
                          ...w,
                          paperStock: val,
                        }))
                      }
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <TextField
                      label="MAKNA ARTIKEL (LIGHTBOX)"
                      multiline
                      value={selectedProduct.curatorialNote}
                      onChange={(val) =>
                        updateProduct(selectedProduct.id, (w) => ({
                          ...w,
                          curatorialNote: val,
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="border-t border-[#242424] pt-5 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <h3 className="font-mono text-[11px] uppercase tracking-[0.5px] text-[#F5F5F5]">
                        UKURAN KAOS &amp; HARGA (IDR, 0 = VIA WA)
                      </h3>
                      {selectedProduct.id === 'series-4' && (
                        <span className="font-mono text-[10px] uppercase tracking-[0.4px] text-[#5C85C7]">
                          VARIAN ARTIKEL 04: REGULER (SEMUA UKURAN) · BABY TEE (MAKS. UKURAN L, HARGA SAMA)
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => addSizeRow(selectedProduct.id)}
                      className="min-h-[44px] inline-flex items-center gap-1.5 border border-[#F5F5F5] px-3 py-2 font-mono text-[11px] uppercase text-[#F5F5F5] hover:bg-[#F5F5F5] hover:text-[#090909] transition-colors duration-150"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>TAMBAH HARGA / UKURAN</span>
                    </button>
                  </div>

                  <div className="flex flex-col gap-2.5">
                    {selectedProduct.sizes.map((sizeOpt, sIdx) => {
                      const priceIdrVal = getOptionPriceIdr(sizeOpt);
                      return (
                        <div
                          key={sIdx}
                          className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 border border-[#242424] bg-[#090909] p-3 items-end"
                        >
                          <div className="sm:col-span-3">
                            <TextField
                              label="UKURAN"
                              value={sizeOpt.label}
                              onChange={(val) =>
                                updateSizeRow(selectedProduct.id, sIdx, {
                                  label: val,
                                })
                              }
                            />
                          </div>
                          <div className="sm:col-span-5">
                            <TextField
                              label="KETERANGAN SIZE CHART"
                              value={sizeOpt.dimensionsCm}
                              onChange={(val) =>
                                updateSizeRow(selectedProduct.id, sIdx, {
                                  dimensionsCm: val,
                                })
                              }
                            />
                          </div>
                          <div className="sm:col-span-3 flex flex-col gap-1.5">
                            <label
                              htmlFor={`price-${selectedProduct.id}-${sIdx}`}
                              className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#B8B8B8]"
                            >
                              HARGA (IDR)
                            </label>
                            <IdrCurrencyInput
                              id={`price-${selectedProduct.id}-${sIdx}`}
                              value={priceIdrVal}
                              onChange={(safeIdr) =>
                                updateSizeRow(selectedProduct.id, sIdx, {
                                  priceIdr: safeIdr,
                                  priceGbp: safeIdr,
                                })
                              }
                            />
                          </div>
                          <div className="sm:col-span-1 flex justify-end">
                            <button
                              type="button"
                              disabled={selectedProduct.sizes.length <= 1}
                              onClick={() =>
                                removeSizeRow(selectedProduct.id, sIdx)
                              }
                              aria-label="Hapus ukuran harga"
                              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center border border-[#242424] text-[#A3A3A3] hover:text-[#FFB4AB] hover:border-[#234B8A] disabled:opacity-30"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {activeTab === 'hero' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {HERO_SLOT_DEFS.map((slot) => (
              <div
                key={slot.keyPrefix}
                className="border border-[#242424] bg-[#101010] p-5 flex flex-col gap-4"
              >
                <div>
                  <span className="font-mono text-[10px] uppercase text-[#5C85C7]">
                    SECTION 1
                  </span>
                  <h2 className="text-[16px] uppercase text-[#F5F5F5] mt-0.5">
                    {slot.heading}
                  </h2>
                  <p className="text-[12px] text-[#A3A3A3] mt-1">{slot.helper}</p>
                </div>

                <ImageUploadField
                  label="Foto Slot Hero"
                  value={draft.heroMedia[slot.imageField]}
                  fallbackTitle={draft.heroMedia[slot.titleField]}
                  onChange={(url) =>
                    updateDraft((prev) => ({
                      ...prev,
                      heroMedia: { ...prev.heroMedia, [slot.imageField]: url },
                    }))
                  }
                />

                <PhotoCropEditor
                  mode="hero"
                  imageSrc={draft.heroMedia[slot.imageField]}
                  imageAlt={draft.heroMedia[slot.altField]}
                  fallbackTitle={draft.heroMedia[slot.titleField]}
                  crop={draft.heroMedia[slot.cropField]}
                  heroTitle={draft.heroMedia[slot.titleField]}
                  isFrontHeroCard={slot.keyPrefix === 'leftPortrait'}
                  onChange={(nextCrop: ImageCrop) =>
                    updateDraft((prev) => ({
                      ...prev,
                      heroMedia: { ...prev.heroMedia, [slot.cropField]: nextCrop },
                    }))
                  }
                />

                <TextField
                  label="JUDUL KARYA HERO"
                  value={draft.heroMedia[slot.titleField]}
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      heroMedia: { ...prev.heroMedia, [slot.titleField]: val },
                    }))
                  }
                />

                <TextField
                  label="DESKRIPSI ALT FOTO"
                  value={draft.heroMedia[slot.altField]}
                  onChange={(val) =>
                    updateDraft((prev) => ({
                      ...prev,
                      heroMedia: { ...prev.heroMedia, [slot.altField]: val },
                    }))
                  }
                />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'popup' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 border border-[#242424] bg-[#101010] p-6 flex flex-col gap-5">
              <div>
                <span className="font-mono text-[10px] uppercase text-[#5C85C7]">
                  STOREFRONT NOTIFICATION
                </span>
                <h2 className="text-[18px] font-light uppercase text-[#F5F5F5] mt-0.5">
                  POP-UP NOTIFIKASI PENJUALAN &amp; PRE-ORDER
                </h2>
                <p className="text-[13px] text-[#A3A3A3] mt-1">
                  Muncul otomatis di pojok layar saat pengunjung membuka website selama ada produk aktif dijual atau pre-order. Klik langsung mengarahkan ke Section 2 (#edition).
                </p>
              </div>

              <label className="flex items-center gap-3 min-h-[44px] border border-[#242424] bg-[#090909] px-4 py-3 text-[13px] text-[#F5F5F5]">
                <input
                  type="checkbox"
                  checked={draft.promoPopup.enabled}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      promoPopup: {
                        ...prev.promoPopup,
                        enabled: e.target.checked,
                      },
                    }))
                  }
                  className="w-4 h-4 accent-[#234B8A]"
                />
                <span>Aktifkan Pop-up Notifikasi saat website dibuka</span>
              </label>

              <div className="flex flex-col gap-1.5">
                <span className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#B8B8B8]">
                  POSISI POP-UP DI LAYAR
                </span>
                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      { value: 'bottom-left', label: 'POJOK KIRI BAWAH' },
                      { value: 'bottom-right', label: 'POJOK KANAN BAWAH' },
                    ] as const
                  ).map((pos) => {
                    const selected = draft.promoPopup.position === pos.value;
                    return (
                      <button
                        key={pos.value}
                        type="button"
                        onClick={() =>
                          updateDraft((prev) => ({
                            ...prev,
                            promoPopup: {
                              ...prev.promoPopup,
                              position: pos.value,
                            },
                          }))
                        }
                        className={`min-h-[44px] px-4 py-2 border font-mono text-[11px] uppercase transition-colors duration-150 ${
                          selected
                            ? 'border-[#234B8A] bg-[#F5F5F5] text-[#090909]'
                            : 'border-[#3A3A3A] bg-[#090909] text-[#F5F5F5] hover:border-[#F5F5F5]'
                        }`}
                      >
                        {pos.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="popup-target-work"
                  className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#B8B8B8]"
                >
                  PRODUK TARGET YANG DIPROMOSIKAN
                </label>
                <select
                  id="popup-target-work"
                  value={draft.promoPopup.targetWorkId}
                  onChange={(e) =>
                    updateDraft((prev) => ({
                      ...prev,
                      promoPopup: {
                        ...prev.promoPopup,
                        targetWorkId: e.target.value,
                      },
                    }))
                  }
                  className="min-h-[44px] bg-[#090909] border border-[#3A3A3A] px-3 py-2 text-[13px] text-[#F5F5F5] focus:border-[#F5F5F5] focus:outline-none"
                >
                  {draft.products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.indexNumber} {p.printTitle} ({p.status})
                    </option>
                  ))}
                </select>
                {activePromoCandidates.length === 0 && (
                  <p className="text-[12px] text-[#FFB4AB]">
                    Semua produk berstatus SOLD OUT. Ubah status minimal 1 produk agar pop-up tampil.
                  </p>
                )}
              </div>

              <TextField
                label="LABEL BADGE STATUS (CONTOH: PRE-ORDER OPEN)"
                value={draft.promoPopup.badgeText}
                onChange={(val) =>
                  updateDraft((prev) => ({
                    ...prev,
                    promoPopup: { ...prev.promoPopup, badgeText: val },
                  }))
                }
              />

              <TextField
                label="PESAN SINGKAT POP-UP"
                value={draft.promoPopup.headline}
                onChange={(val) =>
                  updateDraft((prev) => ({
                    ...prev,
                    promoPopup: { ...prev.promoPopup, headline: val },
                  }))
                }
              />

              <TextField
                label="TEKS TOMBOL ARAHAN"
                value={draft.promoPopup.ctaLabel}
                onChange={(val) =>
                  updateDraft((prev) => ({
                    ...prev,
                    promoPopup: { ...prev.promoPopup, ctaLabel: val },
                  }))
                }
              />

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="popup-auto-hide-seconds"
                  className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#B8B8B8]"
                >
                  DURASI TAMPIL &amp; INDIKATOR BAR NAVY (DETIK)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="popup-auto-hide-seconds"
                    type="number"
                    min={MIN_PROMO_AUTO_HIDE_SECONDS}
                    max={MAX_PROMO_AUTO_HIDE_SECONDS}
                    step={1}
                    value={
                      draft.promoPopup.autoHideSeconds ??
                      DEFAULT_PROMO_AUTO_HIDE_SECONDS
                    }
                    onChange={(e) => {
                      const rawVal = Number(e.target.value);
                      updateDraft((prev) => ({
                        ...prev,
                        promoPopup: {
                          ...prev.promoPopup,
                          autoHideSeconds: Number.isFinite(rawVal)
                            ? Math.max(0, Math.round(rawVal))
                            : DEFAULT_PROMO_AUTO_HIDE_SECONDS,
                        },
                      }));
                    }}
                    onBlur={(e) => {
                      const clamped = normalizePromoAutoHideSeconds(
                        e.target.value
                      );
                      updateDraft((prev) => ({
                        ...prev,
                        promoPopup: {
                          ...prev.promoPopup,
                          autoHideSeconds: clamped,
                        },
                      }));
                    }}
                    className="w-28 min-h-[44px] bg-[#090909] border border-[#3A3A3A] px-3 py-2 font-mono tabular-nums text-[16px] sm:text-[13px] text-[#F5F5F5] focus:border-[#F5F5F5] focus:outline-none"
                  />
                  {[5, 10, 15, 20].map((sec) => {
                    const active =
                      normalizePromoAutoHideSeconds(
                        draft.promoPopup.autoHideSeconds
                      ) === sec;
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() =>
                          updateDraft((prev) => ({
                            ...prev,
                            promoPopup: {
                              ...prev.promoPopup,
                              autoHideSeconds: sec,
                            },
                          }))
                        }
                        className={`min-h-[44px] px-3 border font-mono text-[11px] uppercase transition-colors ${
                          active
                            ? 'border-[#5C85C7] bg-[#142238] text-[#F5F5F5]'
                            : 'border-[#3A3A3A] bg-[#090909] text-[#C4C4C4] hover:text-[#F5F5F5] hover:border-[#F5F5F5]'
                        }`}
                      >
                        {sec} DETIK
                      </button>
                    );
                  })}
                </div>
                <p className="text-[12px] text-[#A3A3A3]">
                  Rentang {MIN_PROMO_AUTO_HIDE_SECONDS}-{MAX_PROMO_AUTO_HIDE_SECONDS} detik. Garis biru navy ter-pause saat disorot kursor lalu pop-up otomatis slide keluar ketika bar habis.
                </p>
              </div>

              {(() => {
                const qris = draft.qrisSettings ?? DEFAULT_QRIS_SETTINGS;
                const zones = draft.shippingZones?.length
                  ? draft.shippingZones
                  : DEFAULT_SHIPPING_ZONES;

                const updateQris = (patch: Partial<QrisSettings>) => {
                  updateDraft((prev) => ({
                    ...prev,
                    qrisSettings: {
                      ...(prev.qrisSettings ?? DEFAULT_QRIS_SETTINGS),
                      ...patch,
                    },
                  }));
                };

                const updateZone = (
                  idx: number,
                  patch: Partial<ShippingZoneOption>
                ) => {
                  updateDraft((prev) => {
                    const current = prev.shippingZones?.length
                      ? prev.shippingZones
                      : DEFAULT_SHIPPING_ZONES;
                    return {
                      ...prev,
                      shippingZones: current.map((z, i) =>
                        i === idx ? { ...z, ...patch } : z
                      ),
                    };
                  });
                };

                const addZone = () => {
                  updateDraft((prev) => {
                    const current = prev.shippingZones?.length
                      ? prev.shippingZones
                      : DEFAULT_SHIPPING_ZONES;
                    const suffix = current.length + 1;
                    return {
                      ...prev,
                      shippingZones: [
                        ...current,
                        {
                          id: `zona-${Date.now().toString(36)}`,
                          label: `Zona ${suffix}`,
                          description: 'Area pengiriman',
                          priceIdr: 0,
                        },
                      ],
                    };
                  });
                };

                const removeZone = (idx: number) => {
                  updateDraft((prev) => {
                    const current = prev.shippingZones?.length
                      ? prev.shippingZones
                      : DEFAULT_SHIPPING_ZONES;
                    if (current.length <= 1) return prev;
                    return {
                      ...prev,
                      shippingZones: current.filter((_, i) => i !== idx),
                    };
                  });
                };

                return (
                  <>
                    <div className="border-t border-[#242424] pt-5 flex flex-col gap-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="font-mono text-[11px] uppercase tracking-[0.5px] text-[#F5F5F5]">
                            PENGATURAN QRIS MERCHANT &amp; PRE-ORDER
                          </h3>
                          <p className="text-[12px] text-[#A3A3A3] mt-0.5">
                            Aktifkan pembayaran QRIS untuk checkout pre-order. Jika gambar QRIS kosong, sistem menampilkan placeholder hingga QRIS asli diunggah.
                          </p>
                        </div>
                      </div>

                      <label className="flex items-center gap-3 min-h-[44px] border border-[#2A2A2A] bg-[#0B0B0B] px-3.5 py-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={qris.enabled}
                          onChange={(e) =>
                            updateQris({ enabled: e.target.checked })
                          }
                          className="w-4 h-4 accent-[#234B8A] shrink-0"
                        />
                        <span className="font-mono text-[11px] uppercase tracking-[0.5px] text-[#F5F5F5]">
                          AKTIFKAN CHECKOUT QRIS &amp; UPLOAD BUKTI BAYAR
                        </span>
                      </label>

                      <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-5 items-start">
                        <div className="flex flex-col gap-4 min-w-0">
                          <ImageUploadField
                            label="GAMBAR QRIS MERCHANT (STATIS)"
                            helper="Upload foto/PNG QRIS resmi toko (maks 15 MB, otomatis dikompresi agar lolos batas 4.5 MB Vercel). Kosongkan bila QRIS belum siap."
                            value={qris.qrisImageUrl}
                            fallbackTitle="QRIS Merchant"
                            onChange={(nextUrl) =>
                              updateQris({ qrisImageUrl: nextUrl })
                            }
                          />

                          <TextField
                            label="NAMA MERCHANT QRIS"
                            value={qris.merchantName}
                            onChange={(val) =>
                              updateQris({ merchantName: val })
                            }
                            placeholder="ORTECA COMPANY"
                          />

                          <TextField
                            label="INSTRUKSI PEMBAYARAN QRIS"
                            value={qris.instructions}
                            onChange={(val) =>
                              updateQris({ instructions: val })
                            }
                            multiline
                            placeholder="Scan QRIS, transfer sesuai Total Tagihan, lalu unggah screenshot bukti bayar."
                          />

                          <label className="flex items-start gap-3 min-h-[44px] border border-[#2A2A2A] bg-[#0B0B0B] px-3.5 py-2.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={qris.useUniqueCode}
                              onChange={(e) =>
                                updateQris({ useUniqueCode: e.target.checked })
                              }
                              className="w-4 h-4 accent-[#234B8A] shrink-0 mt-0.5"
                            />
                            <div className="flex flex-col gap-0.5">
                              <span className="font-mono text-[11px] uppercase tracking-[0.5px] text-[#F5F5F5]">
                                TAMBAHKAN KODE UNIK 3 DIGIT
                              </span>
                              <span className="text-[11px] text-[#A3A3A3]">
                                Menambahkan nominal acak 101-899 rupiah di akhir tagihan untuk mempermudah validasi mutasi transfer manual.
                              </span>
                            </div>
                          </label>
                        </div>

                        <div className="border border-[#242424] bg-[#0B0B0B] p-3 flex flex-col gap-2.5">
                          <span className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#A3A3A3]">
                            PREVIEW KARTU QRIS
                          </span>
                          <QrisPlaceholderGraphic
                            qrisImageUrl={qris.qrisImageUrl}
                            merchantName={qris.merchantName}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-[#242424] pt-5 flex flex-col gap-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h3 className="font-mono text-[11px] uppercase tracking-[0.5px] text-[#F5F5F5]">
                            TARIF ONGKIR PER ZONA (IDR)
                          </h3>
                          <p className="text-[12px] text-[#A3A3A3] mt-0.5">
                            Tarif otomatis ditambahkan saat checkout. Isi 0 jika ongkir gratis atau konfirmasi manual.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={addZone}
                          className="min-h-[44px] px-4 py-2 border border-[#3A3A3A] bg-[#141414] text-[#F5F5F5] hover:border-[#F5F5F5] font-mono text-[11px] uppercase tracking-[0.5px] inline-flex items-center gap-2 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          TAMBAH ZONA
                        </button>
                      </div>

                      <div className="flex flex-col gap-3">
                        {zones.map((zone, zoneIdx) => (
                          <div
                            key={zone.id || zoneIdx}
                            className="border border-[#242424] bg-[#0B0B0B] p-3.5 grid grid-cols-1 md:grid-cols-[1fr_1.4fr_160px_44px] gap-3 items-end"
                          >
                            <div className="flex flex-col gap-1.5">
                              <label className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#A3A3A3]">
                                NAMA ZONA
                              </label>
                              <input
                                type="text"
                                value={zone.label}
                                onChange={(e) =>
                                  updateZone(zoneIdx, { label: e.target.value })
                                }
                                placeholder="Contoh: Jabodetabek"
                                className="w-full min-h-[44px] bg-[#101010] border border-[#3A3A3A] px-3 py-2 text-[16px] sm:text-[13px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/60 focus:border-[#F5F5F5] focus:outline-none"
                              />
                            </div>

                            <div className="flex flex-col gap-1.5">
                              <label className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#A3A3A3]">
                                CAKUPAN WILAYAH
                              </label>
                              <input
                                type="text"
                                value={zone.description}
                                onChange={(e) =>
                                  updateZone(zoneIdx, {
                                    description: e.target.value,
                                  })
                                }
                                placeholder="Jakarta, Bogor, Depok, Tangerang, Bekasi"
                                className="w-full min-h-[44px] bg-[#101010] border border-[#3A3A3A] px-3 py-2 text-[16px] sm:text-[13px] text-[#F5F5F5] placeholder:text-[#A3A3A3]/60 focus:border-[#F5F5F5] focus:outline-none"
                              />
                            </div>

                            <div className="flex flex-col gap-1.5">
                              <label className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#A3A3A3]">
                                TARIF ONGKIR (IDR)
                              </label>
                              <IdrCurrencyInput
                                value={zone.priceIdr}
                                ariaLabel={`Tarif ongkir ${zone.label || zoneIdx + 1}`}
                                onChange={(parsed) =>
                                  updateZone(zoneIdx, { priceIdr: parsed })
                                }
                              />
                            </div>

                            <button
                              type="button"
                              onClick={() => removeZone(zoneIdx)}
                              disabled={zones.length <= 1}
                              aria-label={`Hapus zona ${zone.label || zoneIdx + 1}`}
                              title={
                                zones.length <= 1
                                  ? 'Minimal 1 zona pengiriman harus aktif'
                                  : 'Hapus zona pengiriman'
                              }
                              className="min-h-[44px] min-w-[44px] border border-[#3A3A3A] bg-[#101010] text-[#A3A3A3] hover:text-[#FF7B7B] hover:border-[#FF7B7B] disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center transition-colors"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                );
              })()}

              <div className="border-t border-[#242424] pt-5 flex flex-col gap-4">
                <h3 className="font-mono text-[11px] uppercase tracking-[0.5px] text-[#F5F5F5]">
                  PENGATURAN CHECKOUT WHATSAPP &amp; RESET
                </h3>
                <TextField
                  label="NOMOR WHATSAPP ADMIN (FORMAT: 6285134482878)"
                  value={draft.whatsappNumber}
                  onChange={(val) =>
                    updateDraft((prev) => ({ ...prev, whatsappNumber: val }))
                  }
                  placeholder={DEFAULT_WHATSAPP_NUMBER}
                />
                <TextField
                  label="EMAIL CATATAN TOKO (OPSIONAL)"
                  value={draft.orderEmail}
                  onChange={(val) =>
                    updateDraft((prev) => ({ ...prev, orderEmail: val }))
                  }
                  placeholder="abelagaphe@gmail.com"
                />

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={isSaving}
                    className={`min-h-[44px] inline-flex items-center gap-2 border px-4 py-2 font-mono text-[11px] uppercase transition-colors duration-150 ${
                      confirmReset
                        ? 'border-[#234B8A] bg-[#234B8A] text-[#F5F5F5]'
                        : 'border-[#3A3A3A] text-[#A3A3A3] hover:text-[#F5F5F5] hover:border-[#F5F5F5]'
                    }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {confirmReset
                        ? 'KLIK LAGI UNTUK KONFIRMASI RESET'
                        : 'RESET KE DATA AWAL'}
                    </span>
                  </button>
                  {confirmReset && (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="min-h-[44px] px-3 py-2 font-mono text-[11px] uppercase text-[#A3A3A3] hover:text-[#F5F5F5]"
                    >
                      BATAL
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 border border-[#242424] bg-[#101010] p-6 flex flex-col gap-4">
              <span className="font-mono text-[10px] uppercase text-[#5C85C7]">
                PRATINJAU POP-UP ({draft.promoPopup.position === 'bottom-left' ? 'KIRI BAWAH' : 'KANAN BAWAH'} · {normalizePromoAutoHideSeconds(draft.promoPopup.autoHideSeconds)} DETIK)
              </span>
              {!draft.promoPopup.enabled || !previewWork ? (
                <p className="text-[13px] text-[#A3A3A3] border border-[#242424] bg-[#090909] p-4">
                  Pop-up saat ini tidak akan tampil (nonaktif atau produk berstatus SOLD OUT).
                </p>
              ) : (
                <div className="border border-[#2A2A2A] border-t-0 bg-[#0F0F0F] flex flex-col">
                  <div className="w-full h-[2px] bg-[#18202C]">
                    <div className="h-full w-3/4 bg-[#234B8A]" />
                  </div>
                  <div className="p-4 flex flex-col gap-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.5px] text-[#5C85C7]">
                    {draft.promoPopup.badgeText || previewWork.status}
                  </span>
                  <div className="flex items-center gap-3.5">
                    <EditorialImage
                      src={previewWork.image}
                      alt={previewWork.alt}
                      fallbackTitle={previewWork.printTitle}
                      className="w-16 h-20 object-cover shrink-0 border border-[#242424]"
                    />
                    <div className="min-w-0 flex-1 flex flex-col gap-1">
                      <span className="font-mono text-[10px] uppercase text-[#B8B8B8]">
                        {previewWork.indexNumber} {previewWork.seriesTitle}
                      </span>
                      <span className="text-[13px] uppercase text-[#F5F5F5] truncate">
                        {previewWork.printTitle}
                      </span>
                      <p className="text-[12px] text-[#C4C4C4] line-clamp-2">
                        {draft.promoPopup.headline}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="font-mono text-[12px] text-[#F5F5F5]">
                          {previewMinPrice > 0
                            ? `FROM ${formatPriceIdr(previewMinPrice)}`
                            : 'PRE-ORDER VIA WA'}
                        </span>
                        <span className="font-mono text-[10px] uppercase text-[#5C85C7] underline underline-offset-4">
                          {draft.promoPopup.ctaLabel || 'VIEW ARTICLE'}
                        </span>
                      </div>
                    </div>
                  </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="pt-2">
            <AdminOrdersTab
              onPendingCountChange={setPendingOrdersCount}
            />
          </div>
        )}
      </main>
    </div>
  );
}
