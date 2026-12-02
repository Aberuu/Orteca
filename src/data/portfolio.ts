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
  rightCardImage: string;
  rightCardTitle: string;
  rightCardAlt: string;
  leftPortraitImage: string;
  leftPortraitTitle: string;
  leftPortraitAlt: string;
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
  id: 'bw-profile',
  indexNumber: '00',
  seriesLabel: 'ARCHIVE STUDY',
  seriesTitle: 'CITY ARCHIVE',
  printTitle: 'SIDE PROFILE, FLEET STREET',
  editionNumber: 'EDITION 05 / 25',
  year: '©2021',
  location: 'Fleet Street, London',
  image: '/src/assets/images/photo_bw_profile_1796180043887.jpg',
  alt: 'Monochrome side-profile street portrait of a pedestrian walking past dark architectural stone',
  cameraSpecs: 'Leica M6 · 50mm Summicron · Ilford HP5 400 · f/4 · 1/500s',
  paperStock:
    'Signed & numbered Hahnemühle Photo Rag Baryta 315gsm silver-toned pigment print.',
  curatorialNote:
    'Captured along Fleet Street after morning rain. Side window illumination separates figure from weathered Portland stone.',
  status: 'BOTH',
  sizes: [
    { label: '50×70', dimensionsCm: '50 × 70 cm', priceGbp: 240 },
    { label: '70×100', dimensionsCm: '70 × 100 cm', priceGbp: 380 },
  ],
};

export const SERIES_WORKS: PhotoWork[] = [
  {
    id: 'london-faces',
    indexNumber: '01',
    seriesLabel: 'SERIES 1',
    seriesTitle: 'LONDON FACES',
    printTitle: 'ORANGE SCARF, SHOREDITCH',
    editionNumber: 'EDITION 02 / 25',
    year: '©2021',
    location: 'Redchurch Street, London',
    image: '/src/assets/images/photo_scarf_portrait_1796180044308.jpg',
    alt: 'Series 1: Street portrait of woman in orange scarf shielding eyes from sun',
    cameraSpecs: 'Leica M6 · 35mm Summilux · Kodak Portra 400 · f/2.8 · 1/1000s',
    paperStock:
      'Signed & numbered Hahnemühle Photo Rag 308gsm archival pigment print.',
    curatorialNote:
      'Low autumn sunlight cutting through Brick Lane corridors illuminates silk and gesture in a fleeting half-second.',
    status: 'BOTH',
    sizes: [
      { label: '50×70', dimensionsCm: '50 × 70 cm', priceGbp: 240 },
      { label: '70×100', dimensionsCm: '70 × 100 cm', priceGbp: 380 },
    ],
  },
  {
    id: 'night-light',
    indexNumber: '02',
    seriesLabel: 'SERIES 2',
    seriesTitle: 'NIGHT LIGHT',
    printTitle: 'SOHO DOORWAY, W1',
    editionNumber: 'EDITION 03 / 25',
    year: '©2021',
    location: 'Greek Street, Soho, London',
    image: '/src/assets/images/photo_cigarette_portrait_1796180045465.jpg',
    alt: 'Series 2: Editorial street portrait of woman with cigarette outside Soho doorway',
    cameraSpecs: 'Leica M6 · 35mm Summilux · Cinestill 800T · f/1.4 · 1/60s',
    paperStock:
      'Signed & numbered Hahnemühle Photo Rag 308gsm archival pigment print.',
    curatorialNote:
      'Tungsten doorway light and neon spill converge on wet cobblestones at closing hour in Soho.',
    status: 'BOTH',
    sizes: [
      { label: '50×70', dimensionsCm: '50 × 70 cm', priceGbp: 240 },
      { label: '70×100', dimensionsCm: '70 × 100 cm', priceGbp: 380 },
    ],
  },
  {
    id: 'weather-theatres',
    indexNumber: '03',
    seriesLabel: 'SERIES 3',
    seriesTitle: 'WEATHER THEATRES',
    printTitle: 'BARBICAN SHADOW, EC2',
    editionNumber: 'EDITION 04 / 25',
    year: '©2021',
    location: 'Barbican Estate, London',
    image: '/src/assets/images/photo_trench_shadow_1796180045208.jpg',
    alt: 'Series 3: Person in brown leather coat casting sharp diagonal shadow',
    cameraSpecs: 'Leica M6 · 28mm Elmarit · Kodak Portra 160 · f/5.6 · 1/250s',
    paperStock:
      'Signed & numbered Hahnemühle Photo Rag 308gsm archival pigment print.',
    curatorialNote:
      'Brutalist concrete terraces act as a stage floor for sudden cloud breaks and elongated late-afternoon geometry.',
    status: 'BOTH',
    sizes: [
      { label: '50×70', dimensionsCm: '50 × 70 cm', priceGbp: 240 },
      { label: '70×100', dimensionsCm: '70 × 100 cm', priceGbp: 380 },
    ],
  },
  {
    id: 'crosswalk',
    indexNumber: '04',
    seriesLabel: 'SERIES 4',
    seriesTitle: 'CROSSWALK',
    printTitle: 'ORANGE HOODIE, LONDON',
    editionNumber: 'EDITION 01 / 25',
    year: '©2021',
    location: 'Oxford Circus, London',
    image: '/src/assets/images/photo_orange_hoodie_1796180045847.jpg',
    alt: 'Series 4: Person in burnt-orange hoodie sitting by crosswalk',
    cameraSpecs: 'Leica M6 · 35mm Summicron · Kodak Portra 400 · f/2.8 · 1/125s',
    paperStock:
      'Signed & numbered Hahnemühle Photo Rag 308gsm archival pigment print.',
    curatorialNote:
      'A still moment at dusk beside painted crossing lines, anchored by burnt-orange fabric against slate asphalt.',
    status: 'BOTH',
    sizes: [
      { label: '50×70', dimensionsCm: '50 × 70 cm', priceGbp: 240 },
      { label: '70×100', dimensionsCm: '70 × 100 cm', priceGbp: 380 },
    ],
  },
];

export const FEATURED_ON_SALE_WORK = SERIES_WORKS[3];
export const HERO_SCARF_WORK = SERIES_WORKS[0];
export const HERO_CROSSWALK_WORK = SERIES_WORKS[3];

export const DEFAULT_STORE_DATA: StoreData = {
  products: SERIES_WORKS,
  heroMedia: {
    profileImage: HERO_PROFILE_IMAGE.image,
    profileTitle: HERO_PROFILE_IMAGE.printTitle,
    profileAlt: HERO_PROFILE_IMAGE.alt,
    rightCardImage: HERO_CROSSWALK_WORK.image,
    rightCardTitle: HERO_CROSSWALK_WORK.printTitle,
    rightCardAlt: HERO_CROSSWALK_WORK.alt,
    leftPortraitImage: HERO_SCARF_WORK.image,
    leftPortraitTitle: HERO_SCARF_WORK.printTitle,
    leftPortraitAlt: HERO_SCARF_WORK.alt,
  },
  promoPopup: {
    enabled: true,
    position: 'bottom-right',
    targetWorkId: FEATURED_ON_SALE_WORK.id,
    badgeText: 'EDITION AVAILABLE & PRE-ORDER',
    headline: 'Signed London archival prints open for reservation.',
    ctaLabel: 'VIEW EDITION',
  },
  orderEmail: 'abelagaphe@gmail.com',
};
