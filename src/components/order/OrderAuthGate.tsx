import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  Check,
  Printer,
  ShieldCheck,
  AlertCircle,
  Loader2,
} from "lucide-react";
import type { OnlineOrderProfile, OrderAuthSession } from "../../types";
import { isGoogleOrderAuthConfigured } from "../../lib/googleOrderAuth";

interface OrderAuthGateProps {
  mode: "welcome" | "onboarding_wa";
  session: OrderAuthSession | null;
  initialProfile: OnlineOrderProfile;
  authLoading: boolean;
  authError: string | null;
  onGoogleSignIn: () => void;
  onBrowseCatalogAsGuest: () => void;
  onCompleteOnboarding: (name: string, whatsappNumber: string) => void;
  onBackToWelcome?: () => void;
}

export default function OrderAuthGate({
  mode,
  session,
  initialProfile,
  authLoading,
  authError,
  onGoogleSignIn,
  onBrowseCatalogAsGuest,
  onCompleteOnboarding,
  onBackToWelcome,
}: OrderAuthGateProps) {
  const [showQuickForm, setShowQuickForm] = useState(mode === "onboarding_wa");
  const [customerName, setCustomerName] = useState(
    () => initialProfile.customerName || session?.name || ""
  );
  const [whatsappNumber, setWhatsappNumber] = useState(
    () => initialProfile.whatsappNumber || ""
  );
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmitQuickForm = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = customerName.trim();
    const cleanWa = whatsappNumber.trim();
    const waDigits = cleanWa.replace(/\D/g, "");

    if (!cleanName) {
      setFormError("Masukkan nama Anda atau nama usaha agar mudah dicatat.");
      return;
    }
    if (waDigits.length < 9) {
      setFormError(
        "Masukkan nomor WhatsApp aktif yang valid (minimal 9 digit angka)."
      );
      return;
    }

    setFormError(null);
    onCompleteOnboarding(cleanName, cleanWa);
  };

  if (mode === "onboarding_wa" || showQuickForm) {
    const isGoogleOnboarding = mode === "onboarding_wa" && session?.mode === "google";
    return (
      <div className="min-h-[calc(100vh-80px)] bg-slate-50 flex items-center justify-center px-4 py-10 pt-[88px]">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="grid grid-cols-4 h-1 w-full" aria-hidden="true">
            <div className="bg-cmyk-cyan" />
            <div className="bg-cmyk-magenta" />
            <div className="bg-cmyk-yellow" />
            <div className="bg-cmyk-key" />
          </div>

          <form onSubmit={handleSubmitQuickForm} className="p-6 sm:p-7 space-y-5">
            {isGoogleOnboarding && session && (
              <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                {session.avatarUrl ? (
                  <img
                    src={session.avatarUrl}
                    alt={session.name || "Akun Google"}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-full object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-rose-50 text-cmyk-magenta font-display font-bold flex items-center justify-center shrink-0">
                    {(session.name || "N").slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm text-slate-900 truncate">
                    {session.name || "Pelanggan Google"}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {session.email}
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <h1 className="font-display font-bold text-xl text-slate-900 leading-snug">
                {isGoogleOnboarding
                  ? "Lengkapi Nomor WhatsApp Anda"
                  : "Mulai Pesan Cetak Online"}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Nomor WhatsApp dipakai untuk koordinasi revisi file desain dan
                info pesanan siap ambil. Disimpan hanya di perangkat ini.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="gate-customer-name"
                  className="block text-xs font-bold text-slate-800"
                >
                  Nama Panggilan / Nama Usaha{" "}
                  <span className="text-cmyk-magenta">*</span>
                </label>
                <input
                  id="gate-customer-name"
                  type="text"
                  autoComplete="name"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="Contoh: Budi Santoso / Kopi Nala"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="gate-customer-wa"
                  className="block text-xs font-bold text-slate-800"
                >
                  Nomor WhatsApp Aktif{" "}
                  <span className="text-cmyk-magenta">*</span>
                </label>
                <input
                  id="gate-customer-wa"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={whatsappNumber}
                  onChange={(e) => {
                    setWhatsappNumber(e.target.value);
                    setFormError(null);
                  }}
                  placeholder="Contoh: 081234567890"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                />
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              <button
                type="submit"
                id="order-onboarding-submit-btn"
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-cmyk-magenta hover:bg-cmyk-magenta-hover text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all cursor-pointer"
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>Simpan &amp; Masuk Katalog</span>
              </button>

              {mode === "welcome" && (
                <button
                  type="button"
                  onClick={() => {
                    setShowQuickForm(false);
                    onBackToWelcome?.();
                  }}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Kembali
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-80px)] bg-slate-50 flex items-center justify-center px-4 py-10 pt-[88px]">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="grid grid-cols-4 h-1 w-full" aria-hidden="true">
          <div className="bg-cmyk-cyan" />
          <div className="bg-cmyk-magenta" />
          <div className="bg-cmyk-yellow" />
          <div className="bg-cmyk-key" />
        </div>

        <div className="p-6 sm:p-7 space-y-6">
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-200/80 text-cmyk-magenta flex items-center justify-center">
              <Printer className="w-5 h-5" />
            </div>

            <div className="space-y-1.5">
              <h1 className="font-display font-black text-2xl text-slate-900 tracking-tight leading-snug text-balance">
                Masuk untuk Mulai Cetak &amp; Pantau Pesanan
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Susun ukuran, bahan, dan finishing cetak dengan cepat lalu kirim
                langsung ke WhatsApp Admin Nala Media.
              </p>
            </div>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          <div className="space-y-3">
            {isGoogleOrderAuthConfigured ? (
              <>
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={onGoogleSignIn}
                  id="order-google-signin-btn"
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-white border border-slate-300 hover:border-slate-400 hover:bg-slate-50 disabled:opacity-60 text-slate-900 text-sm font-bold inline-flex items-center justify-center gap-2.5 shadow-xs transition-all cursor-pointer"
                >
                  {authLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-cmyk-magenta" />
                  ) : (
                    <svg
                      className="w-4 h-4 shrink-0"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                  )}
                  <span>
                    {authLoading ? "Menghubungkan..." : "Lanjutkan dengan Google"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowQuickForm(true)}
                  id="order-start-guest-btn"
                  className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-cmyk-magenta hover:bg-cmyk-magenta-hover text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all cursor-pointer"
                >
                  <span>Mulai Pesan Sekarang</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setShowQuickForm(true)}
                id="order-start-now-btn"
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-cmyk-magenta hover:bg-cmyk-magenta-hover text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all cursor-pointer"
              >
                <span>Mulai Pesan Sekarang</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            )}

            <button
              type="button"
              onClick={onBrowseCatalogAsGuest}
              id="order-browse-catalog-btn"
              className="w-full min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-600 hover:text-cmyk-magenta hover:bg-rose-50/70 transition-colors cursor-pointer"
            >
              Lihat Katalog Dulu
            </button>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed flex items-start gap-2 pt-2 border-t border-slate-100">
            <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <span>
              Profil &amp; riwayat pesanan tersimpan lokal di browser perangkat
              ini agar Anda tidak perlu mengetik ulang saat memesan lagi.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
