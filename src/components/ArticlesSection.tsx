import { useState, type MouseEvent } from "react";
import type { AppRoute, LandingArticle } from "../types";
import {
  estimateReadMinutes,
  formatArticleDate,
  sanitizeHttpUrl,
} from "../lib/cms";
import LucideIcon from "./LucideIcon";

interface ArticlesSectionProps {
  articles: LandingArticle[];
  onNavigate: (route: AppRoute, hash?: string, slug?: string | null) => void;
}

function ArticleCoverThumbnail({
  src,
  title,
}: {
  src: string;
  title: string;
}) {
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

export default function ArticlesSection({
  articles,
  onNavigate,
}: ArticlesSectionProps) {
  const latestThree = articles.slice(0, 3);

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

  const handleOpenAll = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate("articles");
  };

  if (latestThree.length === 0) {
    return null;
  }

  return (
    <section
      id="artikel"
      className="py-24 bg-white border-t border-slate-100 relative"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="max-w-2xl text-left">
            <h2 className="text-xs font-bold text-cmyk-magenta tracking-[0.2em] uppercase font-mono mb-3">
              Edukasi &amp; Panduan Cetak
            </h2>
            <p className="font-display font-black text-3xl sm:text-4xl text-slate-900 tracking-tight leading-tight text-balance">
              Artikel Terbaru Seputar Bahan &amp; Tips Percetakan
            </p>
            <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
              Pelajari perbandingan bahan banner, stiker kemasan, hingga cara menyiapkan file desain CMYK agar hasil cetak selalu maksimal.
            </p>
          </div>

          <a
            href="/artikel"
            onClick={handleOpenAll}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-xs font-bold text-slate-900 bg-slate-100 hover:bg-cmyk-magenta hover:text-white transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
            id="home-articles-view-all"
          >
            <span>Lihat Semua Artikel</span>
            <LucideIcon name="ArrowRight" size={14} />
          </a>
        </div>

        {/* 3 Latest Articles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-7 lg:gap-8">
          {latestThree.map((article) => {
            const readMinutes = estimateReadMinutes(article.content || "");
            const articleHref = `/artikel/${encodeURIComponent(article.slug)}`;

            return (
              <article
                key={article.id}
                className="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col justify-between transition-all duration-300 hover:border-slate-300 hover:shadow-lg"
                id={`home-article-card-${article.slug}`}
              >
                <div>
                  <a
                    href={articleHref}
                    onClick={(e) => handleOpenArticle(e, article.slug)}
                    className="block relative aspect-16/10 bg-slate-100 overflow-hidden"
                  >
                    <ArticleCoverThumbnail
                      src={article.cover_image_url}
                      title={article.title}
                    />
                  </a>

                  <div className="p-6 pb-4">
                    {/* Clean Unboxed Metadata */}
                    <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
                      <time dateTime={article.published_at || undefined}>
                        {formatArticleDate(article.published_at)}
                      </time>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {readMinutes} menit baca
                      </span>
                    </div>

                    <h3 className="font-display font-bold text-lg text-slate-900 leading-snug tracking-tight group-hover:text-cmyk-magenta transition-colors line-clamp-2">
                      <a
                        href={articleHref}
                        onClick={(e) => handleOpenArticle(e, article.slug)}
                      >
                        {article.title}
                      </a>
                    </h3>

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
      </div>
    </section>
  );
}
