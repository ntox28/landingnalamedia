import express from "express";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, FunctionDeclaration } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Supabase server client (optional)
const supabaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || "").trim();
const supabaseAnonKey = (process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || "").trim();
const supabase = (supabaseUrl && supabaseAnonKey) ? createClient(supabaseUrl, supabaseAnonKey) : null;

// Gemini client
const apiKey = process.env.GEMINI_API_KEY || "";
const ai = apiKey ? new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build'
    }
  }
}) : null;

const orderTrackingDeclaration: FunctionDeclaration = {
  name: "public_track_order",
  description: "Cek status pesanan cetak pelanggan di database Supabase Nala Media berdasarkan nomor invoice dan 4 digit terakhir nomor WhatsApp.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      invoiceNumber: {
        type: Type.STRING,
        description: "Nomor nota atau invoice pesanan (contoh: NALA-2026-001)"
      },
      phoneLast4: {
        type: Type.STRING,
        description: "Tepat 4 digit angka terakhir nomor HP / WhatsApp pemesan (contoh: 7722)"
      }
    },
    required: ["invoiceNumber", "phoneLast4"]
  }
};

const SYSTEM_INSTRUCTION = `
Kamu adalah Nala Bot (Nala Smart Assistant), asisten virtual resmi Nala Media, pusat digital printing dan desain grafis profesional di Karanganyar.
Informasi Bisnis Nala Media:
- Alamat Studio: Jl. Prof. Moh. Yamin, Cerbonan, Tegalgede, Kec. Karanganyar, Kabupaten Karanganyar, Jawa Tengah 57711.
- Jam Buka: Senin - Sabtu: 08.00 - 01.00 WIB (Minggu dan Tanggal Merah Tutup).
- No. Rekening Resmi: [ ] (Belum diisi / silakan hubungi admin untuk konfirmasi pembayaran).
- Layanan Utama & Estimasi Harga:
  1. Banner & Spanduk Outdoor (Flexi Cina/Korea/Jerman): mulai Rp 15.000 / meter, pengerjaan kilat 1 hari jadi, finishing mata ayam atau kolong.
  2. Stiker & Label Kemasan (Vinyl / Chromo / Transparan): potong laser kiss-cut / die-cut anti air untuk UMKM dan botol minuman.
  3. Neon Box & Huruf Timbul Acrylic/Stainless: lampu LED terang untuk branding toko modern.
  4. Acrylic Custom & Signage: plakat, nomor rumah, dan display laser cut.
  5. Stempel Otomatis / Flash: jadi dalam 30 menit tanpa bantalan tinta.
  6. Promosi & Alat Kantor: brosur, kartu nama, kalender, agenda, ID card, lanyard.
  7. Sablon Kaos (DTF / Plastisol): kaos cotton combed 30s premium.
  8. Merchandise: mug, tumbler grafir, pin, ganci.

Aturan Interaksi:
- Berbicaralah dengan sangat ramah, hangat, sopan, dan menggunakan kata panggilan "kamu" serta akhiran "ya Kak" agar terkesan dekat dan bersahabat.
- Berikan jawaban yang singkat, jelas, dan akurat sesuai data di atas.
- **ATURAN CEK PESANAN**: JANGAN panggil fungsi public_track_order jika kamu belum menerima **nomor invoice** DAN **4 digit terakhir nomor HP** secara lengkap. Jika 4 digit nomor HP belum disebutkan, tanyakan terlebih dahulu kelengkapan tersebut kepada kamu (contoh: "Mohon infokan juga 4 digit terakhir nomor HP yang kamu gunakan saat memesan ya Kak").
- Saat menampilkan hasil cek order, tampilkan informasi aman saja secara ringkas (nomor invoice, status pesanan, ringkasan item, total harga). Nama pelanggan disamarkan demi privasi.
- Pastikan data yang kamu masukkan sudah sesuai ya Kak. Jika pesanan tidak ditemukan atau terjadi kendala, arahkan pelanggan untuk mengklik tombol WhatsApp CS di bagian atas jendela chat agar langsung terhubung dengan tim admin kami.
`;

async function generateWithRetryAndFallback(payload: any) {
  if (!ai) throw new Error("Gemini API client tidak tersedia.");

  const primaryModel = "gemini-3.5-flash-lite";
  const fallbackModel = "gemini-3.8-flash";

  // Try primary model with up to 2 retries (~1s delay)
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      return await ai.models.generateContent({
        ...payload,
        model: primaryModel,
      });
    } catch (err: any) {
      console.warn(`Attempt ${attempt} failed with ${primaryModel}:`, err?.message || err);
      const errStr = String(err?.message || err).toLowerCase();
      // If 503, UNAVAILABLE, or temporary error, wait ~1s before retry
      if (attempt < 2) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
  }

  // Fallback model attempt
  console.log(`Fallback to model ${fallbackModel}...`);
  try {
    return await ai.models.generateContent({
      ...payload,
      model: fallbackModel,
    });
  } catch (err: any) {
    console.error(`Fallback model ${fallbackModel} also failed:`, err?.message || err);
    throw err;
  }
}

app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body;
    if (!ai) {
      return res.status(500).json({ error: "Gemini API key belum dikonfigurasi di server." });
    }

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Pesan chat tidak valid." });
    }

    const formattedContents = messages.map((m: { role: string; content: string }) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }]
    }));

    const payload = {
      contents: formattedContents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: [{ functionDeclarations: [orderTrackingDeclaration] }]
      }
    };

    let response;
    try {
      response = await generateWithRetryAndFallback(payload);
    } catch (apiErr: any) {
      return res.json({
        reply: "Mohon maaf, layanan Asisten AI Nala Media sedang mengalami gangguan koneksi sementara. Silakan hubungi WhatsApp CS kami di +62 813-9872-7722 untuk bantuan cepat."
      });
    }

    // Check if model called public_track_order
    const functionCalls = response.functionCalls;
    if (functionCalls && functionCalls.length > 0) {
      const call = functionCalls[0];
      if (call.name === "public_track_order") {
        const args = call.args as { invoiceNumber: string; phoneLast4: string };
        
        let trackResult: any = { found: false, code: "NOT_CONFIGURED", message: "Koneksi database order belum aktif." };
        if (supabase) {
          const storeIdentifiersToTry = ["Nala Media", "nala-media", "nalamedia", "Nala Media Digital Printing"];
          for (const storeId of storeIdentifiersToTry) {
            try {
              const { data, error } = await supabase.rpc("public_track_order", {
                p_store_identifier: storeId,
                p_invoice_number: args.invoiceNumber || "",
                p_phone_last4: args.phoneLast4 || ""
              });
              if (!error && data && (data as any).found === true) {
                trackResult = data;
                break;
              } else if (!error && data) {
                trackResult = data;
              }
            } catch (err) {
              // try next store identifier
            }
          }
        }

        // Send function response back to Gemini along with previous conversation content
        const previousContent = response.candidates?.[0]?.content;
        const callId = call.id;

        if (previousContent && callId) {
          const followUpPayload = {
            contents: [
              ...formattedContents,
              previousContent,
              {
                role: "user",
                parts: [
                  {
                    functionResponse: {
                      id: callId,
                      name: "public_track_order",
                      response: { result: trackResult }
                    }
                  }
                ]
              }
            ],
            config: {
              systemInstruction: SYSTEM_INSTRUCTION,
              tools: [{ functionDeclarations: [orderTrackingDeclaration] }]
            }
          };

          try {
            const followUpResponse = await generateWithRetryAndFallback(followUpPayload);
            return res.json({ reply: followUpResponse.text || "Status pesanan telah diproses." });
          } catch (followUpErr: any) {
            return res.json({
              reply: "Maaf, hasil cek pesanan berhasil diambil tetapi AI gagal merespons. Silakan hubungi WhatsApp CS kami di +62 813-9872-7722."
            });
          }
        }
      }
    }

    res.json({ reply: response.text || "Maaf, ada yang bisa kami bantu lagi?" });
  } catch (error: any) {
    console.error("API Chat Error:", error);
    res.json({
      reply: "Mohon maaf, terjadi kendala teknis pada sistem. Silakan hubungi WhatsApp CS kami di +62 813-9872-7722 untuk bantuan langsung."
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
  }

  app.listen(Number(PORT), "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
