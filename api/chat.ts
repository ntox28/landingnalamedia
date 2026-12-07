import { processChatRequest } from "./_lib/chatHandler";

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
