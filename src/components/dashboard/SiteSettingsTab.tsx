import { useState, useEffect, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import {
  DEFAULT_SITE_SETTINGS,
  mergeSiteSettings,
  sanitizeHttpUrl,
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

    setSaving(true);
    try {
      const payload: LandingSiteSettings = {
        id: "default",
        hero_eyebrow: form.hero_eyebrow.trim(),
        hero_title: form.hero_title.trim(),
        hero_subtitle: form.hero_subtitle.trim(),
        hero_tagline: form.hero_tagline.trim(),
        hero_image_url: trimmedHeroImg,
        hero_badge_title: form.hero_badge_title.trim(),
        hero_badge_subtitle: form.hero_badge_subtitle.trim(),
        workshop_address: form.workshop_address.trim(),
        operating_hours: form.operating_hours.trim(),
        whatsapp_number: form.whatsapp_number.trim(),
        contact_email: form.contact_email.trim(),
        maps_url: trimmedMapsUrl,
      };

      const { error } = await supabase
        .from("landing_site_settings")
        .upsert(payload, { onConflict: "id" });

      if (error) {
        setErrorMessage(`Gagal menyimpan pengaturan: ${error.message}`);
      } else {
        setForm(payload);
        setSuccessMessage("Profil & Hero berhasil disimpan ke Supabase.");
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
