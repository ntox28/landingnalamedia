import { useState, useEffect, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";
import LucideIcon from "../LucideIcon";

interface BotConfig {
  max_requests_per_minute: number;
  max_requests_per_hour: number;
  max_requests_per_day: number;
  max_input_length: number;
  max_output_tokens: number;
}

export default function BotLimitsTab() {
  const [config, setConfig] = useState<BotConfig>({
    max_requests_per_minute: 5,
    max_requests_per_hour: 30,
    max_requests_per_day: 150,
    max_input_length: 600,
    max_output_tokens: 220,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadConfig = async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMessage(null);

    try {
      const { data, error } = await supabase
        .from("bot_rate_limit_configs")
        .select("*")
        .eq("id", 1)
        .maybeSingle();

      if (error) {
        setErrorMessage(`Gagal memuat pengaturan bot: ${error.message}`);
      } else if (data) {
        setConfig({
          max_requests_per_minute: Number(data.max_requests_per_minute ?? 5),
          max_requests_per_hour: Number(data.max_requests_per_hour ?? 30),
          max_requests_per_day: Number(data.max_requests_per_day ?? 150),
          max_input_length: Number(data.max_input_length ?? 600),
          max_output_tokens: Number(data.max_output_tokens ?? 220),
        });
      }
    } catch {
      setErrorMessage("Terjadi gangguan jaringan saat memuat konfigurasi bot.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    setErrorMessage(null);
    setSuccessMessage(null);
    setSaving(true);

    try {
      const payload = {
        id: 1,
        max_requests_per_minute: Math.max(1, Number(config.max_requests_per_minute)),
        max_requests_per_hour: Math.max(1, Number(config.max_requests_per_hour)),
        max_requests_per_day: Math.max(1, Number(config.max_requests_per_day)),
        max_input_length: Math.max(50, Number(config.max_input_length)),
        max_output_tokens: Math.max(50, Number(config.max_output_tokens)),
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from("bot_rate_limit_configs")
        .upsert(payload, { onConflict: "id" });

      if (error) {
        setErrorMessage(`Gagal menyimpan pengaturan bot: ${error.message}`);
      } else {
        setSuccessMessage("Pengaturan pembatasan Nala Bot berhasil disimpan.");
      }
    } catch {
      setErrorMessage("Terjadi gangguan koneksi saat menyimpan pengaturan bot.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 animate-pulse">
        <div className="h-5 w-48 bg-slate-200 rounded"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-11 bg-slate-100 rounded-lg"></div>
          <div className="h-11 bg-slate-100 rounded-lg"></div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium"
        >
          <LucideIcon name="AlertCircle" size={18} className="shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 font-medium"
        >
          <LucideIcon name="CheckCircle2" size={18} className="shrink-0 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
        <div>
          <h3 className="font-display font-bold text-lg text-slate-900">
            Pengaturan Pembatasan Nala Bot & Token Quota
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Atur batas frekuensi request per pengguna serta batasan karakter dan token jawaban untuk menghemat konsumsi token Gemini AI.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-2">
              Maks. Request / Menit
            </label>
            <input
              type="number"
              min={1}
              max={60}
              required
              value={config.max_requests_per_minute}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  max_requests_per_minute: parseInt(e.target.value) || 1,
                }))
              }
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
            <p className="mt-1 text-xs text-slate-500">Batas ketat per 1 menit.</p>
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-2">
              Maks. Request / Jam
            </label>
            <input
              type="number"
              min={1}
              max={1000}
              required
              value={config.max_requests_per_hour}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  max_requests_per_hour: parseInt(e.target.value) || 1,
                }))
              }
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
            <p className="mt-1 text-xs text-slate-500">Batas kumulatif per 1 jam.</p>
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-2">
              Maks. Request / Hari
            </label>
            <input
              type="number"
              min={1}
              max={10000}
              required
              value={config.max_requests_per_day}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  max_requests_per_day: parseInt(e.target.value) || 1,
                }))
              }
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
            <p className="mt-1 text-xs text-slate-500">Batas harian per perangkat.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-slate-100">
          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-2">
              Panjang Maks. Pesan Masuk (Karakter)
            </label>
            <input
              type="number"
              min={50}
              max={2000}
              required
              value={config.max_input_length}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  max_input_length: parseInt(e.target.value) || 50,
                }))
              }
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
            <p className="mt-1 text-xs text-slate-500">
              Mencegah pengguna mengirim prompt panjang yang menghabiskan token input.
            </p>
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-bold text-slate-800 mb-2">
              Panjang Maks. Jawaban (Max Output Tokens)
            </label>
            <input
              type="number"
              min={50}
              max={1000}
              required
              value={config.max_output_tokens}
              onChange={(e) =>
                setConfig((prev) => ({
                  ...prev,
                  max_output_tokens: parseInt(e.target.value) || 50,
                }))
              }
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
            <p className="mt-1 text-xs text-slate-500">
              Membatasi jumlah token output Gemini agar balasan selalu padat & hemat token.
            </p>
          </div>
        </div>

        <div className="pt-4 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm transition-colors shadow-sm disabled:opacity-60 cursor-pointer"
          >
            {saving ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <LucideIcon name="Save" size={18} />
                <span>Simpan Pengaturan Bot</span>
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
