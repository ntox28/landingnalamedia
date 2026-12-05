export type BriefMediaType = "banner" | "kertas" | "stiker" | "lainnya";
export type BriefTextStyleKey =
  | "resmi"
  | "bebas"
  | "tebal_3d"
  | "speed_racing"
  | "streetwear_graffiti"
  | "brush_script";
export type BriefBackgroundStyleKey =
  | "resmi"
  | "bebas"
  | "ilustrasi_3d"
  | "produk_terstruktur";
export type BriefPaperSize = "A4" | "A3+";
export type BriefHasLogo = "tidak" | "ada";
export type BriefHasAttachmentPhoto = "tidak" | "ada";
export type BriefAttachmentPhotoRole =
  | "subjek_utama"
  | "background"
  | "referensi_tema";
export type BriefPurposeKey =
  | "peresmian"
  | "hari_besar"
  | "promo"
  | "kuliner"
  | "kemasan_minuman"
  | "jasa"
  | "komunitas_otomotif"
  | "pendidikan"
  | "event"
  | "lainnya";

export interface BriefMediaFieldConfig {
  showDetailText: boolean;
  showContactCta: boolean;
  showLogoSection: boolean;
  mainTitleLabel: string;
  subtitleLabel: string;
  detailTextLabel: string;
  contactCtaLabel: string;
  sectionHint: string;
}

export interface BriefMediaRule {
  mediaType: BriefMediaType;
  label: string;
  promptMediaName: string;
  description: string;
  allowedShapes: string[];
  defaultShape: string;
  usesPaperDropdown: boolean;
  enforcesOrientationRatio: boolean;
  isolatedOnWhiteCanvas: boolean;
  defaultWidthCm: string;
  defaultHeightCm: string;
  sizePresets?: { label: string; widthCm: string; heightCm: string }[];
  fieldConfig: BriefMediaFieldConfig;
}

export interface BriefPurposePreset {
  purposeKey: BriefPurposeKey;
  label: string;
  /** Terjemahan suasana visual murni (bukan label kategori mentah untuk dirender sebagai teks) */
  visualMoodDirective: string;
  defaultColorMood: string;
  defaultBackgroundMood: string;
  suggestedColorPlaceholder: string;
  suggestedBackgroundPlaceholder: string;
  suggestedTitle: string;
  suggestedSubtitle: string;
  suggestedDetails: string;
  suggestedContact: string;
  suggestedStickerTitle: string;
  suggestedStickerSubtitle: string;
  suggestedStickerContact: string;
  suggestedLogoTitle: string;
  suggestedLogoSubtitle: string;
  suggestedPhotoNote: string;
  suggestedColors: string;
  suggestedBackground: string;
}

export const BRIEF_MEDIA_RULES: Record<BriefMediaType, BriefMediaRule> = {
  banner: {
    mediaType: "banner",
    label: "Banner / Spanduk / Baliho",
    promptMediaName: "desain spanduk / banner format lebar",
    description: "Cetak outdoor/indoor bahan Flexi dengan ukuran meteran/cm.",
    allowedShapes: ["Landscape", "Portrait"],
    defaultShape: "Landscape",
    usesPaperDropdown: false,
    enforcesOrientationRatio: true,
    isolatedOnWhiteCanvas: false,
    defaultWidthCm: "200",
    defaultHeightCm: "100",
    sizePresets: [
      { label: "200 x 100 cm", widthCm: "200", heightCm: "100" },
      { label: "300 x 100 cm", widthCm: "300", heightCm: "100" },
      { label: "60 x 160 cm", widthCm: "60", heightCm: "160" },
      { label: "80 x 180 cm", widthCm: "80", heightCm: "180" },
    ],
    fieldConfig: {
      showDetailText: true,
      showContactCta: true,
      showLogoSection: true,
      mainTitleLabel: "Judul Utama *",
      subtitleLabel: "Sub Judul (Opsional)",
      detailTextLabel:
        "Detail Teks Tambahan (Tanggal, Menu, Daftar Layanan, Harga, dll.)",
      contactCtaLabel: "Kontak / Alamat / CTA",
      sectionHint:
        "Teks dibuat kontras tinggi agar mudah terbaca dari jarak jauh.",
    },
  },
  kertas: {
    mediaType: "kertas",
    label: "Cetak Kertas (A4 / A3+)",
    promptMediaName: "desain poster / brosur / flyer cetak kertas",
    description: "Poster, brosur, menu, atau flyer ukuran kertas standar.",
    allowedShapes: ["Portrait", "Landscape"],
    defaultShape: "Portrait",
    usesPaperDropdown: true,
    enforcesOrientationRatio: false,
    isolatedOnWhiteCanvas: false,
    defaultWidthCm: "21",
    defaultHeightCm: "29.7",
    fieldConfig: {
      showDetailText: true,
      showContactCta: true,
      showLogoSection: true,
      mainTitleLabel: "Judul Utama Poster / Brosur *",
      subtitleLabel: "Sub Judul / Tagline (Opsional)",
      detailTextLabel: "Poin Isi / Daftar Menu / Jadwal / Promo",
      contactCtaLabel: "Kontak / Alamat / Ajakan (CTA)",
      sectionHint:
        "Tata letak disusun rapi dengan hierarki informasi yang nyaman dibaca.",
    },
  },
  stiker: {
    mediaType: "stiker",
    label: "Sticker Label / Kemasan",
    promptMediaName: "desain stiker label kemasan mandiri",
    description:
      "Label kemasan UMKM, stiker vinyl waterproof, emblem lingkaran, atau stiker kontur bebas die-cut.",
    allowedShapes: [
      "Bulat",
      "Emblem / Lingkaran Penuh",
      "Oval",
      "Kotak",
      "Kontur Bebas (Die-Cut)",
    ],
    defaultShape: "Bulat",
    usesPaperDropdown: false,
    enforcesOrientationRatio: false,
    isolatedOnWhiteCanvas: true,
    defaultWidthCm: "6",
    defaultHeightCm: "6",
    sizePresets: [
      { label: "5 x 5 cm", widthCm: "5", heightCm: "5" },
      { label: "6 x 6 cm", widthCm: "6", heightCm: "6" },
      { label: "8 x 5 cm", widthCm: "8", heightCm: "5" },
      { label: "10 x 6 cm", widthCm: "10", heightCm: "6" },
    ],
    fieldConfig: {
      showDetailText: false,
      showContactCta: true,
      showLogoSection: true,
      mainTitleLabel: "Nama Produk / Brand *",
      subtitleLabel: "Varian / Tagline Singkat (Opsional)",
      detailTextLabel: "",
      contactCtaLabel: "Info Singkat Kemasan (WA / IG / Netto — Opsional)",
      sectionHint:
        "Kolom teks iklan panjang disembunyikan otomatis agar stiker tetap ringkas dan tidak penuh sesak.",
    },
  },
  lainnya: {
    mediaType: "lainnya",
    label: "Logo / Media Cetak Lainnya",
    promptMediaName: "desain logo brand / grafis identitas mandiri",
    description:
      "Logo usaha, emblem lingkaran, stiker kontur bebas, papan akrilik, neon box, atau media custom.",
    allowedShapes: [
      "Kotak",
      "Emblem / Lingkaran Penuh",
      "Kontur Bebas (Die-Cut)",
      "Landscape",
      "Portrait",
    ],
    defaultShape: "Kotak",
    usesPaperDropdown: false,
    enforcesOrientationRatio: false,
    isolatedOnWhiteCanvas: true,
    defaultWidthCm: "100",
    defaultHeightCm: "100",
    sizePresets: [
      { label: "100 x 100 cm (1:1)", widthCm: "100", heightCm: "100" },
      { label: "100 x 50 cm (2:1)", widthCm: "100", heightCm: "50" },
      { label: "60 x 160 cm (3:8)", widthCm: "60", heightCm: "160" },
      { label: "80 x 60 cm (4:3)", widthCm: "80", heightCm: "60" },
    ],
    fieldConfig: {
      showDetailText: false,
      showContactCta: false,
      showLogoSection: true,
      mainTitleLabel: "Nama Brand / Judul Utama *",
      subtitleLabel: "Slogan / Keterangan Singkat (Opsional)",
      detailTextLabel: "",
      contactCtaLabel: "",
      sectionHint:
        "Difokuskan pada bentuk ikonik dan nama brand tanpa teks promosi panjang.",
    },
  },
};

export const BRIEF_PAPER_SIZES: {
  value: BriefPaperSize;
  label: string;
  dimensionsText: string;
  portraitRatio: string;
  landscapeRatio: string;
}[] = [
  {
    value: "A4",
    label: "A4 (21 x 29,7 cm)",
    dimensionsText: "21 x 29,7 cm",
    portraitRatio: "5:7",
    landscapeRatio: "7:5",
  },
  {
    value: "A3+",
    label: "A3+ (32 x 48 cm)",
    dimensionsText: "32 x 48 cm",
    portraitRatio: "2:3",
    landscapeRatio: "3:2",
  },
];

export const BRIEF_TEXT_STYLE_OPTIONS: {
  value: BriefTextStyleKey;
  label: string;
  shortDesc: string;
  ruleSummary: string;
}[] = [
  {
    value: "resmi",
    label: "Resmi",
    shortDesc: "Bersih, formal & tegas",
    ruleSummary:
      "Tipografi sans-serif atau serif formal yang tegas, proporsional, kontras tinggi, tanpa font dekoratif rumit.",
  },
  {
    value: "bebas",
    label: "Bebas Modern",
    shortDesc: "Dinamis & rapi",
    ruleSummary:
      "Tipografi modern yang dinamis sesuai karakter brand, bersih, seimbang, dan mudah dibaca.",
  },
  {
    value: "tebal_3d",
    label: "3D / Semi-3D Tebal",
    shortDesc: "Ber-layer & pop-out",
    ruleSummary:
      "Tipografi judul berdimensi 3D / semi-3D ber-layer tebal dengan ketebalan ekstrusi, outline tegas berkontras tinggi, highlight mengilap ringan, dan efek pop-out ekspresif yang tetap tajam terbaca.",
  },
  {
    value: "speed_racing",
    label: "Speed / Racing Miring",
    shortDesc: "Italic agresif & cepat",
    ruleSummary:
      "Tipografi miring (italic) bergaya racing/sporty yang agresif, bersudut tajam, beraksen garis kecepatan dinamis namun tetap terbaca jelas.",
  },
  {
    value: "streetwear_graffiti",
    label: "Streetwear / Graffiti",
    shortDesc: "Urban bold & ekspresif",
    ruleSummary:
      "Tipografi streetwear / graffiti urban yang tebal, berani, penuh karakter, ber-outline kuat, namun susunan huruf tetap rapi dan mudah dibaca.",
  },
  {
    value: "brush_script",
    label: "Brush / Script",
    shortDesc: "Goresan kuas luwes",
    ruleSummary:
      "Tipografi brush / script ekspresif bergaya goresan kuas atau kaligrafi modern yang luwes, hangat, tidak kaku, dan tetap terbaca tegas.",
  },
];

export const BRIEF_BACKGROUND_STYLE_OPTIONS: {
  value: BriefBackgroundStyleKey;
  label: string;
  shortDesc: string;
  ruleSummary: string;
}[] = [
  {
    value: "resmi",
    label: "Resmi (Polos / Gradasi)",
    shortDesc: "Tenang & formal",
    ruleSummary:
      "Latar polos bersih atau gradasi lembut formal tanpa elemen ramai agar teks terbaca sangat jelas.",
  },
  {
    value: "bebas",
    label: "Bebas Tematik",
    shortDesc: "Grafis / ilustrasi datar",
    ruleSummary:
      "Latar grafis vektor datar atau ilustrasi tematik harmonis dengan area belakang teks tetap kontras dan rapi.",
  },
  {
    value: "ilustrasi_3d",
    label: "3D & Ilustrasi Hidup",
    shortDesc: "Semi-3D, maskot / ekspresif",
    ruleSummary:
      "Gaya visual ilustrasi hidup bergaya semi-3D / 3D yang ekspresif dan berkarakter (cocok untuk maskot, ilustrasi produk, atau promo menarik) di dalam komposisi artwork, dengan ruang baca teks yang kontras dan tertata.",
  },
  {
    value: "produk_terstruktur",
    label: "Produk & Info Terstruktur",
    shortDesc: "Fokus subjek & rapi",
    ruleSummary:
      "Komposisi tegas bermuatan produk/layanan yang menonjolkan subjek utama di satu area fokus serta menempatkan blok informasi secara terstruktur rapi tanpa saling menumpuk.",
  },
];

export const BRIEF_ATTACHMENT_PHOTO_ROLES: {
  value: BriefAttachmentPhotoRole;
  label: string;
  shortDesc: string;
  promptDirective: string;
}[] = [
  {
    value: "subjek_utama",
    label: "Subjek / Produk / Tokoh Utama",
    shortDesc: "Foto jadi fokus utama",
    promptDirective:
      "Jadikan foto lampiran sebagai subjek / produk / tokoh utama di area fokus khusus dengan potongan tepi bersih, pencahayaan serta tone warna diselaraskan mulus dengan tema, dan posisikan terpisah agar TIDAK menutupi atau bertabrakan dengan seluruh teks whitelist.",
  },
  {
    value: "background",
    label: "Dijadikan Background / Suasana",
    shortDesc: "Foto jadi latar penuh",
    promptDirective:
      "Olah foto lampiran menjadi background / latar suasana utama secara menyatu, lalu tambahkan lapisan kontras atau gradasi halus (soft overlay/scrim) di belakang area teks agar seluruh teks whitelist tetap sangat tajam dan mudah dibaca tanpa tertutup detail foto.",
  },
  {
    value: "referensi_tema",
    label: "Referensi Tema & Nuansa",
    shortDesc: "Acuan warna & gaya saja",
    promptDirective:
      "Gunakan foto lampiran HANYA sebagai referensi palet warna, atmosfer, tekstur, dan gaya visual agar hasil desain serasi—jangan menempelkan foto mentah tersebut secara langsung dan pastikan bidang teks tetap bersih berkontras tinggi.",
  },
];

export const BRIEF_LOGO_POSITIONS_OFFICIAL = [
  "Kiri Atas",
  "Tengah Atas",
  "Kanan Atas",
] as const;

export const BRIEF_LOGO_POSITIONS_FREE = [
  "Kiri Atas",
  "Tengah Atas",
  "Kanan Atas",
  "Tengah",
  "Kiri Bawah",
  "Kanan Bawah",
] as const;

export const BRIEF_PURPOSE_PRESETS: Record<BriefPurposeKey, BriefPurposePreset> =
  {
    peresmian: {
      purposeKey: "peresmian",
      label: "Peresmian / Instansi / Acara Resmi",
      visualMoodDirective:
        "nuansa seremonial formal, berwibawa, tertata simetris, dan bersih",
      defaultColorMood:
        "palet warna formal elegan seperti biru tua, emas lembut, dan putih bersih",
      defaultBackgroundMood:
        "latar polos atau gradasi halus bernuansa formal dan bersih tanpa ornamen berlebihan",
      suggestedColorPlaceholder: "Biru navy, emas lembut, dan putih bersih",
      suggestedBackgroundPlaceholder:
        "Gradasi biru tua halus dengan garis aksen emas formal minimalis",
      suggestedTitle: "PERESMIAN GEDUNG PELAYANAN TERPADU",
      suggestedSubtitle: "Kabupaten Karanganyar Tahun 2026",
      suggestedDetails:
        "Senin, 18 Mei 2026 · Pukul 09.00 WIB · Halaman Kantor Kecamatan",
      suggestedContact:
        "Pemerintah Kabupaten Karanganyar · www.karanganyarkab.go.id",
      suggestedStickerTitle: "DINAS PELAYANAN TERPADU",
      suggestedStickerSubtitle: "Dokumen Resmi · 2026",
      suggestedStickerContact: "karanganyarkab.go.id",
      suggestedLogoTitle: "PELAYANAN TERPADU",
      suggestedLogoSubtitle: "Kabupaten Karanganyar",
      suggestedPhotoNote:
        "foto pejabat / gedung baru yang diresmikan untuk ditempatkan rapi di sisi samping",
      suggestedColors: "Sesuaikan tema",
      suggestedBackground: "Sesuaikan tema",
    },
    hari_besar: {
      purposeKey: "hari_besar",
      label: "HUT Daerah / Peringatan / Hari Besar",
      visualMoodDirective:
        "nuansa perayaan kebanggaan daerah dan hari besar yang khidmat, meriah, elegan, dan bermartabat",
      defaultColorMood:
        "palet warna perayaan khidmat seperti merah marun, emas hangat, putih bersih, atau hijau zamrud",
      defaultBackgroundMood:
        "latar gradasi megah dengan ornamen geometris halus bernuansa nusantara/peringatan tanpa mengganggu teks",
      suggestedColorPlaceholder: "Merah marun, emas hangat, dan putih bersih",
      suggestedBackgroundPlaceholder:
        "Gradasi merah elegan dengan ornamen pita/batik geometris halus di tepi",
      suggestedTitle: "DIRGAHAYU KABUPATEN KARANGANYAR KE-109",
      suggestedSubtitle: "Bersatu, Maju, dan Sejahtera Bersama",
      suggestedDetails:
        "18 November 2026 · Semarak Budaya, Kirab & Pesta Rakyat",
      suggestedContact: "Pemerintah Daerah & Masyarakat Karanganyar",
      suggestedStickerTitle: "HUT KARANGANYAR 109",
      suggestedStickerSubtitle: "Bersatu & Maju",
      suggestedStickerContact: "November 2026",
      suggestedLogoTitle: "DIRGAHAYU 109",
      suggestedLogoSubtitle: "Karanganyar Maju",
      suggestedPhotoNote:
        "foto ikon daerah / tokoh pimpinan / suasana perayaan hari besar",
      suggestedColors: "Sesuaikan tema",
      suggestedBackground: "Sesuaikan tema",
    },
    promo: {
      purposeKey: "promo",
      label: "Iklan / Promo Diskon",
      visualMoodDirective:
        "nuansa promosi komersial yang enerjik, tegas, modern, dan berkontras kuat",
      defaultColorMood:
        "palet warna cerah berkontras tinggi yang menonjolkan fokus utama secara harmonis",
      defaultBackgroundMood:
        "latar grafis modern yang dinamis namun tetap menyediakan bidang bersih di belakang teks",
      suggestedColorPlaceholder: "Merah cerah, kuning kontras, dan putih",
      suggestedBackgroundPlaceholder:
        "Latar grafis sinar/geometris dinamis dengan area tengah bersih untuk judul",
      suggestedTitle: "PROMO GRAND OPENING DISKON 30%",
      suggestedSubtitle: "Khusus Pembelian Selama Bulan Ini",
      suggestedDetails:
        "Gratis konsultasi · Garansi produk resmi · Stok terbatas setiap hari",
      suggestedContact: "Order via WA: 0812-3456-7890 · IG @tokokita.kra",
      suggestedStickerTitle: "SPECIAL PROMO 30%",
      suggestedStickerSubtitle: "Limited Edition",
      suggestedStickerContact: "IG @tokokita.kra",
      suggestedLogoTitle: "TOKO KITA",
      suggestedLogoSubtitle: "Belanja Hemat & Berkualitas",
      suggestedPhotoNote:
        "foto produk unggulan promo yang ingin ditonjolkan sebagai fokus visual utama",
      suggestedColors: "Sesuaikan tema",
      suggestedBackground: "Sesuaikan tema",
    },
    kuliner: {
      purposeKey: "kuliner",
      label: "Warung / Kuliner / UMKM Makanan",
      visualMoodDirective:
        "nuansa kuliner yang hangat, segar, menggugah selera, ramah, dan bersih",
      defaultColorMood:
        "palet warna hangat menggugah selera seperti cokelat kopi, krem bersih, merah bata, atau kuning keemasan",
      defaultBackgroundMood:
        "latar bernuansa hangat bersih dengan aksen ilustrasi kuliner yang tidak mengganggu teks",
      suggestedColorPlaceholder: "Merah bata, kuning keemasan, dan krem hangat",
      suggestedBackgroundPlaceholder:
        "Latar krem hangat bersih dengan aksen tekstur halus atau ilustrasi bahan segar",
      suggestedTitle: "WARUNG AYAM BAKAR & SAMBAL KHAS SOLO",
      suggestedSubtitle: "Bumbu Meresap · Fresh Dimasak Setiap Hari",
      suggestedDetails:
        "Menu favorit: Ayam Bakar Madu, Bebek Goreng, Es Teh Jumbo · Mulai Rp 12.000",
      suggestedContact:
        "WA Pesan Antar: 0813-xxxx-xxxx · Jl. M. Yamin Karanganyar",
      suggestedStickerTitle: "DAPUR NUSANTARA",
      suggestedStickerSubtitle: "Homemade · Tanpa Pengawet",
      suggestedStickerContact: "WA 0813-xxxx-xxxx",
      suggestedLogoTitle: "DAPUR NUSANTARA",
      suggestedLogoSubtitle: "Rasa Otentik Rumahan",
      suggestedPhotoNote:
        "foto hidangan menu utama agar tampak segar dan menggugah selera",
      suggestedColors: "Sesuaikan tema",
      suggestedBackground: "Sesuaikan tema",
    },
    kemasan_minuman: {
      purposeKey: "kemasan_minuman",
      label: "Produk Minuman / Kemasan / Oleh-Oleh",
      visualMoodDirective:
        "nuansa produk minuman dan oleh-oleh yang segar, rapi, modern, dan memikat pada rak maupun kemasan",
      defaultColorMood:
        "palet warna segar dan autentik seperti hijau matcha, cokelat aren, oranye jeruk, krem, dan putih bersih",
      defaultBackgroundMood:
        "latar kemasan bersih dengan aksen percikan segar, daun, atau pola minimalis yang menjaga teks tetap menonjol",
      suggestedColorPlaceholder: "Cokelat gula aren, krem susu, dan hijau daun",
      suggestedBackgroundPlaceholder:
        "Latar krem bersih dengan aksen percikan minuman atau daun segar minimalis",
      suggestedTitle: "ES KOPI SUSU GULA AREN",
      suggestedSubtitle: "100% Biji Kopi Pilihan · Segar Setiap Hari",
      suggestedDetails:
        "Tersedia ukuran Cup 16oz & Botol 1 Liter · Cocok untuk Oleh-Oleh & Acara",
      suggestedContact: "Order WA: 0813-xxxx-xxxx · IG @kopisegar.solo",
      suggestedStickerTitle: "KOPI AREN NUSANTARA",
      suggestedStickerSubtitle: "100% Gula Aren Asli",
      suggestedStickerContact: "250 ml · WA 0813-xxxx-xxxx",
      suggestedLogoTitle: "KOPI AREN NUSANTARA",
      suggestedLogoSubtitle: "Fresh Brew Everyday",
      suggestedPhotoNote:
        "foto cup minuman / botol kemasan / kotak oleh-oleh produk asli",
      suggestedColors: "Sesuaikan tema",
      suggestedBackground: "Sesuaikan tema",
    },
    jasa: {
      purposeKey: "jasa",
      label: "Layanan Jasa / Bengkel / Kursus",
      visualMoodDirective:
        "nuansa profesional, tepercaya, rapi, modern, dan informatif",
      defaultColorMood:
        "palet warna profesional yang memberi kesan andal seperti biru bersih, abu gelap, putih, dan aksen kontras",
      defaultBackgroundMood:
        "latar grafis geometris rapi dan bersih dengan ruang baca yang sangat jelas",
      suggestedColorPlaceholder: "Biru profesional, abu gelap, putih, dan aksen kuning",
      suggestedBackgroundPlaceholder:
        "Latar geometris bersih bernuansa biru-putih dengan blok info terstruktur",
      suggestedTitle: "SERVICE AC & ELEKTRONIK PANGGILAN",
      suggestedSubtitle: "Teknisi Berpengalaman · Bergaransi & Cepat",
      suggestedDetails:
        "Cuci AC · Isi Freon · Bongkar Pasang · Melayani Area Karanganyar & Solo",
      suggestedContact:
        "Hubungi WA: 0857-xxxx-xxxx · Buka Setiap Hari 08.00–20.00",
      suggestedStickerTitle: "TEKNIK SEJUK MANDIRI",
      suggestedStickerSubtitle: "Garansi Resmi Service AC",
      suggestedStickerContact: "WA 0857-xxxx-xxxx",
      suggestedLogoTitle: "TEKNIK SEJUK MANDIRI",
      suggestedLogoSubtitle: "Solusi AC & Elektronik",
      suggestedPhotoNote:
        "foto owner / teknisi / mesin usaha yang dipadukan rapi dengan tema layanan",
      suggestedColors: "Sesuaikan tema",
      suggestedBackground: "Sesuaikan tema",
    },
    komunitas_otomotif: {
      purposeKey: "komunitas_otomotif",
      label: "Komunitas / Otomotif / Racing / Apparel",
      visualMoodDirective:
        "nuansa otomotif, komunitas, racing, dan streetwear yang gagah, enerjik, tajam, dan berkarakter kuat",
      defaultColorMood:
        "palet warna berani berkontras tajam seperti hitam pekat, merah racing, kuning neon, oranye, dan putih bersih",
      defaultBackgroundMood:
        "latar grafis dinamis bergaya garis kecepatan, aksen karbon/geometris tajam, atau perisai emblem tegas",
      suggestedColorPlaceholder: "Hitam pekat, merah racing, putih, dan aksen kuning",
      suggestedBackgroundPlaceholder:
        "Latar gelap tajam dengan garis speed diagonal dan aksen grafis racing",
      suggestedTitle: "SOLO RAYA RIDERS CHAPTER KARANGANYAR",
      suggestedSubtitle: "Solidarity · Touring · Safety Riding",
      suggestedDetails:
        "Anniversary & Kopdar Gabungan · Minggu, 14 Juni 2026 · Tawangmangu",
      suggestedContact: "IG @solorayariders · CP: 0822-xxxx-xxxx",
      suggestedStickerTitle: "SPEED GARAGE 99",
      suggestedStickerSubtitle: "Racing Division · Est. 2024",
      suggestedStickerContact: "@speedgarage99",
      suggestedLogoTitle: "SPEED GARAGE 99",
      suggestedLogoSubtitle: "Custom & Racing Team",
      suggestedPhotoNote:
        "foto motor/mobil modifikasi, helm, atau jersey apparel komunitas",
      suggestedColors: "Sesuaikan tema",
      suggestedBackground: "Sesuaikan tema",
    },
    pendidikan: {
      purposeKey: "pendidikan",
      label: "Pendidikan / Sekolah / Acara",
      visualMoodDirective:
        "nuansa edukatif yang cerah, ramah, rapi, inspiratif, dan mudah dipahami seluruh usia",
      defaultColorMood:
        "palet warna cerah terpercaya seperti biru langit, hijau daun, kuning hangat, dan putih bersih",
      defaultBackgroundMood:
        "latar bersih terang dengan aksen grafis geometris rapi atau ilustrasi edukasi ringan",
      suggestedColorPlaceholder: "Biru cerah, kuning hangat, hijau lembut, dan putih",
      suggestedBackgroundPlaceholder:
        "Latar putih-biru muda bersih dengan aksen geometris modern rapi",
      suggestedTitle: "PENERIMAAN PESERTA DIDIK BARU 2026/2027",
      suggestedSubtitle: "Mencetak Generasi Unggul, Kreatif & Berakhlak",
      suggestedDetails:
        "Pendaftaran Gelombang 1: Mei–Juni 2026 · Beasiswa Prestasi Tersedia",
      suggestedContact: "Info Pendaftaran WA: 0812-xxxx-xxxx · www.sekolahkita.sch.id",
      suggestedStickerTitle: "BIMBEL CERDAS MANDIRI",
      suggestedStickerSubtitle: "SD · SMP · SMA",
      suggestedStickerContact: "WA 0812-xxxx-xxxx",
      suggestedLogoTitle: "CERDAS MANDIRI",
      suggestedLogoSubtitle: "Lembaga Pendidikan & Kursus",
      suggestedPhotoNote:
        "foto siswa berprestasi, gedung sekolah, atau kegiatan belajar mengajar",
      suggestedColors: "Sesuaikan tema",
      suggestedBackground: "Sesuaikan tema",
    },
    event: {
      purposeKey: "event",
      label: "Event / Komunitas / Pengajian / Lomba",
      visualMoodDirective:
        "nuansa acara yang meriah, hangat, komunikatif, modern, dan terstruktur",
      defaultColorMood:
        "palet warna ekspresif harmonis dengan kontras tinggi agar informasi utama langsung terbaca",
      defaultBackgroundMood:
        "latar grafis tematik yang rapi dan seimbang tanpa menutupi area teks",
      suggestedColorPlaceholder: "Ungu modern, cyan cerah, kuning, dan putih",
      suggestedBackgroundPlaceholder:
        "Latar grafis modern berwarna dinamis dengan area teks tetap kontras",
      suggestedTitle: "FESTIVAL KREATIF PEMUDA KARANGANYAR",
      suggestedSubtitle: "Pameran UMKM, Workshop & Live Music",
      suggestedDetails:
        "Minggu, 24 Mei 2026 · 08.00–17.00 WIB · Alun-Alun Karanganyar · Gratis Masuk",
      suggestedContact:
        "Info Stand & Pendaftaran: 0821-xxxx-xxxx · @eventkaranganyar",
      suggestedStickerTitle: "FESTIVAL PEMUDA 2026",
      suggestedStickerSubtitle: "Official Participant",
      suggestedStickerContact: "@eventkaranganyar",
      suggestedLogoTitle: "FESTIVAL PEMUDA",
      suggestedLogoSubtitle: "Karanganyar 2026",
      suggestedPhotoNote:
        "foto pembicara / bintang tamu / maskot kegiatan yang ditata selaras dengan tema acara",
      suggestedColors: "Sesuaikan tema",
      suggestedBackground: "Sesuaikan tema",
    },
    lainnya: {
      purposeKey: "lainnya",
      label: "Lainnya / Umum",
      visualMoodDirective:
        "nuansa visual modern yang bersih, serbaguna, profesional, dan seimbang",
      defaultColorMood:
        "palet warna harmonis modern dengan kontras teks yang kuat dan nyaman dibaca",
      defaultBackgroundMood:
        "latar bersih proporsional dengan elemen grafis minimalis yang mendukung fokus judul",
      suggestedColorPlaceholder: "Hitam elegan, putih bersih, dan satu warna aksen pilihan",
      suggestedBackgroundPlaceholder:
        "Latar minimalis bersih dengan komposisi grafis seimbang",
      suggestedTitle: "JUDUL UTAMA DESAIN ANDA",
      suggestedSubtitle: "Keterangan Singkat atau Slogan",
      suggestedDetails: "Informasi penting, jadwal, atau keunggulan utama",
      suggestedContact: "Kontak WA / Media Sosial / Alamat",
      suggestedStickerTitle: "NAMA BRAND ANDA",
      suggestedStickerSubtitle: "Tagline Singkat",
      suggestedStickerContact: "@akunbrand",
      suggestedLogoTitle: "NAMA BRAND ANDA",
      suggestedLogoSubtitle: "Slogan Singkat",
      suggestedPhotoNote:
        "foto subjek utama atau referensi suasana visual yang ingin dipadukan",
      suggestedColors: "Sesuaikan tema",
      suggestedBackground: "Sesuaikan tema",
    },
  };
