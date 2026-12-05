export interface CareFaqItem {
  id: string;
  indexNumber: string;
  title: string;
  tag: string;
  answer: string;
}

export interface CareFaqCategory {
  id: 'care' | 'shipping';
  countLabel: string;
  heading: string;
  align: 'count-left' | 'count-right';
  items: CareFaqItem[];
}

export const CARE_FAQ_CATEGORIES: CareFaqCategory[] = [
  {
    id: 'care',
    countLabel: '06',
    heading: 'PRODUCT CARE',
    align: 'count-left',
    items: [
      {
        id: 'care-fabric',
        indexNumber: '01',
        title: 'COMBED 24S & ENZYME WASH',
        tag: 'FABRIC',
        answer:
          'Koleksi Orteca menggunakan Cotton combed 24s (Stargazer) dan Cotton enzyme wash 24s (Childhood Becomes Survival) yang lembut, sejuk dipakai harian, serta berpermukaan lebih halus.',
      },
      {
        id: 'care-washing',
        indexNumber: '02',
        title: 'COLD WASH INSIDE OUT',
        tag: 'WASHING',
        answer:
          'Balik kaus sebelum dicuci dengan air dingin dan deterjen ringan tanpa pemutih. Gunakan putaran lembut atau cuci tangan agar serat kain tidak cepat melar.',
      },
      {
        id: 'care-print',
        indexNumber: '03',
        title: 'GRAPHIC SCREENPRINT CARE',
        tag: 'PRINT',
        answer:
          'Hindari menyikat atau memeras langsung pada area sablon grafis. Perawatan lembut menjaga detail garis dan ketajaman warna tetap utuh lebih lama.',
      },
      {
        id: 'care-drying',
        indexNumber: '04',
        title: 'AIR DRY IN SHADE',
        tag: 'DRYING',
        answer:
          'Keringkan dengan cara diangin-anginkan di tempat teduh tanpa mesin pengering bersuhu tinggi agar penyusutan kain tetap minimal dan warna gelap tidak memudar.',
      },
      {
        id: 'care-ironing',
        indexNumber: '05',
        title: 'LOW-HEAT REVERSE IRON',
        tag: 'IRONING',
        answer:
          'Setrika dengan suhu rendah dari bagian dalam kaus dan jangan pernah menekan pelat setrika panas secara langsung di atas permukaan sablon.',
      },
      {
        id: 'care-sizing',
        indexNumber: '06',
        title: 'SIZE CHART & FIT GUIDE',
        tag: 'SIZING',
        answer:
          'Artikel tersedia dalam ukuran S, M, L, dan XL dengan siluet oversized/boxy khas Orteca. Detail dimensi centimeter tersedia di Highlight "Size Chart" Instagram @orteca.company atau via WhatsApp Admin.',
      },
    ],
  },
  {
    id: 'shipping',
    countLabel: '06',
    heading: 'ORDER & SHIPPING',
    align: 'count-right',
    items: [
      {
        id: 'ship-preorder',
        indexNumber: '01',
        title: 'PRE-ORDER PRODUCTION WINDOW',
        tag: '7-14 DAYS',
        answer:
          'Untuk item berstatus Pre-Order, proses produksi hingga pengecekan kualitas membutuhkan waktu sekitar 7 hingga 14 hari kerja sebelum paket dikirimkan.',
      },
      {
        id: 'ship-ready',
        indexNumber: '02',
        title: 'READY STOCK DISPATCH',
        tag: '1-2 DAYS',
        answer:
          'Pesanan untuk stok yang tersedia diproses dan diserahkan ke kurir maksimal dalam 1 hingga 2 hari kerja setelah konfirmasi pesanan diterima.',
      },
      {
        id: 'ship-courier',
        indexNumber: '03',
        title: 'NATIONWIDE & EXPRESS COURIER',
        tag: 'DELIVERY',
        answer:
          'Pengiriman menjangkau seluruh Indonesia menggunakan layanan reguler maupun ekspres, serta nomor resi akan dikirim setelah paket berangkat.',
      },
      {
        id: 'ship-checkout',
        indexNumber: '04',
        title: 'ORDER CONFIRMATION & WHATSAPP',
        tag: 'CHECKOUT',
        answer:
          'Pilih artikel dan ukuran dari etalase untuk masuk ke Bag, lalu kirim ringkasan pesanan langsung ke WhatsApp Admin (+62 851-3448-2878) atau salin detail order untuk konfirmasi.',
      },
      {
        id: 'ship-exchange',
        indexNumber: '05',
        title: 'SIZE EXCHANGE POLICY',
        tag: '7 DAYS',
        answer:
          'Penukaran ukuran berlaku hingga 7 hari sejak paket diterima selama produk belum dicuci, belum dipakai beraktivitas, serta hangtag dan kemasan masih lengkap.',
      },
      {
        id: 'ship-packaging',
        indexNumber: '06',
        title: 'PACKAGING & CARE CARD',
        tag: 'UNBOXING',
        answer:
          'Setiap paket dikemas dengan lapisan pelindung luar agar rapi saat tiba, lengkap bersama kartu nomor seri edisi dan panduan singkat perawatan bahan.',
      },
    ],
  },
];
