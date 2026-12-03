import { useState, useEffect, type MouseEvent } from "react";
import type { AppRoute, LandingArticle } from "../types";
import {
  estimateReadMinutes,
  fetchAllPublishedArticles,
  formatArticleDate,
  sanitizeHttpUrl,
} from "../lib/cms";
import LucideIcon from "./LucideIcon";

interface ArticlesListPageProps {
  onNavigate: (route: AppRoute, hash?: string, slug?: string | null) => void;
}

function ArticleCoverCard({ src, title }: { src: string; title: string }) {
  const [failed, setFailed] = useState(false);
  const safeUrl = sanitizeHttpUrl(src);

  if (!safeUrl || failed) {
    return (
      <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center p-6 text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 flex">
          <div className="w-1/4 bg-cmyk-cyan"></div>
          <div className="w-1/4 bg-cmyk-magenta"></div>
          <div className="w-1/4 bg-cmyk-yellow"></div>
          <div className="w-1/4 bg-slate-700"></div>
        </div>
        <LucideIcon name="BookOpen" size={30} className="text-cmyk-cyan mb-2.5" />
        <span className="text-xs font-bold text-slate-300 line-clamp-2 max-w-[220px]">
          {title}
        </span>
      </div>
    );
  }

  return (
    <img
      src={safeUrl}
      alt={title}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
    />
  );
}

export default function ArticlesListPage({
  onNavigate,
}: ArticlesListPageProps) {
  const [articles, setArticles] = useState<LandingArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchAllPublishedArticles().then(({ articles: fetched }) => {
      if (!active) return;
      setArticles(fetched);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const filtered = articles.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      (item.excerpt || "").toLowerCase().includes(q) ||
      (item.content || "").toLowerCase().includes(q)
    );
  });

  const handleOpenArticle = (
    e: MouseEvent<HTMLAnchorElement>,
    slug: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate("article-detail", undefined, slug);
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-28 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Breadcrumb + Header */}
        <div className="mb-12 space-y-6">
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-cmyk-magenta transition-colors cursor-pointer"
          >
            <LucideIcon name="ArrowLeft" size={14} />
            <span>Kembali ke Beranda</span>
          </button>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-bold text-cmyk-magenta tracking-[0.2em] uppercase font-mono mb-3">
                Edukasi &amp; Panduan Cetak
              </p>
              <h1 className="font-display font-black text-3xl sm:text-4xl lg:text-5xl text-slate-900 tracking-tight leading-tight text-balance">
                Artikel &amp; Tips Percetakan Nala Media
              </h1>
              <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
                Kumpulan panduan praktis memilih bahan digital printing, tips menyiapkan desain siap cetak, dan informasi teknologi mesin produksi terbaru.
              </p>
            </div>

            {/* Search Filter */}
            <div className="w-full lg:w-80 relative shrink-0">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari artikel (cth: Flexi, Stiker)..."
                className="w-full bg-white text-slate-800 text-sm px-4 py-3 pl-10 rounded-xl border border-slate-200 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                id="articles-search-input"
              />
              <LucideIcon
                name="Search"
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  aria-label="Hapus pencarian"
                >
                  <LucideIcon name="X" size={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Articles Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden animate-pulse"
              >
                <div className="aspect-16/10 bg-slate-200"></div>
                <div className="p-6 space-y-3">
                  <div className="h-3 w-28 bg-slate-200 rounded"></div>
                  <div className="h-5 w-full bg-slate-200 rounded"></div>
                  <div className="h-4 w-5/6 bg-slate-100 rounded"></div>
                  <div className="h-4 w-2/3 bg-slate-100 rounded"></div>
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-14 text-center space-y-3">
            <LucideIcon
              name="BookOpen"
              size={40}
              className="mx-auto text-slate-300"
            />
            <h2 className="font-display font-bold text-lg text-slate-900">
              Artikel Tidak Ditemukan
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Tidak ada artikel yang cocok dengan kata kunci "{searchQuery}". Coba kata kunci lain atau lihat seluruh panduan kami.
            </p>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-cmyk-magenta transition-colors cursor-pointer"
              >
                Tampilkan Semua Artikel
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filtered.map((article) => {
              const readMinutes = estimateReadMinutes(article.content || "");
              const articleHref = `/artikel/${encodeURIComponent(article.slug)}`;

              return (
                <article
                  key={article.id}
                  className="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col justify-between transition-all duration-300 hover:border-slate-300 hover:shadow-lg"
                >
                  <div>
                    <a
                      href={articleHref}
                      onClick={(e) => handleOpenArticle(e, article.slug)}
                      className="block relative aspect-16/10 bg-slate-100 overflow-hidden"
                    >
                      <ArticleCoverCard
                        src={article.cover_image_url}
                        title={article.title}
                      />
                    </a>

                    <div className="p-6 pb-4">
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
                        <time dateTime={article.published_at || undefined}>
                          {formatArticleDate(article.published_at)}
                        </time>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {readMinutes} menit baca
                        </span>
                      </div>

                      <h2 className="font-display font-bold text-lg text-slate-900 leading-snug tracking-tight group-hover:text-cmyk-magenta transition-colors line-clamp-2">
                        <a
                          href={articleHref}
                          onClick={(e) => handleOpenArticle(e, article.slug)}
                        >
                          {article.title}
                        </a>
                      </h2>

                      <p className="mt-3 text-sm text-slate-600 leading-relaxed line-clamp-3">
                        {article.excerpt}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 pb-6 pt-3">
                    <div className="pt-4 border-t border-slate-100">
                      <a
                        href={articleHref}
                        onClick={(e) => handleOpenArticle(e, article.slug)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-cmyk-magenta hover:text-cmyk-magenta-hover transition-colors whitespace-nowrap"
                      >
                        <span>Baca Selengkapnya</span>
                        <LucideIcon
                          name="ChevronRight"
                          size={14}
                          className="transition-transform duration-200 group-hover:translate-x-0.5"
                        />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
