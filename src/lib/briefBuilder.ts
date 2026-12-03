import {
  BRIEF_BACKGROUND_STYLE_OPTIONS,
  BRIEF_LOGO_POSITIONS_FREE,
  BRIEF_LOGO_POSITIONS_OFFICIAL,
  BRIEF_MEDIA_RULES,
  BRIEF_PAPER_SIZES,
  BRIEF_PURPOSE_PRESETS,
  BRIEF_TEXT_STYLE_OPTIONS,
  type BriefHasLogo,
  type BriefMediaType,
  type BriefPaperSize,
  type BriefPurposeKey,
  type BriefStyleMode,
} from "../data/briefTemplates";

export interface BriefFormState {
  // 1. Tipe Media
  mediaType: BriefMediaType;
  // 2. Bentuk / Orientasi
  shape: string;
  // 3. Ukuran (cm atau ukuran kertas standar)
  widthCm: string;
  heightCm: string;
  paperSize: BriefPaperSize;
  // 4 & 5. Gaya Tulisan & Background (Resmi vs Bebas)
  textStyle: BriefStyleMode;
  backgroundStyle: BriefStyleMode;
  // 6. Keperluan
  purpose: BriefPurposeKey;
  // 7. Logo
  hasLogo: BriefHasLogo;
  logoCount: number;
  logoPosition: string;
  // 8–13. Konten & Visual
  mainTitle: string;
  subtitle: string;
  detailText: string;
  contactCta: string;
  dominantColors: string;
  backgroundDetail: string;
}

export interface BriefValidationResult {
  isValid: boolean;
  dimensionError: string | null;
  canSwapDimensions: boolean;
  titleError: string | null;
}

export function createInitialBriefState(): BriefFormState {
  const defaultMedia = BRIEF_MEDIA_RULES.banner;
  return {
    mediaType: "banner",
    shape: defaultMedia.defaultShape,
    widthCm: defaultMedia.defaultWidthCm,
    heightCm: defaultMedia.defaultHeightCm,
    paperSize: "A4",
    textStyle: "bebas",
    backgroundStyle: "bebas",
    purpose: "promo",
    hasLogo: "tidak",
    logoCount: 1,
    logoPosition: BRIEF_LOGO_POSITIONS_OFFICIAL[0],
    mainTitle: "",
    subtitle: "",
    detailText: "",
    contactCta: "",
    dominantColors: "Sesuaikan tema",
    backgroundDetail: "Sesuaikan tema",
  };
}

export function isOfficialModeActive(state: BriefFormState): boolean {
  return state.textStyle === "resmi" || state.backgroundStyle === "resmi";
}

export function getAllowedLogoPositions(state: BriefFormState): readonly string[] {
  return isOfficialModeActive(state)
    ? BRIEF_LOGO_POSITIONS_OFFICIAL
    : BRIEF_LOGO_POSITIONS_FREE;
}

export function swapBriefDimensions(state: BriefFormState): BriefFormState {
  return {
    ...state,
    widthCm: state.heightCm,
    heightCm: state.widthCm,
  };
}

export function validateBriefForm(state: BriefFormState): BriefValidationResult {
  const mediaRule = BRIEF_MEDIA_RULES[state.mediaType];
  let dimensionError: string | null = null;
  let canSwapDimensions = false;
  let titleError: string | null = null;

  if (!state.mainTitle.trim()) {
    titleError = "Judul utama desain wajib diisi agar AI menampilkan teks fokus yang tepat.";
  }

  if (!mediaRule.usesPaperDropdown) {
    const width = Number(state.widthCm);
    const height = Number(state.heightCm);

    if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
      dimensionError = "Masukkan angka Panjang dan Tinggi yang valid (lebih dari 0 cm).";
    } else if (mediaRule.enforcesOrientationRatio) {
      if (state.shape === "Landscape" && width <= height) {
        dimensionError = `Untuk bentuk Landscape, Panjang (${width} cm) harus lebih besar dari Tinggi (${height} cm).`;
        canSwapDimensions = width < height;
      } else if (state.shape === "Portrait" && height <= width) {
        dimensionError = `Untuk bentuk Portrait, Tinggi (${height} cm) harus lebih besar dari Panjang (${width} cm).`;
        canSwapDimensions = height < width;
      }
    }
  }

  return {
    isValid: !dimensionError && !titleError,
    dimensionError,
    canSwapDimensions,
    titleError,
  };
}

export function formatBriefSizeLabel(state: BriefFormState): string {
  const mediaRule = BRIEF_MEDIA_RULES[state.mediaType];
  if (mediaRule.usesPaperDropdown) {
    const found = BRIEF_PAPER_SIZES.find((p) => p.value === state.paperSize);
    return found ? `${found.value} (${found.dimensionsText})` : state.paperSize;
  }
  return `${state.widthCm || "-"} cm x ${state.heightCm || "-"} cm`;
}

function getAspectRatioHint(state: BriefFormState): string {
  const mediaRule = BRIEF_MEDIA_RULES[state.mediaType];
  if (mediaRule.usesPaperDropdown) {
    return state.shape === "Landscape"
      ? `rasio kertas ${state.paperSize} mendatar (landscape)`
      : `rasio kertas ${state.paperSize} tegak (portrait)`;
  }

  const w = Number(state.widthCm);
  const h = Number(state.heightCm);
  if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
    const ratio = (w / h).toFixed(2);
    return `proporsi ukuran ${w} cm (panjang) x ${h} cm (tinggi), rasio lebar:tinggi sekitar ${ratio}:1`;
  }
  return `bentuk ${state.shape}`;
}

/**
 * Menyusun prompt AI siap salin (Gemini / ChatGPT / Claude / Ideogram)
 * berbasis 13 field dan aturan validasi cetak Nala Media.
 */
export function generateAiDesignPrompt(state: BriefFormState): string {
  const mediaRule = BRIEF_MEDIA_RULES[state.mediaType];
  const purposePreset = BRIEF_PURPOSE_PRESETS[state.purpose];
  const textStyleMeta =
    BRIEF_TEXT_STYLE_OPTIONS.find((o) => o.value === state.textStyle) ||
    BRIEF_TEXT_STYLE_OPTIONS[0];
  const bgStyleMeta =
    BRIEF_BACKGROUND_STYLE_OPTIONS.find((o) => o.value === state.backgroundStyle) ||
    BRIEF_BACKGROUND_STYLE_OPTIONS[0];
  const officialMode = isOfficialModeActive(state);

  const rawColors = state.dominantColors.trim();
  const resolvedColors =
    !rawColors || rawColors.toLowerCase() === "sesuaikan tema"
      ? `Sesuaikan tema secara harmonis, profesional, dan relevan dengan kategori "${purposePreset.label}"`
      : rawColors;

  const rawBg = state.backgroundDetail.trim();
  const resolvedBg =
    !rawBg || rawBg.toLowerCase() === "sesuaikan tema"
      ? officialMode
        ? "Latar polos bersih atau gradasi halus profesional tanpa ornamen ramai agar teks sangat jelas terbaca."
        : `Sesuaikan tema background yang estetis, rapi, dan mendukung kontras teks untuk "${purposePreset.label}"`
      : rawBg;

  const lines: string[] = [
    `Buatkan desain grafis siap cetak untuk ${mediaRule.label} keperluan "${purposePreset.label}".`,
    "",
    "SPESIFIKASI FORMAT & UKURAN:",
    `- Tipe Media: ${mediaRule.label}`,
    `- Bentuk / Orientasi: ${state.shape}`,
    `- Ukuran Cetak: ${formatBriefSizeLabel(state)} (${getAspectRatioHint(state)})`,
    `- Ruang Aman (Safe Margin): Sisakan ruang kosong rapi di tepi desain agar teks penting tidak terpotong saat finishing cetak.`,
    "",
    "GAYA VISUAL & TIPOGRAFI:",
    `- Mode Gaya: ${officialMode ? "RESMI / FORMAL" : "BEBAS / KREATIF"}`,
    `- Gaya Tulisan: ${textStyleMeta.label} — ${textStyleMeta.ruleSummary}`,
    `- Gaya Background: ${bgStyleMeta.label} — ${bgStyleMeta.ruleSummary}`,
    `- Warna Dominan: ${resolvedColors}`,
    `- Detail Background: ${resolvedBg}`,
    "",
    "SUSUNAN TEKS YANG WAJIB TERTULIS JELAS (BAHASA INDONESIA, EJAAN PERSIS):",
    `- Judul Utama (paling besar & mencolok): "${state.mainTitle.trim()}"`,
  ];

  if (state.subtitle.trim()) {
    lines.push(`- Sub Judul: "${state.subtitle.trim()}"`);
  }
  if (state.detailText.trim()) {
    lines.push(`- Detail Informasi Tambahan: "${state.detailText.trim()}"`);
  }
  if (state.contactCta.trim()) {
    lines.push(`- Kontak / Ajakan (CTA): "${state.contactCta.trim()}"`);
  }

  lines.push("");
  lines.push("PENEMPATAN LOGO:");
  if (state.hasLogo === "ada") {
    lines.push(
      `- Sediakan area bersih/placeholder khusus untuk ${state.logoCount} logo di posisi ${state.logoPosition} agar logo asli dapat ditempel rapi tanpa menabrak teks utama.`
    );
  } else {
    lines.push("- Tidak menggunakan logo; fokus penuh pada hierarki judul dan informasi utama.");
  }

  lines.push("");
  lines.push(
    "ATURAN KUALITAS HASIL: Resolusi tinggi, tata letak seimbang, teks tajam dan mudah dibaca, warna siap cetak (hindari warna terlalu gelap pada teks utama), tanpa watermark, tanpa teks acak/typo tambahan."
  );

  return lines.join("\n");
}

/**
 * Pesan WhatsApp singkat saat pelanggan siap mengirim file desain jadi ke CS Nala Media.
 */
export function generateWhatsAppReadyDesignMessage(
  state: BriefFormState
): string {
  const mediaRule = BRIEF_MEDIA_RULES[state.mediaType];
  const lines = [
    "Halo Admin Nala Media, saya sudah membuat desain jadi menggunakan bantuan Prompt Desain dan siap kirim filenya untuk dicetak.",
    "",
    "Spesifikasi Cetak:",
    `- Media: ${mediaRule.label}`,
    `- Bentuk/Orientasi: ${state.shape}`,
    `- Ukuran: ${formatBriefSizeLabel(state)}`,
    `- Judul Desain: ${state.mainTitle.trim() || "(terlampir di file desain)"}`,
    "",
    "Saya akan segera lampirkan file desain jadinya di chat ini. Mohon info estimasi harga & proses cetaknya ya, terima kasih!",
  ];
  return lines.join("\n");
}
