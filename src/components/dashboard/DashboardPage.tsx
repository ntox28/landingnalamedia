import { useState, useEffect, useCallback, type FormEvent } from "react";
import { supabase, isSupabaseConfigured } from "../../lib/supabase";
import { checkDeveloperCmsAccess } from "../../lib/cms";
import type { AppRoute, DeveloperCmsAccess } from "../../types";
import LucideIcon from "../LucideIcon";
import SiteSettingsTab from "./SiteSettingsTab";
import ProductsTab from "./ProductsTab";
import PortfolioTab from "./PortfolioTab";
import TestimonialsTab from "./TestimonialsTab";
import ArticlesTab from "./ArticlesTab";
import BackupRestoreModal from "./BackupRestoreModal";
import BotLimitsTab from "./BotLimitsTab";

interface DashboardPageProps {
  onNavigate: (route: AppRoute, hash?: string, slug?: string | null) => void;
  onContentMutated?: () => void;
}

type CmsTabKey =
  | "settings"
  | "products"
  | "portfolio"
  | "testimonials"
  | "articles"
  | "bot";
type AuthGateState =
  | "checking"
  | "unauthenticated"
  | "denied"
  | "authorized";

export default function DashboardPage({
  onNavigate,
  onContentMutated,
}: DashboardPageProps) {
  const [gateState, setGateState] = useState<AuthGateState>("checking");
  const [developerAccess, setDeveloperAccess] =
    useState<DeveloperCmsAccess | null>(null);
  const [sessionEmail, setSessionEmail] = useState<string>("");
  const [gateError, setGateError] = useState<string | null>(null);

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  // Dashboard UI state
  const [activeTab, setActiveTab] = useState<CmsTabKey>("settings");
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [counts, setCounts] = useState<{
    products?: number;
    portfolio?: number;
    testimonials?: number;
    articles?: number;
  }>({});

  const verifyCurrentSessionAndAccess = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured) {
      setGateState("unauthenticated");
      return;
    }

    setGateState("checking");
    setGateError(null);

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session) {
        setDeveloperAccess(null);
        setSessionEmail("");
        setGateState("unauthenticated");
        return;
      }

      const currentEmail = session.user?.email || "";
      setSessionEmail(currentEmail);

      const { access, errorMessage } = await checkDeveloperCmsAccess(
        currentEmail
      );

      if (errorMessage) {
        setGateError(errorMessage);
        setDeveloperAccess({
          allowed: false,
          full_name: "",
          email: currentEmail,
          role: "",
        });
        setGateState("denied");
        return;
      }

      if (access && access.allowed === true) {
        setDeveloperAccess(access);
        setGateState("authorized");
      } else {
        setDeveloperAccess(
          access || {
            allowed: false,
            full_name: "",
            email: currentEmail,
            role: "",
          }
        );
        setGateState("denied");
      }
    } catch {
      setGateError("Gagal memeriksa sesi aktif. Silakan coba muat ulang.");
      setGateState("unauthenticated");
    }
  }, []);

  useEffect(() => {
    verifyCurrentSessionAndAccess();
  }, [verifyCurrentSessionAndAccess]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setLoginError("Masukkan email dan kata sandi akun developer Anda.");
      return;
    }

    setLoginLoading(true);
    setLoginError(null);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error || !data.session) {
        setLoginError(
          error?.message === "Invalid login credentials"
            ? "Email atau kata sandi tidak sesuai. Silakan periksa kembali."
            : error?.message || "Gagal masuk ke akun Supabase."
        );
        setLoginLoading(false);
        return;
      }

      setPassword("");
      setLoginLoading(false);
      await verifyCurrentSessionAndAccess();
    } catch {
      setLoginError("Gangguan koneksi saat proses login. Silakan coba lagi.");
      setLoginLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    setSigningOut(true);
    try {
      await supabase.auth.signOut();
    } finally {
      setSigningOut(false);
      setDeveloperAccess(null);
      setSessionEmail("");
      setGateError(null);
      setLoginError(null);
      setGateState("unauthenticated");
    }
  };

  const navTabs: {
    key: CmsTabKey;
    label: string;
    shortDesc: string;
    icon: string;
    count?: number;
  }[] = [
    {
      key: "settings",
      label: "Profil & Hero",
      shortDesc: "Pengaturan utama & kontak",
      icon: "Settings",
    },
    {
      key: "products",
      label: "Produk / Layanan",
      shortDesc: "Katalog layanan cetak",
      icon: "Package",
      count: counts.products,
    },
    {
      key: "portfolio",
      label: "Katalog Portofolio",
      shortDesc: "Marquee hasil produksi nyata",
      icon: "Image",
      count: counts.portfolio,
    },
    {
      key: "testimonials",
      label: "Testimoni Pelanggan",
      shortDesc: "Ulasan & rating pelanggan",
      icon: "Quote",
      count: counts.testimonials,
    },
    {
      key: "articles",
      label: "Artikel Edukasi",
      shortDesc: "Panduan & blog percetakan",
      icon: "Newspaper",
      count: counts.articles,
    },
    {
      key: "bot",
      label: "Pengaturan Bot AI",
      shortDesc: "Limit request & kuota token",
      icon: "Bot",
    },
  ];

  // Top CMYK hairline accent shared across all dashboard views
  const cmykTopBar = (
    <div className="fixed top-0 left-0 right-0 h-[4px] z-50 flex">
      <div className="h-full w-1/4 bg-cmyk-cyan"></div>
      <div className="h-full w-1/4 bg-cmyk-magenta"></div>
      <div className="h-full w-1/4 bg-cmyk-yellow"></div>
      <div className="h-full w-1/4 bg-cmyk-key"></div>
    </div>
  );

  // State 0: Supabase env missing
  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 pt-10">
        {cmykTopBar}
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <LucideIcon name="AlertCircle" size={24} />
          </div>
          <h1 className="font-display font-bold text-xl text-slate-900">
            Koneksi Supabase Belum Dikonfigurasi
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Tambahkan variabel lingkungan{" "}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
              VITE_SUPABASE_URL
            </code>{" "}
            dan{" "}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">
              VITE_SUPABASE_ANON_KEY
            </code>{" "}
            untuk mengaktifkan CMS Dashboard.
          </p>
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-cmyk-magenta transition-colors cursor-pointer"
          >
            <LucideIcon name="ArrowLeft" size={14} />
            <span>Kembali ke Beranda</span>
          </button>
        </div>
      </div>
    );
  }

  // State 1: Checking session & RPC developer access
  if (gateState === "checking") {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        {cmykTopBar}
        <div className="max-w-sm w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
          <LucideIcon
            name="Loader2"
            size={28}
            className="mx-auto text-cmyk-magenta animate-spin"
          />
          <p className="text-sm font-bold text-slate-900">
            Memverifikasi Sesi Developer
          </p>
          <p className="text-xs text-slate-500">
            Memeriksa autentikasi dan izin akses Dasboard Nala Media...
          </p>
        </div>
      </div>
    );
  }

  // State 2: Unauthenticated -> Email & Password Login Form
  if (gateState === "unauthenticated") {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 pt-12">
        {cmykTopBar}
        <div className="max-w-md w-full space-y-6">
          {/* Brand Header */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2.5 justify-center">
              <div className="flex gap-0.5">
                <div className="w-2 h-7 bg-cmyk-cyan"></div>
                <div className="w-2 h-7 bg-cmyk-magenta"></div>
                <div className="w-2 h-7 bg-cmyk-yellow"></div>
                <div className="w-2 h-7 bg-cmyk-key"></div>
              </div>
              <span className="font-display font-black text-xl tracking-tight text-slate-900">
                DASHBOARD NALA MEDIA
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Panel pengelolaan konten landing page &amp; artikel edukasi cetak.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-7 sm:p-8 space-y-6">
            <div>
              <h1 className="font-display font-bold text-xl text-slate-900">
                Masuk Dashboard Nalamedia
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                Gunakan akun Admin yang terdaftar sebagai tim developer Nalamedia.
              </p>
            </div>

            {loginError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-3 text-xs text-rose-700 font-medium"
              >
                <LucideIcon
                  name="AlertCircle"
                  size={16}
                  className="shrink-0 mt-0.5"
                />
                <span>{loginError}</span>
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="cms_login_email"
                  className="block text-xs font-bold text-slate-700"
                >
                  Email
                </label>
                <input
                  id="cms_login_email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="developer@nalamedia.com"
                  className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="cms_login_password"
                  className="block text-xs font-bold text-slate-700"
                >
                  Kata Sandi
                </label>
                <div className="relative">
                  <input
                    id="cms_login_password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    className="w-full bg-white border border-slate-200 rounded-lg pl-3.5 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label={
                      showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"
                    }
                  >
                    <LucideIcon
                      name={showPassword ? "EyeOff" : "Eye"}
                      size={16}
                    />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-bold text-white bg-slate-900 hover:bg-cmyk-magenta disabled:opacity-60 transition-colors cursor-pointer"
              >
                <LucideIcon
                  name={loginLoading ? "Loader2" : "LogIn"}
                  size={16}
                  className={loginLoading ? "animate-spin" : ""}
                />
                <span>{loginLoading ? "Memproses Login..." : "Masuk ke Dasboard"}</span>
              </button>
            </form>
          </div>

          <div className="text-center">
            <button
              type="button"
              onClick={() => onNavigate("home")}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <LucideIcon name="ArrowLeft" size={14} />
              <span>Kembali ke Halaman Utama nalamedia.com</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // State 3: Logged in, but RPC get_current_developer_cms_access returned allowed !== true
  if (gateState === "denied") {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 pt-12">
        {cmykTopBar}
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <LucideIcon name="ShieldAlert" size={28} />
          </div>

          <div className="space-y-2">
            <h1 className="font-display font-bold text-xl text-slate-900">
              Akses Ditolak — Khusus Tim Developer
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Akun{" "}
              <span className="font-semibold text-slate-900">
                {sessionEmail || developerAccess?.email || "yang sedang masuk"}
              </span>{" "}
              tidak memiliki izin developer untuk mengelola konten landing page Nala Media.
            </p>
            {gateError && (
              <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {gateError}
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <LucideIcon
                name={signingOut ? "Loader2" : "LogOut"}
                size={15}
                className={signingOut ? "animate-spin" : ""}
              />
              <span>{signingOut ? "Keluar..." : "Sign Out"}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("home")}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <LucideIcon name="ArrowLeft" size={14} />
              <span>Kembali ke Beranda</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // State 4: Authorized Developer CMS Workspace
  const activeTabMeta = navTabs.find((t) => t.key === activeTab) || navTabs[0];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col pt-[4px]">
      {cmykTopBar}

      {/* Top User Info & Navigation Bar */}
      <header className="sticky top-[4px] z-30 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex gap-0.5 shrink-0">
              <div className="w-1.5 h-6 bg-cmyk-cyan"></div>
              <div className="w-1.5 h-6 bg-cmyk-magenta"></div>
              <div className="w-1.5 h-6 bg-cmyk-yellow"></div>
              <div className="w-1.5 h-6 bg-cmyk-key"></div>
            </div>
            <span className="font-display font-black text-base sm:text-lg tracking-tight text-slate-900 whitespace-nowrap shrink-0">
              Dasboard Nala Media
            </span>
          </div>

          {/* Developer User Info Bar + Sign Out */}
          <div className="flex items-center gap-3 sm:gap-5 min-w-0">
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-600 min-w-0">
              <span className="font-bold text-slate-900 truncate max-w-[160px]">
                {developerAccess?.full_name || "Developer"}
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="truncate max-w-[200px]">
                {developerAccess?.email || sessionEmail}
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="font-mono font-semibold text-cmyk-magenta shrink-0">
                {developerAccess?.role || "developer"}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsBackupModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LucideIcon name="Database" size={14} />
              <span>Backup &amp; Restore</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate("home")}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LucideIcon name="Globe" size={14} />
              <span>Lihat Website</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-rose-600 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LucideIcon
                name={signingOut ? "Loader2" : "LogOut"}
                size={14}
                className={signingOut ? "animate-spin" : ""}
              />
              <span>{signingOut ? "Keluar..." : "Sign Out"}</span>
            </button>
          </div>
        </div>

        {/* Mobile Developer Info Strip */}
        <div className="md:hidden border-t border-slate-100 bg-slate-50/80 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="font-bold text-slate-900">
              {developerAccess?.full_name || "Developer"}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">
              {developerAccess?.email || sessionEmail}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-semibold text-cmyk-magenta">
              {developerAccess?.role || "developer"}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className="font-bold text-slate-700 hover:text-cmyk-magenta whitespace-nowrap cursor-pointer"
          >
            Lihat Website →
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Sidebar Navigation (Desktop) + Horizontal Tabs (Mobile/Tablet) */}
          <aside className="lg:col-span-3 lg:sticky lg:top-24">
            <nav
              aria-label="Menu CMS Dashboard"
              className="flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-1 lg:pb-0"
            >
              {navTabs.map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl text-left transition-colors shrink-0 lg:w-full cursor-pointer border ${
                      isActive
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <LucideIcon
                        name={tab.icon}
                        size={17}
                        className={
                          isActive ? "text-cmyk-cyan shrink-0" : "text-slate-400 shrink-0"
                        }
                      />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold whitespace-nowrap">
                          {tab.label}
                        </div>
                        <div
                          className={`hidden lg:block text-[11px] truncate ${
                            isActive ? "text-slate-300" : "text-slate-400"
                          }`}
                        >
                          {tab.shortDesc}
                        </div>
                      </div>
                    </div>

                    {typeof tab.count === "number" && (
                      <span
                        className={`text-xs font-mono font-bold tabular-nums shrink-0 ${
                          isActive ? "text-slate-300" : "text-slate-400"
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="hidden lg:block mt-5 pt-5 border-t border-slate-200 space-y-2">
              <button
                type="button"
                onClick={() => onNavigate("articles")}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-cmyk-magenta bg-white border border-slate-200 hover:border-slate-300 transition-colors cursor-pointer"
              >
                <span>Buka Halaman /artikel</span>
                <LucideIcon name="ExternalLink" size={13} />
              </button>
            </div>
          </aside>

          {/* Active Tab Content */}
          <div className="lg:col-span-9 min-w-0 space-y-5">
            <div className="pb-4 border-b border-slate-200">
              <h1 className="font-display font-bold text-2xl text-slate-900 tracking-tight">
                {activeTabMeta.label}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                {activeTabMeta.shortDesc} — perubahan tersimpan langsung ke database Supabase.
              </p>
            </div>

            {activeTab === "settings" && (
              <SiteSettingsTab onContentMutated={onContentMutated} />
            )}

            {activeTab === "products" && (
              <ProductsTab
                onContentMutated={onContentMutated}
                onCountChange={(count) =>
                  setCounts((prev) => ({ ...prev, products: count }))
                }
              />
            )}

            {activeTab === "portfolio" && (
              <PortfolioTab
                onContentMutated={onContentMutated}
                onCountChange={(count) =>
                  setCounts((prev) => ({ ...prev, portfolio: count }))
                }
              />
            )}

            {activeTab === "testimonials" && (
              <TestimonialsTab
                onContentMutated={onContentMutated}
                onCountChange={(count) =>
                  setCounts((prev) => ({ ...prev, testimonials: count }))
                }
              />
            )}

            {activeTab === "articles" && (
              <ArticlesTab
                onContentMutated={onContentMutated}
                onCountChange={(count) =>
                  setCounts((prev) => ({ ...prev, articles: count }))
                }
                onNavigate={onNavigate}
              />
            )}

            {activeTab === "bot" && <BotLimitsTab />}
          </div>
        </div>
      </div>

      <BackupRestoreModal
        isOpen={isBackupModalOpen}
        onClose={() => setIsBackupModalOpen(false)}
        onRestored={() => {
          onContentMutated?.();
          window.location.reload();
        }}
      />
    </div>
  );
}
