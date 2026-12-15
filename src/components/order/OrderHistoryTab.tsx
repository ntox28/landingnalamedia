import { useState } from "react";
import {
  Copy,
  Check,
  Send,
  RotateCcw,
  Trash2,
  ExternalLink,
  Search,
  History,
  FileText,
} from "lucide-react";
import type { AppRoute, OnlineOrderHistoryEntry } from "../../types";
import {
  buildOnlineOrderWhatsAppUrl,
  formatOrderTimestamp,
  formatPickupMethodLabel,
  validateOptionalDesignLink,
} from "../../lib/onlineOrder";

interface OrderHistoryTabProps {
  history: OnlineOrderHistoryEntry[];
  adminWhatsappNumber: string;
  onDeleteEntry: (localOrderRef: string) => void;
  onClearHistory: () => void;
  onReorderToCart: (entry: OnlineOrderHistoryEntry) => void;
  onNavigate: (route: AppRoute) => void;
}

export default function OrderHistoryTab({
  history,
  adminWhatsappNumber,
  onDeleteEntry,
  onClearHistory,
  onReorderToCart,
  onNavigate,
}: OrderHistoryTabProps) {
  const [copiedRef, setCopiedRef] = useState<string | null>(null);
  const [expandedRef, setExpandedRef] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const handleCopyText = async (entry: OnlineOrderHistoryEntry) => {
    try {
      await navigator.clipboard.writeText(entry.formattedText);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = entry.formattedText;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopiedRef(entry.localOrderRef);
    setTimeout(() => setCopiedRef(null), 2200);
  };

  return (
    <div className="space-y-5">
      {/* Link to Live Production Tracking */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold text-cmyk-magenta">
            Sudah Mendapat Nomor Nota dari Admin?
          </p>
          <h2 className="font-display font-bold text-base text-slate-900">
            Pantau Progres Cetak Real-Time
          </h2>
          <p className="text-xs text-slate-600">
            Cek tahapan produksi mulai dari antrian, proses cetak, hingga siap ambil di workshop.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("track")}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-cmyk-magenta text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Search className="w-4 h-4" />
          <span>Cek Status Order</span>
        </button>
      </div>

      {/* Header Riwayat Lokal */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-lg text-slate-900">
            Riwayat Pesanan Lokal
          </h2>
          <p className="text-xs text-slate-500">
            Tersimpan khusus di browser perangkat ini (maksimal 15 pesanan terakhir).
          </p>
        </div>

        {history.length > 0 && (
          confirmClearAll ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmClearAll(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer whitespace-nowrap"
              >
                Ya, Hapus Semua
              </button>
              <button
                type="button"
                onClick={() => setConfirmClearAll(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 cursor-pointer whitespace-nowrap"
              >
                Batal
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="text-xs font-semibold text-slate-500 hover:text-rose-600 transition-colors cursor-pointer whitespace-nowrap"
            >
              Bersihkan Riwayat
            </button>
          )
        )}
      </div>

      {/* List Riwayat */}
      {history.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-2.5">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <History className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-slate-800">
            Belum ada riwayat pesanan di perangkat ini
          </p>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Setiap kali Anda menyalin ringkasan atau mengirim order ke WhatsApp CS, catatannya otomatis tersimpan di sini agar mudah dipesan ulang.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((entry) => {
            const linkCheck = validateOptionalDesignLink(entry.designLink);
            const safeLink = linkCheck.isValid ? linkCheck.sanitized : "";
            const waUrl = buildOnlineOrderWhatsAppUrl(
              adminWhatsappNumber,
              entry.formattedText
            );
            const isExpanded = expandedRef === entry.localOrderRef;
            const isCopied = copiedRef === entry.localOrderRef;

            return (
              <article
                key={entry.localOrderRef}
                className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      <span className="font-mono font-bold text-cmyk-magenta tabular-nums">
                        {entry.localOrderRef}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-slate-500 tabular-nums">
                        {formatOrderTimestamp(entry.createdAt)}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="font-semibold text-slate-700">
                        {entry.channel === "whatsapp"
                          ? "Dikirim ke WA"
                          : "Disalin"}
                      </span>
                    </div>

                    <h3 className="font-display font-bold text-sm sm:text-base text-slate-900">
                      {entry.itemsSummary || `${entry.itemCount} item pesanan`}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span>{entry.customerName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatPickupMethodLabel(entry.pickupMethod)}</span>
                      {safeLink && !safeLink.startsWith("/") && (
                        <>
                          <span aria-hidden="true">·</span>
                          <a
                            href={safeLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-cmyk-magenta hover:underline font-semibold"
                          >
                            <span>Link Desain</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.localOrderRef)}
                    className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                    aria-label={`Hapus riwayat ${entry.localOrderRef}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {isExpanded && (
                  <pre className="p-3.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-words overflow-x-auto">
                    {entry.formattedText}
                  </pre>
                )}

                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyText(entry)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Salin Teks</span>
                      </>
                    )}
                  </button>

                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-cmyk-magenta hover:bg-cmyk-magenta-hover text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Kirim Ulang WA</span>
                  </a>

                  {entry.items.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onReorderToCart(entry)}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Pesan Lagi</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedRef(isExpanded ? null : entry.localOrderRef)
                    }
                    className="min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 transition-colors cursor-pointer ml-auto whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{isExpanded ? "Sembunyikan" : "Lihat Teks"}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
