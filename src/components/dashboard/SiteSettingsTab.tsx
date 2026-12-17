import { useState, useEffect, type FormEvent } from "react";
import {
  invalidateLatestOrderTickerCache,
  supabase,
} from "../../lib/supabase";
import {
  DEFAULT_SITE_SETTINGS,
  DEFAULT_TRACKING_TENANT_IDENTIFIER,
  isSelfOrderRedirectUrl,
  isUuidIdentifier,
  mergeSiteSettings,
  sanitizeHttpUrl,
  sanitizeHttpsRedirectUrl,
  sanitizeTrackingTenantIdentifier,
  serializeHeroBadgeSubtitleMeta,
} from "../../lib/cms";
import type { LandingSiteSettings } from "../../types";
import LucideIcon from "../LucideIcon";
import ImageUploadField from "./ImageUploadField";

interface SiteSettingsTabProps {
  onContentMutated?: () => void;
}

export default function SiteSettingsTab({
  onContentMutated,
}: SiteSettingsTabProps) {
  const [form, setForm] = useState<LandingSiteSettings>({
    ...DEFAULT_SITE_SETTINGS,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadSettings = async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMessage(null);

    try {
      const { data, error } = await supabase
        .from("landing_site_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle();

      if (error) {
        setErrorMessage(`Gagal memuat pengaturan situs: ${error.message}`);
      } else if (data) {
        setForm(mergeSiteSettings(data as Partial<LandingSiteSettings>));
      } else {
        setForm({ ...DEFAULT_SITE_SETTINGS });
      }
    } catch {
      setErrorMessage("Terjadi kesalahan jaringan saat memuat data pengaturan.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const updateField = <K extends keyof LandingSiteSettings>(
    key: K,
    value: LandingSiteSettings[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSuccessMessage(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmedHeroImg = form.hero_image_url.trim();
    if (trimmedHeroImg && !sanitizeHttpUrl(trimmedHeroImg)) {
      setErrorMessage(
        "URL Gambar Hero tidak valid. Gunakan URL http:// atau https:// yang benar."
      );
      return;
    }

    const trimmedMapsUrl = form.maps_url.trim();
    if (trimmedMapsUrl && !sanitizeHttpUrl(trimmedMapsUrl)) {
      setErrorMessage(
        "URL Google Maps tidak valid. Gunakan tautan http:// atau https:// yang benar."
      );
      return;
    }

    const trimmedOrderRedirect = form.order_redirect_url.trim();
    const safeOrderRedirect = trimmedOrderRedirect
      ? sanitizeHttpsRedirectUrl(trimmedOrderRedirect)
      : "";
    if (trimmedOrderRedirect && !safeOrderRedirect) {
      setErrorMessage(
        "URL Redirect /order tidak valid. Wajib menggunakan tautan situs aman https:// (contoh: https://store.nalamedia.com)."
      );
      return;
    }
    if (safeOrderRedirect && isSelfOrderRedirectUrl(safeOrderRedirect)) {
      setErrorMessage(
        "URL Redirect /order tidak boleh mengarah kembali ke halaman /order situs ini sendiri."
      );
      return;
    }

    const normalizedTrackingMode =
      form.tracking_scope_mode === "all_tenants" ? "all_tenants" : "tenant_only";
    const cleanTrackingTenant = sanitizeTrackingTenantIdentifier(
      form.tracking_tenant_identifier
    );

    if (
      normalizedTrackingMode === "tenant_only" &&
      cleanTrackingTenant.length < 2
    ) {
      setErrorMessage(
        "Mode 'Hanya Tenant Terpilih' wajib mengisi UUID Tenant atau public_slug/nama toko (minimal 2 karakter), atau ubah ke mode 'Semua Tenant (Global)'."
      );
      return;
    }

    setSaving(true);
    try {
      const cleanBadgeSubtitle = form.hero_badge_subtitle.trim();
      const dbPayload = {
        id: "default",
        hero_eyebrow: form.hero_eyebrow.trim(),
        hero_title: form.hero_title.trim(),
        hero_subtitle: form.hero_subtitle.trim(),
        hero_tagline: form.hero_tagline.trim(),
        hero_image_url: trimmedHeroImg,
        hero_badge_title: form.hero_badge_title.trim(),
        hero_badge_subtitle: serializeHeroBadgeSubtitleMeta(cleanBadgeSubtitle, {
          orderRedirectUrl: safeOrderRedirect,
          trackingScopeMode: normalizedTrackingMode,
          trackingTenantIdentifier: cleanTrackingTenant,
        }),
        workshop_address: form.workshop_address.trim(),
        operating_hours: form.operating_hours.trim(),
        whatsapp_number: form.whatsapp_number.trim(),
        contact_email: form.contact_email.trim(),
        maps_url: trimmedMapsUrl,
      };

      const { error } = await supabase
        .from("landing_site_settings")
        .upsert(dbPayload, { onConflict: "id" });

      if (error) {
        setErrorMessage(`Gagal menyimpan pengaturan: ${error.message}`);
      } else {
        setForm({
          ...dbPayload,
          hero_badge_subtitle: cleanBadgeSubtitle,
          order_redirect_url: safeOrderRedirect,
          tracking_scope_mode: normalizedTrackingMode,
          tracking_tenant_identifier: cleanTrackingTenant,
        });
        invalidateLatestOrderTickerCache();
        setSuccessMessage(
          "Pengaturan Profil, Redirect /order, & Cakupan /cek-order berhasil disimpan ke Supabase."
        );
        onContentMutated?.();
      }
    } catch {
      setErrorMessage("Terjadi gangguan koneksi saat menyimpan perubahan.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 animate-pulse">
        <div className="h-5 w-48 bg-slate-200 rounded"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-11 bg-slate-100 rounded-lg"></div>
          <div className="h-11 bg-slate-100 rounded-lg"></div>
        </div>
        <div className="h-24 bg-slate-100 rounded-lg"></div>
        <div className="h-28 bg-slate-100 rounded-lg"></div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium"
        >
          <LucideIcon name="AlertCircle" size={18} className="shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 font-medium">
          <LucideIcon name="CheckCircle" size={18} className="shrink-0 mt-0.5" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Bagian Hero */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="pb-4 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900">
              Konten Hero Halaman Utama
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mengatur teks headline, deskripsi, gambar workshop, dan lencana kualitas di bagian atas halaman.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 shrink-0">
            id: default
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label
              htmlFor="hero_eyebrow"
              className="block text-xs font-bold text-slate-700"
            >
              Hero Eyebrow (Label Atas)
            </label>
            <input
              id="hero_eyebrow"
              type="text"
              value={form.hero_eyebrow}
              onChange={(e) => updateField("hero_eyebrow", e.target.value)}
              placeholder="Pusat Digital Printing & Percetakan Karanganyar"
              className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="hero_tagline"
              className="block text-xs font-bold text-slate-700"
            >
              Hero Tagline
            </label>
            <input
              id="hero_tagline"
              type="text"
              value={form.hero_tagline}
              onChange={(e) => updateField("hero_tagline", e.target.value)}
              placeholder="You Imagine It, We Make It Fast"
              className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="hero_title"
            className="block text-xs font-bold text-slate-700"
          >
            Hero Title (Judul Utama)
          </label>
          <input
            id="hero_title"
            type="text"
            value={form.hero_title}
            onChange={(e) => updateField("hero_title", e.target.value)}
            placeholder="Digital Printing Karanganyar Cetak Banner & Stiker Kilat"
            className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="hero_subtitle"
            className="block text-xs font-bold text-slate-700"
          >
            Hero Subtitle (Deskripsi Singkat)
          </label>
          <textarea
            id="hero_subtitle"
            rows={3}
            value={form.hero_subtitle}
            onChange={(e) => updateField("hero_subtitle", e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 leading-relaxed focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
          />
        </div>

        <div className="pt-2 border-t border-slate-100">
          <ImageUploadField
            id="hero_image_url"
            label="Hero Image URL"
            value={form.hero_image_url}
            onChange={(url) => updateField("hero_image_url", url)}
            folder="hero"
            helperText="Kosongkan untuk memakai foto workshop bawaan Nala Media, atau unggah gambar baru ke landing-assets/hero/..."
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-slate-100">
          <div className="space-y-1.5">
            <label
              htmlFor="hero_badge_title"
              className="block text-xs font-bold text-slate-700"
            >
              Judul Lencana Foto Hero
            </label>
            <input
              id="hero_badge_title"
              type="text"
              value={form.hero_badge_title}
              onChange={(e) => updateField("hero_badge_title", e.target.value)}
              placeholder="Hasil Cetakan Tajam & Pekat"
              className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="hero_badge_subtitle"
              className="block text-xs font-bold text-slate-700"
            >
              Subjudul Lencana Foto Hero
            </label>
            <input
              id="hero_badge_subtitle"
              type="text"
              value={form.hero_badge_subtitle}
              onChange={(e) =>
                updateField("hero_badge_subtitle", e.target.value)
              }
              placeholder="Kalibrasi CMYK Professional"
              className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
            />
          </div>
        </div>
      </section>

      {/* Bagian Kontak & Lokasi Workshop */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="font-display font-bold text-lg text-slate-900">
            Profil Workshop &amp; Kontak Publik
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Dipakai secara otomatis pada bagian Lokasi, Footer, seluruh tombol WhatsApp, dan kotak konsultasi di halaman Artikel.
          </p>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="workshop_address"
            className="block text-xs font-bold text-slate-700"
          >
            Alamat Workshop
          </label>
          <textarea
            id="workshop_address"
            rows={2}
            value={form.workshop_address}
            onChange={(e) => updateField("workshop_address", e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label
              htmlFor="operating_hours"
              className="block text-xs font-bold text-slate-700"
            >
              Jam Operasional
            </label>
            <input
              id="operating_hours"
              type="text"
              value={form.operating_hours}
              onChange={(e) => updateField("operating_hours", e.target.value)}
              placeholder="Senin - Sabtu: 08.00 - 01.00 WIB"
              className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="whatsapp_number"
              className="block text-xs font-bold text-slate-700"
            >
              Nomor WhatsApp CS
            </label>
            <input
              id="whatsapp_number"
              type="text"
              value={form.whatsapp_number}
              onChange={(e) => updateField("whatsapp_number", e.target.value)}
              placeholder="6281398727722"
              className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
            />
            <p className="text-[11px] text-slate-400">
              Format angka dengan kode negara (contoh: 6281398727722).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label
              htmlFor="contact_email"
              className="block text-xs font-bold text-slate-700"
            >
              Email Kontak / Order
            </label>
            <input
              id="contact_email"
              type="email"
              value={form.contact_email}
              onChange={(e) => updateField("contact_email", e.target.value)}
              placeholder="nalamedia.kra@gmail.com"
              className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="maps_url"
              className="block text-xs font-bold text-slate-700"
            >
              Tautan Google Maps
            </label>
            <input
              id="maps_url"
              type="url"
              value={form.maps_url}
              onChange={(e) => updateField("maps_url", e.target.value)}
              placeholder="https://maps.app.goo.gl/..."
              className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
            />
          </div>
        </div>
      </section>

      {/* Pengaturan Redirect Halaman /order */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="pb-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900">
              Redirect Halaman /order (Online Store)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Arahkan rute /order &amp; tombol Order Now ke situs online store aman (https://); kosongkan untuk otomatis kembali ke beranda (/).
            </p>
          </div>
          <span
            className={`text-[11px] font-mono font-semibold ${
              sanitizeHttpsRedirectUrl(form.order_redirect_url) &&
              !isSelfOrderRedirectUrl(form.order_redirect_url)
                ? "text-emerald-700"
                : "text-slate-400"
            }`}
          >
            {sanitizeHttpsRedirectUrl(form.order_redirect_url) &&
            !isSelfOrderRedirectUrl(form.order_redirect_url)
              ? "Redirect Aktif"
              : "Kosong → Beranda (/)"}
          </span>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="order_redirect_url"
            className="block text-xs font-bold text-slate-700"
          >
            URL Tujuan Online Store (Wajib https://)
          </label>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              id="order_redirect_url"
              type="url"
              value={form.order_redirect_url}
              onChange={(e) =>
                updateField("order_redirect_url", e.target.value)
              }
              placeholder="https://store.nalamedia.com"
              className="flex-1 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
            />
            {form.order_redirect_url.trim() && (
              <div className="flex items-center gap-2 shrink-0">
                {sanitizeHttpsRedirectUrl(form.order_redirect_url) &&
                  !isSelfOrderRedirectUrl(form.order_redirect_url) && (
                    <a
                      href={sanitizeHttpsRedirectUrl(form.order_redirect_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors whitespace-nowrap"
                    >
                      <LucideIcon name="ExternalLink" size={13} />
                      <span>Uji Link</span>
                    </a>
                  )}
                <button
                  type="button"
                  onClick={() => updateField("order_redirect_url", "")}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <LucideIcon name="X" size={13} />
                  <span>Kosongkan</span>
                </button>
              </div>
            )}
          </div>
          {form.order_redirect_url.trim() &&
          (!sanitizeHttpsRedirectUrl(form.order_redirect_url) ||
            isSelfOrderRedirectUrl(form.order_redirect_url)) ? (
            <p className="text-[11px] font-medium text-rose-600">
              Format harus berupa domain publik dengan awalan https:// dan tidak boleh mengarah balik ke /order situs ini.
            </p>
          ) : (
            <p className="text-[11px] text-slate-400">
              Contoh: https://store.nalamedia.com — kosongkan lalu simpan jika ingin /order kembali ke beranda (/).
            </p>
          )}
        </div>
      </section>

      {/* Pengaturan Cakupan /cek-order & Live Board */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="pb-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900">
              Cakupan /cek-order &amp; Live Board
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Atur apakah halaman /cek-order &amp; Live Board beranda hanya menampilkan 1 tenant terpilih atau semua tenant aplikasi.
            </p>
          </div>
          <span
            className={`text-[11px] font-mono font-semibold ${
              form.tracking_scope_mode === "tenant_only"
                ? "text-emerald-700"
                : "text-amber-700"
            }`}
          >
            {form.tracking_scope_mode === "tenant_only"
              ? "Khusus 1 Tenant"
              : "Semua Tenant (Global)"}
          </span>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => updateField("tracking_scope_mode", "tenant_only")}
              className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                form.tracking_scope_mode === "tenant_only"
                  ? "border-cmyk-magenta bg-rose-50/50 text-slate-900"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <LucideIcon
                name="ShieldCheck"
                size={16}
                className={
                  form.tracking_scope_mode === "tenant_only"
                    ? "text-cmyk-magenta shrink-0 mt-0.5"
                    : "text-slate-400 shrink-0 mt-0.5"
                }
              />
              <div className="min-w-0">
                <div className="text-xs font-bold">
                  Hanya Tenant Terpilih (Disarankan)
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                  Form /cek-order hanya minta No. Nota &amp; 4 digit HP; Live Board khusus tenant target.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => updateField("tracking_scope_mode", "all_tenants")}
              className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                form.tracking_scope_mode === "all_tenants"
                  ? "border-slate-900 bg-slate-50 text-slate-900"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <LucideIcon
                name="Globe"
                size={16}
                className={
                  form.tracking_scope_mode === "all_tenants"
                    ? "text-slate-900 shrink-0 mt-0.5"
                    : "text-slate-400 shrink-0 mt-0.5"
                }
              />
              <div className="min-w-0">
                <div className="text-xs font-bold">Semua Tenant (Global)</div>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                  Aturan lama: pelanggan isi Kode/Nama Toko &amp; Live Board tampil lintas semua tenant aktif.
                </p>
              </div>
            </button>
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="tracking_tenant_identifier"
                className="block text-xs font-bold text-slate-700"
              >
                Identitas Tenant Target (UUID atau public_slug / Nama Toko)
              </label>
              {form.tracking_tenant_identifier.trim() && (
                <span className="text-[11px] font-mono text-slate-500">
                  {isUuidIdentifier(form.tracking_tenant_identifier)
                    ? "Format: UUID Tenant"
                    : "Format: Slug / Nama Toko"}
                </span>
              )}
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                id="tracking_tenant_identifier"
                type="text"
                maxLength={120}
                value={form.tracking_tenant_identifier}
                onChange={(e) =>
                  updateField("tracking_tenant_identifier", e.target.value)
                }
                placeholder="Contoh: nala-media-digital-printing atau UUID tenant"
                className="flex-1 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
              />
              {form.tracking_tenant_identifier.trim() !==
                DEFAULT_TRACKING_TENANT_IDENTIFIER && (
                <button
                  type="button"
                  onClick={() =>
                    updateField(
                      "tracking_tenant_identifier",
                      DEFAULT_TRACKING_TENANT_IDENTIFIER
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LucideIcon name="RotateCcw" size={13} />
                  <span>Default Nala Media</span>
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-400">
              Mendukung UUID dari tabel tenants maupun public_slug (mis. nala-media-digital-printing). Tidak mengganggu /cek-order di app.nalamedia.com.
            </p>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={loadSettings}
          disabled={saving}
          className="px-4 py-2.5 rounded-lg text-xs font-bold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
        >
          Muat Ulang
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-xs font-bold text-white bg-cmyk-magenta hover:bg-cmyk-magenta-hover disabled:opacity-60 transition-colors shadow-sm cursor-pointer whitespace-nowrap"
        >
          <LucideIcon
            name={saving ? "Loader2" : "Save"}
            size={15}
            className={saving ? "animate-spin" : ""}
          />
          <span>{saving ? "Menyimpan..." : "Simpan Pengaturan"}</span>
        </button>
      </div>
    </form>
  );
}
