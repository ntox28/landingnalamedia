import { useState, useEffect, type MouseEvent } from "react";
import type {
  AppRoute,
  LandingArticle,
  LandingSiteSettings,
} from "../types";
import {
  buildWhatsAppUrl,
  estimateReadMinutes,
  fetchPublishedArticleBySlug,
  formatArticleDate,
  formatWhatsAppDisplay,
  sanitizeHttpUrl,
} from "../lib/cms";
import LucideIcon from "./LucideIcon";
import ArticleContentRenderer from "./ArticleContentRenderer";

interface ArticleDetailPageProps {
  slug: string;
  siteSettings: LandingSiteSettings;
  onNavigate: (route: AppRoute, hash?: string, slug?: string | null) => void;
}

export default function ArticleDetailPage({
  slug,
  siteSettings,
  onNavigate,
}: ArticleDetailPageProps) {
  const [article, setArticle] = useState<LandingArticle | null>(null);
  const [related, setRelated] = useState<LandingArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [coverFailed, setCoverFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setCoverFailed(false);

    fetchPublishedArticleBySlug(slug).then(({ article: found, related: rel }) => {
      if (!active) return;
      setArticle(found);
      setRelated(rel);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [slug]);

  const handleOpenRelated = (
    e: MouseEvent<HTMLAnchorElement>,
    targetSlug: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onNavigate("article-detail", undefined, targetSlug);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white pt-28 pb-24">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6 animate-pulse">
          <div className="h-4 w-40 bg-slate-200 rounded"></div>
          <div className="h-10 w-full bg-slate-200 rounded-lg"></div>
          <div className="h-5 w-2/3 bg-slate-100 rounded"></div>
          <div className="aspect-16/9 w-full bg-slate-200 rounded-2xl"></div>
          <div className="space-y-3 pt-4">
            <div className="h-4 w-full bg-slate-100 rounded"></div>
            <div className="h-4 w-11/12 bg-slate-100 rounded"></div>
            <div className="h-4 w-4/5 bg-slate-100 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="min-h-screen bg-slate-50 pt-32 pb-24 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <LucideIcon name="BookOpen" size={24} />
          </div>
          <h1 className="font-display font-bold text-xl text-slate-900">
            Artikel Tidak Ditemukan
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Artikel yang Anda cari mungkin telah dipindahkan atau belum diterbitkan.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate("articles")}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-cmyk-magenta transition-colors cursor-pointer"
            >
              <LucideIcon name="ArrowLeft" size={14} />
              <span>Lihat Semua Artikel</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate("home")}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <span>Ke Beranda</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const safeCover = sanitizeHttpUrl(article.cover_image_url);
  const readMinutes = estimateReadMinutes(article.content || "");
  const waConsultationUrl = buildWhatsAppUrl(
    siteSettings.whatsapp_number,
    `Halo Nala Media, saya baru saja membaca artikel "${article.title}" di website dan ingin konsultasi atau order cetak. Bisa dibantu?`
  );

  return (
    <div className="min-h-screen bg-white pt-28 pb-24">
      <article className="max-w-3xl mx-auto px-4 sm:px-6">
        {/* Back button & Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8 pb-5 border-b border-slate-100">
          <button
            type="button"
            onClick={() => onNavigate("articles")}
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-cmyk-magenta transition-colors cursor-pointer"
            id="article-back-btn"
          >
            <LucideIcon name="ArrowLeft" size={15} />
            <span>Kembali ke Daftar Artikel</span>
          </button>

          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs text-slate-400"
          >
            <button
              type="button"
              onClick={() => onNavigate("home")}
              className="hover:text-slate-700 transition-colors cursor-pointer"
            >
              Beranda
            </button>
            <span aria-hidden="true">/</span>
            <button
              type="button"
              onClick={() => onNavigate("articles")}
              className="hover:text-slate-700 transition-colors cursor-pointer"
            >
              Artikel
            </button>
          </nav>
        </div>

        {/* Article Header */}
        <header className="space-y-4 mb-8">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-cmyk-magenta">
              Edukasi Cetak
            </span>
            <span aria-hidden="true">·</span>
            <time dateTime={article.published_at || undefined}>
              {formatArticleDate(article.published_at)}
            </time>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{readMinutes} menit baca</span>
          </div>

          <h1 className="font-display font-black text-3xl sm:text-4xl text-slate-900 tracking-tight leading-[1.18] text-balance">
            {article.title}
          </h1>

          {article.excerpt && (
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
              {article.excerpt}
            </p>
          )}
        </header>

        {/* Cover Image */}
        {safeCover && !coverFailed ? (
          <figure className="mb-10 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 aspect-16/9">
            <img
              src={safeCover}
              alt={article.title}
              referrerPolicy="no-referrer"
              onError={() => setCoverFailed(true)}
              className="w-full h-full object-cover"
            />
          </figure>
        ) : (
          <div className="mb-10 rounded-2xl overflow-hidden bg-slate-900 aspect-16/9 flex flex-col items-center justify-center p-8 text-center relative">
            <div className="absolute top-0 left-0 right-0 h-1.5 flex">
              <div className="w-1/4 bg-cmyk-cyan"></div>
              <div className="w-1/4 bg-cmyk-magenta"></div>
              <div className="w-1/4 bg-cmyk-yellow"></div>
              <div className="w-1/4 bg-slate-700"></div>
            </div>
            <LucideIcon
              name="BookOpen"
              size={36}
              className="text-cmyk-cyan mb-3"
            />
            <p className="font-display font-bold text-lg text-white max-w-md text-balance">
              {article.title}
            </p>
          </div>
        )}

        {/* Readable Article Body */}
        <div className="pb-12 border-b border-slate-200">
          <ArticleContentRenderer content={article.content} />
        </div>

        {/* WhatsApp Consultation / Order Box */}
        <section
          aria-label="Konsultasi Cetak via WhatsApp"
          className="mt-10 rounded-2xl bg-slate-900 text-white p-7 sm:p-9 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-1 flex">
            <div className="w-1/4 bg-cmyk-cyan"></div>
            <div className="w-1/4 bg-cmyk-magenta"></div>
            <div className="w-1/4 bg-cmyk-yellow"></div>
            <div className="w-1/4 bg-slate-700"></div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-lg">
              <p className="text-xs font-mono font-bold text-cmyk-cyan uppercase tracking-wider">
                Konsultasi Bahan &amp; Order Kilat
              </p>
              <h2 className="font-display font-bold text-xl sm:text-2xl text-white leading-snug text-balance">
                Butuh Bantuan Memilih Bahan atau Ingin Langsung Cetak?
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Tim CS Nala Media siap merekomendasikan jenis bahan, estimasi harga, dan cek file desain Anda secara gratis via WhatsApp ({formatWhatsAppDisplay(siteSettings.whatsapp_number)}).
              </p>
            </div>

            <a
              href={waConsultationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl text-sm font-bold text-white bg-emerald-500 hover:bg-emerald-600 transition-colors shadow-lg whitespace-nowrap shrink-0"
              id="article-detail-wa-cta"
            >
              <svg
                className="w-5 h-5 fill-current"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.458 5.706 1.458h.008c6.56 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413" />
              </svg>
              <span>Konsultasi via WhatsApp</span>
            </a>
          </div>
        </section>

        {/* Related Articles */}
        {related.length > 0 && (
          <section className="mt-14 pt-10 border-t border-slate-200">
            <div className="flex items-center justify-between gap-4 mb-6">
              <h2 className="font-display font-bold text-xl text-slate-900">
                Artikel Edukasi Lainnya
              </h2>
              <button
                type="button"
                onClick={() => onNavigate("articles")}
                className="text-xs font-bold text-cmyk-magenta hover:text-cmyk-magenta-hover transition-colors cursor-pointer whitespace-nowrap"
              >
                Lihat Semua →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {related.slice(0, 2).map((rel) => (
                <a
                  key={rel.id}
                  href={`/artikel/${encodeURIComponent(rel.slug)}`}
                  onClick={(e) => handleOpenRelated(e, rel.slug)}
                  className="group block p-5 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="text-xs text-slate-500 mb-1.5">
                    {formatArticleDate(rel.published_at)}
                  </div>
                  <h3 className="font-display font-bold text-base text-slate-900 group-hover:text-cmyk-magenta transition-colors line-clamp-2">
                    {rel.title}
                  </h3>
                  <p className="mt-2 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {rel.excerpt}
                  </p>
                </a>
              ))}
            </div>
          </section>
        )}
      </article>
    </div>
  );
}
