import { useState, useEffect, useMemo } from "react";
import {
  BRIEF_ATTACHMENT_PHOTO_ROLES,
  BRIEF_BACKGROUND_STYLE_OPTIONS,
  BRIEF_LOGO_POSITIONS_OFFICIAL,
  BRIEF_MEDIA_RULES,
  BRIEF_PAPER_SIZES,
  BRIEF_PURPOSE_PRESETS,
  BRIEF_TEXT_STYLE_OPTIONS,
  type BriefBackgroundStyleKey,
  type BriefMediaType,
  type BriefPurposeKey,
  type BriefTextStyleKey,
} from "../data/briefTemplates";
import {
  computeAspectRatioSpec,
  createInitialBriefState,
  generateAiDesignPrompt,
  generateWhatsAppReadyDesignMessage,
  getAllowedLogoPositions,
  getPurposeSuggestionsForMedia,
  isDimensionalStyleActive,
  isOfficialModeActive,
  swapBriefDimensions,
  validateBriefForm,
  type BriefFormState,
} from "../lib/briefBuilder";
import { buildWhatsAppUrl, DEFAULT_SITE_SETTINGS } from "../lib/cms";
import LucideIcon from "./LucideIcon";

interface BriefBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  whatsappNumber?: string;
}

export default function BriefBuilderModal({
  isOpen,
  onClose,
  whatsappNumber = DEFAULT_SITE_SETTINGS.whatsapp_number,
}: BriefBuilderModalProps) {
  const [form, setForm] = useState<BriefFormState>(() =>
    createInitialBriefState()
  );
  const [generatedPrompt, setGeneratedPrompt] = useState<string | null>(null);
  const [showValidation, setShowValidation] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const mediaRule = BRIEF_MEDIA_RULES[form.mediaType];
  const purposePreset = BRIEF_PURPOSE_PRESETS[form.purpose];
  const officialMode = isOfficialModeActive(form);
  const dimensionalMode = isDimensionalStyleActive(form);
  const allowedLogoPositions = getAllowedLogoPositions(form);

  const validation = useMemo(() => validateBriefForm(form), [form]);
  const aspectSpec = useMemo(() => computeAspectRatioSpec(form), [form]);
  const mediaSuggestions = useMemo(
    () => getPurposeSuggestionsForMedia(form.purpose, form.mediaType),
    [form.purpose, form.mediaType]
  );

  if (!isOpen) return null;

  const handleMediaTypeChange = (nextMedia: BriefMediaType) => {
    const nextRule = BRIEF_MEDIA_RULES[nextMedia];
    setForm((prev) => ({
      ...prev,
      mediaType: nextMedia,
      shape: nextRule.defaultShape,
      widthCm: nextRule.defaultWidthCm,
      heightCm: nextRule.defaultHeightCm,
    }));
    setGeneratedPrompt(null);
    setCopied(false);
  };

  const handleShapeChange = (nextShape: string) => {
    setForm((prev) => {
      const rule = BRIEF_MEDIA_RULES[prev.mediaType];
      let nextW = prev.widthCm;
      let nextH = prev.heightCm;
      const wNum = Number(prev.widthCm);
      const hNum = Number(prev.heightCm);

      // Bantu menyesuaikan angka default ketika berpindah Landscape <-> Portrait
      if (
        rule.enforcesOrientationRatio &&
        Number.isFinite(wNum) &&
        Number.isFinite(hNum) &&
        wNum > 0 &&
        hNum > 0
      ) {
        if (nextShape === "Landscape" && wNum < hNum) {
          nextW = prev.heightCm;
          nextH = prev.widthCm;
        } else if (nextShape === "Portrait" && hNum < wNum) {
          nextW = prev.heightCm;
          nextH = prev.widthCm;
        }
      }

      return {
        ...prev,
        shape: nextShape,
        widthCm: nextW,
        heightCm: nextH,
      };
    });
    setGeneratedPrompt(null);
  };

  const handleTextStyleChange = (nextStyle: BriefTextStyleKey) => {
    setForm((prev) => {
      const next: BriefFormState = {
        ...prev,
        textStyle: nextStyle,
      };

      if (nextStyle === "resmi") {
        next.backgroundStyle = "resmi";
        if (
          !BRIEF_LOGO_POSITIONS_OFFICIAL.includes(
            next.logoPosition as (typeof BRIEF_LOGO_POSITIONS_OFFICIAL)[number]
          )
        ) {
          next.logoPosition = BRIEF_LOGO_POSITIONS_OFFICIAL[0];
        }
      } else if (prev.backgroundStyle === "resmi") {
        next.backgroundStyle = "bebas";
      }

      return next;
    });
    setGeneratedPrompt(null);
  };

  const handleBackgroundStyleChange = (nextBg: BriefBackgroundStyleKey) => {
    setForm((prev) => {
      const next: BriefFormState = {
        ...prev,
        backgroundStyle: nextBg,
      };

      if (nextBg === "resmi") {
        next.textStyle = "resmi";
        if (
          !BRIEF_LOGO_POSITIONS_OFFICIAL.includes(
            next.logoPosition as (typeof BRIEF_LOGO_POSITIONS_OFFICIAL)[number]
          )
        ) {
          next.logoPosition = BRIEF_LOGO_POSITIONS_OFFICIAL[0];
        }
      } else if (prev.textStyle === "resmi") {
        next.textStyle = "bebas";
      }

      return next;
    });
    setGeneratedPrompt(null);
  };

  const handleApplyPurposeSuggestions = () => {
    setForm((prev) => ({
      ...prev,
      mainTitle: prev.mainTitle.trim() || mediaSuggestions.title,
      subtitle: prev.subtitle.trim() || mediaSuggestions.subtitle,
      detailText: mediaRule.fieldConfig.showDetailText
        ? prev.detailText.trim() || mediaSuggestions.details
        : prev.detailText,
      contactCta: mediaRule.fieldConfig.showContactCta
        ? prev.contactCta.trim() || mediaSuggestions.contact
        : prev.contactCta,
    }));
    setGeneratedPrompt(null);
  };

  const handleGeneratePrompt = () => {
    setShowValidation(true);
    if (!validation.isValid) {
      setGeneratedPrompt(null);
      return;
    }
    const prompt = generateAiDesignPrompt(form);
    setGeneratedPrompt(prompt);
    setCopied(false);
  };

  const handleCopyPrompt = async () => {
    if (!generatedPrompt) return;
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = generatedPrompt;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleReset = () => {
    setForm(createInitialBriefState());
    setGeneratedPrompt(null);
    setShowValidation(false);
    setCopied(false);
  };

  const waReadyDesignUrl = buildWhatsAppUrl(
    whatsappNumber,
    generateWhatsAppReadyDesignMessage(form)
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="brief-builder-modal-title"
      id="brief-builder-modal"
    >
      <div
        className="relative bg-white w-full max-w-4xl max-h-[92vh] rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* CMYK Top Accent Hairline */}
        <div className="h-1 w-full flex shrink-0">
          <div className="w-1/4 bg-cmyk-cyan"></div>
          <div className="w-1/4 bg-cmyk-magenta"></div>
          <div className="w-1/4 bg-cmyk-yellow"></div>
          <div className="w-1/4 bg-cmyk-key"></div>
        </div>

        {/* Modal Header */}
        <div className="px-5 sm:px-7 py-4 sm:py-5 border-b border-slate-200 flex items-start justify-between gap-4 shrink-0 bg-white">
          <div className="min-w-0">
            <p className="text-[11px] font-mono font-bold uppercase tracking-[0.18em] text-cmyk-magenta">
              Bantu Susun Brief &amp; Prompt Desain
            </p>
            <h2
              id="brief-builder-modal-title"
              className="font-display font-bold text-lg sm:text-xl text-slate-900 tracking-tight mt-0.5"
            >
              Bingung Mulai Desain? Hasilkan Prompt Siap Pakai
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
            aria-label="Tutup modal brief builder"
            id="brief-modal-close"
          >
            <LucideIcon name="X" size={20} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-6 space-y-7">
          {/* Quick 2-Step Workflow Banner */}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs sm:text-sm text-slate-600 space-y-1.5">
            <p className="font-bold text-slate-900">
              Alur Cepat Membuat Desain Sendiri Sebelum Cetak:
            </p>
            <ol className="list-decimal pl-5 space-y-1">
              <li>
                Lengkapi poin-poin sesuai tipe media di bawah lalu klik <strong>Hasilkan Prompt</strong> dan <strong>Salin Prompt</strong> ke AI generator seperti <strong>Gemini, ChatGPT, Claude</strong>, dll. untuk menghasilkan desain siap cetak.
              </li>
              <li>
                Setelah desain jadi, kirim <strong>file desain jadi</strong> tersebut ke <strong>WhatsApp CS Nala Media</strong> agar tim kami langsung memproses cetakan tanpa perlu mendesain ulang dari awal.
              </li>
            </ol>
          </div>

          {/* SECTION 1: Media, Bentuk, Ukuran (Fields 1–3) */}
          <div className="space-y-4">
            <h3 className="font-display font-bold text-sm text-slate-900 pb-2 border-b border-slate-100">
              01. Tipe Media, Bentuk &amp; Ukuran Cetak
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Field 1: Tipe Media */}
              <div className="space-y-1.5">
                <label
                  htmlFor="brief_media_type"
                  className="block text-xs font-bold text-slate-700"
                >
                  1. Tipe Media *
                </label>
                <select
                  id="brief_media_type"
                  value={form.mediaType}
                  onChange={(e) =>
                    handleMediaTypeChange(e.target.value as BriefMediaType)
                  }
                  className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                >
                  {Object.values(BRIEF_MEDIA_RULES).map((rule) => (
                    <option key={rule.mediaType} value={rule.mediaType}>
                      {rule.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500">
                  {mediaRule.description}
                </p>
              </div>

              {/* Field 2: Bentuk / Orientasi */}
              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-slate-700">
                  2. Bentuk / Orientasi *
                </span>
                <div className="flex flex-wrap gap-2">
                  {mediaRule.allowedShapes.map((shapeOption) => {
                    const active = form.shape === shapeOption;
                    return (
                      <button
                        key={shapeOption}
                        type="button"
                        onClick={() => handleShapeChange(shapeOption)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        {shapeOption}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Field 3: Ukuran */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">
                3. Ukuran Cetak *
              </label>

              {mediaRule.usesPaperDropdown ? (
                <div className="max-w-sm space-y-1.5">
                  <select
                    id="brief_paper_size"
                    value={form.paperSize}
                    onChange={(e) => {
                      setForm((prev) => ({
                        ...prev,
                        paperSize: e.target.value as "A4" | "A3+",
                      }));
                      setGeneratedPrompt(null);
                    }}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                  >
                    {BRIEF_PAPER_SIZES.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-slate-500">
                    Untuk Cetak Kertas, ukuran terkunci pada standar A4 atau A3+.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                    <div className="flex-1 space-y-1">
                      <label
                        htmlFor="brief_width_cm"
                        className="block text-[11px] font-semibold text-slate-600"
                      >
                        Panjang / Lebar (cm)
                      </label>
                      <input
                        id="brief_width_cm"
                        type="number"
                        min={1}
                        step="any"
                        value={form.widthCm}
                        onChange={(e) => {
                          setForm((prev) => ({
                            ...prev,
                            widthCm: e.target.value,
                          }));
                          setGeneratedPrompt(null);
                        }}
                        className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                      />
                    </div>

                    <div className="hidden sm:flex items-center justify-center pb-2.5 text-slate-400 font-bold text-sm">
                      ×
                    </div>

                    <div className="flex-1 space-y-1">
                      <label
                        htmlFor="brief_height_cm"
                        className="block text-[11px] font-semibold text-slate-600"
                      >
                        Tinggi (cm)
                      </label>
                      <input
                        id="brief_height_cm"
                        type="number"
                        min={1}
                        step="any"
                        value={form.heightCm}
                        onChange={(e) => {
                          setForm((prev) => ({
                            ...prev,
                            heightCm: e.target.value,
                          }));
                          setGeneratedPrompt(null);
                        }}
                        className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setForm((prev) => swapBriefDimensions(prev));
                        setGeneratedPrompt(null);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      title="Tukar angka Panjang dan Tinggi"
                      id="brief-swap-dimensions"
                    >
                      <LucideIcon name="ArrowLeftRight" size={14} />
                      <span>Tukar Angka</span>
                    </button>
                  </div>

                  {mediaRule.sizePresets && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-slate-500 mr-1">
                        Ukuran populer:
                      </span>
                      {mediaRule.sizePresets.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            setForm((prev) => ({
                              ...prev,
                              widthCm: preset.widthCm,
                              heightCm: preset.heightCm,
                            }));
                            setGeneratedPrompt(null);
                          }}
                          className="px-2.5 py-1 rounded-md text-[11px] font-mono font-semibold text-slate-700 bg-slate-100 hover:bg-rose-50 hover:text-cmyk-magenta transition-colors cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {validation.dimensionError && (
                    <div
                      role="alert"
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 font-medium"
                    >
                      <div className="flex items-start gap-2">
                        <LucideIcon
                          name="AlertCircle"
                          size={15}
                          className="shrink-0 mt-0.5"
                        />
                        <span>{validation.dimensionError}</span>
                      </div>
                      {validation.canSwapDimensions && (
                        <button
                          type="button"
                          onClick={() => {
                            setForm((prev) => swapBriefDimensions(prev));
                            setGeneratedPrompt(null);
                          }}
                          className="px-3 py-1 rounded-md bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] whitespace-nowrap cursor-pointer"
                        >
                          Tukar Otomatis ({form.heightCm} × {form.widthCm} cm)
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <LucideIcon
                  name="Maximize2"
                  size={12}
                  className="text-cmyk-cyan shrink-0"
                />
                <span>
                  Proporsi di prompt AI:{" "}
                  <strong className="font-mono text-slate-700">
                    {aspectSpec.ratioText}
                  </strong>{" "}
                  ({aspectSpec.orientationLabel}) — angka ukuran fisik (cm)
                  otomatis tidak ditulis ke prompt agar tidak tercetak di gambar.
                </span>
              </p>
            </div>
          </div>

          {/* SECTION 2: Gaya Tulisan, Visual, Keperluan, Logo & Foto Lampiran */}
          <div className="space-y-4">
            <h3 className="font-display font-bold text-sm text-slate-900 pb-2 border-b border-slate-100">
              02. Gaya Font, Nuansa Visual, Logo &amp; Foto Lampiran
            </h3>

            {/* Field 4: Gaya Tulisan (6 Opsi) */}
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-slate-700">
                4. Gaya Tulisan / Font
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {BRIEF_TEXT_STYLE_OPTIONS.map((opt) => {
                  const active = form.textStyle === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleTextStyleChange(opt.value)}
                      className={`px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <div className="text-xs font-bold leading-snug">
                        {opt.label}
                      </div>
                      <div
                        className={`text-[10px] mt-0.5 leading-snug ${
                          active ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        {opt.shortDesc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Field 5: Gaya Visual / Background (4 Opsi) */}
            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-slate-700">
                5. Gaya Visual &amp; Background
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {BRIEF_BACKGROUND_STYLE_OPTIONS.map((opt) => {
                  const active = form.backgroundStyle === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleBackgroundStyleChange(opt.value)}
                      className={`px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <div className="text-xs font-bold leading-snug">
                        {opt.label}
                      </div>
                      <div
                        className={`text-[10px] mt-0.5 leading-snug ${
                          active ? "text-slate-300" : "text-slate-500"
                        }`}
                      >
                        {opt.shortDesc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {officialMode && (
              <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600 flex items-start gap-2">
                <LucideIcon
                  name="Lock"
                  size={14}
                  className="text-cmyk-magenta shrink-0 mt-0.5"
                />
                <span>
                  <strong>Mode Resmi aktif:</strong> tipografi dikunci bersih &amp; tegas tanpa font dekoratif rumit, background polos/gradasi halus, dan posisi logo dibatasi di area atas.
                </span>
              </div>
            )}

            {dimensionalMode && (
              <div className="rounded-lg bg-cyan-50/60 border border-cyan-200 px-3.5 py-2.5 text-xs text-slate-700 flex items-start gap-2">
                <LucideIcon
                  name="Layers"
                  size={14}
                  className="text-cmyk-cyan shrink-0 mt-0.5"
                />
                <span>
                  <strong>Gaya 3D / Semi-3D aktif:</strong> efek dimensi &amp; layer tebal hanya diterapkan pada tipografi/ilustrasi di dalam karya; mockup ruangan, meja, bingkai ekstra, dan bayangan luar tetap diblokir.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Field 6: Keperluan */}
              <div className="space-y-1.5">
                <label
                  htmlFor="brief_purpose"
                  className="block text-xs font-bold text-slate-700"
                >
                  6. Keperluan Desain
                </label>
                <select
                  id="brief_purpose"
                  value={form.purpose}
                  onChange={(e) => {
                    setForm((prev) => ({
                      ...prev,
                      purpose: e.target.value as BriefPurposeKey,
                    }));
                    setGeneratedPrompt(null);
                  }}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                >
                  {Object.values(BRIEF_PURPOSE_PRESETS).map((preset) => (
                    <option key={preset.purposeKey} value={preset.purposeKey}>
                      {preset.label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500">
                  Diterjemahkan menjadi arahan suasana visual (label kategori
                  tidak akan ditulis sebagai teks di gambar).
                </p>
              </div>

              {/* Field 7: Ada Logo */}
              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-slate-700">
                  7. Apakah Ada Logo?
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { value: "tidak", label: "Tidak Ada Logo" },
                      { value: "ada", label: "Ada Logo" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setForm((prev) => ({
                          ...prev,
                          hasLogo: opt.value,
                        }));
                        setGeneratedPrompt(null);
                      }}
                      className={`px-3 py-2.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        form.hasLogo === opt.value
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Sub-input Field 7 saat Ada Logo */}
            {form.hasLogo === "ada" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl bg-slate-50 border border-slate-200 p-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="brief_logo_count"
                    className="block text-xs font-bold text-slate-700"
                  >
                    Jumlah Logo
                  </label>
                  <select
                    id="brief_logo_count"
                    value={form.logoCount}
                    onChange={(e) => {
                      setForm((prev) => ({
                        ...prev,
                        logoCount: Number(e.target.value) || 1,
                      }));
                      setGeneratedPrompt(null);
                    }}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:border-cmyk-magenta"
                  >
                    {[1, 2, 3, 4, 5].map((num) => (
                      <option key={num} value={num}>
                        {num} Logo
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="brief_logo_position"
                    className="block text-xs font-bold text-slate-700"
                  >
                    Posisi Logo{" "}
                    {officialMode && (
                      <span className="font-normal text-slate-500">
                        (Area Atas — Mode Resmi)
                      </span>
                    )}
                  </label>
                  <select
                    id="brief_logo_position"
                    value={form.logoPosition}
                    onChange={(e) => {
                      setForm((prev) => ({
                        ...prev,
                        logoPosition: e.target.value,
                      }));
                      setGeneratedPrompt(null);
                    }}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-cmyk-magenta"
                  >
                    {allowedLogoPositions.map((pos) => (
                      <option key={pos} value={pos}>
                        {pos}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="sm:col-span-2 text-[11px] text-slate-500">
                  Prompt akan menyisakan ruang kosong murni (negative space) di
                  area <strong>{form.logoPosition}</strong> yang menyatu dengan
                  background—tanpa menggambar kotak, lingkaran, atau tulisan
                  &ldquo;LOGO&rdquo;.
                </p>
              </div>
            )}

            {/* Field 8: Foto / Subjek Lampiran */}
            <div className="space-y-3 pt-1">
              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-slate-700">
                  8. Akan Melampirkan Foto Subjek / Produk ke AI?
                </span>
                <div className="grid grid-cols-2 gap-2 max-w-md">
                  {(
                    [
                      { value: "tidak", label: "Tidak Ada Foto" },
                      { value: "ada", label: "Ada Foto Lampiran" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setForm((prev) => ({
                          ...prev,
                          hasAttachmentPhoto: opt.value,
                        }));
                        setGeneratedPrompt(null);
                      }}
                      className={`px-3 py-2.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        form.hasAttachmentPhoto === opt.value
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {form.hasAttachmentPhoto === "ada" && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3.5">
                  <div className="space-y-1.5">
                    <span className="block text-xs font-bold text-slate-700">
                      Peran Foto Lampiran di Desain
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {BRIEF_ATTACHMENT_PHOTO_ROLES.map((roleOpt) => {
                        const active =
                          form.attachmentPhotoRole === roleOpt.value;
                        return (
                          <button
                            key={roleOpt.value}
                            type="button"
                            onClick={() => {
                              setForm((prev) => ({
                                ...prev,
                                attachmentPhotoRole: roleOpt.value,
                              }));
                              setGeneratedPrompt(null);
                            }}
                            className={`px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                              active
                                ? "bg-slate-900 text-white border-slate-900"
                                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            <div className="text-xs font-bold leading-snug">
                              {roleOpt.label}
                            </div>
                            <div
                              className={`text-[10px] mt-0.5 leading-snug ${
                                active ? "text-slate-300" : "text-slate-500"
                              }`}
                            >
                              {roleOpt.shortDesc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="brief_attachment_photo_note"
                      className="block text-xs font-bold text-slate-700"
                    >
                      Catatan Subjek Foto Lampiran (Opsional)
                    </label>
                    <input
                      id="brief_attachment_photo_note"
                      type="text"
                      value={form.attachmentPhotoNote}
                      onChange={(e) => {
                        setForm((prev) => ({
                          ...prev,
                          attachmentPhotoNote: e.target.value,
                        }));
                        setGeneratedPrompt(null);
                      }}
                      placeholder={`Contoh: ${purposePreset.suggestedPhotoNote}`}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                    />
                  </div>

                  <p className="text-[11px] text-slate-500">
                    Saat menempelkan prompt di Gemini/ChatGPT, unggah foto Anda bersamaan agar AI menempatkannya sesuai peran terpilih tanpa mengganggu keterbacaan teks.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* SECTION 3: Teks & Detail Visual (adaptif per tipe media) */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div>
                <h3 className="font-display font-bold text-sm text-slate-900">
                  03. Isi Teks &amp; Arahan Warna Desain
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {mediaRule.fieldConfig.sectionHint}
                </p>
              </div>
              <button
                type="button"
                onClick={handleApplyPurposeSuggestions}
                className="text-xs font-bold text-cmyk-magenta hover:text-cmyk-magenta-hover transition-colors cursor-pointer"
              >
                Isi kolom kosong dengan contoh &ldquo;
                {purposePreset.label.split(" / ")[0]}&rdquo;
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Field: Judul Utama / Nama Brand */}
              <div className="space-y-1.5">
                <label
                  htmlFor="brief_main_title"
                  className="block text-xs font-bold text-slate-700"
                >
                  {mediaRule.fieldConfig.mainTitleLabel}
                </label>
                <input
                  id="brief_main_title"
                  type="text"
                  value={form.mainTitle}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, mainTitle: e.target.value }));
                    setGeneratedPrompt(null);
                  }}
                  placeholder={`Contoh: ${mediaSuggestions.title}`}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                />
                {showValidation && validation.titleError && (
                  <p className="text-xs text-rose-600 font-medium">
                    {validation.titleError}
                  </p>
                )}
              </div>

              {/* Field: Sub Judul / Slogan */}
              <div className="space-y-1.5">
                <label
                  htmlFor="brief_subtitle"
                  className="block text-xs font-bold text-slate-700"
                >
                  {mediaRule.fieldConfig.subtitleLabel}
                </label>
                <input
                  id="brief_subtitle"
                  type="text"
                  value={form.subtitle}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, subtitle: e.target.value }));
                    setGeneratedPrompt(null);
                  }}
                  placeholder={`Contoh: ${mediaSuggestions.subtitle}`}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                />
              </div>
            </div>

            {/* Field: Detail Tambahan (Khusus Banner & Kertas) */}
            {mediaRule.fieldConfig.showDetailText && (
              <div className="space-y-1.5">
                <label
                  htmlFor="brief_detail_text"
                  className="block text-xs font-bold text-slate-700"
                >
                  {mediaRule.fieldConfig.detailTextLabel}
                </label>
                <textarea
                  id="brief_detail_text"
                  rows={2}
                  value={form.detailText}
                  onChange={(e) => {
                    setForm((prev) => ({
                      ...prev,
                      detailText: e.target.value,
                    }));
                    setGeneratedPrompt(null);
                  }}
                  placeholder={`Contoh: ${mediaSuggestions.details}`}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                />
              </div>
            )}

            <div
              className={`grid grid-cols-1 ${
                mediaRule.fieldConfig.showContactCta ? "md:grid-cols-2" : ""
              } gap-4`}
            >
              {/* Field: Kontak / CTA (Banner, Kertas, dan opsional ringkas di Stiker) */}
              {mediaRule.fieldConfig.showContactCta && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="brief_contact_cta"
                    className="block text-xs font-bold text-slate-700"
                  >
                    {mediaRule.fieldConfig.contactCtaLabel}
                  </label>
                  <input
                    id="brief_contact_cta"
                    type="text"
                    value={form.contactCta}
                    onChange={(e) => {
                      setForm((prev) => ({
                        ...prev,
                        contactCta: e.target.value,
                      }));
                      setGeneratedPrompt(null);
                    }}
                    placeholder={`Contoh: ${mediaSuggestions.contact}`}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                  />
                </div>
              )}

              {/* Field: Warna Dominan */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="brief_dominant_colors"
                    className="block text-xs font-bold text-slate-700"
                  >
                    Warna Dominan (Opsional)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({
                        ...prev,
                        dominantColors: "Sesuaikan tema",
                      }));
                      setGeneratedPrompt(null);
                    }}
                    className="px-2 py-0.5 rounded-md text-[10px] font-bold text-cmyk-magenta bg-rose-50 hover:bg-rose-100 transition-colors cursor-pointer whitespace-nowrap"
                    id="brief-reset-colors"
                  >
                    Sesuaikan tema
                  </button>
                </div>
                <input
                  id="brief_dominant_colors"
                  type="text"
                  value={form.dominantColors}
                  onChange={(e) => {
                    setForm((prev) => ({
                      ...prev,
                      dominantColors: e.target.value,
                    }));
                    setGeneratedPrompt(null);
                  }}
                  placeholder={`Contoh: ${purposePreset.suggestedColorPlaceholder}`}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
                />
              </div>
            </div>

            {/* Field: Detail Background */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="brief_bg_detail"
                  className="block text-xs font-bold text-slate-700"
                >
                  Detail Background (Opsional)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForm((prev) => ({
                      ...prev,
                      backgroundDetail: "Sesuaikan tema",
                    }));
                    setGeneratedPrompt(null);
                  }}
                  className="px-2 py-0.5 rounded-md text-[10px] font-bold text-cmyk-magenta bg-rose-50 hover:bg-rose-100 transition-colors cursor-pointer whitespace-nowrap"
                  id="brief-reset-bg"
                >
                  Sesuaikan tema
                </button>
              </div>
              <input
                id="brief_bg_detail"
                type="text"
                value={form.backgroundDetail}
                onChange={(e) => {
                  setForm((prev) => ({
                    ...prev,
                    backgroundDetail: e.target.value,
                  }));
                  setGeneratedPrompt(null);
                }}
                placeholder={`Contoh: ${purposePreset.suggestedBackgroundPlaceholder}`}
                className="w-full bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
              />
            </div>
          </div>

          {/* OUTPUT PANEL */}
          {generatedPrompt && (
            <div
              className="rounded-2xl bg-slate-900 text-white p-5 sm:p-6 space-y-4"
              id="brief-prompt-output"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-mono font-bold uppercase tracking-wider text-cmyk-cyan">
                    Prompt AI Siap Pakai
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Salin ke Gemini, ChatGPT, Claude, atau AI image generator pilihan Anda.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold bg-cmyk-magenta hover:bg-cmyk-magenta-hover text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  id="brief-copy-prompt-btn"
                >
                  <LucideIcon
                    name={copied ? "Check" : "FileText"}
                    size={14}
                  />
                  <span>{copied ? "Prompt Tersalin!" : "Salin Prompt"}</span>
                </button>
              </div>

              <pre className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 text-xs text-slate-100 font-mono whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto select-all">
                {generatedPrompt}
              </pre>

              <div className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Sudah dapat hasil desain dari AI? Langsung kirim file desain jadinya ke CS kami untuk dicetak.
                </p>
                <a
                  href={waReadyDesignUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold text-white bg-emerald-500 hover:bg-emerald-600 transition-colors whitespace-nowrap shrink-0"
                  id="brief-send-wa-ready-btn"
                >
                  <LucideIcon name="Send" size={14} />
                  <span>Kirim Desain Jadi ke WhatsApp CS</span>
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer Action Bar */}
        <div className="px-5 sm:px-7 py-4 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
          >
            Reset Form
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            {generatedPrompt && (
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-bold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
              >
                <LucideIcon name={copied ? "Check" : "FileText"} size={14} />
                <span>{copied ? "Tersalin!" : "Salin Prompt"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleGeneratePrompt}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-bold text-white bg-cmyk-magenta hover:bg-cmyk-magenta-hover transition-colors shadow-sm whitespace-nowrap cursor-pointer"
              id="brief-generate-prompt-btn"
            >
              <LucideIcon name="Sparkles" size={15} />
              <span>Hasilkan Prompt</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
