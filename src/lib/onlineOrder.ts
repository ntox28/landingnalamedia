import { SERVICES } from "../data";
import {
  buildWhatsAppUrl,
  isPortfolioProductRow,
  normalizeWhatsAppDigits,
  parseProductOrderConfig,
  sanitizeHttpUrl,
} from "./cms";
import type {
  LandingProduct,
  OnlineOrderDraft,
  OnlineOrderDraftItem,
  OnlineOrderHistoryEntry,
  OnlineOrderPickupMethod,
  OnlineOrderPricingCategory,
  OnlineOrderProduct,
  OnlineOrderProfile,
  OrderAuthSession,
  ProductOrderConfig,
} from "../types";

/**
 * Kunci localStorage terisolasi khusus fitur Online Order.
 * Dilarang keras menyentuh kunci sesi autentikasi Supabase (`sb-*`)
 * maupun memanggil `localStorage.clear()`.
 */
export const ORDER_STORAGE_KEYS = {
  SESSION: "nalamedia_order_session_v1",
  PROFILE: "nalamedia_order_profile_v1",
  DRAFT: "nalamedia_order_draft_v1",
  HISTORY: "nalamedia_order_history_v1",
} as const;

export const MAX_ORDER_HISTORY_ITEMS = 15;
export const MAX_WA_SAFE_TEXT_LENGTH = 1850;

export const DEFAULT_ORDER_PROFILE: OnlineOrderProfile = {
  customerName: "",
  whatsappNumber: "",
  defaultDesignLink: "",
  updatedAt: "",
  email: "",
  avatarUrl: "",
  googleSub: "",
  savedAddress: "",
  defaultUnit: "cm",
};

export const DEFAULT_ORDER_DRAFT: OnlineOrderDraft = {
  items: [],
  designLink: "",
  pickupMethod: "ambil_workshop",
  generalNote: "",
  updatedAt: "",
};

export const COMMON_FINISHING_SUGGESTIONS: string[] = [
  "Tanpa Finishing",
  "Mata Ayam (Ring)",
  "Lipat Pas",
  "Selongsong / Kolong",
  "Lebih Bahan Keliling",
  "Kiss-Cut (Setengah Putus)",
  "Die-Cut (Putus Total)",
  "Laminasi Glossy",
  "Laminasi Doff",
  "Potong Kotak",
];

function safeReadStorage(key: string): string | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWriteStorage(key: string, value: string): boolean {
  try {
    if (typeof window === "undefined" || !window.localStorage) return false;
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function safeRemoveStorage(key: string): void {
  try {
    if (typeof window === "undefined" || !window.localStorage) return;
    window.localStorage.removeItem(key);
  } catch {
    // Abaikan jika browser membatasi akses storage
  }
}

function resolveAccountScopedKey(baseKey: string, accountId?: string): string {
  const cleanId = (accountId || "").trim();
  if (!cleanId || cleanId === "guest") {
    return baseKey;
  }
  const safeSuffix = cleanId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  return safeSuffix ? `${baseKey}_${safeSuffix}` : baseKey;
}

export function loadOrderAuthSession(): OrderAuthSession | null {
  const raw = safeReadStorage(ORDER_STORAGE_KEYS.SESSION);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<OrderAuthSession>;
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.mode !== "google" && parsed.mode !== "guest") return null;
    const accountId =
      typeof parsed.accountId === "string" && parsed.accountId.trim()
        ? parsed.accountId.trim().slice(0, 80)
        : "guest";
    return {
      mode: parsed.mode,
      accountId: parsed.mode === "guest" ? "guest" : accountId,
      googleSub:
        typeof parsed.googleSub === "string"
          ? parsed.googleSub.slice(0, 120)
          : undefined,
      email:
        typeof parsed.email === "string" ? parsed.email.slice(0, 160) : undefined,
      name:
        typeof parsed.name === "string" ? parsed.name.slice(0, 120) : undefined,
      avatarUrl: sanitizeHttpUrl(
        typeof parsed.avatarUrl === "string" ? parsed.avatarUrl : "",
        ""
      ),
      loggedInAt:
        typeof parsed.loggedInAt === "string"
          ? parsed.loggedInAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveOrderAuthSession(session: OrderAuthSession): boolean {
  const clean: OrderAuthSession = {
    mode: session.mode === "google" ? "google" : "guest",
    accountId:
      session.mode === "google" && session.accountId.trim()
        ? session.accountId.trim().slice(0, 80)
        : "guest",
    googleSub: session.googleSub?.slice(0, 120),
    email: session.email?.trim().slice(0, 160),
    name: session.name?.trim().slice(0, 120),
    avatarUrl: sanitizeHttpUrl(session.avatarUrl || "", ""),
    loggedInAt: session.loggedInAt || new Date().toISOString(),
  };
  return safeWriteStorage(ORDER_STORAGE_KEYS.SESSION, JSON.stringify(clean));
}

export function clearOrderAuthSession(): void {
  safeRemoveStorage(ORDER_STORAGE_KEYS.SESSION);
}

const ALLOWED_DESIGN_LINK_HOSTS = new Set<string>([
  "drive.google.com",
  "docs.google.com",
  "canva.com",
  "www.canva.com",
  "canva.link",
  "www.canva.link",
]);

/**
 * Validasi ketat tautan desain opsional:
 * - Boleh dikosongkan (file dikirim via chat WhatsApp CS)
 * - Wajib HTTPS tanpa kredensial terselubung (`@`), port non-standar, atau backslash
 * - Terkunci khusus pada domain resmi Google Drive & Canva untuk mencegah phishing/spam
 */
export function validateOptionalDesignLink(raw: string): {
  sanitized: string;
  isValid: boolean;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { sanitized: "", isValid: true };
  }

  if (
    trimmed.length > 500 ||
    /[\s\\<>"'`]/.test(trimmed) ||
    !/^https:\/\//i.test(trimmed)
  ) {
    return { sanitized: "", isValid: false };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return { sanitized: "", isValid: false };
    }
    if (parsed.username || parsed.password || parsed.port) {
      return { sanitized: "", isValid: false };
    }

    const hostname = parsed.hostname.toLowerCase().replace(/\.+$/, "");
    if (!ALLOWED_DESIGN_LINK_HOSTS.has(hostname)) {
      return { sanitized: "", isValid: false };
    }

    // Tolak path open-redirect Google (`/url?...`)
    if (
      (hostname === "drive.google.com" || hostname === "docs.google.com") &&
      parsed.pathname.toLowerCase().startsWith("/url")
    ) {
      return { sanitized: "", isValid: false };
    }

    // Pastikan link canva.link memiliki slug desain (bukan domain kosong)
    if (
      (hostname === "canva.link" || hostname === "www.canva.link") &&
      parsed.pathname.replace(/\//g, "").length === 0
    ) {
      return { sanitized: "", isValid: false };
    }

    return { sanitized: parsed.toString(), isValid: true };
  } catch {
    return { sanitized: "", isValid: false };
  }
}

export function loadOrderProfile(accountId?: string): OnlineOrderProfile {
  const key = resolveAccountScopedKey(ORDER_STORAGE_KEYS.PROFILE, accountId);
  const raw = safeReadStorage(key);
  if (!raw) return { ...DEFAULT_ORDER_PROFILE };
  try {
    const parsed = JSON.parse(raw) as Partial<OnlineOrderProfile>;
    if (!parsed || typeof parsed !== "object") {
      return { ...DEFAULT_ORDER_PROFILE };
    }
    const linkCheck = validateOptionalDesignLink(
      typeof parsed.defaultDesignLink === "string"
        ? parsed.defaultDesignLink
        : ""
    );
    return {
      customerName:
        typeof parsed.customerName === "string"
          ? parsed.customerName.slice(0, 100)
          : "",
      whatsappNumber:
        typeof parsed.whatsappNumber === "string"
          ? parsed.whatsappNumber.slice(0, 30)
          : "",
      defaultDesignLink: linkCheck.isValid ? linkCheck.sanitized : "",
      updatedAt:
        typeof parsed.updatedAt === "string" ? parsed.updatedAt : "",
      email:
        typeof parsed.email === "string" ? parsed.email.slice(0, 160) : "",
      avatarUrl: sanitizeHttpUrl(
        typeof parsed.avatarUrl === "string" ? parsed.avatarUrl : "",
        ""
      ),
      googleSub:
        typeof parsed.googleSub === "string"
          ? parsed.googleSub.slice(0, 120)
          : "",
      savedAddress:
        typeof parsed.savedAddress === "string"
          ? parsed.savedAddress.slice(0, 300)
          : "",
      defaultUnit: parsed.defaultUnit === "m" ? "m" : "cm",
    };
  } catch {
    return { ...DEFAULT_ORDER_PROFILE };
  }
}

export function saveOrderProfile(
  profile: OnlineOrderProfile,
  accountId?: string
): boolean {
  const key = resolveAccountScopedKey(ORDER_STORAGE_KEYS.PROFILE, accountId);
  const linkCheck = validateOptionalDesignLink(profile.defaultDesignLink);
  const clean: OnlineOrderProfile = {
    customerName: profile.customerName.trim().slice(0, 100),
    whatsappNumber: profile.whatsappNumber.trim().slice(0, 30),
    defaultDesignLink: linkCheck.isValid ? linkCheck.sanitized : "",
    updatedAt: new Date().toISOString(),
    email: (profile.email || "").trim().slice(0, 160),
    avatarUrl: sanitizeHttpUrl(profile.avatarUrl || "", ""),
    googleSub: (profile.googleSub || "").trim().slice(0, 120),
    savedAddress: (profile.savedAddress || "").trim().slice(0, 300),
    defaultUnit: profile.defaultUnit === "m" ? "m" : "cm",
  };
  return safeWriteStorage(key, JSON.stringify(clean));
}

function sanitizeDraftItem(raw: unknown): OnlineOrderDraftItem | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<OnlineOrderDraftItem> & {
    sizingMode?: string;
    itemNote?: string;
  };
  if (typeof r.productTitle !== "string" || !r.productTitle.trim()) {
    return null;
  }

  // Migrasi aman apabila ada draf lama dengan format `sizingMode`
  const pricingCategory: OnlineOrderPricingCategory =
    r.pricingCategory === "per_luas"
      ? "per_luas"
      : r.pricingCategory === "per_pcs"
      ? "per_pcs"
      : r.sizingMode === "dimension"
      ? "per_luas"
      : "per_pcs";

  const qty = Number(r.qty);
  const fallbackItemName =
    typeof r.itemName === "string" && r.itemName.trim()
      ? r.itemName.trim()
      : typeof r.itemNote === "string" && r.itemNote.trim()
      ? r.itemNote.trim()
      : r.productTitle.trim();

  return {
    draftItemId:
      typeof r.draftItemId === "string" && r.draftItemId.trim()
        ? r.draftItemId
        : generateClientId("item"),
    productId: typeof r.productId === "string" ? r.productId : "",
    productTitle: r.productTitle.trim().slice(0, 160),
    categoryBadge:
      typeof r.categoryBadge === "string" ? r.categoryBadge.slice(0, 80) : "",
    specPriceText:
      typeof r.specPriceText === "string" ? r.specPriceText.slice(0, 160) : "",
    imageUrl: sanitizeHttpUrl(
      typeof r.imageUrl === "string" ? r.imageUrl : "",
      ""
    ),
    pricingCategory,
    material:
      typeof r.material === "string" && r.material.trim()
        ? r.material.trim().slice(0, 80)
        : "Bahan Standar",
    finishing:
      typeof r.finishing === "string" && r.finishing.trim()
        ? r.finishing.trim().slice(0, 80)
        : "Tanpa Finishing",
    itemName: fallbackItemName.slice(0, 140),
    widthCm:
      pricingCategory === "per_luas" && typeof r.widthCm === "string"
        ? r.widthCm.slice(0, 16)
        : "",
    heightCm:
      pricingCategory === "per_luas" && typeof r.heightCm === "string"
        ? r.heightCm.slice(0, 16)
        : "",
    qty: Number.isFinite(qty) && qty > 0 ? Math.min(Math.round(qty), 99999) : 1,
  };
}

export function loadOrderDraft(accountId?: string): OnlineOrderDraft {
  const key = resolveAccountScopedKey(ORDER_STORAGE_KEYS.DRAFT, accountId);
  const raw = safeReadStorage(key);
  if (!raw) return { ...DEFAULT_ORDER_DRAFT };
  try {
    const parsed = JSON.parse(raw) as Partial<OnlineOrderDraft>;
    if (!parsed || typeof parsed !== "object") {
      return { ...DEFAULT_ORDER_DRAFT };
    }
    const items = Array.isArray(parsed.items)
      ? parsed.items
          .map(sanitizeDraftItem)
          .filter((item): item is OnlineOrderDraftItem => item !== null)
      : [];
    const pickupMethod: OnlineOrderPickupMethod =
      parsed.pickupMethod === "kirim_kurir"
        ? "kirim_kurir"
        : "ambil_workshop";
    const linkCheck = validateOptionalDesignLink(
      typeof parsed.designLink === "string" ? parsed.designLink : ""
    );
    return {
      items,
      designLink: linkCheck.isValid ? linkCheck.sanitized : "",
      pickupMethod,
      generalNote:
        typeof parsed.generalNote === "string"
          ? parsed.generalNote.slice(0, 400)
          : "",
      updatedAt:
        typeof parsed.updatedAt === "string" ? parsed.updatedAt : "",
    };
  } catch {
    return { ...DEFAULT_ORDER_DRAFT };
  }
}

export function saveOrderDraft(
  draft: OnlineOrderDraft,
  accountId?: string
): boolean {
  const key = resolveAccountScopedKey(ORDER_STORAGE_KEYS.DRAFT, accountId);
  const clean: OnlineOrderDraft = {
    ...draft,
    updatedAt: new Date().toISOString(),
  };
  return safeWriteStorage(key, JSON.stringify(clean));
}

export function loadOrderHistory(accountId?: string): OnlineOrderHistoryEntry[] {
  const key = resolveAccountScopedKey(ORDER_STORAGE_KEYS.HISTORY, accountId);
  const raw = safeReadStorage(key);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const sanitized: OnlineOrderHistoryEntry[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== "object") continue;
      const e = entry as Partial<OnlineOrderHistoryEntry>;
      if (
        typeof e.localOrderRef !== "string" ||
        typeof e.formattedText !== "string"
      ) {
        continue;
      }
      const items = Array.isArray(e.items)
        ? e.items
            .map(sanitizeDraftItem)
            .filter((item): item is OnlineOrderDraftItem => item !== null)
        : [];
      const linkCheck = validateOptionalDesignLink(
        typeof e.designLink === "string" ? e.designLink : ""
      );
      sanitized.push({
        localOrderRef: e.localOrderRef.slice(0, 40),
        createdAt:
          typeof e.createdAt === "string"
            ? e.createdAt
            : new Date().toISOString(),
        customerName:
          typeof e.customerName === "string" ? e.customerName.slice(0, 100) : "",
        whatsappNumber:
          typeof e.whatsappNumber === "string"
            ? e.whatsappNumber.slice(0, 30)
            : "",
        pickupMethod:
          e.pickupMethod === "kirim_kurir" ? "kirim_kurir" : "ambil_workshop",
        designLink: linkCheck.isValid ? linkCheck.sanitized : "",
        generalNote:
          typeof e.generalNote === "string" ? e.generalNote.slice(0, 400) : "",
        items,
        itemCount:
          typeof e.itemCount === "number" && e.itemCount > 0
            ? e.itemCount
            : items.length,
        itemsSummary:
          typeof e.itemsSummary === "string"
            ? e.itemsSummary.slice(0, 200)
            : items.map((i) => i.itemName || i.productTitle).join(", "),
        formattedText: e.formattedText,
        channel: e.channel === "copy" ? "copy" : "whatsapp",
      });
      if (sanitized.length >= MAX_ORDER_HISTORY_ITEMS) break;
    }
    return sanitized;
  } catch {
    return [];
  }
}

export function appendOrderHistory(
  entry: OnlineOrderHistoryEntry,
  accountId?: string
): OnlineOrderHistoryEntry[] {
  const key = resolveAccountScopedKey(ORDER_STORAGE_KEYS.HISTORY, accountId);
  const existing = loadOrderHistory(accountId).filter(
    (item) => item.localOrderRef !== entry.localOrderRef
  );
  const next = [entry, ...existing].slice(0, MAX_ORDER_HISTORY_ITEMS);
  safeWriteStorage(key, JSON.stringify(next));
  return next;
}

export function removeOrderHistoryEntry(
  localOrderRef: string,
  accountId?: string
): OnlineOrderHistoryEntry[] {
  const key = resolveAccountScopedKey(ORDER_STORAGE_KEYS.HISTORY, accountId);
  const next = loadOrderHistory(accountId).filter(
    (item) => item.localOrderRef !== localOrderRef
  );
  safeWriteStorage(key, JSON.stringify(next));
  return next;
}

export function clearOrderHistoryOnly(accountId?: string): void {
  const key = resolveAccountScopedKey(ORDER_STORAGE_KEYS.HISTORY, accountId);
  safeRemoveStorage(key);
}

/**
 * Menghapus HANYA 3 kunci khusus `nalamedia_order_*` untuk akun terkait — tidak pernah menyentuh sesi Supabase (`sb-*`).
 */
export function clearAllOnlineOrderLocalData(accountId?: string): void {
  safeRemoveStorage(resolveAccountScopedKey(ORDER_STORAGE_KEYS.PROFILE, accountId));
  safeRemoveStorage(resolveAccountScopedKey(ORDER_STORAGE_KEYS.DRAFT, accountId));
  safeRemoveStorage(resolveAccountScopedKey(ORDER_STORAGE_KEYS.HISTORY, accountId));
}

export function generateClientId(prefix = "id"): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

export function generateLocalOrderRef(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `#ONL-${yy}${mm}${dd}-${suffix}`;
}

/**
 * Ekstrak label kategori utama dari kolom `category_badge` CMS
 * (mis. "Outdoor · Kilat" -> "Outdoor").
 */
export function extractPrimaryCategory(categoryBadge: string): string {
  const clean = (categoryBadge || "").trim();
  if (!clean) return "Lainnya";
  const firstSegment = clean.split(/[·•|/]/)[0]?.trim();
  return firstSegment || clean;
}

/**
 * Menentukan preset default kategori (`Per Luas` / `Per Pcs`), bahan terkunci,
 * dan finishing terkunci berdasarkan informasi produk (fallback bila belum diatur eksplisit di CMS).
 */
export function inferDefaultProductOrderConfig(info: {
  title: string;
  categoryBadge?: string;
  shortDescription?: string;
  specPriceText?: string;
}): ProductOrderConfig {
  const haystack = `${info.title} ${info.categoryBadge || ""} ${
    info.shortDescription || ""
  } ${info.specPriceText || ""}`.toLowerCase();

  if (
    /banner|spanduk|baliho|backdrop|flexi|outdoor|roll|x-banner|tripod|\/m2|\/m²/.test(
      haystack
    )
  ) {
    const isStandBanner = /x-banner|roll|tripod/.test(haystack);
    return {
      pricingCategory: isStandBanner ? "per_pcs" : "per_luas",
      materials: [
        "Flexi Cina 280gr",
        "Flexi 340gr",
        "Flexi Korea 440gr",
        "Albatros Indoor",
      ],
      finishings: [
        "Mata Ayam (Ring)",
        "Lipat Pas",
        "Selongsong / Kolong",
        "Lebih Bahan Keliling",
        "Tanpa Finishing",
      ],
    };
  }

  if (/stiker|sticker|label|vinyl|chromo|bontax/.test(haystack)) {
    const isMeteran = /meter|\/m2|\/m²/.test(haystack);
    return {
      pricingCategory: isMeteran ? "per_luas" : "per_pcs",
      materials: [
        "Vinyl Putih Glossy",
        "Vinyl Doff / Matte",
        "Vinyl Transparan",
        "Chromo Glossy",
      ],
      finishings: [
        "Tanpa Finishing",
        "Kiss-Cut (Setengah Putus)",
        "Die-Cut (Putus Total)",
        "Laminasi Glossy",
        "Laminasi Doff",
      ],
    };
  }

  if (
    /brosur|kartu|flyer|poster|kalender|undangan|kertas|id card|lanyard|map|buku/.test(
      haystack
    )
  ) {
    return {
      pricingCategory: "per_pcs",
      materials: [
        "Art Paper 120gr",
        "Art Paper 150gr",
        "Art Carton 260gr",
        "HVS 100gr",
        "PVC ID Card",
      ],
      finishings: [
        "Tanpa Finishing",
        "Cetak 1 Sisi",
        "Cetak 2 Sisi",
        "Lipat 2 / Lipat 3",
        "Laminasi Doff",
        "Laminasi Glossy",
      ],
    };
  }

  if (/kaos|sablon|dtf|mug|tumbler|merchandise|pin|ganci|payung/.test(haystack)) {
    return {
      pricingCategory: "per_pcs",
      materials: [
        "Cotton Combed 30s",
        "Cotton Combed 24s",
        "Sablon DTF Full Color",
        "Grafir Laser",
      ],
      finishings: [
        "Tanpa Finishing",
        "Cetak Depan",
        "Cetak Depan & Belakang",
        "Kemasan Box",
      ],
    };
  }

  if (/neon|acrylic|akrilik|huruf timbul|signage|plakat/.test(haystack)) {
    return {
      pricingCategory: "per_luas",
      materials: [
        "Acrylic 2mm",
        "Acrylic 3mm",
        "Acrylic 5mm",
        "Stainless / Galvanis",
      ],
      finishings: [
        "Tanpa Finishing",
        "LED Backlite",
        "Print UV Flatbed",
        "Laser Cut + Stand-off",
        "Rangka Besi + Pemasangan",
      ],
    };
  }

  return {
    pricingCategory: "per_pcs",
    materials: ["Bahan Standar", "Bahan Premium"],
    finishings: ["Tanpa Finishing", "Laminasi Glossy", "Laminasi Doff", "Potong Presisi"],
  };
}

/**
 * Menggabungkan konfigurasi eksplisit dari CMS dengan fallback aman
 * agar bahan & finishing selalu tersedia sebagai pilihan terkunci.
 */
export function resolveProductOrderConfig(
  explicitConfig: ProductOrderConfig | null,
  info: {
    title: string;
    categoryBadge?: string;
    shortDescription?: string;
    specPriceText?: string;
  }
): ProductOrderConfig {
  const inferred = inferDefaultProductOrderConfig(info);
  if (!explicitConfig) return inferred;
  return {
    pricingCategory:
      explicitConfig.pricingCategory === "per_luas" ? "per_luas" : "per_pcs",
    materials:
      explicitConfig.materials.length > 0
        ? explicitConfig.materials
        : inferred.materials,
    finishings:
      explicitConfig.finishings.length > 0
        ? explicitConfig.finishings
        : inferred.finishings,
  };
}

/**
 * Normalisasi katalog produk dari CMS `landing_products` aktif
 * dengan fallback aman ke katalog bawaan `SERVICES`.
 */
export function normalizeCatalogProducts(
  cmsProducts: LandingProduct[] | null | undefined
): OnlineOrderProduct[] {
  const activeCms = (cmsProducts || [])
    .filter((row) => row.is_active !== false && !isPortfolioProductRow(row))
    .sort((a, b) => (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));

  if (activeCms.length > 0) {
    return activeCms.map((row) => {
      const parsed = parseProductOrderConfig(row.short_description);
      const cleanDesc =
        parsed.cleanDescription ||
        "Layanan cetak berkualitas Nala Media Digital Printing.";
      const orderConfig = resolveProductOrderConfig(parsed.orderConfig, {
        title: row.title,
        categoryBadge: row.category_badge,
        shortDescription: cleanDesc,
        specPriceText: row.spec_price_text,
      });

      return {
        id: row.id,
        title: row.title,
        categoryBadge: row.category_badge || "Layanan Cetak",
        primaryCategory: extractPrimaryCategory(
          row.category_badge || "Layanan Cetak"
        ),
        shortDescription: cleanDesc,
        specPriceText: row.spec_price_text || "",
        imageUrl: sanitizeHttpUrl(row.image_url, ""),
        sortOrder: Number(row.sort_order) || 0,
        fromCms: true,
        orderConfig,
        hasExplicitOrderConfig: Boolean(parsed.orderConfig),
      };
    });
  }

  // Fallback aman saat tabel landing_products belum terisi
  const fallbackCategoryMap: Record<string, string> = {
    s1: "Spanduk & Banner",
    s2: "Stiker & Label",
    s3: "Signage & Neon Box",
    s4: "Acrylic Custom",
    s5: "Stempel",
    s6: "Brosur & Kantor",
    s7: "Kaos & Merchandise",
    s8: "Laminasi & Finishing",
  };

  return SERVICES.map((service, idx) => {
    const categoryBadge = fallbackCategoryMap[service.id] || "Layanan Cetak";
    const specPriceText = service.features.slice(0, 2).join(" · ");
    const orderConfig = inferDefaultProductOrderConfig({
      title: service.title,
      categoryBadge,
      shortDescription: service.description,
      specPriceText,
    });

    return {
      id: service.id,
      title: service.title,
      categoryBadge,
      primaryCategory: categoryBadge,
      shortDescription: service.description,
      specPriceText,
      imageUrl: "",
      sortOrder: idx + 1,
      fromCms: false,
      orderConfig,
      hasExplicitOrderConfig: false,
    };
  });
}

export function extractCatalogCategories(
  products: OnlineOrderProduct[]
): string[] {
  const seen = new Set<string>();
  const categories: string[] = [];
  for (const product of products) {
    const cat = product.primaryCategory.trim();
    if (cat && !seen.has(cat.toLowerCase())) {
      seen.add(cat.toLowerCase());
      categories.push(cat);
    }
  }
  return categories;
}

/**
 * Parser defensif opsional dari `spec_price_text` untuk menampilkan kisaran estimasi awal
 * HANYA bila format teks mencantumkan angka "Rp ...". Harga final tetap dihitung Kasir POS.
 */
export function parseIndicativePrice(specPriceText: string): {
  unitPrice: number;
  isPerSquareMeter: boolean;
} | null {
  if (!specPriceText) return null;
  const match = /rp\.?\s*([\d.,]+)/i.exec(specPriceText);
  if (!match) return null;
  const rawDigits = match[1].replace(/[.,]/g, "");
  const numeric = Number(rawDigits);
  if (!Number.isFinite(numeric) || numeric < 100 || numeric > 100_000_000) {
    return null;
  }
  const isPerSquareMeter = /\/m2|\/m²|per\s*meter|m²/i.test(specPriceText);
  return { unitPrice: numeric, isPerSquareMeter };
}

export function estimateDraftItemPrice(item: OnlineOrderDraftItem): number | null {
  const parsed = parseIndicativePrice(item.specPriceText);
  if (!parsed) return null;
  if (parsed.isPerSquareMeter && item.pricingCategory === "per_luas") {
    const w = Number(item.widthCm);
    const h = Number(item.heightCm);
    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
      return null;
    }
    const areaM2 = Math.max(0.5, (w * h) / 10000);
    return Math.round(parsed.unitPrice * areaM2 * item.qty);
  }
  if (!parsed.isPerSquareMeter && item.pricingCategory === "per_pcs") {
    return Math.round(parsed.unitPrice * item.qty);
  }
  return null;
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatPricingCategoryLabel(
  category: OnlineOrderPricingCategory
): string {
  return category === "per_luas" ? "Per Luas" : "Per Pcs";
}

export function formatItemSizeText(item: OnlineOrderDraftItem): string {
  if (item.pricingCategory === "per_luas") {
    const w = item.widthCm.trim();
    const h = item.heightCm.trim();
    if (w && h) {
      return `${w} x ${h} cm`;
    }
  }
  return "-";
}

export function formatPosItemDescription(
  localOrderRef: string,
  itemName: string
): string {
  const cleanRef = localOrderRef.trim();
  const cleanItem = itemName.trim() || "-";
  return cleanRef ? `${cleanRef} - ${cleanItem}` : cleanItem;
}

export function formatPickupMethodLabel(method: OnlineOrderPickupMethod): string {
  return method === "kirim_kurir" ? "Kirim Kurir" : "Ambil di Workshop";
}

/**
 * Menyusun teks ringkasan baku untuk disalin maupun dikirim via WhatsApp ke Admin/CS
 * dan siap diparsing otomatis di `app.nalamedia.com` (Order -> Simulasi Harga -> Online Order).
 */
export function formatOnlineOrderSummary(params: {
  localOrderRef: string;
  customerName: string;
  whatsappNumber: string;
  pickupMethod: OnlineOrderPickupMethod;
  designLink: string;
  items: OnlineOrderDraftItem[];
  generalNote: string;
}): string {
  const cleanName = params.customerName.trim() || "-";
  const cleanWa = params.whatsappNumber.trim() || "-";
  const pickupLabel = formatPickupMethodLabel(params.pickupMethod);
  const linkCheck = validateOptionalDesignLink(params.designLink);
  const resolvedLink =
    linkCheck.isValid && linkCheck.sanitized ? linkCheck.sanitized : "-";
  const cleanGeneralNote = params.generalNote.trim();

  const itemBlocks = params.items.map((item, idx) => {
    const categoryLabel = formatPricingCategoryLabel(item.pricingCategory);
    const sizeText = formatItemSizeText(item);
    const cleanItemName = item.itemName.trim() || item.productTitle;
    const posDescription = formatPosItemDescription(
      params.localOrderRef,
      cleanItemName
    );
    return [
      `${idx + 1}. Produk: ${item.productTitle}`,
      `Kategori: ${categoryLabel}`,
      `Bahan: ${item.material.trim() || "-"}`,
      `Finishing: ${item.finishing.trim() || "Tanpa Finishing"}`,
      `Nama Item: ${cleanItemName}`,
      `Deskripsi: ${posDescription}`,
      `Ukuran: ${sizeText}`,
      `Qty: ${item.qty}`,
    ].join("\n");
  });

  const lines = [
    "[ONLINE ORDER - NALA MEDIA]",
    `Ref: ${params.localOrderRef}`,
    `Nama: ${cleanName}`,
    `WA: ${cleanWa}`,
    `Pengambilan: ${pickupLabel}`,
    `Link Desain: ${resolvedLink}`,
    "",
    "[ITEM]",
    itemBlocks.join("\n\n"),
  ];

  if (cleanGeneralNote) {
    lines.push("", `Catatan Umum: ${cleanGeneralNote}`);
  }

  return lines.join("\n");
}

export function buildOnlineOrderWhatsAppUrl(
  adminWhatsappNumber: string | null | undefined,
  summaryText: string
): string {
  return buildWhatsAppUrl(adminWhatsappNumber, summaryText);
}

export function formatCustomerWhatsAppInput(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return trimmed;
  if (
    digits.startsWith("0") ||
    digits.startsWith("8") ||
    digits.startsWith("62")
  ) {
    return normalizeWhatsAppDigits(digits);
  }
  return digits;
}

export function formatOrderTimestamp(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}
