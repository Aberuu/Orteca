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
          'Setiap artikel Orteca dirancang mengikuti prinsip "Made with intention, chosen for comfort" menggunakan pilihan kain Cotton combed 24s seperti pada rilisan Stargazer dan Cotton enzyme wash 24s pada Childhood Becomes Survival yang lembut serta breathable untuk aktivitas harian. Perlakuan enzyme wash membantu mengurangi bulu halus di permukaan serat sehingga tekstur terasa lebih rapi, karakter warna hitam tampak lebih matang, dan kaus langsung terasa nyaman sejak pertama kali dipakai.',
      },
      {
        id: 'care-washing',
        indexNumber: '02',
        title: 'COLD WASH INSIDE OUT',
        tag: 'WASHING',
        answer:
          'Selalu balik bagian dalam kaus ke luar sebelum mencuci dengan air dingin dan deterjen cair ringan tanpa kandungan pemutih keras agar serat katun 24s tidak cepat melar maupun berbulu. Pilih pencucian tangan yang lembut atau mode mesin berputaran rendah, serta pisahkan kaus berwarna biru benhur, hitam pekat, dan ringer putih dari pakaian lain guna menjaga kebersihan trim kerah dan ketahanan warna kain tetap konsisten.',
      },
      {
        id: 'care-print',
        indexNumber: '03',
        title: 'GRAPHIC SCREENPRINT CARE',
        tag: 'PRINT',
        answer:
          'Grafis pada artikel seperti sablon plastisol Stargazer hingga artwork depan dan belakang Childhood Becomes Survival membutuhkan perlakuan lembut agar detail garis serta lapisan tintanya tetap utuh dalam pemakaian jangka panjang. Hindari menyikat, mengucek kasar, atau memeras langsung tepat pada area cetak maupun jahitan rib, dan bila terdapat noda lokal cukup tepuk perlahan area sekitarnya tanpa menggosok permukaan artwork.',
      },
      {
        id: 'care-drying',
        indexNumber: '04',
        title: 'AIR DRY IN SHADE',
        tag: 'DRYING',
        answer:
          'Keringkan kaus dengan cara diangin-anginkan secara alami di tempat teduh yang memiliki sirkulasi udara baik tanpa menggunakan mesin pengering bersuhu tinggi. Menjauhkan pakaian dari paparan terik matahari langsung dalam waktu lama mencegah penyusutan serat katun berlebih serta menjaga pigmen gelap dan efek wash tidak cepat kusam, sekaligus menjaga garis bahu tetap rapi ketika digantung lewat lipatan tengah badan kaus.',
      },
      {
        id: 'care-ironing',
        indexNumber: '05',
        title: 'LOW-HEAT REVERSE IRON',
        tag: 'IRONING',
        answer:
          'Setrika kaus dalam kondisi sudah kering sempurna dengan pengaturan suhu rendah hingga sedang dari sisi bagian dalam agar permukaan serat tetap halus tanpa risiko panas berlebih. Jangan pernah menekan pelat setrika panas secara langsung di atas sablon plastisol maupun cetakan grafis agar lapisan tinta tidak meleleh, retak, atau menempel pada alas setrika; gunakan kain pelapis tipis apabila perlu merapikan area di sekitar tepi cetak.',
      },
      {
        id: 'care-sizing',
        indexNumber: '06',
        title: 'SIZE CHART & FIT GUIDE',
        tag: 'SIZING',
        answer:
          'Artikel Orteca tersedia dalam pilihan ukuran S, M, L, dan XL dengan pendekatan siluet santai hingga oversized yang nyaman untuk dipakai tunggal maupun layering harian. Sebelum melakukan konfirmasi pesanan Pre-Order, pastikan Anda meninjau panduan ukuran resmi pada Highlight "Size Chart" di Instagram @orteca.company atau berkonsultasi langsung bersama WhatsApp Admin (+62 851-3448-2878) untuk menyesuaikan preferensi panjang dan lebar badan.',
      },
    ],
  },
  {
    id: 'shipping',
    countLabel: '06',
    heading: 'HOW TO ORDER',
    align: 'count-right',
    items: [
      {
        id: 'order-select',
        indexNumber: '01',
        title: 'SELECT ARTICLE & GARMENT SIZE',
        tag: 'STEP 01',
        answer:
          'Pilih artikel yang masih terbuka pada bagian Article Showcase atau Lookbook Gallery, lalu tentukan ukuran baju (misalnya S, M, L, XL, atau XXL) sebelum menekan tombol PRE-ORDER maupun ORDER NOW agar masuk ke Order Bag. Isi keranjang dan draf form Anda tersimpan otomatis di perangkat sehingga tetap aman apabila halaman ter-refresh sebelum checkout.',
      },
      {
        id: 'order-form',
        indexNumber: '02',
        title: 'COMPLETE FORM & SHIPPING ZONE',
        tag: 'STEP 02',
        answer:
          'Buka panel Order Bag untuk meninjau daftar item dan jumlah pesanan, lalu lengkapi nama pemesan, alamat email aktif, nomor WhatsApp, alamat pengiriman lengkap, kota tujuan, serta zona ongkos kirim (Jabodetabek, Pulau Jawa, atau Luar Jawa). Sistem akan menghitung otomatis subtotal artikel, tarif ongkir zona, serta estimasi tagihan akhir dalam satuan IDR.',
      },
      {
        id: 'order-payment',
        indexNumber: '03',
        title: 'QRIS PAYMENT OR WHATSAPP ADMIN',
        tag: 'STEP 03',
        answer:
          'Tekan CHECKOUT & BAYAR QRIS untuk menerbitkan kode order (ORT-2026-xxxxxx), kode unik transfer 3 digit, dan kode QRIS dengan batas waktu pembayaran 24 jam. Apabila artikel berlabel harga VIA WA ADMIN (IDR 0), ringkasan pesanan akan diteruskan langsung ke chat WhatsApp Admin resmi (+62 851-3448-2878) untuk konfirmasi harga dan ketersediaan.',
      },
      {
        id: 'order-proof',
        indexNumber: '04',
        title: 'UPLOAD PROOF & TRACK VIA CEK ORDER',
        tag: 'STEP 04',
        answer:
          'Setelah melakukan transfer sesuai nominal total QRIS, unggah foto atau screenshot bukti pembayaran langsung pada jendela modal tagihan. Bila sempat berpindah ke aplikasi m-banking atau e-wallet dan halaman ter-refresh, tagihan aktif otomatis terbuka kembali atau dapat dilacak kapan saja lewat menu CEK ORDER menggunakan kode pesanan serta email/WhatsApp Anda.',
      },
      {
        id: 'order-production',
        indexNumber: '05',
        title: 'PRE-ORDER BATCH & SHIPPING DISPATCH',
        tag: 'PRODUCTION',
        answer:
          'Setelah pembayaran diverifikasi Admin (LUNAS / PO), pesanan memasuki tahap produksi batch Pre-Order (PRODUKSI PO) atau persiapan pengiriman untuk kuota Ready Stock. Pengiriman menjangkau seluruh Indonesia via ekspedisi reguler maupun kilat, dan nomor resi pelacakan (DIKIRIM) dapat dipantau langsung di CEK ORDER serta dikirim ke WhatsApp/email.',
      },
      {
        id: 'order-support',
        indexNumber: '06',
        title: 'SIZE EXCHANGE & ISSUE HANDLING',
        tag: 'SUPPORT',
        answer:
          'Pastikan Anda meninjau panduan ukuran resmi pada Highlight "Size Chart" di Instagram @orteca.company sebelum memesan. Apabila terjadi salah kirim item atau kendala kondisi fisik saat paket diterima, segera hubungi WhatsApp Admin (+62 851-3448-2878) dengan melampirkan video unboxing utuh dari kondisi segel awal tanpa terpotong.',
      },
    ],
  },
];
