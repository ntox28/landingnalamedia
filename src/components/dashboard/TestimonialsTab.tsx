import { useState, useEffect, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import { sanitizeHttpUrl } from "../../lib/cms";
import type { LandingTestimonial } from "../../types";
import LucideIcon from "../LucideIcon";
import ImageUploadField from "./ImageUploadField";

interface TestimonialsTabProps {
  onContentMutated?: () => void;
  onCountChange?: (count: number) => void;
}

interface TestimonialFormState {
  customer_name: string;
  customer_role: string;
  quote_text: string;
  rating: number;
  time_label: string;
  avatar_url: string;
  sort_order: number;
  is_active: boolean;
}

const EMPTY_FORM: TestimonialFormState = {
  customer_name: "",
  customer_role: "",
  quote_text: "",
  rating: 5,
  time_label: "",
  avatar_url: "",
  sort_order: 1,
  is_active: true,
};

export default function TestimonialsTab({
  onContentMutated,
  onCountChange,
}: TestimonialsTabProps) {
  const [items, setItems] = useState<LandingTestimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<TestimonialFormState>({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadTestimonials = async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const { data, error } = await supabase
        .from("landing_testimonials")
        .select("*")
        .order("sort_order", { ascending: true });

      if (error) {
        setErrorMessage(`Gagal memuat testimoni: ${error.message}`);
      } else {
        const list = (data || []) as LandingTestimonial[];
        setItems(list);
        onCountChange?.(list.length);
      }
    } catch {
      setErrorMessage("Terjadi kesalahan jaringan saat memuat testimoni.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTestimonials();
  }, []);

  const openCreate = () => {
    const nextOrder =
      items.length > 0
        ? Math.max(...items.map((i) => Number(i.sort_order) || 0)) + 1
        : 1;
    setEditingId(null);
    setForm({ ...EMPTY_FORM, sort_order: nextOrder });
    setErrorMessage(null);
    setSuccessMessage(null);
    setEditorOpen(true);
  };

  const openEdit = (item: LandingTestimonial) => {
    setEditingId(item.id);
    setForm({
      customer_name: item.customer_name || "",
      customer_role: item.customer_role || "",
      quote_text: item.quote_text || "",
      rating: Math.min(5, Math.max(1, Number(item.rating) || 5)),
      time_label: item.time_label || "",
      avatar_url: item.avatar_url || "",
      sort_order: Number(item.sort_order) || 0,
      is_active: Boolean(item.is_active),
    });
    setErrorMessage(null);
    setSuccessMessage(null);
    setEditorOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    const customer_name = form.customer_name.trim();
    const quote_text = form.quote_text.trim();
    if (!customer_name || !quote_text) {
      setErrorMessage("Nama pelanggan dan isi testimoni wajib diisi.");
      return;
    }

    const trimmedAvatar = form.avatar_url.trim();
    if (trimmedAvatar && !sanitizeHttpUrl(trimmedAvatar)) {
      setErrorMessage("URL foto profil (avatar_url) tidak valid.");
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const payload = {
      customer_name,
      customer_role: form.customer_role.trim(),
      quote_text,
      rating: Math.min(5, Math.max(1, Math.round(Number(form.rating) || 5))),
      time_label: form.time_label.trim(),
      avatar_url: trimmedAvatar,
      sort_order: Number.isFinite(Number(form.sort_order))
        ? Number(form.sort_order)
        : 0,
      is_active: Boolean(form.is_active),
    };

    try {
      const { error } = editingId
        ? await supabase
            .from("landing_testimonials")
            .update(payload)
            .eq("id", editingId)
        : await supabase.from("landing_testimonials").insert(payload);

      if (error) {
        setErrorMessage(`Gagal menyimpan testimoni: ${error.message}`);
      } else {
        setEditorOpen(false);
        setEditingId(null);
        setSuccessMessage(
          editingId
            ? "Testimoni pelanggan berhasil diperbarui."
            : "Testimoni pelanggan baru berhasil ditambahkan."
        );
        await loadTestimonials();
        onContentMutated?.();
      }
    } catch {
      setErrorMessage("Terjadi kesalahan jaringan saat menyimpan testimoni.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: LandingTestimonial) => {
    if (!supabase) return;
    setErrorMessage(null);
    const nextActive = !item.is_active;
    try {
      const { error } = await supabase
        .from("landing_testimonials")
        .update({ is_active: nextActive })
        .eq("id", item.id);

      if (error) {
        setErrorMessage(`Gagal mengubah status aktif: ${error.message}`);
      } else {
        setItems((prev) =>
          prev.map((row) =>
            row.id === item.id ? { ...row, is_active: nextActive } : row
          )
        );
        onContentMutated?.();
      }
    } catch {
      setErrorMessage("Gagal menghubungi server saat mengubah status.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!supabase) return;
    setDeletingId(id);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const { error } = await supabase
        .from("landing_testimonials")
        .delete()
        .eq("id", id);

      if (error) {
        setErrorMessage(`Gagal menghapus testimoni: ${error.message}`);
      } else {
        setConfirmDeleteId(null);
        setSuccessMessage("Testimoni pelanggan berhasil dihapus.");
        await loadTestimonials();
        onContentMutated?.();
      }
    } catch {
      setErrorMessage("Terjadi gangguan koneksi saat menghapus testimoni.");
    } finally {
      setDeletingId(null);
    }
  };

  const filteredItems = items.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.customer_name.toLowerCase().includes(q) ||
      (item.customer_role || "").toLowerCase().includes(q) ||
      item.quote_text.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama pelanggan atau kutipan..."
            className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
          />
          <LucideIcon
            name="Search"
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold text-white bg-cmyk-magenta hover:bg-cmyk-magenta-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LucideIcon name="Plus" size={15} />
          <span>Tambah Testimoni</span>
        </button>
      </div>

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

      {/* Editor Form */}
      {editorOpen && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <h3 className="font-display font-bold text-base text-slate-900">
              {editingId ? "Edit Testimoni Pelanggan" : "Tambah Testimoni Baru"}
            </h3>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              aria-label="Tutup form"
            >
              <LucideIcon name="X" size={18} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="testi_name"
                className="block text-xs font-bold text-slate-700"
              >
                Nama Pelanggan (customer_name) *
              </label>
              <input
                id="testi_name"
                type="text"
                required
                value={form.customer_name}
                onChange={(e) =>
                  setForm((p) => ({ ...p, customer_name: e.target.value }))
                }
                placeholder="Rian Prasetya"
                className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="testi_role"
                className="block text-xs font-bold text-slate-700"
              >
                Peran / Usaha (customer_role)
              </label>
              <input
                id="testi_role"
                type="text"
                value={form.customer_role}
                onChange={(e) =>
                  setForm((p) => ({ ...p, customer_role: e.target.value }))
                }
                placeholder="Owner Kopi Khas Solo (UMKM)"
                className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="testi_quote"
              className="block text-xs font-bold text-slate-700"
            >
              Kutipan Testimoni (quote_text) *
            </label>
            <textarea
              id="testi_quote"
              rows={3}
              required
              value={form.quote_text}
              onChange={(e) =>
                setForm((p) => ({ ...p, quote_text: e.target.value }))
              }
              placeholder="Hasil cetakan tajam, potongan rapi, dan pengerjaan cepat..."
              className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-slate-700">
                Rating (1–5 Bintang)
              </span>
              <div className="flex items-center gap-1.5 pt-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, rating: star }))}
                    className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                      star <= form.rating
                        ? "border-amber-200 bg-amber-50 text-amber-500"
                        : "border-slate-200 bg-white text-slate-300 hover:text-amber-400"
                    }`}
                    aria-label={`${star} bintang`}
                  >
                    <LucideIcon
                      name="Star"
                      size={16}
                      className={star <= form.rating ? "fill-current" : ""}
                    />
                  </button>
                ))}
                <span className="ml-1.5 text-xs font-mono font-bold tabular-nums text-slate-600">
                  {form.rating}/5
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="testi_time"
                className="block text-xs font-bold text-slate-700"
              >
                Label Waktu (time_label)
              </label>
              <input
                id="testi_time"
                type="text"
                value={form.time_label}
                onChange={(e) =>
                  setForm((p) => ({ ...p, time_label: e.target.value }))
                }
                placeholder="3 hari yang lalu"
                className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="testi_order"
                className="block text-xs font-bold text-slate-700"
              >
                Urutan Tampil (sort_order)
              </label>
              <input
                id="testi_order"
                type="number"
                value={form.sort_order}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    sort_order: Number(e.target.value) || 0,
                  }))
                }
                className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <ImageUploadField
              id="testi_avatar"
              label="Foto Profil Pelanggan (avatar_url)"
              value={form.avatar_url}
              onChange={(url) => setForm((p) => ({ ...p, avatar_url: url }))}
              folder="testimonials"
              previewAspect="square"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
            <label className="inline-flex items-center gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) =>
                  setForm((p) => ({ ...p, is_active: e.target.checked }))
                }
                className="w-4 h-4 accent-cmyk-magenta rounded"
              />
              <span className="text-sm font-semibold text-slate-800">
                Tampilkan di halaman publik (Aktif)
              </span>
            </label>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="px-4 py-2 rounded-lg text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-bold text-white bg-cmyk-magenta hover:bg-cmyk-magenta-hover disabled:opacity-60 transition-colors cursor-pointer"
              >
                <LucideIcon
                  name={saving ? "Loader2" : "Save"}
                  size={14}
                  className={saving ? "animate-spin" : ""}
                />
                <span>{saving ? "Menyimpan..." : "Simpan Testimoni"}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-16 bg-slate-100 rounded-lg"></div>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <LucideIcon
              name="Quote"
              size={36}
              className="mx-auto text-slate-300"
            />
            <p className="text-sm font-semibold text-slate-700">
              {items.length === 0
                ? "Belum ada testimoni pelanggan tersimpan di Supabase."
                : "Tidak ada testimoni yang cocok dengan pencarian."}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Selama tabel kosong, halaman utama otomatis menampilkan testimoni bawaan Nala Media.
            </p>
            {items.length === 0 && (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-cmyk-magenta transition-colors cursor-pointer"
              >
                <LucideIcon name="Plus" size={14} />
                <span>Tambah Testimoni Pertama</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredItems.map((item) => {
              const safeAvatar = sanitizeHttpUrl(item.avatar_url);
              const initials = item.customer_name
                .split(" ")
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase() || "")
                .join("");

              return (
                <div
                  key={item.id}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className="w-11 h-11 rounded-xl border border-slate-200 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center font-bold text-xs text-slate-600">
                      {safeAvatar ? (
                        <img
                          src={safeAvatar}
                          alt={item.customer_name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{initials || "NM"}</span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <h4 className="font-bold text-sm text-slate-900">
                          {item.customer_name}
                        </h4>
                        {item.customer_role && (
                          <span className="text-xs text-slate-500">
                            · {item.customer_role}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-2 mt-1 italic">
                        "{item.quote_text}"
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-1.5">
                        <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold tabular-nums">
                          <LucideIcon
                            name="Star"
                            size={12}
                            className="fill-current"
                          />
                          {item.rating}/5
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Urutan #{item.sort_order}
                        </span>
                        {item.time_label && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{item.time_label}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(item)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                        item.is_active
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                          : "bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200"
                      }`}
                    >
                      {item.is_active ? "Aktif" : "Nonaktif"}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <LucideIcon name="Edit3" size={13} />
                      <span>Edit</span>
                    </button>

                    {confirmDeleteId === item.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingId === item.id}
                          onClick={() => handleDelete(item.id)}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition-colors cursor-pointer"
                        >
                          {deletingId === item.id ? "..." : "Ya, Hapus"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 rounded-lg text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        aria-label={`Hapus testimoni ${item.customer_name}`}
                      >
                        <LucideIcon name="Trash2" size={15} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
