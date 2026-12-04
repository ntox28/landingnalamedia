import { useState, useEffect, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import {
  formatPortfolioCategoryBadge,
  isPortfolioProductRow,
  sanitizeHttpUrl,
  stripPortfolioPrefix,
} from "../../lib/cms";
import { PORTFOLIO_CATEGORIES } from "../../data";
import type { LandingProduct } from "../../types";
import LucideIcon from "../LucideIcon";
import ImageUploadField from "./ImageUploadField";

interface PortfolioTabProps {
  onContentMutated?: () => void;
  onCountChange?: (count: number) => void;
}

interface PortfolioFormState {
  title: string;
  category: string;
  description: string;
  specNote: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
}

const EMPTY_FORM: PortfolioFormState = {
  title: "",
  category: "",
  description: "",
  specNote: "",
  image_url: "",
  sort_order: 1,
  is_active: true,
};

const SUGGESTED_CATEGORIES = PORTFOLIO_CATEGORIES.filter(
  (c) => c !== "Semua" && c !== "Indoor" && c !== "Outdoor"
);

export default function PortfolioTab({
  onContentMutated,
  onCountChange,
}: PortfolioTabProps) {
  const [items, setItems] = useState<LandingProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PortfolioFormState>({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadPortfolio = async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const { data, error } = await supabase
        .from("landing_products")
        .select("*")
        .order("sort_order", { ascending: true });

      if (error) {
        setErrorMessage(`Gagal memuat katalog portofolio: ${error.message}`);
      } else {
        const list = ((data || []) as LandingProduct[]).filter((row) =>
          isPortfolioProductRow(row)
        );
        setItems(list);
        onCountChange?.(list.length);
      }
    } catch {
      setErrorMessage(
        "Terjadi kesalahan jaringan saat memuat katalog portofolio."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPortfolio();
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

  const openEdit = (item: LandingProduct) => {
    setEditingId(item.id);
    setForm({
      title: item.title || "",
      category: stripPortfolioPrefix(item.category_badge),
      description: item.short_description || "",
      specNote: item.spec_price_text || "",
      image_url: item.image_url || "",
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

    const title = form.title.trim();
    if (!title) {
      setErrorMessage("Judul portofolio wajib diisi.");
      return;
    }

    const cleanCategory = stripPortfolioPrefix(form.category);
    if (!cleanCategory) {
      setErrorMessage("Kategori portofolio wajib diisi (misal: Banner, Sticker).");
      return;
    }

    const trimmedImg = form.image_url.trim();
    if (trimmedImg && !sanitizeHttpUrl(trimmedImg)) {
      setErrorMessage("URL gambar portofolio tidak valid.");
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const payload = {
      title,
      category_badge: formatPortfolioCategoryBadge(cleanCategory),
      short_description: form.description.trim(),
      spec_price_text: form.specNote.trim(),
      image_url: trimmedImg,
      sort_order: Number.isFinite(Number(form.sort_order))
        ? Number(form.sort_order)
        : 0,
      is_active: Boolean(form.is_active),
    };

    try {
      const { error } = editingId
        ? await supabase
            .from("landing_products")
            .update(payload)
            .eq("id", editingId)
        : await supabase.from("landing_products").insert(payload);

      if (error) {
        setErrorMessage(`Gagal menyimpan item portofolio: ${error.message}`);
      } else {
        setEditorOpen(false);
        setEditingId(null);
        setSuccessMessage(
          editingId
            ? "Item portofolio berhasil diperbarui."
            : "Item portofolio baru berhasil ditambahkan ke marquee."
        );
        await loadPortfolio();
        onContentMutated?.();
      }
    } catch {
      setErrorMessage(
        "Terjadi kesalahan koneksi saat menyimpan item portofolio."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: LandingProduct) => {
    if (!supabase) return;
    setErrorMessage(null);
    const nextActive = !item.is_active;
    try {
      const { error } = await supabase
        .from("landing_products")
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

  const handleMoveOrder = async (item: LandingProduct, direction: -1 | 1) => {
    if (!supabase) return;
    const currentIndex = items.findIndex((row) => row.id === item.id);
    const targetIndex = currentIndex + direction;
    if (currentIndex < 0 || targetIndex < 0 || targetIndex >= items.length) {
      return;
    }

    const neighbor = items[targetIndex];
    const currentOrder = Number(item.sort_order) || currentIndex + 1;
    const neighborOrder = Number(neighbor.sort_order) || targetIndex + 1;
    const nextCurrentOrder =
      neighborOrder === currentOrder ? currentOrder + direction : neighborOrder;
    const nextNeighborOrder = currentOrder;

    setReorderingId(item.id);
    setErrorMessage(null);
    try {
      const [resA, resB] = await Promise.all([
        supabase
          .from("landing_products")
          .update({ sort_order: nextCurrentOrder })
          .eq("id", item.id),
        supabase
          .from("landing_products")
          .update({ sort_order: nextNeighborOrder })
          .eq("id", neighbor.id),
      ]);

      if (resA.error || resB.error) {
        setErrorMessage(
          `Gagal mengubah urutan: ${resA.error?.message || resB.error?.message}`
        );
      } else {
        await loadPortfolio();
        onContentMutated?.();
      }
    } catch {
      setErrorMessage("Gagal menghubungi server saat mengubah urutan.");
    } finally {
      setReorderingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!supabase) return;
    setDeletingId(id);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const { error } = await supabase
        .from("landing_products")
        .delete()
        .eq("id", id);

      if (error) {
        setErrorMessage(`Gagal menghapus portofolio: ${error.message}`);
      } else {
        setConfirmDeleteId(null);
        setSuccessMessage("Item portofolio berhasil dihapus.");
        await loadPortfolio();
        onContentMutated?.();
      }
    } catch {
      setErrorMessage("Terjadi gangguan koneksi saat menghapus portofolio.");
    } finally {
      setDeletingId(null);
    }
  };

  const filteredItems = items.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      stripPortfolioPrefix(item.category_badge).toLowerCase().includes(q) ||
      (item.short_description || "").toLowerCase().includes(q)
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
            placeholder="Cari judul, kategori, atau deskripsi..."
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
          <span>Tambah Portofolio</span>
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
              {editingId
                ? "Edit Item Katalog Portofolio"
                : "Tambah Item Katalog Portofolio"}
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
                htmlFor="port_title"
                className="block text-xs font-bold text-slate-700"
              >
                Judul Hasil Produksi *
              </label>
              <input
                id="port_title"
                type="text"
                required
                value={form.title}
                onChange={(e) =>
                  setForm((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="Stiker Label Makanan Premium"
                className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="port_category"
                className="block text-xs font-bold text-slate-700"
              >
                Kategori *
              </label>
              <input
                id="port_category"
                type="text"
                required
                list="portfolio-category-suggestions"
                value={form.category}
                onChange={(e) =>
                  setForm((p) => ({ ...p, category: e.target.value }))
                }
                placeholder="Banner, Sticker, Neon Box, Label..."
                className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
              />
              <datalist id="portfolio-category-suggestions">
                {SUGGESTED_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
              <p className="text-[11px] text-slate-400">
                Disimpan otomatis dengan penanda{" "}
                <span className="font-mono text-slate-600">PORTFOLIO:</span>{" "}
                agar terpisah dari daftar Produk/Layanan.
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="port_desc"
              className="block text-xs font-bold text-slate-700"
            >
              Deskripsi / Detail Bahan (tampil saat foto diklik)
            </label>
            <textarea
              id="port_desc"
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm((p) => ({ ...p, description: e.target.value }))
              }
              placeholder="Cetak stiker label vinyl waterproof glossy dengan cutting kiss-cut presisi tinggi..."
              className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-1.5">
              <label
                htmlFor="port_spec"
                className="block text-xs font-bold text-slate-700"
              >
                Catatan Bahan / Pesan WA Singkat (opsional)
              </label>
              <input
                id="port_spec"
                type="text"
                value={form.specNote}
                onChange={(e) =>
                  setForm((p) => ({ ...p, specNote: e.target.value }))
                }
                placeholder="Flexi Korea 440gr · Finishing Mata Ayam"
                className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="port_order"
                className="block text-xs font-bold text-slate-700"
              >
                Urutan Tampil (sort_order)
              </label>
              <input
                id="port_order"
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
              id="port_image_url"
              label="Foto Hasil Produksi (image_url)"
              value={form.image_url}
              onChange={(url) => setForm((p) => ({ ...p, image_url: url }))}
              folder="portfolio"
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
                Tampilkan di marquee halaman publik (Aktif)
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
                <span>{saving ? "Menyimpan..." : "Simpan Portofolio"}</span>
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
              <div key={row} className="h-14 bg-slate-100 rounded-lg"></div>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <LucideIcon
              name="Image"
              size={36}
              className="mx-auto text-slate-300"
            />
            <p className="text-sm font-semibold text-slate-700">
              {items.length === 0
                ? "Belum ada item portofolio tersimpan di Supabase."
                : "Tidak ada item portofolio yang cocok dengan pencarian."}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Selama belum ada item aktif di sini, marquee Hasil Produksi Nyata di halaman utama otomatis menampilkan katalog bawaan Nala Media.
            </p>
            {items.length === 0 && (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-cmyk-magenta transition-colors cursor-pointer"
              >
                <LucideIcon name="Plus" size={14} />
                <span>Tambah Portofolio Pertama</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredItems.map((item, idx) => {
              const safeImg = sanitizeHttpUrl(item.image_url);
              const cleanCategory =
                stripPortfolioPrefix(item.category_badge) || "Portofolio";
              const isFiltering = search.trim().length > 0;
              return (
                <div
                  key={item.id}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className="w-16 h-12 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                      {safeImg ? (
                        <img
                          src={safeImg}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <LucideIcon
                          name="Image"
                          size={18}
                          className="text-slate-400"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <h4 className="font-bold text-sm text-slate-900 truncate">
                          {item.title}
                        </h4>
                        <span className="text-xs font-mono font-semibold text-cmyk-magenta">
                          · {cleanCategory}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                        {item.short_description || "—"}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-1">
                        <span className="font-mono tabular-nums">
                          Urutan #{item.sort_order}
                        </span>
                        {item.spec_price_text && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-slate-700 truncate">
                              {item.spec_price_text}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
                    {!isFiltering && items.length > 1 && (
                      <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden bg-white">
                        <button
                          type="button"
                          disabled={idx === 0 || reorderingId !== null}
                          onClick={() => handleMoveOrder(item, -1)}
                          className="px-2 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-35 transition-colors cursor-pointer"
                          title="Geser ke atas"
                          aria-label={`Naikkan urutan ${item.title}`}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={
                            idx === items.length - 1 || reorderingId !== null
                          }
                          onClick={() => handleMoveOrder(item, 1)}
                          className="px-2 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 border-l border-slate-200 disabled:opacity-35 transition-colors cursor-pointer"
                          title="Geser ke bawah"
                          aria-label={`Turunkan urutan ${item.title}`}
                        >
                          ↓
                        </button>
                      </div>
                    )}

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
                          className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        aria-label={`Hapus ${item.title}`}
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
