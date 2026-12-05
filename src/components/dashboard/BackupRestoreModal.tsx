import { useState, useRef, type ChangeEvent } from "react";
import {
  exportCmsBackup,
  parseBackupFile,
  restoreCmsData,
  type CmsBackupData,
} from "../../lib/cmsBackup";
import LucideIcon from "../LucideIcon";

interface BackupRestoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRestored: () => void;
}

type ModalView = "menu" | "backup" | "restore_preview" | "restore_progress";

export default function BackupRestoreModal({
  isOpen,
  onClose,
  onRestored,
}: BackupRestoreModalProps) {
  const [view, setView] = useState<ModalView>("menu");

  // Backup state
  const [backupLoading, setBackupLoading] = useState(false);
  const [backupProgressText, setBackupProgressText] = useState("");
  const [backupPercent, setBackupPercent] = useState(0);
  const [backupSuccessMessage, setBackupSuccessMessage] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);

  // Restore state
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [parseLoading, setParseLoading] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [previewResult, setPreviewResult] = useState<{
    metadata?: CmsBackupData["metadata"];
    counts: {
      settings: number;
      products: number;
      testimonials: number;
      articles: number;
      assets: number;
    };
    backupData: CmsBackupData;
    zipFileMap?: Map<string, ArrayBuffer>;
  } | null>(null);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [restoreRunning, setRestoreRunning] = useState(false);
  const [restoreProgressText, setRestoreProgressText] = useState("");
  const [restorePercent, setRestorePercent] = useState(0);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoreSuccess, setRestoreSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleStartBackup = async () => {
    setBackupLoading(true);
    setBackupError(null);
    setBackupSuccessMessage(null);
    setBackupPercent(0);
    setBackupProgressText("Memulai proses backup...");

    const res = await exportCmsBackup((step, percent) => {
      setBackupProgressText(step);
      setBackupPercent(percent);
    });

    setBackupLoading(false);
    if (res.success) {
      setBackupSuccessMessage(`Backup berhasil diunduh sebagai file "${res.fileName}"`);
    } else {
      setBackupError(res.error || "Gagal melakukan backup.");
    }
  };

  const handleFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setRestoreFile(file);
    setParseLoading(true);
    setParseError(null);
    setPreviewResult(null);

    const result = await parseBackupFile(file);
    setParseLoading(false);

    if (!result.isValid || !result.backupData) {
      setParseError(result.error || "File backup tidak valid.");
      return;
    }

    setPreviewResult({
      metadata: result.metadata,
      counts: result.counts,
      backupData: result.backupData,
      zipFileMap: result.zipFileMap,
    });
    setView("restore_preview");
  };

  const handleExecuteRestore = async () => {
    if (!previewResult?.backupData) return;

    setRestoreRunning(true);
    setView("restore_progress");
    setRestoreError(null);
    setRestoreSuccess(false);
    setRestorePercent(0);
    setRestoreProgressText("Memulai pemulihan data...");

    const res = await restoreCmsData(
      previewResult.backupData,
      previewResult.zipFileMap,
      (step, percent) => {
        setRestoreProgressText(step);
        setRestorePercent(percent);
      }
    );

    setRestoreRunning(false);
    if (res.success) {
      setRestoreSuccess(true);
      onRestored();
    } else {
      setRestoreError(res.error || "Gagal melakukan pemulihan data.");
    }
  };

  const resetAll = () => {
    setView("menu");
    setBackupLoading(false);
    setBackupSuccessMessage(null);
    setBackupError(null);
    setRestoreFile(null);
    setPreviewResult(null);
    setParseError(null);
    setConfirmOverwrite(false);
    setRestoreRunning(false);
    setRestoreSuccess(false);
    setRestoreError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-cmyk-cyan flex items-center justify-center shrink-0">
              <LucideIcon name="Database" size={18} />
            </div>
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">
                Backup &amp; Restore CMS
              </h2>
              <p className="text-[11px] text-slate-500">
                Kelola arsip data &amp; aset gambar Landing Page Nala Media
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              resetAll();
              onClose();
            }}
            className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Tutup"
          >
            <LucideIcon name="X" size={18} />
          </button>
        </div>

        {/* Modal Body Content */}
        <div className="p-6 space-y-6">
          {/* VIEW: MENU PILIHAN */}
          {view === "menu" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Tombol Backup */}
              <button
                type="button"
                onClick={() => setView("backup")}
                className="group p-5 rounded-xl border border-slate-200 hover:border-cmyk-cyan hover:bg-cyan-50/20 text-left transition-all cursor-pointer flex flex-col justify-between space-y-4"
              >
                <div className="w-10 h-10 rounded-lg bg-cyan-50 text-cyan-700 group-hover:bg-cmyk-cyan group-hover:text-white flex items-center justify-center transition-colors">
                  <LucideIcon name="Download" size={20} />
                </div>
                <div>
                  <div className="font-bold text-sm text-slate-900 group-hover:text-cyan-900">
                    Backup CMS (.zip)
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Unduh seluruh data 4 tabel CMS beserta arsip gambar dalam satu file ZIP.
                  </p>
                </div>
                <div className="flex items-center gap-1 text-xs font-bold text-cyan-700">
                  <span>Mulai Backup</span>
                  <LucideIcon name="ArrowRight" size={14} />
                </div>
              </button>

              {/* Tombol Restore */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="group p-5 rounded-xl border border-slate-200 hover:border-cmyk-magenta hover:bg-rose-50/20 text-left transition-all cursor-pointer flex flex-col justify-between space-y-4"
              >
                <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-700 group-hover:bg-cmyk-magenta group-hover:text-white flex items-center justify-center transition-colors">
                  <LucideIcon name="Upload" size={20} />
                </div>
                <div>
                  <div className="font-bold text-sm text-slate-900 group-hover:text-rose-900">
                    Restore CMS (.zip / .json)
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Pulihkan data tabel CMS &amp; unggah ulang aset gambar ke storage Supabase.
                  </p>
                </div>
                <div className="flex items-center gap-1 text-xs font-bold text-rose-700">
                  <span>Pilih File Arsip</span>
                  <LucideIcon name="ArrowRight" size={14} />
                </div>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".zip,.json"
                onChange={handleFileSelected}
                className="hidden"
              />
            </div>
          )}

          {/* VIEW: BACKUP PROCESS */}
          {view === "backup" && (
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setView("menu")}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                >
                  <LucideIcon name="ArrowLeft" size={14} />
                  <span>Kembali</span>
                </button>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4 text-center">
                <div className="w-12 h-12 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center mx-auto">
                  <LucideIcon
                    name={backupLoading ? "Loader2" : backupSuccessMessage ? "CheckCircle2" : "DownloadCloud"}
                    size={24}
                    className={backupLoading ? "animate-spin" : ""}
                  />
                </div>

                <div>
                  <h3 className="font-display font-bold text-base text-slate-900">
                    Backup Arsip CMS Nala Media
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                    Mengekspor pengaturan website, produk, portofolio, testimoni, artikel, dan seluruh gambar ke file ZIP.
                  </p>
                </div>

                {backupLoading && (
                  <div className="space-y-2 pt-2">
                    <div className="flex justify-between text-xs font-medium text-slate-600">
                      <span>{backupProgressText}</span>
                      <span>{backupPercent}%</span>
                    </div>
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-cmyk-cyan h-full transition-all duration-300"
                        style={{ width: `${backupPercent}%` }}
                      ></div>
                    </div>
                  </div>
                )}

                {backupSuccessMessage && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-semibold text-emerald-800">
                    {backupSuccessMessage}
                  </div>
                )}

                {backupError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs font-semibold text-rose-700">
                    {backupError}
                  </div>
                )}

                {!backupLoading && !backupSuccessMessage && (
                  <button
                    type="button"
                    onClick={handleStartBackup}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-cmyk-cyan transition-colors cursor-pointer"
                  >
                    <LucideIcon name="Download" size={15} />
                    <span>Mulai Unduh File Backup ZIP</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* VIEW: RESTORE PREVIEW */}
          {view === "restore_preview" && previewResult && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setView("menu")}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                >
                  <LucideIcon name="ArrowLeft" size={14} />
                  <span>Pilih File Lain</span>
                </button>
                <span className="text-[11px] font-mono text-slate-400 truncate max-w-[200px]">
                  {restoreFile?.name}
                </span>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700 border-b border-slate-200 pb-2">
                  <span>Ringkasan Isi Backup</span>
                  <span className="text-cmyk-magenta font-mono">
                    v{previewResult.metadata?.schemaVersion || 1}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex justify-between items-center">
                    <span className="text-slate-600">Pengaturan (Settings)</span>
                    <span className="font-bold font-mono text-slate-900">
                      {previewResult.counts.settings} baris
                    </span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex justify-between items-center">
                    <span className="text-slate-600">Produk / Layanan</span>
                    <span className="font-bold font-mono text-slate-900">
                      {previewResult.counts.products} item
                    </span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex justify-between items-center">
                    <span className="text-slate-600">Testimoni</span>
                    <span className="font-bold font-mono text-slate-900">
                      {previewResult.counts.testimonials} ulasan
                    </span>
                  </div>
                  <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex justify-between items-center">
                    <span className="text-slate-600">Artikel Edukasi</span>
                    <span className="font-bold font-mono text-slate-900">
                      {previewResult.counts.articles} artikel
                    </span>
                  </div>
                </div>

                <div className="bg-white p-2.5 rounded-lg border border-slate-200 flex justify-between items-center text-xs">
                  <span className="text-slate-600">Arsip Gambar (Assets ZIP)</span>
                  <span className="font-bold font-mono text-slate-900">
                    {previewResult.counts.assets} file gambar
                  </span>
                </div>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-xs text-amber-900">
                <LucideIcon name="AlertTriangle" size={16} className="shrink-0 mt-0.5 text-amber-600" />
                <span>
                  Perhatian: Proses restore akan menimpa (upsert) data CMS yang ada di database saat ini. Pastikan Anda telah melakukan backup data terbaru sebelumnya.
                </span>
              </div>

              <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={confirmOverwrite}
                  onChange={(e) => setConfirmOverwrite(e.target.checked)}
                  className="rounded border-slate-300 text-slate-900 focus:ring-slate-900 w-4 h-4"
                />
                <span>Saya mengonfirmasi untuk memulihkan dan menimpa data CMS.</span>
              </label>

              <button
                type="button"
                disabled={!confirmOverwrite}
                onClick={handleExecuteRestore}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <LucideIcon name="UploadCloud" size={16} />
                <span>Jalankan Restore CMS Sekarang</span>
              </button>
            </div>
          )}

          {/* VIEW: RESTORE PROGRESS / RESULT */}
          {view === "restore_progress" && (
            <div className="space-y-5 text-center py-4">
              <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                <LucideIcon
                  name={restoreRunning ? "Loader2" : restoreSuccess ? "CheckCircle2" : "AlertCircle"}
                  size={24}
                  className={restoreRunning ? "animate-spin" : ""}
                />
              </div>

              <div>
                <h3 className="font-display font-bold text-base text-slate-900">
                  {restoreRunning
                    ? "Memulihkan Data CMS..."
                    : restoreSuccess
                    ? "Restore Data Berhasil!"
                    : "Restore Gagal"}
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  {restoreRunning
                    ? restoreProgressText
                    : restoreSuccess
                    ? "Seluruh data CMS dan aset gambar berhasil dipulihkan ke database Supabase."
                    : restoreError}
                </p>
              </div>

              {restoreRunning && (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-medium text-slate-600">
                    <span>{restoreProgressText}</span>
                    <span>{restorePercent}%</span>
                  </div>
                  <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-rose-600 h-full transition-all duration-300"
                      style={{ width: `${restorePercent}%` }}
                    ></div>
                  </div>
                </div>
              )}

              {restoreSuccess && (
                <button
                  type="button"
                  onClick={() => {
                    resetAll();
                    onClose();
                  }}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-cmyk-magenta transition-colors cursor-pointer"
                >
                  <LucideIcon name="Check" size={15} />
                  <span>Selesai &amp; Tutup Modal</span>
                </button>
              )}

              {restoreError && (
                <button
                  type="button"
                  onClick={() => setView("menu")}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <LucideIcon name="RotateCcw" size={15} />
                  <span>Coba Lagi</span>
                </button>
              )}
            </div>
          )}

          {parseLoading && (
            <div className="text-center py-6 space-y-2">
              <LucideIcon name="Loader2" size={24} className="animate-spin mx-auto text-cmyk-magenta" />
              <p className="text-xs text-slate-600 font-medium">Membaca dan memvalidasi file backup...</p>
            </div>
          )}

          {parseError && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs font-semibold text-rose-700">
              {parseError}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
