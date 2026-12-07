import React, { useState, useRef, useEffect } from "react";
import { MessageSquare, X, Send, Sparkles, Phone, Package, Clock, MapPin, Bot, User, ChevronRight } from "lucide-react";
import { buildWhatsAppUrl, formatWhatsAppDisplay, DEFAULT_SITE_SETTINGS } from "../lib/cms";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

interface FloatingAIChatProps {
  whatsappNumber?: string;
  workshopAddress?: string;
  operatingHours?: string;
}

const BOT_AVATAR_URL = "https://coqgnqtbpszdeohxbzkx.supabase.co/storage/v1/object/public/landing-assets/restored/chat%20bot%20nala%20ai.jpg";

export default function FloatingAIChat({
  whatsappNumber = DEFAULT_SITE_SETTINGS.whatsapp_number,
  workshopAddress = DEFAULT_SITE_SETTINGS.workshop_address,
  operatingHours = DEFAULT_SITE_SETTINGS.operating_hours,
}: FloatingAIChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content: "Halo! Saya Nala Bot (Nala Smart Assistant) dari Nala Media. Ada yang bisa saya bantu hari ini—mulai dari cetak Spanduk, banner, stiker Label, Logo UMKM, apapun yang kamu tanyakan akan saya bantu jawab, atau mau langsung cek status pesananmu saja ya Kak?",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [isOpen, messages]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend ?? input).trim();
    if (!text || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!textToSend) setInput("");
    setIsLoading(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 20000);

    try {
      const recentPayload = nextMessages
        .filter((m) => m.id !== "1")
        .slice(-6)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          messages: recentPayload,
        }),
      });

      let data: { reply?: string; error?: string } = {};
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok && !data.reply) {
        throw new Error(data.error || "Gagal mendapatkan respons dari server AI.");
      }

      const aiMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content:
          data.reply ||
          "Maaf ya Kak, terjadi kendala saat memproses jawaban. Silakan klik tombol **WhatsApp CS** di bagian atas untuk bantuan cepat.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content:
          "Mohon maaf ya Kak, koneksi ke Nala Bot sedang terkendala. Silakan coba kirim ulang atau klik tombol **WhatsApp CS** di bagian atas agar langsung terhubung dengan tim admin kami.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  const waLink = buildWhatsAppUrl(
    whatsappNumber,
    "Halo Admin Nala Media, saya ingin berkonsultasi mengenai pesanan digital printing."
  );

  const quickReplies: Array<{ label: string; prompt?: string; action?: "wa" }> = [
    { label: "Cek Status Order", prompt: "tolong cek status order saya" },
    {
      label: "Cek Harga",
      prompt: "Tolong infokan daftar harga estimasi dan layanan cetak di Nala Media ya Kak.",
    },
    {
      label: "Alamat",
      prompt: "Di mana alamat workshop Nala Media dan jam operasional bukanya ya Kak?",
    },
    { label: "Chat Admin WhatsApp", action: "wa" },
  ];

  return (
    <div className="fixed bottom-5 right-5 z-50 font-sans">
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="group relative flex items-center gap-3 bg-gradient-to-r from-cmyk-cyan via-cmyk-magenta to-cmyk-yellow p-0.5 rounded-full shadow-2xl hover:scale-105 transition-all duration-300 cursor-pointer focus:outline-none focus:ring-4 focus:ring-cmyk-cyan/30"
          aria-label="Buka Nala Bot"
        >
          <div className="flex items-center gap-2.5 bg-slate-900 text-white px-5 py-3.5 rounded-full font-bold text-sm">
            <div className="relative w-6 h-6 rounded-full overflow-hidden shrink-0 border border-cmyk-cyan/40">
              <img src={BOT_AVATAR_URL} alt="Nala Bot" className="w-full h-full object-cover" />
              <div className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-emerald-400 rounded-full animate-ping" />
            </div>
            <span className="tracking-wide">Nala Bot Siap Bantu 24/7</span>
            <Sparkles className="w-4 h-4 text-cmyk-yellow animate-pulse" />
          </div>
        </button>
      )}

      {/* Chat Window Modal */}
      {isOpen && (
        <div className="flex flex-col bg-white rounded-3xl shadow-2xl border border-slate-200/80 w-[92vw] sm:w-[420px] h-[600px] max-h-[85vh] overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-300">
          {/* Header */}
          <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl overflow-hidden shadow-md shrink-0 border border-white/20">
                <img src={BOT_AVATAR_URL} alt="Nala Bot" className="w-full h-full object-cover" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm tracking-wide">Nala Bot</h3>
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    Online
                  </span>
                </div>
                <p className="text-[11px] text-slate-300">Nala Smart Assistant • Always On for You</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Tutup Chat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Direct WhatsApp Banner Action */}
          <div className="bg-emerald-50 border-b border-emerald-100 px-4 py-2 flex items-center justify-between text-xs">
            <span className="text-emerald-900 font-medium">Butuh respon kilat langsung dengan CS?</span>
            <a
              href={waLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-xs transition-colors"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>WhatsApp CS</span>
            </a>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/70">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 max-w-[85%] ${
                  msg.role === "user" ? "ml-auto flex-row-reverse" : "mr-auto"
                }`}
              >
                {msg.role === "user" ? (
                  <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs font-bold shadow-xs bg-slate-900 text-white">
                    <User className="w-4 h-4" />
                  </div>
                ) : (
                  <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 shadow-xs border border-slate-200">
                    <img src={BOT_AVATAR_URL} alt="Nala Bot" className="w-full h-full object-cover" />
                  </div>
                )}
                <div>
                  <div
                    className={`p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-xs ${
                      msg.role === "user"
                        ? "bg-slate-900 text-white rounded-tr-none"
                        : "bg-white text-slate-800 border border-slate-200/80 rounded-tl-none"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">
                      {msg.content.split(/(\*\*.*?\*\*)/g).map((part, index) => {
                        if (part.startsWith("**") && part.endsWith("**")) {
                          return <strong key={index} className="font-bold">{part.slice(2, -2)}</strong>;
                        }
                        return part;
                      })}
                    </p>
                  </div>
                  <span
                    className={`block text-[10px] text-slate-400 mt-1 px-1 ${
                      msg.role === "user" ? "text-right" : "text-left"
                    }`}
                  >
                    {msg.timestamp}
                  </span>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3 max-w-[85%] mr-auto">
                <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 shadow-xs border border-slate-200">
                  <img src={BOT_AVATAR_URL} alt="Nala Bot" className="w-full h-full object-cover" />
                </div>
                <div className="p-3.5 rounded-2xl bg-white text-slate-500 border border-slate-200/80 rounded-tl-none text-xs flex items-center gap-2 shadow-xs">
                  <div className="w-2 h-2 bg-cmyk-cyan rounded-full animate-bounce" />
                  <div className="w-2 h-2 bg-cmyk-magenta rounded-full animate-bounce [animation-delay:0.2s]" />
                  <div className="w-2 h-2 bg-cmyk-yellow rounded-full animate-bounce [animation-delay:0.4s]" />
                  <span className="ml-1 font-medium">Nala Bot sedang mengetik...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Replies Buttons */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-2 overflow-x-auto no-scrollbar">
            {quickReplies.map((qr, idx) =>
              qr.action === "wa" ? (
                <a
                  key={idx}
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-900 hover:text-white text-slate-700 text-xs font-semibold transition-colors border border-slate-200 cursor-pointer"
                >
                  <span>{qr.label}</span>
                  <ChevronRight className="w-3 h-3" />
                </a>
              ) : (
                <button
                  key={idx}
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    if (qr.prompt) {
                      handleSend(qr.prompt);
                    }
                  }}
                  className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-900 hover:text-white disabled:opacity-50 text-slate-700 text-xs font-semibold transition-colors border border-slate-200 cursor-pointer disabled:cursor-not-allowed"
                >
                  <span>{qr.label}</span>
                  <ChevronRight className="w-3 h-3" />
                </button>
              )
            )}
          </div>

          {/* Input Box */}
          <div className="p-3 bg-white border-t border-slate-200">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tulis pesan atau nomor invoice kamu..."
                className="flex-1 bg-slate-100 border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-cmyk-magenta focus:ring-1 focus:ring-cmyk-magenta"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="w-11 h-11 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white rounded-xl flex items-center justify-center shrink-0 transition-colors shadow-sm cursor-pointer disabled:cursor-not-allowed"
                aria-label="Kirim Pesan"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
