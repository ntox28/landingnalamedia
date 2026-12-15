import { useState, useEffect, useMemo, type MouseEvent } from "react";
import {
  X,
  Trash2,
  Edit3,
  Copy,
  Check,
  Send,
  Store,
  Truck,
  Link2,
  AlertCircle,
  Plus,
  Minus,
  ShoppingBag,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import type {
  OnlineOrderDraft,
  OnlineOrderDraftItem,
  OnlineOrderHistoryEntry,
  OnlineOrderPickupMethod,
  OnlineOrderProfile,
} from "../../types";
import {
  MAX_WA_SAFE_TEXT_LENGTH,
  buildOnlineOrderWhatsAppUrl,
  formatItemSizeText,
  formatOnlineOrderSummary,
  formatPosItemDescription,
  formatPricingCategoryLabel,
  generateLocalOrderRef,
  validateOptionalDesignLink,
} from "../../lib/onlineOrder";

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  draft: OnlineOrderDraft;
  profile: OnlineOrderProfile;
  adminWhatsappNumber: string;
  onUpdateProfile: (next: OnlineOrderProfile) => void;
  onUpdateDraft: (next: OnlineOrderDraft) => void;
  onEditItem: (item: OnlineOrderDraftItem) => void;
  onRecordHistory: (entry: OnlineOrderHistoryEntry) => void;
  onClearDraftItems: () => void;
  onOpenHistory?: () => void;
}

export default function CartCheckoutDrawer({
  isOpen,
  onClose,
  draft,
  profile,
  adminWhatsappNumber,
  onUpdateProfile,
  onUpdateDraft,
  onEditItem,
  onRecordHistory,
  onClearDraftItems,
  onOpenHistory,
}: CartCheckoutDrawerProps) {
  const [orderRef, setOrderRef] = useState<string>(() => generateLocalOrderRef());
  const [showPreview, setShowPreview] = useState(false);
  const [copied, setCopied] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [completedEntry, setCompletedEntry] =
    useState<OnlineOrderHistoryEntry | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setOrderRef(generateLocalOrderRef());
    setValidationError(null);
    setCopied(false);
    setActionToast(null);
    setCompletedEntry(null);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  // Sinkronkan link desain default dari profil bila draf belum punya link desain
  const effectiveDesignLink = draft.designLink || profile.defaultDesignLink || "";
  const linkValidation = useMemo(
    () => validateOptionalDesignLink(effectiveDesignLink),
    [effectiveDesignLink]
  );

  const summaryText = useMemo(
    () =>
      formatOnlineOrderSummary({
        localOrderRef: orderRef,
        customerName: profile.customerName,
        whatsappNumber: profile.whatsappNumber,
        pickupMethod: draft.pickupMethod,
        designLink: effectiveDesignLink,
        items: draft.items,
        generalNote: draft.generalNote,
      }),
    [
      orderRef,
      profile.customerName,
      profile.whatsappNumber,
      draft.pickupMethod,
      effectiveDesignLink,
      draft.items,
      draft.generalNote,
    ]
  );

  const waUrl = useMemo(
    () => buildOnlineOrderWhatsAppUrl(adminWhatsappNumber, summaryText),
    [adminWhatsappNumber, summaryText]
  );

  const isLongForWaUrl = summaryText.length > MAX_WA_SAFE_TEXT_LENGTH;

  if (!isOpen) return null;

  const validateBeforeAction = (): boolean => {
    if (draft.items.length === 0) {
      setValidationError("Keranjang masih kosong. Pilih minimal 1 produk cetak terlebih dahulu.");
      return false;
    }
    if (!profile.customerName.trim()) {
      setValidationError("Nama pelanggan wajib diisi agar Admin CS mudah mencatat pesanan Anda.");
      return false;
    }
    const waDigits = profile.whatsappNumber.replace(/\D/g, "");
    if (waDigits.length < 9) {
      setValidationError("Masukkan nomor WhatsApp aktif Anda (minimal 9 digit angka).");
      return false;
    }
    if (!linkValidation.isValid) {
      setValidationError(
        "Link Desain hanya mendukung tautan https:// resmi dari Google Drive atau Canva (atau kosongkan jika kirim lewat WA)."
      );
      return false;
    }
    setValidationError(null);
    return true;
  };

  const buildHistoryEntry = (
    channel: "whatsapp" | "copy"
  ): OnlineOrderHistoryEntry => ({
    localOrderRef: orderRef,
    createdAt: new Date().toISOString(),
    customerName: profile.customerName.trim(),
    whatsappNumber: profile.whatsappNumber.trim(),
    pickupMethod: draft.pickupMethod,
    designLink: linkValidation.sanitized,
    generalNote: draft.generalNote.trim(),
    items: draft.items,
    itemCount: draft.items.length,
    itemsSummary: draft.items
      .map((i) => `${i.itemName} — ${i.productTitle} (Qty ${i.qty})`)
      .join(", "),
    formattedText: summaryText,
    channel,
  });

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
        return true;
      } catch {
        return false;
      }
    }
  };

  const handleCopySummary = async () => {
    if (!validateBeforeAction()) return;
    const ok = await copyTextToClipboard(summaryText);
    if (ok) {
      const entry = buildHistoryEntry("copy");
      onRecordHistory(entry);
      onClearDraftItems();
      setCopied(true);
      setCompletedEntry(entry);
      setActionToast("Ringkasan tersalin, tersimpan di Riwayat & keranjang dikosongkan.");
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleWhatsAppClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!validateBeforeAction()) {
      e.preventDefault();
      return;
    }
    const entry = buildHistoryEntry("whatsapp");
    onRecordHistory(entry);
    // Bantu salin otomatis ke clipboard jika teks terlalu panjang untuk query URL
    if (isLongForWaUrl) {
      void copyTextToClipboard(summaryText);
    }
    onClearDraftItems();
    setCompletedEntry(entry);
    setActionToast("Pesanan tersimpan di Riwayat, keranjang dikosongkan & membuka WhatsApp CS.");
  };

  const handleQtyChange = (draftItemId: string, delta: number) => {
    const nextItems = draft.items.map((item) =>
      item.draftItemId === draftItemId
        ? { ...item, qty: Math.max(1, Math.min(99999, item.qty + delta)) }
        : item
    );
    onUpdateDraft({ ...draft, items: nextItems });
  };

  const handleRemoveItem = (draftItemId: string) => {
    const nextItems = draft.items.filter((i) => i.draftItemId !== draftItemId);
    onUpdateDraft({ ...draft, items: nextItems });
  };

  const handlePickupChange = (method: OnlineOrderPickupMethod) => {
    onUpdateDraft({ ...draft, pickupMethod: method });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      id="order-cart-checkout-drawer"
    >
      <div
        className="w-full sm:max-w-xl bg-white h-[94vh] sm:h-full rounded-t-3xl sm:rounded-none sm:rounded-l-2xl border-l border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top CMYK Bar */}
        <div className="grid grid-cols-4 h-1 w-full shrink-0" aria-hidden="true">
          <div className="bg-cmyk-cyan"></div>
          <div className="bg-cmyk-magenta"></div>
          <div className="bg-cmyk-yellow"></div>
          <div className="bg-cmyk-key"></div>
        </div>

        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 bg-white">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2
                id="cart-drawer-title"
                className="font-display font-bold text-lg text-slate-900"
              >
                {completedEntry ? "Pesanan Siap Diproses" : "Ringkasan & Kirim Order"}
              </h2>
              <span className="font-mono text-xs font-semibold text-cmyk-magenta tabular-nums">
                {completedEntry ? completedEntry.localOrderRef : orderRef}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {completedEntry
                ? "Keranjang telah dikosongkan untuk pesanan baru"
                : `${draft.items.length} item dipilih · Harga final dikonfirmasi Admin CS via WA`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            aria-label="Tutup keranjang"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6 bg-slate-50/70">
          {completedEntry ? (
            <section
              aria-label="Konfirmasi pesanan selesai"
              className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5"
            >
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                  <Check className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-bold text-emerald-700">
                    {completedEntry.channel === "whatsapp"
                      ? "Terkirim ke WhatsApp CS"
                      : "Ringkasan Berhasil Disalin"}
                  </p>
                  <h3 className="font-display font-bold text-base sm:text-lg text-slate-900">
                    Pesanan {completedEntry.localOrderRef} Tersimpan
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Catatan order sudah masuk ke tab <strong>Pesanan</strong> dan
                    keranjang aktif Anda sudah dikosongkan agar siap membuat
                    pesanan baru.
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1.5 text-xs">
                <p className="font-semibold text-slate-800">
                  {completedEntry.itemsSummary}
                </p>
                <p className="text-slate-500">
                  {completedEntry.customerName} · {completedEntry.whatsappNumber}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await copyTextToClipboard(completedEntry.formattedText);
                    if (ok) {
                      setCopied(true);
                      setTimeout(() => setCopied(false), 2200);
                    }
                  }}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span className="text-emerald-700">Teks Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Salin Ulang Teks</span>
                    </>
                  )}
                </button>

                <a
                  href={buildOnlineOrderWhatsAppUrl(
                    adminWhatsappNumber,
                    completedEntry.formattedText
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:border-cmyk-magenta hover:text-cmyk-magenta text-xs font-bold text-slate-800 inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {completedEntry.channel === "copy"
                      ? "Lanjut Kirim ke WhatsApp"
                      : "Buka Ulang WhatsApp CS"}
                  </span>
                </a>
              </div>
            </section>
          ) : (
            <>
          {/* Section 1: Cart Items */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-800">
                Daftar Item Cetak ({draft.items.length})
              </h3>
              {draft.items.length > 0 && (
                <button
                  type="button"
                  onClick={onClearDraftItems}
                  className="text-xs font-semibold text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
                >
                  Kosongkan Keranjang
                </button>
              )}
            </div>

            {draft.items.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 text-cmyk-magenta flex items-center justify-center mx-auto">
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-slate-900">
                  Keranjang pesanan masih kosong
                </p>
                <p className="text-xs text-slate-500">
                  Pilih produk cetak dari katalog untuk mulai menyusun pesanan Anda.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-cmyk-magenta hover:bg-cmyk-magenta-hover text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  Pilih Produk Sekarang
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {draft.items.map((item, idx) => (
                  <article
                    key={item.draftItemId}
                    className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                          <span className="font-mono text-xs font-bold text-slate-400 tabular-nums">
                            {idx + 1}.
                          </span>
                          <h4 className="font-display font-bold text-sm text-slate-900 leading-snug">
                            {item.productTitle}
                          </h4>
                          <span className="text-[11px] font-bold text-cmyk-magenta">
                            · {formatPricingCategoryLabel(item.pricingCategory)}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-800">
                          {formatPosItemDescription(orderRef, item.itemName)}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
                          <span>
                            Bahan: <strong className="text-slate-800">{item.material}</strong>
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span>
                            Finishing:{" "}
                            <strong className="text-slate-800">{item.finishing}</strong>
                          </span>
                          {item.pricingCategory === "per_luas" && (
                            <>
                              <span aria-hidden="true" className="text-slate-300">
                                ·
                              </span>
                              <span>
                                Ukuran:{" "}
                                <strong className="text-slate-800 font-mono tabular-nums">
                                  {formatItemSizeText(item)}
                                </strong>
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditItem(item)}
                          className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-cmyk-magenta hover:bg-rose-50 transition-colors cursor-pointer"
                          aria-label={`Edit ${item.itemName || item.productTitle}`}
                          title="Edit spesifikasi"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.draftItemId)}
                          className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          aria-label={`Hapus ${item.itemName || item.productTitle}`}
                          title="Hapus item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <span className="text-[11px] text-slate-500 truncate pr-2">
                        {item.specPriceText || "Estimasi dikonfirmasi Admin CS"}
                      </span>
                      <div className="inline-flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleQtyChange(item.draftItemId, -1)}
                          className="w-7 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
                          aria-label="Kurangi qty"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="min-w-[44px] text-center font-mono text-xs font-bold text-slate-900 tabular-nums">
                          Qty {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQtyChange(item.draftItemId, 1)}
                          className="w-7 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
                          aria-label="Tambah qty"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Section 2: Customer Identity & Design Link */}
          <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
            <div>
              <h3 className="font-display font-bold text-sm text-slate-900">
                Data Pelanggan &amp; Pengambilan
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Tersimpan otomatis di browser Anda untuk pesanan berikutnya.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-customer-name"
                  className="block text-xs font-bold text-slate-700"
                >
                  Nama Pemesan <span className="text-cmyk-magenta">*</span>
                </label>
                <input
                  id="checkout-customer-name"
                  type="text"
                  autoComplete="name"
                  value={profile.customerName}
                  onChange={(e) => {
                    setValidationError(null);
                    onUpdateProfile({ ...profile, customerName: e.target.value });
                  }}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-customer-wa"
                  className="block text-xs font-bold text-slate-700"
                >
                  Nomor WhatsApp <span className="text-cmyk-magenta">*</span>
                </label>
                <input
                  id="checkout-customer-wa"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={profile.whatsappNumber}
                  onChange={(e) => {
                    setValidationError(null);
                    onUpdateProfile({ ...profile, whatsappNumber: e.target.value });
                  }}
                  placeholder="Contoh: 081234567890"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                />
              </div>
            </div>

            {/* Pickup Method */}
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-slate-700">
                Metode Pengambilan
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handlePickupChange("ambil_workshop")}
                  className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    draft.pickupMethod === "ambil_workshop"
                      ? "bg-rose-50 border-cmyk-magenta text-cmyk-magenta"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Store className="w-4 h-4 shrink-0" />
                  <span>Ambil di Workshop</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePickupChange("kirim_kurir")}
                  className={`min-h-[44px] px-3.5 py-2.5 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    draft.pickupMethod === "kirim_kurir"
                      ? "bg-rose-50 border-cmyk-magenta text-cmyk-magenta"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Truck className="w-4 h-4 shrink-0" />
                  <span>Kirim Kurir</span>
                </button>
              </div>
            </div>

            {/* Optional Design Link */}
            <div className="space-y-1.5">
              <label
                htmlFor="checkout-design-link"
                className="block text-xs font-bold text-slate-700"
              >
                Link File Desain Google Drive / Canva (Opsional)
              </label>
              <div className="relative">
                <Link2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="checkout-design-link"
                  type="url"
                  value={draft.designLink}
                  onChange={(e) => {
                    setValidationError(null);
                    onUpdateDraft({ ...draft, designLink: e.target.value });
                  }}
                  placeholder={
                    profile.defaultDesignLink ||
                    "https://drive.google.com/... atau https://www.canva.com/..."
                  }
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                />
              </div>
              <p className="text-[11px] text-slate-500">
                Hanya menerima link resmi Google Drive atau Canva (pastikan akses diset ke <strong>Siapa saja yang memiliki link</strong>), atau kosongkan untuk kirim file di chat WA.
              </p>
              {!linkValidation.isValid && (
                <p className="text-[11px] font-semibold text-rose-600">
                  Demi keamanan, gunakan tautan https:// resmi dari drive.google.com, docs.google.com, canva.com, atau canva.link.
                </p>
              )}
            </div>

            {/* General Note */}
            <div className="space-y-1.5">
              <label
                htmlFor="checkout-general-note"
                className="block text-xs font-bold text-slate-700"
              >
                Catatan Umum (Opsional)
              </label>
              <textarea
                id="checkout-general-note"
                rows={2}
                value={draft.generalNote}
                onChange={(e) =>
                  onUpdateDraft({ ...draft, generalNote: e.target.value })
                }
                placeholder="Contoh: Dibutuhkan hari ini jam 17.00, atau alamat pengiriman..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
              />
            </div>
          </section>

          {/* Section 3: Collapsible Live Standardized Text Preview */}
          <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowPreview((p) => !p)}
              className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div>
                <span className="block text-xs font-bold text-slate-800">
                  Pratinjau Format Teks Order
                </span>
                <span className="block text-[11px] text-slate-500">
                  Format baku siap salin &amp; siap kirim ke Admin CS
                </span>
              </div>
              {showPreview ? (
                <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
              )}
            </button>

            {showPreview && (
              <div className="px-4 pb-4 border-t border-slate-100">
                <pre className="mt-3 p-3.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-[11px] leading-relaxed whitespace-pre-wrap break-words overflow-x-auto">
                  {summaryText}
                </pre>
              </div>
            )}
          </section>

          {isLongForWaUrl && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                Daftar item cukup panjang. Saat klik <strong>Kirim via WhatsApp</strong>, ringkasan juga otomatis disalin ke clipboard jika perlu ditempel ulang di chat.
              </span>
            </div>
          )}

          {validationError && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-3 text-xs font-semibold text-rose-700 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{validationError}</span>
            </div>
          )}

          {actionToast && (
            <div
              role="status"
              className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-3 text-xs font-semibold text-emerald-800 flex items-start gap-2"
            >
              <Check className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{actionToast}</span>
            </div>
          )}
            </>
          )}
        </div>

        {/* Sticky Footer Actions */}
        {completedEntry ? (
          <div className="px-5 py-3.5 border-t border-slate-200 bg-white grid grid-cols-1 sm:grid-cols-2 gap-2.5 shrink-0">
            {onOpenHistory && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenHistory();
                }}
                className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Lihat Tab Pesanan</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className={`min-h-[46px] px-4 py-2.5 rounded-xl bg-cmyk-magenta hover:bg-cmyk-magenta-hover text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap ${
                onOpenHistory ? "" : "sm:col-span-2"
              }`}
              id="order-done-new-order-btn"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Buat Pesanan Baru</span>
            </button>
          </div>
        ) : (
          <div className="px-5 py-3.5 border-t border-slate-200 bg-white grid grid-cols-1 sm:grid-cols-2 gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleCopySummary}
              disabled={draft.items.length === 0}
              className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 text-slate-800 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
              id="order-copy-summary-btn"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-700">Ringkasan Tersalin</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Salin Ringkasan</span>
                </>
              )}
            </button>

            <a
              href={draft.items.length > 0 ? waUrl : "#"}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleWhatsAppClick}
              aria-disabled={draft.items.length === 0}
              className={`min-h-[46px] px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-all whitespace-nowrap ${
                draft.items.length === 0
                  ? "bg-slate-200 text-slate-400 pointer-events-none"
                  : "bg-cmyk-magenta hover:bg-cmyk-magenta-hover text-white active:scale-[0.98]"
              }`}
              id="order-send-whatsapp-btn"
            >
              <Send className="w-4 h-4" />
              <span>Kirim ke WhatsApp CS</span>
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
