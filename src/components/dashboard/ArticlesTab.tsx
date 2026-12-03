import { useState, useEffect, useRef, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import {
  formatArticleDate,
  sanitizeHttpUrl,
  slugifyText,
} from "../../lib/cms";
import type { AppRoute, LandingArticle } from "../../types";
import LucideIcon from "../LucideIcon";
import ArticleContentRenderer from "../ArticleContentRenderer";
import ImageUploadField from "./ImageUploadField";

interface ArticlesTabProps {
  onContentMutated?: () => void;
  onCountChange?: (count: number) => void;
  onNavigate?: (route: AppRoute, hash?: string, slug?: string | null) => void;
}

interface ArticleFormState {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_image_url: string;
  is_published: boolean;
  published_at: string | null;
}

const EMPTY_FORM: ArticleFormState = {
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  cover_image_url: "",
  is_published: false,
  published_at: null,
};

export default function ArticlesTab({
  onContentMutated,
  onCountChange,
  onNavigate,
}: ArticlesTabProps) {
  const [items, setItems] = useState<LandingArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">(
    "all"
  );
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [editorTab, setEditorTab] = useState<"write" | "preview">("write");
  const [form, setForm] = useState<ArticleFormState>({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const loadArticles = async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const { data, error } = await supabase
        .from("landing_articles")
        .select("*")
        .order("published_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });

      if (error) {
        setErrorMessage(`Gagal memuat daftar artikel: ${error.message}`);
      } else {
        const list = (data || []) as LandingArticle[];
        setItems(list);
        onCountChange?.(list.length);
      }
    } catch {
      setErrorMessage("Terjadi kesalahan jaringan saat memuat artikel.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadArticles();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setSlugManuallyEdited(false);
    setEditorTab("write");
    setForm({ ...EMPTY_FORM });
    setErrorMessage(null);
    setSuccessMessage(null);
    setEditorOpen(true);
  };

  const openEdit = (item: LandingArticle) => {
    setEditingId(item.id);
    setSlugManuallyEdited(true);
    setEditorTab("write");
    setForm({
      title: item.title || "",
      slug: item.slug || "",
      excerpt: item.excerpt || "",
      content: item.content || "",
      cover_image_url: item.cover_image_url || "",
      is_published: Boolean(item.is_published),
      published_at: item.published_at || null,
    });
    setErrorMessage(null);
    setSuccessMessage(null);
    setEditorOpen(true);
  };

  const handleTitleChange = (nextTitle: string) => {
    setForm((prev) => ({
      ...prev,
      title: nextTitle,
      slug: slugManuallyEdited ? prev.slug : slugifyText(nextTitle),
    }));
  };

  const insertSnippet = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      setForm((prev) => ({
        ...prev,
        content: prev.content ? `${prev.content}\n${snippet}` : snippet,
      }));
      return;
    }

    const start = el.selectionStart ?? form.content.length;
    const end = el.selectionEnd ?? form.content.length;
    const selected = form.content.slice(start, end);

    let inserted = snippet;
    if (snippet === "**teks**" && selected) {
      inserted = `**${selected}**`;
    } else if (snippet === "## Subjudul" && selected) {
      inserted = `## ${selected}`;
    }

    const nextContent =
      form.content.slice(0, start) + inserted + form.content.slice(end);
    setForm((prev) => ({ ...prev, content: nextContent }));

    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + inserted.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    const title = form.title.trim();
    const cleanSlug = slugifyText(form.slug.trim() || title);
    const excerpt = form.excerpt.trim();
    const content = form.content.trim();

    if (!title) {
      setErrorMessage("Judul artikel wajib diisi.");
      return;
    }
    if (!cleanSlug) {
      setErrorMessage("Slug URL tidak valid. Gunakan huruf, angka, atau tanda hubung.");
      return;
    }
    if (!content) {
      setErrorMessage("Isi artikel edukasi wajib diisi.");
      return;
    }

    const trimmedCover = form.cover_image_url.trim();
    if (trimmedCover && !sanitizeHttpUrl(trimmedCover)) {
      setErrorMessage("URL gambar sampul (cover_image_url) tidak valid.");
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    const publishedAtValue = form.is_published
      ? form.published_at || new Date().toISOString()
      : form.published_at;

    const payload = {
      title,
      slug: cleanSlug,
      excerpt,
      content,
      cover_image_url: trimmedCover,
      is_published: Boolean(form.is_published),
      published_at: publishedAtValue,
    };

    try {
      const { error } = editingId
        ? await supabase
            .from("landing_articles")
            .update(payload)
            .eq("id", editingId)
        : await supabase.from("landing_articles").insert(payload);

      if (error) {
        if (error.code === "23505") {
          setErrorMessage(
            `Slug "${cleanSlug}" sudah dipakai artikel lain. Silakan ubah slug agar unik.`
          );
        } else {
          setErrorMessage(`Gagal menyimpan artikel: ${error.message}`);
        }
      } else {
        setEditorOpen(false);
        setEditingId(null);
        setSuccessMessage(
          editingId
            ? "Artikel berhasil diperbarui."
            : "Artikel baru berhasil disimpan."
        );
        await loadArticles();
        onContentMutated?.();
      }
    } catch {
      setErrorMessage("Terjadi kesalahan koneksi saat menyimpan artikel.");
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublished = async (item: LandingArticle) => {
    if (!supabase) return;
    setErrorMessage(null);
    const nextPublished = !item.is_published;
    const nextPublishedAt =
      nextPublished && !item.published_at
        ? new Date().toISOString()
        : item.published_at;

    try {
      const { error } = await supabase
        .from("landing_articles")
        .update({
          is_published: nextPublished,
          published_at: nextPublishedAt,
        })
        .eq("id", item.id);

      if (error) {
        setErrorMessage(`Gagal mengubah status terbit: ${error.message}`);
      } else {
        setItems((prev) =>
          prev.map((row) =>
            row.id === item.id
              ? {
                  ...row,
                  is_published: nextPublished,
                  published_at: nextPublishedAt,
                }
              : row
          )
        );
        onContentMutated?.();
      }
    } catch {
      setErrorMessage("Gagal menghubungi server saat mengubah status artikel.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!supabase) return;
    setDeletingId(id);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const { error } = await supabase
        .from("landing_articles")
        .delete()
        .eq("id", id);

      if (error) {
        setErrorMessage(`Gagal menghapus artikel: ${error.message}`);
      } else {
        setConfirmDeleteId(null);
        setSuccessMessage("Artikel berhasil dihapus.");
        await loadArticles();
        onContentMutated?.();
      }
    } catch {
      setErrorMessage("Terjadi gangguan koneksi saat menghapus artikel.");
    } finally {
      setDeletingId(null);
    }
  };

  const filteredItems = items.filter((item) => {
    if (statusFilter === "published" && !item.is_published) return false;
    if (statusFilter === "draft" && item.is_published) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.slug.toLowerCase().includes(q) ||
      (item.excerpt || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul atau slug artikel..."
              className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
            />
            <LucideIcon
              name="Search"
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>

          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start">
            {(
              [
                { id: "all", label: "Semua" },
                { id: "published", label: "Published" },
                { id: "draft", label: "Draft" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === tab.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold text-white bg-cmyk-magenta hover:bg-cmyk-magenta-hover transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <LucideIcon name="Plus" size={15} />
          <span>Tulis Artikel Baru</span>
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

      {/* Lightweight Blog Editor */}
      {editorOpen && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-display font-bold text-base text-slate-900">
                {editingId ? "Edit Artikel Edukasi" : "Tulis Artikel Edukasi Baru"}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Bagikan tips cetak, perbandingan bahan, atau info mesin terbaru untuk pelanggan Nala Media.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              aria-label="Tutup editor"
            >
              <LucideIcon name="X" size={18} />
            </button>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="art_title"
              className="block text-xs font-bold text-slate-700"
            >
              Judul Artikel (title) *
            </label>
            <input
              id="art_title"
              type="text"
              required
              value={form.title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="Perbedaan Bahan Flexi Cina, Korea, dan Jerman untuk Spanduk"
              className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="art_slug"
                className="block text-xs font-bold text-slate-700"
              >
                Slug URL (slug) *
              </label>
              <button
                type="button"
                onClick={() => {
                  setSlugManuallyEdited(false);
                  setForm((p) => ({ ...p, slug: slugifyText(p.title) }));
                }}
                className="text-[11px] font-bold text-cmyk-magenta hover:text-cmyk-magenta-hover cursor-pointer"
              >
                Generate otomatis dari judul
              </button>
            </div>
            <div className="flex items-center rounded-lg border border-slate-200 overflow-hidden focus-within:border-cmyk-magenta focus-within:ring-1 focus-within:ring-cmyk-magenta">
              <span className="bg-slate-50 px-3 py-2.5 text-xs font-mono text-slate-500 border-r border-slate-200 shrink-0">
                /artikel/
              </span>
              <input
                id="art_slug"
                type="text"
                required
                value={form.slug}
                onChange={(e) => {
                  setSlugManuallyEdited(true);
                  setForm((p) => ({ ...p, slug: e.target.value }));
                }}
                onBlur={() =>
                  setForm((p) => ({ ...p, slug: slugifyText(p.slug || p.title) }))
                }
                placeholder="perbedaan-bahan-flexi-cina-korea-jerman"
                className="flex-1 min-w-0 bg-white px-3 py-2.5 text-sm font-mono text-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="art_excerpt"
              className="block text-xs font-bold text-slate-700"
            >
              Ringkasan Singkat (excerpt)
            </label>
            <textarea
              id="art_excerpt"
              rows={2}
              value={form.excerpt}
              onChange={(e) =>
                setForm((p) => ({ ...p, excerpt: e.target.value }))
              }
              placeholder="Ringkasan 1–2 kalimat yang muncul di kartu artikel halaman utama dan daftar artikel..."
              className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
            />
          </div>

          <div className="pt-2 border-t border-slate-100">
            <ImageUploadField
              id="art_cover"
              label="Gambar Sampul (cover_image_url)"
              value={form.cover_image_url}
              onChange={(url) =>
                setForm((p) => ({ ...p, cover_image_url: url }))
              }
              folder="articles"
              previewAspect="video"
            />
          </div>

          {/* Content Editor + Preview */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="art_content"
                className="block text-xs font-bold text-slate-700"
              >
                Isi Artikel Edukasi (content) *
              </label>

              <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setEditorTab("write")}
                  className={`px-3 py-1 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                    editorTab === "write"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Tulis
                </button>
                <button
                  type="button"
                  onClick={() => setEditorTab("preview")}
                  className={`px-3 py-1 text-xs font-bold rounded-md transition-colors cursor-pointer ${
                    editorTab === "preview"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  Pratinjau
                </button>
              </div>
            </div>

            {editorTab === "write" ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-1.5 pb-1">
                  <button
                    type="button"
                    onClick={() => insertSnippet("\n## Subjudul\n")}
                    className="px-2.5 py-1 rounded-md text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                  >
                    + Subjudul (##)
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet("**teks**")}
                    className="px-2.5 py-1 rounded-md text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                  >
                    Tebal (**)
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet("\n- Poin pertama\n- Poin kedua\n")}
                    className="px-2.5 py-1 rounded-md text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                  >
                    + Daftar Poin
                  </button>
                  <button
                    type="button"
                    onClick={() => insertSnippet("\n1. Langkah pertama\n2. Langkah kedua\n")}
                    className="px-2.5 py-1 rounded-md text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                  >
                    + Daftar Nomor
                  </button>
                </div>

                <textarea
                  ref={textareaRef}
                  id="art_content"
                  rows={12}
                  required
                  value={form.content}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, content: e.target.value }))
                  }
                  placeholder={`Tulis paragraf edukasi di sini...\n\n## Subjudul Bagian\nGunakan baris kosong antar paragraf, **teks tebal**, serta tanda - atau 1. untuk daftar rapi.`}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-3 text-sm text-slate-900 leading-relaxed font-sans focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                />
                <p className="text-[11px] text-slate-400">
                  Mendukung paragraf rapi (pisahkan dengan baris kosong), subjudul (##), daftar poin (-), daftar nomor (1.), dan penebalan (**teks**).
                </p>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-lg p-5 bg-slate-50/50 min-h-[260px]">
                <ArticleContentRenderer content={form.content} />
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
            <label className="inline-flex items-center gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(e) =>
                  setForm((p) => ({ ...p, is_published: e.target.checked }))
                }
                className="w-4 h-4 accent-cmyk-magenta rounded"
              />
              <div>
                <span className="text-sm font-bold text-slate-800 block">
                  {form.is_published
                    ? "Status: Published (Terbit Publik)"
                    : "Status: Draft (Belum Terbit)"}
                </span>
                <span className="text-[11px] text-slate-500">
                  Hanya artikel Published yang tampil di halaman utama dan rute /artikel.
                </span>
              </div>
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
                <span>
                  {saving
                    ? "Menyimpan..."
                    : form.is_published
                    ? "Simpan & Terbitkan"
                    : "Simpan Draft"}
                </span>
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
              name="Newspaper"
              size={36}
              className="mx-auto text-slate-300"
            />
            <p className="text-sm font-semibold text-slate-700">
              {items.length === 0
                ? "Belum ada artikel edukasi di Supabase."
                : "Tidak ada artikel yang sesuai dengan filter saat ini."}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Mulai tulis panduan memilih bahan cetak, perawatan hasil sablon, atau kabar mesin produksi terbaru.
            </p>
            {items.length === 0 && (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-cmyk-magenta transition-colors cursor-pointer"
              >
                <LucideIcon name="Plus" size={14} />
                <span>Tulis Artikel Pertama</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredItems.map((item) => {
              const safeCover = sanitizeHttpUrl(item.cover_image_url);
              return (
                <div
                  key={item.id}
                  className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className="w-20 h-14 rounded-lg border border-slate-200 bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center">
                      {safeCover ? (
                        <img
                          src={safeCover}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <LucideIcon
                          name="BookOpen"
                          size={18}
                          className="text-slate-400"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h4 className="font-bold text-sm text-slate-900 line-clamp-1">
                        {item.title}
                      </h4>
                      <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                        {item.excerpt || "Tanpa ringkasan"}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-1">
                        <span className="font-mono text-slate-600 truncate max-w-[240px]">
                          /artikel/{item.slug}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {item.is_published
                            ? `Terbit ${formatArticleDate(item.published_at)}`
                            : "Draft tersimpan"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleTogglePublished(item)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                        item.is_published
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                          : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                      }`}
                    >
                      {item.is_published ? "Published" : "Draft"}
                    </button>

                    {item.is_published && onNavigate && (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate("article-detail", undefined, item.slug)
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-cmyk-magenta bg-white border border-slate-200 transition-colors cursor-pointer"
                        title="Lihat artikel publik"
                      >
                        <LucideIcon name="ExternalLink" size={13} />
                        <span>Baca</span>
                      </button>
                    )}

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
                        aria-label={`Hapus artikel ${item.title}`}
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
