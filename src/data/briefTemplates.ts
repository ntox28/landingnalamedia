export type BriefMediaType = "banner" | "kertas" | "stiker" | "lainnya";
export type BriefStyleMode = "resmi" | "bebas";
export type BriefPaperSize = "A4" | "A3+";
export type BriefHasLogo = "tidak" | "ada";
export type BriefPurposeKey =
  | "peresmian"
  | "promo"
  | "kuliner"
  | "jasa"
  | "event";

export interface BriefMediaRule {
  mediaType: BriefMediaType;
  label: string;
  description: string;
  allowedShapes: string[];
  defaultShape: string;
  usesPaperDropdown: boolean;
  enforcesOrientationRatio: boolean;
  defaultWidthCm: string;
  defaultHeightCm: string;
  stickerSizePresets?: { label: string; widthCm: string; heightCm: string }[];
}

export interface BriefPurposePreset {
  purposeKey: BriefPurposeKey;
  label: string;
  suggestedTitle: string;
  suggestedSubtitle: string;
  suggestedDetails: string;
  suggestedContact: string;
  suggestedColors: string;
  suggestedBackground: string;
}

export const BRIEF_MEDIA_RULES: Record<BriefMediaType, BriefMediaRule> = {
  banner: {
    mediaType: "banner",
    label: "Banner / Spanduk / Baliho",
    description: "Cetak outdoor/indoor bahan Flexi dengan ukuran meteran/cm.",
    allowedShapes: ["Landscape", "Portrait"],
    defaultShape: "Landscape",
    usesPaperDropdown: false,
    enforcesOrientationRatio: true,
    defaultWidthCm: "200",
    defaultHeightCm: "100",
  },
  kertas: {
    mediaType: "kertas",
    label: "Cetak Kertas (A4 / A3+)",
    description: "Poster, brosur, menu, atau flyer ukuran kertas standar.",
    allowedShapes: ["Portrait", "Landscape"],
    defaultShape: "Portrait",
    usesPaperDropdown: true,
    enforcesOrientationRatio: false,
    defaultWidthCm: "21",
    defaultHeightCm: "29.7",
  },
  stiker: {
    mediaType: "stiker",
    label: "Sticker Label / Logo",
    description: "Label kemasan UMKM, stiker vinyl waterproof, atau stiker die-cut.",
    allowedShapes: ["Kotak", "Bulat", "Oval", "Custom"],
    defaultShape: "Bulat",
    usesPaperDropdown: false,
    enforcesOrientationRatio: false,
    defaultWidthCm: "6",
    defaultHeightCm: "6",
    stickerSizePresets: [
      { label: "5 x 5 cm", widthCm: "5", heightCm: "5" },
      { label: "6 x 6 cm", widthCm: "6", heightCm: "6" },
      { label: "8 x 5 cm", widthCm: "8", heightCm: "5" },
      { label: "10 x 6 cm", widthCm: "10", heightCm: "6" },
    ],
  },
  lainnya: {
    mediaType: "lainnya",
    label: "Media Cetak Lainnya",
    description: "Neon box, papan akrilik, X-Banner, atau media promosi custom.",
    allowedShapes: ["Landscape", "Portrait", "Kotak", "Custom"],
    defaultShape: "Landscape",
    usesPaperDropdown: false,
    enforcesOrientationRatio: false,
    defaultWidthCm: "60",
    defaultHeightCm: "160",
  },
};

export const BRIEF_PAPER_SIZES: {
  value: BriefPaperSize;
  label: string;
  dimensionsText: string;
}[] = [
  { value: "A4", label: "A4 (21 x 29,7 cm)", dimensionsText: "21 x 29,7 cm" },
  { value: "A3+", label: "A3+ (32 x 48 cm)", dimensionsText: "32 x 48 cm" },
];

export const BRIEF_TEXT_STYLE_OPTIONS: {
  value: BriefStyleMode;
  label: string;
  ruleSummary: string;
}[] = [
  {
    value: "resmi",
    label: "Resmi (Bersih & Tegas)",
    ruleSummary:
      "Tipografi sans-serif/serif formal yang tegas, kontras tinggi, tanpa font dekoratif rumit.",
  },
  {
    value: "bebas",
    label: "Bebas (Kreatif & Ekspresif)",
    ruleSummary:
      "Tipografi dinamis/modern sesuai karakter brand, tetap mudah dibaca dari jarak pandang.",
  },
];

export const BRIEF_BACKGROUND_STYLE_OPTIONS: {
  value: BriefStyleMode;
  label: string;
  ruleSummary: string;
}[] = [
  {
    value: "resmi",
    label: "Resmi (Polos / Gradasi Halus)",
    ruleSummary:
      "Latar polos bersih atau gradasi lembut tanpa elemen ramai agar teks terbaca jelas.",
  },
  {
    value: "bebas",
    label: "Bebas (Tematik / Ilustrasi)",
    ruleSummary:
      "Boleh memakai elemen visual, tekstur, atau ilustrasi tematik dengan area teks tetap kontras.",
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
      suggestedTitle: "PERESMIAN GEDUNG PELAYANAN TERPADU",
      suggestedSubtitle: "Kabupaten Karanganyar Tahun 2026",
      suggestedDetails: "Senin, 18 Mei 2026 · Pukul 09.00 WIB · Halaman Kantor Kecamatan",
      suggestedContact: "Pemerintah Kabupaten Karanganyar · www.karanganyarkab.go.id",
      suggestedColors: "Sesuaikan tema",
      suggestedBackground: "Sesuaikan tema",
    },
    promo: {
      purposeKey: "promo",
      label: "Iklan / Promo Diskon",
      suggestedTitle: "PROMO GRAND OPENING DISKON 30%",
      suggestedSubtitle: "Khusus Pembelian Selama Bulan Ini",
      suggestedDetails: "Gratis konsultasi · Garansi produk resmi · Stok terbatas setiap hari",
      suggestedContact: "Order via WA: 0812-3456-7890 · IG @tokokita.kra",
      suggestedColors: "Sesuaikan tema",
      suggestedBackground: "Sesuaikan tema",
    },
    kuliner: {
      purposeKey: "kuliner",
      label: "Warung / Kuliner / UMKM Makanan",
      suggestedTitle: "KOPI SUSU & CAMILAN KHAS SOLO",
      suggestedSubtitle: "100% Gula Aren Asli · Fresh Setiap Hari",
      suggestedDetails: "Menu favorit: Es Kopi Susu Aren, Matcha Latte, Pisang Cokelat Lumer · Mulai Rp 10.000",
      suggestedContact: "WA Pesan Antar: 0813-xxxx-xxxx · Jl. M. Yamin Karanganyar",
      suggestedColors: "Sesuaikan tema",
      suggestedBackground: "Sesuaikan tema",
    },
    jasa: {
      purposeKey: "jasa",
      label: "Layanan Jasa / Bengkel / Kursus",
      suggestedTitle: "SERVICE AC & ELEKTRONIK PANGGILAN",
      suggestedSubtitle: "Teknisi Berpengalaman · Bergaransi & Cepat",
      suggestedDetails: "Cuci AC · Isi Freon · Bongkar Pasang · Melayani Area Karanganyar & Solo",
      suggestedContact: "Hubungi WA: 0857-xxxx-xxxx · Buka Setiap Hari 08.00–20.00",
      suggestedColors: "Sesuaikan tema",
      suggestedBackground: "Sesuaikan tema",
    },
    event: {
      purposeKey: "event",
      label: "Event / Komunitas / Pengajian / Lomba",
      suggestedTitle: "FESTIVAL KREATIF PEMUDA KARANGANYAR",
      suggestedSubtitle: "Pameran UMKM, Workshop & Live Music",
      suggestedDetails: "Minggu, 24 Mei 2026 · 08.00–17.00 WIB · Alun-Alun Karanganyar · Gratis Masuk",
      suggestedContact: "Info Stand & Pendaftaran: 0821-xxxx-xxxx · @eventkaranganyar",
      suggestedColors: "Sesuaikan tema",
      suggestedBackground: "Sesuaikan tema",
    },
  };
