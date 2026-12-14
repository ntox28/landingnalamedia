import React, { useState, useEffect } from "react";
import { PORTFOLIO_ITEMS, SERVICES } from "../data";
import type { LandingProduct } from "../types";
import {
  buildWhatsAppUrl,
  DEFAULT_SITE_SETTINGS,
  isPortfolioProductRow,
  sanitizeHttpUrl,
  stripPortfolioPrefix,
  stripProductOrderConfig,
} from "../lib/cms";
import LucideIcon from "./LucideIcon";

interface ServicesProps {
  products?: LandingProduct[] | null;
  portfolioItems?: LandingProduct[] | null;
  whatsappNumber?: string;
  onOpenBriefBuilder?: () => void;
  onSelectProductForOrder?: (productId: string) => void;
}

interface DisplayPortfolioItem {
  id: string;
  title: string;
  category: string;
  image: string;
  description: string;
  specNote?: string;
}

export default function Services({
  products = null,
  portfolioItems = null,
  whatsappNumber = DEFAULT_SITE_SETTINGS.whatsapp_number,
  onOpenBriefBuilder,
  onSelectProductForOrder,
}: ServicesProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [brokenPortfolioImages, setBrokenPortfolioImages] = useState<
    Record<string, boolean>
  >({});
  const [selectedPortfolioIndex, setSelectedPortfolioIndex] = useState<
    number | null
  >(null);

  // Pastikan item berprefiks PORTFOLIO: tidak pernah tercampur di grid Produk/Layanan
  const cleanCmsProducts = (products || []).filter(
    (item) => !isPortfolioProductRow(item)
  );
  const hasCmsProducts = cleanCmsProducts.length > 0;

  // Ambil item Katalog Portofolio aktif dari CMS; fallback aman ke PORTFOLIO_ITEMS bawaan bila kosong
  const cmsPortfolioList: DisplayPortfolioItem[] = (portfolioItems || [])
    .filter((item) => item.is_active && isPortfolioProductRow(item))
    .map((item) => ({
      id: item.id,
      title: item.title,
      category: stripPortfolioPrefix(item.category_badge) || "Portofolio",
      image: sanitizeHttpUrl(item.image_url),
      description:
        item.short_description ||
        "Hasil produksi cetak berkualitas tinggi Nala Media Digital Printing Karanganyar.",
      specNote: item.spec_price_text || "",
    }));

  const displayPortfolioItems: DisplayPortfolioItem[] =
    cmsPortfolioList.length > 0 ? cmsPortfolioList : PORTFOLIO_ITEMS;

  const filteredCmsProducts = cleanCmsProducts.filter((item) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      (item.category_badge || "").toLowerCase().includes(q) ||
      stripProductOrderConfig(item.short_description).toLowerCase().includes(q) ||
      (item.spec_price_text || "").toLowerCase().includes(q)
    );
  });

  const filteredFallbackServices = SERVICES.filter(
    (service) =>
      service.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      service.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getWaLinkForService = (title: string) =>
    buildWhatsAppUrl(
      whatsappNumber,
      `Halo Nala Media, saya ingin bertanya mengenai estimasi harga, bahan, dan lama pengerjaan untuk produk cetak "${title}". Bisa diinfokan?`
    );

  const getWaLinkForPortfolio = (title: string, specNote?: string) =>
    buildWhatsAppUrl(
      whatsappNumber,
      specNote
        ? `Halo Nala Media, saya melihat portofolio "${title}" (${specNote}) di website Anda dan ingin menanyakan estimasi harga serta bahan untuk produk sejenis. Bisa dibantu?`
        : `Halo Nala Media, saya melihat portofolio "${title}" di website Anda dan ingin menanyakan estimasi harga serta bahan untuk produk sejenis. Bisa dibantu?`
    );

  const sampleWaLink = buildWhatsAppUrl(
    whatsappNumber,
    "Halo Nala Media, saya ingin minta info mengenai sample bahan cetak dan pricelist terbaru."
  );

  const isEmptyResult = hasCmsProducts
    ? filteredCmsProducts.length === 0
    : filteredFallbackServices.length === 0;

  const selectedPortfolioItem =
    selectedPortfolioIndex !== null
      ? displayPortfolioItems[selectedPortfolioIndex] || null
      : null;

  const openLightbox = (index: number) => {
    setSelectedPortfolioIndex(index);
  };

  const closeLightbox = () => {
    setSelectedPortfolioIndex(null);
  };

  const showNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (displayPortfolioItems.length <= 1) return;
    setSelectedPortfolioIndex((prev) =>
      prev !== null ? (prev + 1) % displayPortfolioItems.length : null
    );
  };

  const showPrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (displayPortfolioItems.length <= 1) return;
    setSelectedPortfolioIndex((prev) =>
      prev !== null
        ? (prev - 1 + displayPortfolioItems.length) %
          displayPortfolioItems.length
        : null
    );
  };

  useEffect(() => {
    if (
      selectedPortfolioIndex !== null &&
      selectedPortfolioIndex >= displayPortfolioItems.length
    ) {
      setSelectedPortfolioIndex(null);
    }
  }, [selectedPortfolioIndex, displayPortfolioItems.length]);

  useEffect(() => {
    if (selectedPortfolioIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedPortfolioIndex(null);
      } else if (e.key === "ArrowRight" && displayPortfolioItems.length > 1) {
        setSelectedPortfolioIndex((prev) =>
          prev !== null ? (prev + 1) % displayPortfolioItems.length : null
        );
      } else if (e.key === "ArrowLeft" && displayPortfolioItems.length > 1) {
        setSelectedPortfolioIndex((prev) =>
          prev !== null
            ? (prev - 1 + displayPortfolioItems.length) %
              displayPortfolioItems.length
            : null
        );
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedPortfolioIndex, displayPortfolioItems.length]);

  const renderPortfolioTrack = (groupKey: string) => (
    <div className="flex items-stretch gap-3 pr-3 shrink-0" aria-hidden={groupKey === "dup"}>
      {displayPortfolioItems.map((item, idx) => {
        const isImgBroken = Boolean(
          !item.image || brokenPortfolioImages[item.id]
        );
        return (
          <button
            key={`${groupKey}-${item.id}`}
            type="button"
            tabIndex={groupKey === "dup" ? -1 : 0}
            onClick={() => openLightbox(idx)}
            className="group w-40 sm:w-44 shrink-0 text-left bg-white rounded-xl overflow-hidden border border-slate-200/80 hover:border-cmyk-magenta/50 shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cmyk-magenta"
            id={groupKey === "main" ? `portfolio-card-${item.id}` : undefined}
          >
            <div className="relative h-24 w-full bg-slate-200 overflow-hidden">
              {!isImgBroken ? (
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setBrokenPortfolioImages((prev) => ({
                      ...prev,
                      [item.id]: true,
                    }))
                  }
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-400">
                  <LucideIcon name="Printer" size={20} />
                </div>
              )}
              <div className="absolute inset-0 bg-cmyk-key/30 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
                <span className="bg-white/95 text-cmyk-magenta p-1.5 rounded-full shadow-md">
                  <LucideIcon name="Sparkles" size={14} />
                </span>
              </div>
            </div>
            <div className="px-2.5 py-2">
              <p className="text-[10px] font-mono font-bold text-cmyk-magenta uppercase tracking-wider truncate">
                {item.category}
              </p>
              <p className="text-xs font-display font-bold text-slate-800 group-hover:text-cmyk-magenta transition-colors truncate mt-0.5">
                {item.title}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );

  return (
    <section
      id="layanan"
      className="py-14 sm:py-16 bg-slate-50 relative scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Compact Section Heading & Interactive Search Bar */}
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-4 mb-6">
          <div className="max-w-2xl text-left">
            <h2 className="text-[11px] font-bold text-cmyk-magenta tracking-[0.2em] uppercase font-mono mb-1.5">
              Layanan &amp; Produk Percetakan
            </h2>
            <p className="font-display font-black text-2xl sm:text-3xl text-slate-900 tracking-tight leading-tight text-balance">
              Layanan Digital Printing &amp; Percetakan Karanganyar
            </p>
            <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
              Melayani <strong>cetak banner Karanganyar</strong>,{" "}
              <strong>cetak stiker Karanganyar</strong>,{" "}
              <strong>cetak spanduk Karanganyar</strong>, neon box acrylic, huruf timbul, stiker vinyl waterproof, roll banner, brosur, merchandise, hingga sablon kaos DTF.
            </p>
          </div>

          {/* Real-time search filter */}
          <div className="w-full md:w-72 relative shrink-0">
            <input
              type="text"
              placeholder="Cari produk cetak (cth: Stiker)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white text-slate-800 text-xs font-semibold px-3.5 py-2.5 pl-9 rounded-xl border border-slate-200/90 shadow-xs focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
              id="services-search-input"
            />
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
              <LucideIcon name="Printer" size={15} />
            </div>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                aria-label="Bersihkan pencarian"
                id="services-search-clear"
              >
                <LucideIcon name="X" size={14} />
              </button>
            )}
          </div>
        </div>

        {onOpenBriefBuilder && (
          <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-white border border-slate-200/80 px-4 py-2.5 shadow-xs">
            <div className="flex items-center gap-2.5 text-left min-w-0">
              <div className="w-8 h-8 rounded-lg bg-rose-50 text-cmyk-magenta flex items-center justify-center shrink-0">
                <LucideIcon name="Sparkles" size={16} />
              </div>
              <p className="text-xs text-slate-600 leading-snug">
                <strong className="text-slate-900">Belum punya desain siap cetak?</strong>{" "}
                Susun brief otomatis jadi prompt AI, lalu kirim hasilnya ke CS.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenBriefBuilder}
              id="services-cta-brief-builder"
              className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-cmyk-magenta transition-colors cursor-pointer whitespace-nowrap"
            >
              <LucideIcon name="Sparkles" size={13} />
              <span>Susun Prompt AI Desain</span>
            </button>
          </div>
        )}

        {/* Compact Services Cards Grid (Fits neatly within 1 screen with CMYK theme intact) */}
        {isEmptyResult ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-slate-100">
            <LucideIcon
              name="Printer"
              className="mx-auto text-slate-300 mb-3"
              size={40}
            />
            <p className="text-sm text-slate-500 font-medium">
              Layanan yang Anda cari tidak ditemukan. Silakan hubungi WA untuk konsultasi custom!
            </p>
          </div>
        ) : hasCmsProducts ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {filteredCmsProducts.map((product, index) => {
              const safeImg = sanitizeHttpUrl(product.image_url);
              const showImg = Boolean(safeImg && !brokenImages[product.id]);

              // Keep Geometric Balance CMYK accent rhythm across cards
              let cardBg = "bg-white border border-slate-200/80 shadow-xs";
              let titleColor = "text-slate-900";
              let descColor = "text-slate-500";
              let metaColor = "text-cmyk-magenta";
              let specColor = "text-slate-700";
              let dividerColor = "border-slate-100";
              let btnClass =
                "bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900";

              if (index % 8 === 0) {
                cardBg =
                  "bg-white border-t-4 border-t-cmyk-cyan border-x border-b border-slate-200/70 shadow-xs";
              } else if (index % 8 === 1) {
                cardBg = "bg-cmyk-magenta text-white border-none shadow-md";
                titleColor = "text-white";
                descColor = "text-rose-100";
                metaColor = "text-white/90";
                specColor = "text-white";
                dividerColor = "border-white/15";
                btnClass =
                  "bg-white text-cmyk-magenta hover:bg-slate-900 hover:text-white";
              } else if (index % 8 === 2) {
                cardBg =
                  "bg-white border-t-4 border-t-cmyk-yellow border-x border-b border-slate-200/70 shadow-xs";
              } else if (index % 8 === 3) {
                cardBg = "bg-slate-900 text-white border-none shadow-md";
                titleColor = "text-white";
                descColor = "text-slate-300";
                metaColor = "text-cmyk-cyan";
                specColor = "text-slate-100";
                dividerColor = "border-white/10";
                btnClass =
                  "bg-cmyk-cyan text-slate-900 hover:bg-white hover:text-slate-900";
              }

              return (
                <div
                  key={product.id}
                  onClick={() => onSelectProductForOrder?.(product.id)}
                  className={`relative rounded-2xl p-4 transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 flex flex-col justify-between ${
                    onSelectProductForOrder ? "cursor-pointer" : ""
                  } ${cardBg}`}
                  id={`service-card-${product.id}`}
                >
                  <div>
                    {showImg ? (
                      <div className="h-24 sm:h-28 w-full rounded-xl overflow-hidden mb-3 bg-slate-200">
                        <img
                          src={safeImg}
                          alt={product.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({
                              ...prev,
                              [product.id]: true,
                            }))
                          }
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2.5 ${
                          index % 8 === 1 || index % 8 === 3
                            ? "bg-white/15 text-white"
                            : "bg-slate-50 text-cmyk-magenta"
                        }`}
                      >
                        <LucideIcon name="Printer" size={18} />
                      </div>
                    )}

                    {product.category_badge && (
                      <p
                        className={`text-[10px] font-mono font-bold tracking-wider uppercase mb-1 truncate ${metaColor}`}
                      >
                        {product.category_badge}
                      </p>
                    )}

                    <h3
                      className={`font-display font-bold text-sm sm:text-[15px] tracking-tight mb-1 line-clamp-1 ${titleColor}`}
                    >
                      {product.title}
                    </h3>

                    <p
                      className={`text-xs leading-snug mb-2.5 line-clamp-2 ${descColor}`}
                    >
                      {stripProductOrderConfig(product.short_description)}
                    </p>
                  </div>

                  <div>
                    {product.spec_price_text && (
                      <div
                        className={`mb-2.5 pt-2 border-t text-[11px] font-semibold leading-snug line-clamp-1 ${dividerColor} ${specColor}`}
                      >
                        {product.spec_price_text}
                      </div>
                    )}

                    {onSelectProductForOrder ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectProductForOrder(product.id);
                        }}
                        className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[11px] font-bold transition-all duration-200 whitespace-nowrap cursor-pointer ${btnClass}`}
                        id={`service-card-cta-${product.id}`}
                      >
                        <LucideIcon name="Package" size={14} />
                        <span>Order Sekarang</span>
                      </button>
                    ) : (
                      <a
                        href={getWaLinkForService(product.title)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[11px] font-bold transition-all duration-200 whitespace-nowrap ${btnClass}`}
                        id={`service-card-cta-${product.id}`}
                      >
                        <svg
                          className="w-3.5 h-3.5 fill-current shrink-0"
                          viewBox="0 0 24 24"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.458 5.706 1.458h.008c6.56 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413" />
                        </svg>
                        <span>Cek Harga &amp; Bahan</span>
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {filteredFallbackServices.map((service) => {
              let cardBg = "bg-white border border-slate-200/80 shadow-xs";
              let iconBg = "bg-slate-50 text-slate-700";
              let titleColor = "text-slate-900";
              let descColor = "text-slate-500";
              let btnClass =
                "bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900";
              let checkIconColor = "text-cmyk-magenta";

              if (service.id === "s1") {
                cardBg =
                  "bg-white border-t-4 border-t-cmyk-cyan border-x border-b border-slate-200/70 shadow-xs";
                iconBg = "bg-cyan-50 text-cmyk-cyan-dark";
              } else if (service.id === "s2") {
                cardBg = "bg-cmyk-magenta text-white border-none shadow-md";
                iconBg = "bg-white/20 text-white";
                titleColor = "text-white";
                descColor = "text-rose-100";
                btnClass =
                  "bg-white text-cmyk-magenta hover:bg-slate-900 hover:text-white";
                checkIconColor = "text-white";
              } else if (service.id === "s3") {
                cardBg =
                  "bg-white border-t-4 border-t-cmyk-yellow border-x border-b border-slate-200/70 shadow-xs";
                iconBg = "bg-yellow-50 text-amber-500";
              } else if (service.id === "s4") {
                cardBg = "bg-slate-900 text-white border-none shadow-md";
                iconBg = "bg-white/10 text-white";
                titleColor = "text-white";
                descColor = "text-slate-300";
                btnClass =
                  "bg-cmyk-cyan text-slate-900 hover:bg-white hover:text-slate-900";
                checkIconColor = "text-cmyk-cyan";
              }

              return (
                <div
                  key={service.id}
                  onClick={() => onSelectProductForOrder?.(service.id)}
                  className={`relative rounded-2xl p-4 transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 flex flex-col justify-between ${
                    onSelectProductForOrder ? "cursor-pointer" : ""
                  } ${cardBg}`}
                  id={`service-card-${service.id}`}
                >
                  <div>
                    <div className="flex items-center gap-2.5 mb-2">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}
                      >
                        <LucideIcon name={service.iconName} size={18} />
                      </div>
                      <div className="min-w-0">
                        <h3
                          className={`font-display font-bold text-sm sm:text-[15px] tracking-tight leading-snug line-clamp-1 ${titleColor}`}
                        >
                          {service.title}
                        </h3>
                        {service.popular && service.id !== "s2" && (
                          <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-cmyk-magenta">
                            Paling Laris
                          </span>
                        )}
                      </div>
                    </div>

                    <p
                      className={`text-xs leading-snug mb-3 line-clamp-2 ${descColor}`}
                    >
                      {service.description}
                    </p>
                  </div>

                  <div>
                    <ul
                      className={`space-y-1 mb-3 border-t pt-2.5 ${
                        service.id === "s2" || service.id === "s4"
                          ? "border-white/10"
                          : "border-slate-100"
                      }`}
                    >
                      {service.features.map((feature, idx) => (
                        <li
                          key={idx}
                          className="flex items-center gap-1.5 text-[11px] font-medium"
                        >
                          <span className={`${checkIconColor} shrink-0`}>
                            <LucideIcon name="Check" size={12} />
                          </span>
                          <span
                            className={`truncate ${
                              service.id === "s2" || service.id === "s4"
                                ? "text-slate-100"
                                : "text-slate-600"
                            }`}
                          >
                            {feature}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {onSelectProductForOrder ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectProductForOrder(service.id);
                        }}
                        className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[11px] font-bold transition-all duration-200 whitespace-nowrap cursor-pointer ${btnClass}`}
                        id={`service-card-cta-${service.id}`}
                      >
                        <LucideIcon name="Package" size={14} />
                        <span>Order Sekarang</span>
                      </button>
                    ) : (
                      <a
                        href={getWaLinkForService(service.title)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[11px] font-bold transition-all duration-200 whitespace-nowrap ${btnClass}`}
                        id={`service-card-cta-${service.id}`}
                      >
                        <svg
                          className="w-3.5 h-3.5 fill-current shrink-0"
                          viewBox="0 0 24 24"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.458 5.706 1.458h.008c6.56 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413" />
                        </svg>
                        <span>Cek Harga &amp; Bahan</span>
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Compact Katalog Portofolio — Infinite Marquee (Pause on Hover) */}
        <div
          id="portofolio"
          className="mt-8 pt-7 border-t border-slate-200/70 scroll-mt-24"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4">
            <div>
              <h3 className="text-[11px] font-bold text-cmyk-magenta tracking-[0.2em] uppercase font-mono">
                Katalog Portofolio
              </h3>
              <p className="font-display font-bold text-base sm:text-lg text-slate-900 tracking-tight mt-0.5">
                Hasil Produksi Nyata Nala Media{" "}
                <span className="font-sans font-normal text-xs text-slate-500">
                  · Klik foto untuk tanya detail bahan yang di pakai
                </span>
              </p>
            </div>
            <a
              href={sampleWaLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 hover:text-cmyk-magenta transition-colors whitespace-nowrap self-start sm:self-auto"
              id="portfolio-sample-cta"
            >
              <span>Minta Sample Bahan</span>
              <LucideIcon name="ChevronRight" size={14} />
            </a>
          </div>

          <div className="marquee-wrapper relative overflow-hidden py-1 -mx-1 px-1">
            {/* Soft edge fade masks */}
            <div className="pointer-events-none absolute inset-y-0 left-0 w-8 sm:w-12 bg-gradient-to-r from-slate-50 to-transparent z-10"></div>
            <div className="pointer-events-none absolute inset-y-0 right-0 w-8 sm:w-12 bg-gradient-to-l from-slate-50 to-transparent z-10"></div>

            <div className="marquee-track">
              {renderPortfolioTrack("main")}
              {renderPortfolioTrack("dup")}
            </div>
          </div>
        </div>
      </div>

      {/* LIGHTBOX MODAL */}
      {selectedPortfolioIndex !== null && selectedPortfolioItem && (
        <div
          className="fixed inset-0 z-50 bg-cmyk-key/95 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          onClick={closeLightbox}
          id="portfolio-lightbox"
        >
          {/* Close Button */}
          <button
            type="button"
            onClick={closeLightbox}
            className="absolute top-6 right-6 text-white/70 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-full transition-all duration-200 z-55 cursor-pointer"
            aria-label="Tutup lightbox"
            id="lightbox-close"
          >
            <LucideIcon name="X" size={24} />
          </button>

          {/* Navigation Controls */}
          {displayPortfolioItems.length > 1 && (
            <>
              <button
                type="button"
                onClick={showPrev}
                className="absolute left-4 sm:left-8 top-1/2 -translate-y-1/2 text-white/70 hover:text-white bg-white/10 hover:bg-white/20 p-3 rounded-full transition z-55 cursor-pointer"
                aria-label="Sebelumnya"
                id="lightbox-prev"
              >
                <LucideIcon name="ChevronLeft" size={24} />
              </button>
              <button
                type="button"
                onClick={showNext}
                className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 text-white/70 hover:text-white bg-white/10 hover:bg-white/20 p-3 rounded-full transition z-55 cursor-pointer"
                aria-label="Berikutnya"
                id="lightbox-next"
              >
                <LucideIcon name="ChevronRight" size={24} />
              </button>
            </>
          )}

          {/* Lightbox Card Container */}
          <div
            className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden border border-white/10 flex flex-col max-h-[90vh] md:max-h-none"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Main high-res Image */}
            <div className="relative aspect-16/10 bg-slate-900 max-h-[50vh] sm:max-h-[60vh] overflow-hidden flex items-center justify-center">
              {selectedPortfolioItem.image &&
              !brokenPortfolioImages[selectedPortfolioItem.id] ? (
                <img
                  src={selectedPortfolioItem.image}
                  alt={selectedPortfolioItem.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-400 p-6">
                  <LucideIcon name="Image" size={40} />
                  <span className="text-xs mt-2">Foto belum tersedia</span>
                </div>
              )}
              <span className="absolute top-4 left-4 bg-cmyk-magenta text-white text-[10px] font-bold font-mono px-3 py-1 rounded-md uppercase tracking-wider">
                {selectedPortfolioItem.category}
              </span>
            </div>

            {/* Bottom Info Details */}
            <div className="p-6 sm:p-8 bg-white flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <div className="flex-1">
                <h3 className="font-display font-black text-xl sm:text-2xl text-slate-900 tracking-tight">
                  {selectedPortfolioItem.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-2.5 leading-relaxed">
                  {selectedPortfolioItem.description}
                </p>
                {selectedPortfolioItem.specNote && (
                  <p className="text-xs font-semibold text-slate-700 mt-2.5">
                    Spesifikasi: {selectedPortfolioItem.specNote}
                  </p>
                )}
                <div className="flex flex-wrap gap-3 mt-4 text-xs font-medium text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <LucideIcon name="Check" size={13} className="text-emerald-500" />
                    Hasil Real Produksi
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <LucideIcon name="Check" size={13} className="text-emerald-500" />
                    Warna Awet &amp; Tajam
                  </span>
                </div>
              </div>

              {/* WhatsApp Button inside lightbox */}
              <a
                href={getWaLinkForPortfolio(
                  selectedPortfolioItem.title,
                  selectedPortfolioItem.specNote
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full md:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl text-sm font-bold text-white bg-emerald-500 hover:bg-emerald-600 transition-colors shadow-lg shadow-emerald-100 whitespace-nowrap shrink-0"
                id="lightbox-wa-cta"
              >
                <svg
                  className="w-5 h-5 fill-current"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.458 5.706 1.458h.008c6.56 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413" />
                </svg>
                <span>Tanya Cetak Desain Ini</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
