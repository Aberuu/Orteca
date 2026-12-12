import { ImageCrop } from '../lib/imageCrop.js';
import {
  DEFAULT_QRIS_SETTINGS,
  DEFAULT_SHIPPING_ZONES,
  QrisSettings,
  ShippingZoneOption,
} from './orders.js';

export {
  DEFAULT_EDITION_CROP,
  DEFAULT_GALLERY_CROP,
  DEFAULT_HERO_CROP,
} from '../lib/imageCrop.js';
export type { ImageCrop } from '../lib/imageCrop.js';
export {
  DEFAULT_QRIS_SETTINGS,
  DEFAULT_SHIPPING_ZONES,
  ORDER_STATUS_META,
} from './orders.js';
export type {
  AdminOrderAction,
  AdminOrderView,
  OrderItemSnapshot,
  OrderStatus,
  ProofStorageKind,
  PublicOrderStatusView,
  QrisSettings,
  ShippingZoneOption,
  StoreOrder,
} from './orders.js';

export type ProductSaleStatus = 'BOTH' | 'ON_SALE' | 'PRE_ORDER' | 'SOLD_OUT';

export interface PrintSizeOption {
  label: string;
  dimensionsCm: string;
  priceGbp: number;
  priceIdr?: number;
}

export interface TeeVariantOption {
  id: string;
  label: string;
  maxSizeLabel?: string;
  sizes: PrintSizeOption[];
}

export interface PhotoWork {
  id: string;
  indexNumber: string;
  seriesLabel: string;
  seriesTitle: string;
  printTitle: string;
  editionNumber: string;
  year: string;
  location: string;
  image: string;
  galleryImage?: string;
  carouselImages?: string[];
  editionCrop?: ImageCrop;
  galleryCrop?: ImageCrop;
  alt: string;
  cameraSpecs: string;
  paperStock: string;
  curatorialNote: string;
  status: ProductSaleStatus;
  sizes: PrintSizeOption[];
  teeVariants?: TeeVariantOption[];
}

export interface HeroMediaConfig {
  profileImage: string;
  profileTitle: string;
  profileAlt: string;
  profileCrop?: ImageCrop;
  rightCardImage: string;
  rightCardTitle: string;
  rightCardAlt: string;
  rightCardCrop?: ImageCrop;
  leftPortraitImage: string;
  leftPortraitTitle: string;
  leftPortraitAlt: string;
  leftPortraitCrop?: ImageCrop;
}

export interface PromoPopupConfig {
  enabled: boolean;
  position: 'bottom-left' | 'bottom-right';
  targetWorkId: string;
  badgeText: string;
  headline: string;
  ctaLabel: string;
  autoHideSeconds?: number;
}

export const DEFAULT_PROMO_AUTO_HIDE_SECONDS = 10;
export const MIN_PROMO_AUTO_HIDE_SECONDS = 3;
export const MAX_PROMO_AUTO_HIDE_SECONDS = 60;

export function normalizePromoAutoHideSeconds(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return DEFAULT_PROMO_AUTO_HIDE_SECONDS;
  return Math.min(
    MAX_PROMO_AUTO_HIDE_SECONDS,
    Math.max(MIN_PROMO_AUTO_HIDE_SECONDS, Math.round(num))
  );
}

export interface StoreData {
  products: PhotoWork[];
  heroMedia: HeroMediaConfig;
  promoPopup: PromoPopupConfig;
  orderEmail: string;
  whatsappNumber: string;
  qrisSettings: QrisSettings;
  shippingZones: ShippingZoneOption[];
}

export const DEFAULT_WHATSAPP_NUMBER = '6285134482878';
export const DEFAULT_INSTAGRAM_URL = 'https://www.instagram.com/orteca.company/';
export const DEFAULT_GALLERY_BLOG_URL = 'https://ortecagallery.blogspot.com/';

export const DEFAULT_GARMENT_SIZES: PrintSizeOption[] = [
  {
    label: 'S',
    dimensionsCm: 'Size Chart di Highlight IG @orteca.company',
    priceGbp: 0,
    priceIdr: 0,
  },
  {
    label: 'M',
    dimensionsCm: 'Size Chart di Highlight IG @orteca.company',
    priceGbp: 0,
    priceIdr: 0,
  },
  {
    label: 'L',
    dimensionsCm: 'Size Chart di Highlight IG @orteca.company',
    priceGbp: 0,
    priceIdr: 0,
  },
  {
    label: 'XL',
    dimensionsCm: 'Size Chart di Highlight IG @orteca.company',
    priceGbp: 0,
    priceIdr: 0,
  },
];

function cloneGarmentSizes(): PrintSizeOption[] {
  return DEFAULT_GARMENT_SIZES.map((item) => ({ ...item }));
}

const BABY_TEE_ALLOWED_SIZES = new Set(['XXS', 'XS', 'S', 'M', 'L']);

export function filterSizesUpToL(sizes: PrintSizeOption[]): PrintSizeOption[] {
  const filtered = sizes
    .filter((size) => BABY_TEE_ALLOWED_SIZES.has(size.label.trim().toUpperCase()))
    .map((size) => ({ ...size }));
  if (filtered.length > 0) return filtered;
  return sizes.slice(0, 3).map((size) => ({ ...size }));
}

export function buildArticle4TeeVariants(
  baseSizes: PrintSizeOption[]
): TeeVariantOption[] {
  return [
    {
      id: 'REGULER',
      label: 'REGULER',
      sizes: baseSizes.map((size) => ({ ...size })),
    },
    {
      id: 'BABY TEE',
      label: 'BABY TEE',
      maxSizeLabel: 'L',
      sizes: filterSizesUpToL(baseSizes),
    },
  ];
}

export function syncArticle4TeeVariants(
  baseSizes: PrintSizeOption[]
): TeeVariantOption[] {
  return buildArticle4TeeVariants(baseSizes);
}

export function resolveWorkTeeVariants(
  work: Pick<PhotoWork, 'id' | 'sizes' | 'teeVariants'>
): TeeVariantOption[] {
  if (Array.isArray(work.teeVariants) && work.teeVariants.length > 0) {
    return work.teeVariants;
  }
  if (work.id === 'series-4') {
    return buildArticle4TeeVariants(work.sizes);
  }
  return [];
}

export function resolveTeeVariantSelection(
  work: Pick<PhotoWork, 'id' | 'sizes' | 'teeVariants'>,
  requestedTeeType?: string,
  requestedSizeLabel?: string
): {
  variants: TeeVariantOption[];
  activeVariant: TeeVariantOption | null;
  availableSizes: PrintSizeOption[];
  activeSize: PrintSizeOption | undefined;
} {
  const variants = resolveWorkTeeVariants(work);
  if (variants.length === 0) {
    const matchedSize =
      work.sizes.find(
        (s) =>
          s.label.trim().toLowerCase() ===
          (requestedSizeLabel ?? '').trim().toLowerCase()
      ) ?? work.sizes[0];
    return {
      variants: [],
      activeVariant: null,
      availableSizes: work.sizes,
      activeSize: matchedSize,
    };
  }

  const normalizedType = (requestedTeeType ?? '').trim().toLowerCase();
  const activeVariant =
    variants.find(
      (v) =>
        v.id.trim().toLowerCase() === normalizedType ||
        v.label.trim().toLowerCase() === normalizedType
    ) ?? variants[0];

  const availableSizes =
    activeVariant.sizes.length > 0 ? activeVariant.sizes : work.sizes;
  const normalizedSize = (requestedSizeLabel ?? '').trim().toLowerCase();
  const matchedSize =
    availableSizes.find((s) => s.label.trim().toLowerCase() === normalizedSize) ??
    availableSizes[availableSizes.length - 1] ??
    availableSizes[0];

  return {
    variants,
    activeVariant,
    availableSizes,
    activeSize: matchedSize,
  };
}

function isLegacyPrintSizeList(sizes: PrintSizeOption[] | undefined): boolean {
  if (!Array.isArray(sizes) || sizes.length === 0) return false;
  return sizes.every((s) => {
    const lbl = s.label.trim().toLowerCase();
    const isLegacyLabel =
      lbl === '50×70' ||
      lbl === '70×100' ||
      lbl === '90×120' ||
      lbl === '50x70' ||
      lbl === '70x100' ||
      lbl === '90x120';
    const effectivePrice = getOptionPriceIdr(s);
    return (
      isLegacyLabel &&
      (effectivePrice === 0 ||
        s.priceGbp === 240 ||
        s.priceGbp === 380 ||
        s.priceGbp === 520)
    );
  });
}

export function getOptionPriceIdr(
  option: Pick<PrintSizeOption, 'label' | 'priceIdr' | 'priceGbp'> | undefined
): number {
  if (!option) return 0;
  if (
    typeof option.priceIdr === 'number' &&
    Number.isFinite(option.priceIdr) &&
    option.priceIdr >= 0
  ) {
    return Math.round(option.priceIdr);
  }
  const isUntouchedLegacyPrint =
    (option.label === '50×70' && option.priceGbp === 240) ||
    (option.label === '70×100' && option.priceGbp === 380) ||
    (option.label === '90×120' && option.priceGbp === 520);
  if (isUntouchedLegacyPrint) return 0;
  if (
    typeof option.priceGbp === 'number' &&
    Number.isFinite(option.priceGbp) &&
    option.priceGbp > 0
  ) {
    return Math.round(option.priceGbp);
  }
  return 0;
}

export function getLowestPriceIdr(sizes: PrintSizeOption[]): number {
  const prices = sizes
    .map((size) => getOptionPriceIdr(size))
    .filter((price) => price > 0);
  if (prices.length === 0) return 0;
  return Math.min(...prices);
}

export function formatIdrNumber(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return '0';
  }
  return Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function parseIdrDigits(raw: string): number {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function formatPriceIdr(
  amount: number,
  emptyLabel = 'VIA WA ADMIN'
): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return emptyLabel;
  }
  return `IDR ${formatIdrNumber(amount)}`;
}

export function normalizeWhatsappNumber(raw: string | undefined): string {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (!digits) return DEFAULT_WHATSAPP_NUMBER;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

export function formatWhatsappDisplay(raw: string | undefined): string {
  const normalized = normalizeWhatsappNumber(raw);
  if (normalized === '6285134482878') {
    return '+62 851-3448-2878';
  }
  return `+${normalized}`;
}

export function buildWhatsappUrl(
  rawNumber: string | undefined,
  message?: string
): string {
  const digits = normalizeWhatsappNumber(rawNumber);
  if (!message) return `https://wa.me/${digits}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export const DEFAULT_ARTICLE_CAROUSEL_IMAGES: Record<string, string[]> = {
  'series-1': [
    '/src/assets/images/carousel/art1_01.jpg',
    '/src/assets/images/carousel/art1_02.jpg',
    '/src/assets/images/carousel/art1_03.jpg',
    '/src/assets/images/carousel/art1_04.jpg',
  ],
  'series-2': [
    '/src/assets/images/carousel/art2_01.jpg',
    '/src/assets/images/carousel/art2_02.jpg',
    '/src/assets/images/carousel/art2_03.jpg',
    '/src/assets/images/carousel/art2_04.jpg',
    '/src/assets/images/carousel/art2_05.jpg',
  ],
  'series-3': [
    '/src/assets/images/carousel/art3_01.jpg',
    '/src/assets/images/carousel/art3_02.jpg',
    '/src/assets/images/carousel/art3_03.jpg',
    '/src/assets/images/carousel/art3_04.jpg',
    '/src/assets/images/carousel/art3_05.jpg',
  ],
  'series-4': [
    '/src/assets/images/carousel/art4_01.jpg',
    '/src/assets/images/carousel/art4_02.jpg',
    '/src/assets/images/carousel/art4_03.jpg',
    '/src/assets/images/carousel/art4_04.jpg',
    '/src/assets/images/carousel/art4_05.jpg',
  ],
};

export interface LightboxCarouselSlide {
  id: string;
  src: string;
  label: string;
  sourceType: 'edition' | 'gallery' | 'carousel';
}

export const MIN_LIGHTBOX_CAROUSEL_SLIDES = 4;

export function buildLightboxCarouselSlides(
  work: PhotoWork,
  initialView: 'edition' | 'gallery' = 'edition'
): LightboxCarouselSlide[] {
  const editionSrc = work.image?.trim() || '';
  const gallerySrc = work.galleryImage?.trim() || '';
  const hasSeparateGallery = Boolean(gallerySrc && gallerySrc !== editionSrc);
  const customCarousel = Array.isArray(work.carouselImages)
    ? work.carouselImages
        .map((url) => (typeof url === 'string' ? url.trim() : ''))
        .filter(Boolean)
    : [];

  const uniqueSlides: LightboxCarouselSlide[] = [];
  const seen = new Set<string>();

  const pushSlide = (
    src: string,
    label: string,
    sourceType: 'edition' | 'gallery' | 'carousel'
  ) => {
    if (!src || seen.has(src)) return;
    seen.add(src);
    uniqueSlides.push({
      id: `${work.id}-${sourceType}-${uniqueSlides.length}`,
      src,
      label,
      sourceType,
    });
  };

  if (hasSeparateGallery) {
    if (initialView === 'gallery') {
      pushSlide(gallerySrc, 'FOTO GALLERY', 'gallery');
      pushSlide(editionSrc, 'FOTO EDITION', 'edition');
    } else {
      pushSlide(editionSrc, 'FOTO EDITION', 'edition');
      pushSlide(gallerySrc, 'FOTO GALLERY', 'gallery');
    }
    customCarousel.forEach((src, idx) =>
      pushSlide(src, `LOOK ${String(idx + 1).padStart(2, '0')}`, 'carousel')
    );
  } else if (customCarousel.length > 0) {
    customCarousel.forEach((src, idx) =>
      pushSlide(src, `LOOK ${String(idx + 1).padStart(2, '0')}`, 'carousel')
    );
    if (uniqueSlides.length < MIN_LIGHTBOX_CAROUSEL_SLIDES) {
      pushSlide(editionSrc, 'FOTO EDITION', 'edition');
    }
  } else {
    pushSlide(editionSrc, 'FOTO EDITION', 'edition');
  }

  if (uniqueSlides.length === 0) {
    return [];
  }

  const padded = [...uniqueSlides];
  let repeatIdx = 0;
  while (padded.length < MIN_LIGHTBOX_CAROUSEL_SLIDES) {
    const base = uniqueSlides[repeatIdx % uniqueSlides.length];
    padded.push({
      ...base,
      id: `${base.id}-cycle-${padded.length}`,
    });
    repeatIdx += 1;
  }

  return padded;
}

export const HERO_PROFILE_IMAGE: PhotoWork = {
  id: 'series-1-study',
  indexNumber: '00',
  seriesLabel: 'ARCHIVE STUDY',
  seriesTitle: 'STARGAZER',
  printTitle: 'STARGAZER OVERSIZED TEE',
  editionNumber: 'ARTICLE 01 · ARCHIVE',
  year: '©2024',
  location: 'Biru Benhur · Oversized Boxy',
  image: '/src/assets/images/series_1_stargazer_img7314.jpg',
  carouselImages: [...DEFAULT_ARTICLE_CAROUSEL_IMAGES['series-1']],
  alt: 'Model wearing royal blue Stargazer oversized graphic tee beside a spiral staircase',
  cameraSpecs: "Cotton combed 24's · Plastisol screen print",
  paperStock:
    "Cotton combed 24's dalam potongan oversized biru benhur dengan sablon plastisol.",
  curatorialNote:
    'Rilisan perdana Orteca ("The Beginning") yang terinspirasi lukisan Starry Night karya Vincent van Gogh.',
  status: 'SOLD_OUT',
  sizes: cloneGarmentSizes(),
};

export const SERIES_WORKS: PhotoWork[] = [
  {
    id: 'series-1',
    indexNumber: '01',
    seriesLabel: 'ARTICLE 01',
    seriesTitle: 'STARGAZER',
    printTitle: 'STARGAZER OVERSIZED TEE',
    editionNumber: 'ARTICLE 01 / 04',
    year: '©2024',
    location: 'Biru Benhur · Oversized Fit',
    image: '/src/assets/images/edited/edition_art1.jpg',
    galleryImage: '/src/assets/images/carousel/art1_01.jpg',
    carouselImages: [...DEFAULT_ARTICLE_CAROUSEL_IMAGES['series-1']],
    alt: 'Article 01: Stargazer oversized royal blue graphic tee lookbook',
    cameraSpecs: "Cotton combed 24's · Plastisol screen print",
    paperStock:
      "Oversized royal blue tee in Cotton combed 24's with durable plastisol back artwork.",
    curatorialNote: [
      'Kami percaya bahwa setiap orang adalah pemimpi yang memiliki potensi untuk mencapai bintang-bintang. Dengan tema "Stargazer" kami ingin mengekspresikan semangat dan ambisi kami untuk merealisasikan mimpi-mimpi besar. Istilah "Stargazer" merujuk pada seseorang yang mengagumi langit malam, melihat bintang-bintang dan merasakan keajaiban di dalamnya. Ini mencerminkan latar belakang kami, sekelompok pemimpi yang berusaha menyalurkan ide, emosi, dan keresahan kami ke dalam setiap karya. Kami percaya bahwa dengan keberanian dan kreativitas, setiap mimpi dapat menjadi kenyataan.',
      'Kami dengan bangga mempersembahkan kaos oversized "Stargazer" dalam warna biru benhur, yang mengingatkan kita akan keindahan langit malam saat diterangi bintang. Terbuat dari bahan cotton combed 24\'s yang nyaman dan berkualitas, serta dilengkapi dengan sablon plastisol yang tahan lama, kaos ini bukan hanya fashion statement, tetapi juga simbol dari keberanian untuk bermimpi dan berusaha mewujudkannya. Setiap detil dirancang untuk mengingatkan kita bahwa kita adalah para stargazers yang terus menatap langit, meraih mimpi-mimpi kita.',
    ].join('\n\n'),
    status: 'SOLD_OUT',
    sizes: cloneGarmentSizes(),
  },
  {
    id: 'series-2',
    indexNumber: '02',
    seriesLabel: 'ARTICLE 02',
    seriesTitle: 'GREY MATTER',
    printTitle: 'GREY MATTER GRAPHIC TEE',
    editionNumber: 'ARTICLE 02 / 04',
    year: '©2025',
    location: 'Cream White · Illustrated Capsule',
    image: '/src/assets/images/edited/edition_art2.jpg',
    galleryImage: '/src/assets/images/carousel/art2_01.jpg',
    carouselImages: [...DEFAULT_ARTICLE_CAROUSEL_IMAGES['series-2']],
    alt: 'Article 02: Model wearing cream-white Grey Matter illustrated graphic tee under a pavilion',
    cameraSpecs: 'Minimalist Philosophical Graphic T-Shirt',
    paperStock:
      'Cream-white graphic tee illustrating an open book, thorns, doves, sun, and signature Grey Matter wordmark.',
    curatorialNote: [
      'Grey matter menggambarkan kedalaman emosional dan intelektual, di mana pikiran-pikiran liar, pertanyaan filosofis, serta kekhawatiran hidup sering kali berputar tanpa henti. Abu-abu mencerminkan ketidakpastian dan ambiguitas, tetapi juga keseimbangan antara logika dan intuisi.',
      'Grey matter cocok untuk menggambarkan mereka yang selalu ingin mencari jawaban, merasakan banyak hal, dan terus belajar dari perjalanan hidup. Kita sebagai teenagers sering kali mengkhawatirkan tentang segala hal dalam hidup dan berada dalam lingkaran kebimbangan, namun temukan sebuah warna pada abu-abu di dalam hidup. Grey matter adalah pengingat bahwa kekuatan terbesar manusia ada di pikirannya.',
      'Bagi banyak remaja, fase pencarian jati diri sering kali penuh dengan kebimbangan. Memilih jurusan, mengejar mimpi, hingga menghadapi tekanan sosial adalah tantangan yang nyata. Namun, di sinilah makna sejati dari Grey Matter berperan. Alih-alih melihat kebimbangan sebagai hambatan, jadikanlah itu sebagai tanda bahwa kamu sedang berkembang. Karena dalam kebimbangan, ada peluang untuk menemukan keberanian dan membentuk masa depanmu sendiri.',
      'Orteca menghadirkan Grey Matter sebagai simbol dari perjalanan ini. Bukan sekadar t-shirt, tetapi sebuah pernyataan bahwa kita semua pernah berada di persimpangan ketidakpastian. Desain yang minimalis dengan sentuhan filosofi ini bertujuan untuk mengingatkan bahwa kebimbangan bukanlah akhir, melainkan awal dari keberanian yang lebih besar. Jadi, apakah kamu sedang berada dalam fase ragu? Jangan takut. Gunakan momen ini untuk bertanya, bereksplorasi, dan akhirnya melangkah dengan keberanian. Karena dalam kebimbangan, lahir keberanian untuk melangkah.',
    ].join('\n\n'),
    status: 'SOLD_OUT',
    sizes: cloneGarmentSizes(),
  },
  {
    id: 'series-3',
    indexNumber: '03',
    seriesLabel: 'ARTICLE 03',
    seriesTitle: 'CHILDHOOD BECOMES SURVIVAL',
    printTitle: 'CHILDHOOD BECOMES SURVIVAL TEE',
    editionNumber: 'ARTICLE 03 / 04',
    year: '©2026',
    location: 'Matte Black · Enzyme Wash',
    image: '/src/assets/images/edited/edition_art3.jpg',
    galleryImage: '/src/assets/images/carousel/art3_01.jpg',
    carouselImages: [...DEFAULT_ARTICLE_CAROUSEL_IMAGES['series-3']],
    alt: 'Article 03: Portrait of a model in a black Childhood Becomes Survival graphic tee with crimson hands artwork',
    cameraSpecs: 'Cotton enzyme wash 24s · Plastisol screen print',
    paperStock:
      'Cotton enzyme wash 24s combed fabric for a softer handfeel, matte black tone, and breathable daily wear.',
    curatorialNote: [
      'Masa kecil seharusnya menjadi waktu bagi setiap anak untuk bermain, belajar, bermimpi, dan mengenal dunia tanpa harus memikirkan apa pun selain menjadi anak-anak. Namun, bagi mereka yang tumbuh di tengah peperangan, kenyataan berkata lain. Rumah yang seharusnya menjadi tempat berlindung berubah menjadi tempat yang penuh ketidakpastian. Kehidupan yang seharusnya dipenuhi tawa dan harapan justru diwarnai rasa takut, kehilangan, dan perjuangan untuk bertahan hidup.',
      'When Childhood Becomes Survival mengangkat realitas anak-anak yang harus menghadapi kerasnya perang di usia ketika mereka bahkan belum sepenuhnya memahami apa yang sedang terjadi. Mereka kehilangan kesempatan untuk menikmati masa kecil, terpisah dari keluarga, kehilangan tempat tinggal, bahkan harus mengubur mimpi-mimpi sederhana yang seharusnya bisa mereka raih. Di saat anak-anak lain sibuk memikirkan masa depan, sebagian dari mereka justru harus memikirkan bagaimana melewati hari esok.',
      'Melalui artikel ini, Orteca ingin mengajak kita melihat bahwa di balik setiap konflik, ada kehidupan anak-anak yang ikut terdampak dan masa depan yang terancam. Sebuah pengingat bahwa setiap anak, di mana pun mereka dilahirkan, berhak mendapatkan masa kecil yang aman, kesempatan untuk bermimpi, dan kebebasan untuk menjalani hidup. Karena tidak seharusnya ada anak yang harus belajar bertahan hidup sebelum sempat benar-benar menikmati masa kecilnya.',
    ].join('\n\n'),
    status: 'SOLD_OUT',
    sizes: cloneGarmentSizes(),
  },
  {
    id: 'series-4',
    indexNumber: '04',
    seriesLabel: 'ARTICLE 04',
    seriesTitle: 'UNWRITTEN BY OTHERS',
    printTitle: 'UNWRITTEN RINGER TEE',
    editionNumber: 'ARTICLE 04 / 04',
    year: '©2026',
    location: 'Closing Article 2026 · Pre-Order',
    image: '/src/assets/images/edited/edition_art4.jpg',
    galleryImage: '/src/assets/images/carousel/art4_01.jpg',
    carouselImages: [...DEFAULT_ARTICLE_CAROUSEL_IMAGES['series-4']],
    alt: 'Article 04: Models wearing white navy-trimmed Unwritten by Others ringer tees',
    cameraSpecs: 'Ringer T-Shirt & Apparel Series · Pre-Order Based',
    paperStock:
      'White ringer tee with cobalt collar and sleeve trim, crimson-navy typography, and swallow motif ("freedom is a choice").',
    curatorialNote:
      'Closing article of 2026. Merepresentasikan keberanian mengambil kendali atas kisah hidup sendiri tanpa didikte batasan orang lain.',
    status: 'PRE_ORDER',
    sizes: cloneGarmentSizes(),
    teeVariants: buildArticle4TeeVariants(cloneGarmentSizes()),
  },
];

export const FEATURED_ON_SALE_WORK = SERIES_WORKS[3];
export const HERO_SCARF_WORK = SERIES_WORKS[0];
export const HERO_NIGHT_WORK = SERIES_WORKS[2];
export const HERO_CROSSWALK_WORK = SERIES_WORKS[3];

export const DEFAULT_STORE_DATA: StoreData = {
  products: SERIES_WORKS,
  heroMedia: {
    profileImage: '/src/assets/images/series_1_stargazer_img7314.jpg',
    profileTitle: SERIES_WORKS[0].printTitle,
    profileAlt:
      'Model wearing royal blue Stargazer oversized graphic tee beside a spiral staircase',
    rightCardImage: '/src/assets/images/edition_onsale_img0450.jpg',
    rightCardTitle: FEATURED_ON_SALE_WORK.printTitle,
    rightCardAlt:
      'Two models wearing white navy-trimmed Unwritten by Others ringer tees',
    leftPortraitImage: '/src/assets/images/series_3_graphic_dscf2490.jpg',
    leftPortraitTitle: HERO_NIGHT_WORK.printTitle,
    leftPortraitAlt: HERO_NIGHT_WORK.alt,
  },
  promoPopup: {
    enabled: true,
    position: 'bottom-right',
    targetWorkId: FEATURED_ON_SALE_WORK.id,
    badgeText: 'ARTICLE 04 · PRE-ORDER OPEN',
    headline: 'Unwritten by Others closing article 2026 is open for pre-order.',
    ctaLabel: 'VIEW ARTICLE',
    autoHideSeconds: DEFAULT_PROMO_AUTO_HIDE_SECONDS,
  },
  orderEmail: 'abelagaphe@gmail.com',
  whatsappNumber: DEFAULT_WHATSAPP_NUMBER,
  qrisSettings: { ...DEFAULT_QRIS_SETTINGS },
  shippingZones: DEFAULT_SHIPPING_ZONES.map((zone) => ({ ...zone })),
};

const LEGACY_PRODUCT_TITLES = new Set([
  'STARGAZER BLUE TEE',
  'WHITE GRAPHIC TEES, PAVILION',
  'RED HANDS TEE, WOODLAND',
  'UNWRITTEN RINGER EDITION',
  'UNTITLED PRINT',
]);

const LEGACY_SERIES_TITLES = new Set([
  'PAVILION TRIO',
  'WOODLAND STUDY',
  'UNWRITTEN OTK',
  'UNTITLED SERIES',
]);

const LEGACY_NOTE_PREFIXES = [
  'Clean architectural staircase lines',
  'Weathered concrete shelter',
  'Deep forest canopy',
  'Twin Unwritten ringer tees photographed across outdoor',
  'Limited archival edition from the London collection.',
  'Orteca debut article ("The Beginning"), inspired by Vincent van Gogh',
  '"Dalam kebimbangan, lahir keberanian." Menggambarkan kedalaman pikiran',
  '"Born into conflict, raised by survival." Terinspirasi ketangguhan anak-anak',
];

const LEGACY_STATIC_EDITION_IMAGES = new Set([
  '/src/assets/images/series_1_stargazer_img7314.jpg',
  '/src/assets/images/series_2_lookbook_02.jpg',
  '/src/assets/images/series_3_graphic_dscf2490.jpg',
  '/src/assets/images/edition_onsale_img0450.jpg',
  'https://twk9eokbllipom3x.public.blob.vercel-storage.com/uploads/img-1796558988346-e66cfd05.jpg',
  'https://twk9eokbllipom3x.public.blob.vercel-storage.com/uploads/img-1796558900878-7f4c68f9.jpg',
  'https://twk9eokbllipom3x.public.blob.vercel-storage.com/uploads/img-1796533590650-a1409520.jpg',
  'https://twk9eokbllipom3x.public.blob.vercel-storage.com/uploads/img-1796561602581-72826c6d.jpg',
  '/uploads/img-1796457644579-45b4123c.jpg',
  '/uploads/img-1796460417354-494054a9.jpg',
  '/uploads/img-1796457275052-51ea87e2.jpg',
  '/uploads/img-1796457757365-1fb47fcb.jpg',
]);

const LEGACY_STATIC_GALLERY_IMAGES = new Set([
  '/src/assets/images/series_4_unwritten_img0385.jpg',
  'https://twk9eokbllipom3x.public.blob.vercel-storage.com/uploads/img-1796561539224-6dec7f64.jpg',
  'https://twk9eokbllipom3x.public.blob.vercel-storage.com/uploads/img-1796468986189-09081dc5.jpg',
  '/uploads/img-1796460308293-640e686d.jpg',
]);

// Upgrade untouched prior edition/gallery URLs on stored data without overwriting new Admin uploads.
export function migrateLegacyStoreData(input: StoreData): StoreData {
  const canonicalById = new Map(SERIES_WORKS.map((item) => [item.id, item]));

  const products = input.products.map((product, idx) => {
    const matchedCanonical = canonicalById.get(product.id);
    const canonical =
      matchedCanonical ?? SERIES_WORKS[idx] ?? SERIES_WORKS[0];
    const usesLegacyLabel = /^SERIES \d+$/i.test(product.seriesLabel.trim());
    const usesLegacySeriesTitle = LEGACY_SERIES_TITLES.has(
      product.seriesTitle.trim().toUpperCase()
    );
    const usesLegacyPrintTitle = LEGACY_PRODUCT_TITLES.has(
      product.printTitle.trim().toUpperCase()
    );
    const usesLegacyEditionNum = /^EDITION \d+ \/ 25$/i.test(
      product.editionNumber.trim()
    );
    const usesLegacyYear = product.year.trim() === '©2021';
    const usesLegacyLocation =
      product.location.trim() === 'London' ||
      /^Lookbook Series \d+/i.test(product.location.trim());
    const usesLegacySpecs =
      /^Editorial Lookbook Capture/i.test(product.cameraSpecs.trim()) ||
      /35mm Rangefinder|Leica/i.test(product.cameraSpecs);
    const usesLegacyPaper = /Hahnem|Photo Rag/i.test(product.paperStock);
    const usesLegacyNote = LEGACY_NOTE_PREFIXES.some((prefix) =>
      product.curatorialNote.startsWith(prefix)
    );
    const usesLegacyEditionImg =
      Boolean(matchedCanonical) &&
      LEGACY_STATIC_EDITION_IMAGES.has(product.image.trim());
    const trimmedGallery = product.galleryImage?.trim() || '';
    const usesLegacyGalleryImg =
      Boolean(matchedCanonical?.galleryImage) &&
      (LEGACY_STATIC_GALLERY_IMAGES.has(trimmedGallery) ||
        (usesLegacyEditionImg && !trimmedGallery));

    const hydratedCarouselImages = Array.isArray(product.carouselImages)
      ? product.carouselImages
          .map((url) => (typeof url === 'string' ? url.trim() : ''))
          .filter(Boolean)
      : matchedCanonical?.carouselImages
        ? [...matchedCanonical.carouselImages]
        : undefined;

    const shouldUpgradeSeries4Carousel =
      product.id === 'series-4' &&
      (usesLegacyEditionImg || usesLegacyGalleryImg) &&
      Array.isArray(hydratedCarouselImages) &&
      hydratedCarouselImages.length === 4 &&
      !hydratedCarouselImages.includes('/src/assets/images/carousel/art4_02.jpg');

    const nextCarouselImages =
      shouldUpgradeSeries4Carousel && matchedCanonical?.carouselImages
        ? [...matchedCanonical.carouselImages]
        : hydratedCarouselImages;

    const normalizedSizes = isLegacyPrintSizeList(product.sizes)
      ? cloneGarmentSizes()
      : product.sizes.map((sz) => ({
          ...sz,
          priceIdr: getOptionPriceIdr(sz),
        }));

    const existingVariants =
      product.id === 'series-4'
        ? buildArticle4TeeVariants(normalizedSizes)
        : Array.isArray(product.teeVariants) && product.teeVariants.length > 0
          ? product.teeVariants
          : undefined;

    const nextProduct: PhotoWork = {
      ...product,
      image: usesLegacyEditionImg ? canonical.image : product.image,
      ...(usesLegacyGalleryImg && canonical.galleryImage
        ? { galleryImage: canonical.galleryImage }
        : {}),
      ...(nextCarouselImages !== undefined
        ? { carouselImages: nextCarouselImages }
        : {}),
      ...(existingVariants ? { teeVariants: existingVariants } : {}),
      seriesLabel: usesLegacyLabel
        ? canonical.seriesLabel
        : product.seriesLabel,
      seriesTitle: usesLegacySeriesTitle
        ? canonical.seriesTitle
        : product.seriesTitle,
      printTitle: usesLegacyPrintTitle
        ? canonical.printTitle
        : product.printTitle,
      editionNumber: usesLegacyEditionNum
        ? canonical.editionNumber
        : product.editionNumber,
      year: usesLegacyYear ? canonical.year : product.year,
      location: usesLegacyLocation ? canonical.location : product.location,
      cameraSpecs: usesLegacySpecs ? canonical.cameraSpecs : product.cameraSpecs,
      paperStock: usesLegacyPaper ? canonical.paperStock : product.paperStock,
      curatorialNote: usesLegacyNote
        ? canonical.curatorialNote
        : product.curatorialNote,
      sizes: normalizedSizes,
    };

    if (usesLegacyEditionImg) {
      delete nextProduct.editionCrop;
    }
    if (usesLegacyGalleryImg) {
      delete nextProduct.galleryCrop;
    }

    return nextProduct;
  });

  const promoPopup: PromoPopupConfig = {
    ...input.promoPopup,
    badgeText:
      input.promoPopup.badgeText === 'EDITION AVAILABLE & PRE-ORDER'
        ? DEFAULT_STORE_DATA.promoPopup.badgeText
        : input.promoPopup.badgeText,
    headline:
      input.promoPopup.headline ===
      'Unwritten OTK Edition open for purchase and pre-order.'
        ? DEFAULT_STORE_DATA.promoPopup.headline
        : input.promoPopup.headline,
    ctaLabel:
      input.promoPopup.ctaLabel === 'VIEW EDITION'
        ? DEFAULT_STORE_DATA.promoPopup.ctaLabel
        : input.promoPopup.ctaLabel,
    autoHideSeconds: normalizePromoAutoHideSeconds(
      input.promoPopup.autoHideSeconds
    ),
  };

  const resolveHeroTitle = (title: string, fallbackTitle: string) =>
    LEGACY_PRODUCT_TITLES.has(title.trim().toUpperCase())
      ? fallbackTitle
      : title;

  const heroMedia: HeroMediaConfig = {
    ...input.heroMedia,
    profileTitle: resolveHeroTitle(
      input.heroMedia.profileTitle,
      SERIES_WORKS[0].printTitle
    ),
    rightCardTitle: resolveHeroTitle(
      input.heroMedia.rightCardTitle,
      FEATURED_ON_SALE_WORK.printTitle
    ),
    leftPortraitTitle: resolveHeroTitle(
      input.heroMedia.leftPortraitTitle,
      HERO_NIGHT_WORK.printTitle
    ),
  };

  const qrisSettings: QrisSettings = {
    enabled: Boolean(
      input.qrisSettings?.enabled ?? DEFAULT_QRIS_SETTINGS.enabled
    ),
    qrisImageUrl:
      typeof input.qrisSettings?.qrisImageUrl === 'string'
        ? input.qrisSettings.qrisImageUrl
        : DEFAULT_QRIS_SETTINGS.qrisImageUrl,
    merchantName:
      typeof input.qrisSettings?.merchantName === 'string' &&
      input.qrisSettings.merchantName.trim()
        ? input.qrisSettings.merchantName.trim()
        : DEFAULT_QRIS_SETTINGS.merchantName,
    instructions:
      typeof input.qrisSettings?.instructions === 'string' &&
      input.qrisSettings.instructions.trim()
        ? input.qrisSettings.instructions.trim()
        : DEFAULT_QRIS_SETTINGS.instructions,
    useUniqueCode: Boolean(
      input.qrisSettings?.useUniqueCode ?? DEFAULT_QRIS_SETTINGS.useUniqueCode
    ),
    paymentWindowHours:
      typeof input.qrisSettings?.paymentWindowHours === 'number' &&
      input.qrisSettings.paymentWindowHours > 0
        ? Math.min(168, Math.round(input.qrisSettings.paymentWindowHours))
        : DEFAULT_QRIS_SETTINGS.paymentWindowHours,
  };

  const shippingZones: ShippingZoneOption[] =
    Array.isArray(input.shippingZones) && input.shippingZones.length > 0
      ? input.shippingZones.map((zone, idx) => ({
          id:
            typeof zone?.id === 'string' && zone.id.trim()
              ? zone.id.trim()
              : `zone-${idx + 1}`,
          label:
            typeof zone?.label === 'string' && zone.label.trim()
              ? zone.label.trim()
              : `Zona ${idx + 1}`,
          description:
            typeof zone?.description === 'string' ? zone.description.trim() : '',
          priceIdr:
            typeof zone?.priceIdr === 'number' &&
            Number.isFinite(zone.priceIdr) &&
            zone.priceIdr >= 0
              ? Math.round(zone.priceIdr)
              : 0,
        }))
      : DEFAULT_SHIPPING_ZONES.map((zone) => ({ ...zone }));

  return {
    ...input,
    products,
    heroMedia,
    promoPopup,
    whatsappNumber: normalizeWhatsappNumber(input.whatsappNumber),
    qrisSettings,
    shippingZones,
  };
}
