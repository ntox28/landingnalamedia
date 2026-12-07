import express from "express";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { processChatRequest } from "./api/_lib/chatHandler";

dotenv.config();

const app = express();
app.use(express.json({ limit: "64kb" }));

const PORT = process.env.PORT || 3000;

app.post("/api/chat", async (req, res) => {
  try {
    const result = await processChatRequest(req.body);
    return res.status(result.status).json(result.body);
  } catch (error: unknown) {
    console.error("[NalaBot] Local API Chat Error:", error);
    return res.status(500).json({
      error: "Terjadi kendala teknis pada server chat.",
      reply:
        "Mohon maaf ya Kak, terjadi kendala teknis pada sistem. Silakan klik tombol **WhatsApp CS** di bagian atas agar langsung terhubung dengan tim admin kami.",
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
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
