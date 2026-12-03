import { useState, useEffect } from "react";
import { TESTIMONIALS } from "../data";
import type { LandingTestimonial } from "../types";
import { sanitizeHttpUrl } from "../lib/cms";
import LucideIcon from "./LucideIcon";

interface TestimonialsProps {
  testimonials?: LandingTestimonial[] | null;
}

interface DisplayTestimonial {
  id: string;
  name: string;
  role: string;
  text: string;
  rating: number;
  avatar: string;
  date: string;
}

export default function Testimonials({
  testimonials = null,
}: TestimonialsProps) {
  const displayList: DisplayTestimonial[] =
    testimonials && testimonials.length > 0
      ? testimonials.map((item) => ({
          id: item.id,
          name: item.customer_name,
          role: item.customer_role,
          text: item.quote_text,
          rating: Math.min(5, Math.max(1, Math.round(Number(item.rating) || 5))),
          avatar: sanitizeHttpUrl(item.avatar_url),
          date: item.time_label || "",
        }))
      : TESTIMONIALS;

  const [activeIndex, setActiveIndex] = useState(0);
  const [brokenAvatars, setBrokenAvatars] = useState<Record<string, boolean>>(
    {}
  );

  useEffect(() => {
    if (activeIndex >= displayList.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, displayList.length]);

  const current = displayList[activeIndex] || displayList[0];

  const nextTestimonial = () => {
    setActiveIndex((prev) => (prev + 1) % displayList.length);
  };

  const prevTestimonial = () => {
    setActiveIndex(
      (prev) => (prev - 1 + displayList.length) % displayList.length
    );
  };

  const initials = current.name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  const showAvatar = Boolean(current.avatar && !brokenAvatars[current.id]);

  return (
    <section id="testimoni" className="py-24 bg-white relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-xs font-bold text-cmyk-magenta tracking-[0.2em] uppercase font-mono mb-3">
            Testimoni Pelanggan
          </h2>
          <p className="font-display font-black text-3xl sm:text-4xl text-slate-900 tracking-tight leading-tight">
            Apa Kata Mereka Tentang Nala Media?
          </p>
          <p className="mt-4 text-sm sm:text-base text-slate-500">
            Dengarkan langsung pengalaman dari ratusan pelanggan setia yang telah memesan berbagai macam produk cetak digital di tempat kami.
          </p>
        </div>

        {/* Testimonial Active Display Card Container */}
        <div className="max-w-4xl mx-auto relative px-4 sm:px-12">
          {/* Main Card with Shadow */}
          <div className="bg-slate-50 rounded-3xl p-8 sm:p-12 border border-slate-100 shadow-xl relative overflow-hidden transition-all duration-500">
            {/* Massive Quote Background Accent */}
            <span className="absolute -top-6 -left-4 text-[120px] font-serif text-cmyk-magenta/5 leading-none pointer-events-none">
              “
            </span>

            <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-start gap-8">
              {/* Profile Avatar Frame */}
              <div className="shrink-0 relative">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-cmyk-magenta bg-slate-900 text-white flex items-center justify-center font-display font-bold text-xl">
                  {showAvatar ? (
                    <img
                      src={current.avatar}
                      alt={current.name}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenAvatars((prev) => ({
                          ...prev,
                          [current.id]: true,
                        }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{initials || "NM"}</span>
                  )}
                </div>
                <div className="absolute -bottom-2 -right-2 bg-cmyk-cyan text-slate-900 p-1.5 rounded-full shadow-md">
                  <LucideIcon
                    name="CheckCircle"
                    size={14}
                    className="text-emerald-600"
                  />
                </div>
              </div>

              {/* Review Text */}
              <div className="flex-1 text-center sm:text-left">
                {/* Rating Stars */}
                <div className="flex justify-center sm:justify-start gap-1 mb-4 text-amber-400">
                  {Array.from({ length: current.rating }).map((_, i) => (
                    <span key={i}>
                      <LucideIcon
                        name="Star"
                        size={16}
                        className="fill-current"
                      />
                    </span>
                  ))}
                </div>

                {/* Review Text Body */}
                <blockquote className="text-sm sm:text-base md:text-lg text-slate-700 font-medium leading-relaxed italic">
                  "{current.text}"
                </blockquote>

                {/* Author Info */}
                <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-slate-200/60">
                  <div>
                    <h4 className="font-display font-black text-slate-900 text-base">
                      {current.name}
                    </h4>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      {current.role}
                    </p>
                  </div>
                  {current.date && (
                    <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-400 shrink-0">
                      {current.date}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Carousel Left/Right navigation buttons outside card */}
          {displayList.length > 1 && (
            <>
              <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 hidden sm:flex justify-between px-2 pointer-events-none z-25">
                <button
                  type="button"
                  onClick={prevTestimonial}
                  className="p-3 rounded-2xl bg-white border border-slate-100 hover:border-cmyk-magenta text-slate-500 hover:text-cmyk-magenta shadow-md hover:shadow-lg transition-all duration-300 pointer-events-auto active:scale-95 cursor-pointer"
                  aria-label="Testimoni sebelumnya"
                  id="testimonial-prev-btn"
                >
                  <LucideIcon name="ChevronLeft" size={20} />
                </button>
                <button
                  type="button"
                  onClick={nextTestimonial}
                  className="p-3 rounded-2xl bg-white border border-slate-100 hover:border-cmyk-magenta text-slate-500 hover:text-cmyk-magenta shadow-md hover:shadow-lg transition-all duration-300 pointer-events-auto active:scale-95 cursor-pointer"
                  aria-label="Testimoni berikutnya"
                  id="testimonial-next-btn"
                >
                  <LucideIcon name="ChevronRight" size={20} />
                </button>
              </div>

              {/* Carousel navigation controls for mobile (below card) */}
              <div className="flex sm:hidden justify-center gap-4 mt-6">
                <button
                  type="button"
                  onClick={prevTestimonial}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs"
                  id="testimonial-mobile-prev"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={nextTestimonial}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs"
                  id="testimonial-mobile-next"
                >
                  Berikutnya
                </button>
              </div>

              {/* Indicator dots */}
              <div className="flex justify-center gap-2 mt-8">
                {displayList.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveIndex(index)}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      activeIndex === index
                        ? "w-8 bg-cmyk-magenta"
                        : "w-2 bg-slate-300 hover:bg-slate-400"
                    }`}
                    aria-label={`Lihat slide ${index + 1}`}
                    id={`testimonial-dot-${index}`}
                  ></button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
