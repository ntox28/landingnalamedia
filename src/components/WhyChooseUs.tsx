import { BENEFITS } from "../data";
import { buildWhatsAppUrl, DEFAULT_SITE_SETTINGS } from "../lib/cms";
import LucideIcon from "./LucideIcon";

interface WhyChooseUsProps {
  whatsappNumber?: string;
}

export default function WhyChooseUs({
  whatsappNumber = DEFAULT_SITE_SETTINGS.whatsapp_number,
}: WhyChooseUsProps) {
  const guaranteeWaLink = buildWhatsAppUrl(
    whatsappNumber,
    "Halo Nala Media, saya ingin konsultasi mengenai garansi cetak dan memesan produk digital printing."
  );

  return (
    <section
      id="keunggulan"
      className="pt-14 pb-8 bg-white relative overflow-hidden scroll-mt-20"
    >
      {/* Decorative background grid representing printing alignments */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-40 pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Compact Section Heading */}
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h2 className="text-[11px] font-bold text-cmyk-magenta tracking-[0.2em] uppercase font-mono mb-1.5">
            Keunggulan &amp; Alur Pemesanan
          </h2>
          <p className="font-display font-black text-2xl sm:text-3xl text-slate-900 tracking-tight leading-tight text-balance">
            Mengapa NALA MEDIA Selalu Jadi Pilihan Utama?
          </p>
          <p className="mt-2 text-xs sm:text-sm text-slate-500">
            Kami mengutamakan presisi warna, kecepatan produksi, dan kepuasan di setiap hasil cetakan.
          </p>
        </div>

        {/* Compact Benefits Grid (preserves CMYK register marks & hover colors) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {BENEFITS.map((benefit, index) => (
            <div
              key={index}
              className="group relative bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-slate-200/80 hover:border-cmyk-magenta/30 hover:bg-white shadow-xs hover:shadow-md transition-all duration-200 flex items-start gap-3.5"
              id={`benefit-card-${index}`}
            >
              {/* Decorative Corner Align Marks representing print register marks */}
              <div className="absolute top-0 right-0 w-3.5 h-3.5 border-t border-r border-slate-200 group-hover:border-cmyk-magenta transition-colors rounded-tr-xl"></div>
              <div className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b border-l border-slate-200 group-hover:border-cmyk-cyan transition-colors rounded-bl-xl"></div>

              {/* Compact Icon Container */}
              <div className="w-10 h-10 rounded-xl bg-slate-50 text-slate-700 group-hover:bg-rose-50 group-hover:text-cmyk-magenta transition-colors flex items-center justify-center shrink-0 mt-0.5">
                <LucideIcon name={benefit.iconName} size={19} />
              </div>

              {/* Title & Desc */}
              <div className="min-w-0">
                <h3 className="font-display font-bold text-sm sm:text-[15px] text-slate-900 mb-1 group-hover:text-cmyk-magenta transition-colors leading-snug">
                  {benefit.title}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {benefit.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Compact Trust Highlight Banner seamlessly bridging to HowToOrder */}
        <div className="mt-6 relative rounded-2xl bg-cmyk-key text-white px-5 py-4 sm:px-7 sm:py-5 overflow-hidden shadow-lg">
          <div className="absolute -top-20 -right-20 w-44 h-44 bg-cmyk-magenta/20 rounded-full filter blur-2xl pointer-events-none"></div>
          <div className="absolute -bottom-20 -left-20 w-44 h-44 bg-cmyk-cyan/25 rounded-full filter blur-2xl pointer-events-none"></div>

          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-4">
            <div className="text-center lg:text-left min-w-0">
              <p className="font-mono text-[10px] text-cmyk-cyan font-bold tracking-widest uppercase">
                100% Garansi Kualitas &amp; Kepuasan
              </p>
              <h3 className="font-display font-bold text-base sm:text-lg tracking-tight mt-1 leading-snug">
                Cetakan Kurang Tajam, Salah Ukuran, atau Cacat Produksi? Kami Ganti Baru!
              </h3>
              <p className="mt-1 text-xs text-slate-300 leading-relaxed max-w-2xl">
                Setiap pesanan melewati kontrol kualitas ketat. Jika terjadi kesalahan produksi dari kami, cetak ulang 100% gratis.
              </p>
            </div>
            <a
              href={guaranteeWaLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-cmyk-key hover:bg-cmyk-cyan hover:text-cmyk-key font-bold text-xs rounded-xl shadow-md transition-all duration-200 whitespace-nowrap shrink-0"
              id="benefit-banner-cta"
            >
              <LucideIcon name="ShieldCheck" size={16} className="text-emerald-600" />
              <span>Konsultasi Bebas Risiko</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
