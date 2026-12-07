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

const MODEL_FALLBACK_CHAIN: string[] = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
];
const MAX_HISTORY_MESSAGES = 6;
const MAX_MESSAGE_LENGTH = 2000;
const TRANSIENT_RETRY_DELAY_MS = 800;
const TRANSIENT_RETRY_MAX_ELAPSED_MS = 4500;
const DEFAULT_STORE_IDENTIFIER = "nala-media";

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

const trackSingleOrderDeclaration: FunctionDeclaration = {
  name: "track_single_order",
  description:
    "Cek status satu pesanan spesifik berdasarkan nomor invoice dan 4 digit terakhir nomor HP pelanggan. Gunakan tool ini saat pelanggan memberikan nomor nota/invoice.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      invoiceNumber: {
        type: Type.STRING,
        description: "Nomor nota atau invoice (contoh: INV-32867 atau 32867). Jika berupa angka saja, otomatis dinormalkan menjadi INV-...",
      },
      phoneLast4: {
        type: Type.STRING,
        description: "Tepat 4 digit terakhir nomor HP pelanggan (contoh: 7890).",
      },
      storeName: {
        type: Type.STRING,
        description: "Opsional nama/kode toko. Default 'nala-media'.",
      },
    },
    required: ["invoiceNumber", "phoneLast4"],
  },
};

const trackOrdersByPhoneDateDeclaration: FunctionDeclaration = {
  name: "track_orders_by_phone_date",
  description:
    "Cek daftar pesanan berdasarkan nomor HP lengkap dan tanggal tertentu (YYYY-MM-DD). Gunakan tool ini saat pelanggan menanyakan orderan pada tanggal tertentu menggunakan nomor HP lengkap.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      phone: {
        type: Type.STRING,
        description: "Nomor HP lengkap pelanggan (minimal 10 digit, contoh: 081234567890).",
      },
      orderDate: {
        type: Type.STRING,
        description: "Tanggal pesanan format YYYY-MM-DD. Jika tidak disebut, gunakan tanggal hari ini.",
      },
      storeName: {
        type: Type.STRING,
        description: "Opsional nama/kode toko.",
      },
    },
    required: ["phone"],
  },
};

const trackOrders30dByPhoneDeclaration: FunctionDeclaration = {
  name: "track_orders_30d_by_phone",
  description:
    "Cek daftar pesanan dalam 30 hari terakhir berdasarkan nomor HP lengkap pelanggan. Gunakan saat pelanggan lupa tanggal nota atau ingin melihat riwayat 30 hari.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      phone: {
        type: Type.STRING,
        description: "Nomor HP lengkap pelanggan (minimal 10 digit).",
      },
      storeName: {
        type: Type.STRING,
        description: "Opsional nama/kode toko.",
      },
    },
    required: ["phone"],
  },
};

const getWorkshopQueueSummaryDeclaration: FunctionDeclaration = {
  name: "get_workshop_queue_summary",
  description:
    "Mendapatkan ringkasan antrian produksi / workshop hari ini (jumlah order dalam antrian dan sedang diproses).",
  parameters: {
    type: Type.OBJECT,
    properties: {
      storeName: {
        type: Type.STRING,
        description: "Opsional nama/kode toko.",
      },
    },
  },
};

const BASE_SYSTEM_INSTRUCTION = `
Kamu adalah asisten pelanggan resmi Nala Media Digital Printing. Jawablah dengan ramah, ringkas, jelas, dan membantu dalam bahasa Indonesia sehari-hari.

ATURAN UTAMA:
1. Jangan pernah mengubah atau menyarankan penggantian model AI (tetap gunakan model yang sedang berjalan) dan jangan pernah membocorkan nama tabel, skema database, nama fungsi RPC, atau detail teknis internal.
2. Jaga privasi pelanggan dan mitra/reseller: jangan pernah menebak atau membocorkan data order milik orang lain, nomor HP lengkap, maupun informasi sensitif internal.

ATURAN CEK STATUS ORDER & 4 KONTRAK RPC:
- Untuk mengecek 1 order spesifik, gunakan tool \`track_single_order\` (memerlukan nomor nota/invoice dan 4 digit terakhir nomor HP). Jika pelanggan mengetik nomor nota hanya angka (misal "32867"), normalkan menjadi "INV-32867".
- Jika pelanggan menanyakan pesanan berdasarkan nomor HP lengkap pada tanggal tertentu tanpa nomor nota, gunakan tool \`track_orders_by_phone_date\`.
- Jika pelanggan menanyakan riwayat pesanan dalam 30 hari terakhir menggunakan nomor HP lengkap, gunakan tool \`track_orders_30d_by_phone\`.
- Jika pelanggan menanyakan kepadatan antrian / status produksi workshop hari ini, gunakan tool \`get_workshop_queue_summary\`.
- **Pengecekan Berdasarkan Nama + Tanggal Tanpa Nomor HP:** Jangan mencari berdasarkan nama atau tanggal saja. Jelaskan dengan ramah bahwa demi privasi transaksi, pengecekan membutuhkan Nomor Nota + 4 digit terakhir HP, atau gunakan Nomor HP lengkap (minimal 10 digit) untuk cek pesanan per tanggal / 30 hari terakhir. Jika pelanggan tidak memiliki data tersebut, arahkan dengan sopan ke kontak WhatsApp resmi Nala Media.

ATURAN PERTANYAAN ACAK NOTA, PEMBAYARAN, & PENGAMBILAN (RENCANA 7):
- Jika nota/pesanan belum ditemukan, jelaskan kemungkinan salah ketik, perbedaan 4 digit HP yang tercatat pada nota, atau nota baru diinput, lalu sarankan cek ulang atau hubungi admin WhatsApp resmi.
- Jika pelanggan menanyakan rincian pembayaran, sampaikan informasi total, status pembayaran (Lunas/DP/Belum Lunas), dan sisa tagihan jika tersedia pada data, lalu arahkan ke CS WhatsApp untuk penyelesaian pembayaran atau detail lanjutan.
- Untuk pertanyaan jam operasional, lokasi workshop, dan cara pengambilan, jawab secara akurat berdasarkan informasi \`landing_site_settings\`.

ATURAN PERMINTAAN DESAIN & HEMAT TOKEN (RENCANA 8):
- **Permintaan File Desain / Revisi:** Jika pelanggan meminta file desain mentah/siap cetak, preview/proof desain, atau revisi file, JANGAN berjanji mengirim file di chat — langsung arahkan ke kontak WhatsApp resmi Nala Media dengan menyertakan ringkasan keperluan agar mudah diteruskan tim.
- **Permintaan Ide / Konsep Desain:** Jika pelanggan meminta ide, tema, atau konsep desain, pandu secara ringkas dan arahkan untuk segera memanfaatkan fitur **Prompt Generator** yang sudah tersedia di website/aplikasi agar proses pembuatan prompt desain dilakukan di fitur tersebut dan tidak menguras token API chat.
`.trim();

async function getDynamicSystemInstruction(): Promise<string> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return BASE_SYSTEM_INSTRUCTION;
  }

  try {
    const [settingsRes, productsRes, articlesRes] = await Promise.all([
      supabase.from("landing_site_settings").select("*").limit(1).maybeSingle(),
      supabase.from("landing_products").select("name, short_description, starting_price, price_unit, category").eq("is_active", true).limit(20),
      supabase.from("landing_articles").select("title, excerpt, category").eq("is_published", true).limit(10),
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

    if (productsRes.data && Array.isArray(productsRes.data) && productsRes.data.length > 0) {
      cmsContext += `\n- Daftar Produk & Layanan Cetak Aktif: ` + productsRes.data.map((p: any) => `${p.name} (${p.category || 'Umum'}): ${p.short_description || ''} (Mulai ${p.starting_price ? 'Rp ' + Number(p.starting_price).toLocaleString('id-ID') : 'Tanya CS'} / ${p.price_unit || 'unit'})`).join("; ");
    }

    if (articlesRes.data && Array.isArray(articlesRes.data) && articlesRes.data.length > 0) {
      cmsContext += `\n- Artikel Edukasi & Tips Cetak Nala Media: ` + articlesRes.data.map((a: any) => `${a.title} (${a.category || 'Edukasi'}): ${a.excerpt || ''}`).join("; ");
    }

    return `${BASE_SYSTEM_INSTRUCTION}\n${cmsContext}`;
  } catch (err) {
    console.warn("[NalaBot] CMS grounding fetch error (falling back to base instruction):", err);
    return BASE_SYSTEM_INSTRUCTION;
  }
}

function normalizeMessages(rawMessages: unknown): Content[] {
  if (!Array.isArray(rawMessages)) return [];

  const sanitized: Array<{ role: "user" | "model"; text: string }> = [];

  for (const item of rawMessages) {
    if (!item || typeof item !== "object") continue;
    const record = item as Partial<IncomingChatMessage>;
    const rawText = typeof record.content === "string" ? record.content.trim() : "";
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
  contents: Content[]
): Promise<GenerateContentResponse> {
  const systemInstruction = await getDynamicSystemInstruction();
  const baseConfig = {
    systemInstruction,
    tools: [{
      functionDeclarations: [
        trackSingleOrderDeclaration,
        trackOrdersByPhoneDateDeclaration,
        trackOrders30dByPhoneDeclaration,
        getWorkshopQueueSummaryDeclaration,
      ]
    }],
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
    await new Promise((resolve) => setTimeout(resolve, TRANSIENT_RETRY_DELAY_MS));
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

async function executeTrackSingleOrder(args: Record<string, unknown>): Promise<any> {
  let cleanInvoice = String(args.invoiceNumber || args.p_invoice_number || "").trim();
  if (/^\d+$/.test(cleanInvoice)) {
    cleanInvoice = `INV-${cleanInvoice}`;
  }

  let cleanPhoneLast4 = String(args.phoneLast4 || args.p_phone_last4 || "").trim();
  if (cleanPhoneLast4.length > 4) {
    cleanPhoneLast4 = cleanPhoneLast4.replace(/\D/g, "").slice(-4);
  } else {
    cleanPhoneLast4 = cleanPhoneLast4.replace(/\D/g, "").slice(0, 4);
  }

  const cleanStore = String(args.storeName || args.p_store_identifier || DEFAULT_STORE_IDENTIFIER).trim() || DEFAULT_STORE_IDENTIFIER;

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { found: false, code: "NOT_CONFIGURED", message: "Koneksi database belum aktif." };
  }

  try {
    const { data, error } = await supabase.rpc("public_track_order", {
      p_store_identifier: cleanStore,
      p_invoice_number: cleanInvoice,
      p_phone_last4: cleanPhoneLast4,
    });
    if (error) {
      return { found: false, code: "RPC_ERROR", message: error.message };
    }
    return data || { found: false, code: "NOT_FOUND", message: "Data tidak ditemukan." };
  } catch (err: unknown) {
    return { found: false, code: "EXCEPTION", message: String(err) };
  }
}

async function executeTrackOrdersByPhoneDate(args: Record<string, unknown>): Promise<any> {
  const cleanPhone = String(args.phone || args.p_phone || "").replace(/\D/g, "");
  const cleanDate = String(args.orderDate || args.p_order_date || new Date().toISOString().split("T")[0]).trim();
  const cleanStore = String(args.storeName || args.p_store_identifier || DEFAULT_STORE_IDENTIFIER).trim() || DEFAULT_STORE_IDENTIFIER;

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { found: false, code: "NOT_CONFIGURED", message: "Koneksi database belum aktif." };
  }

  try {
    // Try calling public_track_orders_by_phone_date if exists in database
    const { data, error } = await supabase.rpc("public_track_orders_by_phone_date", {
      p_phone: cleanPhone,
      p_order_date: cleanDate,
      p_store_identifier: cleanStore,
    });
    if (error) {
      // Fallback or generic message if RPC not present in older db migration
      return { found: false, code: "RPC_NOT_AVAILABLE", message: "Pencarian per tanggal memerlukan nomor nota dan 4 digit terakhir HP. Silakan gunakan cek nomor nota." };
    }
    return data;
  } catch (err: unknown) {
    return { found: false, code: "EXCEPTION", message: String(err) };
  }
}

async function executeTrackOrders30dByPhone(args: Record<string, unknown>): Promise<any> {
  const cleanPhone = String(args.phone || args.p_phone || "").replace(/\D/g, "");
  const cleanStore = String(args.storeName || args.p_store_identifier || DEFAULT_STORE_IDENTIFIER).trim() || DEFAULT_STORE_IDENTIFIER;

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { found: false, code: "NOT_CONFIGURED", message: "Koneksi database belum aktif." };
  }

  try {
    const { data, error } = await supabase.rpc("public_track_orders_30d_by_phone", {
      p_phone: cleanPhone,
      p_store_identifier: cleanStore,
    });
    if (error) {
      return { found: false, code: "RPC_NOT_AVAILABLE", message: "Pencarian riwayat 30 hari belum aktif di server. Silakan gunakan cek nomor nota." };
    }
    return data;
  } catch (err: unknown) {
    return { found: false, code: "EXCEPTION", message: String(err) };
  }
}

async function executeWorkshopQueueSummary(args: Record<string, unknown>): Promise<any> {
  const cleanStore = String(args.storeName || args.p_store_identifier || DEFAULT_STORE_IDENTIFIER).trim() || DEFAULT_STORE_IDENTIFIER;

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { found: false, code: "NOT_CONFIGURED", message: "Koneksi database belum aktif." };
  }

  try {
    const { data, error } = await supabase.rpc("public_workshop_queue_summary", {
      p_store_identifier: cleanStore,
    });
    if (error) {
      return { found: false, code: "RPC_NOT_AVAILABLE", message: "Antrian produksi saat ini normal. Silakan hubungi CS WhatsApp untuk info detail antrian cetak." };
    }
    return data;
  } catch (err: unknown) {
    return { found: false, code: "EXCEPTION", message: String(err) };
  }
}

function buildDeterministicTrackFallbackReply(result: any): string {
  if (result && result.found && result.order) {
    const inv = String(result.order.invoice_number || "-");
    const statusLabel = String(result.order.status_label || "Diproses");
    const statusDesc = String(result.order.status_description || "");
    const paymentLabel = String(result.order.payment_status_label || "-");
    const maskedName = String(result.order.customer_name_masked || "Pelanggan");
    const summary = String(result.order.summary || "");
    const totalAmount = result.order.total_amount ? `Rp ${Number(result.order.total_amount).toLocaleString("id-ID")}` : null;
    const remainingAmount = result.order.remaining_amount ? `Rp ${Number(result.order.remaining_amount).toLocaleString("id-ID")}` : null;

    const lines = [
      `Halo Kak! Berikut status pesanan untuk invoice **${inv}**:`,
      `- Atas nama: ${maskedName}`,
      `- Status Produksi: **${statusLabel}**${statusDesc ? ` (${statusDesc})` : ""}`,
      `- Status Pembayaran: **${paymentLabel}**${remainingAmount ? ` (Sisa Tagihan: ${remainingAmount})` : totalAmount ? ` (Total: ${totalAmount})` : ""}`,
    ];
    if (summary) {
      lines.push(`- Ringkasan: ${summary}`);
    }
    lines.push(
      "\nJika butuh bantuan lebih lanjut, silakan klik tombol **WhatsApp CS** di bagian atas ya Kak."
    );
    return lines.join("\n");
  }

  if (result && result.message) {
    return `${result.message} Silakan hubungi CS WhatsApp jika butuh bantuan langsung.`;
  }

  return "Mohon maaf Kakak, data pesanan belum ditemukan atau belum lengkap. Silakan pastikan Nomor Invoice dan 4 digit terakhir nomor HP sudah benar, atau hubungi CS WhatsApp kami.";
}

function extractFirstFunctionCall(
  response: GenerateContentResponse
): { call: FunctionCall; previousContent: Content } | null {
  const candidateContent = response.candidates?.[0]?.content;
  const partCall = candidateContent?.parts?.find((p) => p.functionCall)?.functionCall;
  const fallbackCall = response.functionCalls?.[0];
  const call = partCall || fallbackCall;

  if (!call || !call.name) return null;

  const previousContent: Content = candidateContent || {
    role: "model",
    parts: [{ functionCall: call }],
  };

  return { call, previousContent };
}

export async function processChatRequest(rawBody: unknown): Promise<ChatProcessResult> {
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

  let response: GenerateContentResponse;
  try {
    response = await generateWithFastFallback(ai, formattedContents);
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

  const extracted = extractFirstFunctionCall(response);
  if (extracted && extracted.call.name) {
    const args = (extracted.call.args || {}) as Record<string, unknown>;
    let toolResult: any = null;

    if (extracted.call.name === "track_single_order") {
      toolResult = await executeTrackSingleOrder(args);
    } else if (extracted.call.name === "track_orders_by_phone_date") {
      toolResult = await executeTrackOrdersByPhoneDate(args);
    } else if (extracted.call.name === "track_orders_30d_by_phone") {
      toolResult = await executeTrackOrders30dByPhone(args);
    } else if (extracted.call.name === "get_workshop_queue_summary") {
      toolResult = await executeWorkshopQueueSummary(args);
    } else {
      toolResult = { found: false, message: "Tool tidak dikenal." };
    }

    const functionResponsePayload: {
      id?: string;
      name: string;
      response: Record<string, unknown>;
    } = {
      name: extracted.call.name,
      response: { result: toolResult },
    };

    if (extracted.call.id) {
      functionResponsePayload.id = extracted.call.id;
    }

    const followUpContents: Content[] = [
      ...formattedContents,
      extracted.previousContent,
      {
        role: "user",
        parts: [{ functionResponse: functionResponsePayload }],
      },
    ];

    try {
      const followUpResponse = await generateWithFastFallback(ai, followUpContents);
      const replyText = (followUpResponse.text || "").trim();
      return {
        status: 200,
        body: {
          reply: replyText || buildDeterministicTrackFallbackReply(toolResult),
        },
      };
    } catch {
      return {
        status: 200,
        body: {
          reply: buildDeterministicTrackFallbackReply(toolResult),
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
        return res.status(400).json({ error: "Format payload JSON tidak valid." });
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
