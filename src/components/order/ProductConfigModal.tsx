import { useState, useEffect, useMemo, type FormEvent } from "react";
import {
  X,
  Minus,
  Plus,
  Printer,
  Check,
  ShoppingBag,
  Lock,
  Ruler,
} from "lucide-react";
import type { OnlineOrderDraftItem, OnlineOrderProduct } from "../../types";
import {
  estimateDraftItemPrice,
  formatPricingCategoryLabel,
  formatRupiah,
  generateClientId,
} from "../../lib/onlineOrder";

interface ProductConfigModalProps {
  product: OnlineOrderProduct | null;
  editingItem?: OnlineOrderDraftItem | null;
  onClose: () => void;
  onConfirm: (item: OnlineOrderDraftItem, isEdit: boolean) => void;
}

export default function ProductConfigModal({
  product,
  editingItem = null,
  onClose,
  onConfirm,
}: ProductConfigModalProps) {
  const lockedMaterials = useMemo(() => {
    if (!product) return [];
    const list = product.orderConfig.materials;
    return list.length > 0 ? list : ["Bahan Standar"];
  }, [product]);

  const lockedFinishings = useMemo(() => {
    if (!product) return [];
    const list = product.orderConfig.finishings;
    return list.length > 0 ? list : ["Tanpa Finishing"];
  }, [product]);

  const pricingCategory = product?.orderConfig.pricingCategory ?? "per_pcs";
  const isPerLuas = pricingCategory === "per_luas";

  const [material, setMaterial] = useState("");
  const [finishing, setFinishing] = useState("");
  const [itemName, setItemName] = useState("");
  const [widthCm, setWidthCm] = useState("200");
  const [heightCm, setHeightCm] = useState("100");
  const [qty, setQty] = useState(1);
  const [imgBroken, setImgBroken] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!product) return;
    setImgBroken(false);
    setErrorMsg(null);

    const defaultMaterial = lockedMaterials[0] || "Bahan Standar";
    const defaultFinishing = lockedFinishings[0] || "Tanpa Finishing";

    if (editingItem) {
      const matchedMat = lockedMaterials.find(
        (m) => m.toLowerCase() === editingItem.material.trim().toLowerCase()
      );
      const matchedFin = lockedFinishings.find(
        (f) => f.toLowerCase() === editingItem.finishing.trim().toLowerCase()
      );
      setMaterial(matchedMat || defaultMaterial);
      setFinishing(matchedFin || defaultFinishing);
      setItemName(editingItem.itemName || "");
      setWidthCm(editingItem.widthCm || "200");
      setHeightCm(editingItem.heightCm || "100");
      setQty(editingItem.qty >= 1 ? editingItem.qty : 1);
    } else {
      setMaterial(defaultMaterial);
      setFinishing(defaultFinishing);
      setItemName("");
      setWidthCm("200");
      setHeightCm("100");
      setQty(1);
    }
  }, [product, editingItem, lockedMaterials, lockedFinishings]);

  useEffect(() => {
    if (!product) return;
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
  }, [product, onClose]);

  const previewDraftItem = useMemo<OnlineOrderDraftItem | null>(() => {
    if (!product) return null;
    return {
      draftItemId: editingItem?.draftItemId || "preview",
      productId: product.id,
      productTitle: product.title,
      categoryBadge: product.categoryBadge,
      specPriceText: product.specPriceText,
      imageUrl: product.imageUrl,
      pricingCategory,
      material,
      finishing,
      itemName: itemName.trim(),
      widthCm: isPerLuas ? widthCm : "",
      heightCm: isPerLuas ? heightCm : "",
      qty: Math.max(1, qty),
    };
  }, [
    product,
    editingItem,
    pricingCategory,
    material,
    finishing,
    itemName,
    isPerLuas,
    widthCm,
    heightCm,
    qty,
  ]);

  const indicativeEstimate = useMemo(
    () => (previewDraftItem ? estimateDraftItemPrice(previewDraftItem) : null),
    [previewDraftItem]
  );

  const areaM2 = useMemo(() => {
    if (!isPerLuas) return null;
    const w = Number(widthCm);
    const h = Number(heightCm);
    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
      return null;
    }
    return ((w * h) / 10000).toFixed(2);
  }, [isPerLuas, widthCm, heightCm]);

  if (!product) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!material || !lockedMaterials.includes(material)) {
      setErrorMsg("Silakan pilih salah satu Bahan resmi yang tersedia.");
      return;
    }

    if (!finishing || !lockedFinishings.includes(finishing)) {
      setErrorMsg("Silakan pilih salah satu opsi Finishing yang tersedia.");
      return;
    }

    const cleanItemName = itemName.trim();
    if (!cleanItemName) {
      setErrorMsg("Nama Item / judul file desain wajib diisi.");
      return;
    }

    if (isPerLuas) {
      const w = Number(widthCm);
      const h = Number(heightCm);
      if (!Number.isFinite(w) || w <= 0 || !Number.isFinite(h) || h <= 0) {
        setErrorMsg(
          "Produk kategori Per Luas wajib mengisi Panjang dan Lebar (cm) lebih dari 0."
        );
        return;
      }
    }

    const validQty = Number.isFinite(qty) && qty >= 1 ? Math.round(qty) : 1;

    const resultItem: OnlineOrderDraftItem = {
      draftItemId: editingItem?.draftItemId || generateClientId("item"),
      productId: product.id,
      productTitle: product.title,
      categoryBadge: product.categoryBadge,
      specPriceText: product.specPriceText,
      imageUrl: product.imageUrl,
      pricingCategory,
      material,
      finishing,
      itemName: cleanItemName,
      widthCm: isPerLuas ? widthCm.trim() : "",
      heightCm: isPerLuas ? heightCm.trim() : "",
      qty: validQty,
    };

    onConfirm(resultItem, Boolean(editingItem));
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-config-title"
      id="order-product-config-modal"
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top CMYK Micro-Accent Bar */}
        <div className="grid grid-cols-4 h-1 w-full shrink-0" aria-hidden="true">
          <div className="bg-cmyk-cyan"></div>
          <div className="bg-cmyk-magenta"></div>
          <div className="bg-cmyk-yellow"></div>
          <div className="bg-cmyk-key"></div>
        </div>

        {/* Mobile Drag Handle */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <span className="w-10 h-1 rounded-full bg-slate-200" aria-hidden="true" />
        </div>

        {/* Header */}
        <div className="px-5 py-3.5 sm:py-4 border-b border-slate-100 flex items-start gap-3.5 shrink-0">
          <div className="w-16 h-12 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center">
            {product.imageUrl && !imgBroken ? (
              <img
                src={product.imageUrl}
                alt={product.title}
                referrerPolicy="no-referrer"
                onError={() => setImgBroken(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <Printer className="w-5 h-5 text-cmyk-magenta" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium text-slate-500 truncate">
              {product.categoryBadge}
              <span aria-hidden="true" className="mx-1.5 text-slate-300">
                ·
              </span>
              <span className="font-bold text-slate-700">
                {formatPricingCategoryLabel(pricingCategory)}
              </span>
            </p>
            <h2
              id="product-config-title"
              className="font-display font-bold text-base sm:text-lg text-slate-900 leading-snug line-clamp-2"
            >
              {product.title}
            </h2>
            {product.specPriceText && (
              <p className="text-xs font-semibold text-cmyk-magenta mt-0.5 line-clamp-1">
                {product.specPriceText}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            aria-label="Tutup konfigurasi produk"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form — Urutan Wajib POS: 1. Bahan, 2. Finishing, 3. Nama Item, 4. Ukuran (jika Per Luas), 5. Qty */}
        <form
          id="product-config-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-5"
        >
          {product.shortDescription && (
            <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 rounded-xl px-3.5 py-2.5 border border-slate-100">
              {product.shortDescription}
            </p>
          )}

          {/* 1. Bahan (Pilihan Terkunci) */}
          <fieldset className="space-y-2">
            <legend className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <span>1. Bahan</span>
              <span className="text-cmyk-magenta">*</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 ml-1">
                <Lock className="w-3 h-3" />
                <span>Pilihan resmi</span>
              </span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {lockedMaterials.map((opt) => {
                const active = material === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setMaterial(opt);
                      setErrorMsg(null);
                    }}
                    className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                      active
                        ? "bg-cmyk-magenta text-white border-cmyk-magenta shadow-xs"
                        : "bg-white text-slate-700 border-slate-200 hover:border-cmyk-magenta/60"
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 2. Finishing (Pilihan Terkunci) */}
          <fieldset className="space-y-2">
            <legend className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <span>2. Finishing</span>
              <span className="text-cmyk-magenta">*</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 ml-1">
                <Lock className="w-3 h-3" />
                <span>Pilihan resmi</span>
              </span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {lockedFinishings.map((opt) => {
                const active = finishing === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setFinishing(opt);
                      setErrorMsg(null);
                    }}
                    className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                      active
                        ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                        : "bg-white text-slate-700 border-slate-200 hover:border-slate-400"
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 3. Nama Item / Judul File Desain (Wajib) */}
          <div className="space-y-1.5">
            <label
              htmlFor="cfg-item-name"
              className="block text-xs font-bold text-slate-800"
            >
              3. Nama Item / Judul File Desain{" "}
              <span className="text-cmyk-magenta">*</span>
            </label>
            <input
              id="cfg-item-name"
              type="text"
              required
              maxLength={140}
              value={itemName}
              onChange={(e) => {
                setItemName(e.target.value);
                setErrorMsg(null);
              }}
              placeholder={
                isPerLuas
                  ? "Contoh: Spanduk Grand Opening Warung Kopi"
                  : "Contoh: Stiker Label Botol 250ml V2"
              }
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
            />
            <p className="text-[11px] text-slate-500">
              Tulis nama desain / file agar mudah dicocokkan oleh kasir &amp; operator cetak.
            </p>
          </div>

          {/* 4. Ukuran P × L (cm) — HANYA tampil untuk kategori Per Luas */}
          {isPerLuas && (
            <div className="space-y-2.5 rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Ruler className="w-3.5 h-3.5 text-cmyk-magenta" />
                  <span>4. Ukuran (P × L dalam cm)</span>
                  <span className="text-cmyk-magenta">*</span>
                </span>
                {areaM2 && (
                  <span className="font-mono text-xs font-bold text-slate-700 tabular-nums">
                    {areaM2} m²
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="cfg-width-cm"
                    className="block text-[11px] font-semibold text-slate-600"
                  >
                    Panjang / P (cm)
                  </label>
                  <input
                    id="cfg-width-cm"
                    type="number"
                    inputMode="decimal"
                    required
                    min={1}
                    step="any"
                    value={widthCm}
                    onChange={(e) => {
                      setWidthCm(e.target.value);
                      setErrorMsg(null);
                    }}
                    placeholder="200"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="cfg-height-cm"
                    className="block text-[11px] font-semibold text-slate-600"
                  >
                    Lebar / L (cm)
                  </label>
                  <input
                    id="cfg-height-cm"
                    type="number"
                    inputMode="decimal"
                    required
                    min={1}
                    step="any"
                    value={heightCm}
                    onChange={(e) => {
                      setHeightCm(e.target.value);
                      setErrorMsg(null);
                    }}
                    placeholder="100"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] text-slate-500 mr-0.5">
                  Ukuran cepat:
                </span>
                {[
                  { label: "100×50", w: "100", h: "50" },
                  { label: "200×100", w: "200", h: "100" },
                  { label: "300×100", w: "300", h: "100" },
                  { label: "400×100", w: "400", h: "100" },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setWidthCm(preset.w);
                      setHeightCm(preset.h);
                      setErrorMsg(null);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-cmyk-magenta hover:text-cmyk-magenta font-mono text-[11px] font-semibold text-slate-700 transition-colors cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 5 (atau 4 untuk Per Pcs). Qty */}
          <div className="space-y-1.5">
            <label
              htmlFor="cfg-qty"
              className="block text-xs font-bold text-slate-800"
            >
              {isPerLuas ? "5. Qty (Jumlah)" : "4. Qty (Jumlah)"}{" "}
              <span className="text-cmyk-magenta">*</span>
            </label>
            <div className="flex items-center max-w-[220px] border border-slate-200 rounded-xl bg-white overflow-hidden">
              <button
                type="button"
                onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Kurangi qty"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                id="cfg-qty"
                type="number"
                inputMode="numeric"
                min={1}
                max={99999}
                value={qty}
                onChange={(e) => {
                  const parsed = parseInt(e.target.value, 10);
                  setQty(Number.isFinite(parsed) && parsed > 0 ? parsed : 1);
                }}
                className="w-full text-center font-mono font-bold text-sm tabular-nums text-slate-900 border-0 focus:outline-none focus:ring-0"
              />
              <button
                type="button"
                onClick={() => setQty((prev) => Math.min(99999, prev + 1))}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 hover:bg-slate-50 active:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Tambah qty"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700"
            >
              {errorMsg}
            </div>
          )}
        </form>

        {/* Sticky Footer Action */}
        <div className="px-5 py-3.5 border-t border-slate-100 bg-white flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            {indicativeEstimate ? (
              <>
                <p className="text-[11px] text-slate-500">Perkiraan katalog</p>
                <p className="font-display font-bold text-sm sm:text-base text-slate-900 tabular-nums truncate">
                  ~{formatRupiah(indicativeEstimate)}
                </p>
              </>
            ) : (
              <>
                <p className="text-[11px] text-slate-500">Harga final</p>
                <p className="text-xs font-semibold text-slate-700">
                  Dihitung Kasir POS
                </p>
              </>
            )}
          </div>

          <button
            type="submit"
            form="product-config-form"
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-cmyk-magenta hover:bg-cmyk-magenta-hover text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
            id="order-config-confirm-btn"
          >
            {editingItem ? (
              <>
                <Check className="w-4 h-4" />
                <span>Simpan Perubahan</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" />
                <span>Tambah ke Keranjang</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
