import { useEffect } from "react";
import LucideIcon from "./LucideIcon";

interface OrderGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  isTenantLockedMode?: boolean;
}

export default function OrderGuideModal({
  isOpen,
  onClose,
  isTenantLockedMode = false,
}: OrderGuideModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 bg-white border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-teal-700">
              Panduan Pelanggan · Nala Media Digital Printing
            </div>
            <h2
              id="guide-modal-title"
              className="font-display font-black text-base sm:text-xl text-slate-900 leading-tight mt-0.5"
            >
              Cara Mengisi Formulir Cek Status Order
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors shrink-0 cursor-pointer"
            aria-label="Tutup panduan"
            id="btn-close-guide-modal"
          >
            <LucideIcon name="X" size={20} />
          </button>
        </div>

        {/* Scrollable Technical Illustration Body */}
        <div className="overflow-y-auto p-4 sm:p-6 bg-slate-50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-x-auto">
            <svg
              viewBox="0 0 920 756"
              role="img"
              aria-label={
                isTenantLockedMode
                  ? "Ilustrasi panduan membaca nota Nala Media untuk mengisi Nomor Nota INV-27722 dan 4 digit terakhir nomor HP 7890 ke dalam formulir Cek Status Order"
                  : "Ilustrasi panduan membaca nota Nala Media untuk mengisi Kode atau Nama Toko, Nomor Nota INV-27722, dan 4 digit terakhir nomor HP 7890 ke dalam formulir Cek Status Order"
              }
              className="w-full min-w-[680px] h-auto block select-none"
            >
              <defs>
                {/* Thin Teal Arrowhead */}
                <marker
                  id="teal-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path
                    d="M 1 1.5 L 8.5 5 L 1 8.5"
                    fill="none"
                    stroke="#0D9488"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </marker>

                {/* Soft Paper Shadow for Receipt */}
                <filter id="receipt-shadow" x="-5%" y="-5%" width="110%" height="110%">
                  <feDropShadow
                    dx="0"
                    dy="4"
                    stdDeviation="6"
                    floodColor="#0F172A"
                    floodOpacity="0.06"
                  />
                </filter>
              </defs>

              {/* Clean White Background */}
              <rect x="0" y="0" width="920" height="756" fill="#FFFFFF" />

              {/* Subtle Top CMYK Brand Accent Bar */}
              <rect x="0" y="0" width="230" height="4" fill="#00B8D4" />
              <rect x="230" y="0" width="230" height="4" fill="#E20074" />
              <rect x="460" y="0" width="230" height="4" fill="#FACC15" />
              <rect x="690" y="0" width="230" height="4" fill="#0F172A" />

              {/* Illustration Title */}
              <text
                x="32"
                y="38"
                fill="#0F172A"
                fontSize="17"
                fontWeight="800"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Panduan Membaca Nota / Struk Nala Media
              </text>
              <text
                x="32"
                y="57"
                fill="#64748B"
                fontSize="12"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                {isTenantLockedMode
                  ? "Perhatikan 2 bagian yang ditandai pada struk berikut untuk melacak progres pesanan Anda."
                  : "Perhatikan 3 bagian yang ditandai pada struk berikut untuk melacak progres pesanan Anda."}
              </text>

              {/* ================= LEFT: CLEAN RECEIPT / INVOICE ================= */}
              <g filter="url(#receipt-shadow)">
                <rect
                  x="32"
                  y="76"
                  width="470"
                  height="498"
                  rx="12"
                  fill="#FFFFFF"
                  stroke="#CBD5E1"
                  strokeWidth="1.2"
                />
              </g>

              {/* Subtle Receipt Top Strip */}
              <rect x="33" y="77" width="468" height="5" rx="2" fill="#0F172A" />

              {/* 1. KOP STRUK */}
              {!isTenantLockedMode && (
                <rect
                  x="156"
                  y="93"
                  width="222"
                  height="28"
                  rx="6"
                  fill="#F0FDFA"
                  stroke="#0D9488"
                  strokeWidth="1.2"
                  strokeDasharray="4 3"
                />
              )}
              <text
                x="267"
                y="113"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="18"
                fontWeight="800"
                letterSpacing="1.6"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                NALA MEDIA
              </text>
              <text
                x="267"
                y="134"
                textAnchor="middle"
                fill="#475569"
                fontSize="10"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Jl. Prof. Moh. Yamin, Cerbonan, Tegalgede, Karanganyar
              </text>
              <text
                x="267"
                y="149"
                textAnchor="middle"
                fill="#475569"
                fontSize="10"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Whatsapp: 081398727722  |  Email: nalamedia.kra@gmail.com
              </text>

              {/* Dashed Divider */}
              <line
                x1="50"
                y1="160"
                x2="484"
                y2="160"
                stroke="#CBD5E1"
                strokeWidth="1"
                strokeDasharray="4 3"
              />

              {/* 2. HEADER NAMA PELANGGAN */}
              <text
                x="267"
                y="179"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="13"
                fontWeight="800"
                letterSpacing="0.8"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                ANTOK SUGIYANTO
              </text>

              {/* Dashed Divider */}
              <line
                x1="50"
                y1="190"
                x2="484"
                y2="190"
                stroke="#CBD5E1"
                strokeWidth="1"
                strokeDasharray="4 3"
              />

              {/* 3. DETAIL TRANSAKSI */}
              {/* Highlight around No. Nota : INV-27722 */}
              <rect
                x="48"
                y="198"
                width="216"
                height="22"
                rx="5"
                fill="#F0FDFA"
                stroke="#0D9488"
                strokeWidth="1.2"
              />
              <text
                x="56"
                y="213"
                fill="#475569"
                fontSize="11.5"
                fontFamily="'JetBrains Mono', ui-monospace, monospace"
              >
                No. Nota  :
              </text>
              <text
                x="146"
                y="213"
                fill="#0F172A"
                fontSize="11.5"
                fontWeight="700"
                fontFamily="'JetBrains Mono', ui-monospace, monospace"
              >
                INV-27722
              </text>

              <text
                x="56"
                y="235"
                fill="#475569"
                fontSize="11.5"
                fontFamily="'JetBrains Mono', ui-monospace, monospace"
              >
                Tanggal   :
              </text>
              <text
                x="146"
                y="235"
                fill="#334155"
                fontSize="11.5"
                fontFamily="'JetBrains Mono', ui-monospace, monospace"
              >
                27 Juli 2022
              </text>

              <text
                x="56"
                y="255"
                fill="#475569"
                fontSize="11.5"
                fontFamily="'JetBrains Mono', ui-monospace, monospace"
              >
                Kasir     :
              </text>
              <text
                x="146"
                y="255"
                fill="#334155"
                fontSize="11.5"
                fontFamily="'JetBrains Mono', ui-monospace, monospace"
              >
                Ariska
              </text>

              {/* Pelanggan Phone Row with Dashed Magenta Circle around 7890 */}
              <text
                x="56"
                y="277"
                fill="#475569"
                fontSize="11.5"
                fontFamily="'JetBrains Mono', ui-monospace, monospace"
              >
                Pelanggan :
              </text>
              <text
                x="146"
                y="277"
                fill="#334155"
                fontSize="11.5"
                fontFamily="'JetBrains Mono', ui-monospace, monospace"
              >
                0812-3456-
              </text>

              {/* Dashed Magenta Oval specifically circling "7890" */}
              <rect
                x="219"
                y="262"
                width="48"
                height="21"
                rx="10.5"
                fill="#FDF2F8"
                stroke="#E20074"
                strokeWidth="1.8"
                strokeDasharray="4 2.5"
              />
              <text
                x="243"
                y="277"
                textAnchor="middle"
                fill="#E20074"
                fontSize="12"
                fontWeight="800"
                fontFamily="'JetBrains Mono', ui-monospace, monospace"
              >
                7890
              </text>

              {/* Dashed Divider */}
              <line
                x1="50"
                y1="292"
                x2="484"
                y2="292"
                stroke="#CBD5E1"
                strokeWidth="1"
                strokeDasharray="4 3"
              />

              {/* 4. ITEM PESANAN */}
              <text
                x="56"
                y="311"
                fill="#0F172A"
                fontSize="11.5"
                fontWeight="700"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Item 1. Contoh Order
              </text>
              <text
                x="56"
                y="328"
                fill="#475569"
                fontSize="10.5"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                (Spanduk Flexy | 280gr | 3m X 1m | 1 Pcs)
              </text>

              {/* Dashed Divider */}
              <line
                x1="50"
                y1="341"
                x2="484"
                y2="341"
                stroke="#CBD5E1"
                strokeWidth="1"
                strokeDasharray="4 3"
              />

              {/* 5. TOTAL & PEMBAYARAN */}
              <text
                x="56"
                y="360"
                fill="#475569"
                fontSize="11"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Subtotal
              </text>
              <text
                x="478"
                y="360"
                textAnchor="end"
                fill="#0F172A"
                fontSize="11"
                fontWeight="700"
                fontFamily="'JetBrains Mono', ui-monospace, monospace"
              >
                Rp 123.456
              </text>

              <text
                x="56"
                y="378"
                fill="#475569"
                fontSize="11"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Bayar
              </text>
              <text
                x="478"
                y="378"
                textAnchor="end"
                fill="#0F172A"
                fontSize="11"
                fontWeight="700"
                fontFamily="'JetBrains Mono', ui-monospace, monospace"
              >
                Rp 123.456
              </text>

              <text
                x="56"
                y="396"
                fill="#0F172A"
                fontSize="11"
                fontWeight="700"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Sisa
              </text>
              <text
                x="478"
                y="396"
                textAnchor="end"
                fill="#0F172A"
                fontSize="11"
                fontWeight="800"
                fontFamily="'JetBrains Mono', ui-monospace, monospace"
              >
                Rp 0
              </text>

              {/* Dashed Divider */}
              <line
                x1="50"
                y1="409"
                x2="484"
                y2="409"
                stroke="#CBD5E1"
                strokeWidth="1"
                strokeDasharray="4 3"
              />

              {/* 6. CARA BAYAR */}
              <text
                x="56"
                y="427"
                fill="#0F172A"
                fontSize="10.5"
                fontWeight="700"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Cara Bayar:
              </text>
              <text
                x="56"
                y="444"
                fill="#334155"
                fontSize="10"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Bank BRI: 670701028864537 a/n Ariska Prima Diastari
              </text>
              <text
                x="56"
                y="460"
                fill="#334155"
                fontSize="10"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Bank BCA: 0154361801 a/n Ariska Prima Diastari
              </text>
              <text
                x="56"
                y="476"
                fill="#334155"
                fontSize="10"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                DANA: 082226651635 a/n Ariska Prima Diastari
              </text>
              <text
                x="56"
                y="492"
                fill="#334155"
                fontSize="10"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                QRIS: Nala Media Digital Printing
              </text>

              {/* Dashed Divider */}
              <line
                x1="50"
                y1="507"
                x2="484"
                y2="507"
                stroke="#CBD5E1"
                strokeWidth="1"
                strokeDasharray="4 3"
              />

              {/* 7. FOOTER STRUK */}
              <text
                x="267"
                y="526"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="10.5"
                fontWeight="800"
                letterSpacing="1"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                PERHATIAN
              </text>
              <text
                x="267"
                y="542"
                textAnchor="middle"
                fill="#64748B"
                fontSize="9.5"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Harap simpan nota ini sebagai bukti transaksi dan pengambilan pesanan.
              </text>
              <text
                x="267"
                y="559"
                textAnchor="middle"
                fill="#0F172A"
                fontSize="11"
                fontWeight="700"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Terima Kasih.
              </text>

              {/* ================= CALLOUT ARROWS ================= */}
              {/* Arrow 1: from "NALA MEDIA" -> Callout 1 (only in all_tenants mode) */}
              {!isTenantLockedMode && (
                <>
                  <circle cx="381" cy="107" r="3" fill="#0D9488" />
                  <path
                    d="M 384 107 H 548"
                    fill="none"
                    stroke="#0D9488"
                    strokeWidth="1.6"
                    markerEnd="url(#teal-arrow)"
                  />
                </>
              )}

              {/* Arrow: from "No. Nota : INV-27722" -> Callout */}
              <circle cx="267" cy="209" r="3" fill="#0D9488" />
              <path
                d="M 270 209 H 548"
                fill="none"
                stroke="#0D9488"
                strokeWidth="1.6"
                markerEnd="url(#teal-arrow)"
              />

              {/* Arrow: from "Pelanggan : 0812-3456-[7890]" -> Callout */}
              <circle cx="270" cy="273" r="3" fill="#0D9488" />
              <path
                d="M 273 273 H 516 Q 524 273 524 281 V 326 Q 524 334 532 334 H 548"
                fill="none"
                stroke="#0D9488"
                strokeWidth="1.6"
                markerEnd="url(#teal-arrow)"
              />

              {/* ================= RIGHT: CALLOUT EXPLANATION CARDS ================= */}
              {/* Callout 1 (Store Name — only in all_tenants mode) */}
              {!isTenantLockedMode && (
                <>
                  <rect
                    x="556"
                    y="76"
                    width="332"
                    height="88"
                    rx="10"
                    fill="#F8FAFC"
                    stroke="#CBD5E1"
                    strokeWidth="1"
                  />
                  <rect x="570" y="90" width="22" height="22" rx="6" fill="#0D9488" />
                  <text
                    x="581"
                    y="105"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="11.5"
                    fontWeight="800"
                    fontFamily="'JetBrains Mono', ui-monospace, monospace"
                  >
                    1
                  </text>
                  <text
                    x="600"
                    y="106"
                    fill="#0F172A"
                    fontSize="13"
                    fontWeight="800"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    1. Kode / Nama Toko
                  </text>
                  <text
                    x="570"
                    y="128"
                    fill="#475569"
                    fontSize="11"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    Lihat nama toko pada bagian atas kop nota.
                  </text>
                  <text
                    x="570"
                    y="146"
                    fill="#0F172A"
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    Ketik: Nala Media (atau slug: nala-media)
                  </text>
                </>
              )}

              {/* Callout Info Banner (Tenant Locked Mode) */}
              {isTenantLockedMode && (
                <>
                  <rect
                    x="556"
                    y="76"
                    width="332"
                    height="88"
                    rx="10"
                    fill="#F0FDFA"
                    stroke="#99F6E4"
                    strokeWidth="1"
                  />
                  <text
                    x="574"
                    y="104"
                    fill="#0F766E"
                    fontSize="12"
                    fontWeight="800"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    Pelacakan Khusus Nala Media
                  </text>
                  <text
                    x="574"
                    y="126"
                    fill="#334155"
                    fontSize="11"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    Anda tidak perlu mengetik nama toko. Cukup
                  </text>
                  <text
                    x="574"
                    y="143"
                    fill="#334155"
                    fontSize="11"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    isi Nomor Nota dan 4 digit terakhir No. HP.
                  </text>
                </>
              )}

              {/* Callout: Nomor Nota / Invoice */}
              <rect
                x="556"
                y="176"
                width="332"
                height="88"
                rx="10"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="1"
              />
              <rect x="570" y="190" width="22" height="22" rx="6" fill="#0D9488" />
              <text
                x="581"
                y="205"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="11.5"
                fontWeight="800"
                fontFamily="'JetBrains Mono', ui-monospace, monospace"
              >
                {isTenantLockedMode ? "1" : "2"}
              </text>
              <text
                x="600"
                y="206"
                fill="#0F172A"
                fontSize="13"
                fontWeight="800"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                {isTenantLockedMode ? "1. Nomor Nota / Invoice" : "2. Nomor Nota / Invoice"}
              </text>
              <text
                x="570"
                y="228"
                fill="#475569"
                fontSize="11"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Salin nomor di samping label No. Nota.
              </text>
              <text
                x="570"
                y="246"
                fill="#0F172A"
                fontSize="11"
                fontWeight="600"
                fontFamily="'JetBrains Mono', ui-monospace, monospace"
              >
                Contoh: INV-27722
              </text>

              {/* Callout: 4 Digit Terakhir No. HP */}
              <rect
                x="556"
                y="276"
                width="332"
                height="112"
                rx="10"
                fill="#FDF2F8"
                stroke="#FBCFE8"
                strokeWidth="1.2"
              />
              <rect x="570" y="290" width="22" height="22" rx="6" fill="#E20074" />
              <text
                x="581"
                y="305"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="11.5"
                fontWeight="800"
                fontFamily="'JetBrains Mono', ui-monospace, monospace"
              >
                {isTenantLockedMode ? "2" : "3"}
              </text>
              <text
                x="600"
                y="306"
                fill="#0F172A"
                fontSize="13"
                fontWeight="800"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                {isTenantLockedMode
                  ? "2. 4 Digit Terakhir No. HP"
                  : "3. 4 Digit Terakhir No. HP"}
              </text>
              <text
                x="570"
                y="328"
                fill="#475569"
                fontSize="11"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Ambil hanya 4 angka paling belakang dari
              </text>
              <text
                x="570"
                y="344"
                fill="#475569"
                fontSize="11"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                baris Pelanggan (yang dilingkari magenta).
              </text>
              <text
                x="570"
                y="368"
                fill="#E20074"
                fontSize="11.5"
                fontWeight="800"
                fontFamily="'JetBrains Mono', ui-monospace, monospace"
              >
                0812-3456-7890  →  cukup ketik 7890
              </text>

              {/* Helpful Note Card on Bottom Right */}
              <rect
                x="556"
                y="404"
                width="332"
                height="170"
                rx="10"
                fill="#FFFFFF"
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text
                x="574"
                y="430"
                fill="#0F172A"
                fontSize="12"
                fontWeight="800"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Catatan Singkat
              </text>
              <text
                x="574"
                y="454"
                fill="#475569"
                fontSize="11"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                • Penulisan huruf besar atau kecil pada Nomor
              </text>
              <text
                x="584"
                y="470"
                fill="#475569"
                fontSize="11"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Nota tidak memengaruhi pencarian.
              </text>
              <text
                x="574"
                y="494"
                fill="#475569"
                fontSize="11"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                • Pastikan 4 digit akhir sesuai nomor HP/WA
              </text>
              <text
                x="584"
                y="510"
                fill="#475569"
                fontSize="11"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                yang dicatat kasir saat transaksi.
              </text>
              <text
                x="574"
                y="534"
                fill="#475569"
                fontSize="11"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                • Jika nota hilang, hubungi WhatsApp Nala
              </text>
              <text
                x="584"
                y="550"
                fill="#475569"
                fontSize="11"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Media di 0813-9872-7722 untuk bantuan.
              </text>

              {/* ================= BOTTOM: SIDE-BY-SIDE FORM SIMULATION ================= */}
              <text
                x="32"
                y="605"
                fill="#0F172A"
                fontSize="13.5"
                fontWeight="800"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Contoh Hasil Pengisian di Formulir Cek Status Order
              </text>

              <rect
                x="32"
                y="618"
                width="856"
                height="112"
                rx="12"
                fill="#F8FAFC"
                stroke="#CBD5E1"
                strokeWidth="1.2"
              />

              {isTenantLockedMode ? (
                <>
                  {/* 2-Field Simulation (Tenant Locked Mode) */}
                  <text
                    x="52"
                    y="642"
                    fill="#0D9488"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    1. Nomor Nota / Invoice
                  </text>
                  <rect
                    x="52"
                    y="651"
                    width="320"
                    height="40"
                    rx="8"
                    fill="#FFFFFF"
                    stroke="#0D9488"
                    strokeWidth="1.5"
                  />
                  <text
                    x="68"
                    y="676"
                    fill="#0F172A"
                    fontSize="13"
                    fontWeight="700"
                    fontFamily="'JetBrains Mono', ui-monospace, monospace"
                  >
                    INV-27722
                  </text>
                  <text
                    x="52"
                    y="709"
                    fill="#64748B"
                    fontSize="10"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    Disalin dari baris No. Nota pada struk Anda
                  </text>

                  <text
                    x="392"
                    y="642"
                    fill="#E20074"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    2. 4 Digit Terakhir No. HP
                  </text>
                  <rect
                    x="392"
                    y="651"
                    width="280"
                    height="40"
                    rx="8"
                    fill="#FFFFFF"
                    stroke="#E20074"
                    strokeWidth="1.8"
                  />
                  <text
                    x="408"
                    y="676"
                    fill="#94A3B8"
                    fontSize="12"
                    letterSpacing="2"
                    fontFamily="'JetBrains Mono', ui-monospace, monospace"
                  >
                    ••••
                  </text>
                  <text
                    x="458"
                    y="676"
                    fill="#E20074"
                    fontSize="14"
                    fontWeight="800"
                    letterSpacing="3"
                    fontFamily="'JetBrains Mono', ui-monospace, monospace"
                  >
                    7890
                  </text>
                  <text
                    x="392"
                    y="709"
                    fill="#64748B"
                    fontSize="10"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    4 angka akhir dari 0812-3456-7890
                  </text>

                  <rect
                    x="692"
                    y="651"
                    width="178"
                    height="40"
                    rx="8"
                    fill="#0F172A"
                  />
                  <text
                    x="781"
                    y="676"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    Lacak Status
                  </text>
                  <text
                    x="692"
                    y="709"
                    fill="#64748B"
                    fontSize="10"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    Lalu klik tombol ini
                  </text>
                </>
              ) : (
                <>
                  {/* Field 1 Simulation */}
                  <text
                    x="52"
                    y="642"
                    fill="#0D9488"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    1. Kode / Nama Toko
                  </text>
                  <rect
                    x="52"
                    y="651"
                    width="218"
                    height="40"
                    rx="8"
                    fill="#FFFFFF"
                    stroke="#0D9488"
                    strokeWidth="1.5"
                  />
                  <text
                    x="66"
                    y="676"
                    fill="#0F172A"
                    fontSize="13"
                    fontWeight="700"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    NALA MEDIA
                  </text>
                  <text
                    x="52"
                    y="709"
                    fill="#64748B"
                    fontSize="10"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    Bisa juga diisi slug: nala-media
                  </text>

                  {/* Field 2 Simulation */}
                  <text
                    x="286"
                    y="642"
                    fill="#0D9488"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    2. Nomor Nota / Invoice
                  </text>
                  <rect
                    x="286"
                    y="651"
                    width="218"
                    height="40"
                    rx="8"
                    fill="#FFFFFF"
                    stroke="#0D9488"
                    strokeWidth="1.5"
                  />
                  <text
                    x="300"
                    y="676"
                    fill="#0F172A"
                    fontSize="13"
                    fontWeight="700"
                    fontFamily="'JetBrains Mono', ui-monospace, monospace"
                  >
                    INV-27722
                  </text>
                  <text
                    x="286"
                    y="709"
                    fill="#64748B"
                    fontSize="10"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    Disalin dari baris No. Nota
                  </text>

                  {/* Field 3 Simulation */}
                  <text
                    x="520"
                    y="642"
                    fill="#E20074"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    3. 4 Digit Terakhir No. HP
                  </text>
                  <rect
                    x="520"
                    y="651"
                    width="190"
                    height="40"
                    rx="8"
                    fill="#FFFFFF"
                    stroke="#E20074"
                    strokeWidth="1.8"
                  />
                  <text
                    x="534"
                    y="676"
                    fill="#94A3B8"
                    fontSize="12"
                    letterSpacing="2"
                    fontFamily="'JetBrains Mono', ui-monospace, monospace"
                  >
                    ••••
                  </text>
                  <text
                    x="584"
                    y="676"
                    fill="#E20074"
                    fontSize="14"
                    fontWeight="800"
                    letterSpacing="3"
                    fontFamily="'JetBrains Mono', ui-monospace, monospace"
                  >
                    7890
                  </text>
                  <text
                    x="520"
                    y="709"
                    fill="#64748B"
                    fontSize="10"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    4 angka akhir dari 0812-3456-7890
                  </text>

                  {/* Action Button Simulation */}
                  <rect
                    x="726"
                    y="651"
                    width="144"
                    height="40"
                    rx="8"
                    fill="#0F172A"
                  />
                  <text
                    x="798"
                    y="676"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    Lacak Status
                  </text>
                  <text
                    x="726"
                    y="709"
                    fill="#64748B"
                    fontSize="10"
                    fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
                  >
                    Lalu klik tombol ini
                  </text>
                </>
              )}
            </svg>
          </div>
          <p className="mt-2.5 text-center text-xs text-slate-500 sm:hidden">
            Geser ke samping pada gambar di atas untuk melihat seluruh detail panduan.
          </p>
        </div>

        {/* Modal Footer */}
        <div className="px-5 sm:px-6 py-3.5 bg-white border-t border-slate-200 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-cmyk-magenta text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            id="btn-mengerti-guide-modal"
          >
            Mengerti, Tutup Panduan
          </button>
        </div>
      </div>
    </div>
  );
}
