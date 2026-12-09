import { ShippingZoneOption } from './orders.js';

export type IndonesiaShippingZoneKey = 'jabodetabek' | 'jawa' | 'luar-jawa';

export interface IndonesiaProvince {
  id: string;
  name: string;
  defaultZoneId: IndonesiaShippingZoneKey;
  cities: readonly string[];
}

export const JABODETABEK_CITIES = new Set<string>([
  "Kabupaten Kepulauan Seribu",
  "Kota Jakarta Pusat",
  "Kota Jakarta Utara",
  "Kota Jakarta Barat",
  "Kota Jakarta Selatan",
  "Kota Jakarta Timur",
  "Kabupaten Bogor",
  "Kota Bogor",
  "Kota Depok",
  "Kabupaten Bekasi",
  "Kota Bekasi",
  "Kabupaten Tangerang",
  "Kota Tangerang",
  "Kota Tangerang Selatan"
]);

export const INDONESIA_PROVINCES: readonly IndonesiaProvince[] = [
  {
    "id": "11",
    "name": "Aceh",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Aceh Barat",
      "Kabupaten Aceh Barat Daya",
      "Kabupaten Aceh Besar",
      "Kabupaten Aceh Jaya",
      "Kabupaten Aceh Selatan",
      "Kabupaten Aceh Singkil",
      "Kabupaten Aceh Tamiang",
      "Kabupaten Aceh Tengah",
      "Kabupaten Aceh Tenggara",
      "Kabupaten Aceh Timur",
      "Kabupaten Aceh Utara",
      "Kabupaten Bener Meriah",
      "Kabupaten Bireuen",
      "Kabupaten Gayo Lues",
      "Kabupaten Nagan Raya",
      "Kabupaten Pidie",
      "Kabupaten Pidie Jaya",
      "Kabupaten Simeulue",
      "Kota Banda Aceh",
      "Kota Langsa",
      "Kota Lhokseumawe",
      "Kota Sabang",
      "Kota Subulussalam"
    ]
  },
  {
    "id": "51",
    "name": "Bali",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Badung",
      "Kabupaten Bangli",
      "Kabupaten Buleleng",
      "Kabupaten Gianyar",
      "Kabupaten Jembrana",
      "Kabupaten Karangasem",
      "Kabupaten Klungkung",
      "Kabupaten Tabanan",
      "Kota Denpasar"
    ]
  },
  {
    "id": "36",
    "name": "Banten",
    "defaultZoneId": "jawa",
    "cities": [
      "Kabupaten Lebak",
      "Kabupaten Pandeglang",
      "Kabupaten Serang",
      "Kabupaten Tangerang",
      "Kota Cilegon",
      "Kota Serang",
      "Kota Tangerang",
      "Kota Tangerang Selatan"
    ]
  },
  {
    "id": "17",
    "name": "Bengkulu",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Bengkulu Selatan",
      "Kabupaten Bengkulu Tengah",
      "Kabupaten Bengkulu Utara",
      "Kabupaten Kaur",
      "Kabupaten Kepahiang",
      "Kabupaten Lebong",
      "Kabupaten Mukomuko",
      "Kabupaten Rejang Lebong",
      "Kabupaten Seluma",
      "Kota Bengkulu"
    ]
  },
  {
    "id": "34",
    "name": "DI Yogyakarta",
    "defaultZoneId": "jawa",
    "cities": [
      "Kabupaten Bantul",
      "Kabupaten Gunungkidul",
      "Kabupaten Kulon Progo",
      "Kabupaten Sleman",
      "Kota Yogyakarta"
    ]
  },
  {
    "id": "31",
    "name": "DKI Jakarta",
    "defaultZoneId": "jabodetabek",
    "cities": [
      "Kabupaten Kepulauan Seribu",
      "Kota Jakarta Barat",
      "Kota Jakarta Pusat",
      "Kota Jakarta Selatan",
      "Kota Jakarta Timur",
      "Kota Jakarta Utara"
    ]
  },
  {
    "id": "75",
    "name": "Gorontalo",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Boalemo",
      "Kabupaten Bone Bolango",
      "Kabupaten Gorontalo",
      "Kabupaten Gorontalo Utara",
      "Kabupaten Pohuwato",
      "Kota Gorontalo"
    ]
  },
  {
    "id": "15",
    "name": "Jambi",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten  Merangin",
      "Kabupaten  Muaro Jambi",
      "Kabupaten Batanghari",
      "Kabupaten Bungo",
      "Kabupaten Kerinci",
      "Kabupaten Sarolangun",
      "Kabupaten Tanjung Jabung Barat",
      "Kabupaten Tanjung Jabung Timur",
      "Kabupaten Tebo",
      "Kota Jambi",
      "Kota Sungai Penuh"
    ]
  },
  {
    "id": "32",
    "name": "Jawa Barat",
    "defaultZoneId": "jawa",
    "cities": [
      "Kabupaten Bandung",
      "Kabupaten Bandung Barat",
      "Kabupaten Bekasi",
      "Kabupaten Bogor",
      "Kabupaten Ciamis",
      "Kabupaten Cianjur",
      "Kabupaten Cirebon",
      "Kabupaten Garut",
      "Kabupaten Indramayu",
      "Kabupaten Karawang",
      "Kabupaten Kuningan",
      "Kabupaten Majalengka",
      "Kabupaten Pangandaran",
      "Kabupaten Purwakarta",
      "Kabupaten Subang",
      "Kabupaten Sukabumi",
      "Kabupaten Sumedang",
      "Kabupaten Tasikmalaya",
      "Kota Bandung",
      "Kota Banjar",
      "Kota Bekasi",
      "Kota Bogor",
      "Kota Cimahi",
      "Kota Cirebon",
      "Kota Depok",
      "Kota Sukabumi",
      "Kota Tasikmalaya"
    ]
  },
  {
    "id": "33",
    "name": "Jawa Tengah",
    "defaultZoneId": "jawa",
    "cities": [
      "Kabupaten Banjarnegara",
      "Kabupaten Banyumas",
      "Kabupaten Batang",
      "Kabupaten Blora",
      "Kabupaten Boyolali",
      "Kabupaten Brebes",
      "Kabupaten Cilacap",
      "Kabupaten Demak",
      "Kabupaten Grobogan",
      "Kabupaten Jepara",
      "Kabupaten Karanganyar",
      "Kabupaten Kebumen",
      "Kabupaten Kendal",
      "Kabupaten Klaten",
      "Kabupaten Kudus",
      "Kabupaten Magelang",
      "Kabupaten Pati",
      "Kabupaten Pekalongan",
      "Kabupaten Pemalang",
      "Kabupaten Purbalingga",
      "Kabupaten Purworejo",
      "Kabupaten Rembang",
      "Kabupaten Semarang",
      "Kabupaten Sragen",
      "Kabupaten Sukoharjo",
      "Kabupaten Tegal",
      "Kabupaten Temanggung",
      "Kabupaten Wonogiri",
      "Kabupaten Wonosobo",
      "Kota Magelang",
      "Kota Pekalongan",
      "Kota Salatiga",
      "Kota Semarang",
      "Kota Surakarta",
      "Kota Tegal"
    ]
  },
  {
    "id": "35",
    "name": "Jawa Timur",
    "defaultZoneId": "jawa",
    "cities": [
      "Kabupaten Bangkalan",
      "Kabupaten Banyuwangi",
      "Kabupaten Blitar",
      "Kabupaten Bojonegoro",
      "Kabupaten Bondowoso",
      "Kabupaten Gresik",
      "Kabupaten Jember",
      "Kabupaten Jombang",
      "Kabupaten Kediri",
      "Kabupaten Lamongan",
      "Kabupaten Lumajang",
      "Kabupaten Madiun",
      "Kabupaten Magetan",
      "Kabupaten Malang",
      "Kabupaten Mojokerto",
      "Kabupaten Nganjuk",
      "Kabupaten Ngawi",
      "Kabupaten Pacitan",
      "Kabupaten Pamekasan",
      "Kabupaten Pasuruan",
      "Kabupaten Ponorogo",
      "Kabupaten Probolinggo",
      "Kabupaten Sampang",
      "Kabupaten Sidoarjo",
      "Kabupaten Situbondo",
      "Kabupaten Sumenep",
      "Kabupaten Trenggalek",
      "Kabupaten Tuban",
      "Kabupaten Tulungagung",
      "Kota Batu",
      "Kota Blitar",
      "Kota Kediri",
      "Kota Madiun",
      "Kota Malang",
      "Kota Mojokerto",
      "Kota Pasuruan",
      "Kota Probolinggo",
      "Kota Surabaya"
    ]
  },
  {
    "id": "61",
    "name": "Kalimantan Barat",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Bengkayang",
      "Kabupaten Kapuas Hulu",
      "Kabupaten Kayong Utara",
      "Kabupaten Ketapang",
      "Kabupaten Kubu Raya",
      "Kabupaten Landak",
      "Kabupaten Melawi",
      "Kabupaten Mempawah",
      "Kabupaten Sambas",
      "Kabupaten Sanggau",
      "Kabupaten Sekadau",
      "Kabupaten Sintang",
      "Kota Pontianak",
      "Kota Singkawang"
    ]
  },
  {
    "id": "63",
    "name": "Kalimantan Selatan",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Balangan",
      "Kabupaten Banjar",
      "Kabupaten Barito Kuala",
      "Kabupaten Hulu Sungai Selatan",
      "Kabupaten Hulu Sungai Tengah",
      "Kabupaten Hulu Sungai Utara",
      "Kabupaten Kotabaru",
      "Kabupaten Tabalong",
      "Kabupaten Tanah Bumbu",
      "Kabupaten Tanah Laut",
      "Kabupaten Tapin",
      "Kota Banjarbaru",
      "Kota Banjarmasin"
    ]
  },
  {
    "id": "62",
    "name": "Kalimantan Tengah",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Barito Selatan",
      "Kabupaten Barito Timur",
      "Kabupaten Barito Utara",
      "Kabupaten Gunung Mas",
      "Kabupaten Kapuas",
      "Kabupaten Katingan",
      "Kabupaten Kotawaringin Barat",
      "Kabupaten Kotawaringin Timur",
      "Kabupaten Lamandau",
      "Kabupaten Murung Raya",
      "Kabupaten Pulang Pisau",
      "Kabupaten Seruyan",
      "Kabupaten Sukamara",
      "Kota Palangkaraya"
    ]
  },
  {
    "id": "64",
    "name": "Kalimantan Timur",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Berau",
      "Kabupaten Kutai Barat",
      "Kabupaten Kutai Kartanegara",
      "Kabupaten Kutai Timur",
      "Kabupaten Mahakam Ulu",
      "Kabupaten Paser",
      "Kabupaten Penajam Paser Utara",
      "Kota Balikpapan",
      "Kota Bontang",
      "Kota Samarinda"
    ]
  },
  {
    "id": "65",
    "name": "Kalimantan Utara",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Bulungan",
      "Kabupaten Malinau",
      "Kabupaten Nunukan",
      "Kabupaten Tana Tidung",
      "Kota Tarakan"
    ]
  },
  {
    "id": "19",
    "name": "Kepulauan Bangka Belitung",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Bangka",
      "Kabupaten Bangka Barat",
      "Kabupaten Bangka Selatan",
      "Kabupaten Bangka Tengah",
      "Kabupaten Belitung",
      "Kabupaten Belitung Timur",
      "Kota Pangkal Pinang"
    ]
  },
  {
    "id": "21",
    "name": "Kepulauan Riau",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Bintan",
      "Kabupaten Karimun",
      "Kabupaten Kepulauan Anambas",
      "Kabupaten Lingga",
      "Kabupaten Natuna",
      "Kota Batam",
      "Kota Tanjung Pinang"
    ]
  },
  {
    "id": "18",
    "name": "Lampung",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Lampung Barat",
      "Kabupaten Lampung Selatan",
      "Kabupaten Lampung Tengah",
      "Kabupaten Lampung Timur",
      "Kabupaten Lampung Utara",
      "Kabupaten Mesuji",
      "Kabupaten Pesawaran",
      "Kabupaten Pesisir Barat",
      "Kabupaten Pringsewu",
      "Kabupaten Tanggamus",
      "Kabupaten Tulang Bawang",
      "Kabupaten Tulang Bawang Barat",
      "Kabupaten Way Kanan",
      "Kota Bandar Lampung",
      "Kota Metro"
    ]
  },
  {
    "id": "81",
    "name": "Maluku",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Buru",
      "Kabupaten Buru Selatan",
      "Kabupaten Kepulauan Aru",
      "Kabupaten Kepulauan Tanimbar",
      "Kabupaten Maluku Barat Daya",
      "Kabupaten Maluku Tengah",
      "Kabupaten Maluku Tenggara",
      "Kabupaten Seram Bagian Barat",
      "Kabupaten Seram Bagian Timur",
      "Kota Ambon",
      "Kota Tual"
    ]
  },
  {
    "id": "82",
    "name": "Maluku Utara",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Halmahera Barat",
      "Kabupaten Halmahera Selatan",
      "Kabupaten Halmahera Tengah",
      "Kabupaten Halmahera Timur",
      "Kabupaten Halmahera Utara",
      "Kabupaten Kepulauan Sula",
      "Kabupaten Pulau Morotai",
      "Kabupaten Pulau Taliabu",
      "Kota Ternate",
      "Kota Tidore Kepulauan"
    ]
  },
  {
    "id": "52",
    "name": "Nusa Tenggara Barat",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Bima",
      "Kabupaten Dompu",
      "Kabupaten Lombok Barat",
      "Kabupaten Lombok Tengah",
      "Kabupaten Lombok Timur",
      "Kabupaten Lombok Utara",
      "Kabupaten Sumbawa",
      "Kabupaten Sumbawa Barat",
      "Kota Bima",
      "Kota Mataram"
    ]
  },
  {
    "id": "53",
    "name": "Nusa Tenggara Timur",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Alor",
      "Kabupaten Belu",
      "Kabupaten Ende",
      "Kabupaten Flores Timur",
      "Kabupaten Kupang",
      "Kabupaten Lembata",
      "Kabupaten Malaka",
      "Kabupaten Manggarai",
      "Kabupaten Manggarai Barat",
      "Kabupaten Manggarai Timur",
      "Kabupaten Nagekeo",
      "Kabupaten Ngada",
      "Kabupaten Rote Ndao",
      "Kabupaten Sabu Raijua",
      "Kabupaten Sikka",
      "Kabupaten Sumba Barat",
      "Kabupaten Sumba Barat Daya",
      "Kabupaten Sumba Tengah",
      "Kabupaten Sumba Timur",
      "Kabupaten Timor Tengah Selatan",
      "Kabupaten Timor Tengah Utara",
      "Kota Kupang"
    ]
  },
  {
    "id": "91",
    "name": "Papua",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Biak Numfor",
      "Kabupaten Jayapura",
      "Kabupaten Keerom",
      "Kabupaten Kepulauan Yapen",
      "Kabupaten Mamberamo Raya",
      "Kabupaten Sarmi",
      "Kabupaten Supiori",
      "Kabupaten Waropen",
      "Kota Jayapura"
    ]
  },
  {
    "id": "92",
    "name": "Papua Barat",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Fak Fak",
      "Kabupaten Kaimana",
      "Kabupaten Manokwari",
      "Kabupaten Manokwari Selatan",
      "Kabupaten Pegunungan Arfak",
      "Kabupaten Teluk Bintuni",
      "Kabupaten Teluk Wondama"
    ]
  },
  {
    "id": "96",
    "name": "Papua Barat Daya",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Maybrat",
      "Kabupaten Raja Ampat",
      "Kabupaten Sorong",
      "Kabupaten Sorong Selatan",
      "Kabupaten Tambrauw",
      "Kota Sorong"
    ]
  },
  {
    "id": "95",
    "name": "Papua Pegunungan",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Jayawijaya",
      "Kabupaten Lanny Jaya",
      "Kabupaten Mamberamo Tengah",
      "Kabupaten Nduga",
      "Kabupaten Pegunungan Bintang",
      "Kabupaten Tolikara",
      "Kabupaten Yahukimo",
      "Kabupaten Yalimo"
    ]
  },
  {
    "id": "93",
    "name": "Papua Selatan",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Asmat",
      "Kabupaten Boven Digoel",
      "Kabupaten Mappi",
      "Kabupaten Merauke"
    ]
  },
  {
    "id": "94",
    "name": "Papua Tengah",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Deiyai",
      "Kabupaten Dogiyai",
      "Kabupaten Intan Jaya",
      "Kabupaten Mimika",
      "Kabupaten Nabire",
      "Kabupaten Paniai",
      "Kabupaten Puncak",
      "Kabupaten Puncak Jaya"
    ]
  },
  {
    "id": "14",
    "name": "Riau",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Bengkalis",
      "Kabupaten Indragiri Hilir",
      "Kabupaten Indragiri Hulu",
      "Kabupaten Kampar",
      "Kabupaten Kepulauan Meranti",
      "Kabupaten Kuantan Singingi",
      "Kabupaten Pelalawan",
      "Kabupaten Rokan Hilir",
      "Kabupaten Rokan Hulu",
      "Kabupaten Siak",
      "Kota Dumai",
      "Kota Pekanbaru"
    ]
  },
  {
    "id": "76",
    "name": "Sulawesi Barat",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Majene",
      "Kabupaten Mamasa",
      "Kabupaten Mamuju",
      "Kabupaten Mamuju Tengah",
      "Kabupaten Pasangkayu",
      "Kabupaten Polewali Mandar"
    ]
  },
  {
    "id": "73",
    "name": "Sulawesi Selatan",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Bantaeng",
      "Kabupaten Barru",
      "Kabupaten Bone",
      "Kabupaten Bulukumba",
      "Kabupaten Enrekang",
      "Kabupaten Gowa",
      "Kabupaten Jeneponto",
      "Kabupaten Kepulauan Selayar",
      "Kabupaten Luwu",
      "Kabupaten Luwu Timur",
      "Kabupaten Luwu Utara",
      "Kabupaten Maros",
      "Kabupaten Pangkajene dan Kepulauan",
      "Kabupaten Pinrang",
      "Kabupaten Sidenreng Rappang",
      "Kabupaten Sinjai",
      "Kabupaten Soppeng",
      "Kabupaten Takalar",
      "Kabupaten Tana Toraja",
      "Kabupaten Toraja Utara",
      "Kabupaten Wajo",
      "Kota Makassar",
      "Kota Palopo",
      "Kota Parepare"
    ]
  },
  {
    "id": "72",
    "name": "Sulawesi Tengah",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Banggai",
      "Kabupaten Banggai Kepulauan",
      "Kabupaten Banggai Laut",
      "Kabupaten Buol",
      "Kabupaten Donggala",
      "Kabupaten Morowali",
      "Kabupaten Morowali Utara",
      "Kabupaten Parigi Moutong",
      "Kabupaten Poso",
      "Kabupaten Sigi",
      "Kabupaten Tojo Una Una",
      "Kabupaten Toli-Toli",
      "Kota Palu"
    ]
  },
  {
    "id": "74",
    "name": "Sulawesi Tenggara",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Bombana",
      "Kabupaten Buton",
      "Kabupaten Buton Selatan",
      "Kabupaten Buton Tengah",
      "Kabupaten Buton Utara",
      "Kabupaten Kolaka",
      "Kabupaten Kolaka Timur",
      "Kabupaten Kolaka Utara",
      "Kabupaten Konawe",
      "Kabupaten Konawe Kepulauan",
      "Kabupaten Konawe Selatan",
      "Kabupaten Konawe Utara",
      "Kabupaten Muna",
      "Kabupaten Muna Barat",
      "Kabupaten Wakatobi",
      "Kota Bau Bau",
      "Kota Kendari"
    ]
  },
  {
    "id": "71",
    "name": "Sulawesi Utara",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Bolaang Mongondow",
      "Kabupaten Bolaang Mongondow Selatan",
      "Kabupaten Bolaang Mongondow Timur",
      "Kabupaten Bolaang Mongondow Utara",
      "Kabupaten Kep. Siau Tagulandang Biaro",
      "Kabupaten Kepulauan Sangihe",
      "Kabupaten Kepulauan Talaud",
      "Kabupaten Minahasa",
      "Kabupaten Minahasa Selatan",
      "Kabupaten Minahasa Tenggara",
      "Kabupaten Minahasa Utara",
      "Kota Bitung",
      "Kota Kotamobagu",
      "Kota Manado",
      "Kota Tomohon"
    ]
  },
  {
    "id": "13",
    "name": "Sumatera Barat",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Agam",
      "Kabupaten Dharmasraya",
      "Kabupaten Kepulauan Mentawai",
      "Kabupaten Lima Puluh Kota",
      "Kabupaten Padang Pariaman",
      "Kabupaten Pasaman",
      "Kabupaten Pasaman Barat",
      "Kabupaten Pesisir Selatan",
      "Kabupaten Sijunjung",
      "Kabupaten Solok",
      "Kabupaten Solok Selatan",
      "Kabupaten Tanah Datar",
      "Kota Bukittinggi",
      "Kota Padang",
      "Kota Padang Panjang",
      "Kota Pariaman",
      "Kota Payakumbuh",
      "Kota Sawahlunto",
      "Kota Solok"
    ]
  },
  {
    "id": "16",
    "name": "Sumatera Selatan",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Banyuasin",
      "Kabupaten Empat Lawang",
      "Kabupaten Lahat",
      "Kabupaten Muara Enim",
      "Kabupaten Musi Banyuasin",
      "Kabupaten Musi Rawas",
      "Kabupaten Musi Rawas Utara",
      "Kabupaten Ogan Ilir",
      "Kabupaten Ogan Komering",
      "Kabupaten Ogan Komering Ulu",
      "Kabupaten Ogan Komering Ulu Selatan",
      "Kabupaten Ogan Komering Ulu Timur",
      "Kabupaten Penukal Abab Lematang Ilir",
      "Kota Lubuk Linggau",
      "Kota Pagar Alam",
      "Kota Palembang",
      "Kota Prabumulih"
    ]
  },
  {
    "id": "12",
    "name": "Sumatera Utara",
    "defaultZoneId": "luar-jawa",
    "cities": [
      "Kabupaten Asahan",
      "Kabupaten Batu Bara",
      "Kabupaten Dairi",
      "Kabupaten Deli Serdang",
      "Kabupaten Humbang Hasundutan",
      "Kabupaten Karo",
      "Kabupaten Labuhanbatu",
      "Kabupaten Labuhanbatu Selatan",
      "Kabupaten Labuhanbatu Utara",
      "Kabupaten Langkat",
      "Kabupaten Mandailing Natal",
      "Kabupaten Nias",
      "Kabupaten Nias Barat",
      "Kabupaten Nias Selatan",
      "Kabupaten Nias Utara",
      "Kabupaten Padang Lawas",
      "Kabupaten Padang Lawas Utara",
      "Kabupaten Pakpak Bharat",
      "Kabupaten Samosir",
      "Kabupaten Serdang Bedagai",
      "Kabupaten Simalungun",
      "Kabupaten Tapanuli Selatan",
      "Kabupaten Tapanuli Tengah",
      "Kabupaten Tapanuli Utara",
      "Kabupaten Toba",
      "Kota Binjai",
      "Kota Gunungsitoli",
      "Kota Medan",
      "Kota Padangsidimpuan",
      "Kota Pematangsiantar",
      "Kota Sibolga",
      "Kota Tanjungbalai",
      "Kota Tebing Tinggi"
    ]
  }
];

const SEARCH_ALIASES: Record<string, string[]> = {
  jabodetabek: ['dki jakarta', 'jakarta', 'bogor', 'depok', 'tangerang', 'bekasi'],
  jabar: ['jawa barat'],
  jateng: ['jawa tengah'],
  jatim: ['jawa timur'],
  jkt: ['dki jakarta', 'kota jakarta'],
  jogja: ['di yogyakarta', 'kota yogyakarta'],
  yogya: ['di yogyakarta', 'kota yogyakarta'],
  solo: ['kota surakarta'],
  tangsel: ['kota tangerang selatan'],
  smg: ['semarang'],
  sby: ['surabaya'],
  bdg: ['bandung'],
  kepri: ['kepulauan riau'],
  babel: ['kepulauan bangka belitung'],
  sumut: ['sumatera utara'],
  sumbar: ['sumatera barat'],
  sumsel: ['sumatera selatan'],
  kalbar: ['kalimantan barat'],
  kalteng: ['kalimantan tengah'],
  kalsel: ['kalimantan selatan'],
  kaltim: ['kalimantan timur'],
  kalut: ['kalimantan utara'],
  sulut: ['sulawesi utara'],
  sulteng: ['sulawesi tengah'],
  sulsel: ['sulawesi selatan'],
  sultra: ['sulawesi tenggara'],
  sulbar: ['sulawesi barat'],
  ntb: ['nusa tenggara barat'],
  ntt: ['nusa tenggara timur'],
  malut: ['maluku utara'],
};

function normalizeQuery(value: string): string {
  return value
    .toLowerCase()
    .replace(/\./g, ' ')
    .replace(/\bkab\b/g, 'kabupaten')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripRegionPrefix(normalizedName: string): string {
  return normalizedName.replace(/^(kota|kabupaten)\s+/i, '');
}

function expandSearchQueries(rawQuery: string): string[] {
  const q = normalizeQuery(rawQuery);
  if (!q) return [];
  const terms = new Set<string>([q]);
  for (const [alias, expansions] of Object.entries(SEARCH_ALIASES)) {
    if (alias.startsWith(q) || q === alias) {
      for (const exp of expansions) terms.add(exp);
    }
  }
  return [...terms];
}

export function filterRegionOptions(
  options: readonly string[],
  rawQuery: string
): string[] {
  const terms = expandSearchQueries(rawQuery);
  if (terms.length === 0) return [...options];

  const prefixMatches: string[] = [];
  const substringMatches: string[] = [];

  for (const option of options) {
    const normOption = normalizeQuery(option);
    const bareOption = stripRegionPrefix(normOption);

    const isPrefix = terms.some(
      (term) => normOption.startsWith(term) || bareOption.startsWith(term)
    );
    if (isPrefix) {
      prefixMatches.push(option);
      continue;
    }

    const isSubstring = terms.some((term) => normOption.includes(term));
    if (isSubstring) {
      substringMatches.push(option);
    }
  }

  return [...prefixMatches, ...substringMatches];
}

export function findProvinceByName(input: string): IndonesiaProvince | undefined {
  const norm = normalizeQuery(input);
  if (!norm) return undefined;
  return INDONESIA_PROVINCES.find((prov) => normalizeQuery(prov.name) === norm);
}

export function findCityInProvince(
  provinceName: string,
  cityInput: string
): string | undefined {
  const province = findProvinceByName(provinceName);
  if (!province) return undefined;
  const normCity = normalizeQuery(cityInput);
  if (!normCity) return undefined;

  const exact = province.cities.find((c) => normalizeQuery(c) === normCity);
  if (exact) return exact;

  const bareMatch = province.cities.find(
    (c) => stripRegionPrefix(normalizeQuery(c)) === stripRegionPrefix(normCity)
  );
  if (bareMatch) return bareMatch;

  return undefined;
}

export function findRegionMatch(
  cityOrCombinedInput: string,
  provinceHint = ''
): { province: IndonesiaProvince; city: string } | undefined {
  const rawCombined = cityOrCombinedInput.trim();
  let parsedCity = rawCombined;
  let parsedProvince = provinceHint.trim();

  if (rawCombined.includes(',')) {
    const parts = rawCombined
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      parsedCity = parts[0];
      if (!parsedProvince) {
        parsedProvince = parts[parts.length - 1];
      }
    }
  }

  if (parsedProvince) {
    const prov = findProvinceByName(parsedProvince);
    if (prov) {
      const matchedCity = findCityInProvince(prov.name, parsedCity);
      if (matchedCity) {
        return { province: prov, city: matchedCity };
      }
    }
  }

  const normCity = normalizeQuery(parsedCity);
  if (!normCity) return undefined;

  // Prefer unique exact or bare city matches when province hint is omitted.
  const exactMatches: { province: IndonesiaProvince; city: string }[] = [];
  const bareMatches: { province: IndonesiaProvince; city: string }[] = [];
  for (const prov of INDONESIA_PROVINCES) {
    for (const city of prov.cities) {
      const normCandidate = normalizeQuery(city);
      if (normCandidate === normCity) {
        exactMatches.push({ province: prov, city });
      } else if (stripRegionPrefix(normCandidate) === stripRegionPrefix(normCity)) {
        bareMatches.push({ province: prov, city });
      }
    }
  }

  if (exactMatches.length === 1) return exactMatches[0];
  if (bareMatches.length === 1) return bareMatches[0];

  // Disambiguate cities sharing a name with their Kota preference first (e.g. "Bandung" -> "Kota Bandung").
  const kotaExact = exactMatches.find((m) => m.city.startsWith('Kota '));
  if (kotaExact) return kotaExact;
  const kotaBare = bareMatches.find((m) => m.city.startsWith('Kota '));
  if (kotaBare) return kotaBare;

  return exactMatches[0] ?? bareMatches[0];
}

export function resolveShippingZoneKey(
  provinceName: string,
  cityName: string
): IndonesiaShippingZoneKey {
  const matched = findRegionMatch(cityName, provinceName);
  const resolvedCity = matched?.city ?? cityName.trim();
  const resolvedProv = matched?.province ?? findProvinceByName(provinceName);

  if (
    resolvedProv?.name === 'DKI Jakarta' ||
    JABODETABEK_CITIES.has(resolvedCity)
  ) {
    return 'jabodetabek';
  }
  if (resolvedProv) {
    return resolvedProv.defaultZoneId;
  }
  return 'luar-jawa';
}

function normalizeZoneText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\bdiy\b/g, 'di yogyakarta')
    .replace(/\bdki\b/g, 'dki jakarta')
    .replace(/\bjateng\b/g, 'jawa tengah')
    .replace(/\bjabar\b/g, 'jawa barat')
    .replace(/\bjatim\b/g, 'jawa timur')
    .replace(/\s+/g, ' ')
    .trim();
}

const OUTSIDE_JAVA_KEYWORDS = [
  'sumatera',
  'kalimantan',
  'sulawesi',
  'bali',
  'nusa tenggara',
  'maluku',
  'papua',
  'aceh',
  'riau',
  'jambi',
  'bengkulu',
  'lampung',
  'bangka',
  'gorontalo',
];

function stripExcludedPhrases(
  normalizedText: string
): { positive: string; excludedTerms: string[]; hasOutsideJavaPhrase: boolean } {
  const excludedTerms: string[] = [];
  let hasOutsideJavaPhrase = false;

  const positive = normalizedText
    .replace(
      /\b(?:di\s+)?luar\s+(?:pulau\s+)?(jawa\s+(?:tengah|barat|timur)|di\s+yogyakarta|dki\s+jakarta|jabodetabek|banten|pulau\s+jawa|jawa)\b/g,
      (_match, target: string) => {
        const cleanTarget = target.trim();
        excludedTerms.push(cleanTarget);
        if (cleanTarget === 'pulau jawa' || cleanTarget === 'jawa') {
          hasOutsideJavaPhrase = true;
        }
        return ' ';
      }
    )
    .replace(/\s+/g, ' ')
    .trim();

  return { positive, excludedTerms, hasOutsideJavaPhrase };
}

export function resolveAutoShippingZone(
  provinceName: string,
  cityName: string,
  zones: readonly ShippingZoneOption[]
): ShippingZoneOption | undefined {
  if (zones.length === 0) return undefined;
  const matched = findRegionMatch(cityName, provinceName);
  const resolvedCity = matched?.city ?? cityName.trim();
  const resolvedProvName =
    matched?.province.name ??
    findProvinceByName(provinceName)?.name ??
    provinceName.trim();
  const targetZoneKey = resolveShippingZoneKey(resolvedProvName, resolvedCity);

  const normProv = normalizeZoneText(resolvedProvName);
  const bareCity = stripRegionPrefix(normalizeQuery(resolvedCity));
  const isJavaProvince = targetZoneKey !== 'luar-jawa';

  let bestZone: ShippingZoneOption = zones[0];
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const zone of zones) {
    const rawLabel = normalizeZoneText(zone.label || '');
    const rawDesc = normalizeZoneText(zone.description || '');
    const labelInfo = stripExcludedPhrases(rawLabel);
    const descInfo = stripExcludedPhrases(rawDesc);
    const allExcluded = [...labelInfo.excludedTerms, ...descInfo.excludedTerms];
    const isOutsideJavaZone =
      zone.id === 'luar-jawa' ||
      labelInfo.hasOutsideJavaPhrase ||
      descInfo.hasOutsideJavaPhrase;

    let score = 0;

    if (bareCity && (labelInfo.positive.includes(bareCity) || descInfo.positive.includes(bareCity))) {
      score += 100;
    }

    if (normProv && allExcluded.includes(normProv)) {
      score -= 60;
    } else if (normProv) {
      if (labelInfo.positive.includes(normProv)) score += 60;
      if (descInfo.positive.includes(normProv)) score += 40;
    }

    if (targetZoneKey === 'jabodetabek') {
      if (allExcluded.includes('jabodetabek')) {
        score -= 60;
      } else {
        if (labelInfo.positive.includes('jabodetabek')) score += 60;
        if (descInfo.positive.includes('jabodetabek')) score += 50;
        if (zone.id === 'jabodetabek') score += 50;
      }
    }

    if (isJavaProvince) {
      if (isOutsideJavaZone) {
        score -= 50;
      } else {
        if (zone.id === 'jawa') score += 30;
        if (labelInfo.positive.includes('pulau jawa')) score += 20;
        // Support Admin custom fallback zones like "Luar Jawa Tengah" for other Java provinces.
        if (
          normProv !== 'jawa tengah' &&
          allExcluded.includes('jawa tengah') &&
          !isOutsideJavaZone
        ) {
          score += 25;
        }
      }
    } else {
      if (isOutsideJavaZone) score += 60;
      if (zone.id === 'luar-jawa') score += 50;
      if (
        OUTSIDE_JAVA_KEYWORDS.some(
          (kw) =>
            labelInfo.positive.includes(kw) || descInfo.positive.includes(kw)
        )
      ) {
        score += 30;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestZone = zone;
    }
  }

  return bestZone;
}
