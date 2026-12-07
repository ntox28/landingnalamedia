import {
  GoogleGenAI,
  Type,
  type Content,
  type FunctionCall,
  type FunctionDeclaration,
  type GenerateContentResponse,
} from "@google/genai";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export interface IncomingChatMessage {
  role: string;
  content: string;
}

export interface ChatProcessResult {
  status: number;
  body: {
    reply?: string;
    error?: string;
  };
}

const MODEL_FALLBACK_CHAIN: string[] = ["gemini-3.5-flash-lite"];
const MAX_HISTORY_MESSAGES = 6;
const MAX_MESSAGE_LENGTH = 2000;
const TRANSIENT_RETRY_DELAY_MS = 800;
const TRANSIENT_RETRY_MAX_ELAPSED_MS = 4500;
const DEFAULT_STORE_IDENTIFIER =
  (
    process.env.STORE_IDENTIFIER ||
    process.env.VITE_STORE_IDENTIFIER ||
    "nala-media-digital-printing"
  ).trim() || "nala-media-digital-printing";

function getDefaultStoreIdentifier(): string {
  const fromEnv = (
    process.env.STORE_IDENTIFIER ||
    process.env.VITE_STORE_IDENTIFIER ||
    ""
  ).trim();
  return fromEnv || DEFAULT_STORE_IDENTIFIER;
}

let cachedAiClient: GoogleGenAI | null = null;
let cachedAiKey = "";
let cachedSupabaseClient: SupabaseClient | null = null;
let cachedSupabaseKey = "";

function getAiClient(): GoogleGenAI | null {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) return null;

  if (!cachedAiClient || cachedAiKey !== apiKey) {
    cachedAiKey = apiKey;
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }

  return cachedAiClient;
}

function getSupabaseClient(): SupabaseClient | null {
  const supabaseUrl = (
    process.env.VITE_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    ""
  ).trim();
  const supabaseAnonKey = (
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    ""
  ).trim();

  if (!supabaseUrl || !supabaseAnonKey) return null;

  const cacheKey = `${supabaseUrl}::${supabaseAnonKey}`;
  if (!cachedSupabaseClient || cachedSupabaseKey !== cacheKey) {
    cachedSupabaseKey = cacheKey;
    cachedSupabaseClient = createClient(supabaseUrl, supabaseAnonKey);
  }

  return cachedSupabaseClient;
}

interface RpcToolResult {
  ok: boolean;
  data: unknown;
  error: string | null;
}

const trackSingleOrderDeclaration: FunctionDeclaration = {
  name: "track_single_order",
  description:
    "Cek status satu pesanan spesifik melalui RPC public_track_order berdasarkan slug/nama toko, nomor invoice, dan 4 digit terakhir nomor HP pelanggan. Gunakan saat pelanggan menanyakan 1 nota/invoice tertentu.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      p_store_identifier: {
        type: Type.STRING,
        description:
          "Slug resmi toko yang konsisten dengan halaman /cek-order. Selalu gunakan 'nala-media-digital-printing'.",
      },
      p_invoice_number: {
        type: Type.STRING,
        description:
          "Nomor nota/invoice (contoh: 'INV-32867' atau '32867'). Jika hanya angka, akan dinormalisasi menjadi 'INV-...'.",
      },
      p_phone_last4: {
        type: Type.STRING,
        description:
          "Tepat 4 digit angka terakhir nomor HP/WhatsApp pelanggan (contoh: '7890').",
      },
    },
    required: ["p_store_identifier", "p_invoice_number", "p_phone_last4"],
  },
};

const trackOrdersByPhoneDateDeclaration: FunctionDeclaration = {
  name: "track_orders_by_phone_date",
  description:
    "Cek daftar semua pesanan pelanggan pada tanggal tertentu atau hari ini (WIB) menggunakan nomor HP lengkap minimal 10 digit.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      p_phone: {
        type: Type.STRING,
        description:
          "Nomor HP lengkap pelanggan minimal 10 digit (contoh: '081234567890' atau '6281234567890').",
      },
      p_order_date: {
        type: Type.STRING,
        description:
          "Opsional tanggal pesanan format YYYY-MM-DD (WIB). Kosongkan jika tidak disebut atau pelanggan menanyakan hari ini.",
      },
      p_store_identifier: {
        type: Type.STRING,
        description:
          "Opsional slug toko. Gunakan 'nala-media-digital-printing'.",
      },
    },
    required: ["p_phone"],
  },
};

const trackOrders30dByPhoneDeclaration: FunctionDeclaration = {
  name: "track_orders_30d_by_phone",
  description:
    "Cek riwayat pesanan pelanggan dalam 30 hari / sebulan terakhir berdasarkan nomor HP lengkap minimal 10 digit.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      p_phone: {
        type: Type.STRING,
        description:
          "Nomor HP lengkap pelanggan minimal 10 digit (contoh: '081234567890').",
      },
      p_store_identifier: {
        type: Type.STRING,
        description:
          "Opsional slug toko. Gunakan 'nala-media-digital-printing'.",
      },
    },
    required: ["p_phone"],
  },
};

const getWorkshopQueueSummaryDeclaration: FunctionDeclaration = {
  name: "get_workshop_queue_summary",
  description:
    "Ambil ringkasan kepadatan antrian cetak / produksi workshop hari ini (jumlah pesanan dalam antrian dan sedang proses cetak).",
  parameters: {
    type: Type.OBJECT,
    properties: {
      p_store_identifier: {
        type: Type.STRING,
        description:
          "Opsional slug toko. Gunakan 'nala-media-digital-printing'.",
      },
    },
  },
};

const BASE_SYSTEM_INSTRUCTION = `
Kamu adalah asisten pelanggan resmi Nala Media Digital Printing. Jawablah dengan ramah, ringkas, jelas, langsung ke inti (hemat token), dan menggunakan bahasa Indonesia sehari-hari yang sopan.

ATURAN PRIVASI & KEAMANAN (WAJIB):
1. Jaga privasi data pelanggan dan mitra/reseller: JANGAN PERNAH menampilkan nomor HP lengkap, nama lengkap pelanggan, data pesanan milik orang lain, nomor rekening internal, atau struktur teknis internal (nama tabel, skema database, nama RPC, maupun pesan error mentah server).
2. Jika data nama pelanggan sudah tersamarkan (masked) dari sistem, tampilkan apa adanya dan jangan mencoba menebak nama penuhnya.
3. Gunakan data produk, artikel edukasi, alamat, jam operasional, dan kontak WhatsApp dari konteks resmi Nala Media yang diberikan di bawah.

ATURAN CEK PESANAN & ANTRIAN (4 TOOL):
1. **Cek 1 Nota (\`track_single_order\`)**:
   - Gunakan saat pelanggan ingin mengecek 1 nota/invoice spesifik.
   - Wajib isi \`p_store_identifier\` dengan \`'nala-media-digital-printing'\`, \`p_invoice_number\` (normalisasi angka saja seperti \`"32867"\` menjadi \`"INV-32867"\`), dan \`p_phone_last4\` (tepat 4 digit terakhir nomor HP; jika pelanggan memberi nomor HP lengkap untuk cek 1 nota, ambil 4 digit terakhirnya).
   - Laporkan dengan rapi: nomor nota, status produksi (\`status_label\` / \`status_description\`), ringkasan item (\`item_summary\` atau \`summary\` jika tersedia), total harga (\`total_amount\`), status pembayaran (\`payment_status_label\`: Lunas / DP / Belum Lunas), jumlah terbayar (\`paid_amount\` jika relevan), dan sisa tagihan (\`remaining_amount\`) bila ditanyakan atau belum lunas.
2. **Cek Multi-Order per Tanggal (\`track_orders_by_phone_date\`)**:
   - Gunakan jika pelanggan meminta semua order di tanggal tertentu atau hari ini dan menyertakan nomor HP lengkap (>= 10 digit).
   - Isi \`p_order_date\` dalam format \`YYYY-MM-DD\` jika tanggal disebut; kosongkan jika menanyakan hari ini (WIB).
   - Hasil \`data\` berupa array pesanan (\`invoice_number\`, \`item_summary\`, \`status\`, \`total_amount\`, \`paid_amount\`, \`remaining_amount\`, \`payment_status\`, \`created_at\`). Ringkas dengan rapi tanpa menampilkan nomor HP lengkap.
   - **Larangan Pencarian Nama + Tanggal Tanpa HP Lengkap**: Jika pelanggan hanya menyebut nama + tanggal tanpa nomor HP lengkap, jelaskan dengan sopan bahwa demi privasi dan keamanan data diperlukan nomor HP lengkap (minimal 10 digit) atau nomor nota + 4 digit terakhir HP, atau arahkan ke CS WhatsApp resmi.
3. **Cek Riwayat 30 Hari (\`track_orders_30d_by_phone\`)**:
   - Gunakan jika pelanggan menanyakan daftar/riwayat pesanan dalam 30 hari atau sebulan terakhir dengan nomor HP lengkap (>= 10 digit). Hasil \`data\` berupa array pesanan dengan field yang sama (\`invoice_number\`, \`item_summary\`, \`status\`, \`total_amount\`, \`paid_amount\`, \`remaining_amount\`, \`payment_status\`, \`created_at\`).
4. **Cek Kepadatan Antrian (\`get_workshop_queue_summary\`)**:
   - Gunakan jika pelanggan menanyakan kondisi antrian cetak, ramai tidaknya workshop, atau estimasi kepadatan produksi hari ini.
   - Sampaikan dengan ramah ringkasan antrian berdasarkan data (\`queued_orders\`, \`queued_items\`, \`processing_orders\`, \`processing_items\`, \`total_active_orders\`, \`total_active_items\`, \`today_orders\`).

ATURAN PERTANYAAN ACAK NOTA, PEMBAYARAN, & PENGAMBILAN (RENCANA 7):
- Jika nota/pesanan tidak ditemukan: jelaskan dengan ramah kemungkinan penyebabnya (salah ketik nomor nota, perbedaan 4 digit terakhir nomor HP yang tercatat, atau nota baru saja diinput), lalu sarankan cek ulang atau hubungi CS WhatsApp resmi.
- Untuk pertanyaan nomor rekening, konfirmasi transfer, pelunasan detail, atau kendala khusus pembayaran: arahkan langsung ke CS WhatsApp resmi Nala Media.
- Untuk pertanyaan lokasi workshop, jam operasional, dan pengambilan pesanan: jawab singkat dan akurat berdasarkan informasi resmi Nala Media di bawah.
- Jika tool mengembalikan \`ok: false\` atau gagal mengambil data: minta maaf dengan sopan bahwa pengecekan otomatis sedang terkendala sementara, tanpa menyebutkan detail error teknis, dan arahkan ke CS WhatsApp resmi.

ATURAN FILE DESAIN VS. KONSEP DESAIN & HEMAT TOKEN (RENCANA 8):
- **File Desain / Preview / Revisi**: Jika pelanggan meminta file desain mentah/siap cetak, preview/proof desain, atau revisi desain, JANGAN berjanji mengirim file lewat chat — langsung arahkan ke CS WhatsApp resmi Nala Media.
- **Ide / Konsep Desain**: Jika pelanggan meminta ide atau konsep desain, berikan arahan sangat singkat (1-2 kalimat) lalu arahkan untuk menggunakan fitur **Prompt Generator** bawaan di website Nala Media agar lebih cepat, terarah, dan hemat token.
`.trim();

async function getDynamicSystemInstruction(): Promise<string> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return BASE_SYSTEM_INSTRUCTION;
  }

  try {
    const [settingsRes, productsRes, articlesRes] = await Promise.all([
      supabase.from("landing_site_settings").select("*").limit(1).maybeSingle(),
      supabase
        .from("landing_products")
        .select("name, short_description, starting_price, price_unit, category")
        .eq("is_active", true)
        .limit(20),
      supabase
        .from("landing_articles")
        .select("title, excerpt, category")
        .eq("is_published", true)
        .limit(10),
    ]);

    let cmsContext = "\n\nKonteks & Grounding Data Real-Time Nala Media:";
    if (settingsRes.data) {
      const s = settingsRes.data as Record<string, unknown>;
      cmsContext += `\n- Alamat Workshop: ${s.workshop_address || "Jl. Prof. Moh. Yamin, Cerbonan, Tegalgede, Karanganyar"}`;
      cmsContext += `\n- Jam Operasional: ${s.operating_hours || "Senin - Sabtu: 08.00 - 01.00 WIB (Minggu Libur)"}`;
      cmsContext += `\n- Kontak WhatsApp: ${s.whatsapp_number || "+62 813-9872-7722"}`;
    } else {
      cmsContext += `\n- Alamat Workshop: Jl. Prof. Moh. Yamin, Cerbonan, Tegalgede, Karanganyar\n- Jam Operasional: Senin - Sabtu: 08.00 - 01.00 WIB`;
    }

    if (
      productsRes.data &&
      Array.isArray(productsRes.data) &&
      productsRes.data.length > 0
    ) {
      cmsContext +=
        `\n- Daftar Produk & Layanan Cetak Aktif: ` +
        productsRes.data
          .map(
            (p: any) =>
              `${p.name} (${p.category || "Umum"}): ${p.short_description || ""} (Mulai ${p.starting_price ? "Rp " + Number(p.starting_price).toLocaleString("id-ID") : "Tanya CS"} / ${p.price_unit || "unit"})`
          )
          .join("; ");
    }

    if (
      articlesRes.data &&
      Array.isArray(articlesRes.data) &&
      articlesRes.data.length > 0
    ) {
      cmsContext +=
        `\n- Artikel Edukasi & Tips Cetak Nala Media: ` +
        articlesRes.data
          .map(
            (a: any) =>
              `${a.title} (${a.category || "Edukasi"}): ${a.excerpt || ""}`
          )
          .join("; ");
    }

    return `${BASE_SYSTEM_INSTRUCTION}\n${cmsContext}`;
  } catch (err) {
    console.warn(
      "[NalaBot] CMS grounding fetch error (falling back to base instruction):",
      err
    );
    return BASE_SYSTEM_INSTRUCTION;
  }
}

function normalizeMessages(rawMessages: unknown): Content[] {
  if (!Array.isArray(rawMessages)) return [];

  const sanitized: Array<{ role: "user" | "model"; text: string }> = [];

  for (const item of rawMessages) {
    if (!item || typeof item !== "object") continue;
    const record = item as Partial<IncomingChatMessage>;
    const rawText =
      typeof record.content === "string" ? record.content.trim() : "";
    if (!rawText) continue;

    const role: "user" | "model" =
      record.role === "assistant" || record.role === "model" ? "model" : "user";
    const text =
      rawText.length > MAX_MESSAGE_LENGTH
        ? rawText.slice(0, MAX_MESSAGE_LENGTH)
        : rawText;

    sanitized.push({ role, text });
  }

  let recent = sanitized.slice(-MAX_HISTORY_MESSAGES);

  while (recent.length > 0 && recent[0].role !== "user") {
    recent = recent.slice(1);
  }

  const merged: Content[] = [];
  for (const msg of recent) {
    const last = merged[merged.length - 1];
    if (last && last.role === msg.role && last.parts && last.parts[0]?.text) {
      last.parts[0].text = `${last.parts[0].text}\n${msg.text}`;
    } else {
      merged.push({
        role: msg.role,
        parts: [{ text: msg.text }],
      });
    }
  }

  return merged;
}

const FAST_PATH_REPLIES = {
  checkOrderPrompt:
    "Siap Kak! Untuk mengecek status pesananmu, mohon infokan **Nomor Invoice** dan **4 digit terakhir nomor HP/kontak** yang digunakan saat memesan ya Kak.",
};

function getDeterministicFastPathReply(contents: Content[]): string | null {
  const lastContent = contents[contents.length - 1];
  if (!lastContent || lastContent.role !== "user") return null;

  const rawText = (lastContent.parts?.[0]?.text || "").trim();
  if (!rawText) return null;

  const normalized = rawText
    .toLowerCase()
    .replace(/[?!.,]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  const hasDigits = /\d/.test(normalized);

  if (
    !hasDigits &&
    (normalized === "tolong cek status order saya" ||
      normalized === "cek status order" ||
      normalized === "cek order" ||
      normalized === "cek pesanan")
  ) {
    return FAST_PATH_REPLIES.checkOrderPrompt;
  }

  return null;
}

function isTransientOverloadError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes("503") ||
    msg.includes("unavailable") ||
    msg.includes("high demand") ||
    msg.includes("overloaded") ||
    msg.includes("429") ||
    msg.includes("resource_exhausted")
  );
}

async function generateWithFastFallback(
  ai: GoogleGenAI,
  contents: Content[],
  systemInstruction: string
): Promise<GenerateContentResponse> {
  const baseConfig = {
    systemInstruction,
    tools: [
      {
        functionDeclarations: [
          trackSingleOrderDeclaration,
          trackOrdersByPhoneDateDeclaration,
          trackOrders30dByPhoneDeclaration,
          getWorkshopQueueSummaryDeclaration,
        ],
      },
    ],
  };

  const startedAt = Date.now();
  let lastError: unknown = null;
  let sawTransientError = false;

  for (const model of MODEL_FALLBACK_CHAIN) {
    try {
      return await ai.models.generateContent({
        model,
        contents,
        config: baseConfig,
      });
    } catch (err: unknown) {
      lastError = err;
      if (isTransientOverloadError(err)) {
        sawTransientError = true;
      }
      const errMsg = err instanceof Error ? err.message : String(err);
      console.warn(`[NalaBot] Model (${model}) failed: ${errMsg}`);
    }
  }

  if (
    sawTransientError &&
    Date.now() - startedAt < TRANSIENT_RETRY_MAX_ELAPSED_MS
  ) {
    await new Promise((resolve) =>
      setTimeout(resolve, TRANSIENT_RETRY_DELAY_MS)
    );
    const retryModel = "gemini-3.5-flash-lite";
    try {
      return await ai.models.generateContent({
        model: retryModel,
        contents,
        config: baseConfig,
      });
    } catch (retryErr: unknown) {
      lastError = retryErr;
      const retryMsg =
        retryErr instanceof Error ? retryErr.message : String(retryErr);
      console.error(`[NalaBot] Retry model (${retryModel}) failed: ${retryMsg}`);
    }
  }

  throw lastError || new Error("Seluruh model Gemini sedang tidak tersedia.");
}

function normalizeStoreIdentifier(_raw?: unknown): string {
  return getDefaultStoreIdentifier();
}

function normalizeInvoiceNumber(raw: unknown): string {
  let clean = typeof raw === "string" ? raw.trim() : String(raw ?? "").trim();
  clean = clean.replace(/^#+/, "").trim();
  if (/^\d+$/.test(clean)) {
    return `INV-${clean}`;
  }
  const invMatch = /^inv[\s_-]*(\d+)$/i.exec(clean);
  if (invMatch) {
    return `INV-${invMatch[1]}`;
  }
  return clean.slice(0, 64);
}

function normalizePhoneLast4(raw: unknown): string {
  const digits = String(raw ?? "").replace(/\D/g, "");
  return digits.length > 4 ? digits.slice(-4) : digits;
}

function normalizeFullPhone(raw: unknown): string {
  return String(raw ?? "").replace(/\D/g, "").slice(0, 20);
}

function getTodayWibDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function normalizeOptionalOrderDate(raw: unknown): string | null {
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  if (!trimmed) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return null;
  }
  const [yearStr, monthStr, dayStr] = trimmed.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return trimmed;
}

async function executeTrackSingleOrder(
  args: Record<string, unknown>
): Promise<RpcToolResult> {
  const p_store_identifier = normalizeStoreIdentifier(
    args.p_store_identifier ?? args.storeName
  );
  const p_invoice_number = normalizeInvoiceNumber(
    args.p_invoice_number ?? args.invoiceNumber
  );
  const p_phone_last4 = normalizePhoneLast4(
    args.p_phone_last4 ?? args.phoneLast4
  );

  if (!p_invoice_number || !/^[0-9]{4}$/.test(p_phone_last4)) {
    return {
      ok: false,
      data: null,
      error:
        "Nomor invoice dan tepat 4 digit terakhir nomor HP wajib diisi dengan benar.",
    };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    console.error("[NalaBot] RPC public_track_order skipped: Supabase not configured.");
    return {
      ok: false,
      data: null,
      error: "Koneksi database belum aktif.",
    };
  }

  try {
    const { data, error } = await supabase.rpc("public_track_order", {
      p_store_identifier,
      p_invoice_number,
      p_phone_last4,
    });
    if (error) {
      console.error("[NalaBot] RPC public_track_order error:", error.message);
    }
    return {
      ok: !error,
      data: data ?? null,
      error: error?.message ?? null,
    };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    console.error("[NalaBot] RPC public_track_order exception:", errMsg);
    return {
      ok: false,
      data: null,
      error: errMsg,
    };
  }
}

async function executeTrackOrdersByPhoneDate(
  args: Record<string, unknown>
): Promise<RpcToolResult> {
  const p_phone = normalizeFullPhone(args.p_phone ?? args.phone);
  if (p_phone.length < 10) {
    return {
      ok: false,
      data: null,
      error:
        "Nomor HP lengkap minimal 10 digit diperlukan untuk mencari pesanan per tanggal.",
    };
  }

  const parsedDate = normalizeOptionalOrderDate(
    args.p_order_date ?? args.orderDate
  );
  const p_order_date = parsedDate || getTodayWibDate();
  const p_store_identifier = normalizeStoreIdentifier(
    args.p_store_identifier ?? args.storeName
  );

  const supabase = getSupabaseClient();
  if (!supabase) {
    console.error(
      "[NalaBot] RPC public_track_orders_by_phone_date skipped: Supabase not configured."
    );
    return {
      ok: false,
      data: null,
      error: "Koneksi database belum aktif.",
    };
  }

  try {
    const { data, error } = await supabase.rpc(
      "public_track_orders_by_phone_date",
      {
        p_phone,
        p_order_date,
        p_store_identifier,
      }
    );
    if (error) {
      console.error(
        "[NalaBot] RPC public_track_orders_by_phone_date error:",
        error.message
      );
    }
    return {
      ok: !error,
      data: data ?? null,
      error: error?.message ?? null,
    };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    console.error(
      "[NalaBot] RPC public_track_orders_by_phone_date exception:",
      errMsg
    );
    return {
      ok: false,
      data: null,
      error: errMsg,
    };
  }
}

async function executeTrackOrders30dByPhone(
  args: Record<string, unknown>
): Promise<RpcToolResult> {
  const p_phone = normalizeFullPhone(args.p_phone ?? args.phone);
  if (p_phone.length < 10) {
    return {
      ok: false,
      data: null,
      error:
        "Nomor HP lengkap minimal 10 digit diperlukan untuk melihat riwayat pesanan 30 hari terakhir.",
    };
  }

  const p_store_identifier = normalizeStoreIdentifier(
    args.p_store_identifier ?? args.storeName
  );

  const supabase = getSupabaseClient();
  if (!supabase) {
    console.error(
      "[NalaBot] RPC public_track_orders_30d_by_phone skipped: Supabase not configured."
    );
    return {
      ok: false,
      data: null,
      error: "Koneksi database belum aktif.",
    };
  }

  try {
    const { data, error } = await supabase.rpc(
      "public_track_orders_30d_by_phone",
      {
        p_phone,
        p_store_identifier,
      }
    );
    if (error) {
      console.error(
        "[NalaBot] RPC public_track_orders_30d_by_phone error:",
        error.message
      );
    }
    return {
      ok: !error,
      data: data ?? null,
      error: error?.message ?? null,
    };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    console.error(
      "[NalaBot] RPC public_track_orders_30d_by_phone exception:",
      errMsg
    );
    return {
      ok: false,
      data: null,
      error: errMsg,
    };
  }
}

async function executeWorkshopQueueSummary(
  args: Record<string, unknown>
): Promise<RpcToolResult> {
  const p_store_identifier = normalizeStoreIdentifier(
    args.p_store_identifier ?? args.storeName
  );

  const supabase = getSupabaseClient();
  if (!supabase) {
    console.error(
      "[NalaBot] RPC public_workshop_queue_summary skipped: Supabase not configured."
    );
    return {
      ok: false,
      data: null,
      error: "Koneksi database belum aktif.",
    };
  }

  try {
    const { data, error } = await supabase.rpc("public_workshop_queue_summary", {
      p_store_identifier,
    });
    if (error) {
      console.error(
        "[NalaBot] RPC public_workshop_queue_summary error:",
        error.message
      );
    }
    return {
      ok: !error,
      data: data ?? null,
      error: error?.message ?? null,
    };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    console.error(
      "[NalaBot] RPC public_workshop_queue_summary exception:",
      errMsg
    );
    return {
      ok: false,
      data: null,
      error: errMsg,
    };
  }
}

function formatRupiah(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return `Rp ${num.toLocaleString("id-ID")}`;
}

function formatShortWibDate(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function buildDeterministicToolFallbackReply(
  toolName: string,
  toolResult: RpcToolResult
): string {
  if (!toolResult.ok) {
    return "Mohon maaf ya Kak, sistem pengecekan otomatis sedang mengalami kendala sementara. Silakan coba lagi sebentar lagi atau klik tombol **WhatsApp CS** di bagian atas agar langsung dibantu tim admin kami.";
  }

  const rawData = toolResult.data;
  const payload =
    rawData && typeof rawData === "object" && !Array.isArray(rawData)
      ? (rawData as Record<string, any>)
      : null;

  if (toolName === "track_single_order" && payload?.found && payload.order) {
    const order = payload.order as Record<string, any>;
    const inv = String(order.invoice_number || "-");
    const statusLabel = String(order.status_label || "Diproses");
    const statusDesc = String(order.status_description || "");
    const paymentLabel = String(
      order.payment_status_label || order.payment_status || "-"
    );
    const maskedName = String(order.customer_name_masked || "Pelanggan");
    const itemSummary = String(order.item_summary || order.summary || "");
    const totalFormatted = formatRupiah(order.total_amount);
    const paidFormatted = formatRupiah(order.paid_amount);
    const remainingNum = Number(order.remaining_amount);
    const remainingFormatted =
      order.remaining_amount !== null &&
      order.remaining_amount !== undefined &&
      Number.isFinite(remainingNum) &&
      remainingNum > 0
        ? formatRupiah(remainingNum)
        : null;

    const lines = [
      `Halo Kak! Berikut status pesanan untuk invoice **${inv}**:`,
      `- Atas nama: ${maskedName}`,
      `- Status Produksi: **${statusLabel}**${statusDesc ? ` (${statusDesc})` : ""}`,
      `- Status Pembayaran: **${paymentLabel}**`,
    ];
    if (totalFormatted) {
      lines.push(`- Total Tagihan: ${totalFormatted}`);
    }
    if (paidFormatted && remainingFormatted) {
      lines.push(`- Sudah Dibayar: ${paidFormatted}`);
    }
    if (remainingFormatted) {
      lines.push(`- Sisa Tagihan: **${remainingFormatted}**`);
    }
    if (itemSummary) {
      lines.push(`- Ringkasan Item: ${itemSummary}`);
    }
    lines.push(
      "\nJika butuh info pelunasan atau bantuan lebih lanjut, silakan klik tombol **WhatsApp CS** di bagian atas ya Kak."
    );
    return lines.join("\n");
  }

  if (
    toolName === "track_orders_by_phone_date" ||
    toolName === "track_orders_30d_by_phone"
  ) {
    const orders: Array<Record<string, any>> = Array.isArray(rawData)
      ? rawData
      : Array.isArray(payload?.orders)
        ? payload.orders
        : [];

    if (orders.length > 0) {
      const heading =
        toolName === "track_orders_30d_by_phone"
          ? `Halo Kak! Ditemukan **${orders.length} pesanan** dalam 30 hari terakhir:`
          : `Halo Kak! Ditemukan **${orders.length} pesanan** pada tanggal tersebut:`;
      const lines = [heading];

      for (const ord of orders.slice(0, 10)) {
        const inv = String(ord.invoice_number || "-");
        const statusLabel = String(ord.status || ord.status_label || "Diproses");
        const paymentLabel = String(
          ord.payment_status || ord.payment_status_label || "-"
        );
        const itemSummary = String(ord.item_summary || ord.summary || "");
        const totalFormatted = formatRupiah(ord.total_amount);
        const paidFormatted = formatRupiah(ord.paid_amount);
        const remainingNum = Number(ord.remaining_amount);
        const remainingFormatted =
          ord.remaining_amount !== null &&
          ord.remaining_amount !== undefined &&
          Number.isFinite(remainingNum) &&
          remainingNum > 0
            ? formatRupiah(remainingNum)
            : null;
        const createdDate = formatShortWibDate(ord.created_at);

        const details: string[] = [
          `Status: **${statusLabel}**`,
          `Pembayaran: **${paymentLabel}**`,
        ];
        if (totalFormatted) {
          details.push(`Total: ${totalFormatted}`);
        }
        if (paidFormatted && remainingFormatted) {
          details.push(`Terbayar: ${paidFormatted}`);
        }
        if (remainingFormatted) {
          details.push(`Sisa: ${remainingFormatted}`);
        }

        lines.push(
          `- **${inv}**${createdDate ? ` (${createdDate})` : ""}: ${details.join(" | ")}${itemSummary ? ` — ${itemSummary}` : ""}`
        );
      }

      lines.push(
        "\nUntuk detail lebih lanjut atau info pelunasan, silakan hubungi **WhatsApp CS** kami ya Kak."
      );
      return lines.join("\n");
    }

    return toolName === "track_orders_30d_by_phone"
      ? "Halo Kak, belum ditemukan riwayat pesanan dalam 30 hari terakhir untuk nomor HP tersebut. Pastikan nomor HP yang digunakan sama dengan yang tercatat di nota, atau hubungi **WhatsApp CS** kami untuk bantuan cek manual ya Kak."
      : "Halo Kak, belum ditemukan pesanan pada tanggal tersebut untuk nomor HP yang dimasukkan. Pastikan tanggal dan nomor HP sudah sesuai, atau hubungi **WhatsApp CS** kami jika butuh bantuan langsung ya Kak.";
  }

  if (toolName === "get_workshop_queue_summary") {
    const summaryRow: Record<string, any> | null = Array.isArray(rawData)
      ? rawData[0] && typeof rawData[0] === "object"
        ? (rawData[0] as Record<string, any>)
        : null
      : payload;

    if (summaryRow) {
      const queuedOrders = Number(summaryRow.queued_orders ?? 0);
      const queuedItems = Number(summaryRow.queued_items ?? 0);
      const processingOrders = Number(summaryRow.processing_orders ?? 0);
      const processingItems = Number(summaryRow.processing_items ?? 0);
      const totalActiveOrders = Number(
        summaryRow.total_active_orders ?? queuedOrders + processingOrders
      );
      const totalActiveItems = Number(
        summaryRow.total_active_items ?? queuedItems + processingItems
      );
      const todayOrders = Number(summaryRow.today_orders ?? 0);

      const lines = [
        "Halo Kak! Berikut kondisi antrian produksi workshop Nala Media hari ini:",
        `- Dalam Antrian: **${queuedOrders} pesanan** (${queuedItems} item)`,
        `- Sedang Proses Cetak: **${processingOrders} pesanan** (${processingItems} item)`,
        `- Total Aktif di Workshop: **${totalActiveOrders} pesanan** (${totalActiveItems} item)`,
        `- Total Pesanan Masuk Hari Ini: **${todayOrders} pesanan**`,
        "\nUntuk estimasi waktu selesai sesuai bahan dan ukuran cetakmu, silakan hubungi **WhatsApp CS** kami ya Kak.",
      ];
      return lines.join("\n");
    }
  }

  if (payload && typeof payload.message === "string" && payload.message.trim()) {
    return `${payload.message.trim()} Silakan hubungi **WhatsApp CS** jika butuh bantuan langsung ya Kak.`;
  }

  return "Mohon maaf Kak, data pesanan belum ditemukan. Pastikan nomor nota dan 4 digit terakhir nomor HP sudah sesuai, atau klik tombol **WhatsApp CS** agar langsung dibantu tim admin kami.";
}

function extractFunctionCalls(
  response: GenerateContentResponse
): { calls: FunctionCall[]; previousContent: Content } | null {
  const candidateContent = response.candidates?.[0]?.content;
  const partCalls =
    candidateContent?.parts
      ?.map((p) => p.functionCall)
      .filter((c): c is FunctionCall => Boolean(c && c.name)) || [];
  const fallbackCalls = (response.functionCalls || []).filter(
    (c): c is FunctionCall => Boolean(c && c.name)
  );
  const calls = partCalls.length > 0 ? partCalls : fallbackCalls;

  if (calls.length === 0) return null;

  const previousContent: Content = candidateContent || {
    role: "model",
    parts: calls.map((call) => ({ functionCall: call })),
  };

  return { calls, previousContent };
}

async function executeToolCall(
  name: string,
  args: Record<string, unknown>
): Promise<RpcToolResult> {
  if (name === "track_single_order") {
    return executeTrackSingleOrder(args);
  }
  if (name === "track_orders_by_phone_date") {
    return executeTrackOrdersByPhoneDate(args);
  }
  if (name === "track_orders_30d_by_phone") {
    return executeTrackOrders30dByPhone(args);
  }
  if (name === "get_workshop_queue_summary") {
    return executeWorkshopQueueSummary(args);
  }
  return {
    ok: false,
    data: null,
    error: "Tool tidak dikenal.",
  };
}

export async function processChatRequest(
  rawBody: unknown
): Promise<ChatProcessResult> {
  const bodyObj =
    rawBody && typeof rawBody === "object"
      ? (rawBody as { messages?: unknown })
      : {};

  const formattedContents = normalizeMessages(bodyObj.messages);
  if (
    formattedContents.length === 0 ||
    formattedContents[formattedContents.length - 1].role !== "user"
  ) {
    return {
      status: 400,
      body: { error: "Pesan chat tidak valid." },
    };
  }

  const fastPathReply = getDeterministicFastPathReply(formattedContents);
  if (fastPathReply) {
    return {
      status: 200,
      body: { reply: fastPathReply },
    };
  }

  const ai = getAiClient();
  if (!ai) {
    return {
      status: 500,
      body: { error: "Layanan AI belum dikonfigurasi di server." },
    };
  }

  const systemInstruction = await getDynamicSystemInstruction();

  let response: GenerateContentResponse;
  try {
    response = await generateWithFastFallback(
      ai,
      formattedContents,
      systemInstruction
    );
  } catch {
    return {
      status: 503,
      body: {
        error: "Layanan AI sedang sibuk sementara.",
        reply:
          "Mohon maaf ya Kak, layanan Nala Bot sedang mengalami gangguan koneksi sementara. Silakan coba lagi sebentar lagi atau klik tombol **WhatsApp CS** di bagian atas agar langsung terhubung dengan tim admin kami.",
      },
    };
  }

  const extracted = extractFunctionCalls(response);
  if (extracted && extracted.calls.length > 0) {
    const executedResults = await Promise.all(
      extracted.calls.map(async (call) => {
        const callName = call.name || "";
        const args = (call.args || {}) as Record<string, unknown>;
        const result = await executeToolCall(callName, args);
        return { call, callName, result };
      })
    );

    const functionResponseParts = executedResults.map(
      ({ call, callName, result }) => {
        const functionResponsePayload: {
          id?: string;
          name: string;
          response: Record<string, unknown>;
        } = {
          name: callName,
          response: {
            ok: result.ok,
            data: result.data ?? null,
            error: result.error ?? null,
          },
        };

        if (call.id) {
          functionResponsePayload.id = call.id;
        }

        return { functionResponse: functionResponsePayload };
      }
    );

    const followUpContents: Content[] = [
      ...formattedContents,
      extracted.previousContent,
      {
        role: "user",
        parts: functionResponseParts,
      },
    ];

    const primaryExecuted = executedResults[0];

    try {
      const followUpResponse = await generateWithFastFallback(
        ai,
        followUpContents,
        systemInstruction
      );
      const replyText = (followUpResponse.text || "").trim();
      return {
        status: 200,
        body: {
          reply:
            replyText ||
            buildDeterministicToolFallbackReply(
              primaryExecuted.callName,
              primaryExecuted.result
            ),
        },
      };
    } catch {
      return {
        status: 200,
        body: {
          reply: buildDeterministicToolFallbackReply(
            primaryExecuted.callName,
            primaryExecuted.result
          ),
        },
      };
    }
  }

  const replyText = (response.text || "").trim();
  if (!replyText) {
    return {
      status: 200,
      body: {
        reply:
          "Maaf ya Kak, saya belum bisa memproses pesan tersebut. Ada layanan cetak Nala Media atau status pesanan yang bisa saya bantu cek?",
      },
    };
  }

  return {
    status: 200,
    body: { reply: replyText },
  };
}

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    let parsedBody = req.body;
    if (typeof parsedBody === "string") {
      try {
        parsedBody = JSON.parse(parsedBody);
      } catch {
        return res
          .status(400)
          .json({ error: "Format payload JSON tidak valid." });
      }
    }

    const result = await processChatRequest(parsedBody);
    return res.status(result.status).json(result.body);
  } catch (error: unknown) {
    console.error("[NalaBot] Vercel API Chat Error:", error);
    return res.status(500).json({
      error: "Terjadi kendala teknis pada server chat.",
      reply:
        "Mohon maaf ya Kak, terjadi kendala teknis pada sistem. Silakan klik tombol **WhatsApp CS** di bagian atas agar langsung terhubung dengan tim admin kami.",
    });
  }
}
