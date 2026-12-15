import { useState, useEffect, useMemo, type FormEvent } from "react";
import {
  Search,
  ShoppingBag,
  Printer,
  ChevronRight,
  Home,
  Receipt,
  Headphones,
  User,
  Send,
  MapPin,
  Clock,
  Check,
  Trash2,
  Link2,
  Sparkles,
  X,
  ExternalLink,
  AlertCircle,
  LogOut,
  RefreshCw,
  FileSearch,
  Plus,
} from "lucide-react";
import type {
  AppRoute,
  LandingProduct,
  LandingSiteSettings,
  OnlineOrderDraft,
  OnlineOrderDraftItem,
  OnlineOrderHistoryEntry,
  OnlineOrderProduct,
  OnlineOrderProfile,
  OrderAuthSession,
} from "../../types";
import {
  DEFAULT_SITE_SETTINGS,
  buildWhatsAppUrl,
  formatWhatsAppDisplay,
  sanitizeHttpUrl,
} from "../../lib/cms";
import {
  DEFAULT_ORDER_DRAFT,
  DEFAULT_ORDER_PROFILE,
  appendOrderHistory,
  clearAllOnlineOrderLocalData,
  clearOrderAuthSession,
  clearOrderHistoryOnly,
  extractCatalogCategories,
  formatOrderTimestamp,
  formatPricingCategoryLabel,
  loadOrderAuthSession,
  loadOrderDraft,
  loadOrderHistory,
  loadOrderProfile,
  normalizeCatalogProducts,
  removeOrderHistoryEntry,
  saveOrderAuthSession,
  saveOrderDraft,
  saveOrderProfile,
  validateOptionalDesignLink,
} from "../../lib/onlineOrder";
import {
  deriveGoogleAccountId,
  isGoogleOrderAuthConfigured,
  signInWithGoogleClientSide,
} from "../../lib/googleOrderAuth";
import ProductConfigModal from "./ProductConfigModal";
import CartCheckoutDrawer from "./CartCheckoutDrawer";
import OrderHistoryTab from "./OrderHistoryTab";
import OrderAuthGate from "./OrderAuthGate";

interface OnlineOrderPageProps {
  products?: LandingProduct[] | null;
  siteSettings?: LandingSiteSettings;
  initialProductId?: string | null;
  onInitialProductHandled?: () => void;
  onNavigate: (route: AppRoute, hash?: string, slug?: string | null) => void;
  onOpenBriefBuilder?: () => void;
}

type OrderSubTab = "beranda" | "pesanan" | "bantuan" | "profil";

export default function OnlineOrderPage({
  products = null,
  siteSettings = DEFAULT_SITE_SETTINGS,
  initialProductId = null,
  onInitialProductHandled,
  onNavigate,
  onOpenBriefBuilder,
}: OnlineOrderPageProps) {
  const [authSession, setAuthSession] = useState<OrderAuthSession | null>(() => {
    const existing = loadOrderAuthSession();
    if (existing) return existing;
    if (initialProductId) {
      const guestSession: OrderAuthSession = {
        mode: "guest",
        accountId: "guest",
        loggedInAt: new Date().toISOString(),
      };
      saveOrderAuthSession(guestSession);
      return guestSession;
    }
    return null;
  });

  const activeAccountId = authSession?.accountId || "guest";

  const [activeTab, setActiveTab] = useState<OrderSubTab>("beranda");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Auth UI state
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // LocalStorage state (strictly isolated under `nalamedia_order_*`)
  const [profile, setProfile] = useState<OnlineOrderProfile>(() =>
    loadOrderProfile(activeAccountId)
  );
  const [draft, setDraft] = useState<OnlineOrderDraft>(() =>
    loadOrderDraft(activeAccountId)
  );
  const [history, setHistory] = useState<OnlineOrderHistoryEntry[]>(() =>
    loadOrderHistory(activeAccountId)
  );

  // Modal / Drawer UI states
  const [configProduct, setConfigProduct] = useState<OnlineOrderProduct | null>(
    null
  );
  const [editingDraftItem, setEditingDraftItem] =
    useState<OnlineOrderDraftItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Profile form feedback
  const [profileSavedNotice, setProfileSavedNotice] = useState(false);
  const [profileLinkError, setProfileLinkError] = useState<string | null>(null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [confirmResetLocal, setConfirmResetLocal] = useState(false);

  const catalogProducts = useMemo(
    () => normalizeCatalogProducts(products),
    [products]
  );

  const categories = useMemo(
    () => ["Semua", ...extractCatalogCategories(catalogProducts)],
    [catalogProducts]
  );

  // Sinkronkan state lokal saat akun aktif berganti
  useEffect(() => {
    setProfile(loadOrderProfile(activeAccountId));
    setDraft(loadOrderDraft(activeAccountId));
    setHistory(loadOrderHistory(activeAccountId));
    setConfirmLogout(false);
    setConfirmResetLocal(false);
  }, [activeAccountId]);

  // Handle pre-selected product when user clicked a product card from the landing page
  useEffect(() => {
    if (!initialProductId || catalogProducts.length === 0) return;
    if (!authSession) {
      const guestSession: OrderAuthSession = {
        mode: "guest",
        accountId: "guest",
        loggedInAt: new Date().toISOString(),
      };
      saveOrderAuthSession(guestSession);
      setAuthSession(guestSession);
    }
    const match = catalogProducts.find((p) => p.id === initialProductId);
    if (match) {
      setActiveTab("beranda");
      setEditingDraftItem(null);
      setConfigProduct(match);
    }
    onInitialProductHandled?.();
  }, [initialProductId, catalogProducts, onInitialProductHandled, authSession]);

  // Reset selected category if CMS update removes it
  useEffect(() => {
    if (selectedCategory !== "Semua" && !categories.includes(selectedCategory)) {
      setSelectedCategory("Semua");
    }
  }, [categories, selectedCategory]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  };

  const handleUpdateProfile = (next: OnlineOrderProfile) => {
    setProfile(next);
    saveOrderProfile(next, activeAccountId);
  };

  const handleUpdateDraft = (next: OnlineOrderDraft) => {
    setDraft(next);
    saveOrderDraft(next, activeAccountId);
  };

  const handleGoogleSignIn = async (selectAccount = false) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const user = await signInWithGoogleClientSide({ selectAccount });
      const nextAccountId = deriveGoogleAccountId(user.sub);
      const nextSession: OrderAuthSession = {
        mode: "google",
        accountId: nextAccountId,
        googleSub: user.sub,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        loggedInAt: new Date().toISOString(),
      };

      const existingTargetProfile = loadOrderProfile(nextAccountId);
      const mergedProfile: OnlineOrderProfile = {
        ...existingTargetProfile,
        customerName: existingTargetProfile.customerName || user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        googleSub: user.sub,
        updatedAt: new Date().toISOString(),
      };
      saveOrderProfile(mergedProfile, nextAccountId);

      // Pindahkan keranjang tamu jika akun Google belum punya draf aktif
      if (authSession?.mode === "guest" && draft.items.length > 0) {
        const targetDraft = loadOrderDraft(nextAccountId);
        if (targetDraft.items.length === 0) {
          saveOrderDraft(draft, nextAccountId);
        }
      }

      saveOrderAuthSession(nextSession);
      setAuthSession(nextSession);
      setProfile(mergedProfile);
      setDraft(loadOrderDraft(nextAccountId));
      setHistory(loadOrderHistory(nextAccountId));
      showToast(`Masuk sebagai ${user.name}.`);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Gagal masuk dengan akun Google. Silakan coba lagi.";
      setAuthError(message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleBrowseCatalogAsGuest = () => {
    setAuthError(null);
    const guestSession: OrderAuthSession = {
      mode: "guest",
      accountId: "guest",
      loggedInAt: new Date().toISOString(),
    };
    saveOrderAuthSession(guestSession);
    setAuthSession(guestSession);
  };

  const handleCompleteOnboarding = (name: string, whatsappNumber: string) => {
    const targetId = authSession?.accountId || "guest";
    if (!authSession) {
      const guestSession: OrderAuthSession = {
        mode: "guest",
        accountId: "guest",
        name,
        loggedInAt: new Date().toISOString(),
      };
      saveOrderAuthSession(guestSession);
      setAuthSession(guestSession);
    }

    const baseProfile = loadOrderProfile(targetId);
    const nextProfile: OnlineOrderProfile = {
      ...baseProfile,
      customerName: name,
      whatsappNumber,
      email: authSession?.email || baseProfile.email || "",
      avatarUrl: authSession?.avatarUrl || baseProfile.avatarUrl || "",
      googleSub: authSession?.googleSub || baseProfile.googleSub || "",
      updatedAt: new Date().toISOString(),
    };
    saveOrderProfile(nextProfile, targetId);
    setProfile(nextProfile);
    showToast(`Selamat datang, ${name}.`);
  };

  const handleLogoutSession = () => {
    clearOrderAuthSession();
    setAuthSession(null);
    setConfirmLogout(false);
    setActiveTab("beranda");
    setAuthError(null);
  };

  const handleConfirmProductConfig = (
    item: OnlineOrderDraftItem,
    isEdit: boolean
  ) => {
    const nextItems = isEdit
      ? draft.items.map((existing) =>
          existing.draftItemId === item.draftItemId ? item : existing
        )
      : [...draft.items, item];

    handleUpdateDraft({
      ...draft,
      items: nextItems,
    });

    setConfigProduct(null);
    setEditingDraftItem(null);
    showToast(
      isEdit
        ? `Spesifikasi "${item.productTitle}" diperbarui.`
        : `"${item.productTitle}" ditambahkan ke keranjang.`
    );
  };

  const handleOpenEditFromCart = (item: OnlineOrderDraftItem) => {
    const matched =
      catalogProducts.find((p) => p.id === item.productId) ||
      ({
        id: item.productId || item.draftItemId,
        title: item.productTitle,
        categoryBadge: item.categoryBadge || "Layanan Cetak",
        primaryCategory: item.categoryBadge || "Layanan Cetak",
        shortDescription: "",
        specPriceText: item.specPriceText,
        imageUrl: item.imageUrl,
        sortOrder: 0,
        fromCms: false,
        orderConfig: {
          pricingCategory: item.pricingCategory,
          materials: [item.material || "Bahan Standar"],
          finishings: [item.finishing || "Tanpa Finishing"],
        },
        hasExplicitOrderConfig: false,
      } satisfies OnlineOrderProduct);

    setCartOpen(false);
    setEditingDraftItem(item);
    setConfigProduct(matched);
  };

  const handleRecordHistory = (entry: OnlineOrderHistoryEntry) => {
    const updated = appendOrderHistory(entry, activeAccountId);
    setHistory(updated);
  };

  const handleDeleteHistoryEntry = (localOrderRef: string) => {
    const updated = removeOrderHistoryEntry(localOrderRef, activeAccountId);
    setHistory(updated);
  };

  const handleClearHistory = () => {
    clearOrderHistoryOnly(activeAccountId);
    setHistory([]);
    showToast("Riwayat pesanan lokal berhasil dibersihkan.");
  };

  const handleReorderToCart = (entry: OnlineOrderHistoryEntry) => {
    handleUpdateDraft({
      ...draft,
      items: entry.items.map((it) => ({
        ...it,
        draftItemId: `${it.productId || "item"}-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 6)}`,
      })),
      pickupMethod: entry.pickupMethod,
      designLink: entry.designLink,
      generalNote: entry.generalNote,
    });
    setCartOpen(true);
    showToast("Item dari riwayat dimuat ke keranjang.");
  };

  const handleProfileFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    const linkCheck = validateOptionalDesignLink(profile.defaultDesignLink);
    if (!linkCheck.isValid) {
      setProfileLinkError(
        "Demi keamanan, gunakan link https:// resmi dari Google Drive atau Canva."
      );
      return;
    }
    setProfileLinkError(null);
    const cleaned: OnlineOrderProfile = {
      ...profile,
      customerName: profile.customerName.trim(),
      whatsappNumber: profile.whatsappNumber.trim(),
      defaultDesignLink: linkCheck.sanitized,
      savedAddress: (profile.savedAddress || "").trim(),
      defaultUnit: profile.defaultUnit === "m" ? "m" : "cm",
      updatedAt: new Date().toISOString(),
    };
    handleUpdateProfile(cleaned);
    setProfileSavedNotice(true);
    setTimeout(() => setProfileSavedNotice(false), 2500);
  };

  const handleResetAllLocalData = () => {
    clearAllOnlineOrderLocalData(activeAccountId);
    setProfile({
      ...DEFAULT_ORDER_PROFILE,
      email: authSession?.email || "",
      avatarUrl: authSession?.avatarUrl || "",
      googleSub: authSession?.googleSub || "",
      customerName: authSession?.name || "",
    });
    setDraft({ ...DEFAULT_ORDER_DRAFT });
    setHistory([]);
    setConfirmResetLocal(false);
    showToast("Seluruh data lokal Online Order untuk sesi ini telah direset.");
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogProducts.filter((item) => {
      const matchesCategory =
        selectedCategory === "Semua" ||
        item.primaryCategory.toLowerCase() === selectedCategory.toLowerCase();
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.categoryBadge.toLowerCase().includes(q) ||
        item.shortDescription.toLowerCase().includes(q) ||
        item.specPriceText.toLowerCase().includes(q)
      );
    });
  }, [catalogProducts, selectedCategory, searchQuery]);

  const totalCartItems = draft.items.length;
  const totalCartUnits = draft.items.reduce((sum, item) => sum + item.qty, 0);
  const latestHistory = history[0] || null;
  const displayName =
    profile.customerName.trim() || authSession?.name?.trim() || "";

  const waConsultUrl = buildWhatsAppUrl(
    siteSettings.whatsapp_number,
    "Halo Admin Nala Media, saya sedang melihat halaman Online Order dan ingin konsultasi bahan/ukuran cetak. Bisa dibantu?"
  );
  const safeMapsUrl = sanitizeHttpUrl(
    siteSettings.maps_url,
    DEFAULT_SITE_SETTINGS.maps_url
  );

  // Tahap 1 & 2: Gerbang masuk / Onboarding WA khusus akun Google baru (1x saja)
  if (!authSession) {
    return (
      <OrderAuthGate
        mode="welcome"
        session={null}
        initialProfile={profile}
        authLoading={authLoading}
        authError={authError}
        onGoogleSignIn={() => void handleGoogleSignIn(false)}
        onBrowseCatalogAsGuest={handleBrowseCatalogAsGuest}
        onCompleteOnboarding={handleCompleteOnboarding}
        onBackToWelcome={() => setAuthError(null)}
      />
    );
  }

  if (authSession.mode === "google" && !profile.whatsappNumber.trim()) {
    return (
      <OrderAuthGate
        mode="onboarding_wa"
        session={authSession}
        initialProfile={profile}
        authLoading={authLoading}
        authError={authError}
        onGoogleSignIn={() => void handleGoogleSignIn(false)}
        onBrowseCatalogAsGuest={handleBrowseCatalogAsGuest}
        onCompleteOnboarding={handleCompleteOnboarding}
      />
    );
  }

  const subTabs: Array<{
    key: OrderSubTab;
    label: string;
    icon: typeof Home;
    badge?: number;
  }> = [
    { key: "beranda", label: "Beranda", icon: Home },
    {
      key: "pesanan",
      label: "Pesanan",
      icon: Receipt,
      badge: history.length > 0 ? history.length : undefined,
    },
    { key: "bantuan", label: "Bantuan", icon: Headphones },
    { key: "profil", label: "Profil", icon: User },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pt-[70px] sm:pt-[76px] pb-36 md:pb-24">
      {/* Compact Sticky Order Header (Greeting + Tabs + Search + Category Filter) */}
      <div className="bg-white border-b border-slate-200 sticky top-[62px] sm:top-[68px] z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 sm:py-3 space-y-2.5">
          {/* Top Row: Personal Greeting + Desktop Tabs + Status & Cart Actions */}
          <div className="flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => setActiveTab("profil")}
              className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
              title="Lihat profil pemesan"
            >
              {authSession.avatarUrl ? (
                <img
                  src={authSession.avatarUrl}
                  alt={displayName || "Profil"}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200/80 text-cmyk-magenta font-display font-bold text-sm flex items-center justify-center shrink-0">
                  {displayName ? displayName.slice(0, 1).toUpperCase() : "N"}
                </div>
              )}
              <div className="min-w-0">
                <p className="font-display font-bold text-sm sm:text-[15px] text-slate-900 leading-tight truncate group-hover:text-cmyk-magenta transition-colors">
                  {displayName ? `Halo, ${displayName}` : "Order Online Nala Media"}
                </p>
                <p className="text-[11px] text-slate-500 leading-tight truncate">
                  {authSession.mode === "google" && authSession.email
                    ? authSession.email
                    : profile.whatsappNumber
                      ? `WA: ${profile.whatsappNumber}`
                      : "Mode Tamu · Ketuk untuk lengkapi profil"}
                </p>
              </div>
            </button>

            {/* Desktop Sub-Tab Switcher */}
            <nav
              aria-label="Navigasi ruang order"
              className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80"
            >
              {subTabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? "bg-white text-cmyk-magenta shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                    {tab.badge !== undefined && (
                      <span className="font-mono text-[11px] tabular-nums text-slate-400">
                        ({tab.badge})
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate("track")}
                aria-label="Cek status pesanan dengan nomor nota"
                title="Cek Status Nota"
                className="min-h-[40px] min-w-[40px] sm:px-3 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-cmyk-magenta inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <FileSearch className="w-4 h-4 shrink-0" />
                <span className="hidden lg:inline text-xs font-bold whitespace-nowrap">
                  Cek Nota
                </span>
              </button>

              {/* Cart Trigger Button with Live Numeric Counter */}
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                aria-label={`Keranjang pesanan (${totalCartItems} item)`}
                id="order-cart-trigger-btn"
                className="relative min-h-[40px] px-3 sm:px-3.5 rounded-xl bg-white border border-slate-200 hover:border-cmyk-magenta text-slate-800 hover:text-cmyk-magenta inline-flex items-center gap-2 transition-colors active:scale-[0.97] cursor-pointer shrink-0"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline text-xs font-bold whitespace-nowrap">
                  Keranjang
                </span>
                <span
                  className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-mono font-bold tabular-nums inline-flex items-center justify-center ${
                    totalCartItems > 0
                      ? "bg-cmyk-magenta text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {totalCartItems}
                </span>
              </button>
            </div>
          </div>

          {/* Search Bar & Dynamic CMS Category Chips (Visible on Beranda tab) */}
          {activeTab === "beranda" && (
            <div className="space-y-2">
              <div className="relative flex items-center bg-slate-100/90 border border-slate-200 focus-within:border-cmyk-magenta focus-within:bg-white rounded-xl min-h-[42px] transition-colors">
                <Search className="w-4 h-4 text-slate-400 ml-3.5 shrink-0 pointer-events-none" />
                <input
                  id="order-catalog-search"
                  type="search"
                  aria-label="Cari produk cetak"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari banner, spanduk, stiker, kartu nama, paket..."
                  className="w-full bg-transparent border-0 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Hapus pencarian"
                    className="min-w-[36px] min-h-[36px] mr-1 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Dynamic Interactive Category Filter Buttons */}
              <div
                role="tablist"
                aria-label="Filter kategori produk cetak"
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
              >
                {categories.map((cat) => {
                  const isActive = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSelectedCategory(cat)}
                      className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? "bg-cmyk-magenta text-white shadow-xs"
                          : "bg-slate-100/80 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Main Content Container */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-5 space-y-5">
        {/* Toast Feedback */}
        {toastMessage && (
          <div
            role="status"
            className="rounded-xl bg-slate-900 text-white px-4 py-3 text-xs sm:text-sm font-semibold flex items-center justify-between gap-3 shadow-md"
          >
            <div className="flex items-center gap-2 min-w-0">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="truncate">{toastMessage}</span>
            </div>
            {totalCartItems > 0 && (
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="text-xs font-bold text-cmyk-cyan hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Lihat Keranjang
              </button>
            )}
          </div>
        )}

        {/* TAB 1: BERANDA */}
        {activeTab === "beranda" && (
          <>
            {/* Compact Status / Action Bar (Keeps Catalog Above the Fold on Mobile) */}
            {latestHistory ? (
              <section aria-label="Pesanan lokal terakhir">
                <button
                  type="button"
                  onClick={() => setActiveTab("pesanan")}
                  className="w-full text-left bg-white border border-slate-200 hover:border-cmyk-magenta/50 rounded-2xl px-4 py-3 flex items-center justify-between gap-3 transition-colors shadow-xs cursor-pointer"
                >
                  <div className="min-w-0 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                      <Receipt className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-slate-600 truncate">
                        <span className="font-mono font-bold text-cmyk-magenta tabular-nums">
                          {latestHistory.localOrderRef}
                        </span>
                        <span aria-hidden="true" className="mx-1.5 text-slate-300">
                          ·
                        </span>
                        <span className="font-semibold text-slate-800">
                          {latestHistory.channel === "whatsapp"
                            ? "Terkirim ke WA"
                            : "Ringkasan Disalin"}
                        </span>
                        <span aria-hidden="true" className="mx-1.5 text-slate-300">
                          ·
                        </span>
                        <span className="tabular-nums text-slate-500">
                          {formatOrderTimestamp(latestHistory.createdAt)}
                        </span>
                      </p>
                      <p className="font-display font-bold text-xs sm:text-sm text-slate-900 truncate mt-0.5">
                        {latestHistory.itemsSummary}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-cmyk-magenta inline-flex items-center gap-0.5 shrink-0">
                    <span className="hidden sm:inline">Riwayat</span>
                    <ChevronRight className="w-4 h-4" />
                  </span>
                </button>
              </section>
            ) : (
              <section aria-label="Info layanan cetak cepat">
                <div className="bg-white border border-slate-200 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-xs">
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm sm:text-base text-slate-900 leading-snug">
                      Cetak Cepat, Warna Akurat
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      Pilih produk, atur ukuran &amp; bahan, lalu salin atau kirim ke WhatsApp CS.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {onOpenBriefBuilder && (
                      <button
                        type="button"
                        onClick={onOpenBriefBuilder}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-rose-50 hover:border-cmyk-magenta/40 text-xs font-bold text-slate-700 hover:text-cmyk-magenta inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-cmyk-magenta shrink-0" />
                        <span>Prompt Desain AI</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigate("track")}
                      className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 inline-flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>Cek Nota</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* Catalog Product Grid (Mobile-First 2 Cols -> 3/4 Cols Desktop) */}
            <section aria-label="Katalog produk cetak">
              <div className="flex items-baseline justify-between gap-3 mb-3">
                <h1 className="font-display font-bold text-base sm:text-lg text-slate-900">
                  {selectedCategory === "Semua"
                    ? "Katalog Produk Cetak"
                    : selectedCategory}
                </h1>
                <span className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                  {filteredProducts.length} produk
                </span>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
                  <Printer className="w-9 h-9 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-800">
                    Produk tidak ditemukan
                  </p>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    Coba kata kunci lain, pilih kategori Semua, atau hubungi Admin CS langsung untuk kebutuhan cetak custom.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setSelectedCategory("Semua");
                      }}
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 cursor-pointer"
                    >
                      Tampilkan Semua Produk
                    </button>
                    <a
                      href={waConsultUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-cmyk-magenta hover:bg-cmyk-magenta-hover text-xs font-bold text-white inline-flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Tanya CS via WA</span>
                    </a>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 items-stretch">
                  {filteredProducts.map((product) => {
                    const showImg = Boolean(
                      product.imageUrl && !brokenImages[product.id]
                    );
                    const inCartCount = draft.items.filter(
                      (i) => i.productId === product.id
                    ).length;

                    return (
                      <article
                        key={product.id}
                        className="group h-full bg-white border border-slate-200 hover:border-cmyk-magenta/50 rounded-2xl shadow-xs hover:shadow-md overflow-hidden flex flex-col transition-all duration-200"
                        id={`order-product-card-${product.id}`}
                      >
                        {/* 4:3 Image Container with Safe CMYK Fallback */}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingDraftItem(null);
                            setConfigProduct(product);
                          }}
                          className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cmyk-magenta"
                          aria-label={`Pilih produk ${product.title}`}
                        >
                          {showImg ? (
                            <img
                              src={product.imageUrl}
                              alt={product.title}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setBrokenImages((prev) => ({
                                  ...prev,
                                  [product.id]: true,
                                }))
                              }
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-slate-100 via-white to-rose-50/70 flex flex-col items-center justify-center p-3 text-center">
                              <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center justify-center text-cmyk-magenta mb-1.5">
                                <Printer className="w-5 h-5" />
                              </div>
                              <span className="text-[10px] font-semibold text-slate-500 line-clamp-1">
                                {product.primaryCategory}
                              </span>
                            </div>
                          )}

                          <div
                            className="absolute bottom-0 inset-x-0 h-[2px] grid grid-cols-4 opacity-70"
                            aria-hidden="true"
                          >
                            <span className="bg-cmyk-cyan" />
                            <span className="bg-cmyk-magenta" />
                            <span className="bg-cmyk-yellow" />
                            <span className="bg-cmyk-key" />
                          </div>
                        </button>

                        {/* Card Details */}
                        <div className="p-3 sm:p-3.5 flex flex-col flex-1 justify-between gap-2.5">
                          <div className="space-y-1">
                            <p className="text-[11px] font-medium text-slate-500 truncate">
                              {product.primaryCategory}
                              <span aria-hidden="true"> · </span>
                              <span className="font-semibold text-slate-700">
                                {formatPricingCategoryLabel(
                                  product.orderConfig.pricingCategory
                                )}
                              </span>
                              {inCartCount > 0 && (
                                <span className="text-cmyk-magenta font-bold">
                                  {" "}
                                  · {inCartCount} di keranjang
                                </span>
                              )}
                            </p>
                            <h2 className="font-display font-bold text-sm sm:text-[15px] text-slate-900 leading-snug line-clamp-2">
                              {product.title}
                            </h2>
                          </div>

                          <div className="space-y-2 pt-1">
                            {product.specPriceText && (
                              <p className="text-xs font-bold text-cmyk-magenta tabular-nums line-clamp-1">
                                {product.specPriceText}
                              </p>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingDraftItem(null);
                                setConfigProduct(product);
                              }}
                              className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-rose-50 text-cmyk-magenta hover:bg-cmyk-magenta hover:text-white text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors active:scale-[0.98] cursor-pointer whitespace-nowrap"
                              id={`order-product-cta-${product.id}`}
                            >
                              <Plus className="w-3.5 h-3.5 shrink-0" />
                              <span>Pilih</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {/* TAB 2: PESANAN */}
        {activeTab === "pesanan" && (
          <OrderHistoryTab
            history={history}
            adminWhatsappNumber={siteSettings.whatsapp_number}
            onDeleteEntry={handleDeleteHistoryEntry}
            onClearHistory={handleClearHistory}
            onReorderToCart={handleReorderToCart}
            onNavigate={onNavigate}
          />
        )}

        {/* TAB 3: BANTUAN */}
        {activeTab === "bantuan" && (
          <div className="space-y-5 max-w-3xl">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="font-display font-bold text-lg text-slate-900">
                  Cara Pesan Online di Nala Media
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Susun spesifikasi cetak dengan cepat, lalu salin atau kirim langsung ke Admin CS.
                </p>
              </div>

              <ol className="space-y-3 text-xs sm:text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-rose-50 text-cmyk-magenta font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    01
                  </span>
                  <div>
                    <p className="font-bold text-slate-900">
                      Pilih Produk &amp; Spesifikasi Cetak
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      Pilih bahan &amp; finishing resmi, tulis nama item/judul file desain, isi ukuran P × L cm (untuk produk Per Luas), lalu tentukan Qty.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-rose-50 text-cmyk-magenta font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    02
                  </span>
                  <div>
                    <p className="font-bold text-slate-900">
                      Lengkapi Nama, WA &amp; Link Desain (Opsional)
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      Jika file sudah ada di Google Drive, tempel link-nya. Jika belum, file bisa dikirim langsung lewat chat WhatsApp.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-rose-50 text-cmyk-magenta font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    03
                  </span>
                  <div>
                    <p className="font-bold text-slate-900">
                      Kirim ke WhatsApp Admin / Salin Ringkasan
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      Admin CS akan mengecek file desain, menghitung total harga pasti, dan menerbitkan nomor nota untuk pelacakan.
                    </p>
                  </div>
                </li>
              </ol>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
              <h3 className="font-display font-bold text-base text-slate-900">
                Workshop &amp; Customer Service
              </h3>
              <div className="space-y-2.5 text-xs sm:text-sm text-slate-600">
                <p className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-cmyk-magenta shrink-0 mt-0.5" />
                  <span>{siteSettings.workshop_address}</span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-cmyk-magenta shrink-0" />
                  <span>{siteSettings.operating_hours}</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <a
                  href={waConsultUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-cmyk-magenta hover:bg-cmyk-magenta-hover text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    Chat Admin ({formatWhatsAppDisplay(siteSettings.whatsapp_number)})
                  </span>
                </a>
                {safeMapsUrl && (
                  <a
                    href={safeMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>Buka Google Maps</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: PROFIL & SESI PELANGGAN */}
        {activeTab === "profil" && (
          <div className="space-y-5 max-w-2xl">
            {/* Profile Summary Header */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                {authSession.avatarUrl ? (
                  <img
                    src={authSession.avatarUrl}
                    alt={displayName || "Profil"}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200/80 text-cmyk-magenta font-display font-bold text-lg flex items-center justify-center shrink-0">
                    {displayName ? displayName.slice(0, 1).toUpperCase() : "N"}
                  </div>
                )}
                <div className="min-w-0 space-y-0.5">
                  <p className="font-display font-bold text-base text-slate-900 truncate">
                    {displayName || "Pelanggan Nala Media"}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {authSession.mode === "google" && authSession.email
                      ? authSession.email
                      : "Sesi Tamu · Tersimpan lokal di browser ini"}
                  </p>
                </div>
              </div>

              {isGoogleOrderAuthConfigured && authSession.mode === "guest" && (
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void handleGoogleSignIn(false)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Masuk Google
                </button>
              )}
            </div>

            <form
              onSubmit={handleProfileFormSubmit}
              className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4"
            >
              <div>
                <h2 className="font-display font-bold text-lg text-slate-900">
                  Data Pemesan &amp; Preferensi
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Disimpan hanya di browser perangkat ini agar tidak perlu mengetik ulang saat memesan lagi.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-customer-name"
                  className="block text-xs font-bold text-slate-700"
                >
                  Nama Lengkap / Nama Usaha
                </label>
                <input
                  id="profile-customer-name"
                  type="text"
                  value={profile.customerName}
                  onChange={(e) =>
                    setProfile((prev) => ({
                      ...prev,
                      customerName: e.target.value,
                    }))
                  }
                  placeholder="Contoh: Budi Santoso / Kopi Nala"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-customer-wa"
                  className="block text-xs font-bold text-slate-700"
                >
                  Nomor WhatsApp Aktif
                </label>
                <input
                  id="profile-customer-wa"
                  type="tel"
                  inputMode="tel"
                  value={profile.whatsappNumber}
                  onChange={(e) =>
                    setProfile((prev) => ({
                      ...prev,
                      whatsappNumber: e.target.value,
                    }))
                  }
                  placeholder="Contoh: 081234567890"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-saved-address"
                  className="block text-xs font-bold text-slate-700"
                >
                  Alamat Pengiriman Tersimpan (Opsional)
                </label>
                <textarea
                  id="profile-saved-address"
                  rows={2}
                  value={profile.savedAddress || ""}
                  onChange={(e) =>
                    setProfile((prev) => ({
                      ...prev,
                      savedAddress: e.target.value,
                    }))
                  }
                  placeholder="Contoh: Jl. Lawu No. 12, Karanganyar (patokan sebelah..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-design-link"
                  className="block text-xs font-bold text-slate-700"
                >
                  Link Folder Desain Google Drive / Canva (Opsional)
                </label>
                <div className="relative">
                  <Link2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="profile-design-link"
                    type="url"
                    value={profile.defaultDesignLink}
                    onChange={(e) => {
                      setProfileLinkError(null);
                      setProfile((prev) => ({
                        ...prev,
                        defaultDesignLink: e.target.value,
                      }));
                    }}
                    placeholder="https://drive.google.com/drive/folders/..."
                    className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                  />
                </div>
                {profileLinkError && (
                  <p className="text-xs font-semibold text-rose-600 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{profileLinkError}</span>
                  </p>
                )}
              </div>

              {profileSavedNotice && (
                <div
                  role="status"
                  className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2"
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Profil pelanggan tersimpan di browser ini.</span>
                </div>
              )}

              <div className="pt-1 flex justify-end">
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-cmyk-magenta hover:bg-cmyk-magenta-hover text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Simpan Profil Lokal</span>
                </button>
              </div>
            </form>

            {/* Account & Session Controls */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-slate-900">
                  Pengaturan Sesi &amp; Akun
                </h3>
                <p className="text-xs text-slate-500">
                  Keluar hanya menutup sesi aktif; riwayat pesanan di browser perangkat ini tetap aman saat masuk kembali.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {isGoogleOrderAuthConfigured && (
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={() => void handleGoogleSignIn(true)}
                    className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Ganti Akun Google</span>
                  </button>
                )}

                {confirmLogout ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleLogoutSession}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      Ya, Keluar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmLogout(false)}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmLogout(true)}
                    className="min-h-[40px] px-4 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Keluar (Logout)</span>
                  </button>
                )}
              </div>
            </div>

            {/* Safe Local Reset (Only deletes `nalamedia_order_*` keys) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-slate-900">
                  Hapus Data Lokal Online Order
                </h3>
                <p className="text-xs text-slate-500">
                  Menghapus profil, draf keranjang, dan riwayat order akun ini dari browser.
                </p>
              </div>
              {confirmResetLocal ? (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleResetAllLocalData}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    Ya, Reset Data
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetLocal(false)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmResetLocal(true)}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Reset Data Lokal</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Sticky Cart Action Bar (Above Mobile Bottom Nav, Bottom-0 on Desktop when cart has items) */}
      {totalCartItems > 0 && (
        <div className="fixed bottom-[60px] md:bottom-0 left-0 right-0 z-30 pointer-events-none">
          <div className="max-w-6xl mx-auto md:px-6 lg:px-8 md:pb-3">
            <div className="bg-white/95 backdrop-blur-md border-t md:border border-slate-200 md:rounded-2xl shadow-lg px-4 py-2.5 pointer-events-auto flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500 leading-tight">
                  Siap kirim ke Admin CS?
                </p>
                <p className="font-display font-bold text-sm text-slate-900 tabular-nums truncate">
                  {totalCartItems} produk · {totalCartUnits} total qty di keranjang
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                id="order-sticky-checkout-btn"
                className="min-h-[44px] px-4 sm:px-5 py-2 rounded-xl bg-cmyk-magenta hover:bg-cmyk-magenta-hover text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>Review &amp; Kirim</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4-Item Mobile Bottom Navigation */}
      <nav
        aria-label="Navigasi bawah order online"
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-white/95 backdrop-blur-md border-t border-slate-200 h-[60px]"
      >
        <div className="grid grid-cols-4 h-full">
          {subTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? "text-cmyk-magenta"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {active && (
                  <span
                    className="absolute top-0 w-8 h-[3px] rounded-b-full bg-cmyk-magenta"
                    aria-hidden="true"
                  />
                )}
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-bold leading-none mt-0.5">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Product Configurator Bottom Sheet / Modal */}
      <ProductConfigModal
        product={configProduct}
        editingItem={editingDraftItem}
        onClose={() => {
          setConfigProduct(null);
          setEditingDraftItem(null);
        }}
        onConfirm={handleConfirmProductConfig}
      />

      {/* Cart & Checkout Drawer */}
      <CartCheckoutDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        draft={draft}
        profile={profile}
        adminWhatsappNumber={siteSettings.whatsapp_number}
        onUpdateProfile={handleUpdateProfile}
        onUpdateDraft={handleUpdateDraft}
        onEditItem={handleOpenEditFromCart}
        onRecordHistory={handleRecordHistory}
        onClearDraftItems={() =>
          handleUpdateDraft({ ...draft, items: [], generalNote: "" })
        }
        onOpenHistory={() => setActiveTab("pesanan")}
      />
    </div>
  );
}
