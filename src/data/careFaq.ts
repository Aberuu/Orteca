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
    heading: 'ORDER & SHIPPING',
    align: 'count-right',
    items: [
      {
        id: 'ship-preorder',
        indexNumber: '01',
        title: 'PRE-ORDER PRODUCTION WINDOW',
        tag: 'PRE-ORDER',
        answer:
          'Sebagai brand independen berbasis Pre-Order ("Pre-Order Based"), Orteca memproduksi setiap artikel dalam batch terkurasi mengikuti jumlah pesanan masuk alih-alih menimbun stok massal. Seluruh tahapan mulai dari pemotongan bahan, proses sablon grafis, hingga pemeriksaan kualitas jahitan dikerjakan secara bertahap, dengan jadwal pembukaan batch serta pembaruan estimasi penyelesaian produksi yang diinformasikan langsung oleh Admin dan Instagram @orteca.company.',
      },
      {
        id: 'ship-ready',
        indexNumber: '02',
        title: 'READY STOCK DISPATCH',
        tag: 'READY STOCK',
        answer:
          'Apabila terdapat kuota siap kirim pada etalase Article Showcase atau penyesuaian ketersediaan ukuran, pesanan yang telah dikonfirmasi melalui WhatsApp Admin akan langsung melewati tahap pengecekan akhir kondisi kain dan pelipatan sebelum diserahkan ke pihak kurir. Sementara itu, artikel yang ditandai "Edition Sold Out" merupakan rilisan batch terdahulu yang sudah habis diproduksi dan kini tersimpan sebagai arsip dokumentasi brand.',
      },
      {
        id: 'ship-courier',
        indexNumber: '03',
        title: 'NATIONWIDE & EXPRESS COURIER',
        tag: 'DELIVERY',
        answer:
          'Pengiriman pesanan menjangkau berbagai wilayah di Indonesia menggunakan layanan ekspedisi reguler maupun pengiriman kilat sesuai jangkauan area tujuan dan preferensi Anda saat konfirmasi. Perhitungan biaya kirim ditentukan berdasarkan alamat lengkap serta kota penerima yang disampaikan kepada Admin, dan nomor resi pelacakan paket akan segera dibagikan melalui WhatsApp setelah pesanan berangkat dari lokasi pengiriman.',
      },
      {
        id: 'ship-checkout',
        indexNumber: '04',
        title: 'ORDER CONFIRMATION & WHATSAPP',
        tag: 'CHECKOUT',
        answer:
          'Mulai pesanan dengan memilih artikel yang masih terbuka beserta ukuran yang diinginkan di bagian Article Showcase atau Lookbook Gallery agar masuk ke panel Order Bag. Lengkapi nama pemesan, nomor WhatsApp aktif, serta kota tujuan pengiriman, lalu tekan tombol kirim untuk meneruskan ringkasan kode referensi (ORT-2026-xxxx) otomatis ke chat WhatsApp Admin resmi (+62 851-3448-2878) tanpa perlu menulis ulang daftar barang.',
      },
      {
        id: 'ship-exchange',
        indexNumber: '05',
        title: 'SIZE EXCHANGE & ISSUE HANDLING',
        tag: 'SUPPORT',
        answer:
          'Jika terjadi kesalahan pengiriman item, ketidaksesuaian pesanan, atau kendala kondisi fisik saat paket tiba, segera hubungi WhatsApp Admin (+62 851-3448-2878) disertai video unboxing lengkap dari kondisi segel awal tanpa terpotong. Pastikan produk masih dalam keadaan belum dicuci, belum dipakai beraktivitas, serta kelengkapan kemasan tetap utuh agar tim Admin dapat meninjau tindak lanjut penanganan atau penukaran sesuai stok batch yang tersedia.',
      },
      {
        id: 'ship-packaging',
        indexNumber: '06',
        title: 'PACKAGING & STORY ARCHIVE',
        tag: 'UNBOXING',
        answer:
          'Setiap paket Orteca disiapkan dengan pelindung luar yang rapi dan tahan lembap agar kaus terlindung dari debu maupun tekanan berlebih selama perjalanan ekspedisi. Karena setiap rilisan membawa pesan dan cerita di balik pola desainnya, Anda juga dapat membaca arsip konsep artikel mulai dari Stargazer, Grey Matter, Childhood Becomes Survival, hingga Unwritten by Others melalui situs ini, Instagram @orteca.company, maupun ortecagallery.blogspot.com.',
      },
    ],
  },
];
