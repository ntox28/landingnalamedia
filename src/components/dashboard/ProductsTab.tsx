import { useState, useEffect, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import { isPortfolioProductRow, sanitizeHttpUrl } from "../../lib/cms";
import type { LandingProduct } from "../../types";
import LucideIcon from "../LucideIcon";
import ImageUploadField from "./ImageUploadField";

interface ProductsTabProps {
  onContentMutated?: () => void;
  onCountChange?: (count: number) => void;
}

interface ProductFormState {
  title: string;
  category_badge: string;
  short_description: string;
  spec_price_text: string;
  image_url: string;
  sort_order: number;
  is_active: boolean;
}

const EMPTY_FORM: ProductFormState = {
  title: "",
  category_badge: "",
  short_description: "",
  spec_price_text: "",
  image_url: "",
  sort_order: 1,
  is_active: true,
};

export default function ProductsTab({
  onContentMutated,
  onCountChange,
}: ProductsTabProps) {
  const [items, setItems] = useState<LandingProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadProducts = async () => {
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
        setErrorMessage(`Gagal memuat daftar produk: ${error.message}`);
      } else {
        const list = ((data || []) as LandingProduct[]).filter(
          (row) => !isPortfolioProductRow(row)
        );
        setItems(list);
        onCountChange?.(list.length);
      }
    } catch {
      setErrorMessage("Terjadi kesalahan jaringan saat memuat produk.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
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
      category_badge: item.category_badge || "",
      short_description: item.short_description || "",
      spec_price_text: item.spec_price_text || "",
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
      setErrorMessage("Nama produk / layanan wajib diisi.");
      return;
    }

    if (isPortfolioProductRow({ category_badge: form.category_badge })) {
      setErrorMessage(
        'Prefiks "PORTFOLIO:" khusus dipakai di tab Katalog Portofolio.'
      );
      return;
    }

    const trimmedImg = form.image_url.trim();
    if (trimmedImg && !sanitizeHttpUrl(trimmedImg)) {
      setErrorMessage("URL gambar produk tidak valid.");
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const payload = {
      title,
      category_badge: form.category_badge.trim(),
      short_description: form.short_description.trim(),
      spec_price_text: form.spec_price_text.trim(),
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
        setErrorMessage(`Gagal menyimpan produk: ${error.message}`);
      } else {
        setEditorOpen(false);
        setEditingId(null);
        setSuccessMessage(
          editingId
            ? "Produk / layanan berhasil diperbarui."
            : "Produk / layanan baru berhasil ditambahkan."
        );
        await loadProducts();
        onContentMutated?.();
      }
    } catch {
      setErrorMessage("Terjadi kesalahan koneksi saat menyimpan produk.");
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
        setErrorMessage(`Gagal menghapus produk: ${error.message}`);
      } else {
        setConfirmDeleteId(null);
        setSuccessMessage("Produk / layanan berhasil dihapus.");
        await loadProducts();
        onContentMutated?.();
      }
    } catch {
      setErrorMessage("Terjadi gangguan koneksi saat menghapus produk.");
    } finally {
      setDeletingId(null);
    }
  };

  const filteredItems = items.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      (item.category_badge || "").toLowerCase().includes(q) ||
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
            placeholder="Cari produk atau kategori..."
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
          <span>Tambah Produk</span>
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
              {editingId ? "Edit Produk / Layanan" : "Tambah Produk / Layanan Baru"}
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
                htmlFor="prod_title"
                className="block text-xs font-bold text-slate-700"
              >
                Judul Produk / Layanan *
              </label>
              <input
                id="prod_title"
                type="text"
                required
                value={form.title}
                onChange={(e) =>
                  setForm((p) => ({ ...p, title: e.target.value }))
                }
                placeholder="Banner & Spanduk Outdoor"
                className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="prod_category"
                className="block text-xs font-bold text-slate-700"
              >
                Label Kategori (category_badge)
              </label>
              <input
                id="prod_category"
                type="text"
                value={form.category_badge}
                onChange={(e) =>
                  setForm((p) => ({ ...p, category_badge: e.target.value }))
                }
                placeholder="Outdoor · Kilat"
                className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="prod_desc"
              className="block text-xs font-bold text-slate-700"
            >
              Deskripsi Singkat (short_description)
            </label>
            <textarea
              id="prod_desc"
              rows={3}
              value={form.short_description}
              onChange={(e) =>
                setForm((p) => ({ ...p, short_description: e.target.value }))
              }
              placeholder="Cetak spanduk, baliho, X-Banner, dan Roll-Up Banner dengan bahan Flexi tebal..."
              className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-1.5">
              <label
                htmlFor="prod_spec"
                className="block text-xs font-bold text-slate-700"
              >
                Spesifikasi / Info Harga (spec_price_text)
              </label>
              <input
                id="prod_spec"
                type="text"
                value={form.spec_price_text}
                onChange={(e) =>
                  setForm((p) => ({ ...p, spec_price_text: e.target.value }))
                }
                placeholder="Flexi 280g–440g · Mulai Rp 18.000/m²"
                className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="prod_order"
                className="block text-xs font-bold text-slate-700"
              >
                Urutan Tampil (sort_order)
              </label>
              <input
                id="prod_order"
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
              id="prod_image_url"
              label="Gambar Produk (image_url)"
              value={form.image_url}
              onChange={(url) => setForm((p) => ({ ...p, image_url: url }))}
              folder="products"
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
                <span>{saving ? "Menyimpan..." : "Simpan Produk"}</span>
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
              name="Package"
              size={36}
              className="mx-auto text-slate-300"
            />
            <p className="text-sm font-semibold text-slate-700">
              {items.length === 0
                ? "Belum ada produk tersimpan di Supabase."
                : "Tidak ada produk yang cocok dengan pencarian."}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Selama tabel kosong, halaman utama otomatis menampilkan katalog layanan bawaan Nala Media.
            </p>
            {items.length === 0 && (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-cmyk-magenta transition-colors cursor-pointer"
              >
                <LucideIcon name="Plus" size={14} />
                <span>Tambah Produk Pertama</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredItems.map((item) => {
              const safeImg = sanitizeHttpUrl(item.image_url);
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
                          name="Printer"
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
                        {item.category_badge && (
                          <span className="text-xs text-slate-500">
                            · {item.category_badge}
                          </span>
                        )}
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
                            <span className="font-semibold text-slate-700">
                              {item.spec_price_text}
                            </span>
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
