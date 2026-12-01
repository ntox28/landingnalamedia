import { useState, useEffect, type ReactNode } from "react";
import LucideIcon from "./LucideIcon";

type ScreenId = "dashboard" | "order" | "produksi" | "pembayaran" | "laporan";

interface ScreenMeta {
  id: ScreenId;
  code: string;
  title: string;
  subtitle: string;
  highlight: string;
  sidebarLabel: string;
  pageTitle: string;
}

const SCREENS: ScreenMeta[] = [
  {
    id: "dashboard",
    code: "01",
    title: "Dashboard",
    subtitle: "Ringkasan pemasukan harian, piutang aktif, grafik 30 hari, dan arus kas.",
    highlight: "Pantau kesehatan keuangan & transaksi toko dalam satu pandangan",
    sidebarLabel: "Dashboard",
    pageTitle: "Dashboard",
  },
  {
    id: "order",
    code: "02",
    title: "Order",
    subtitle: "Input order meteran/pcs, simulasi harga, nota markup, hingga antrean hari ini.",
    highlight: "Hitung panjang × lebar bahan otomatis & kirim langsung ke antrean mesin",
    sidebarLabel: "Order",
    pageTitle: "Order",
  },
  {
    id: "produksi",
    code: "03",
    title: "Alur Produksi",
    subtitle: "Kelola Antrian Cetak, Proses Cetak, Gudang Siap Ambil, dan Pengiriman.",
    highlight: "Operator tinggal klik Selesai agar kasir tahu pesanan siap diambil",
    sidebarLabel: "Produksi / Status Order",
    pageTitle: "Produksi / Status Order",
  },
  {
    id: "pembayaran",
    code: "04",
    title: "Pembayaran",
    subtitle: "Kontrol kas laci harian, pelunasan nota, jatuh tempo piutang, dan setor dana.",
    highlight: "Rekap kas awal, pembayaran masuk, hingga kas akhir laci tanpa selisih",
    sidebarLabel: "Pembayaran",
    pageTitle: "Pembayaran",
  },
  {
    id: "laporan",
    code: "05",
    title: "Laporan",
    subtitle: "Final rekapitulasi, laba rugi, penjualan per kategori, stok, dan neraca.",
    highlight: "Laporan keuangan menyeluruh & grafik kas masuk bulanan otomatis",
    sidebarLabel: "Laporan",
    pageTitle: "Laporan",
  },
];

const SIDEBAR_ITEMS = [
  { label: "Dashboard", icon: "Home" },
  { label: "Arus Kas", icon: "Globe" },
  { label: "Owner Dashboard", icon: "Briefcase" },
  { label: "Order", icon: "ShoppingCart" },
  { label: "Produksi / Status Order", icon: "Settings" },
  { label: "Layout Otomatis", icon: "LayoutGrid" },
  { label: "Pembayaran", icon: "CreditCard" },
  { label: "Pengeluaran", icon: "FileText" },
  { label: "Pembelian / Barang Masuk", icon: "Truck" },
  { label: "Stok / Inventori", icon: "Layers" },
  { label: "Absensi dan Gaji", icon: "Calendar" },
  { label: "Data Master", icon: "Database" },
  { label: "Laporan", icon: "BarChart3" },
  { label: "Manajemen Data", icon: "Table" },
  { label: "Pengaturan", icon: "Sliders" },
];

function AppShell({
  activeScreen,
  children,
}: {
  activeScreen: ScreenMeta;
  children: ReactNode;
}) {
  return (
    <div className="bg-slate-100 text-slate-900 grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
      {/* Left App Sidebar */}
      <aside className="hidden lg:flex lg:col-span-3 xl:col-span-2 bg-white border-r border-slate-200 flex-col justify-between p-3">
        <div className="space-y-3">
          {/* Store Brand & Slogan */}
          <div className="flex items-center gap-2.5 px-2 py-2 border-b border-slate-100">
            <div className="flex gap-0.5 shrink-0" aria-hidden="true">
              <span className="w-1.5 h-6 bg-cmyk-cyan rounded-xs"></span>
              <span className="w-1.5 h-6 bg-cmyk-magenta rounded-xs"></span>
              <span className="w-1.5 h-6 bg-cmyk-yellow rounded-xs"></span>
              <span className="w-1.5 h-6 bg-slate-900 rounded-xs"></span>
            </div>
            <div className="min-w-0">
              <div className="font-display font-black text-sm text-slate-900 leading-none truncate">
                Usaha Anda
              </div>
              <div className="text-[10px] text-slate-500 mt-1 leading-none truncate">
                Slogan Anda
              </div>
            </div>
          </div>

          {/* Menu List */}
          <nav className="space-y-0.5" aria-hidden="true">
            {SIDEBAR_ITEMS.map((item) => {
              const isCurrent = item.label === activeScreen.sidebarLabel;
              return (
                <div
                  key={item.label}
                  className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                    isCurrent
                      ? "bg-cmyk-magenta text-white font-semibold shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  <LucideIcon
                    name={item.icon}
                    size={13}
                    className={isCurrent ? "text-white shrink-0" : "text-slate-400 shrink-0"}
                  />
                  <span className="truncate">{item.label}</span>
                </div>
              );
            })}
          </nav>
        </div>

        {/* Bottom Logged-in User Box */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2.5 px-2">
          <div className="w-7 h-7 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 shrink-0">
            <LucideIcon name="User" size={14} />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-slate-800 truncate">Admin</div>
            <div className="text-[10px] text-rose-600 font-medium">Keluar</div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="lg:col-span-9 xl:col-span-10 flex flex-col min-w-0">
        {/* Top App Bar */}
        <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <LucideIcon name="Menu" size={16} className="text-slate-500 shrink-0" />
            <div className="flex items-center gap-2 min-w-0">
              <span className="lg:hidden font-display font-black text-xs text-cmyk-magenta shrink-0">
                Usaha Anda ·
              </span>
              <span className="font-display font-bold text-sm sm:text-base text-slate-900 truncate">
                {activeScreen.pageTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center justify-between gap-4 px-3 py-1.5 rounded-full border border-slate-200 bg-slate-50 text-[11px] text-slate-400 w-52">
              <span>Cari nota, pelanggan...</span>
              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-500">
                Ctrl+K
              </span>
            </div>
            <LucideIcon name="Bell" size={15} className="text-slate-500" />
            <LucideIcon name="User" size={15} className="text-slate-500" />
          </div>
        </div>

        {/* Viewport Body */}
        <div className="p-4 sm:p-5 space-y-4 flex-1">{children}</div>
      </div>
    </div>
  );
}

function DashboardScreen() {
  return (
    <div className="space-y-4">
      {/* Sub Tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200 text-xs font-semibold">
        <span className="pb-2 border-b-2 border-cmyk-magenta text-cmyk-magenta">
          Dasbor Penjualan
        </span>
        <span className="pb-2 text-slate-500">Dasbor Produksi</span>
      </div>

      {/* 4 Vibrant KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          {
            label: "Pemasukan Hari Ini",
            value: "Rp 3.480.000",
            icon: "Globe",
            bg: "bg-sky-500",
          },
          {
            label: "Jumlah Transaksi",
            value: "24",
            icon: "ShoppingCart",
            bg: "bg-violet-500",
          },
          {
            label: "Piutang Aktif",
            value: "Rp 14.250.000",
            icon: "Users",
            bg: "bg-amber-500",
          },
          {
            label: "Pengeluaran Hari Ini",
            value: "Rp 1.150.000",
            icon: "FileText",
            bg: "bg-rose-500",
          },
        ].map((card) => (
          <div
            key={card.label}
            className={`${card.bg} text-white rounded-xl p-4 flex items-center justify-between gap-2 shadow-xs`}
          >
            <div className="min-w-0">
              <div className="text-[11px] text-white/90 font-medium truncate">{card.label}</div>
              <div className="mt-1 font-display font-black text-base sm:text-lg font-mono tabular-nums truncate">
                {card.value}
              </div>
            </div>
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <LucideIcon name={card.icon} size={15} className="text-white" />
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* 30-Day Sales Area Chart */}
        <div className="xl:col-span-8 bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="text-xs font-bold text-slate-800">Grafik Penjualan (30 Hari Terakhir)</div>
          <div className="w-full h-44 relative">
            <svg viewBox="0 0 600 170" className="w-full h-full overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id="salesPinkGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E20074" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#E20074" stopOpacity="0.03" />
                </linearGradient>
              </defs>
              {/* Grid lines */}
              {[20, 55, 90, 125, 150].map((y, idx) => (
                <g key={y}>
                  <line x1="38" y1={y} x2="590" y2={y} stroke="#e2e8f0" strokeWidth="1" />
                  <text x="0" y={y + 4} fontSize="9" fill="#94a3b8" fontFamily="monospace">
                    {["Rp 8 Jt", "Rp 6 Jt", "Rp 4 Jt", "Rp 2 Jt", "Rp 0 Jt"][idx]}
                  </text>
                </g>
              ))}
              {/* Smooth Area */}
              <path
                d="M 42 75 C 70 115, 90 105, 115 80 C 140 55, 165 110, 195 140 C 225 140, 240 45, 270 50 C 300 55, 320 95, 350 72 C 380 48, 405 115, 435 135 C 465 135, 485 60, 515 65 C 545 70, 565 118, 588 95 L 588 150 L 42 150 Z"
                fill="url(#salesPinkGrad)"
              />
              <path
                d="M 42 75 C 70 115, 90 105, 115 80 C 140 55, 165 110, 195 140 C 225 140, 240 45, 270 50 C 300 55, 320 95, 350 72 C 380 48, 405 115, 435 135 C 465 135, 485 60, 515 65 C 545 70, 565 118, 588 95"
                fill="none"
                stroke="#E20074"
                strokeWidth="2.2"
              />
              {/* X-axis dates */}
              {["03/11", "07/11", "11/11", "15/11", "19/11", "23/11", "27/11", "01/12"].map((d, i) => (
                <text
                  key={d}
                  x={48 + i * 74}
                  y="165"
                  fontSize="9"
                  fill="#64748b"
                  fontFamily="monospace"
                >
                  {d}
                </text>
              ))}
            </svg>
          </div>
        </div>

        {/* Daily Cash Flow Pie Chart */}
        <div className="xl:col-span-4 bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
            <LucideIcon name="PieChart" size={14} className="text-cmyk-magenta" />
            <span>Arus Keuangan Hari Ini</span>
          </div>
          <div className="flex flex-col items-center justify-center py-2">
            <svg viewBox="0 0 140 140" className="w-28 h-28" aria-hidden="true">
              <circle cx="70" cy="70" r="54" fill="#ef4444" />
              <path d="M70,70 L70,16 A54,54 0 0,1 122,82 Z" fill="#10b981" />
              <path d="M70,70 L122,82 A54,54 0 0,1 85,122 Z" fill="#3b82f6" />
              <path d="M70,70 L42,24 A54,54 0 0,1 70,16 Z" fill="#f97316" />
            </svg>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[10px]">
            <span className="text-emerald-600 font-semibold">● Dibayar (42%)</span>
            <span className="text-orange-600 font-semibold">● Piutang (24%)</span>
            <span className="text-blue-600 font-semibold">● Total Pendapatan (18%)</span>
            <span className="text-rose-600 font-semibold">● Pengeluaran (16%)</span>
          </div>
        </div>
      </div>

      {/* Bottom Payment Activity Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-100 text-xs font-bold text-slate-800">
          Aktivitas Pembayaran Terbaru Hari Ini
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[11px]">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500">
                <th className="py-2 px-3 font-medium">Tanggal</th>
                <th className="py-2 px-3 font-medium">No. Nota</th>
                <th className="py-2 px-3 font-medium">Pelanggan</th>
                <th className="py-2 px-3 font-medium">Deskripsi</th>
                <th className="py-2 px-3 font-medium">Sumber Dana</th>
                <th className="py-2 px-3 font-medium text-right">Jumlah Pembayaran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-2 px-3 font-mono tabular-nums text-slate-500">1/12/2026</td>
                <td className="py-2 px-3 font-mono tabular-nums font-bold text-slate-800">INV-10425</td>
                <td className="py-2 px-3 text-slate-700">Toko Kopi Nusantara</td>
                <td className="py-2 px-3 text-slate-600">Stiker Vinyl A3+ · 12 Lbr</td>
                <td className="py-2 px-3 text-slate-700">QRIS</td>
                <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-emerald-600">
                  Rp 150.000
                </td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-mono tabular-nums text-slate-500">1/12/2026</td>
                <td className="py-2 px-3 font-mono tabular-nums font-bold text-slate-800">INV-10424</td>
                <td className="py-2 px-3 text-slate-700">Warung Mbak Rini</td>
                <td className="py-2 px-3 text-slate-600">Banner Flexi 280gr · 3×1m · 1 Pcs</td>
                <td className="py-2 px-3 text-slate-700">Tunai</td>
                <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-emerald-600">
                  Rp 75.000
                </td>
              </tr>
              <tr>
                <td className="py-2 px-3 font-mono tabular-nums text-slate-500">1/12/2026</td>
                <td className="py-2 px-3 font-mono tabular-nums font-bold text-slate-800">INV-10423</td>
                <td className="py-2 px-3 text-slate-700">Panitia Wisuda 2026</td>
                <td className="py-2 px-3 text-slate-600">Backdrop Korea 440gr · 5×3m · 1 Pcs</td>
                <td className="py-2 px-3 text-slate-700">Transfer</td>
                <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-emerald-600">
                  Rp 450.000
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function OrderScreen() {
  return (
    <div className="space-y-4">
      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          { label: "Total Item Order Hari Ini", value: "32", icon: "ShoppingCart", bg: "bg-sky-500" },
          { label: "Item Perlu Proses", value: "6", icon: "Settings", bg: "bg-amber-500" },
          { label: "Item Selesai", value: "84", icon: "Package", bg: "bg-teal-500" },
          { label: "Item Terkirim Hari Ini", value: "12", icon: "Home", bg: "bg-rose-500" },
        ].map((card) => (
          <div
            key={card.label}
            className={`${card.bg} text-white rounded-xl p-3.5 flex items-center justify-between gap-2`}
          >
            <div>
              <div className="text-[11px] text-white/90">{card.label}</div>
              <div className="mt-1 font-display font-black text-xl font-mono tabular-nums">
                {card.value}
              </div>
            </div>
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <LucideIcon name={card.icon} size={15} />
            </div>
          </div>
        ))}
      </div>

      {/* 2-Column POS Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left: Tambah Order Baru */}
        <div className="xl:col-span-7 bg-white rounded-xl border border-slate-200 p-4 space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="font-display font-bold text-sm text-slate-900">Tambah Order Baru</span>
            <span className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700">
              Buat Baru
            </span>
          </div>

          {/* Sub Tabs */}
          <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg text-[11px]">
            <span className="px-2.5 py-1 rounded-md bg-white text-cmyk-magenta font-bold shadow-xs">
              Buat Order
            </span>
            <span className="px-2.5 py-1 text-slate-600 font-medium">Simulasi Harga</span>
            <span className="px-2.5 py-1 text-slate-600 font-medium">Nota Markup</span>
            <span className="px-2.5 py-1 text-slate-600 font-medium">Piutang Lama</span>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-[11px]">
            <div>
              <div className="text-slate-500 mb-1">No. Nota (Otomatis)</div>
              <div className="px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-200 font-mono tabular-nums font-semibold">
                INV-10428
              </div>
            </div>
            <div>
              <div className="text-slate-500 mb-1">Tanggal</div>
              <div className="px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono tabular-nums">
                01/12/2026
              </div>
            </div>
            <div>
              <div className="text-slate-500 mb-1">Pelanggan</div>
              <div className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 truncate">
                Klinik Sehat Mandiri
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2.5 text-[11px]">
            <div className="font-bold text-slate-800">Detail Pesanan #1</div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <div className="text-slate-500 mb-1">Bahan</div>
                <div className="px-2.5 py-1.5 rounded-lg border border-slate-200 font-medium">
                  Flexi Korea 440 Gram
                </div>
              </div>
              <div>
                <div className="text-slate-500 mb-1">Finishing</div>
                <div className="px-2.5 py-1.5 rounded-lg border border-slate-200 font-medium">
                  Lipat + Mata Ayam
                </div>
              </div>
            </div>

            <div>
              <div className="text-slate-500 mb-1">Deskripsi Pesanan</div>
              <div className="px-2.5 py-2 rounded-lg border border-slate-200 text-slate-700">
                Spanduk Layanan Cek Kesehatan 24 Jam
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <div className="text-slate-500 mb-1">Panjang (m)</div>
                <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-mono tabular-nums font-bold">
                  3
                </div>
              </div>
              <div>
                <div className="text-slate-500 mb-1">Lebar (m)</div>
                <div className="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 font-mono tabular-nums font-bold">
                  1.5
                </div>
              </div>
              <div>
                <div className="text-slate-500 mb-1">Qty</div>
                <div className="px-2.5 py-1.5 rounded-lg border border-slate-200 font-mono tabular-nums font-bold">
                  2
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <div>
              <div className="text-[10px] text-slate-500">Estimasi Total</div>
              <div className="font-display font-black text-base text-cmyk-magenta font-mono tabular-nums">
                Rp 288.000
              </div>
            </div>
            <span className="px-4 py-2 rounded-lg bg-cmyk-magenta text-white text-xs font-bold">
              Simpan Order
            </span>
          </div>
        </div>

        {/* Right: Order Hari Ini */}
        <div className="xl:col-span-5 bg-white rounded-xl border border-slate-200 p-4 space-y-3">
          <div className="font-display font-bold text-sm text-slate-900">Order Hari Ini</div>
          <div className="px-3 py-1.5 rounded-lg border border-slate-200 text-[11px] text-slate-400 flex items-center gap-2">
            <LucideIcon name="Search" size={12} />
            <span>Cari nota atau pelanggan...</span>
          </div>

          <div className="space-y-2.5">
            {[
              {
                name: "Toko Kopi Nusantara",
                nota: "INV-10425",
                items: [
                  "Promo Kopi Susu - Flexi 280gr - 2.5×1m - 2 Pcs",
                  "Label Botol - Stiker Vinyl A3+ - 12 Lbr",
                ],
              },
              {
                name: "Panitia Wisuda 2026",
                nota: "INV-10426",
                items: ["Backdrop Panggung - Korea 440gr - 5×3m - 1 Pcs"],
              },
              {
                name: "Warung Mbak Rini",
                nota: "INV-10427",
                items: ["Banner Menu - Flexi 280gr - 3×1m - 1 Pcs"],
              },
            ].map((ord) => (
              <div key={ord.nota} className="p-3 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-violet-700">{ord.name}</span>
                  <span className="font-mono tabular-nums text-[11px] text-slate-500">
                    {ord.nota}
                  </span>
                </div>
                <div className="text-[10px] font-semibold text-violet-600">Dalam Antrian</div>
                <div className="space-y-0.5 text-[11px] text-slate-600">
                  {ord.items.map((it) => (
                    <div key={it} className="truncate">
                      {it}
                    </div>
                  ))}
                </div>
                <div className="pt-1.5 flex items-center justify-end gap-2">
                  <span className="px-2.5 py-1 rounded-md bg-sky-600 text-white text-[10px] font-bold">
                    Proses Pesanan
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ProduksiScreen() {
  return (
    <div className="space-y-4">
      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          { label: "Antrian Cetak", value: "6 Item", icon: "ShoppingCart", bg: "bg-sky-500" },
          { label: "Proses Cetak", value: "5 Item", icon: "Settings", bg: "bg-amber-500" },
          { label: "Siap Ambil", value: "84 Item", icon: "Package", bg: "bg-teal-500" },
          { label: "Terkirim Hari Ini", value: "12 Nota", icon: "Home", bg: "bg-rose-500" },
        ].map((card) => (
          <div
            key={card.label}
            className={`${card.bg} text-white rounded-xl p-3.5 flex items-center justify-between gap-2`}
          >
            <div>
              <div className="text-[11px] text-white/90">{card.label}</div>
              <div className="mt-1 font-display font-black text-lg font-mono tabular-nums">
                {card.value}
              </div>
            </div>
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <LucideIcon name={card.icon} size={15} />
            </div>
          </div>
        ))}
      </div>

      {/* Production Status Panel */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3.5">
        <div className="font-display font-bold text-sm text-slate-900">
          Status Produksi / Order
        </div>

        <div className="flex flex-wrap gap-5 border-b border-slate-200 text-xs font-semibold">
          <span className="pb-2 text-slate-500">Antrian Cetak</span>
          <span className="pb-2 border-b-2 border-cmyk-magenta text-cmyk-magenta">
            Proses Cetak
          </span>
          <span className="pb-2 text-slate-500">Gudang (Siap Ambil)</span>
          <span className="pb-2 text-slate-500">Delivered (Telah Dikirim)</span>
        </div>

        <div className="px-3 py-1.5 rounded-lg border border-slate-200 text-[11px] text-slate-400 flex items-center gap-2 max-w-xs">
          <LucideIcon name="Search" size={12} />
          <span>Cari order...</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[11px]">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 px-3 font-medium">NO. NOTA</th>
                <th className="py-2 px-3 font-medium">PELANGGAN</th>
                <th className="py-2 px-3 font-medium">DESKRIPSI</th>
                <th className="py-2 px-3 font-medium">UKURAN</th>
                <th className="py-2 px-3 font-medium">QTY</th>
                <th className="py-2 px-3 font-medium">FINISHING</th>
                <th className="py-2 px-3 font-medium text-right">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[
                {
                  nota: "INV-10426",
                  customer: "Panitia Wisuda 2026",
                  desc: "Backdrop Panggung",
                  mat: "Flexi Korea 440 Gram",
                  size: "5.0 × 3.0 m",
                  qty: "1 Pcs",
                  fin: "SPT Keling",
                },
                {
                  nota: "INV-10425",
                  customer: "Toko Kopi Nusantara",
                  desc: "Spanduk Promo Grand Opening",
                  mat: "Flexi 280 Gram",
                  size: "2.5 × 1.0 m",
                  qty: "2 Pcs",
                  fin: "Lipat + Mata Ayam",
                },
                {
                  nota: "INV-10422",
                  customer: "Studio Kreatif Jaya",
                  desc: "X-Banner Pameran Produk",
                  mat: "Albatros + Laminasi",
                  size: "0.6 × 1.6 m",
                  qty: "3 Pcs",
                  fin: "Pasang Stand",
                },
                {
                  nota: "INV-10419",
                  customer: "CV Berkah Abadi",
                  desc: "Neon Box Depan Kantor",
                  mat: "Backlite Outdoor",
                  size: "1.8 × 0.8 m",
                  qty: "1 Pcs",
                  fin: "Polos",
                },
              ].map((row) => (
                <tr key={row.nota}>
                  <td className="py-2.5 px-3 font-mono tabular-nums font-bold text-slate-800">
                    {row.nota}
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 font-medium">{row.customer}</td>
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-900">{row.desc}</div>
                    <div className="text-[10px] text-slate-500">{row.mat}</div>
                  </td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600">{row.size}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-700">{row.qty}</td>
                  <td className="py-2.5 px-3 text-slate-600">{row.fin}</td>
                  <td className="py-2.5 px-3 text-right">
                    <div className="inline-flex flex-col gap-1 w-24">
                      <span className="px-2 py-1 rounded bg-sky-600 text-white text-[10px] font-bold text-center">
                        Selesai
                      </span>
                      <span className="px-2 py-0.5 rounded border border-slate-200 text-slate-600 text-[10px] text-center">
                        Batal Proses
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function PembayaranScreen() {
  return (
    <div className="space-y-3.5">
      {/* 5 Cash Drawer Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-2.5">
        {[
          { label: "Kas Awal Periode", value: "Rp 1.500.000", bg: "bg-slate-600" },
          { label: "Pembayaran Hari Ini", value: "Rp 3.480.000", bg: "bg-emerald-500" },
          { label: "Piutang Hari Ini", value: "Rp 1.850.000", bg: "bg-amber-500" },
          { label: "Pengeluaran Laci Hari Ini", value: "Rp 350.000", bg: "bg-rose-500" },
          { label: "Kas Akhir (Laci)", value: "Rp 4.630.000", bg: "bg-violet-500" },
        ].map((card) => (
          <div key={card.label} className={`${card.bg} text-white rounded-xl p-3.5`}>
            <div className="text-[10px] text-white/90 truncate">{card.label}</div>
            <div className="mt-1 font-display font-black text-sm sm:text-base font-mono tabular-nums">
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Payment & Receivables Table Panel */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-display font-bold text-sm text-slate-900">
            Daftar Pembayaran / Piutang
          </span>
          <span className="text-[11px] font-semibold text-cmyk-magenta">
            Filter Aktif: Belum Lunas
          </span>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap gap-2 text-[10px] font-bold">
          <span className="px-2.5 py-1.5 rounded-md bg-slate-800 text-white">Kas Awal</span>
          <span className="px-2.5 py-1.5 rounded-md bg-violet-600 text-white">Setor Dana</span>
          <span className="px-2.5 py-1.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
            Log Kas &amp; Setoran
          </span>
          <span className="px-2.5 py-1.5 rounded-md bg-emerald-500 text-white">
            Bayar Langsung
          </span>
          <span className="px-2.5 py-1.5 rounded-md bg-amber-500 text-white">
            Ubah Jatuh Tempo
          </span>
          <span className="px-2.5 py-1.5 rounded-md bg-sky-500 text-white">
            Laporan Pelanggan
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[11px]">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 px-3 font-medium">NO. NOTA</th>
                <th className="py-2 px-3 font-medium">PELANGGAN</th>
                <th className="py-2 px-3 font-medium">TANGGAL ORDER</th>
                <th className="py-2 px-3 font-medium">STATUS PRODUKSI</th>
                <th className="py-2 px-3 font-medium">JATUH TEMPO</th>
                <th className="py-2 px-3 font-medium text-right">TOTAL TAGIHAN</th>
                <th className="py-2 px-3 font-medium">STATUS BAYAR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[
                {
                  nota: "INV-10427",
                  customer: "Warung Mbak Rini",
                  date: "1/12/2026",
                  prod: "Dalam Antrian",
                  due: "1/12/2026",
                  amount: "Rp 90.000",
                },
                {
                  nota: "INV-10426",
                  customer: "Panitia Wisuda 2026",
                  date: "1/12/2026",
                  prod: "Proses Cetak",
                  due: "15/12/2026",
                  amount: "Rp 450.000",
                },
                {
                  nota: "INV-10421",
                  customer: "CV Berkah Abadi",
                  date: "30/11/2026",
                  prod: "Siap Ambil",
                  due: "14/12/2026",
                  amount: "Rp 620.000",
                },
                {
                  nota: "INV-10418",
                  customer: "Klinik Sehat Mandiri",
                  date: "29/11/2026",
                  prod: "Siap Ambil",
                  due: "10/12/2026",
                  amount: "Rp 285.000",
                },
              ].map((row) => (
                <tr key={row.nota}>
                  <td className="py-2.5 px-3 font-mono tabular-nums font-bold text-slate-800">
                    {row.nota}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-800">{row.customer}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500">{row.date}</td>
                  <td className="py-2.5 px-3 text-slate-700">{row.prod}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums text-slate-500">{row.due}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                    {row.amount}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="text-amber-700 font-semibold">Belum Lunas</span>{" "}
                    <span className="text-cmyk-magenta font-bold ml-1">· Bayar</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function LaporanScreen() {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-display font-bold text-sm text-slate-900">Laporan</div>
        <span className="px-2.5 py-1 rounded-md border border-slate-200 text-xs font-semibold text-slate-700">
          Tahun 2026
        </span>
      </div>

      {/* Report Tabs */}
      <div className="flex flex-wrap gap-4 border-b border-slate-200 text-[11px] font-semibold">
        <span className="pb-2 border-b-2 border-cmyk-magenta text-cmyk-magenta">
          Final Rekapitulasi
        </span>
        <span className="pb-2 text-slate-500">Laba Rugi</span>
        <span className="pb-2 text-slate-500">Penjualan</span>
        <span className="pb-2 text-slate-500">Penjualan per Kategori</span>
        <span className="pb-2 text-slate-500">Piutang</span>
        <span className="pb-2 text-slate-500">Stok</span>
        <span className="pb-2 text-slate-500">Neraca (Aset &amp; Hutang)</span>
      </div>

      {/* 4 Annual Performance Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          { label: "Penjualan Bersih (2026)", value: "Rp 842.650.000", bg: "bg-violet-500" },
          { label: "Piutang Nota (2026)", value: "Rp 14.250.000", bg: "bg-rose-500" },
          { label: "Total Uang Keluar (2026)", value: "Rp 518.400.000", bg: "bg-amber-500" },
          { label: "Kas Riil Toko Saat Ini", value: "Rp 48.920.000", bg: "bg-sky-500" },
        ].map((card) => (
          <div key={card.label} className={`${card.bg} text-white rounded-xl p-3.5`}>
            <div className="text-[10px] text-white/90">{card.label}</div>
            <div className="mt-1 font-display font-black text-sm sm:text-base font-mono tabular-nums">
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom 2 Columns */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left Financial Breakdown */}
        <div className="xl:col-span-5 rounded-xl border border-slate-200 p-4 space-y-2.5 text-[11px]">
          <div className="font-bold text-slate-900 text-xs pb-2 border-b border-slate-100">
            Rincian Keuangan (Kumulatif)
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Pemasukan Order Pelanggan</span>
            <span className="font-mono tabular-nums font-bold text-emerald-600">
              + Rp 828.400.000
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Modal Tambahan Owner</span>
            <span className="font-mono tabular-nums font-bold text-emerald-600">
              + Rp 25.000.000
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Belanja Bahan &amp; Operasional</span>
            <span className="font-mono tabular-nums font-bold text-rose-600">
              - Rp 518.400.000
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-slate-100 font-bold text-slate-900">
            <span>Posisi Kas Laci + Rekening</span>
            <span className="font-mono tabular-nums text-sky-700">Rp 48.920.000</span>
          </div>
        </div>

        {/* Right Monthly Cash-In Chart */}
        <div className="xl:col-span-7 rounded-xl border border-slate-200 p-4 space-y-2">
          <div className="text-xs font-bold text-slate-900">Grafik Kas Masuk Bulanan (2026)</div>
          <div className="text-[10px] text-slate-500">
            Menampilkan uang tunai/transfer masuk dari pembayaran order pelanggan.
          </div>
          <div className="w-full h-36">
            <svg viewBox="0 0 540 130" className="w-full h-full overflow-visible" aria-hidden="true">
              <defs>
                <linearGradient id="cashEmeraldGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.04" />
                </linearGradient>
              </defs>
              {[15, 45, 75, 105].map((y, idx) => (
                <g key={y}>
                  <line x1="36" y1={y} x2="525" y2={y} stroke="#e2e8f0" strokeWidth="1" />
                  <text x="0" y={y + 3} fontSize="8.5" fill="#94a3b8" fontFamily="monospace">
                    {["120 Jt", "80 Jt", "40 Jt", "0 Jt"][idx]}
                  </text>
                </g>
              ))}
              <path
                d="M 40 70 C 75 62, 110 55, 145 58 C 180 60, 215 72, 250 52 C 285 35, 320 22, 355 24 C 390 26, 425 48, 460 52 C 485 55, 505 42, 520 38 L 520 105 L 40 105 Z"
                fill="url(#cashEmeraldGrad)"
              />
              <path
                d="M 40 70 C 75 62, 110 55, 145 58 C 180 60, 215 72, 250 52 C 285 35, 320 22, 355 24 C 390 26, 425 48, 460 52 C 485 55, 505 42, 520 38"
                fill="none"
                stroke="#10b981"
                strokeWidth="2.2"
              />
              {["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Ags", "Sep", "Okt", "Nov", "Des"].map(
                (m, i) => (
                  <text
                    key={m}
                    x={42 + i * 43}
                    y="122"
                    fontSize="8.5"
                    fill="#64748b"
                    fontFamily="monospace"
                  >
                    {m}
                  </text>
                )
              )}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}

function MockupViewport({ screenId }: { screenId: ScreenId }) {
  const activeScreen = SCREENS.find((s) => s.id === screenId) || SCREENS[0];

  return (
    <AppShell activeScreen={activeScreen}>
      {screenId === "dashboard" && <DashboardScreen />}
      {screenId === "order" && <OrderScreen />}
      {screenId === "produksi" && <ProduksiScreen />}
      {screenId === "pembayaran" && <PembayaranScreen />}
      {screenId === "laporan" && <LaporanScreen />}
    </AppShell>
  );
}

export default function AppScreenshotsGallery() {
  const [selectedId, setSelectedId] = useState<ScreenId>("dashboard");
  const [zoomOpen, setZoomOpen] = useState<boolean>(false);

  const activeScreen = SCREENS.find((s) => s.id === selectedId) || SCREENS[0];

  useEffect(() => {
    if (!zoomOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomOpen]);

  return (
    <section id="gambaran-aplikasi" className="py-20 bg-slate-50 border-b border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-cmyk-magenta tracking-wide mb-2">
              Tangkapan Layar Aplikasi Digital Printing
            </p>
            <h2 className="font-display font-black text-2xl sm:text-4xl text-slate-900 tracking-tight leading-tight [text-wrap:balance]">
              Gambaran Antarmuka POS &amp; Operasional Percetakan Anda
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              Lihat tampilan sistem kasir, input order ukuran meteran, papan status produksi, kas laci pembayaran, hingga laporan keuangan lengkap yang bisa disesuaikan dengan nama dan slogan usaha Anda sendiri.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setZoomOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-slate-900 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
          >
            <LucideIcon name="Maximize2" size={16} className="text-cmyk-magenta" />
            <span>Perbesar Tangkapan Layar</span>
          </button>
        </div>

        {/* 5 Screen Selector Cards */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-6"
          role="tablist"
          aria-label="Pilih Tangkapan Layar Aplikasi Digital Printing"
        >
          {SCREENS.map((screen) => {
            const isSelected = screen.id === selectedId;
            return (
              <button
                key={screen.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedId(screen.id)}
                className={`text-left p-4 rounded-xl border transition-all ${
                  isSelected
                    ? "bg-white border-cmyk-magenta shadow-sm"
                    : "bg-white/70 border-slate-200 hover:bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span
                    className={`font-mono text-xs font-bold tabular-nums ${
                      isSelected ? "text-cmyk-magenta" : "text-slate-400"
                    }`}
                  >
                    Layar {screen.code}
                  </span>
                  {isSelected && (
                    <span className="text-[11px] font-semibold text-cmyk-magenta">Aktif</span>
                  )}
                </div>
                <div className="font-display font-bold text-sm text-slate-900 leading-snug">
                  {screen.title}
                </div>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed line-clamp-2">
                  {screen.subtitle}
                </p>
              </button>
            );
          })}
        </div>

        {/* Main Browser Mockup Window */}
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-md">
          {/* Browser Chrome Header */}
          <div className="px-4 sm:px-5 py-3 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex gap-1.5 shrink-0" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80"></span>
              </div>
              <span className="text-xs font-mono text-slate-300 truncate">
                Simulasi Antarmuka · {activeScreen.title} (Usaha Anda)
              </span>
            </div>
            <div className="text-xs text-slate-300 shrink-0">{activeScreen.highlight}</div>
          </div>

          <MockupViewport screenId={selectedId} />
        </div>
      </div>

      {/* Lightbox Modal for Full Inspection */}
      {zoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Tangkapan Layar ${activeScreen.title}`}
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="w-full max-w-6xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-4 border-b border-slate-800">
              <div>
                <div className="text-xs text-cmyk-cyan font-mono">
                  Layar {activeScreen.code} · {activeScreen.highlight}
                </div>
                <div className="font-display font-bold text-base sm:text-lg">
                  {activeScreen.title} — Aplikasi Digital Printing (Usaha Anda)
                </div>
              </div>
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors"
                aria-label="Tutup pratinjau"
              >
                <LucideIcon name="X" size={18} />
              </button>
            </div>
            <MockupViewport screenId={selectedId} />
          </div>
        </div>
      )}
    </section>
  );
}
