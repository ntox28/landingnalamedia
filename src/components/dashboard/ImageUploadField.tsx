import { useRef, useState, type ChangeEvent } from "react";
import LucideIcon from "../LucideIcon";
import {
  sanitizeHttpUrl,
  uploadLandingAsset,
  type AssetUploadFolder,
} from "../../lib/cms";

interface ImageUploadFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  folder: AssetUploadFolder;
  helperText?: string;
  placeholder?: string;
  previewAspect?: "video" | "square" | "wide";
}

export default function ImageUploadField({
  id,
  label,
  value,
  onChange,
  folder,
  helperText,
  placeholder = "https://...",
  previewAspect = "wide",
}: ImageUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [imgBroken, setImgBroken] = useState(false);

  const safePreviewUrl = sanitizeHttpUrl(value);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadError(null);
    setUploadSuccess(null);
    setUploading(true);

    const { publicUrl, errorMessage } = await uploadLandingAsset(file, folder);
    setUploading(false);

    if (errorMessage || !publicUrl) {
      setUploadError(errorMessage || "Gagal mengunggah gambar.");
      return;
    }

    setImgBroken(false);
    onChange(publicUrl);
    setUploadSuccess("Gambar berhasil diunggah ke bucket landing-assets.");
  };

  const aspectClass =
    previewAspect === "square"
      ? "w-24 h-24"
      : previewAspect === "video"
      ? "w-full sm:w-56 aspect-video"
      : "w-full sm:w-52 aspect-4/3";

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="block text-xs font-bold text-slate-700"
        >
          {label}
        </label>
        <span className="text-[11px] text-slate-400">
          JPG, PNG, WebP, GIF, AVIF · Maks. 5 MB
        </span>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-start">
        {/* Preview Thumbnail */}
        <div
          className={`${aspectClass} shrink-0 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center relative`}
        >
          {safePreviewUrl && !imgBroken ? (
            <img
              src={safePreviewUrl}
              alt={label}
              referrerPolicy="no-referrer"
              onError={() => setImgBroken(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-400 p-3 text-center">
              <LucideIcon name="Image" size={22} />
              <span className="text-[10px] mt-1 font-medium">
                {imgBroken ? "URL tidak valid" : "Belum ada gambar"}
              </span>
            </div>
          )}
        </div>

        {/* URL input + Upload trigger */}
        <div className="flex-1 w-full space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id={id}
              type="url"
              value={value}
              onChange={(e) => {
                setImgBroken(false);
                setUploadError(null);
                setUploadSuccess(null);
                onChange(e.target.value);
              }}
              placeholder={placeholder}
              className="flex-1 min-w-0 bg-white border border-slate-200 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
              onChange={handleFileChange}
              className="hidden"
              aria-label={`Unggah file untuk ${label}`}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold bg-slate-900 text-white hover:bg-cmyk-magenta disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LucideIcon
                name={uploading ? "Loader2" : "UploadCloud"}
                size={15}
                className={uploading ? "animate-spin" : ""}
              />
              <span>{uploading ? "Mengunggah..." : "Upload Gambar"}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            {helperText ? (
              <p className="text-xs text-slate-500">{helperText}</p>
            ) : (
              <p className="text-xs text-slate-500">
                Tujuan penyimpanan:{" "}
                <span className="font-mono text-slate-700">
                  landing-assets/{folder}/...
                </span>
              </p>
            )}
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setUploadError(null);
                  setUploadSuccess(null);
                  setImgBroken(false);
                }}
                className="text-xs font-semibold text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
              >
                Hapus URL
              </button>
            )}
          </div>

          {uploadError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 font-medium"
            >
              <LucideIcon name="AlertCircle" size={14} className="shrink-0 mt-0.5" />
              <span>{uploadError}</span>
            </div>
          )}

          {uploadSuccess && !uploadError && (
            <div className="flex items-start gap-2 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800 font-medium">
              <LucideIcon name="CheckCircle" size={14} className="shrink-0 mt-0.5" />
              <span>{uploadSuccess}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
