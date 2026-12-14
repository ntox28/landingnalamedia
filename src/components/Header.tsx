import { useState, useEffect, type MouseEvent } from "react";
import type { AppRoute, LandingSiteSettings } from "../types";
import { buildWhatsAppUrl, DEFAULT_SITE_SETTINGS } from "../lib/cms";
import LucideIcon from "./LucideIcon";
import logoNalaSvg from "../assets/images/logo-nala.svg";

interface HeaderProps {
  currentRoute: AppRoute;
  siteSettings?: LandingSiteSettings;
  onNavigate: (route: AppRoute, hash?: string, slug?: string | null) => void;
}

export default function Header({
  currentRoute,
  siteSettings = DEFAULT_SITE_SETTINGS,
  onNavigate,
}: HeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const homeMenuItemsBeforeTrack = [
    { label: "Portofolio", hash: "#portofolio" },
    { label: "Layanan", hash: "#layanan" },
    { label: "Cara Pesan", hash: "#cara-pesan" },
  ];

  const locationMenuItem = { label: "Lokasi", hash: "#lokasi" };

  const waLink = buildWhatsAppUrl(
    siteSettings.whatsapp_number,
    "Halo Nala Media, saya ingin konsultasi mengenai produk cetak digital. Bisa dibantu?"
  );

  const handleHomeSectionClick = (e: MouseEvent<HTMLAnchorElement>, hash: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate("home", hash);
  };

  const handleLogoClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate("home");
  };

  const handleTrackClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate("track");
  };

  const handleArticlesClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate("articles");
  };

  const handleSaasClick = () => {
    setMobileMenuOpen(false);
    onNavigate("saas");
  };

  const handleOrderClick = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigate("order");
  };

  const isArticlesActive =
    currentRoute === "articles" || currentRoute === "article-detail";

  return (
    <>
      {/* Decorative CMYK Top Border Bar */}
      <div className="fixed top-0 left-0 right-0 h-[4px] z-50 flex">
        <div className="h-full w-1/4 bg-cmyk-cyan"></div>
        <div className="h-full w-1/4 bg-cmyk-magenta"></div>
        <div className="h-full w-1/4 bg-cmyk-yellow"></div>
        <div className="h-full w-1/4 bg-cmyk-key"></div>
      </div>

      <header
        className={`fixed top-[4px] left-0 right-0 z-40 transition-all duration-300 ${
          isScrolled || currentRoute !== "home"
            ? "bg-white/95 backdrop-blur-md shadow-lg py-3.5 border-b border-slate-100"
            : "bg-transparent py-5"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-6">
            {/* Logo Brand */}
            <a
              href="/"
              onClick={handleLogoClick}
              className="flex items-center gap-3 group shrink-0"
              id="nav-logo"
            >
              {/* Logo SVG */}
              <img
                src={logoNalaSvg}
                alt="Nala Media Logo"
                className="h-7 sm:h-8 w-auto shrink-0 object-contain"
              />
              <div className="flex flex-col">
                <span className="font-display font-black text-lg sm:text-xl tracking-tighter text-slate-900 leading-none flex items-center whitespace-nowrap">
                  NALA MEDIA
                </span>
                <span className="text-[8px] sm:text-[9px] font-mono tracking-[0.2em] text-slate-400 uppercase font-bold leading-none mt-1 whitespace-nowrap">
                  DIGITAL PRINTING
                </span>
              </div>
            </a>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center gap-3.5 xl:gap-5" aria-label="Navigasi Utama">
              {homeMenuItemsBeforeTrack.map((item, index) => (
                <a
                  key={index}
                  href={`/${item.hash}`}
                  onClick={(e) => handleHomeSectionClick(e, item.hash)}
                  className="font-medium text-slate-600 hover:text-cmyk-magenta text-xs sm:text-sm transition-colors relative py-1 whitespace-nowrap shrink-0 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-cmyk-magenta after:transform after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:duration-200"
                  id={`nav-item-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  {item.label}
                </a>
              ))}
              <a
                href="/artikel"
                onClick={handleArticlesClick}
                className={`font-semibold text-xs sm:text-sm transition-colors relative py-1 whitespace-nowrap shrink-0 ${
                  isArticlesActive
                    ? "text-cmyk-magenta after:scale-x-100"
                    : "text-slate-900 hover:text-cmyk-magenta after:scale-x-0 hover:after:scale-x-100"
                } after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-cmyk-magenta after:transform after:transition-transform after:duration-200`}
                id="nav-item-artikel"
              >
                Artikel
              </a>
              <a
                href="/cek-order"
                onClick={handleTrackClick}
                className={`font-semibold text-xs sm:text-sm transition-colors relative py-1 whitespace-nowrap shrink-0 ${
                  currentRoute === "track"
                    ? "text-cmyk-magenta after:scale-x-100"
                    : "text-slate-900 hover:text-cmyk-magenta after:scale-x-0 hover:after:scale-x-100"
                } after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-cmyk-magenta after:transform after:transition-transform after:duration-200`}
                id="nav-item-cek-status-order"
              >
                Cek Status Order
              </a>
              <a
                href={`/${locationMenuItem.hash}`}
                onClick={(e) => handleHomeSectionClick(e, locationMenuItem.hash)}
                className="font-medium text-slate-600 hover:text-cmyk-magenta text-xs sm:text-sm transition-colors relative py-1 whitespace-nowrap shrink-0 after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-cmyk-magenta after:transform after:scale-x-0 hover:after:scale-x-100 after:transition-transform after:duration-200"
                id="nav-item-lokasi"
              >
                {locationMenuItem.label}
              </a>
              <button
                type="button"
                onClick={handleSaasClick}
                className={`font-semibold text-xs sm:text-sm transition-colors relative py-1 whitespace-nowrap shrink-0 cursor-pointer ${
                  currentRoute === "saas"
                    ? "text-cmyk-magenta after:scale-x-100"
                    : "text-slate-900 hover:text-cmyk-magenta after:scale-x-0 hover:after:scale-x-100"
                } after:absolute after:bottom-0 after:left-0 after:right-0 after:h-[2px] after:bg-cmyk-magenta after:transform after:transition-transform after:duration-200`}
                id="nav-item-aplikasi-digital-printing"
              >
                Aplikasi Digital Printing
              </button>
            </nav>

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              {/* Order Now Primary Magenta Button */}
              <a
                href="/order"
                onClick={handleOrderClick}
                className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full text-xs font-bold transition-all duration-200 whitespace-nowrap shrink-0 ${
                  currentRoute === "order"
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-white bg-cmyk-magenta hover:bg-cmyk-magenta-hover shadow-md hover:shadow-lg shadow-rose-200/50 hover:-translate-y-0.5 active:translate-y-0"
                }`}
                id="header-cta-order"
              >
                <LucideIcon name="Package" size={14} />
                <span>Order Now</span>
              </a>

              {/* WhatsApp Secondary CTA (Desktop) */}
              <div className="hidden sm:flex items-center">
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-900 hover:text-white transition-all duration-200 whitespace-nowrap shrink-0"
                  id="header-cta"
                >
                  <span>WhatsApp</span>
                  <LucideIcon name="Send" size={13} />
                </a>
              </div>

              {/* Mobile / Tablet Menu Toggle Button */}
              <div className="flex lg:hidden items-center">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="p-2 text-slate-700 hover:text-cmyk-magenta transition focus:outline-none"
                  aria-label="Toggle Menu"
                  id="mobile-menu-toggle"
                >
                  <LucideIcon name={mobileMenuOpen ? "X" : "Menu"} size={24} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile & Tablet Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white/95 backdrop-blur-md border-b border-slate-100 absolute top-full left-0 right-0 py-4 shadow-xl animate-fade-in">
            <div className="px-4 space-y-2 flex flex-col">
              {homeMenuItemsBeforeTrack.map((item, index) => (
                <a
                  key={index}
                  href={`/${item.hash}`}
                  onClick={(e) => handleHomeSectionClick(e, item.hash)}
                  className="font-semibold text-slate-700 hover:text-cmyk-magenta text-base py-2.5 transition-colors border-b border-slate-100"
                  id={`mobile-nav-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  {item.label}
                </a>
              ))}
              <a
                href="/artikel"
                onClick={handleArticlesClick}
                className={`font-bold text-base py-2.5 transition-colors border-b border-slate-100 ${
                  isArticlesActive ? "text-cmyk-magenta" : "text-slate-900 hover:text-cmyk-magenta"
                }`}
                id="mobile-nav-artikel"
              >
                Artikel
              </a>
              <a
                href="/cek-order"
                onClick={handleTrackClick}
                className={`font-bold text-base py-2.5 transition-colors border-b border-slate-100 ${
                  currentRoute === "track" ? "text-cmyk-magenta" : "text-slate-900 hover:text-cmyk-magenta"
                }`}
                id="mobile-nav-cek-status-order"
              >
                Cek Status Order
              </a>
              <a
                href={`/${locationMenuItem.hash}`}
                onClick={(e) => handleHomeSectionClick(e, locationMenuItem.hash)}
                className="font-semibold text-slate-700 hover:text-cmyk-magenta text-base py-2.5 transition-colors border-b border-slate-100"
                id="mobile-nav-lokasi"
              >
                {locationMenuItem.label}
              </a>
              <button
                type="button"
                onClick={handleSaasClick}
                className={`text-left font-bold text-base py-2.5 transition-colors border-b border-slate-100 ${
                  currentRoute === "saas" ? "text-cmyk-magenta" : "text-slate-900 hover:text-cmyk-magenta"
                }`}
                id="mobile-nav-aplikasi-digital-printing"
              >
                Aplikasi Digital Printing
              </button>
              <div className="pt-2 space-y-2">
                <a
                  href="/order"
                  onClick={handleOrderClick}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-white bg-cmyk-magenta hover:bg-cmyk-magenta-hover transition-colors shadow-md"
                  id="mobile-header-cta-order"
                >
                  <LucideIcon name="Package" size={16} />
                  <span>Order Now</span>
                </a>
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 transition-colors"
                  id="mobile-header-cta"
                >
                  <LucideIcon name="MessageSquare" size={16} />
                  <span>Cetak via WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
