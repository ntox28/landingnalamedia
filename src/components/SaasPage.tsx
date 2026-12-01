import { useState, type FormEvent, type MouseEvent } from "react";
import { AppRoute } from "../types";
import LucideIcon from "./LucideIcon";
import AppScreenshotsGallery from "./AppScreenshotsGallery";

interface SaasPageProps {
  onNavigate: (route: AppRoute, hash?: string) => void;
}

type PrintAppTabId =
  | "dashboard"
  | "alur-order"
  | "alur-produksi"
  | "pembayaran-kas"
  | "layout-otomatis";

// URL portal pendaftaran sementara & link kembali ke beranda utama
const APP_REGISTER_URL = "https://app.nalamedia.com/register";
const APP_LOGIN_URL = "https://app.nalamedia.com/login";
const DEVELOPER_WA_NUMBER = "6282247770012";

interface MaterialOption {
  id: string;
  name: string;
  pricePerSqm: number;
  finishNote: string;
}

const MATERIALS: MaterialOption[] = [
  { id: "flexi-280", name: "Flexi 280 Gram", pricePerSqm: 20000, finishNote: "Lipat + Mata Ayam standar" },
  { id: "flexi-korea", name: "Flexi Korea 440 Gram", pricePerSqm: 38000, finishNote: "Tahan cuaca outdoor ekstra tebal" },
  { id: "vinyl-matte", name: "Stiker Vinyl + Laminasi", pricePerSqm: 65000, finishNote: "Anti air & potongan presisi" },
];

const RECEIVABLES_SAMPLE = [
  {
    nota: "INV-10427",
    customer: "Warung Mbak Rini",
    orderDate: "1/12/2026",
    prodStatus: "Dalam Antrian",
    dueDate: "1/12/2026",
    amount: 90000,
    paid: false,
  },
  {
    nota: "INV-10426",
    customer: "Panitia Wisuda 2026",
    orderDate: "1/12/2026",
    prodStatus: "Proses Cetak",
    dueDate: "15/12/2026",
    amount: 450000,
    paid: false,
  },
  {
    nota: "INV-10425",
    customer: "Toko Kopi Nusantara",
    orderDate: "1/12/2026",
    prodStatus: "Siap Ambil",
    dueDate: "1/12/2026",
    amount: 150000,
    paid: true,
  },
  {
    nota: "INV-10421",
    customer: "CV Berkah Abadi",
    orderDate: "30/11/2026",
    prodStatus: "Siap Ambil",
    dueDate: "14/12/2026",
    amount: 620000,
    paid: false,
  },
];

export default function SaasPage({ onNavigate }: SaasPageProps) {
  const [activeTab, setActiveTab] = useState<PrintAppTabId>("dashboard");

  // Interactive simulator states inside "Alur Order"
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>("flexi-280");
  const [lengthM, setLengthM] = useState<number>(3);
  const [widthM, setWidthM] = useState<number>(1.5);
  const [qty, setQty] = useState<number>(2);

  // Interactive filter inside "Pembayaran & Kas"
  const [paymentFilter, setPaymentFilter] = useState<"all" | "unpaid" | "paid">("unpaid");

  // Interactive toggle inside "Layout Otomatis"
  const [autoNested, setAutoNested] = useState<boolean>(true);

  // Legal consent state before Register button
  const [agreedToLegal, setAgreedToLegal] = useState<boolean>(false);
  const [legalWarning, setLegalWarning] = useState<boolean>(false);

  // Developer WhatsApp Demo Form state
  const [devName, setDevName] = useState<string>("");
  const [devCity, setDevCity] = useState<string>("");
  const [devBusiness, setDevBusiness] = useState<string>("");
  const [formError, setFormError] = useState<string>("");
  const [formSent, setFormSent] = useState<boolean>(false);
  const [lastWaUrl, setLastWaUrl] = useState<string>("");

  const selectedMaterial = MATERIALS.find((m) => m.id === selectedMaterialId) || MATERIALS[0];
  const areaSqm = Math.max(0.1, lengthM * widthM);
  const estimatedSubtotal = Math.round(areaSqm * selectedMaterial.pricePerSqm * qty);

  const filteredPayments = RECEIVABLES_SAMPLE.filter((item) => {
    if (paymentFilter === "unpaid") return !item.paid;
    if (paymentFilter === "paid") return item.paid;
    return true;
  });

  const formatRupiah = (amount: number) =>
    new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(amount);

  const sanitizeField = (value: string, maxLen: number) =>
    value
      .replace(/[\u0000-\u001F\u007F<>]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, maxLen);

  const cleanName = sanitizeField(devName, 60);
  const cleanCity = sanitizeField(devCity, 60);
  const cleanBusiness = sanitizeField(devBusiness, 80);

  const previewWaMessage =
    cleanName || cleanCity
      ? `Halo, nama saya ${cleanName || "[Nama Anda]"} dari kota ${cleanCity || "[Kota Anda]"}${
          cleanBusiness ? ` (${cleanBusiness})` : ""
        } ingin melihat demo aplikasi digital printing yang saya lihat di nalamedia.com`
      : "Halo, nama saya Budi dari kota Bekasi ingin melihat demo aplikasi digital printing yang saya lihat di nalamedia.com";

  const handleRegisterClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!agreedToLegal) {
      e.preventDefault();
      setLegalWarning(true);
    } else {
      setLegalWarning(false);
    }
  };

  const handleDemoSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormSent(false);

    if (cleanName.length < 2) {
      setFormError("Mohon isi nama lengkap Anda (minimal 2 karakter).");
      return;
    }
    if (cleanCity.length < 2) {
      setFormError("Mohon isi kota asal Anda agar tim kami mudah menindaklanjuti.");
      return;
    }

    setFormError("");
    const finalMessage = `Halo, nama saya ${cleanName} dari kota ${cleanCity}${
      cleanBusiness ? ` (${cleanBusiness})` : ""
    } ingin melihat demo aplikasi digital printing yang saya lihat di nalamedia.com`;
    const waUrl = `https://wa.me/${DEVELOPER_WA_NUMBER}?text=${encodeURIComponent(finalMessage)}`;

    setLastWaUrl(waUrl);
    setFormSent(true);
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const tabs: { id: PrintAppTabId; label: string; shortDesc: string; icon: string }[] = [
    {
      id: "dashboard",
      label: "Dashboard",
      shortDesc: "Ringkasan pemasukan, transaksi, piutang aktif, dan pengeluaran toko",
      icon: "LayoutDashboard",
    },
    {
      id: "alur-order",
      label: "Order POS",
      shortDesc: "Hitung panjang × lebar bahan otomatis, finishing, dan estimasi nota",
      icon: "Calculator",
    },
    {
      id: "alur-produksi",
      label: "Alur Produksi",
      shortDesc: "Pantau antrean cetak, proses mesin, gudang siap ambil, hingga terkirim",
      icon: "Printer",
    },
    {
      id: "pembayaran-kas",
      label: "Pembayaran & Kas",
      shortDesc: "Kontrol kas awal, pembayaran harian, piutang nota, dan kas akhir laci",
      icon: "CreditCard",
    },
    {
      id: "layout-otomatis",
      label: "Layout Otomatis",
      shortDesc: "Susun banyak file di satu roll agar pemakaian bahan jauh lebih hemat",
      icon: "Grid",
    },
  ];

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="bg-white text-slate-900 pt-24">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white pt-10 pb-16 sm:pt-14 sm:pb-20 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-cmyk-magenta tracking-wide">
                <span>Aplikasi Digital Printing</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-slate-500 font-normal">POS &amp; Manajemen Operasional Percetakan</span>
              </div>

              <h1 className="font-display font-black text-3xl sm:text-5xl text-slate-900 tracking-tight leading-[1.1] [text-wrap:balance]">
                Kelola Order, Antrean Produksi, Kas Laci, dan Laporan Toko{" "}
                <span className="text-cmyk-magenta">Dalam Satu Aplikasi Digital Printing.</span>
              </h1>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                Sistem POS dan operasional yang dirancang khusus untuk pelaku usaha percetakan digital printing. Mulai dari pencatatan order ukuran meteran, pemantauan status produksi di workshop Anda, kontrol kas laci &amp; piutang pelanggan, hingga laporan laba rugi dan neraca tersusun otomatis.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => scrollToSection("gambaran-aplikasi")}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-900 hover:bg-cmyk-magenta text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Lihat Tangkapan Layar Aplikasi</span>
                  <LucideIcon name="ArrowRight" size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection("gabung-aplikasi")}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Info Daftar &amp; Coba Aplikasi</span>
                </button>
              </div>
            </div>

            {/* Right Summary Visual Card (Clean Single Elevation) */}
            <div className="lg:col-span-5">
              <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 border border-slate-800 shadow-xl space-y-6">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <div className="text-xs text-slate-400">Untuk Pemilik Usaha, Kasir &amp; Operator</div>
                    <div className="font-display font-bold text-lg text-white mt-0.5">
                      5 Modul Utama Aplikasi Digital Printing
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <span className="w-2.5 h-6 bg-cmyk-cyan rounded-xs"></span>
                    <span className="w-2.5 h-6 bg-cmyk-magenta rounded-xs"></span>
                    <span className="w-2.5 h-6 bg-cmyk-yellow rounded-xs"></span>
                  </div>
                </div>

                <ul className="space-y-3.5 text-sm">
                  <li className="flex items-start gap-3">
                    <span className="font-mono text-xs text-cmyk-cyan font-bold mt-0.5 tabular-nums">01</span>
                    <span className="text-slate-300">
                      <strong className="text-white">Dashboard Penjualan &amp; Produksi</strong> — pantau pemasukan harian, piutang aktif, dan arus kas toko.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-mono text-xs text-cmyk-cyan font-bold mt-0.5 tabular-nums">02</span>
                    <span className="text-slate-300">
                      <strong className="text-white">Order POS &amp; Nota Markup</strong> — hitung panjang × lebar bahan otomatis &amp; simulasi harga cepat.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-mono text-xs text-cmyk-cyan font-bold mt-0.5 tabular-nums">03</span>
                    <span className="text-slate-300">
                      <strong className="text-white">Alur Produksi &amp; Status Order</strong> — atur antrean cetak, proses mesin, gudang siap ambil, hingga terkirim.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-mono text-xs text-cmyk-cyan font-bold mt-0.5 tabular-nums">04</span>
                    <span className="text-slate-300">
                      <strong className="text-white">Pembayaran &amp; Kas Laci</strong> — kontrol kas awal, pembayaran tunai/QRIS, piutang jatuh tempo, dan setor dana.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-mono text-xs text-cmyk-cyan font-bold mt-0.5 tabular-nums">05</span>
                    <span className="text-slate-300">
                      <strong className="text-white">Laporan Keuangan &amp; Layout Otomatis</strong> — rekap laba rugi, stok, neraca, serta tata file roll lebih hemat.
                    </span>
                  </li>
                </ul>

                <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                  <span>Ingin lihat demo langsung bersama tim kami?</span>
                  <button
                    type="button"
                    onClick={() => scrollToSection("demo-developer")}
                    className="text-cmyk-cyan hover:text-white font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    Minta Demo Lengkap →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. GAMBARAN & TANGKAPAN LAYAR APLIKASI DIGITAL PRINTING */}
      <AppScreenshotsGallery />

      {/* 3. INTERACTIVE DIGITAL PRINTING FEATURE SHOWCASE */}
      <section id="fitur-aplikasi" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold text-cmyk-magenta tracking-wide mb-2">
              Tur Produk Interaktif
            </p>
            <h2 className="font-display font-black text-2xl sm:text-4xl text-slate-900 tracking-tight leading-tight [text-wrap:balance]">
              Coba Simulasi Alur Kerja Kasir &amp; Produksi di Bawah Ini
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              Pilih tiap modul untuk mencoba bagaimana pekerjaan kasir, admin order, operator mesin, dan pemilik usaha percetakan dijalankan secara terstruktur.
            </p>
          </div>

          {/* Interactive Module Switcher */}
          <div
            className="flex flex-wrap gap-2 p-1.5 bg-slate-100 rounded-xl mb-8"
            role="tablist"
            aria-label="Modul Aplikasi Digital Printing"
          >
            {tabs.map((tab, idx) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 ${
                    isActive
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <LucideIcon
                    name={tab.icon}
                    size={16}
                    className={isActive ? "text-cmyk-magenta" : "text-slate-400"}
                  />
                  <span>
                    0{idx + 1}. {tab.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Interactive Preview Window */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden shadow-sm">
            {/* Clean Mock Browser Bar */}
            <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="flex gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-200"></span>
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-200"></span>
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-200"></span>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {tabs.find((t) => t.id === activeTab)?.shortDesc}
                </span>
              </div>
              <span className="text-xs font-mono text-slate-400">
                Simulasi Interaktif Aplikasi Digital Printing
              </span>
            </div>

            {/* Active Tab Body */}
            <div className="p-6 sm:p-8">
              {/* TAB 1: DASHBOARD */}
              {activeTab === "dashboard" && (
                <div className="space-y-8">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                      <h3 className="font-display font-bold text-xl sm:text-2xl text-slate-900">
                        Dashboard Penjualan &amp; Produksi dalam Satu Pandangan
                      </h3>
                      <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                        Begitu membuka aplikasi, pemilik usaha langsung melihat pemasukan hari ini, jumlah transaksi, piutang pelanggan yang belum lunas, serta pengeluaran operasional toko.
                      </p>
                    </div>
                  </div>

                  {/* Clean KPI Strip */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Pemasukan Hari Ini</div>
                      <div className="mt-1.5 font-display font-bold text-2xl text-slate-900 font-mono tabular-nums">
                        Rp 3.480.000
                      </div>
                      <div className="mt-1 text-xs text-emerald-700 font-medium">
                        Tunai, QRIS &amp; Transfer
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Jumlah Transaksi</div>
                      <div className="mt-1.5 font-display font-bold text-2xl text-slate-900 font-mono tabular-nums">
                        24 Nota
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        32 item masuk produksi
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Piutang Aktif</div>
                      <div className="mt-1.5 font-display font-bold text-2xl text-slate-900 font-mono tabular-nums">
                        Rp 14.250.000
                      </div>
                      <div className="mt-1 text-xs text-amber-700 font-medium">
                        Terpantau tanggal jatuh tempo
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Pengeluaran Hari Ini</div>
                      <div className="mt-1.5 font-display font-bold text-2xl text-slate-900 font-mono tabular-nums">
                        Rp 1.150.000
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        Belanja bahan &amp; operasional
                      </div>
                    </div>
                  </div>

                  {/* Clean Activity Table */}
                  <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 font-medium">
                          <th className="py-3 px-4">No. Nota</th>
                          <th className="py-3 px-4">Pelanggan Toko</th>
                          <th className="py-3 px-4">Deskripsi Order</th>
                          <th className="py-3 px-4">Sumber Dana</th>
                          <th className="py-3 px-4 text-right">Pembayaran</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="py-3 px-4 font-mono tabular-nums text-slate-600">INV-10425</td>
                          <td className="py-3 px-4 font-semibold text-slate-900">Toko Kopi Nusantara</td>
                          <td className="py-3 px-4 text-slate-600">Stiker Vinyl A3+ (12 Lbr)</td>
                          <td className="py-3 px-4 font-medium text-sky-700">QRIS</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                            Rp 150.000
                          </td>
                        </tr>
                        <tr>
                          <td className="py-3 px-4 font-mono tabular-nums text-slate-600">INV-10424</td>
                          <td className="py-3 px-4 font-semibold text-slate-900">Warung Mbak Rini</td>
                          <td className="py-3 px-4 text-slate-600">Banner Flexi 280gr (3 × 1 m)</td>
                          <td className="py-3 px-4 font-medium text-emerald-700">Tunai</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                            Rp 75.000
                          </td>
                        </tr>
                        <tr>
                          <td className="py-3 px-4 font-mono tabular-nums text-slate-600">INV-10423</td>
                          <td className="py-3 px-4 font-semibold text-slate-900">Panitia Wisuda 2026</td>
                          <td className="py-3 px-4 text-slate-600">Backdrop Korea 440gr (5 × 3 m)</td>
                          <td className="py-3 px-4 font-medium text-violet-700">Transfer Bank</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-emerald-700">
                            Rp 450.000
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 2: ORDER POS (INTERACTIVE CALCULATOR) */}
              {activeTab === "alur-order" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  <div className="lg:col-span-6 space-y-5">
                    <div>
                      <h3 className="font-display font-bold text-xl sm:text-2xl text-slate-900">
                        Order POS Kasir: Pilih Bahan, Isi Panjang × Lebar, Nota Siap Cetak
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600">
                        Kasir cukup memilih bahan dan mengisi ukuran meteran. Sistem langsung menghitung total tagihan pelanggan beserta opsi Simulasi Harga dan Nota Markup.
                      </p>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-2">
                          1. Pilih Bahan Cetakan
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {MATERIALS.map((mat) => (
                            <button
                              key={mat.id}
                              type="button"
                              onClick={() => setSelectedMaterialId(mat.id)}
                              className={`p-3 rounded-lg border text-left transition-colors ${
                                selectedMaterialId === mat.id
                                  ? "border-cmyk-magenta bg-rose-50/40 text-slate-900"
                                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                              }`}
                            >
                              <div className="text-xs font-bold leading-snug">{mat.name}</div>
                              <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-1">
                                {formatRupiah(mat.pricePerSqm)}/m²
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label htmlFor="sim-length" className="block text-xs font-semibold text-slate-700 mb-1">
                            Panjang (m)
                          </label>
                          <input
                            id="sim-length"
                            type="number"
                            step="0.1"
                            min={0.1}
                            max={50}
                            value={lengthM}
                            onChange={(e) => setLengthM(Math.max(0.1, Number(e.target.value) || 0.1))}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-cmyk-magenta"
                          />
                        </div>
                        <div>
                          <label htmlFor="sim-width" className="block text-xs font-semibold text-slate-700 mb-1">
                            Lebar (m)
                          </label>
                          <input
                            id="sim-width"
                            type="number"
                            step="0.1"
                            min={0.1}
                            max={50}
                            value={widthM}
                            onChange={(e) => setWidthM(Math.max(0.1, Number(e.target.value) || 0.1))}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-cmyk-magenta"
                          />
                        </div>
                        <div>
                          <label htmlFor="sim-qty" className="block text-xs font-semibold text-slate-700 mb-1">
                            Qty (pcs)
                          </label>
                          <input
                            id="sim-qty"
                            type="number"
                            min={1}
                            max={500}
                            value={qty}
                            onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
                            className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-cmyk-magenta"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Output Summary */}
                  <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-6 space-y-5">
                    <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                      <div>
                        <div className="text-xs text-slate-500">Ringkasan Nota Order Pelanggan</div>
                        <div className="font-display font-bold text-lg text-slate-900 mt-0.5">
                          {selectedMaterial.name}
                        </div>
                      </div>
                      <LucideIcon name="Receipt" size={22} className="text-cmyk-magenta" />
                    </div>

                    <div className="space-y-2.5 text-sm">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Dimensi per pcs</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {lengthM} × {widthM} m ({areaSqm.toFixed(2)} m²)
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Harga Jual Toko</span>
                        <span className="font-mono tabular-nums text-slate-900">
                          {formatRupiah(selectedMaterial.pricePerSqm)} / m²
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Finishing</span>
                        <span className="text-slate-700">{selectedMaterial.finishNote}</span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-baseline justify-between">
                      <span className="text-sm font-semibold text-slate-700">Estimasi Total Nota</span>
                      <span className="font-display font-black text-2xl sm:text-3xl text-cmyk-magenta font-mono tabular-nums">
                        {formatRupiah(estimatedSubtotal)}
                      </span>
                    </div>

                    <div className="p-3.5 rounded-lg bg-slate-50 text-xs text-slate-600 space-y-1">
                      <div className="font-semibold text-slate-800">Tersedia di Modul Order Kasir:</div>
                      <div>Multi-item dalam 1 nota · Simulasi Harga · Nota Markup · Pencatatan Piutang Pelanggan.</div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: ALUR PRODUKSI */}
              {activeTab === "alur-produksi" && (
                <div className="space-y-6">
                  <div>
                    <h3 className="font-display font-bold text-xl sm:text-2xl text-slate-900">
                      Alur Produksi &amp; Status Order Workshop yang Terkendali
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                      Setiap nota berpindah tahap dari Antrian Cetak, Proses Cetak, Gudang (Siap Ambil), hingga Delivered. Kasir dan operator produksi selalu sinkron tanpa miskomunikasi.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      {
                        stage: "01. Antrian Cetak",
                        note: "Order baru dari meja kasir",
                        jobs: [
                          { code: "INV-10427", item: "Banner Flexi 3×1m", owner: "Warung Mbak Rini" },
                          { code: "INV-10428", item: "Spanduk 3×1.5m (2 pcs)", owner: "Klinik Sehat Mandiri" },
                        ],
                      },
                      {
                        stage: "02. Proses Cetak",
                        note: "Sedang berjalan di mesin",
                        jobs: [
                          { code: "INV-10426", item: "Backdrop Korea 5×3m", owner: "Panitia Wisuda 2026" },
                          { code: "INV-10425", item: "Flexi 2.5×1m (2 pcs)", owner: "Toko Kopi Nusantara" },
                        ],
                      },
                      {
                        stage: "03. Gudang (Siap Ambil)",
                        note: "Selesai cetak & finishing",
                        jobs: [
                          { code: "INV-10421", item: "Neon Box 1.8×0.8m", owner: "CV Berkah Abadi" },
                          { code: "INV-10422", item: "X-Banner Albatros 3 pcs", owner: "Studio Kreatif Jaya" },
                        ],
                      },
                      {
                        stage: "04. Delivered (Terkirim)",
                        note: "Sudah diambil / dikirim",
                        jobs: [
                          { code: "INV-10415", item: "Stiker Vinyl A3+ 40 lbr", owner: "Toko Roti Sederhana" },
                          { code: "INV-10412", item: "Spanduk Toko 4×1m", owner: "Apotek Sejahtera" },
                        ],
                      },
                    ].map((col, idx) => (
                      <div key={idx} className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                        <div className="pb-3 border-b border-slate-100">
                          <div className="font-display font-bold text-sm text-slate-900">{col.stage}</div>
                          <div className="text-xs text-slate-500 mt-0.5">{col.note}</div>
                        </div>
                        <div className="space-y-2.5">
                          {col.jobs.map((job) => (
                            <div key={job.code} className="p-3 rounded-lg bg-slate-50 space-y-1">
                              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 tabular-nums">
                                <span>{job.code}</span>
                                <span className="truncate ml-2">{job.owner}</span>
                              </div>
                              <div className="text-xs font-semibold text-slate-900">{job.item}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: PEMBAYARAN & KAS LACI */}
              {activeTab === "pembayaran-kas" && (
                <div className="space-y-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="font-display font-bold text-xl sm:text-2xl text-slate-900">
                        Kontrol Pembayaran, Piutang Nota, dan Kas Laci Kasir
                      </h3>
                      <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                        Pantau saldo laci kasir dari Kas Awal hingga Kas Akhir, kelola jatuh tempo piutang pelanggan, dan catat setoran dana ke owner tanpa selisih.
                      </p>
                    </div>

                    <div className="inline-flex p-1 bg-slate-200/70 rounded-lg self-start shrink-0">
                      {[
                        { id: "unpaid", label: "Belum Lunas" },
                        { id: "paid", label: "Sudah Lunas" },
                        { id: "all", label: "Semua Nota" },
                      ].map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setPaymentFilter(f.id as "all" | "unpaid" | "paid")}
                          className={`px-3 py-1.5 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                            paymentFilter === f.id
                              ? "bg-white text-slate-900 shadow-xs"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Cash Drawer 5-card Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Kas Awal Periode</div>
                      <div className="mt-1 font-mono tabular-nums font-bold text-base text-slate-900">
                        Rp 1.500.000
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Pembayaran Hari Ini</div>
                      <div className="mt-1 font-mono tabular-nums font-bold text-base text-emerald-700">
                        Rp 3.480.000
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Piutang Hari Ini</div>
                      <div className="mt-1 font-mono tabular-nums font-bold text-base text-amber-700">
                        Rp 1.850.000
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-slate-200 p-4">
                      <div className="text-xs text-slate-500">Pengeluaran Laci</div>
                      <div className="mt-1 font-mono tabular-nums font-bold text-base text-rose-700">
                        Rp 350.000
                      </div>
                    </div>
                    <div className="bg-slate-900 text-white rounded-xl p-4 col-span-2 sm:col-span-1">
                      <div className="text-xs text-slate-300">Kas Akhir (Laci)</div>
                      <div className="mt-1 font-mono tabular-nums font-bold text-base text-cmyk-cyan">
                        Rp 4.630.000
                      </div>
                    </div>
                  </div>

                  {/* Interactive Filterable Table */}
                  <div className="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 font-medium">
                          <th className="py-3 px-4">No. Nota</th>
                          <th className="py-3 px-4">Pelanggan</th>
                          <th className="py-3 px-4">Status Produksi</th>
                          <th className="py-3 px-4">Jatuh Tempo</th>
                          <th className="py-3 px-4 text-right">Total Tagihan</th>
                          <th className="py-3 px-4 text-right">Status Bayar</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredPayments.map((row) => (
                          <tr key={row.nota}>
                            <td className="py-3 px-4 font-mono tabular-nums text-slate-700 font-semibold">
                              {row.nota}
                            </td>
                            <td className="py-3 px-4 font-semibold text-slate-900">{row.customer}</td>
                            <td className="py-3 px-4 text-slate-600">{row.prodStatus}</td>
                            <td className="py-3 px-4 font-mono tabular-nums text-slate-500">{row.dueDate}</td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                              {formatRupiah(row.amount)}
                            </td>
                            <td className="py-3 px-4 text-right font-semibold">
                              {row.paid ? (
                                <span className="text-emerald-700">Lunas</span>
                              ) : (
                                <span className="text-amber-700">Belum Lunas</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 5: LAYOUT OTOMATIS (INTERACTIVE NESTING) */}
              {activeTab === "layout-otomatis" && (
                <div className="space-y-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="font-display font-bold text-xl sm:text-2xl text-slate-900">
                        Layout Otomatis: Susun File Cetak Rapat untuk Menghemat Roll Bahan
                      </h3>
                      <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                        Beberapa file pesanan pelanggan dengan ukuran berbeda ditata otomatis ke dalam lebar roll media{" "}
                        <span className="font-mono tabular-nums font-semibold">320 cm</span> agar bahan toko lebih hemat dan operator tinggal klik cetak.
                      </p>
                    </div>

                    <div className="inline-flex p-1 bg-slate-200/70 rounded-lg self-start shrink-0">
                      <button
                        type="button"
                        onClick={() => setAutoNested(false)}
                        className={`px-3.5 py-2 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                          !autoNested ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                        }`}
                      >
                        Susunan Manual
                      </button>
                      <button
                        type="button"
                        onClick={() => setAutoNested(true)}
                        className={`px-3.5 py-2 rounded-md text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                          autoNested ? "bg-slate-900 text-white shadow-xs" : "text-slate-600"
                        }`}
                      >
                        Layout Otomatis
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    {/* Roll Canvas */}
                    <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-5">
                      <div className="flex items-center justify-between text-xs text-slate-500 font-mono mb-3">
                        <span>Lebar Roll Bahan: 320 cm</span>
                        <span>
                          {autoNested
                            ? "Terpakai Efektif: 180 cm panjang roll"
                            : "Terpakai Boros: 290 cm panjang roll"}
                        </span>
                      </div>

                      {autoNested ? (
                        <div className="border border-dashed border-slate-300 rounded-lg p-3 bg-slate-50 grid grid-cols-12 gap-2">
                          <div className="col-span-6 h-24 rounded bg-cyan-100 border border-cyan-300 p-2.5 flex flex-col justify-between">
                            <span className="text-[11px] font-bold text-slate-900">Order #1 · 150×100 cm</span>
                            <span className="text-[11px] font-mono text-slate-600">Banner Toko Kopi</span>
                          </div>
                          <div className="col-span-4 h-24 rounded bg-rose-100 border border-rose-300 p-2.5 flex flex-col justify-between">
                            <span className="text-[11px] font-bold text-slate-900">Order #2 · 100×100 cm</span>
                            <span className="text-[11px] font-mono text-slate-600">Promo UMKM</span>
                          </div>
                          <div className="col-span-2 h-24 rounded bg-amber-100 border border-amber-300 p-2.5 flex flex-col justify-between">
                            <span className="text-[11px] font-bold text-slate-900">60×100</span>
                            <span className="text-[10px] font-mono text-slate-600">Diputar 90°</span>
                          </div>
                          <div className="col-span-5 h-16 rounded bg-emerald-100 border border-emerald-300 p-2.5 flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-900">Order #4 · 140×70 cm</span>
                            <span className="text-[11px] font-mono text-slate-600">Spanduk Ruko</span>
                          </div>
                          <div className="col-span-7 h-16 rounded bg-indigo-100 border border-indigo-300 p-2.5 flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-900">Order #5 · 175×70 cm</span>
                            <span className="text-[11px] font-mono text-slate-600">Backdrop Acara</span>
                          </div>
                        </div>
                      ) : (
                        <div className="border border-dashed border-slate-300 rounded-lg p-3 bg-slate-50 space-y-2">
                          <div className="w-1/2 h-14 rounded bg-cyan-100 border border-cyan-300 p-2 flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-900">Order #1 · 150×100 cm</span>
                            <span className="text-[10px] text-rose-700 font-medium">Sisa kosong terbuang</span>
                          </div>
                          <div className="w-1/3 h-14 rounded bg-rose-100 border border-rose-300 p-2 flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-900">Order #2 · 100×100</span>
                          </div>
                          <div className="w-1/4 h-12 rounded bg-amber-100 border border-amber-300 p-2 flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-900">Order #3 · 60×100</span>
                          </div>
                          <div className="w-3/5 h-12 rounded bg-indigo-100 border border-indigo-300 p-2 flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-900">Order #4 &amp; #5 tercecer</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Efficiency Result */}
                    <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                      <div className="text-xs text-slate-500">Efisiensi Pemakaian Bahan</div>
                      <div className="font-display font-black text-3xl font-mono tabular-nums text-slate-900">
                        {autoNested ? "94%" : "68%"}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {autoNested
                          ? "Sistem otomatis memutar & merapatkan 5 order berbeda ukuran dalam 1 file siap cetak, menghemat bahan roll hingga 26%."
                          : "Tanpa layout otomatis, banyak ruang kosong di pinggir roll yang terbuang menjadi potongan sisa."}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4. EDUKASI PENGGUNA + PRIVACY POLICY & TERMS -> TOMBOL DAFTAR SEKARANG */}
      <section id="gabung-aplikasi" className="py-20 bg-slate-50 border-y border-slate-200/80">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold text-cmyk-magenta tracking-wide mb-2">
              Panduan Sebelum Menggunakan Aplikasi
            </p>
            <h2 className="font-display font-black text-2xl sm:text-4xl text-slate-900 tracking-tight leading-tight [text-wrap:balance]">
              Siap Merapikan Operasional Usaha Digital Printing Anda?
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600">
              Aplikasi ini dibuat dari kebutuhan nyata di lapangan percetakan. Berikut hal penting yang perlu Anda ketahui sebelum mendaftarkan akun usaha Anda.
            </p>
          </div>

          {/* 3-Point Education Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-900 flex items-center justify-center">
                <LucideIcon name="Calculator" size={20} />
              </div>
              <h3 className="font-display font-bold text-base text-slate-900">
                01. POS Khusus Hitung Meteran
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Berbeda dengan aplikasi kasir toko biasa, sistem ini langsung menghitung panjang × lebar (m²), pilihan bahan, finishing, simulasi harga, hingga nota markup.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-900 flex items-center justify-center">
                <LucideIcon name="Lock" size={20} />
              </div>
              <h3 className="font-display font-bold text-base text-slate-900">
                02. Data Toko &amp; Pelanggan Aman
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Seluruh database pelanggan toko Anda, daftar harga bahan, catatan kas laci, dan laporan omzet disimpan terpisah khusus untuk akun usaha Anda sendiri.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-900 flex items-center justify-center">
                <LucideIcon name="ShieldCheck" size={20} />
              </div>
              <h3 className="font-display font-bold text-base text-slate-900">
                03. Kendali Kasir hingga Owner
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Admin menerima order, operator memantau antrean cetak &amp; finishing, kasir mengontrol kas laci dan piutang, serta owner langsung melihat laporan laba rugi.
              </p>
            </div>
          </div>

          {/* Legal Consent + Register CTA Box */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="space-y-4 max-w-2xl">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <LucideIcon name="FileText" size={15} className="text-cmyk-magenta" />
                  <span>Persetujuan Kebijakan &amp; Ketentuan Penggunaan</span>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Sebelum melanjutkan ke halaman pendaftaran akun Aplikasi Digital Printing, silakan baca dokumen resmi kami terlebih dahulu:
                </p>

                <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm font-semibold">
                  <button
                    type="button"
                    onClick={() => onNavigate("privacy")}
                    className="inline-flex items-center gap-1.5 text-slate-900 hover:text-cmyk-magenta underline underline-offset-4 transition-colors"
                  >
                    <LucideIcon name="BookOpen" size={15} />
                    <span>Baca Kebijakan Privasi (Privacy Policy)</span>
                  </button>
                  <span className="text-slate-300" aria-hidden="true">|</span>
                  <button
                    type="button"
                    onClick={() => onNavigate("terms")}
                    className="inline-flex items-center gap-1.5 text-slate-900 hover:text-cmyk-magenta underline underline-offset-4 transition-colors"
                  >
                    <LucideIcon name="FileText" size={15} />
                    <span>Baca Syarat &amp; Ketentuan (Terms of Service)</span>
                  </button>
                </div>

                <label className="flex items-start gap-3 pt-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agreedToLegal}
                    onChange={(e) => {
                      setAgreedToLegal(e.target.checked);
                      if (e.target.checked) setLegalWarning(false);
                    }}
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 text-cmyk-magenta focus:ring-cmyk-magenta"
                  />
                  <span className="text-xs sm:text-sm text-slate-700 leading-snug">
                    Saya sudah membaca dan menyetujui <strong>Kebijakan Privasi</strong> serta <strong>Syarat &amp; Ketentuan</strong> Penggunaan Aplikasi Digital Printing.
                  </span>
                </label>

                {legalWarning && (
                  <div className="flex items-center gap-2 text-xs text-rose-700 font-medium pt-1" role="alert">
                    <LucideIcon name="AlertCircle" size={15} />
                    <span>Silakan centang persetujuan di atas terlebih dahulu sebelum menekan Daftar Sekarang.</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
                <a
                  href={APP_REGISTER_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleRegisterClick}
                  className={`inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl text-sm font-bold text-white transition-all whitespace-nowrap shrink-0 shadow-md ${
                    agreedToLegal
                      ? "bg-cmyk-magenta hover:bg-cmyk-magenta-hover hover:-translate-y-0.5"
                      : "bg-slate-400 hover:bg-slate-500"
                  }`}
                  id="aplikasi-btn-daftar"
                >
                  <LucideIcon name="UserPlus" size={18} />
                  <span>Daftar Sekarang</span>
                </a>

                <a
                  href={APP_LOGIN_URL}
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl text-xs sm:text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
                  id="aplikasi-btn-login"
                >
                  <LucideIcon name="LogIn" size={16} />
                  <span>Sudah Punya Akun? Login</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. FORM KHUSUS MENUJU WA DEVELOPER (082247770012) */}
      <section id="demo-developer" className="py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-10 lg:p-12 border border-slate-800 shadow-xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Left Explanation */}
              <div className="lg:col-span-5 space-y-5">
                <p className="text-xs font-semibold text-cmyk-cyan tracking-wide">
                  Solusi Aplikasi Digital Printing Lengkap
                </p>
                <h2 className="font-display font-black text-2xl sm:text-3xl text-white leading-tight [text-wrap:balance]">
                  Ingin Menggunakan Aplikasi Digital Printing Lengkap Seperti Ini di Usaha Anda?
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Jika Anda pemilik usaha percetakan dan ingin memakai sistem operasional digital printing lengkap (Dashboard, Order POS, Status Produksi, Pembayaran &amp; Kas Laci, Stok, Absensi, hingga Laporan Laba Rugi &amp; Layout Otomatis), isi form di samping untuk langsung meminta demo kepada developer via WhatsApp.
                </p>

                <div className="pt-4 border-t border-slate-800 space-y-2 text-xs text-slate-400">
                  <div className="flex items-center gap-2">
                    <LucideIcon name="Phone" size={14} className="text-emerald-400" />
                    <span>WhatsApp Developer: 0822-4777-0012</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <LucideIcon name="CheckCircle" size={14} className="text-cmyk-cyan" />
                    <span>Bisa request demo sistem langsung &amp; konsultasi kebutuhan toko</span>
                  </div>
                </div>
              </div>

              {/* Right Interactive WA Lead Form */}
              <div className="lg:col-span-7 bg-white text-slate-900 rounded-2xl p-6 sm:p-8">
                <form onSubmit={handleDemoSubmit} noValidate className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="dev-name" className="block text-xs font-bold text-slate-700 mb-1.5">
                        Nama Lengkap <span className="text-cmyk-magenta">*</span>
                      </label>
                      <input
                        id="dev-name"
                        type="text"
                        required
                        maxLength={60}
                        value={devName}
                        onChange={(e) => {
                          setDevName(e.target.value);
                          if (formError) setFormError("");
                        }}
                        placeholder="Contoh: Budi"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cmyk-magenta"
                      />
                    </div>

                    <div>
                      <label htmlFor="dev-city" className="block text-xs font-bold text-slate-700 mb-1.5">
                        Kota Asal <span className="text-cmyk-magenta">*</span>
                      </label>
                      <input
                        id="dev-city"
                        type="text"
                        required
                        maxLength={60}
                        value={devCity}
                        onChange={(e) => {
                          setDevCity(e.target.value);
                          if (formError) setFormError("");
                        }}
                        placeholder="Contoh: Bekasi"
                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cmyk-magenta"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="dev-business" className="block text-xs font-bold text-slate-700 mb-1.5">
                      Nama Percetakan / Usaha <span className="text-slate-400 font-normal">(opsional)</span>
                    </label>
                    <input
                      id="dev-business"
                      type="text"
                      maxLength={80}
                      value={devBusiness}
                      onChange={(e) => setDevBusiness(e.target.value)}
                      placeholder="Contoh: Maju Jaya Printing"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cmyk-magenta"
                    />
                  </div>

                  {/* Live Message Preview */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="text-[11px] font-semibold text-slate-500">
                      Pratinjau Pesan WhatsApp ke Developer:
                    </div>
                    <p className="text-xs text-slate-700 italic leading-relaxed">
                      &ldquo;{previewWaMessage}&rdquo;
                    </p>
                  </div>

                  {formError && (
                    <div className="flex items-center gap-2 text-xs text-rose-700 font-medium" role="alert">
                      <LucideIcon name="AlertCircle" size={15} />
                      <span>{formError}</span>
                    </div>
                  )}

                  {formSent && lastWaUrl && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-700 font-medium bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2.5">
                      <div className="flex items-center gap-2">
                        <LucideIcon name="CheckCircle" size={15} className="shrink-0" />
                        <span>Tab WhatsApp developer telah dibuka.</span>
                      </div>
                      <a
                        href={lastWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline font-bold text-emerald-800 hover:text-emerald-950"
                      >
                        Buka Chat WhatsApp →
                      </a>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors shadow-sm"
                    id="btn-submit-demo-wa"
                  >
                    <LucideIcon name="Send" size={16} />
                    <span>Kirim Request Demo via WhatsApp Developer</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
