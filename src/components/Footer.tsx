import type { MouseEvent } from "react";
import type { AppRoute, LandingSiteSettings } from "../types";
import {
  buildWhatsAppUrl,
  DEFAULT_SITE_SETTINGS,
  formatWhatsAppDisplay,
  sanitizeHttpUrl,
} from "../lib/cms";
import LucideIcon from "./LucideIcon";
import heroImage from "../assets/images/Hero_Nala.png";
import stickersImage from "../assets/images/nala_stickers_labels_1784167983123.jpg";
import acrylicImage from "../assets/images/nala_acrylic_sign_1784167996129.jpg";

interface FooterProps {
  siteSettings?: LandingSiteSettings;
  onNavigate: (route: AppRoute, hash?: string, slug?: string | null) => void;
}

export default function Footer({
  siteSettings = DEFAULT_SITE_SETTINGS,
  onNavigate,
}: FooterProps) {
  const currentYear = new Date().getFullYear();
  const mapDirectionsUrl = sanitizeHttpUrl(
    siteSettings.maps_url,
    DEFAULT_SITE_SETTINGS.maps_url
  );
  const waLink = buildWhatsAppUrl(
    siteSettings.whatsapp_number,
    "Halo Nala Media, saya ingin bertanya mengenai layanan cetak. Bisa dibantu?"
  );
  const waDisplay = formatWhatsAppDisplay(siteSettings.whatsapp_number);

  const socialLinks = [
    { name: "Instagram", icon: "Send", url: "https://www.instagram.com/nalamedia.kra" },
    { name: "TikTok", icon: "Tv", url: "https://www.tiktok.com/@nalamedia.kra" },
    { name: "Facebook", icon: "Users", url: "https://www.facebook.com/share/1H6WnsCHE4/" },
    { name: "Google Maps", icon: "MapPin", url: mapDirectionsUrl }
  ];

  const handleHomeLink = (e: MouseEvent<HTMLAnchorElement>, hash?: string) => {
    e.preventDefault();
    onNavigate("home", hash);
  };

  return (
    <footer className="bg-slate-900 text-slate-400 border-t border-slate-800 relative">
      {/* Portfolio & Contact Strip (Geometric Balance Design) */}
      <div className="border-b border-slate-800 bg-slate-950 flex flex-col md:flex-row text-xs">
        <div className="w-full md:w-1/4 border-b md:border-b-0 md:border-r border-slate-800 p-8 flex flex-col justify-center">
          <div className="text-[10px] uppercase font-black text-cmyk-magenta tracking-widest mb-1 font-mono">Portofolio Terkini</div>
          <div className="text-slate-400">Lihat hasil produksi mesin terbaru kami setiap hari di workshop.</div>
        </div>
        <div className="flex-1 flex flex-col sm:flex-row overflow-hidden min-h-[140px]">
          <div className="flex-1 min-h-[120px] bg-slate-800 border-b sm:border-b-0 sm:border-r border-slate-800 relative group overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent z-10"></div>
            <img src={heroImage} alt="Event Banner" className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-500" />
            <div className="absolute inset-0 flex items-end p-4 z-20">
              <span className="text-white font-bold text-xs uppercase tracking-wider">Event Banner</span>
            </div>
          </div>
          <div className="flex-1 min-h-[120px] bg-slate-800 border-b sm:border-b-0 sm:border-r border-slate-800 relative group overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent z-10"></div>
            <img src={stickersImage} alt="Food Label" className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-500" />
            <div className="absolute inset-0 flex items-end p-4 z-20">
              <span className="text-white font-bold text-xs uppercase tracking-wider">Food Label</span>
            </div>
          </div>
          <div className="flex-1 min-h-[120px] bg-slate-800 border-b sm:border-b-0 sm:border-r border-slate-800 relative group overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent z-10"></div>
            <img src={acrylicImage} alt="Corporate ID" className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-500" />
            <div className="absolute inset-0 flex items-end p-4 z-20">
              <span className="text-white font-bold text-xs uppercase tracking-wider">Corporate ID</span>
            </div>
          </div>
          <div className="w-full sm:w-1/4 bg-slate-900 flex items-center justify-center p-6 text-center border-b sm:border-b-0 border-slate-800">
            <div>
              <div className="text-2xl font-black text-white tabular-nums">+120</div>
              <div className="text-[9px] uppercase font-bold text-slate-500 tracking-widest">Kategori Lainnya</div>
            </div>
          </div>
        </div>
        <div className="w-full md:w-1/5 bg-slate-950 text-white p-8 flex flex-col justify-center border-t md:border-t-0 md:border-l border-slate-800">
          <div className="text-[10px] text-slate-500 uppercase font-bold mb-2 tracking-wider font-mono">Ready to Order?</div>
          <div className="text-xs font-bold text-white leading-snug">
            {siteSettings.operating_hours}
          </div>
          <div className="mt-2 text-[11px] text-slate-500">Karanganyar, Jawa Tengah</div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-8">
        
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-slate-800">
          
          {/* Column 1: Brand & Desc */}
          <div className="md:col-span-5 space-y-6">
            <div className="flex flex-col">
              <span className="font-display font-black text-2xl tracking-tight text-white leading-none">
                NALA<span className="text-cmyk-magenta">MEDIA</span>
              </span>
              <span className="text-[10px] font-mono tracking-[0.2em] text-slate-500 uppercase font-bold leading-none mt-1">
                DIGITAL PRINTING
              </span>
            </div>
            
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-sm">
              {siteSettings.hero_tagline}. Pusat <strong>Digital Printing Karanganyar</strong> &amp; percetakan terdekat. Melayani cetak banner kilat, stiker label kemasan, spanduk, neon box, acrylic, sablon kaos DTF, dan merchandise promosi di Karanganyar, Solo, Surakarta, Sukoharjo, Boyolali &amp; Wonogiri.
            </p>

            {/* Social Media Link Grid */}
            <div className="flex gap-3">
              {socialLinks.map((social, idx) => (
                <a
                  key={idx}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 bg-slate-800 hover:bg-cmyk-magenta hover:text-white rounded-lg flex items-center justify-center transition-all duration-300 shadow-md text-slate-300"
                  title={social.name}
                  id={`footer-social-${social.name.toLowerCase()}`}
                >
                  <LucideIcon name={social.icon} size={16} />
                </a>
              ))}
            </div>
          </div>

          {/* Column 2: Fast Nav Links */}
          <div className="md:col-span-3 space-y-4">
            <h4 className="font-display font-bold text-sm text-white uppercase tracking-wider">
              Navigasi Cepat
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm">
              <li>
                <a href="/#portofolio" onClick={(e) => handleHomeLink(e, "#portofolio")} className="hover:text-cmyk-magenta transition-colors" id="footer-link-portfolio">Portofolio Hasil Cetak</a>
              </li>
              <li>
                <a href="/#layanan" onClick={(e) => handleHomeLink(e, "#layanan")} className="hover:text-cmyk-magenta transition-colors" id="footer-link-services">Layanan &amp; Produk</a>
              </li>
              <li>
                <a
                  href="/artikel"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate("articles");
                  }}
                  className="text-white font-semibold hover:text-cmyk-magenta transition-colors"
                  id="footer-link-articles"
                >
                  Artikel Edukasi Cetak
                </a>
              </li>
              <li>
                <a href="/#keunggulan" onClick={(e) => handleHomeLink(e, "#keunggulan")} className="hover:text-cmyk-magenta transition-colors" id="footer-link-benefits">Mengapa Memilih Kami</a>
              </li>
              <li>
                <a href="/#cara-pesan" onClick={(e) => handleHomeLink(e, "#cara-pesan")} className="hover:text-cmyk-magenta transition-colors" id="footer-link-howto">Cara Pemesanan Kilat</a>
              </li>
              <li>
                <a
                  href="/cek-order"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate("track");
                  }}
                  className="text-white font-semibold hover:text-cmyk-magenta transition-colors"
                  id="footer-link-track"
                >
                  Cek Status Order
                </a>
              </li>
              <li>
                <a href="/#lokasi" onClick={(e) => handleHomeLink(e, "#lokasi")} className="hover:text-cmyk-magenta transition-colors" id="footer-link-location">Lokasi &amp; Jam Kerja</a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate("saas")}
                  className="text-white font-semibold hover:text-cmyk-cyan transition-colors text-left"
                  id="footer-link-aplikasi"
                >
                  Aplikasi Digital Printing →
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Contact details */}
          <div className="md:col-span-4 space-y-4">
            <h4 className="font-display font-bold text-sm text-white uppercase tracking-wider">
              Kontak Customer Service
            </h4>
            <ul className="space-y-3 text-xs sm:text-sm">
              <li className="flex items-start gap-2.5">
                <LucideIcon name="MapPin" size={16} className="text-cmyk-cyan shrink-0 mt-0.5" />
                <span className="leading-relaxed text-slate-400">
                  {siteSettings.workshop_address}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <LucideIcon name="Phone" size={16} className="text-emerald-500 shrink-0" />
                <a href={waLink} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">
                  {waDisplay} (WA Chat)
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <LucideIcon name="Mail" size={16} className="text-cmyk-magenta shrink-0" />
                <a href={`mailto:${siteSettings.contact_email}`} className="hover:text-white transition-colors">
                  {siteSettings.contact_email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <LucideIcon name="Clock" size={16} className="text-cmyk-yellow shrink-0" />
                <span>{siteSettings.operating_hours}</span>
              </li>
            </ul>
          </div>

        </div>

        {/* Footer Bottom copyright & legal links */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono">
          <p>© {currentYear} Nala Media Digital Printing. All Rights Reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onNavigate("privacy")}
              className="hover:text-white transition-colors"
              id="footer-link-privacy"
            >
              Kebijakan Privasi
            </button>
            <span className="text-slate-700">|</span>
            <button
              type="button"
              onClick={() => onNavigate("terms")}
              className="hover:text-white transition-colors"
              id="footer-link-terms"
            >
              Syarat &amp; Ketentuan
            </button>
            <span className="text-slate-700">|</span>
            <a
              href="/#"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className="hover:text-white transition-colors"
              id="footer-back-to-top"
            >
              Back to Top ↑
            </a>
          </div>
        </div>

      </div>
    </footer>
  );
}
