import { supabase } from "./supabase";
import type {
  DeveloperCmsAccess,
  LandingArticle,
  LandingProduct,
  LandingSiteSettings,
  LandingTestimonial,
  OnlineOrderPricingCategory,
  ProductOrderConfig,
  TrackingScopeMode,
} from "../types";
import heroDefaultImg from "../assets/images/Hero_Nala.png";
import stickerDefaultImg from "../assets/images/nala_stickers_labels_1784167983123.jpg";
import acrylicDefaultImg from "../assets/images/nala_acrylic_sign_1784167996129.jpg";

export const LANDING_ASSETS_BUCKET = "landing-assets";
export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_RASTER_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
] as const;

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export type AssetUploadFolder =
  | "hero"
  | "products"
  | "portfolio"
  | "testimonials"
  | "articles";

export const PORTFOLIO_CATEGORY_PREFIX = "PORTFOLIO:";

export function isPortfolioProductRow(
  item: Pick<LandingProduct, "category_badge"> | null | undefined
): boolean {
  return (item?.category_badge || "")
    .trim()
    .toUpperCase()
    .startsWith(PORTFOLIO_CATEGORY_PREFIX);
}

export function stripPortfolioPrefix(
  categoryBadge: string | null | undefined
): string {
  const trimmed = (categoryBadge || "").trim();
  if (trimmed.toUpperCase().startsWith(PORTFOLIO_CATEGORY_PREFIX)) {
    return trimmed.slice(PORTFOLIO_CATEGORY_PREFIX.length).trim();
  }
  return trimmed;
}

export function formatPortfolioCategoryBadge(category: string): string {
  const clean = stripPortfolioPrefix(category);
  return clean ? `PORTFOLIO: ${clean}` : "PORTFOLIO: Umum";
}

const ORDER_CONFIG_MARKER_START = "<!--NALA_ORDER_CFG:";
const ORDER_CONFIG_MARKER_END = "-->";
const ORDER_CONFIG_REGEX = /<!--NALA_ORDER_CFG:([\s\S]*?)-->/g;

function cleanStringArray(values: unknown): string[] {
  if (!Array.isArray(values)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const val of values) {
    if (typeof val !== "string") continue;
    const trimmed = val.trim().replace(/\s+/g, " ").slice(0, 80);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
    if (result.length >= 40) break;
  }
  return result;
}

/**
 * Memisahkan deskripsi bersih produk dengan JSON konfigurasi order
 * yang disematkan pada kolom `landing_products.short_description`
 * agar tidak membutuhkan tabel atau kolom baru di Supabase.
 */
export function parseProductOrderConfig(
  rawShortDescription: string | null | undefined
): {
  cleanDescription: string;
  orderConfig: ProductOrderConfig | null;
} {
  const raw = typeof rawShortDescription === "string" ? rawShortDescription : "";
  if (!raw.includes(ORDER_CONFIG_MARKER_START)) {
    return { cleanDescription: raw.trim(), orderConfig: null };
  }

  let parsedConfig: ProductOrderConfig | null = null;
  let match: RegExpExecArray | null = null;
  const matcher = new RegExp(ORDER_CONFIG_REGEX.source, "g");
  while ((match = matcher.exec(raw)) !== null) {
    const jsonPayload = match[1]?.trim();
    if (!jsonPayload) continue;
    try {
      const obj = JSON.parse(jsonPayload) as Partial<ProductOrderConfig>;
      if (obj && typeof obj === "object") {
        const pricingCategory: OnlineOrderPricingCategory =
          obj.pricingCategory === "per_luas" ? "per_luas" : "per_pcs";
        parsedConfig = {
          pricingCategory,
          materials: cleanStringArray(obj.materials),
          finishings: cleanStringArray(obj.finishings),
        };
      }
    } catch {
      // Abaikan payload rusak, tetap kembalikan deskripsi bersih
    }
  }

  const cleanDescription = raw.replace(ORDER_CONFIG_REGEX, "").trim();
  return { cleanDescription, orderConfig: parsedConfig };
}

export function stripProductOrderConfig(
  rawShortDescription: string | null | undefined
): string {
  return parseProductOrderConfig(rawShortDescription).cleanDescription;
}

export function serializeProductOrderConfig(
  cleanDescription: string,
  config: ProductOrderConfig
): string {
  const cleanText = cleanDescription.replace(ORDER_CONFIG_REGEX, "").trim();
  const normalizedConfig: ProductOrderConfig = {
    pricingCategory: config.pricingCategory === "per_luas" ? "per_luas" : "per_pcs",
    materials: cleanStringArray(config.materials),
    finishings: cleanStringArray(config.finishings),
  };
  const marker = `${ORDER_CONFIG_MARKER_START}${JSON.stringify(
    normalizedConfig
  )}${ORDER_CONFIG_MARKER_END}`;
  return cleanText ? `${cleanText}\n${marker}` : marker;
}

const ORDER_REDIRECT_MARKER_START = "<!--NALA_ORDER_REDIRECT:";
const ORDER_REDIRECT_MARKER_END = "-->";
const ORDER_REDIRECT_REGEX = /<!--NALA_ORDER_REDIRECT:([\s\S]*?)-->/g;

const TRACKING_SCOPE_MARKER_START = "<!--NALA_TRACKING_SCOPE:";
const TRACKING_SCOPE_MARKER_END = "-->";
const TRACKING_SCOPE_REGEX = /<!--NALA_TRACKING_SCOPE:([\s\S]*?)-->/g;

export const DEFAULT_TRACKING_SCOPE_MODE: TrackingScopeMode = "tenant_only";
export const DEFAULT_TRACKING_TENANT_IDENTIFIER = "nala-media-digital-printing";

export function isUuidIdentifier(value: string | null | undefined): boolean {
  const clean = (value || "").trim();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    clean
  );
}

export function sanitizeTrackingTenantIdentifier(
  raw: string | null | undefined
): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/<!--|-->/g, "")
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u001F\u007F]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

function isDisallowedRedirectHostname(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.$/, "");
  if (!host) return true;
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "[::1]" ||
    host === "::1"
  ) {
    return true;
  }

  // Blokir alamat IPv4 lokal / privat / link-local
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    const c = Number(ipv4Match[3]);
    const d = Number(ipv4Match[4]);
    if (a > 255 || b > 255 || c > 255 || d > 255) return true;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    return false;
  }

  // Host domain publik wajib memiliki TLD (minimal 1 titik, bukan IPv6 mentah)
  if (host.includes(":") || !host.includes(".")) {
    return true;
  }

  return false;
}

/**
 * Validasi ketat URL redirect eksternal untuk rute `/order`.
 * HANYA mengizinkan protokol `https://` ke host publik yang valid.
 */
export function sanitizeHttpsRedirectUrl(
  rawUrl: string | null | undefined
): string {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed || trimmed.length > 1000) return "";
  if (/[\u0000-\u001F\u007F\s]/.test(trimmed)) return "";

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return "";
    if (parsed.username || parsed.password) return "";
    if (isDisallowedRedirectHostname(parsed.hostname)) return "";
    return parsed.toString();
  } catch {
    return "";
  }
}

/**
 * Mencegah redirect loop bila URL redirect mengarah balik ke `/order` pada domain yang sama.
 */
export function isSelfOrderRedirectUrl(rawUrl: string | null | undefined): boolean {
  const safe = sanitizeHttpsRedirectUrl(rawUrl);
  if (!safe || typeof window === "undefined") return false;
  try {
    const parsed = new URL(safe);
    const currentOrigin = window.location.origin;
    const normalizedPath = parsed.pathname.replace(/\/+$/, "") || "/";
    return parsed.origin === currentOrigin && normalizedPath === "/order";
  } catch {
    return false;
  }
}

export interface HeroBadgeSubtitleMeta {
  cleanBadgeSubtitle: string;
  orderRedirectUrl: string;
  trackingScopeMode: TrackingScopeMode;
  trackingTenantIdentifier: string;
  hasExplicitTrackingScope: boolean;
}

/**
 * Memisahkan teks bersih `hero_badge_subtitle` dengan metadata CMS
 * (`NALA_ORDER_REDIRECT` & `NALA_TRACKING_SCOPE`) agar tidak memerlukan
 * perubahan skema tabel `landing_site_settings` di Supabase.
 */
export function parseHeroBadgeSubtitleMeta(
  rawHeroBadgeSubtitle: string | null | undefined
): HeroBadgeSubtitleMeta {
  const raw =
    typeof rawHeroBadgeSubtitle === "string" ? rawHeroBadgeSubtitle : "";

  let extractedOrderUrl = "";
  if (raw.includes(ORDER_REDIRECT_MARKER_START)) {
    let match: RegExpExecArray | null = null;
    const matcher = new RegExp(ORDER_REDIRECT_REGEX.source, "g");
    while ((match = matcher.exec(raw)) !== null) {
      const payload = match[1]?.trim();
      if (!payload) continue;
      try {
        const obj = JSON.parse(payload) as { url?: unknown };
        if (obj && typeof obj.url === "string") {
          extractedOrderUrl = sanitizeHttpsRedirectUrl(obj.url);
        }
      } catch {
        // Abaikan payload rusak
      }
    }
  }

  let trackingScopeMode: TrackingScopeMode = DEFAULT_TRACKING_SCOPE_MODE;
  let trackingTenantIdentifier = DEFAULT_TRACKING_TENANT_IDENTIFIER;
  let hasExplicitTrackingScope = false;

  if (raw.includes(TRACKING_SCOPE_MARKER_START)) {
    let match: RegExpExecArray | null = null;
    const matcher = new RegExp(TRACKING_SCOPE_REGEX.source, "g");
    while ((match = matcher.exec(raw)) !== null) {
      const payload = match[1]?.trim();
      if (!payload) continue;
      try {
        const obj = JSON.parse(payload) as {
          mode?: unknown;
          tenant?: unknown;
        };
        if (obj && typeof obj === "object") {
          hasExplicitTrackingScope = true;
          trackingScopeMode =
            obj.mode === "all_tenants" ? "all_tenants" : "tenant_only";
          trackingTenantIdentifier =
            typeof obj.tenant === "string"
              ? sanitizeTrackingTenantIdentifier(obj.tenant)
              : "";
        }
      } catch {
        // Fail-closed jika metadata rusak
        hasExplicitTrackingScope = true;
        trackingScopeMode = "tenant_only";
        trackingTenantIdentifier = "";
      }
    }
  }

  const cleanBadgeSubtitle = raw
    .replace(ORDER_REDIRECT_REGEX, "")
    .replace(TRACKING_SCOPE_REGEX, "")
    .trim();

  return {
    cleanBadgeSubtitle,
    orderRedirectUrl: extractedOrderUrl,
    trackingScopeMode,
    trackingTenantIdentifier,
    hasExplicitTrackingScope,
  };
}

export function parseHeroBadgeSubtitleWithOrderRedirect(
  rawHeroBadgeSubtitle: string | null | undefined
): {
  cleanBadgeSubtitle: string;
  orderRedirectUrl: string;
} {
  const parsed = parseHeroBadgeSubtitleMeta(rawHeroBadgeSubtitle);
  return {
    cleanBadgeSubtitle: parsed.cleanBadgeSubtitle,
    orderRedirectUrl: parsed.orderRedirectUrl,
  };
}

export function serializeHeroBadgeSubtitleMeta(
  cleanBadgeSubtitle: string,
  meta: {
    orderRedirectUrl?: string | null;
    trackingScopeMode: TrackingScopeMode;
    trackingTenantIdentifier?: string | null;
  }
): string {
  const cleanText = cleanBadgeSubtitle
    .replace(ORDER_REDIRECT_REGEX, "")
    .replace(TRACKING_SCOPE_REGEX, "")
    .trim();

  const parts: string[] = [];
  if (cleanText) {
    parts.push(cleanText);
  }

  const safeUrl = sanitizeHttpsRedirectUrl(meta.orderRedirectUrl);
  if (safeUrl) {
    parts.push(
      `${ORDER_REDIRECT_MARKER_START}${JSON.stringify({
        url: safeUrl,
      })}${ORDER_REDIRECT_MARKER_END}`
    );
  }

  const normalizedMode: TrackingScopeMode =
    meta.trackingScopeMode === "all_tenants" ? "all_tenants" : "tenant_only";
  const normalizedTenant = sanitizeTrackingTenantIdentifier(
    meta.trackingTenantIdentifier
  );

  parts.push(
    `${TRACKING_SCOPE_MARKER_START}${JSON.stringify({
      mode: normalizedMode,
      tenant: normalizedTenant,
    })}${TRACKING_SCOPE_MARKER_END}`
  );

  return parts.join("\n");
}

export function serializeHeroBadgeSubtitleWithOrderRedirect(
  cleanBadgeSubtitle: string,
  orderRedirectUrl: string | null | undefined
): string {
  return serializeHeroBadgeSubtitleMeta(cleanBadgeSubtitle, {
    orderRedirectUrl,
    trackingScopeMode: DEFAULT_TRACKING_SCOPE_MODE,
    trackingTenantIdentifier: DEFAULT_TRACKING_TENANT_IDENTIFIER,
  });
}

export const DEFAULT_SITE_SETTINGS: LandingSiteSettings = {
  id: "default",
  hero_eyebrow: "Pusat Digital Printing & Percetakan Karanganyar",
  hero_title: "Digital Printing Karanganyar Cetak Banner & Stiker Kilat",
  hero_subtitle:
    "Jasa percetakan & cetak banner kilat bisa ditunggu terdekat di Karanganyar. Melayani cetak spanduk flexi, stiker vinyl, neon box, huruf timbul, sablon kaos DTF hingga merchandise di Karanganyar, Solo, Surakarta, Sukoharjo, Boyolali & Wonogiri.",
  hero_tagline: "You Imagine It, We Make It Fast",
  hero_image_url: "",
  hero_badge_title: "Hasil Cetakan Tajam & Pekat",
  hero_badge_subtitle: "Kalibrasi CMYK Professional",
  workshop_address:
    "Jl. Prof. Moh. Yamin, Cerbonan, Tegalgede, Kec. Karanganyar, Kabupaten Karanganyar, Jawa Tengah 57711",
  operating_hours:
    "Senin - Sabtu: 08.00 - 01.00 WIB | (Minggu dan Tanggal Merah Tutup)",
  whatsapp_number: "6281398727722",
  contact_email: "nalamedia.kra@gmail.com",
  maps_url: "https://maps.app.goo.gl/KfAzzaKbonuJsxMT9",
  order_redirect_url: "",
  tracking_scope_mode: DEFAULT_TRACKING_SCOPE_MODE,
  tracking_tenant_identifier: DEFAULT_TRACKING_TENANT_IDENTIFIER,
};

export const FALLBACK_ARTICLES: LandingArticle[] = [
  {
    id: "fallback-1",
    title: "Perbedaan Bahan Flexi Cina, Korea, dan Jerman untuk Banner & Spanduk",
    slug: "perbedaan-bahan-flexi-cina-korea-jerman-banner-spanduk",
    excerpt:
      "Bingung memilih bahan spanduk yang tepat untuk promosi acara atau papan toko? Pelajari ketebalan, tekstur, serta ketahanan masing-masing bahan Flexi agar anggaran cetak lebih efisien.",
    content: `Memilih bahan spanduk atau banner yang tepat sangat menentukan keawetan warna dan kesan profesional usaha Anda. Di dunia digital printing outdoor, terdapat tiga kategori bahan Flexi yang paling sering digunakan.

## 1. Flexi Cina (280gsm – 340gsm)
Flexi Cina merupakan pilihan paling ekonomis untuk kebutuhan promosi jangka pendek seperti spanduk event harian, pengumuman komunitas, atau promo musiman 1 hingga 3 bulan.
- Permukaan sedikit berserat dengan bobot ringan
- Harga sangat ramah untuk cetak partai besar
- Cocok untuk pemasangan singkat di dalam maupun luar ruangan

## 2. Flexi Korea (440gsm)
Jika Anda membutuhkan spanduk yang lebih tebal, halus, dan tahan terpaan angin serta hujan lebih lama, Flexi Korea 440gsm adalah standar favorit toko dan UMKM.
- Tekstur permukaan jauh lebih halus sehingga warna terlihat pekat
- Lebih tahan sobek dan tidak mudah melengkung di pinggiran
- Ideal untuk spanduk depan toko, backdrop panggung, dan baliho 6–12 bulan

## 3. Flexi Jerman (510gsm)
Kelas tertinggi untuk kebutuhan branding jangka panjang dan papan reklame ukuran besar.
- Sangat tebal, kaku, dan memiliki lapisan khusus penahan sinar UV
- Hasil cetak paling tajam untuk tampilan jarak dekat maupun jauh
- Direkomendasikan untuk pemasangan outdoor di atas 1 tahun

---

## Tips Finishing Sebelum Naik Cetak
Pastikan Anda memberi tahu admin apakah spanduk akan diikat menggunakan tali (finishing **mata ayam / ring**), dipasang pada tiang bambu/besi (finishing **selongsong / kolong**), atau ditempel pada rangka kayu (**lebih bahan keliling**).`,
    cover_image_url: heroDefaultImg,
    is_published: true,
    published_at: "2026-02-18T09:00:00.000Z",
  },
  {
    id: "fallback-2",
    title: "Stiker Vinyl vs Chromo: Mana yang Paling Cocok untuk Kemasan UMKM?",
    slug: "stiker-vinyl-vs-chromo-untuk-kemasan-umkm",
    excerpt:
      "Salah pilih bahan stiker bisa membuat label kemasan mudah luntur saat terkena embun kulkas. Simak perbandingan lengkap Stiker Chromo, Vinyl Glossy, dan Transparan.",
    content: `Label kemasan adalah wajah pertama produk UMKM Anda di mata pembeli. Memahami karakter bahan stiker membantu produk terlihat rapi sekaligus menghemat biaya produksi.

## Kapan Memilih Stiker Chromo?
Stiker Chromo berbahan dasar kertas glossy dengan daya rekat kuat dan harga paling terjangkau.
- Sangat cocok untuk kemasan kering seperti kotak kue, toples snack, atau box nasi
- Warna cetakan cerah dan tajam untuk desain penuh warna
- Tidak disarankan untuk minuman dingin atau produk yang sering terkena air

## Kapan Harus Pakai Stiker Vinyl?
Stiker Vinyl berbahan dasar plastik lentur yang **tahan air (waterproof)** dan tidak mudah sobek.
- Wajib dipilih untuk botol kopi susu, jus dingin, frozen food, sambal berminyak, hingga kosmetik
- Tersedia pilihan Vinyl Putih Glossy, Vinyl Doff/Matte, dan Vinyl Transparan
- Bisa ditambah laminasi doff atau glossy agar tahan goresan saat pengiriman

## Finishing Kiss-Cut vs Die-Cut
1. **Kiss-Cut (Setengah Putus)**: Stiker dipotong mengikuti bentuk logo tanpa memutus kertas backing di bawahnya. Sangat praktis dan cepat dikelupas saat menempel ratusan kemasan.
2. **Die-Cut (Putus Total)**: Stiker dipotong tembus beserta kertas dasarnya, cocok untuk dibagikan sebagai bonus merchandise atau stiker brand.`,
    cover_image_url: stickerDefaultImg,
    is_published: true,
    published_at: "2026-02-10T09:00:00.000Z",
  },
  {
    id: "fallback-3",
    title: "Panduan Menyiapkan File Desain Siap Cetak agar Warna Tajam & Tidak Pecah",
    slug: "panduan-menyiapkan-file-desain-siap-cetak-cmyk",
    excerpt:
      "Mengapa hasil cetak kadang terlihat berbeda dengan warna di layar HP? Ikuti 4 langkah teknis sederhana seputar mode warna CMYK, resolusi, dan margin aman sebelum mengirim file.",
    content: `Pernah mengalami warna hasil cetak sedikit lebih gelap dibanding tampilan di layar ponsel, atau teks di pinggir terpotong saat finishing? Hal tersebut bisa dicegah dengan persiapan file siap cetak yang benar.

## 1. Gunakan Mode Warna CMYK
Layar HP dan monitor memancarkan cahaya dalam spektrum **RGB**, sedangkan mesin digital printing menggunakan tinta **CMYK** (Cyan, Magenta, Yellow, Key/Black).
- Ubah dokumen desain ke profil CMYK sebelum ekspor agar warna mendekati hasil mesin cetak
- Hindari warna neon super terang (hijau stabilo/biru elektrik RGB) karena di tinta cetak akan turun menjadi lebih lembut

## 2. Perhatikan Resolusi & Ukuran Skala
- Untuk brosur, kartu nama, dan stiker label: gunakan resolusi **300 DPI** pada ukuran asli (1:1)
- Untuk spanduk atau baliho besar (di atas 2 meter): resolusi **100–150 DPI** pada ukuran asli sudah sangat tajam dan tidak memberatkan file

## 3. Beri Ruang Aman (Bleed & Safe Margin)
Selalu sisakan jarak aman minimal **3–5 mm** dari tepi potong untuk kartu nama/stiker, dan **3–5 cm** dari tepi spanduk agar teks penting tidak terkena lubang ring mata ayam.

## 4. Format File yang Direkomendasikan
Kirimkan file dalam format **PDF High Quality**, **CDR** (pastikan semua teks sudah Convert to Curves), **AI**, atau **PNG/JPG resolusi tinggi** tanpa kompresi ulang WhatsApp (kirim lewat opsi Dokumen).`,
    cover_image_url: acrylicDefaultImg,
    is_published: true,
    published_at: "2026-01-29T09:00:00.000Z",
  },
];

/**
 * Validasi URL aman (hanya izinkan http:, https:, atau path relatif lokal `/...`).
 * Mencegah protokol berbahaya seperti javascript: atau data:.
 */
export function sanitizeHttpUrl(rawUrl: string | null | undefined, fallback = ""): string {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

/**
 * Normalisasi nomor WhatsApp menjadi format digit internasional (62...).
 */
export function normalizeWhatsAppDigits(rawPhone: string | null | undefined): string {
  const digits = (rawPhone || "").replace(/\D/g, "");
  if (!digits) return DEFAULT_SITE_SETTINGS.whatsapp_number;
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("8")) {
    return `62${digits}`;
  }
  return digits;
}

export function buildWhatsAppUrl(
  whatsappNumber: string | null | undefined,
  message: string
): string {
  const digits = normalizeWhatsAppDigits(whatsappNumber);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatWhatsAppDisplay(rawPhone: string | null | undefined): string {
  const digits = normalizeWhatsAppDigits(rawPhone);
  if (digits.startsWith("62") && digits.length >= 11) {
    const local = digits.slice(2);
    const p1 = local.slice(0, 3);
    const p2 = local.slice(3, 7);
    const p3 = local.slice(7);
    return `+62 ${p1}-${p2}-${p3}`;
  }
  return `+${digits}`;
}

export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
}

export function formatArticleDate(dateIso: string | null | undefined): string {
  if (!dateIso) return "Terbaru";
  const date = new Date(dateIso);
  if (Number.isNaN(date.getTime())) return "Terbaru";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function estimateReadMinutes(content: string): number {
  const words = content.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function mergeSiteSettings(
  raw: Partial<LandingSiteSettings> | null | undefined
): LandingSiteSettings {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_SITE_SETTINGS };
  }
  const str = (val: unknown, fallback: string) =>
    typeof val === "string" && val.trim().length > 0 ? val.trim() : fallback;

  const parsedBadge = parseHeroBadgeSubtitleMeta(raw.hero_badge_subtitle);
  const resolvedOrderRedirectUrl =
    sanitizeHttpsRedirectUrl(raw.order_redirect_url) ||
    parsedBadge.orderRedirectUrl;
  const resolvedTrackingMode: TrackingScopeMode =
    raw.tracking_scope_mode === "all_tenants" ||
    raw.tracking_scope_mode === "tenant_only"
      ? raw.tracking_scope_mode
      : parsedBadge.trackingScopeMode;
  const resolvedTrackingTenant =
    typeof raw.tracking_tenant_identifier === "string"
      ? sanitizeTrackingTenantIdentifier(raw.tracking_tenant_identifier)
      : parsedBadge.trackingTenantIdentifier;

  return {
    id: "default",
    hero_eyebrow: str(raw.hero_eyebrow, DEFAULT_SITE_SETTINGS.hero_eyebrow),
    hero_title: str(raw.hero_title, DEFAULT_SITE_SETTINGS.hero_title),
    hero_subtitle: str(raw.hero_subtitle, DEFAULT_SITE_SETTINGS.hero_subtitle),
    hero_tagline: str(raw.hero_tagline, DEFAULT_SITE_SETTINGS.hero_tagline),
    hero_image_url:
      typeof raw.hero_image_url === "string" ? raw.hero_image_url.trim() : "",
    hero_badge_title: str(
      raw.hero_badge_title,
      DEFAULT_SITE_SETTINGS.hero_badge_title
    ),
    hero_badge_subtitle: str(
      parsedBadge.cleanBadgeSubtitle,
      DEFAULT_SITE_SETTINGS.hero_badge_subtitle
    ),
    workshop_address: str(
      raw.workshop_address,
      DEFAULT_SITE_SETTINGS.workshop_address
    ),
    operating_hours: str(
      raw.operating_hours,
      DEFAULT_SITE_SETTINGS.operating_hours
    ),
    whatsapp_number: str(
      raw.whatsapp_number,
      DEFAULT_SITE_SETTINGS.whatsapp_number
    ),
    contact_email: str(raw.contact_email, DEFAULT_SITE_SETTINGS.contact_email),
    maps_url: sanitizeHttpUrl(raw.maps_url, DEFAULT_SITE_SETTINGS.maps_url),
    order_redirect_url: resolvedOrderRedirectUrl,
    tracking_scope_mode: resolvedTrackingMode,
    tracking_tenant_identifier: resolvedTrackingTenant,
  };
}

export interface PublicLandingData {
  settings: LandingSiteSettings;
  products: LandingProduct[] | null;
  portfolioItems: LandingProduct[] | null;
  testimonials: LandingTestimonial[] | null;
  latestArticles: LandingArticle[];
  articlesFromDatabase: boolean;
}

/**
 * Mengambil seluruh konten publik landing page dari Supabase secara paralel.
 * Setiap tabel gagal-aman ke konten bawaan apabila tabel kosong atau error.
 */
export async function fetchPublicLandingData(): Promise<PublicLandingData> {
  if (!supabase) {
    return {
      settings: { ...DEFAULT_SITE_SETTINGS },
      products: null,
      portfolioItems: null,
      testimonials: null,
      latestArticles: FALLBACK_ARTICLES.slice(0, 3),
      articlesFromDatabase: false,
    };
  }

  const [settingsRes, productsRes, testimonialsRes, articlesRes] =
    await Promise.allSettled([
      supabase
        .from("landing_site_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle(),
      supabase
        .from("landing_products")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("landing_testimonials")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("landing_articles")
        .select("*")
        .eq("is_published", true)
        .order("published_at", { ascending: false, nullsFirst: false })
        .limit(3),
    ]);

  let settings = { ...DEFAULT_SITE_SETTINGS };
  if (
    settingsRes.status === "fulfilled" &&
    !settingsRes.value.error &&
    settingsRes.value.data
  ) {
    settings = mergeSiteSettings(
      settingsRes.value.data as Partial<LandingSiteSettings>
    );
  }

  let products: LandingProduct[] | null = null;
  let portfolioItems: LandingProduct[] | null = null;
  if (
    productsRes.status === "fulfilled" &&
    !productsRes.value.error &&
    Array.isArray(productsRes.value.data) &&
    productsRes.value.data.length > 0
  ) {
    const allProductRows = productsRes.value.data as LandingProduct[];
    const regularProducts = allProductRows.filter(
      (row) => !isPortfolioProductRow(row)
    );
    const portfolioRows = allProductRows.filter((row) =>
      isPortfolioProductRow(row)
    );
    products = regularProducts.length > 0 ? regularProducts : null;
    portfolioItems = portfolioRows.length > 0 ? portfolioRows : null;
  }

  let testimonials: LandingTestimonial[] | null = null;
  if (
    testimonialsRes.status === "fulfilled" &&
    !testimonialsRes.value.error &&
    Array.isArray(testimonialsRes.value.data) &&
    testimonialsRes.value.data.length > 0
  ) {
    testimonials = testimonialsRes.value.data as LandingTestimonial[];
  }

  let latestArticles: LandingArticle[] = FALLBACK_ARTICLES.slice(0, 3);
  let articlesFromDatabase = false;
  if (
    articlesRes.status === "fulfilled" &&
    !articlesRes.value.error &&
    Array.isArray(articlesRes.value.data) &&
    articlesRes.value.data.length > 0
  ) {
    latestArticles = articlesRes.value.data as LandingArticle[];
    articlesFromDatabase = true;
  }

  return {
    settings,
    products,
    portfolioItems,
    testimonials,
    latestArticles,
    articlesFromDatabase,
  };
}

export async function fetchAllPublishedArticles(): Promise<{
  articles: LandingArticle[];
  fromDatabase: boolean;
}> {
  if (!supabase) {
    return { articles: FALLBACK_ARTICLES, fromDatabase: false };
  }

  try {
    const { data, error } = await supabase
      .from("landing_articles")
      .select("*")
      .eq("is_published", true)
      .order("published_at", { ascending: false, nullsFirst: false });

    if (!error && Array.isArray(data) && data.length > 0) {
      return { articles: data as LandingArticle[], fromDatabase: true };
    }
    return { articles: FALLBACK_ARTICLES, fromDatabase: false };
  } catch {
    return { articles: FALLBACK_ARTICLES, fromDatabase: false };
  }
}

export async function fetchPublishedArticleBySlug(slug: string): Promise<{
  article: LandingArticle | null;
  related: LandingArticle[];
}> {
  const cleanSlug = slug.trim();
  if (!cleanSlug) {
    return { article: null, related: [] };
  }

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("landing_articles")
        .select("*")
        .eq("slug", cleanSlug)
        .eq("is_published", true)
        .maybeSingle();

      if (!error && data) {
        const { data: relatedData } = await supabase
          .from("landing_articles")
          .select("*")
          .eq("is_published", true)
          .neq("slug", cleanSlug)
          .order("published_at", { ascending: false, nullsFirst: false })
          .limit(3);

        return {
          article: data as LandingArticle,
          related: Array.isArray(relatedData)
            ? (relatedData as LandingArticle[])
            : [],
        };
      }
    } catch {
      // Lanjut cek fallback artikel bawaan
    }
  }

  const fallbackMatch = FALLBACK_ARTICLES.find((a) => a.slug === cleanSlug) || null;
  return {
    article: fallbackMatch,
    related: FALLBACK_ARTICLES.filter((a) => a.slug !== cleanSlug).slice(0, 3),
  };
}

/**
 * Memeriksa hak akses CMS tim developer lewat RPC `get_current_developer_cms_access`.
 */
export async function checkDeveloperCmsAccess(
  fallbackEmail?: string | null
): Promise<{ access: DeveloperCmsAccess | null; errorMessage: string | null }> {
  if (!supabase) {
    return {
      access: null,
      errorMessage:
        "Supabase belum dikonfigurasi (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY kosong).",
    };
  }

  try {
    const { data, error } = await supabase.rpc("get_current_developer_cms_access");
    if (error) {
      return {
        access: null,
        errorMessage:
          error.message ||
          "Gagal memverifikasi hak akses developer CMS di server.",
      };
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row || typeof row !== "object") {
      return {
        access: {
          allowed: false,
          full_name: "",
          email: fallbackEmail || "",
          role: "",
        },
        errorMessage: null,
      };
    }

    const record = row as Record<string, unknown>;
    return {
      access: {
        allowed: record.allowed === true,
        full_name:
          typeof record.full_name === "string" && record.full_name.trim()
            ? record.full_name.trim()
            : "Developer",
        email:
          typeof record.email === "string" && record.email.trim()
            ? record.email.trim()
            : fallbackEmail || "",
        role:
          typeof record.role === "string" && record.role.trim()
            ? record.role.trim()
            : "developer",
      },
      errorMessage: null,
    };
  } catch {
    return {
      access: null,
      errorMessage:
        "Terjadi gangguan koneksi saat memeriksa hak akses developer CMS.",
    };
  }
}

/**
 * Validasi ketat file gambar raster & maksimal 5 MB sebelum upload ke bucket `landing-assets`.
 */
export function validateRasterImageFile(file: File): string | null {
  const mimeType = file.type.toLowerCase();
  if (
    !ALLOWED_RASTER_MIME_TYPES.includes(
      mimeType as (typeof ALLOWED_RASTER_MIME_TYPES)[number]
    )
  ) {
    return "Format file tidak didukung. Hanya gambar raster JPG, PNG, WebP, GIF, atau AVIF yang diizinkan.";
  }

  if (file.size <= 0) {
    return "File gambar kosong atau tidak valid.";
  }

  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    return `Ukuran gambar (${sizeMb} MB) melebihi batas maksimal 5 MB. Silakan kompres file terlebih dahulu.`;
  }

  return null;
}

export async function uploadLandingAsset(
  file: File,
  folder: AssetUploadFolder
): Promise<{ publicUrl: string | null; errorMessage: string | null }> {
  const validationError = validateRasterImageFile(file);
  if (validationError) {
    return { publicUrl: null, errorMessage: validationError };
  }

  if (!supabase) {
    return {
      publicUrl: null,
      errorMessage: "Koneksi Supabase belum dikonfigurasi.",
    };
  }

  const ext = MIME_TO_EXT[file.type.toLowerCase()] || "png";
  const baseName = file.name
    .replace(/\.[^/.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  const randomSuffix = Math.random().toString(36).slice(2, 8);
  const filePath = `${folder}/${Date.now()}-${baseName || "asset"}-${randomSuffix}.${ext}`;

  try {
    const { error: uploadError } = await supabase.storage
      .from(LANDING_ASSETS_BUCKET)
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) {
      return {
        publicUrl: null,
        errorMessage: `Gagal mengunggah gambar: ${uploadError.message}`,
      };
    }

    const { data } = supabase.storage
      .from(LANDING_ASSETS_BUCKET)
      .getPublicUrl(filePath);

    return {
      publicUrl: data.publicUrl,
      errorMessage: null,
    };
  } catch {
    return {
      publicUrl: null,
      errorMessage: "Terjadi gangguan koneksi saat mengunggah gambar ke storage.",
    };
  }
}
