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
  Zap,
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
  clearOrderHistoryOnly,
  extractCatalogCategories,
  formatOrderTimestamp,
  formatPricingCategoryLabel,
  loadOrderDraft,
  loadOrderHistory,
  loadOrderProfile,
  normalizeCatalogProducts,
  removeOrderHistoryEntry,
  saveOrderDraft,
  saveOrderProfile,
  validateOptionalDesignLink,
} from "../../lib/onlineOrder";
import ProductConfigModal from "./ProductConfigModal";
import CartCheckoutDrawer from "./CartCheckoutDrawer";
import OrderHistoryTab from "./OrderHistoryTab";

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
  const [activeTab, setActiveTab] = useState<OrderSubTab>("beranda");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // LocalStorage state (strictly isolated under `nalamedia_order_*`)
  const [profile, setProfile] = useState<OnlineOrderProfile>(() =>
    loadOrderProfile()
  );
  const [draft, setDraft] = useState<OnlineOrderDraft>(() => loadOrderDraft());
  const [history, setHistory] = useState<OnlineOrderHistoryEntry[]>(() =>
    loadOrderHistory()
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
  const [confirmResetLocal, setConfirmResetLocal] = useState(false);

  const catalogProducts = useMemo(
    () => normalizeCatalogProducts(products),
    [products]
  );

  const categories = useMemo(
    () => ["Semua", ...extractCatalogCategories(catalogProducts)],
    [catalogProducts]
  );

  // Handle pre-selected product when user clicked a product card from the landing page
  useEffect(() => {
    if (!initialProductId || catalogProducts.length === 0) return;
    const match = catalogProducts.find((p) => p.id === initialProductId);
    if (match) {
      setActiveTab("beranda");
      setEditingDraftItem(null);
      setConfigProduct(match);
    }
    onInitialProductHandled?.();
  }, [initialProductId, catalogProducts, onInitialProductHandled]);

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
    saveOrderProfile(next);
  };

  const handleUpdateDraft = (next: OnlineOrderDraft) => {
    setDraft(next);
    saveOrderDraft(next);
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
    const updated = appendOrderHistory(entry);
    setHistory(updated);
  };

  const handleDeleteHistoryEntry = (localOrderRef: string) => {
    const updated = removeOrderHistoryEntry(localOrderRef);
    setHistory(updated);
  };

  const handleClearHistory = () => {
    clearOrderHistoryOnly();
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
        "Link Google Drive / desain harus diawali https:// atau http:// yang valid."
      );
      return;
    }
    setProfileLinkError(null);
    const cleaned: OnlineOrderProfile = {
      customerName: profile.customerName.trim(),
      whatsappNumber: profile.whatsappNumber.trim(),
      defaultDesignLink: linkCheck.sanitized,
      updatedAt: new Date().toISOString(),
    };
    handleUpdateProfile(cleaned);
    setProfileSavedNotice(true);
    setTimeout(() => setProfileSavedNotice(false), 2500);
  };

  const handleResetAllLocalData = () => {
    clearAllOnlineOrderLocalData();
    setProfile({ ...DEFAULT_ORDER_PROFILE });
    setDraft({ ...DEFAULT_ORDER_DRAFT });
    setHistory([]);
    setConfirmResetLocal(false);
    showToast("Seluruh data lokal Online Order di browser ini telah direset.");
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

  const waConsultUrl = buildWhatsAppUrl(
    siteSettings.whatsapp_number,
    "Halo Admin Nala Media, saya sedang melihat halaman Online Order dan ingin konsultasi bahan/ukuran cetak. Bisa dibantu?"
  );
  const safeMapsUrl = sanitizeHttpUrl(
    siteSettings.maps_url,
    DEFAULT_SITE_SETTINGS.maps_url
  );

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
    <div className="min-h-screen bg-slate-50 text-slate-900 pt-[76px] sm:pt-[84px] pb-36 md:pb-24">
      {/* Sub-Header Order Workspace (Search + Category Chips + Cart Trigger) */}
      <div className="bg-white border-b border-slate-200 sticky top-[64px] sm:top-[70px] z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 space-y-3">
          {/* Top Row: Workspace Identity + Desktop Tabs + Cart Icon */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {/* Brand Mark with Micro CMYK Dots (Stitch reference) */}
              <div
                className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200/80 flex items-center justify-center shrink-0"
                aria-hidden="true"
              >
                <div className="grid grid-cols-2 gap-1">
                  <span className="w-2 h-2 rounded-full bg-cmyk-cyan"></span>
                  <span className="w-2 h-2 rounded-full bg-cmyk-magenta"></span>
                  <span className="w-2 h-2 rounded-full bg-cmyk-yellow"></span>
                  <span className="w-2 h-2 rounded-full bg-cmyk-key"></span>
                </div>
              </div>
              <div className="min-w-0">
                <p className="font-display font-bold text-sm sm:text-base text-slate-900 leading-tight truncate">
                  Order Online Nala Media
                </p>
                <p className="font-mono text-[11px] text-slate-500 leading-tight truncate">
                  nalamedia.com/order
                </p>
              </div>
            </div>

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

            {/* Cart Trigger Button with Live Numeric Counter */}
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Keranjang pesanan (${totalCartItems} item)`}
              id="order-cart-trigger-btn"
              className="relative min-h-[42px] px-3 sm:px-4 rounded-xl bg-white border border-slate-200 hover:border-cmyk-magenta text-slate-800 hover:text-cmyk-magenta inline-flex items-center gap-2 transition-colors active:scale-[0.97] cursor-pointer shrink-0"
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

          {/* Search Bar & Dynamic CMS Category Chips (Visible on Beranda tab) */}
          {activeTab === "beranda" && (
            <div className="space-y-2.5">
              <div className="relative flex items-center bg-slate-100/90 border border-slate-200 focus-within:border-cmyk-magenta focus-within:bg-white rounded-xl min-h-[42px] transition-colors">
                <Search className="w-4 h-4 text-slate-400 ml-3.5 shrink-0 pointer-events-none" />
                <input
                  id="order-catalog-search"
                  type="search"
                  aria-label="Cari produk cetak"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari spanduk, banner, stiker vinyl, brosur, neon box..."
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
                className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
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
                      className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? "bg-cmyk-magenta text-white shadow-xs"
                          : "bg-white border border-slate-200 text-slate-600 hover:border-cmyk-magenta/60 hover:text-cmyk-magenta"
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
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 space-y-6">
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

        {/* TAB 1: BERANDA (Stitch-inspired Mobile-First Catalog) */}
        {activeTab === "beranda" && (
          <>
            {/* Compact Hero Express Print Card (Adapted from Stitch) */}
            <section aria-label="Info layanan cetak cepat">
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                <div className="p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex items-center justify-between md:justify-start gap-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-cmyk-magenta">
                        <Zap className="w-3.5 h-3.5 shrink-0" />
                        <span>Cetak Kilat 1 Hari</span>
                      </span>
                      <span
                        className="inline-flex items-center gap-1"
                        aria-hidden="true"
                      >
                        <span className="w-2 h-2 rounded-full bg-cmyk-cyan"></span>
                        <span className="w-2 h-2 rounded-full bg-cmyk-magenta"></span>
                        <span className="w-2 h-2 rounded-full bg-cmyk-yellow"></span>
                        <span className="w-2 h-2 rounded-full bg-cmyk-key"></span>
                      </span>
                    </div>

                    <h1 className="font-display font-black text-2xl sm:text-3xl text-slate-900 tracking-tight leading-tight text-balance">
                      Cetak Cepat, Warna Akurat
                    </h1>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      Pilih produk cetak di bawah, tentukan ukuran &amp; bahan, lalu kirim ringkasan order ke WhatsApp CS atau salin langsung. Bisa ambil di workshop atau kirim kurir.
                    </p>
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
                    {onOpenBriefBuilder && (
                      <button
                        type="button"
                        onClick={onOpenBriefBuilder}
                        className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-rose-50 hover:border-cmyk-magenta/40 text-xs font-bold text-slate-700 hover:text-cmyk-magenta inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-cmyk-magenta shrink-0" />
                        <span>Prompt Desain AI</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigate("track")}
                      className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>Cek Status Nota</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Latest Local Order Glance (Only real localStorage history — zero fake data) */}
            {latestHistory && (
              <section aria-label="Pesanan lokal terakhir">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="font-display font-bold text-sm sm:text-base text-slate-900">
                    Pesanan Terakhir Anda
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab("pesanan")}
                    className="text-xs font-bold text-cmyk-magenta hover:underline cursor-pointer"
                  >
                    Lihat Semua ({history.length})
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab("pesanan")}
                  className="w-full text-left bg-white border border-slate-200 hover:border-cmyk-magenta/50 rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors shadow-xs cursor-pointer"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                      <span className="font-mono font-bold text-cmyk-magenta tabular-nums">
                        {latestHistory.localOrderRef}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="text-slate-500 tabular-nums">
                        {formatOrderTimestamp(latestHistory.createdAt)}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="font-semibold text-slate-700">
                        {latestHistory.channel === "whatsapp"
                          ? "Terkirim ke WA"
                          : "Tersalin"}
                      </span>
                    </div>
                    <p className="font-display font-bold text-sm text-slate-900 truncate">
                      {latestHistory.itemsSummary}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              </section>
            )}

            {/* Catalog Product Grid (Mobile-First 2 Cols -> 3/4 Cols Desktop) */}
            <section aria-label="Katalog produk cetak">
              <div className="flex items-baseline justify-between gap-3 mb-3.5">
                <h2 className="font-display font-bold text-base sm:text-lg text-slate-900">
                  {selectedCategory === "Semua"
                    ? "Katalog Produk Cetak"
                    : `Kategori: ${selectedCategory}`}
                </h2>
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

                          {/* Subtle CMYK hairline at bottom of image */}
                          <div
                            className="absolute bottom-0 inset-x-0 h-[2px] grid grid-cols-4 opacity-70"
                            aria-hidden="true"
                          >
                            <span className="bg-cmyk-cyan"></span>
                            <span className="bg-cmyk-magenta"></span>
                            <span className="bg-cmyk-yellow"></span>
                            <span className="bg-cmyk-key"></span>
                          </div>
                        </button>

                        {/* Card Details */}
                        <div className="p-3 sm:p-4 flex flex-col flex-1 justify-between gap-3">
                          <div className="space-y-1">
                            <p className="text-[11px] font-medium text-slate-500 truncate">
                              {product.categoryBadge}
                              <span aria-hidden="true"> · </span>
                              <span className="font-semibold text-slate-600">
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
                            <h3 className="font-display font-bold text-sm sm:text-[15px] text-slate-900 leading-snug line-clamp-2">
                              {product.title}
                            </h3>
                            <p className="text-[11px] sm:text-xs text-slate-500 leading-snug line-clamp-2">
                              {product.shortDescription}
                            </p>
                          </div>

                          <div className="space-y-2.5 pt-1">
                            {product.specPriceText && (
                              <p className="text-xs sm:text-[13px] font-bold text-cmyk-magenta tabular-nums line-clamp-1">
                                {product.specPriceText}
                              </p>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingDraftItem(null);
                                setConfigProduct(product);
                              }}
                              className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-rose-50 text-cmyk-magenta hover:bg-cmyk-magenta hover:text-white text-xs font-bold transition-colors active:scale-[0.98] cursor-pointer whitespace-nowrap"
                              id={`order-product-cta-${product.id}`}
                            >
                              Pesan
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

        {/* TAB 2: PESANAN (Local Order History + Tracking Shortcut) */}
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
                  Tanpa perlu membuat akun — cukup susun spesifikasi lalu kirim ke Admin CS.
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

        {/* TAB 4: PROFIL LOKAL PELANGGAN */}
        {activeTab === "profil" && (
          <div className="space-y-5 max-w-2xl">
            <form
              onSubmit={handleProfileFormSubmit}
              className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4"
            >
              <div>
                <h2 className="font-display font-bold text-lg text-slate-900">
                  Profil Pelanggan Lokal
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Disimpan hanya di browser perangkat Anda agar tidak perlu mengetik ulang saat memesan lagi.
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
                  htmlFor="profile-design-link"
                  className="block text-xs font-bold text-slate-700"
                >
                  Link Folder Desain Default (Opsional)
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

            {/* Safe Local Reset (Only deletes `nalamedia_order_*` keys) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-0.5">
                <h3 className="text-sm font-bold text-slate-900">
                  Hapus Data Lokal Online Order
                </h3>
                <p className="text-xs text-slate-500">
                  Menghapus profil, draf keranjang, dan riwayat order yang tersimpan di browser ini.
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

      {/* 4-Item Mobile Bottom Navigation (Adapted from Google Stitch) */}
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
        onClearDraftItems={() => handleUpdateDraft({ ...draft, items: [] })}
      />
    </div>
  );
}
