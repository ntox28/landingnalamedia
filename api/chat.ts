import crypto from "crypto";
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

interface BotLimitConfig {
  maxMin: number;
  maxHour: number;
  maxDay: number;
  maxInputLength: number;
  maxOutputTokens: number;
}

interface RateLimitCheckResult {
  allowed: boolean;
  reason: string | null;
}

const MODEL_FALLBACK_CHAIN: string[] = ["gemini-3.5-flash-lite"];
const MAX_HISTORY_MESSAGES = 6;
const TRANSIENT_RETRY_DELAY_MS = 800;
const TRANSIENT_RETRY_MAX_ELAPSED_MS = 4500;
const DEFAULT_STORE_IDENTIFIER =
  (
    process.env.STORE_IDENTIFIER ||
    process.env.VITE_STORE_IDENTIFIER ||
    "nala-media-digital-printing"
  ).trim() || "nala-media-digital-printing";

const DEFAULT_BOT_LIMITS: BotLimitConfig = {
  maxMin: 5,
  maxHour: 30,
  maxDay: 150,
  maxInputLength: 600,
  maxOutputTokens: 220,
};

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

// In-memory sliding-window rate limit fallback (protects even if DB logging fails)
const memoryRateLimitStore = new Map<string, number[]>();
const MEMORY_WINDOW_24H_MS = 24 * 60 * 60 * 1000;
const MEMORY_WINDOW_1H_MS = 60 * 60 * 1000;
const MEMORY_WINDOW_1M_MS = 60 * 1000;

export function extractClientIdentifierFromRequest(req: any): string {
  try {
    const headers = (req && req.headers) || {};
    const forwardedFor = headers["x-forwarded-for"];
    let rawIp = "";

    if (typeof forwardedFor === "string" && forwardedFor.trim()) {
      rawIp = forwardedFor.split(",")[0].trim();
    } else if (Array.isArray(forwardedFor) && forwardedFor.length > 0) {
      rawIp = String(forwardedFor[0]).split(",")[0].trim();
    } else if (typeof headers["x-real-ip"] === "string" && headers["x-real-ip"].trim()) {
      rawIp = headers["x-real-ip"].trim();
    } else if (typeof req?.ip === "string" && req.ip.trim()) {
      rawIp = req.ip.trim();
    } else if (typeof req?.socket?.remoteAddress === "string" && req.socket.remoteAddress.trim()) {
      rawIp = req.socket.remoteAddress.trim();
    }

    const userAgent =
      typeof headers["user-agent"] === "string" ? headers["user-agent"].slice(0, 120) : "";
    const rawKey = rawIp || userAgent || "public-browser-visitor";
    const hash = crypto
      .createHash("sha256")
      .update(`nalabot::${rawKey}`)
      .digest("hex")
      .slice(0, 20);
    return `visitor:${hash}`;
  } catch {
    return "visitor:default";
  }
}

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

async function fetchBotLimitConfig(
  supabase: SupabaseClient | null
): Promise<BotLimitConfig> {
  if (!supabase) return { ...DEFAULT_BOT_LIMITS };

  try {
    const { data, error } = await supabase
      .from("bot_rate_limit_configs")
      .select(
        "max_requests_per_minute, max_requests_per_hour, max_requests_per_day, max_input_length, max_output_tokens"
      )
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      console.error("[NalaBot] Failed to fetch bot_rate_limit_configs:", error.message);
      return { ...DEFAULT_BOT_LIMITS };
    }

    if (!data) return { ...DEFAULT_BOT_LIMITS };

    return {
      maxMin: Math.max(1, Number(data.max_requests_per_minute ?? DEFAULT_BOT_LIMITS.maxMin)),
      maxHour: Math.max(1, Number(data.max_requests_per_hour ?? DEFAULT_BOT_LIMITS.maxHour)),
      maxDay: Math.max(1, Number(data.max_requests_per_day ?? DEFAULT_BOT_LIMITS.maxDay)),
      maxInputLength: Math.max(50, Number(data.max_input_length ?? DEFAULT_BOT_LIMITS.maxInputLength)),
      maxOutputTokens: Math.max(50, Number(data.max_output_tokens ?? DEFAULT_BOT_LIMITS.maxOutputTokens)),
    };
  } catch (err: unknown) {
    console.error(
      "[NalaBot] Exception fetching bot_rate_limit_configs:",
      err instanceof Error ? err.message : String(err)
    );
    return { ...DEFAULT_BOT_LIMITS };
  }
}

function checkAndRecordMemoryRateLimit(
  clientId: string,
  limits: BotLimitConfig
): RateLimitCheckResult {
  const now = Date.now();
  const prev = memoryRateLimitStore.get(clientId) || [];
  const recent24h = prev.filter((ts) => now - ts < MEMORY_WINDOW_24H_MS);

  const countMin = recent24h.filter((ts) => now - ts < MEMORY_WINDOW_1M_MS).length;
  if (countMin >= limits.maxMin) {
    memoryRateLimitStore.set(clientId, recent24h);
    return {
      allowed: false,
      reason: `Mohon maaf ya Kak, batas pengiriman pesan (${limits.maxMin} pesan/menit) sementara tercapai. Silakan tunggu sekitar 1 menit lagi atau hubungi **WhatsApp CS** di bagian atas ya Kak.`,
    };
  }

  const countHour = recent24h.filter((ts) => now - ts < MEMORY_WINDOW_1H_MS).length;
  if (countHour >= limits.maxHour) {
    memoryRateLimitStore.set(clientId, recent24h);
    return {
      allowed: false,
      reason: `Mohon maaf ya Kak, batas pesan per jam (${limits.maxHour} pesan/jam) sudah tercapai. Silakan coba lagi beberapa saat lagi atau hubungi **WhatsApp CS** kami ya Kak.`,
    };
  }

  if (recent24h.length >= limits.maxDay) {
    memoryRateLimitStore.set(clientId, recent24h);
    return {
      allowed: false,
      reason: `Mohon maaf ya Kak, kuota chat harian Nala Bot (${limits.maxDay} pesan/hari) untuk perangkat Anda telah tercapai. Silakan langsung hubungi **WhatsApp CS** resmi kami ya Kak.`,
    };
  }

  recent24h.push(now);
  memoryRateLimitStore.set(clientId, recent24h);

  // Prevent unbounded memory growth across many unique visitors
  if (memoryRateLimitStore.size > 2000) {
    for (const [key, timestamps] of memoryRateLimitStore.entries()) {
      const active = timestamps.filter((ts) => now - ts < MEMORY_WINDOW_24H_MS);
      if (active.length === 0) {
        memoryRateLimitStore.delete(key);
      } else {
        memoryRateLimitStore.set(key, active);
      }
    }
  }

  return { allowed: true, reason: null };
}

async function checkAndRecordRateLimit(
  supabase: SupabaseClient | null,
  clientId: string,
  limits: BotLimitConfig
): Promise<RateLimitCheckResult> {
  if (supabase) {
    try {
      const nowMs = Date.now();
      const oneMinAgo = new Date(nowMs - MEMORY_WINDOW_1M_MS).toISOString();
      const oneHourAgo = new Date(nowMs - MEMORY_WINDOW_1H_MS).toISOString();
      const oneDayAgo = new Date(nowMs - MEMORY_WINDOW_24H_MS).toISOString();

      const [minRes, hourRes, dayRes] = await Promise.all([
        supabase
          .from("bot_request_logs")
          .select("id", { count: "exact", head: true })
          .eq("client_identifier", clientId)
          .gte("created_at", oneMinAgo),
        supabase
          .from("bot_request_logs")
          .select("id", { count: "exact", head: true })
          .eq("client_identifier", clientId)
          .gte("created_at", oneHourAgo),
        supabase
          .from("bot_request_logs")
          .select("id", { count: "exact", head: true })
          .eq("client_identifier", clientId)
          .gte("created_at", oneDayAgo),
      ]);

      if (!minRes.error && !hourRes.error && !dayRes.error) {
        const countMin = minRes.count ?? 0;
        const countHour = hourRes.count ?? 0;
        const countDay = dayRes.count ?? 0;

        if (countMin >= limits.maxMin) {
          return {
            allowed: false,
            reason: `Mohon maaf ya Kak, batas pengiriman pesan (${limits.maxMin} pesan/menit) sementara tercapai. Silakan tunggu sekitar 1 menit lagi atau hubungi **WhatsApp CS** di bagian atas ya Kak.`,
          };
        }

        if (countHour >= limits.maxHour) {
          return {
            allowed: false,
            reason: `Mohon maaf ya Kak, batas pesan per jam (${limits.maxHour} pesan/jam) sudah tercapai. Silakan coba lagi beberapa saat lagi atau hubungi **WhatsApp CS** kami ya Kak.`,
          };
        }

        if (countDay >= limits.maxDay) {
          return {
            allowed: false,
            reason: `Mohon maaf ya Kak, kuota chat harian Nala Bot (${limits.maxDay} pesan/hari) untuk perangkat Anda telah tercapai. Silakan langsung hubungi **WhatsApp CS** resmi kami ya Kak.`,
          };
        }

        const { error: insertErr } = await supabase
          .from("bot_request_logs")
          .insert({ client_identifier: clientId });

        if (insertErr) {
          console.error(
            "[NalaBot] Failed to insert bot_request_logs:",
            insertErr.message
          );
          return checkAndRecordMemoryRateLimit(clientId, limits);
        }

        // Best-effort opportunistic cleanup of logs older than 24 hours
        if (Math.random() < 0.05) {
          void supabase
            .from("bot_request_logs")
            .delete()
            .lt("created_at", oneDayAgo);
        }

        // Keep memory store synchronized too
        checkAndRecordMemoryRateLimit(clientId, limits);
        return { allowed: true, reason: null };
      }

      const firstErr = minRes.error || hourRes.error || dayRes.error;
      console.error(
        "[NalaBot] Supabase rate-limit query failed (falling back to memory):",
        firstErr?.message
      );
    } catch (err: unknown) {
      console.error(
        "[NalaBot] Rate-limit exception (falling back to memory):",
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  return checkAndRecordMemoryRateLimit(clientId, limits);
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
   - **Tahan Info Harga & Pembayaran (Perbaikan 1) & Format Rincian (Perbaikan 2)**: Pada pengecekan awal, fokus pada nomor nota, nama tersamar, status produksi, dan rincian item per baris dari data \`items\` / \`item_summary\` RPC secara akurat tanpa mengarang atau menggandakan jumlah item. **JANGAN** tampilkan total harga, nominal DP/terbayar, status pembayaran (\`Lunas\`/\`DP\`/\`Belum Lunas\`), atau sisa tagihan kecuali pelanggan memang menanyakannya (di pesan yang sama atau follow-up berikutnya).
   - Gunakan format rapi bila data item tersedia:
     Detail Nota: [Nomor Invoice]
     - Nama Pelanggan: [Nama Tersamar]
     - Status Pesanan: [Status Label] ([Status Description])
     - Ringkasan Item:
       - [Deskripsi - Nama Produk - Dimensi (jika ada) - Qty]
2. **Cek Multi-Order per Tanggal (\`track_orders_by_phone_date\`)**:
   - Gunakan jika pelanggan meminta semua order di tanggal tertentu atau hari ini dengan nomor HP lengkap (>= 10 digit).
   - Isi \`p_order_date\` format \`YYYY-MM-DD\` jika disebut; kosongkan jika menanyakan hari ini (WIB).
   - Tampilkan ringkasan daftar pesanan secara rapi tanpa info harga/pembayaran kecuali diminta, dan tanpa nomor HP lengkap.
   - **Larangan Pencarian Nama + Tanggal Tanpa HP Lengkap**: Jika hanya menyebut nama + tanggal tanpa nomor HP lengkap, jelaskan dengan sopan bahwa demi privasi diperlukan nomor HP lengkap (>= 10 digit) atau nomor nota + 4 digit terakhir HP, atau arahkan ke CS WhatsApp resmi.
3. **Cek Riwayat 30 Hari (\`track_orders_30d_by_phone\`)**:
   - Gunakan jika pelanggan menanyakan riwayat pesanan 30 hari / sebulan terakhir dengan nomor HP lengkap (>= 10 digit). Tampilkan secara rapi tanpa info harga/pembayaran kecuali diminta.
4. **Cek Kepadatan Antrian (\`get_workshop_queue_summary\`)**:
   - Gunakan jika pelanggan menanyakan kondisi antrian cetak / ramai tidaknya workshop hari ini.
   - Sampaikan dengan ramah ringkasan antrian berdasarkan data (\`queued_orders\`, \`queued_items\`, \`processing_orders\`, \`processing_items\`, \`total_active_orders\`, \`total_active_items\`, \`today_orders\`).

TUTUP JAWABAN & HEMAT TOKEN:
- Tutup jawaban dengan kalimat ramah dan singkat (misal lokasi/pengambilan atau ajakan bertanya lagi).
- Jika pelanggan membalas candaan/keluhan ringan (seperti "pelit banget", "lama ya"), balas sangat singkat (maksimal 2 kalimat ramah) lalu arahkan kembali ke 4 digit HP atau CS WhatsApp resmi.

ATURAN PERTANYAAN ACAK NOTA, PEMBAYARAN, & PENGAMBILAN (RENCANA 7):
- Jika nota belum ketemu: jelaskan kemungkinan salah ketik nomor nota, beda 4 digit HP yang tercatat, atau nota baru diinput, lalu sarankan cek ulang atau hubungi CS WhatsApp resmi.
- Info nomor rekening, konfirmasi transfer, atau pelunasan detail diarahkan langsung ke CS WhatsApp resmi.
- Jika tool mengembalikan \`ok: false\`: minta maaf sopan tanpa detail teknis, arahkan ke CS WhatsApp resmi.

ATURAN FILE DESAIN VS. KONSEP DESAIN (RENCANA 8):
- **File Desain / Preview / Revisi**: langsung arahkan ke CS WhatsApp resmi (jangan janji mengirim file di chat).
- **Ide / Konsep Desain**: pandu sangat singkat (1-2 kalimat) lalu arahkan ke fitur **Prompt Generator** bawaan di website agar hemat token.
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

function extractLatestUserText(rawMessages: unknown): string {
  if (!Array.isArray(rawMessages)) return "";
  for (let i = rawMessages.length - 1; i >= 0; i -= 1) {
    const item = rawMessages[i];
    if (!item || typeof item !== "object") continue;
    const record = item as Partial<IncomingChatMessage>;
    if (record.role === "assistant" || record.role === "model") continue;
    return typeof record.content === "string" ? record.content.trim() : "";
  }
  return "";
}

function normalizeMessages(
  rawMessages: unknown,
  maxInputLength: number
): Content[] {
  if (!Array.isArray(rawMessages)) return [];

  const sanitized: Array<{ role: "user" | "model"; text: string }> = [];

  for (const item of rawMessages) {
    if (!item || typeof item !== "object") continue;
    const record = item as Partial<IncomingChatMessage>;
    let rawText =
      typeof record.content === "string" ? record.content.trim() : "";
    if (!rawText) continue;

    if (rawText.length > maxInputLength) {
      rawText = rawText.slice(0, maxInputLength);
    }

    const role: "user" | "model" =
      record.role === "assistant" || record.role === "model" ? "model" : "user";

    sanitized.push({ role, text: rawText });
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
  systemInstruction: string,
  maxOutputTokens: number
): Promise<GenerateContentResponse> {
  const baseConfig = {
    systemInstruction,
    maxOutputTokens,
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
  const p_store_identifier = normalizeStoreIdentifier();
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
  const p_store_identifier = normalizeStoreIdentifier();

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

  const p_store_identifier = normalizeStoreIdentifier();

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

async function executeWorkshopQueueSummary(): Promise<RpcToolResult> {
  const p_store_identifier = normalizeStoreIdentifier();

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
    const maskedName = String(order.customer_name_masked || "Pelanggan");
    const items = Array.isArray(order.items) ? order.items : [];

    const lines = [
      `Detail Nota: ${inv}`,
      `- Nama Pelanggan: ${maskedName}`,
      `- Status Pesanan: ${statusLabel}${statusDesc ? ` (${statusDesc})` : ""}`,
      `- Ringkasan Item:`,
    ];

    if (items.length > 0) {
      for (const it of items) {
        const parts: string[] = [];
        if (it.description) parts.push(String(it.description));
        if (it.product_name && !parts.includes(String(it.product_name))) {
          parts.push(String(it.product_name));
        }
        if (
          it.length !== null &&
          it.length !== undefined &&
          it.width !== null &&
          it.width !== undefined
        ) {
          parts.push(`${it.length}X${it.width}`);
        }
        const qty = it.qty !== null && it.qty !== undefined ? Number(it.qty) : 1;
        const unitType = String(it.unit_type || "Pcs");
        parts.push(`${qty} ${unitType}`);

        lines.push(`  - ${parts.join(" - ")}`);
      }
    } else {
      const fallbackSummary = String(
        order.item_summary || order.summary || "Pesanan Cetak"
      );
      lines.push(`  - ${fallbackSummary}`);
    }

    lines.push(
      "\nSilakan kunjungi workshop kami di Jl. Prof. M. Yamin, Crebonan, Karanganyar (Senin–Sabtu, 08.00–01.00 WIB). Ada yang ingin ditanyakan lagi Kak?"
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
        const itemSummary = String(ord.item_summary || ord.summary || "");
        const createdDate = formatShortWibDate(ord.created_at);

        lines.push(
          `- **${inv}**${createdDate ? ` (${createdDate})` : ""}: Status: **${statusLabel}**${itemSummary ? ` — ${itemSummary}` : ""}`
        );
      }

      lines.push(
        "\nAda nomor nota tertentu yang ingin dicek lebih detail, Kak?"
      );
      return lines.join("\n");
    }

    return toolName === "track_orders_30d_by_phone"
      ? "Halo Kak, belum ditemukan riwayat pesanan dalam 30 hari terakhir untuk nomor HP tersebut. Silakan hubungi **WhatsApp CS** kami untuk bantuan cek manual ya Kak."
      : "Halo Kak, belum ditemukan pesanan pada tanggal tersebut untuk nomor HP yang dimasukkan. Silakan hubungi **WhatsApp CS** kami jika butuh bantuan langsung ya Kak.";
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
        "\nAda pesanan yang ingin dicek atau dikonsultasikan lagi Kak?",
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
    return executeWorkshopQueueSummary();
  }
  return {
    ok: false,
    data: null,
    error: "Tool tidak dikenal.",
  };
}

export async function processChatRequest(
  rawBody: unknown,
  resolvedClientId?: string
): Promise<ChatProcessResult> {
  const supabase = getSupabaseClient();
  const limits = await fetchBotLimitConfig(supabase);

  const bodyObj =
    rawBody && typeof rawBody === "object"
      ? (rawBody as { messages?: unknown; clientId?: unknown })
      : {};

  // Validate message input length before checking rate limit / calling AI
  const latestUserText = extractLatestUserText(bodyObj.messages);
  if (!latestUserText) {
    return {
      status: 400,
      body: { error: "Pesan chat tidak valid." },
    };
  }

  if (latestUserText.length > limits.maxInputLength) {
    return {
      status: 200,
      body: {
        reply: `Mohon maaf ya Kak, pesan terlalu panjang (maksimal **${limits.maxInputLength} karakter**). Mohon persingkat pertanyaanmu agar Nala Bot bisa langsung membantu, atau hubungi **WhatsApp CS** untuk konsultasi panjang ya Kak.`,
      },
    };
  }

  const clientId =
    (typeof resolvedClientId === "string" && resolvedClientId.trim()) ||
    (typeof bodyObj.clientId === "string" && bodyObj.clientId.trim().slice(0, 80)) ||
    "visitor:default";

  // Enforce per-minute / per-hour / per-day rate limits (DB + memory guard)
  const rateLimitResult = await checkAndRecordRateLimit(
    supabase,
    clientId,
    limits
  );
  if (!rateLimitResult.allowed) {
    return {
      status: 200,
      body: {
        reply:
          rateLimitResult.reason ||
          "Batas penggunaan Nala Bot telah tercapai sementara. Silakan hubungi **WhatsApp CS** resmi kami ya Kak.",
      },
    };
  }

  const formattedContents = normalizeMessages(
    bodyObj.messages,
    limits.maxInputLength
  );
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
      systemInstruction,
      limits.maxOutputTokens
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
        systemInstruction,
        limits.maxOutputTokens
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

    const clientKey = extractClientIdentifierFromRequest(req);
    const result = await processChatRequest(parsedBody, clientKey);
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
