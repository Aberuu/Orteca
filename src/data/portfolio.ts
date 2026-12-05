import { ImageCrop } from '../lib/imageCrop.js';

export {
  DEFAULT_EDITION_CROP,
  DEFAULT_GALLERY_CROP,
  DEFAULT_HERO_CROP,
} from '../lib/imageCrop.js';
export type { ImageCrop } from '../lib/imageCrop.js';

export type ProductSaleStatus = 'BOTH' | 'ON_SALE' | 'PRE_ORDER' | 'SOLD_OUT';

export interface PrintSizeOption {
  label: string;
  dimensionsCm: string;
  priceGbp: number;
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
  editionCrop?: ImageCrop;
  galleryCrop?: ImageCrop;
  alt: string;
  cameraSpecs: string;
  paperStock: string;
  curatorialNote: string;
  status: ProductSaleStatus;
  sizes: PrintSizeOption[];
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
}

export interface StoreData {
  products: PhotoWork[];
  heroMedia: HeroMediaConfig;
  promoPopup: PromoPopupConfig;
  orderEmail: string;
}

export const HERO_PROFILE_IMAGE: PhotoWork = {
  id: 'series-1-study',
  indexNumber: '00',
  seriesLabel: 'ARCHIVE STUDY',
  seriesTitle: 'STARGAZER',
  printTitle: 'STARGAZER BLUE TEE',
  editionNumber: 'EDITION 01 / 25',
  year: '©2021',
  location: 'Lookbook Archive',
  image: '/src/assets/images/series_1_stargazer_img7314.jpg',
  alt: 'Model wearing royal blue Stargazer oversized graphic tee beside a spiral staircase',
  cameraSpecs: 'Editorial Lookbook Capture · Studio Archive',
  paperStock:
    'Signed & numbered Hahnemühle Photo Rag 308gsm archival print.',
  curatorialNote:
    'Cobalt graphic tee contrasted against curved white interior steps and filtered daylight.',
  status: 'BOTH',
  sizes: [
    { label: '50×70', dimensionsCm: '50 × 70 cm', priceGbp: 240 },
    { label: '70×100', dimensionsCm: '70 × 100 cm', priceGbp: 380 },
  ],
};

export const SERIES_WORKS: PhotoWork[] = [
  {
    id: 'series-1',
    indexNumber: '01',
    seriesLabel: 'SERIES 1',
    seriesTitle: 'STARGAZER',
    printTitle: 'STARGAZER BLUE TEE',
    editionNumber: 'EDITION 02 / 25',
    year: '©2021',
    location: 'Lookbook Series 01',
    image: '/src/assets/images/series_1_stargazer_img7314.jpg',
    alt: 'Series 1: Model wearing royal blue Stargazer graphic tee beside a spiral staircase',
    cameraSpecs: 'Editorial Lookbook Capture · Series 01',
    paperStock:
      'Signed & numbered Hahnemühle Photo Rag 308gsm archival print.',
    curatorialNote:
      'Clean architectural staircase lines paired with a bold cobalt Stargazer graphic silhouette.',
    status: 'BOTH',
    sizes: [
      { label: '50×70', dimensionsCm: '50 × 70 cm', priceGbp: 240 },
      { label: '70×100', dimensionsCm: '70 × 100 cm', priceGbp: 380 },
    ],
  },
  {
    id: 'series-2',
    indexNumber: '02',
    seriesLabel: 'SERIES 2',
    seriesTitle: 'PAVILION TRIO',
    printTitle: 'WHITE GRAPHIC TEES, PAVILION',
    editionNumber: 'EDITION 03 / 25',
    year: '©2021',
    location: 'Lookbook Series 02',
    image: '/src/assets/images/series_2_lookbook_02.jpg',
    alt: 'Series 2: Three models wearing matching white illustrated graphic tees under a concrete pavilion',
    cameraSpecs: 'Editorial Lookbook Capture · Series 02',
    paperStock:
      'Signed & numbered Hahnemühle Photo Rag 308gsm archival print.',
    curatorialNote:
      'Weathered concrete shelter and wild greenery framing the white graphic capsule trio.',
    status: 'BOTH',
    sizes: [
      { label: '50×70', dimensionsCm: '50 × 70 cm', priceGbp: 240 },
      { label: '70×100', dimensionsCm: '70 × 100 cm', priceGbp: 380 },
    ],
  },
  {
    id: 'series-3',
    indexNumber: '03',
    seriesLabel: 'SERIES 3',
    seriesTitle: 'WOODLAND STUDY',
    printTitle: 'RED HANDS TEE, WOODLAND',
    editionNumber: 'EDITION 04 / 25',
    year: '©2021',
    location: 'Lookbook Series 03',
    image: '/src/assets/images/series_3_graphic_dscf2490.jpg',
    alt: 'Series 3: Portrait of a model in a black graphic tee with red illustrated hands in woodland',
    cameraSpecs: 'Editorial Lookbook Capture · Series 03',
    paperStock:
      'Signed & numbered Hahnemühle Photo Rag 308gsm archival print.',
    curatorialNote:
      'Deep forest canopy highlights the crimson chest artwork on heavyweight matte black jersey.',
    status: 'BOTH',
    sizes: [
      { label: '50×70', dimensionsCm: '50 × 70 cm', priceGbp: 240 },
      { label: '70×100', dimensionsCm: '70 × 100 cm', priceGbp: 380 },
    ],
  },
  {
    id: 'series-4',
    indexNumber: '04',
    seriesLabel: 'SERIES 4',
    seriesTitle: 'UNWRITTEN OTK',
    printTitle: 'UNWRITTEN RINGER EDITION',
    editionNumber: 'EDITION 01 / 25',
    year: '©2021',
    location: 'Lookbook Series 04 · On Sale',
    image: '/src/assets/images/edition_onsale_img0450.jpg',
    galleryImage: '/src/assets/images/series_4_unwritten_img0385.jpg',
    alt: 'Series 4: Two models wearing white navy-trimmed Unwritten ringer tees',
    cameraSpecs: 'Editorial Lookbook Capture · Series 04',
    paperStock:
      'Signed & numbered Hahnemühle Photo Rag 308gsm archival print.',
    curatorialNote:
      'Twin Unwritten ringer tees photographed across outdoor concrete steps and neighbourhood courts.',
    status: 'BOTH',
    sizes: [
      { label: '50×70', dimensionsCm: '50 × 70 cm', priceGbp: 240 },
      { label: '70×100', dimensionsCm: '70 × 100 cm', priceGbp: 380 },
    ],
  },
];

export const FEATURED_ON_SALE_WORK = SERIES_WORKS[3];
export const HERO_SCARF_WORK = SERIES_WORKS[0];
export const HERO_NIGHT_WORK = SERIES_WORKS[2];
export const HERO_CROSSWALK_WORK = SERIES_WORKS[3];

export const DEFAULT_STORE_DATA: StoreData = {
  products: SERIES_WORKS,
  heroMedia: {
    profileImage: SERIES_WORKS[0].image,
    profileTitle: SERIES_WORKS[0].printTitle,
    profileAlt: SERIES_WORKS[0].alt,
    rightCardImage: FEATURED_ON_SALE_WORK.image,
    rightCardTitle: FEATURED_ON_SALE_WORK.printTitle,
    rightCardAlt: FEATURED_ON_SALE_WORK.alt,
    leftPortraitImage: HERO_NIGHT_WORK.image,
    leftPortraitTitle: HERO_NIGHT_WORK.printTitle,
    leftPortraitAlt: HERO_NIGHT_WORK.alt,
  },
  promoPopup: {
    enabled: true,
    position: 'bottom-right',
    targetWorkId: FEATURED_ON_SALE_WORK.id,
    badgeText: 'EDITION AVAILABLE & PRE-ORDER',
    headline: 'Unwritten OTK Edition open for purchase and pre-order.',
    ctaLabel: 'VIEW EDITION',
  },
  orderEmail: 'abelagaphe@gmail.com',
};
