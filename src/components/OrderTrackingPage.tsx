import { useState, useEffect, type FormEvent } from "react";
import type {
  AppRoute,
  LandingSiteSettings,
  TrackOrderSuccessResponse,
  TrackOrderItem,
} from "../types";
import { DEFAULT_SITE_SETTINGS, isUuidIdentifier } from "../lib/cms";
import { isSupabaseConfigured, trackPublicOrder } from "../lib/supabase";
import LucideIcon from "./LucideIcon";
import OrderGuideModal from "./OrderGuideModal";

interface OrderTrackingPageProps {
  tenantSlug?: string | null;
  siteSettings?: LandingSiteSettings;
  onNavigate: (route: AppRoute, hash?: string, tenantSlug?: string | null) => void;
}

interface ProgressStepConfig {
  step: number;
  key: string;
  label: string;
  helper: string;
  icon: string;
}

const PROGRESS_STEPS: ProgressStepConfig[] = [
  {
    step: 1,
    key: "unprocessed",
    label: "Belum Diproses",
    helper: "Nota tercatat",
    icon: "FileText",
  },
  {
    step: 2,
    key: "queue",
    label: "Dalam Antrian",
    helper: "Menunggu mesin",
    icon: "Clock",
  },
  {
    step: 3,
    key: "printing",
    label: "Proses Cetak",
    helper: "Sedang dikerjakan",
    icon: "Printer",
  },
  {
    step: 4,
    key: "ready_for_pickup",
    label: "Siap Ambil",
    helper: "Siap serah terima",
    icon: "PackageCheck",
  },
  {
    step: 5,
    key: "delivered",
    label: "Telah Dikirim",
    helper: "Pesanan selesai",
    icon: "Truck",
  },
];

function getSafeHttpUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function buildWhatsAppHelpUrl(
  rawUrl: string | null | undefined,
  storeName: string,
  invoiceNumber: string
): string | null {
  const safeBase = getSafeHttpUrl(rawUrl);
  if (!safeBase) return null;
  try {
    const parsed = new URL(safeBase);
    const introMessage = `Halo ${storeName}, saya ingin menanyakan progres pesanan dengan Nomor Nota ${invoiceNumber}. Terima kasih.`;
    parsed.searchParams.set("text", introMessage);
    return parsed.toString();
  } catch {
    return safeBase;
  }
}

function formatIndonesianDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "-";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) return isoDate;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dateObj = new Date(year, month, day);
  if (Number.isNaN(dateObj.getTime())) return isoDate;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(dateObj);
}

function formatSlugTitle(slug: string): string {
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getStoreInitials(name: string, shortTitle: string | null): string {
  const source = (shortTitle || name || "NM").trim();
  const words = source.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function formatDimension(item: TrackOrderItem): string | null {
  if (item.length === null || item.width === null) return null;
  const fmt = (val: number) =>
    Number.isInteger(val) ? String(val) : String(Number(val.toFixed(2)));
  return `${fmt(item.length)} × ${fmt(item.width)}`;
}

export default function OrderTrackingPage({
  tenantSlug = null,
  siteSettings = DEFAULT_SITE_SETTINGS,
  onNavigate,
}: OrderTrackingPageProps) {
  const isTenantLockedMode = siteSettings.tracking_scope_mode !== "all_tenants";
  const lockedTenantIdentifier = (
    siteSettings.tracking_tenant_identifier || ""
  ).trim();
  const isDirectTenantMode =
    !isTenantLockedMode && Boolean(tenantSlug && tenantSlug.trim().length > 0);

  const [storeIdentifier, setStoreIdentifier] = useState<string>(
    tenantSlug ? tenantSlug.trim() : ""
  );
  const [invoiceNumber, setInvoiceNumber] = useState<string>("");
  const [phoneLast4, setPhoneLast4] = useState<string>("");

  const [loading, setLoading] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [notFoundMessage, setNotFoundMessage] = useState<string | null>(null);
  const [systemError, setSystemError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackOrderSuccessResponse | null>(null);
  const [logoError, setLogoError] = useState<boolean>(false);
  const [guideModalOpen, setGuideModalOpen] = useState<boolean>(false);

  // Sync store identifier when switching routes or CMS scope mode
  useEffect(() => {
    setStoreIdentifier(
      isTenantLockedMode
        ? lockedTenantIdentifier
        : tenantSlug
        ? tenantSlug.trim()
        : ""
    );
    setResult(null);
    setValidationError(null);
    setNotFoundMessage(null);
    setSystemError(null);
    setLogoError(false);
  }, [tenantSlug, isTenantLockedMode, lockedTenantIdentifier]);

  const handlePhoneLast4Change = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, "").slice(0, 4);
    setPhoneLast4(digitsOnly);
    if (validationError) setValidationError(null);
  };

  const handleSwitchStore = () => {
    if (isTenantLockedMode) return;
    setResult(null);
    setNotFoundMessage(null);
    setValidationError(null);
    setSystemError(null);
    setStoreIdentifier("");
    onNavigate("track", undefined, null);
  };

  const handleTrackAnother = () => {
    setResult(null);
    setNotFoundMessage(null);
    setValidationError(null);
    setSystemError(null);
    setInvoiceNumber("");
    setPhoneLast4("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setValidationError(null);
    setNotFoundMessage(null);
    setSystemError(null);

    const targetStore = isTenantLockedMode
      ? lockedTenantIdentifier
      : (isDirectTenantMode ? tenantSlug || "" : storeIdentifier).trim();
    const cleanInvoice = invoiceNumber.trim();
    const cleanPhone4 = phoneLast4.replace(/\D/g, "").slice(0, 4);

    if (isTenantLockedMode && targetStore.length < 2) {
      setValidationError(
        "Pengaturan tenant tujuan pelacakan belum dikonfigurasi pada Dashboard CMS."
      );
      return;
    }

    if (!isTenantLockedMode && (targetStore.length < 2 || targetStore.length > 120)) {
      setValidationError(
        "Mohon isi kode/slug toko atau nama toko percetakan (minimal 2 karakter)."
      );
      return;
    }

    if (cleanInvoice.length < 2 || cleanInvoice.length > 64) {
      setValidationError(
        "Mohon isi Nomor Nota / Invoice sesuai bukti transaksi Anda (minimal 2 karakter)."
      );
      return;
    }

    if (!/^[0-9]{4}$/.test(cleanPhone4)) {
      setValidationError(
        "Mohon masukkan tepat 4 digit angka terakhir Nomor HP/WhatsApp yang terdaftar pada nota."
      );
      return;
    }

    setLoading(true);
    setLogoError(false);

    const { data, errorMessage } = await trackPublicOrder({
      storeIdentifier: targetStore,
      invoiceNumber: cleanInvoice,
      phoneLast4: cleanPhone4,
      tenantLockedMode: isTenantLockedMode,
    });

    setLoading(false);

    if (errorMessage) {
      setResult(null);
      setSystemError(errorMessage);
      return;
    }

    if (!data) {
      setResult(null);
      setSystemError("Tidak ada data yang diterima dari server pelacakan.");
      return;
    }

    if (data.found) {
      setResult(data);
      setTimeout(() => {
        const resultEl = document.getElementById("hasil-pelacakan-order");
        if (resultEl) {
          resultEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 80);
    } else {
      setResult(null);
      const serverMsg =
        "message" in data && typeof data.message === "string" && data.message.trim()
          ? data.message
          : null;
      setNotFoundMessage(
        isTenantLockedMode
          ? "Order tidak ditemukan. Periksa kembali nomor nota dan 4 digit terakhir nomor HP pelanggan yang terdaftar di Nala Media."
          : serverMsg ||
              "Order tidak ditemukan. Periksa kembali kode/nama toko, nomor nota, dan 4 digit terakhir nomor HP Anda."
      );
    }
  };

  const safeLogoUrl = result ? getSafeHttpUrl(result.store.logo_url) : null;
  const safeWhatsAppUrl = result
    ? buildWhatsAppHelpUrl(
        result.store.whatsapp_url,
        result.store.name,
        result.order.invoice_number
      )
    : null;

  const isLegacyOrder = result?.order.status === "legacy";
  const clampedStep = result
    ? Math.min(Math.max(Number(result.order.status_step) || 1, 1), 5)
    : 1;
  const isPaid = result?.order.payment_status === "paid";

  return (
    <div className="bg-slate-50 text-slate-900 pt-24 pb-20 min-h-screen">
      {/* Top Hero & Lookup Form Container */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10">
        {/* Clean Header Copy + Guide Trigger */}
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-cmyk-magenta">
              <span>Cek Status Order</span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-slate-500 font-normal">
                Pelacakan Real-Time Tanpa Login
              </span>
            </div>

            <h1 className="font-display font-black text-3xl sm:text-4xl text-slate-900 tracking-tight leading-tight [text-wrap:balance]">
              Pantau Progres Pesanan Cetak Anda Secara Langsung
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Masukkan Nomor Nota dan 4 digit terakhir Nomor HP/WhatsApp yang terdaftar pada nota transaksi untuk melihat tahapan produksi pesanan Anda saat ini.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setGuideModalOpen(true)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-teal-200 bg-white hover:bg-teal-50 hover:border-teal-300 text-teal-800 text-xs sm:text-sm font-bold transition-colors shadow-xs whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
            id="btn-cara-mengisi-form"
          >
            <LucideIcon name="HelpCircle" size={17} className="text-teal-600 shrink-0" />
            <span>Cara Mengisi Form?</span>
          </button>
        </div>

        {/* Missing Supabase Env Config Info Banner (Non-fatal, helpful for setup) */}
        {!isSupabaseConfigured && (
          <div
            className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:p-5 flex items-start gap-3 text-amber-900"
            role="status"
          >
            <LucideIcon name="AlertCircle" size={20} className="text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm leading-relaxed space-y-1">
              <div className="font-bold">Konfigurasi Koneksi Supabase Belum Diatur</div>
              <p className="text-amber-800">
                Untuk mengaktifkan pencarian data live, pastikan environment variable{" "}
                <code className="font-mono text-xs bg-amber-100 px-1.5 py-0.5 rounded">
                  VITE_SUPABASE_URL
                </code>{" "}
                dan{" "}
                <code className="font-mono text-xs bg-amber-100 px-1.5 py-0.5 rounded">
                  VITE_SUPABASE_ANON_KEY
                </code>{" "}
                sudah diisi pada pengaturan environment aplikasi.
              </p>
            </div>
          </div>
        )}

        {/* Main Lookup Card */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-8">
          {/* Locked Tenant Banner (mode tenant_only dari CMS) */}
          {isTenantLockedMode && (
            <div className="mb-5 pb-4 border-b border-slate-100 flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                <LucideIcon name="Store" size={18} className="text-cmyk-cyan" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] text-slate-500">
                  Pelacakan Resmi Pesanan Cetak
                </div>
                <div className="font-display font-bold text-sm sm:text-base text-slate-900 truncate">
                  {result?.store.name ||
                    (lockedTenantIdentifier &&
                    !isUuidIdentifier(lockedTenantIdentifier)
                      ? formatSlugTitle(lockedTenantIdentifier)
                      : "Nala Media Digital Printing")}
                </div>
              </div>
            </div>
          )}

          {/* Direct Tenant Banner when accessed via /track/:tenantSlug (mode all_tenants) */}
          {!isTenantLockedMode && isDirectTenantMode && tenantSlug && (
            <div className="mb-6 pb-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                  <LucideIcon name="Store" size={20} className="text-cmyk-cyan" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-slate-500">Toko Percetakan Tujuan</div>
                  <div className="font-display font-bold text-base sm:text-lg text-slate-900 truncate">
                    {result?.store.name || formatSlugTitle(tenantSlug)}
                  </div>
                  <div className="text-xs font-mono text-slate-400 truncate">
                    /{tenantSlug}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSwitchStore}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300 text-xs font-bold text-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                id="btn-ganti-toko"
              >
                <LucideIcon name="ArrowLeftRight" size={14} />
                <span>Ganti Toko</span>
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              {/* Store Identifier Field (only shown on /cek-order in all_tenants mode) */}
              {!isTenantLockedMode && !isDirectTenantMode && (
                <div className="md:col-span-12">
                  <label
                    htmlFor="track-store-identifier"
                    className="block text-xs sm:text-sm font-bold text-slate-800 mb-2"
                  >
                    Kode / Nama Toko Percetakan{" "}
                    <span className="text-cmyk-magenta" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                      <LucideIcon name="Store" size={18} />
                    </div>
                    <input
                      id="track-store-identifier"
                      name="storeIdentifier"
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      autoComplete="organization"
                      value={storeIdentifier}
                      onChange={(e) => {
                        setStoreIdentifier(e.target.value);
                        if (validationError) setValidationError(null);
                      }}
                      placeholder="Contoh: nala-media atau Nala Media Digital Printing"
                      className="w-full min-h-[48px] pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-white text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cmyk-magenta focus:border-cmyk-magenta transition"
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500">
                    Masukkan slug toko (contoh: <span className="font-mono text-slate-700">nala-media</span>) atau nama toko sesuai yang tertera di nota.
                  </p>
                </div>
              )}

              {/* Invoice Number Field */}
              <div className={isDirectTenantMode ? "md:col-span-7" : "md:col-span-7"}>
                <label
                  htmlFor="track-invoice-number"
                  className="block text-xs sm:text-sm font-bold text-slate-800 mb-2"
                >
                  Nomor Nota / Invoice{" "}
                  <span className="text-cmyk-magenta" aria-hidden="true">
                    *
                  </span>
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
                    <LucideIcon name="Hash" size={18} />
                  </div>
                  <input
                    id="track-invoice-number"
                    name="invoiceNumber"
                    type="text"
                    required
                    minLength={2}
                    maxLength={64}
                    autoComplete="off"
                    value={invoiceNumber}
                    onChange={(e) => {
                      setInvoiceNumber(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    placeholder="Contoh: INV-2026-00142"
                    className="w-full min-h-[48px] pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-white text-base sm:text-sm font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cmyk-magenta focus:border-cmyk-magenta transition"
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  Penulisan huruf besar/kecil tidak berpengaruh.
                </p>
              </div>

              {/* Last 4 Digits of Phone Field */}
              <div className={isDirectTenantMode ? "md:col-span-5" : "md:col-span-5"}>
                <label
                  htmlFor="track-phone-last4"
                  className="block text-xs sm:text-sm font-bold text-slate-800 mb-2"
                >
                  4 Digit Terakhir No. HP / WA{" "}
                  <span className="text-cmyk-magenta" aria-hidden="true">
                    *
                  </span>
                </label>
                <div className="relative flex items-center">
                  <div className="pointer-events-none absolute inset-y-0 left-0 pl-3.5 flex items-center gap-1.5 text-slate-400">
                    <LucideIcon name="Smartphone" size={17} />
                    <span className="font-mono text-xs tracking-widest text-slate-400 select-none">
                      ••••
                    </span>
                  </div>
                  <input
                    id="track-phone-last4"
                    name="phoneLast4"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{4}"
                    required
                    maxLength={4}
                    autoComplete="off"
                    value={phoneLast4}
                    onChange={(e) => handlePhoneLast4Change(e.target.value)}
                    placeholder="1234"
                    className="w-full min-h-[48px] pl-20 pr-4 py-3 rounded-xl border border-slate-200 bg-white text-base font-mono font-bold tabular-nums tracking-[0.35em] text-slate-900 placeholder:tracking-[0.2em] placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cmyk-magenta focus:border-cmyk-magenta transition"
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  Verifikasi keamanan: 4 angka paling belakang nomor Anda.
                </p>
              </div>
            </div>

            {/* Validation / Error / Not Found Feedback */}
            {validationError && (
              <div
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-rose-800 font-medium"
                role="alert"
              >
                <LucideIcon name="AlertCircle" size={18} className="text-rose-600 shrink-0 mt-0.5" />
                <span>{validationError}</span>
              </div>
            )}

            {notFoundMessage && (
              <div
                className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 flex items-start gap-3 text-amber-900"
                role="status"
              >
                <LucideIcon name="Search" size={18} className="text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs sm:text-sm">
                  <div className="font-bold">Data Order Tidak Ditemukan</div>
                  <p className="text-amber-800 leading-relaxed">{notFoundMessage}</p>
                </div>
              </div>
            )}

            {systemError && (
              <div
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-4 flex items-start gap-3 text-rose-900"
                role="alert"
              >
                <LucideIcon name="AlertCircle" size={18} className="text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs sm:text-sm">
                  <div className="font-bold">Tidak Dapat Memproses Permintaan</div>
                  <p className="text-rose-800 leading-relaxed">{systemError}</p>
                </div>
              </div>
            )}

            {/* Submit Row */}
            <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <LucideIcon name="Lock" size={14} className="text-slate-400 shrink-0" />
                <span>Hanya menampilkan status &amp; rincian pengerjaan (read-only).</span>
              </p>

              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-xl bg-slate-900 hover:bg-cmyk-magenta disabled:bg-slate-400 text-white text-sm font-bold transition-colors shadow-sm whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                id="btn-lacak-order"
              >
                {loading ? (
                  <>
                    <LucideIcon name="Loader2" size={18} className="animate-spin" />
                    <span>Mencari Status Order...</span>
                  </>
                ) : (
                  <>
                    <LucideIcon name="Search" size={18} />
                    <span>Lacak Status Order</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Tracking Result Section */}
      {result && (
        <section
          id="hasil-pelacakan-order"
          className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-6"
          aria-live="polite"
        >
          {/* 1. KARTU IDENTITAS TOKO */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="flex items-start sm:items-center gap-4 min-w-0">
                {/* Store Logo with Safe Fallback Initials */}
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border border-slate-200 bg-slate-900 text-white flex items-center justify-center overflow-hidden shrink-0 relative">
                  {safeLogoUrl && !logoError ? (
                    <img
                      src={safeLogoUrl}
                      alt={`Logo ${result.store.name}`}
                      referrerPolicy="no-referrer"
                      onError={() => setLogoError(true)}
                      className="w-full h-full object-contain bg-white p-1.5"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center relative">
                      <span className="font-display font-black text-lg tracking-tight text-white">
                        {getStoreInitials(result.store.name, result.store.short_title)}
                      </span>
                      <div className="absolute bottom-0 left-0 right-0 h-1 flex">
                        <span className="flex-1 bg-cmyk-cyan"></span>
                        <span className="flex-1 bg-cmyk-magenta"></span>
                        <span className="flex-1 bg-cmyk-yellow"></span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <h2 className="font-display font-black text-lg sm:text-xl text-slate-900 leading-tight">
                      {result.store.name}
                    </h2>
                    {result.store.slug && (
                      <span className="text-xs font-mono text-slate-400">
                        @{result.store.slug}
                      </span>
                    )}
                  </div>

                  {result.store.slogan && (
                    <p className="text-xs sm:text-sm text-slate-600">
                      {result.store.slogan}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-slate-500">
                    {result.store.address && (
                      <span className="inline-flex items-start gap-1.5">
                        <LucideIcon name="MapPin" size={14} className="text-slate-400 shrink-0 mt-0.5" />
                        <span>{result.store.address}</span>
                      </span>
                    )}
                    {result.store.open_hours && (
                      <span className="inline-flex items-center gap-1.5">
                        <LucideIcon name="Clock" size={14} className="text-slate-400 shrink-0" />
                        <span>{result.store.open_hours}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. RINGKASAN ORDER + STEPPER 5 TAHAP */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            {/* Order Header Summary */}
            <div className="p-5 sm:p-6 border-b border-slate-100 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-slate-500 font-medium">Nomor Nota / Invoice</div>
                  <div className="font-mono font-bold text-2xl sm:text-3xl text-slate-900 tabular-nums tracking-tight">
                    {result.order.invoice_number}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-slate-600 pt-0.5">
                    <span>
                      Atas nama:{" "}
                      <strong className="text-slate-900">
                        {result.order.customer_name_masked}
                      </strong>
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-mono tabular-nums">
                      {result.order.item_count} item
                    </span>
                  </div>
                </div>

                {/* Semantic Status Indicators (Never Hue-Only) */}
                <div className="flex flex-wrap items-center gap-2.5 sm:justify-end">
                  {isLegacyOrder && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-100 text-xs font-bold text-slate-800 whitespace-nowrap">
                      <LucideIcon name="Archive" size={14} className="text-slate-600" />
                      <span>Arsip Order Selesai · Data Lama</span>
                    </span>
                  )}

                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold whitespace-nowrap ${
                      isPaid
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-amber-200 bg-amber-50 text-amber-900"
                    }`}
                  >
                    <LucideIcon
                      name={isPaid ? "CheckCircle" : "Clock"}
                      size={14}
                      className={isPaid ? "text-emerald-600" : "text-amber-600"}
                    />
                    <span>
                      Pembayaran: {result.order.payment_status_label || (isPaid ? "Lunas" : "Belum Lunas")}
                    </span>
                  </span>
                </div>
              </div>

              {/* Date & Order Summary Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-xs sm:text-sm">
                <div className="space-y-0.5">
                  <div className="text-xs text-slate-500">Tanggal Order Masuk</div>
                  <div className="font-semibold text-slate-900 tabular-nums">
                    {formatIndonesianDate(result.order.order_date)}
                  </div>
                </div>

                <div className="space-y-0.5">
                  <div className="text-xs text-slate-500">Tanggal Dikirim / Selesai</div>
                  <div className="font-semibold text-slate-900 tabular-nums">
                    {result.order.delivery_date
                      ? formatIndonesianDate(result.order.delivery_date)
                      : "Belum dikirim"}
                  </div>
                </div>

                <div className="space-y-0.5">
                  <div className="text-xs text-slate-500">Ringkasan Pesanan</div>
                  <div className="font-semibold text-slate-900">
                    {result.order.summary || `${result.order.item_count} item pesanan`}
                  </div>
                </div>
              </div>
            </div>

            {/* Current Status Banner + 5-Stage Visual Stepper */}
            <div className="p-5 sm:p-6 bg-slate-50/70 space-y-6">
              {/* Active Status Explanation */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-200/80">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-cmyk-magenta">
                    Status Pengerjaan Saat Ini · Tahap{" "}
                    <span className="font-mono tabular-nums">
                      {clampedStep}/{result.order.total_steps || 5}
                    </span>
                  </div>
                  <h3 className="font-display font-black text-xl sm:text-2xl text-slate-900">
                    {result.order.status_label}
                  </h3>
                  {result.order.status_description && (
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl">
                      {result.order.status_description}
                    </p>
                  )}
                </div>

                {result.order.is_completed && (
                  <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold self-start sm:self-center whitespace-nowrap shrink-0">
                    <LucideIcon name="CheckCircle" size={16} />
                    <span>{isLegacyOrder ? "Arsip Selesai" : "Order Selesai"}</span>
                  </div>
                )}
              </div>

              {/* Responsive 5-Step Progress Timeline */}
              <div aria-label="Tahapan Progres Order">
                {/* Desktop Horizontal Stepper */}
                <ol className="hidden md:grid md:grid-cols-5 gap-3 relative">
                  {PROGRESS_STEPS.map((stage, index) => {
                    const isDone =
                      result.order.is_completed || stage.step < clampedStep;
                    const isCurrent =
                      !result.order.is_completed && stage.step === clampedStep;

                    return (
                      <li key={stage.key} className="relative flex flex-col items-center text-center">
                        {/* Connecting bar to next step */}
                        {index < PROGRESS_STEPS.length - 1 && (
                          <div
                            aria-hidden="true"
                            className={`absolute top-5 left-[calc(50%+24px)] right-[calc(-50%+24px)] h-0.5 ${
                              stage.step < clampedStep || result.order.is_completed
                                ? "bg-emerald-500"
                                : "bg-slate-200"
                            }`}
                          />
                        )}

                        <div
                          className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors ${
                            isDone
                              ? "bg-emerald-600 border-emerald-600 text-white"
                              : isCurrent
                              ? "bg-cmyk-magenta border-cmyk-magenta text-white shadow-md shadow-rose-200"
                              : "bg-white border-slate-200 text-slate-400"
                          }`}
                        >
                          <LucideIcon
                            name={isDone ? "Check" : stage.icon}
                            size={18}
                          />
                        </div>

                        <div className="mt-3 space-y-0.5 px-1">
                          <div className="text-[11px] font-mono tabular-nums text-slate-400">
                            0{stage.step}
                          </div>
                          <div
                            className={`text-xs font-bold leading-snug ${
                              isCurrent
                                ? "text-cmyk-magenta"
                                : isDone
                                ? "text-slate-900"
                                : "text-slate-400"
                            }`}
                          >
                            {stage.label}
                          </div>
                          <div className="text-[11px] text-slate-500 leading-snug">
                            {stage.helper}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>

                {/* Mobile Vertical Stepper */}
                <ol className="md:hidden space-y-0">
                  {PROGRESS_STEPS.map((stage, index) => {
                    const isDone =
                      result.order.is_completed || stage.step < clampedStep;
                    const isCurrent =
                      !result.order.is_completed && stage.step === clampedStep;

                    return (
                      <li key={stage.key} className="relative flex items-start gap-3.5 pb-5 last:pb-0">
                        {index < PROGRESS_STEPS.length - 1 && (
                          <div
                            aria-hidden="true"
                            className={`absolute left-[19px] top-10 bottom-0 w-0.5 ${
                              stage.step < clampedStep || result.order.is_completed
                                ? "bg-emerald-500"
                                : "bg-slate-200"
                            }`}
                          />
                        )}

                        <div
                          className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center border-2 shrink-0 ${
                            isDone
                              ? "bg-emerald-600 border-emerald-600 text-white"
                              : isCurrent
                              ? "bg-cmyk-magenta border-cmyk-magenta text-white"
                              : "bg-white border-slate-200 text-slate-400"
                          }`}
                        >
                          <LucideIcon name={isDone ? "Check" : stage.icon} size={17} />
                        </div>

                        <div className="pt-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-sm font-bold ${
                                isCurrent
                                  ? "text-cmyk-magenta"
                                  : isDone
                                  ? "text-slate-900"
                                  : "text-slate-400"
                              }`}
                            >
                              {stage.label}
                            </span>
                            {isCurrent && (
                              <span className="text-[11px] font-semibold text-cmyk-magenta">
                                · Tahap Saat Ini
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">{stage.helper}</p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          </div>

          {/* 3. DAFTAR ITEM PESANAN (TANPA HARGA MODAL/INTERNAL) */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <LucideIcon name="Package" size={18} className="text-cmyk-magenta" />
                <h3 className="font-display font-bold text-base sm:text-lg text-slate-900">
                  Daftar Item Pesanan
                </h3>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {result.order.items.length} item tercatat
              </span>
            </div>

            {result.order.items.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                Rincian item tidak tersedia untuk nota ini.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {result.order.items.map((item, idx) => {
                  const dimension = formatDimension(item);
                  return (
                    <li
                      key={`${item.product_name}-${idx}`}
                      className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <span className="font-mono text-xs text-slate-400 tabular-nums">
                            0{idx + 1}.
                          </span>
                          <span className="font-display font-bold text-sm sm:text-base text-slate-900">
                            {item.product_name}
                          </span>
                          {item.category && (
                            <>
                              <span aria-hidden="true" className="text-slate-300 text-xs">
                                ·
                              </span>
                              <span className="text-xs text-slate-500">{item.category}</span>
                            </>
                          )}
                        </div>

                        {item.description && (
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pl-6">
                            {item.description}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pl-6 text-xs text-slate-500">
                          {dimension && (
                            <span className="font-mono tabular-nums text-slate-700">
                              Ukuran: <strong>{dimension}</strong>
                            </span>
                          )}
                          {item.finishing && (
                            <span>
                              Finishing: <strong className="text-slate-700">{item.finishing}</strong>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pl-6 sm:pl-0 sm:text-right shrink-0">
                        <div className="text-[11px] text-slate-400">Jumlah</div>
                        <div className="font-mono font-bold text-sm sm:text-base text-slate-900 tabular-nums whitespace-nowrap">
                          {item.qty} {item.unit_type || "pcs"}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* 4. TOMBOL AKSI BANTUAN */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="font-display font-bold text-sm sm:text-base text-slate-900">
                Butuh informasi lebih lanjut soal pesanan ini?
              </div>
              <p className="text-xs sm:text-sm text-slate-500">
                Hubungi langsung admin {result.store.name} dengan menyertakan nomor nota Anda.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              {safeWhatsAppUrl && (
                <a
                  href={safeWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors shadow-sm whitespace-nowrap shrink-0"
                  id="btn-hubungi-toko-wa"
                >
                  <LucideIcon name="MessageSquare" size={18} />
                  <span>Hubungi Toko via WhatsApp</span>
                </a>
              )}

              <button
                type="button"
                onClick={handleTrackAnother}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                id="btn-cek-nota-lain"
              >
                <LucideIcon name="RefreshCw" size={16} />
                <span>Cek Nota Lain</span>
              </button>
            </div>
          </div>
        </section>
      )}
      {/* Modal Panduan Ilustrasi Teknis Pengisian Form */}
      <OrderGuideModal
        isOpen={guideModalOpen}
        onClose={() => setGuideModalOpen(false)}
        isTenantLockedMode={isTenantLockedMode}
      />
    </div>
  );
}
