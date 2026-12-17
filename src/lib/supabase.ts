import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { LiveOrderTickerItem, TrackOrderResponse } from "../types";

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || "").trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || "").trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes("YOUR_PROJECT_REF") &&
    !supabaseAnonKey.includes("YOUR_SUPABASE_ANON_KEY")
);

/**
 * Klien Supabase bersama untuk fitur publik (pelacakan order, ticker, konten landing)
 * sekaligus autentikasi developer & pengelolaan CMS di rute /dashboard.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;

export interface TrackOrderParams {
  storeIdentifier: string;
  invoiceNumber: string;
  phoneLast4: string;
  tenantLockedMode?: boolean;
}

/**
 * Memanggil RPC `public_landing_track_order` secara read-only tanpa query tabel langsung.
 * Apabila migrasi `stage3_30` belum dijalankan di Supabase, otomatis fallback ke `public_track_order`.
 */
export async function trackPublicOrder(
  params: TrackOrderParams
): Promise<{ data: TrackOrderResponse | null; errorMessage: string | null }> {
  if (!supabase) {
    return {
      data: null,
      errorMessage:
        "Koneksi pelacakan order belum dikonfigurasi (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY belum diatur).",
    };
  }

  const p_store_identifier = params.storeIdentifier.trim();
  const p_invoice_number = params.invoiceNumber.trim();
  const p_phone_last4 = params.phoneLast4.replace(/\D/g, "").slice(0, 4);

  if (
    !params.tenantLockedMode &&
    (p_store_identifier.length < 2 || p_store_identifier.length > 120)
  ) {
    return {
      data: {
        found: false,
        code: "INVALID_INPUT",
        message: "Kode atau nama toko harus terdiri dari 2 sampai 120 karakter.",
      },
      errorMessage: null,
    };
  }

  if (p_store_identifier.length > 120) {
    return {
      data: {
        found: false,
        code: "INVALID_INPUT",
        message: "Identitas toko maksimal 120 karakter.",
      },
      errorMessage: null,
    };
  }

  if (p_invoice_number.length < 2 || p_invoice_number.length > 64) {
    return {
      data: {
        found: false,
        code: "INVALID_INPUT",
        message: "Nomor nota / invoice harus terdiri dari 2 sampai 64 karakter.",
      },
      errorMessage: null,
    };
  }

  if (!/^[0-9]{4}$/.test(p_phone_last4)) {
    return {
      data: {
        found: false,
        code: "INVALID_INPUT",
        message: "Masukkan tepat 4 digit angka terakhir nomor HP/WhatsApp pelanggan.",
      },
      errorMessage: null,
    };
  }

  try {
    let { data, error } = await supabase.rpc("public_landing_track_order", {
      p_store_identifier,
      p_invoice_number,
      p_phone_last4,
    });

    // Fallback aman bila migrasi stage3_30 belum sempat dijalankan di Supabase
    if (
      error &&
      (error.code === "PGRST202" ||
        error.code === "42883" ||
        (error.message || "").includes("public_landing_track_order"))
    ) {
      if (p_store_identifier.length >= 2) {
        const fallbackRes = await supabase.rpc("public_track_order", {
          p_store_identifier,
          p_invoice_number,
          p_phone_last4,
        });
        data = fallbackRes.data;
        error = fallbackRes.error;
      }
    }

    if (error) {
      return {
        data: null,
        errorMessage:
          "Gagal menghubungi server pelacakan order. Silakan periksa koneksi internet Anda lalu coba kembali.",
      };
    }

    if (!data || typeof data !== "object") {
      return {
        data: null,
        errorMessage: "Respons server tidak sesuai. Silakan coba beberapa saat lagi.",
      };
    }

    return {
      data: data as TrackOrderResponse,
      errorMessage: null,
    };
  } catch {
    return {
      data: null,
      errorMessage:
        "Terjadi gangguan koneksi saat mengambil status pesanan. Silakan coba lagi sebentar lagi.",
    };
  }
}

let cachedTickerPromise: Promise<LiveOrderTickerItem[]> | null = null;

/**
 * Mengosongkan cache Live Order Ticker (dipanggil saat pengaturan CMS diperbarui).
 */
export function invalidateLatestOrderTickerCache(): void {
  cachedTickerPromise = null;
}

/**
 * Memanggil RPC `public_latest_order_ticker` tepat 1 kali per page load
 * tanpa Realtime dan tanpa polling. Hanya mengambil 3 field non-PII.
 */
export function fetchLatestOrderTicker(): Promise<LiveOrderTickerItem[]> {
  if (!supabase) {
    return Promise.resolve([]);
  }

  if (cachedTickerPromise) {
    return cachedTickerPromise;
  }

  cachedTickerPromise = (async () => {
    try {
      const { data, error } = await supabase.rpc("public_latest_order_ticker");
      if (error || !Array.isArray(data)) {
        return [];
      }

      const sanitized: LiveOrderTickerItem[] = [];
      for (const raw of data) {
        if (sanitized.length >= 10) break;
        if (!raw || typeof raw !== "object") continue;
        const record = raw as Record<string, unknown>;
        const invoiceNumber =
          typeof record.invoice_number === "string"
            ? record.invoice_number.trim()
            : "";
        const itemSummary =
          typeof record.item_summary === "string"
            ? record.item_summary.trim()
            : "";
        const status =
          typeof record.status === "string" ? record.status.trim() : "";

        if (!invoiceNumber) continue;

        sanitized.push({
          invoice_number: invoiceNumber,
          item_summary: itemSummary || "Pesanan Cetak",
          status: status || "Diproses",
        });
      }

      return sanitized;
    } catch {
      return [];
    }
  })();

  return cachedTickerPromise;
}

