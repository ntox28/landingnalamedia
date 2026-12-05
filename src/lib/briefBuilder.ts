import {
  BRIEF_ATTACHMENT_PHOTO_ROLES,
  BRIEF_BACKGROUND_STYLE_OPTIONS,
  BRIEF_LOGO_POSITIONS_FREE,
  BRIEF_LOGO_POSITIONS_OFFICIAL,
  BRIEF_MEDIA_RULES,
  BRIEF_PAPER_SIZES,
  BRIEF_PURPOSE_PRESETS,
  BRIEF_TEXT_STYLE_OPTIONS,
  type BriefAttachmentPhotoRole,
  type BriefBackgroundStyleKey,
  type BriefHasAttachmentPhoto,
  type BriefHasLogo,
  type BriefMediaType,
  type BriefPaperSize,
  type BriefPurposeKey,
  type BriefTextStyleKey,
} from "../data/briefTemplates";

export interface BriefFormState {
  // 1. Tipe Media
  mediaType: BriefMediaType;
  // 2. Bentuk / Orientasi / Kontur
  shape: string;
  // 3. Ukuran (cm atau ukuran kertas standar)
  widthCm: string;
  heightCm: string;
  paperSize: BriefPaperSize;
  // 4 & 5. Gaya Tulisan & Gaya Visual/Background
  textStyle: BriefTextStyleKey;
  backgroundStyle: BriefBackgroundStyleKey;
  // 6. Keperluan
  purpose: BriefPurposeKey;
  // 7. Logo
  hasLogo: BriefHasLogo;
  logoCount: number;
  logoPosition: string;
  // 8. Foto / Subjek Lampiran (opsional)
  hasAttachmentPhoto: BriefHasAttachmentPhoto;
  attachmentPhotoRole: BriefAttachmentPhotoRole;
  attachmentPhotoNote: string;
  // 9–14. Konten & Visual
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

export interface AspectRatioSpec {
  ratioText: string;
  orientationLabel: string;
  promptPhrase: string;
}

export interface MediaPurposeSuggestions {
  title: string;
  subtitle: string;
  details: string;
  contact: string;
  colors: string;
  background: string;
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
    hasAttachmentPhoto: "tidak",
    attachmentPhotoRole: "subjek_utama",
    attachmentPhotoNote: "",
    mainTitle: "",
    subtitle: "",
    detailText: "",
    contactCta: "",
    dominantColors: "",
    backgroundDetail: "",
  };
}

export function isOfficialModeActive(state: BriefFormState): boolean {
  return state.textStyle === "resmi" || state.backgroundStyle === "resmi";
}

export function isDimensionalStyleActive(state: BriefFormState): boolean {
  return state.textStyle === "tebal_3d" || state.backgroundStyle === "ilustrasi_3d";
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

export function getPurposeSuggestionsForMedia(
  purpose: BriefPurposeKey,
  mediaType: BriefMediaType
): MediaPurposeSuggestions {
  const preset = BRIEF_PURPOSE_PRESETS[purpose];
  if (mediaType === "stiker") {
    return {
      title: preset.suggestedStickerTitle,
      subtitle: preset.suggestedStickerSubtitle,
      details: "",
      contact: preset.suggestedStickerContact,
      colors: preset.suggestedColors,
      background: preset.suggestedBackground,
    };
  }
  if (mediaType === "lainnya") {
    return {
      title: preset.suggestedLogoTitle,
      subtitle: preset.suggestedLogoSubtitle,
      details: "",
      contact: "",
      colors: preset.suggestedColors,
      background: preset.suggestedBackground,
    };
  }
  return {
    title: preset.suggestedTitle,
    subtitle: preset.suggestedSubtitle,
    details: preset.suggestedDetails,
    contact: preset.suggestedContact,
    colors: preset.suggestedColors,
    background: preset.suggestedBackground,
  };
}

export function validateBriefForm(state: BriefFormState): BriefValidationResult {
  const mediaRule = BRIEF_MEDIA_RULES[state.mediaType];
  let dimensionError: string | null = null;
  let canSwapDimensions = false;
  let titleError: string | null = null;

  if (!state.mainTitle.trim()) {
    titleError =
      state.mediaType === "stiker"
        ? "Nama produk atau brand wajib diisi agar teks utama stiker jelas."
        : state.mediaType === "lainnya"
        ? "Nama brand atau judul utama wajib diisi."
        : "Judul utama desain wajib diisi agar AI menampilkan teks fokus yang tepat.";
  }

  if (!mediaRule.usesPaperDropdown) {
    const width = Number(state.widthCm);
    const height = Number(state.heightCm);

    if (
      !Number.isFinite(width) ||
      width <= 0 ||
      !Number.isFinite(height) ||
      height <= 0
    ) {
      dimensionError =
        "Masukkan angka Panjang dan Tinggi yang valid (lebih dari 0 cm).";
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

/**
 * Format label ukuran fisik (cm / A4 / A3+) KHUSUS untuk pesan WhatsApp ke CS cetak,
 * BUKAN untuk prompt visual AI.
 */
export function formatBriefSizeLabel(state: BriefFormState): string {
  const mediaRule = BRIEF_MEDIA_RULES[state.mediaType];
  if (mediaRule.usesPaperDropdown) {
    const found = BRIEF_PAPER_SIZES.find((p) => p.value === state.paperSize);
    return found ? `${found.value} (${found.dimensionsText})` : state.paperSize;
  }
  return `${state.widthCm || "-"} cm x ${state.heightCm || "-"} cm`;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function simplifyAspectRatio(width: number, height: number): [number, number] {
  const scale = 10;
  const scaledW = Math.round(width * scale);
  const scaledH = Math.round(height * scale);
  const divisor = gcd(scaledW, scaledH);
  const exactW = scaledW / divisor;
  const exactH = scaledH / divisor;

  if (exactW <= 16 && exactH <= 16) {
    return [exactW, exactH];
  }

  const target = width / height;
  let bestW = 1;
  let bestH = 1;
  let bestError = Number.POSITIVE_INFINITY;

  for (let b = 1; b <= 12; b++) {
    const a = Math.max(1, Math.round(target * b));
    if (a > 16) continue;
    const err = Math.abs(a / b - target) / target;
    if (err < bestError) {
      bestError = err;
      const d = gcd(a, b);
      bestW = a / d;
      bestH = b / d;
    }
  }

  return [bestW, bestH];
}

/**
 * Mengonversi dimensi fisik (cm / kertas) menjadi rasio aspek & orientasi murni
 * tanpa mencantumkan angka ukuran fisik/satuan cm ke dalam prompt visual AI.
 */
export function computeAspectRatioSpec(state: BriefFormState): AspectRatioSpec {
  const mediaRule = BRIEF_MEDIA_RULES[state.mediaType];

  if (mediaRule.usesPaperDropdown) {
    const paperMeta =
      BRIEF_PAPER_SIZES.find((p) => p.value === state.paperSize) ||
      BRIEF_PAPER_SIZES[0];
    const isLandscape = state.shape === "Landscape";
    const ratioText = isLandscape
      ? paperMeta.landscapeRatio
      : paperMeta.portraitRatio;
    const orientationLabel = isLandscape
      ? "mendatar (landscape)"
      : "tegak (portrait)";
    return {
      ratioText,
      orientationLabel,
      promptPhrase: `rasio aspek ${ratioText} dengan orientasi ${orientationLabel}`,
    };
  }

  if (
    state.shape === "Emblem / Lingkaran Penuh" ||
    (state.mediaType === "stiker" && state.shape === "Bulat")
  ) {
    return {
      ratioText: "1:1",
      orientationLabel: "persegi simetris (lingkaran / emblem penuh)",
      promptPhrase:
        "rasio aspek 1:1 (kanvas persegi simetris untuk kontur lingkaran/emblem penuh)",
    };
  }

  const w = Number(state.widthCm);
  const h = Number(state.heightCm);
  if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
    const [rw, rh] = simplifyAspectRatio(w, h);
    const ratioText = `${rw}:${rh}`;
    let orientationLabel = "persegi (simetris)";
    if (rw > rh) {
      orientationLabel = "mendatar (landscape)";
    } else if (rw < rh) {
      orientationLabel = "tegak (portrait)";
    }
    return {
      ratioText,
      orientationLabel,
      promptPhrase: `rasio aspek ${ratioText} dengan orientasi ${orientationLabel}`,
    };
  }

  return {
    ratioText: "1:1",
    orientationLabel: state.shape.toLowerCase(),
    promptPhrase: `orientasi ${state.shape.toLowerCase()}`,
  };
}

function buildMediaCompositionLines(
  state: BriefFormState,
  aspectSpec: AspectRatioSpec,
  dimensionalMode: boolean
): string[] {
  const artworkEdgeStyle = dimensionalMode
    ? "direct print artwork penuh dari tepi ke tepi"
    : "full-bleed flat 2D artwork penuh dari tepi ke tepi";

  const structuredProductNote =
    state.backgroundStyle === "produk_terstruktur"
      ? " Pisahkan area fokus visual produk/subjek dengan blok informasi teks secara tegas dan terstruktur rapi tanpa saling menumpuk."
      : "";

  switch (state.mediaType) {
    case "banner":
      return [
        `- Format Kanvas: ${aspectSpec.promptPhrase}, ${artworkEdgeStyle}.`,
        `- Karakter Tata Letak: Komposisi spanduk berjarak pandang jauh dengan judul utama paling dominan, kontras sangat tinggi, dan alur baca cepat.${structuredProductNote}`,
        `- Ruang Aman Tepi: Sisakan ruang aman (safe margin) kosong di seluruh pinggiran desain agar teks penting tidak terpotong saat finishing cetak.`,
      ];

    case "kertas":
      return [
        `- Format Kanvas: ${aspectSpec.promptPhrase}, ${artworkEdgeStyle}.`,
        `- Karakter Tata Letak: Tata letak cetak kertas (poster/brosur/flyer) yang bersih, grid tipografi terstruktur, hierarki jelas antara judul, poin isi, dan kontak.${structuredProductNote}`,
        `- Ruang Aman Tepi: Sisakan margin aman yang konsisten di sekeliling halaman agar seluruh teks aman saat pemotongan kertas.`,
      ];

    case "stiker": {
      let shapeInstruction = "";
      if (state.shape === "Bulat") {
        shapeInstruction =
          "Bentuk stiker HARUS murni lingkaran utuh yang terisolasi bersih di tengah latar putih polos murni (#FFFFFF), TANPA bingkai kartu persegi tambahan, TANPA kotak luar, dan TANPA bayangan jatuh di luar lingkaran.";
      } else if (state.shape === "Emblem / Lingkaran Penuh") {
        shapeInstruction =
          "Bentuk stiker HARUS berupa emblem / lingkaran penuh simetris (rasio 1:1) dengan batas lingkaran luar yang utuh dan presisi, terisolasi bersih di atas latar putih polos murni (#FFFFFF), TANPA bingkai kartu persegi tambahan dan TANPA bayangan jatuh di luar kontur.";
      } else if (state.shape === "Oval") {
        shapeInstruction =
          "Bentuk stiker HARUS murni oval/elips utuh yang terisolasi bersih di tengah latar putih polos murni (#FFFFFF), TANPA bingkai kartu persegi tambahan, TANPA kotak luar, dan TANPA bayangan jatuh di luar oval.";
      } else if (state.shape === "Kontur Bebas (Die-Cut)") {
        shapeInstruction =
          "Bentuk stiker menggunakan kontur potong bebas (custom contour die-cut) yang mengikuti siluet luar tipografi/ilustrasi/objek secara rapat dan rapi, terisolasi bersih di atas latar putih polos murni (#FFFFFF), TANPA bingkai kartu persegi pembungkus dan TANPA bayangan jatuh di luar kontur.";
      } else {
        shapeInstruction =
          "Bentuk stiker kotak rapi dengan tepian presisi yang terisolasi bersih di atas latar putih polos murni (#FFFFFF) tanpa bayangan jatuh di luar kontur.";
      }

      const isCurvedOrDieCut =
        state.shape === "Bulat" ||
        state.shape === "Emblem / Lingkaran Penuh" ||
        state.shape === "Oval" ||
        state.shape === "Kontur Bebas (Die-Cut)";

      return [
        `- Format Kanvas: ${aspectSpec.promptPhrase}.`,
        `- Bentuk & Isolasi Stiker: ${shapeInstruction}`,
        `- Karakter Tata Letak: Label kemasan ringkas, fokus penuh pada nama produk/brand, tata letak seimbang dan tidak penuh sesak${
          isCurvedOrDieCut
            ? ", dengan elemen teks menyatu rapi mengikuti ruang dalam kontur tanpa menempel garis tepi."
            : "."
        }${structuredProductNote}`,
      ];
    }

    case "lainnya":
    default: {
      let shapeInstruction = "";
      if (state.shape === "Emblem / Lingkaran Penuh") {
        shapeInstruction =
          "Karya berbentuk emblem / lencana lingkaran penuh simetris (rasio 1:1) yang terisolasi bersih di atas latar putih polos murni (#FFFFFF), TANPA bingkai kartu persegi tambahan dan TANPA bayangan jatuh di luar kontur.";
      } else if (state.shape === "Kontur Bebas (Die-Cut)") {
        shapeInstruction =
          "Karya menggunakan kontur bebas (custom contour die-cut) mengikuti siluet luar tipografi/maskot/simbol secara utuh dan presisi, terisolasi bersih di atas latar putih polos murni (#FFFFFF), TANPA bingkai kartu persegi tambahan dan TANPA bayangan jatuh di luar kontur.";
      } else if (state.shape === "Kotak") {
        shapeInstruction =
          "Karya logo / grafis identitas simetris proporsional berbentuk persegi, terisolasi bersih di atas latar putih polos murni (#FFFFFF) tanpa bingkai kartu tambahan dan tanpa bayangan jatuh di luar karya.";
      } else {
        shapeInstruction = `Karya logo / grafis identitas proporsional mengikuti orientasi ${aspectSpec.orientationLabel}, terisolasi bersih di atas latar putih polos murni (#FFFFFF) tanpa bingkai kartu tambahan dan tanpa bayangan jatuh di luar karya.`;
      }

      return [
        `- Format Kanvas: ${aspectSpec.promptPhrase}.`,
        `- Bentuk & Isolasi Karya: ${shapeInstruction}`,
        `- Karakter Tata Letak: Minimalis, ikonik, mudah dikenali, tanpa teks promosi iklan yang ramai.${structuredProductNote}`,
      ];
    }
  }
}

/**
 * Menyusun prompt AI siap salin (Gemini / ChatGPT / Claude / Ideogram)
 * dengan formula khusus per tipe media, gaya ekspresif, dukungan foto lampiran,
 * dan Print-Ready Guardrails.
 */
export function generateAiDesignPrompt(state: BriefFormState): string {
  const mediaRule = BRIEF_MEDIA_RULES[state.mediaType];
  const purposePreset = BRIEF_PURPOSE_PRESETS[state.purpose];
  const aspectSpec = computeAspectRatioSpec(state);
  const textStyleMeta =
    BRIEF_TEXT_STYLE_OPTIONS.find((o) => o.value === state.textStyle) ||
    BRIEF_TEXT_STYLE_OPTIONS[0];
  const bgStyleMeta =
    BRIEF_BACKGROUND_STYLE_OPTIONS.find((o) => o.value === state.backgroundStyle) ||
    BRIEF_BACKGROUND_STYLE_OPTIONS[0];
  const officialMode = isOfficialModeActive(state);
  const dimensionalMode = isDimensionalStyleActive(state);

  const rawColors = state.dominantColors.trim();
  const resolvedColors =
    !rawColors || rawColors.toLowerCase() === "sesuaikan tema"
      ? purposePreset.defaultColorMood
      : rawColors;

  const rawBg = state.backgroundDetail.trim();
  const isDefaultBg = !rawBg || rawBg.toLowerCase() === "sesuaikan tema";
  const resolvedBg = mediaRule.isolatedOnWhiteCanvas
    ? isDefaultBg
      ? `Latar luar kanvas wajib putih polos murni (#FFFFFF); bagian dalam desain mengikuti ${purposePreset.defaultBackgroundMood}`
      : `Latar luar kanvas wajib putih polos murni (#FFFFFF); bagian dalam desain menggunakan nuansa: ${rawBg}`
    : isDefaultBg
    ? officialMode
      ? "Latar polos bersih atau gradasi halus formal tanpa ornamen ramai agar teks sangat jelas terbaca."
      : purposePreset.defaultBackgroundMood
    : rawBg;

  // Whitelist ketat: hanya teks yang diinput pengguna & aktif pada tipe media terpilih
  const textWhitelistLines: string[] = [];
  const cleanTitle = state.mainTitle.trim();
  const cleanSubtitle = state.subtitle.trim();
  const cleanDetail = mediaRule.fieldConfig.showDetailText
    ? state.detailText.trim()
    : "";
  const cleanContact = mediaRule.fieldConfig.showContactCta
    ? state.contactCta.trim()
    : "";

  if (cleanTitle) {
    textWhitelistLines.push(`- Teks Utama (paling menonjol): "${cleanTitle}"`);
  }
  if (cleanSubtitle) {
    textWhitelistLines.push(`- Teks Pendukung: "${cleanSubtitle}"`);
  }
  if (cleanDetail) {
    textWhitelistLines.push(`- Teks Rincian: "${cleanDetail}"`);
  }
  if (cleanContact) {
    textWhitelistLines.push(`- Teks Kontak: "${cleanContact}"`);
  }

  const openingLine = dimensionalMode
    ? `Buatkan 1 (SATU) karya ${mediaRule.promptMediaName} langsung untuk produksi cetak (direct print artwork) bergaya ekspresif berdimensi 3D / semi-3D di dalam elemen tipografi atau ilustrasinya, dengan ${purposePreset.visualMoodDirective}.`
    : `Buatkan 1 (SATU) karya ${mediaRule.promptMediaName} bergaya flat 2D datar langsung untuk produksi cetak (direct print artwork), dengan ${purposePreset.visualMoodDirective}.`;

  let sectionNumber = 1;
  const lines: string[] = [
    openingLine,
    "",
    `${sectionNumber++}. FORMAT, RASIO & KOMPOSISI:`,
    ...buildMediaCompositionLines(state, aspectSpec, dimensionalMode),
    "",
    `${sectionNumber++}. ARAHAN VISUAL, GAYA FONT & WARNA:`,
    `- Suasana Visual (HANYA arahan estetika, JANGAN ditulis sebagai teks): ${purposePreset.visualMoodDirective}.`,
    `- Gaya Tipografi (${textStyleMeta.label}): ${textStyleMeta.ruleSummary}`,
    `- Gaya Visual & Latar (${bgStyleMeta.label}): ${bgStyleMeta.ruleSummary}`,
    `- Palet Warna Dominan: ${resolvedColors}.`,
    `- Detail Latar Desain: ${resolvedBg}.`,
    "",
    `${sectionNumber++}. DAFTAR TEKS WAJIB (WHITELIST KETAT — BAHASA INDONESIA, EJAAN PERSIS):`,
    ...textWhitelistLines,
    "- ATURAN TEKS KETAT: HANYA teks di dalam tanda kutip di atas yang boleh muncul pada gambar. DILARANG menambahkan kata lain, label kategori, judul bagian, nama media, angka/tahun/tanggal acak, teks mikro dekoratif, huruf palsu (gibberish), atau tulisan meta apa pun di luar daftar kutipan tersebut.",
    "- AREA PITA / LINGKAR TEPI EMBLEM: Jika desain memakai pita, banner kecil, atau ring tepi emblem tanpa teks dari daftar di atas, biarkan area tersebut POLOS bersih (tanpa huruf isian otomatis).",
  ];

  if (state.hasAttachmentPhoto === "ada") {
    const cleanPhotoNote = state.attachmentPhotoNote.trim();
    const photoRoleMeta =
      BRIEF_ATTACHMENT_PHOTO_ROLES.find(
        (r) => r.value === state.attachmentPhotoRole
      ) || BRIEF_ATTACHMENT_PHOTO_ROLES[0];

    lines.push("");
    lines.push(`${sectionNumber++}. INTEGRASI FOTO / SUBJEK LAMPIRAN:`);
    lines.push(`- Peran Foto Lampiran: ${photoRoleMeta.label}.`);
    lines.push(`- Arahan Penempatan Foto: ${photoRoleMeta.promptDirective}`);
    if (cleanPhotoNote) {
      lines.push(`- Keterangan Foto yang Dilampirkan: ${cleanPhotoNote}.`);
    }
    lines.push(
      "- Keterbacaan Teks: Jaga kontras tinggi di seluruh area teks whitelist agar tulisan tidak pernah tertutup, tertabrak, atau kalah kontras oleh foto lampiran."
    );
  }

  lines.push("");
  lines.push(`${sectionNumber++}. AREA LOGO:`);
  if (state.hasLogo === "ada") {
    lines.push(
      `- Sediakan ruang kosong murni (pure negative space) di area ${state.logoPosition} yang cukup untuk menempel ${state.logoCount} logo secara manual nantinya.`
    );
    lines.push(
      `- Area kosong tersebut WAJIB menyatu mulus dengan warna/tekstur background di sekitarnya. DILARANG KERAS menggambar lingkaran, kotak, bingkai, garis putus-putus, lencana kosong, ikon generik, atau menulis kata "LOGO" / "PLACEHOLDER" di area tersebut.`
    );
  } else if (state.mediaType === "lainnya") {
    lines.push(
      "- Fokus membuat 1 desain identitas/simbol grafis mandiri yang utuh bersama teks pada daftar di atas, tanpa menyisakan ruang placeholder terpisah."
    );
  } else {
    lines.push(
      "- Tidak menyisakan ruang logo terpisah; manfaatkan seluruh komposisi secara seimbang untuk teks dan elemen visual utama."
    );
  }

  lines.push("");
  lines.push(`${sectionNumber++}. ATURAN WAJIB HASIL DESAIN SIAP PRODUKSI:`);
  lines.push(
    "- HANYA 1 DESAIN TUNGGAL: Hasilkan tepat 1 (satu) desain utuh saja. DILARANG membuat 2 variasi/model, tampilan atas-bawah, split view, sebelum-sesudah, atau kolase beberapa desain."
  );

  if (dimensionalMode) {
    lines.push(
      "- TANPA MOCKUP FISIK & TANPA SHADOW LUAR: Efek ketebalan/layer 3D atau semi-3D HANYA berlaku pada tipografi/ilustrasi di dalam karya desain. DILARANG KERAS menampilkan mockup fisik 3D, latar ruangan, meja, dinding, tangan, kemasan/botol nyata, bingkai foto/kartu ekstra, atau bayangan jatuh (drop shadow) di luar bidang/kontur desain."
    );
  } else {
    lines.push(
      "- FLAT 2D TANPA MOCKUP & TANPA SHADOW: Wajib karya grafis datar 2D langsung (flat 2D artwork). DILARANG KERAS menampilkan bayangan jatuh (drop shadow), efek mockup fisik 3D, latar ruangan, meja, dinding, tangan, kemasan/botol nyata, bingkai foto/kartu ekstra, atau properti fotografi apa pun."
    );
  }

  lines.push(
    "- TANPA ANGKA UKURAN & GARIS UKUR: DILARANG menulis angka ukuran fisik, satuan panjang, simbol dimensi, panah ukur, penggaris, atau tanda potong di dalam gambar."
  );
  lines.push(
    "- ANTI-TEKS NYASAR & GIBBERISH: DILARANG memunculkan huruf acak, teks mikro hiasan, kata tidak bermakna (gibberish), nomor/tahun tambahan di luar input pengguna, atau tulisan otomatis di sepanjang lingkar/pita emblem. Seluruh huruf yang tampil wajib 100% cocok dengan ejaan daftar teks wajib."
  );
  lines.push(
    "- KUALITAS AKHIR: Resolusi tinggi, tepi grafis dan huruf tajam, kontras warna matang untuk cetak, tanpa watermark, dan tanpa typo."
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
