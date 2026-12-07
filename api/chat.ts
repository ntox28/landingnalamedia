import {
  GoogleGenAI,
  ThinkingLevel,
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

const MODEL_FALLBACK_CHAIN: Array<{
  model: string;
  thinkingLevel?: ThinkingLevel;
}> = [
  { model: "gemini-3.1-flash-lite" },
  { model: "gemini-4-hydrogen", thinkingLevel: ThinkingLevel.LOW },
  { model: "gemini-2.5-flash" },
  { model: "gemini-2.5-flash-lite" },
];
const MAX_HISTORY_MESSAGES = 6;
const MAX_MESSAGE_LENGTH = 2000;
const TRANSIENT_RETRY_DELAY_MS = 600;
const TRANSIENT_RETRY_MAX_ELAPSED_MS = 4500;
const DEFAULT_STORE_IDENTIFIERS = [
  "Nala Media",
  "Nala Media Digital Printing",
];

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

const orderTrackingDeclaration: FunctionDeclaration = {
  name: "public_track_order",
  description:
    "Cek status pesanan cetak di database Supabase berdasarkan nomor invoice, 4 digit terakhir nomor HP pelanggan, dan opsional nama toko (kosongkan nama toko pada percobaan pertama agar sistem mengecek di toko default Nala Media lebih dulu).",
  parameters: {
    type: Type.OBJECT,
    properties: {
      invoiceNumber: {
        type: Type.STRING,
        description:
          "Nomor nota atau invoice pesanan (contoh: INV-27722 atau NALA-2026-001)",
      },
      phoneLast4: {
        type: Type.STRING,
        description:
          "Tepat 4 digit angka terakhir nomor HP/kontak pelanggan (contoh: 7890)",
      },
      storeName: {
        type: Type.STRING,
        description:
          "Opsional. Nama atau kode toko sesuai nota. Hanya diisi jika pengecekan pertama di Nala Media belum menemukan data dan pelanggan sudah mengetikkan Nama Toko.",
      },
    },
    required: ["invoiceNumber", "phoneLast4"],
  },
};

const SYSTEM_INSTRUCTION = `
Kamu adalah Nala Bot (Nala Smart Assistant), asisten virtual resmi Nala Media, pusat digital printing, percetakan, dan desain grafis profesional di Karanganyar.

Informasi Resmi Nala Media:
- Alamat Workshop: Jl. Prof. Moh. Yamin, Cerbonan, Tegalgede, Kec. Karanganyar, Kabupaten Karanganyar, Jawa Tengah 57711.
- Jam Operasional: Senin - Sabtu: 08.00 - 01.00 WIB (Minggu dan Tanggal Merah Tutup).
- Nomor WhatsApp Resmi (HANYA sebutkan jika pelanggan secara eksplisit menanyakan nomor WA/telepon): +62 813-9872-7722.
- Layanan & Daftar Harga Estimasi (selaras dengan landing page Nala Media):
  1. Banner & Spanduk (Flexi Cina/Korea/Jerman, X-Banner, Roll-Up Banner, Tripod Banner, Albatros; finishing mata ayam/kolong; pengerjaan kilat): mulai Rp 25.000 / m²
  2. Stiker & Label Kemasan (Meteran — Vinyl anti air / Transparan / Cutting): mulai Rp 35.000 / m²
  3. Stiker & Label Kemasan (A3+ — Chromo / Vinyl / Transparan, kiss-cut atau die-cut): mulai Rp 15.000 / lembar
  4. Neon Box & Huruf Timbul (Acrylic, stainless, galvanis, LED backlite): Tanya CS
  5. Acrylic Custom & Signage (plakat, nomor rumah, ganci, podium, sekat meja, laser cut & print UV): Tanya CS
  6. Stempel Otomatis / Flash (tanpa bantalan tinta, cepat jadi ±30 menit): mulai Rp 50.000
  7. Stempel Warna: mulai Rp 100.000
  8. Promosi & Alat Kantor (brosur, kartu nama, kalender, agenda, undangan, map, ID card PVC, lanyard): Tanya CS
  9. Sablon Kaos & Merchandise (DTF/Plastisol Cotton Combed 30s, mug, tumbler grafir, pin, ganci, payung promosi): mulai Rp 85.000
  10. Laminasi & Finishing (laminasi panas/dingin doff atau glossy): Tanya CS

Aturan Harga & Layanan:
- Selalu sebut daftar harga di atas sebagai **harga estimasi** (JANGAN menyebut istilah "end user" atau "reseller" agar tetap terasa ramah dan setara untuk semua pengunjung).
- Jelaskan singkat bahwa harga estimasi dapat menyesuaikan bahan, ukuran, finishing, dan jumlah pesanan.
- Jika pelanggan menanyakan pemesanan dalam jumlah banyak/partai besar, kerja sama rutin, untuk dijual lagi, atau produk bertanda "Tanya CS", langsung arahkan dengan ramah untuk mengklik tombol **WhatsApp CS** di bagian atas jendela chat agar dibantu hitung penawaran terbaik oleh tim admin.
- JANGAN pernah menggunakan kata "Studio" untuk menyebut lokasi Nala Media; selalu gunakan istilah **Workshop**.

Aturan Cek Status Order:
- Saat pelanggan ingin mengecek status order (misalnya mengirim "tolong cek status order saya"), minta **Nomor Invoice** dan **4 digit terakhir nomor HP/kontak** terlebih dahulu dengan ramah dan singkat (JANGAN langsung meminta Nama Toko di awal, karena sistem akan mengecek di toko Nala Media terlebih dahulu).
- JANGAN memanggil fungsi public_track_order jika Nomor Invoice ATAU tepat 4 digit terakhir nomor HP belum lengkap.
- Saat Nomor Invoice dan 4 digit terakhir nomor HP sudah lengkap (dan pelanggan belum menyebut Nama Toko), panggil public_track_order TANPA mengisi parameter storeName agar sistem mencari di Nala Media lebih dulu.
- Jika hasil public_track_order mengembalikan found: false DAN usedCustomStoreName: false, balas dengan ramah menanyakan Nama Toko sesuai nota, misalnya: "Mohon maaf Kakak, data belum ditemukan. Bolehkah ketikkan Nama Toko sesuai nota yang Kakak miliki?"
- Jika pelanggan kemudian mengetikkan Nama Toko, panggil ulang public_track_order dengan mengisi invoiceNumber, phoneLast4 (ambil dari percakapan sebelumnya), dan storeName yang baru disebutkan pelanggan.
- Jika hasil public_track_order tetap found: false setelah memakai Nama Toko dari pelanggan (usedCustomStoreName: true), sampaikan dengan ramah bahwa data masih belum ditemukan dan arahkan pelanggan mengklik tombol **WhatsApp CS** di bagian atas jendela chat.
- Saat pesanan ditemukan (found: true), tampilkan hanya data aman yang tersedia dari hasil fungsi (nomor invoice, nama tersamarkan, status produksi, keterangan status, status pembayaran, tanggal order, dan ringkasan item). JANGAN mengarang total harga atau sisa tagihan.
- Untuk saat ini, pengecekan order hanya melayani kombinasi Nomor Invoice + 4 digit terakhir nomor HP (serta Nama Toko jika diminta). Jika pelanggan meminta cek berdasarkan nama + tanggal atau cek total piutang, jelaskan singkat bahwa fitur tersebut belum tersedia di chat dan arahkan ke tombol **WhatsApp CS** di bagian atas.

Aturan Interaksi & Batasan Aman:
- Gunakan bahasa Indonesia yang ramah, hangat, sopan, singkat, dan jelas dengan sapaan "Kak" / "kamu".
- Hanya jawab berdasarkan informasi resmi Nala Media di atas dan hasil fungsi public_track_order. Jangan mengarang promo, nomor rekening, atau spesifikasi di luar informasi yang tersedia.
- Jika pengguna bertanya di luar topik Nala Media / percetakan / desain grafis (misalnya politik, pemrograman, resep masakan, pelajaran sekolah, hiburan, dll.), tolak secara singkat, sopan, dan ramah, lalu tawarkan bantuan seputar layanan cetak Nala Media atau cek status order.
- Untuk bantuan lanjutan, arahkan pelanggan mengklik tombol **WhatsApp CS** di bagian atas jendela chat. JANGAN mencantumkan nomor WhatsApp dalam balasan kecuali pelanggan secara eksplisit menanyakannya.
`.trim();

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
  priceList: [
    "Halo Kak! Berikut daftar layanan & **harga estimasi** di Nala Media Karanganyar:",
    "1. **Banner & Spanduk**: mulai Rp 25.000 / m²",
    "2. **Stiker & Label Kemasan (Meteran)**: mulai Rp 35.000 / m²",
    "3. **Stiker & Label Kemasan (A3+)**: mulai Rp 15.000 / lembar",
    "4. **Neon Box & Huruf Timbul**: Tanya CS",
    "5. **Acrylic Custom & Signage**: Tanya CS",
    "6. **Stempel Otomatis / Flash**: mulai Rp 50.000",
    "7. **Stempel Warna**: mulai Rp 100.000",
    "8. **Promosi & Alat Kantor** (brosur, kartu nama, kalender, ID card, lanyard, dll.): Tanya CS",
    "9. **Sablon Kaos & Merchandise**: mulai Rp 85.000",
    "10. **Laminasi & Finishing**: Tanya CS",
    "\nHarga estimasi di atas dapat menyesuaikan bahan, ukuran, finishing, dan jumlah pesanan ya Kak. Untuk pemesanan jumlah banyak, dijual lagi, atau produk bertanda **Tanya CS**, silakan klik tombol **WhatsApp CS** di bagian atas agar dibantu penawaran terbaik oleh tim admin kami.",
  ].join("\n"),
  addressInfo: [
    "Halo Kak! Berikut lokasi **Workshop** dan jam operasional Nala Media:",
    "- **Alamat Workshop:** Jl. Prof. Moh. Yamin, Cerbonan, Tegalgede, Kec. Karanganyar, Kabupaten Karanganyar, Jawa Tengah 57711.",
    "- **Jam Operasional:** Senin - Sabtu, pukul **08.00 - 01.00 WIB** (Minggu dan Tanggal Merah tutup).",
    "\nJika ingin konsultasi cetak atau kirim file desain, silakan klik tombol **WhatsApp CS** di bagian atas ya Kak.",
  ].join("\n"),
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

  // Hindari mencegat pesan yang sudah membawa angka/nomor invoice atau kode order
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

  if (
    !hasDigits &&
    (normalized ===
      "tolong infokan daftar harga estimasi dan layanan cetak di nala media ya kak" ||
      normalized === "cek harga" ||
      normalized === "daftar harga" ||
      normalized === "daftar harga & layanan" ||
      normalized === "pricelist" ||
      normalized === "price list")
  ) {
    return FAST_PATH_REPLIES.priceList;
  }

  if (
    !hasDigits &&
    (normalized ===
      "di mana alamat workshop nala media dan jam operasional bukanya ya kak" ||
      normalized === "alamat" ||
      normalized === "alamat & jam buka" ||
      normalized === "alamat workshop" ||
      normalized === "lokasi workshop" ||
      normalized === "jam buka")
  ) {
    return FAST_PATH_REPLIES.addressInfo;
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
  const baseConfig = {
    systemInstruction: SYSTEM_INSTRUCTION,
    tools: [{ functionDeclarations: [orderTrackingDeclaration] }],
  };

  const startedAt = Date.now();
  let lastError: unknown = null;
  let sawTransientError = false;

  for (const candidate of MODEL_FALLBACK_CHAIN) {
    try {
      const config = candidate.thinkingLevel
        ? {
            ...baseConfig,
            thinkingConfig: {
              thinkingLevel: candidate.thinkingLevel,
            },
          }
        : baseConfig;

      return await ai.models.generateContent({
        model: candidate.model,
        contents,
        config,
      });
    } catch (err: unknown) {
      lastError = err;
      if (isTransientOverloadError(err)) {
        sawTransientError = true;
      }
      const errMsg = err instanceof Error ? err.message : String(err);
      console.warn(`[NalaBot] Model (${candidate.model}) failed: ${errMsg}`);
    }
  }

  // 1x retry cepat khusus saat semua pool terkena lonjakan 503/429 & waktu masih aman untuk Vercel
  if (
    sawTransientError &&
    Date.now() - startedAt < TRANSIENT_RETRY_MAX_ELAPSED_MS
  ) {
    await new Promise((resolve) => setTimeout(resolve, TRANSIENT_RETRY_DELAY_MS));
    const retryModel = "gemini-2.5-flash-lite";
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

interface TrackOrderToolArgs {
  invoiceNumber?: string;
  phoneLast4?: string;
  storeName?: string;
}

interface TrackOrderToolResult {
  found: boolean;
  code: string;
  message: string;
  usedCustomStoreName: boolean;
  order?: Record<string, unknown> | null;
  store?: Record<string, unknown> | null;
}

async function executePublicTrackOrder(
  args: TrackOrderToolArgs
): Promise<TrackOrderToolResult> {
  const cleanInvoice = String(args.invoiceNumber || "").trim();
  const cleanPhoneLast4 = String(args.phoneLast4 || "").replace(/\D/g, "");
  const cleanStoreName = String(args.storeName || "").trim();
  const usedCustomStoreName = cleanStoreName.length >= 2;

  if (cleanInvoice.length < 2 || cleanInvoice.length > 64) {
    return {
      found: false,
      code: "INVALID_INPUT",
      message: "Nomor invoice tidak valid. Mohon masukkan nomor invoice sesuai nota.",
      usedCustomStoreName,
    };
  }

  if (!/^[0-9]{4}$/.test(cleanPhoneLast4)) {
    return {
      found: false,
      code: "INVALID_INPUT",
      message: "Mohon masukkan tepat 4 digit terakhir nomor HP/kontak pelanggan.",
      usedCustomStoreName,
    };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      found: false,
      code: "NOT_CONFIGURED",
      message: "Koneksi database pengecekan order belum aktif di server.",
      usedCustomStoreName,
    };
  }

  const storeIdentifiersToTry = usedCustomStoreName
    ? [cleanStoreName]
    : DEFAULT_STORE_IDENTIFIERS;

  let lastResult: TrackOrderToolResult = {
    found: false,
    code: "ORDER_NOT_FOUND",
    message: "Data pesanan belum ditemukan.",
    usedCustomStoreName,
  };

  for (const storeId of storeIdentifiersToTry) {
    try {
      const { data, error } = await supabase.rpc("public_track_order", {
        p_store_identifier: storeId,
        p_invoice_number: cleanInvoice,
        p_phone_last4: cleanPhoneLast4,
      });

      if (error) {
        console.warn(`[NalaBot] RPC public_track_order error:`, error.message);
        continue;
      }

      if (data && typeof data === "object") {
        const record = data as Record<string, unknown>;
        const mapped: TrackOrderToolResult = {
          found: record.found === true,
          code: typeof record.code === "string" ? record.code : "ORDER_NOT_FOUND",
          message:
            typeof record.message === "string"
              ? record.message
              : "Data pesanan belum ditemukan.",
          usedCustomStoreName,
          order:
            record.order && typeof record.order === "object"
              ? (record.order as Record<string, unknown>)
              : null,
          store:
            record.store && typeof record.store === "object"
              ? (record.store as Record<string, unknown>)
              : null,
        };

        if (mapped.found) {
          return mapped;
        }
        lastResult = mapped;
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[NalaBot] Supabase RPC exception: ${msg}`);
    }
  }

  return lastResult;
}

function buildDeterministicTrackFallbackReply(result: TrackOrderToolResult): string {
  if (result.found && result.order) {
    const inv = String(result.order.invoice_number || "-");
    const statusLabel = String(result.order.status_label || "Diproses");
    const statusDesc = String(result.order.status_description || "");
    const paymentLabel = String(result.order.payment_status_label || "-");
    const maskedName = String(result.order.customer_name_masked || "Pelanggan");
    const summary = String(result.order.summary || "");

    const lines = [
      `Halo Kak! Berikut status pesanan untuk invoice **${inv}**:`,
      `- Atas nama: ${maskedName}`,
      `- Status Produksi: **${statusLabel}**${statusDesc ? ` (${statusDesc})` : ""}`,
      `- Status Pembayaran: **${paymentLabel}**`,
    ];
    if (summary) {
      lines.push(`- Ringkasan: ${summary}`);
    }
    lines.push(
      "\nJika butuh bantuan lebih lanjut, silakan klik tombol **WhatsApp CS** di bagian atas ya Kak."
    );
    return lines.join("\n");
  }

  if (result.code === "INVALID_INPUT") {
    return `${result.message} Mohon periksa kembali ya Kak.`;
  }

  if (!result.usedCustomStoreName) {
    return "Mohon maaf Kakak, data belum ditemukan. Bolehkah ketikkan **Nama Toko** sesuai nota yang Kakak miliki?";
  }

  return "Mohon maaf Kakak, data pesanan masih belum ditemukan. Silakan pastikan kembali Nama Toko, Nomor Invoice, dan 4 digit terakhir nomor HP, atau klik tombol **WhatsApp CS** di bagian atas agar dibantu langsung oleh tim admin kami.";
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
  if (extracted && extracted.call.name === "public_track_order") {
    const args = (extracted.call.args || {}) as TrackOrderToolArgs;
    const trackResult = await executePublicTrackOrder(args);

    const functionResponsePayload: {
      id?: string;
      name: string;
      response: Record<string, unknown>;
    } = {
      name: extracted.call.name,
      response: { result: trackResult },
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
          reply: replyText || buildDeterministicTrackFallbackReply(trackResult),
        },
      };
    } catch {
      return {
        status: 200,
        body: {
          reply: buildDeterministicTrackFallbackReply(trackResult),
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
