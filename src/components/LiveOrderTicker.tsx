import { useState, useEffect, type MouseEvent } from "react";
import type { AppRoute, LiveOrderTickerItem } from "../types";
import { fetchLatestOrderTicker } from "../lib/supabase";
import LucideIcon from "./LucideIcon";

interface LiveOrderTickerProps {
  onNavigate?: (route: AppRoute) => void;
}

const CHECK_ORDER_URL = "https://nalamedia.com/cek-order";
const ROTATION_INTERVAL_MS = 4500;
const FADE_DURATION_MS = 220;

function getStatusBadgeClass(status: string): string {
  switch (status.trim().toLowerCase()) {
    case "belum diproses":
      return "bg-slate-100 text-slate-700 border-slate-200";
    case "dalam antrian":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "proses cetak":
      return "bg-rose-50 text-cmyk-magenta border-rose-200";
    case "siap ambil":
      return "bg-teal-50 text-teal-800 border-teal-200";
    case "telah dikirim":
      return "bg-emerald-50 text-emerald-900 border-emerald-200";
    default:
      return "bg-slate-100 text-slate-700 border-slate-200";
  }
}

function pickNextRandomIndex(current: number, total: number): number {
  if (total <= 1) return 0;
  let next = Math.floor(Math.random() * total);
  if (next === current) {
    next = (current + 1 + Math.floor(Math.random() * (total - 1))) % total;
  }
  return next;
}

export default function LiveOrderTicker({ onNavigate }: LiveOrderTickerProps) {
  const [items, setItems] = useState<LiveOrderTickerItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isFading, setIsFading] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  // Fetch 1x saat halaman dimuat (tidak ada polling maupun Realtime)
  useEffect(() => {
    let active = true;
    fetchLatestOrderTicker().then((fetched) => {
      if (!active || fetched.length === 0) return;
      setItems(fetched);
      setCurrentIndex(Math.floor(Math.random() * fetched.length));
    });
    return () => {
      active = false;
    };
  }, []);

  // Rotasi acak halus di sisi klien setiap 4.5 detik, jeda saat hover/focus
  useEffect(() => {
    if (items.length <= 1 || isPaused) return;

    let fadeTimeout: ReturnType<typeof setTimeout> | null = null;
    const interval = setInterval(() => {
      setIsFading(true);
      fadeTimeout = setTimeout(() => {
        setCurrentIndex((prev) => pickNextRandomIndex(prev, items.length));
        setIsFading(false);
      }, FADE_DURATION_MS);
    }, ROTATION_INTERVAL_MS);

    return () => {
      clearInterval(interval);
      if (fadeTimeout) clearTimeout(fadeTimeout);
    };
  }, [items.length, isPaused]);

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (
      onNavigate &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.shiftKey &&
      !e.altKey &&
      e.button === 0
    ) {
      e.preventDefault();
      onNavigate("track");
    }
  };

  const activeItem = items.length > 0 ? items[currentIndex] : null;

  return (
    <a
      href={CHECK_ORDER_URL}
      onClick={handleClick}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      aria-label={
        activeItem
          ? `Cek Status Order — ${activeItem.invoice_number} (${activeItem.status})`
          : "Cek Status Order Pelanggan"
      }
      id="hero-live-order-ticker"
      className="group block min-w-0 flex-1 border-l-4 border-cmyk-yellow pl-4 pr-3 py-1.5 rounded-r-xl text-left cursor-pointer transition-all duration-200 hover:bg-white hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cmyk-magenta"
    >
      {activeItem ? (
        <div
          className={`flex items-center justify-between gap-3 min-w-0 transition-all duration-200 ease-out motion-reduce:transition-none ${
            isFading ? "opacity-0 translate-y-0.5" : "opacity-100 translate-y-0"
          }`}
        >
          {/* Kiri: Nomor Nota (besar) & Ringkasan Item (kecil, truncate) */}
          <div className="min-w-0 flex-1">
            <div className="text-xl sm:text-2xl font-bold text-slate-900 font-mono tabular-nums leading-tight truncate group-hover:text-cmyk-magenta transition-colors">
              {activeItem.invoice_number}
            </div>
            <div
              title={activeItem.item_summary}
              className="mt-0.5 text-[11px] text-slate-500 font-semibold leading-snug overflow-hidden text-ellipsis whitespace-nowrap"
            >
              {activeItem.item_summary}
            </div>
          </div>

          {/* Kanan: Badge Status Pengerjaan */}
          <div className="shrink-0 flex items-center gap-1.5">
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-md border text-[10px] sm:text-[11px] font-bold leading-none whitespace-nowrap ${getStatusBadgeClass(
                activeItem.status
              )}`}
            >
              {activeItem.status}
            </span>
            <LucideIcon
              name="ChevronRight"
              size={14}
              className="text-slate-400 group-hover:text-cmyk-magenta group-hover:translate-x-0.5 transition-all shrink-0 hidden sm:block"
            />
          </div>
        </div>
      ) : (
        /* Fallback aman saat loading, data kosong ([]), atau error RPC */
        <div className="flex items-center justify-between gap-3 min-w-0">
          <div className="min-w-0 flex-1">
            <div className="text-xl sm:text-2xl font-bold text-slate-900 font-mono leading-tight group-hover:text-cmyk-magenta transition-colors truncate">
              INSTANT
            </div>
            <div className="mt-0.5 text-[10px] sm:text-[11px] text-slate-500 uppercase font-bold tracking-wider truncate">
              Cek Status Order
            </div>
          </div>
          <div className="shrink-0 flex items-center gap-1 text-[11px] font-bold text-slate-600 group-hover:text-cmyk-magenta transition-colors whitespace-nowrap">
            <span className="px-2.5 py-1 rounded-md border border-slate-200 bg-slate-100/80 group-hover:border-rose-200 group-hover:bg-rose-50 transition-colors">
              Lacak
            </span>
            <LucideIcon
              name="ChevronRight"
              size={14}
              className="text-slate-400 group-hover:text-cmyk-magenta group-hover:translate-x-0.5 transition-all shrink-0"
            />
          </div>
        </div>
      )}
    </a>
  );
}
