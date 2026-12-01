import { AppRoute } from "../types";
import LucideIcon from "./LucideIcon";

interface LegalPageProps {
  mode: "privacy" | "terms";
  onNavigate: (route: AppRoute, hash?: string) => void;
}

export default function LegalPage({ mode, onNavigate }: LegalPageProps) {
  const isPrivacy = mode === "privacy";

  return (
    <section className="pt-28 pb-24 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Back Navigation & Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-slate-200">
          <button
            type="button"
            onClick={() => onNavigate("saas")}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-cmyk-magenta transition-colors w-fit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cmyk-magenta rounded-lg py-1"
          >
            <LucideIcon name="ArrowLeft" size={16} />
            <span>Kembali ke Halaman Aplikasi Digital Printing</span>
          </button>

          <div className="inline-flex p-1 bg-slate-200/70 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => onNavigate("privacy")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                isPrivacy
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Kebijakan Privasi
            </button>
            <button
              type="button"
              onClick={() => onNavigate("terms")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                !isPrivacy
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Syarat &amp; Ketentuan
            </button>
          </div>
        </div>

        {/* Document Container */}
        <article className="mt-10 bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-sm">
          <header className="pb-8 border-b border-slate-100">
            <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mb-3">
              <span>Nala Media Digital Printing</span>
              <span aria-hidden="true">·</span>
              <span>Aplikasi POS &amp; Manajemen Operasional Digital Printing</span>
            </div>
            <h1 className="font-display font-black text-2xl sm:text-4xl text-slate-900 tracking-tight leading-tight">
              {isPrivacy
                ? "Kebijakan Privasi (Privacy Policy)"
                : "Syarat & Ketentuan (Terms of Service)"}
            </h1>
            <p className="mt-3 text-xs sm:text-sm text-slate-500">
              Pembaruan terakhir: 2026 · Berlaku untuk pengguna Aplikasi Digital Printing yang terdaftar melalui nalamedia.com.
            </p>
          </header>

          {isPrivacy ? (
            <div className="mt-8 space-y-8 text-sm sm:text-base text-slate-600 leading-relaxed">
              <section className="space-y-2.5">
                <h2 className="font-display font-bold text-lg text-slate-900">
                  01. Data Usaha &amp; Akun yang Kami Kumpulkan
                </h2>
                <p>
                  Saat Anda mendaftar akun Aplikasi Digital Printing atau mengajukan permintaan demo sistem, kami hanya mengumpulkan informasi yang dibutuhkan untuk aktivasi dan dukungan layanan, seperti nama pemilik/penanggung jawab, nama usaha percetakan, slogan toko, kota domisili, nomor WhatsApp, alamat email, serta data master bahan dan transaksi yang Anda input sendiri ke dalam sistem toko Anda.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display font-bold text-lg text-slate-900">
                  02. Kerahasiaan Data Pelanggan &amp; Keuangan Toko Anda
                </h2>
                <p>
                  Kami memahami bahwa daftar pelanggan, harga bahan, catatan piutang, dan laporan laba rugi merupakan data rahasia bisnis Anda. Oleh karena itu kami berkomitmen untuk:
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                  <li>Memisahkan ruang penyimpanan data antar usaha percetakan agar tidak dapat diakses oleh pengguna toko lain.</li>
                  <li>Tidak menjual, menyewakan, atau membagikan daftar pelanggan maupun data transaksi toko Anda kepada pihak mana pun.</li>
                  <li>Menggunakan data teknis sistem semata-mata untuk keandalan server, pencadangan, serta bantuan teknis saat Anda memintanya.</li>
                </ul>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display font-bold text-lg text-slate-900">
                  03. Penggunaan Informasi Kontak &amp; WhatsApp
                </h2>
                <p>
                  Nomor WhatsApp dan alamat email yang Anda berikan digunakan untuk verifikasi akun, panduan awal penggunaan aplikasi, informasi pembaruan sistem, serta tindak lanjut permintaan demo yang Anda kirimkan. Kami tidak mengirimkan pesan promosi massal tanpa persetujuan Anda.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display font-bold text-lg text-slate-900">
                  04. Keamanan Akses &amp; Hak Pengguna
                </h2>
                <p>
                  Akses Aplikasi Digital Printing dilindungi autentikasi akun berjenjang (Owner, Kasir/Admin, dan Operator Produksi) dengan enkripsi koneksi HTTPS. Pemilik akun bertanggung jawab menjaga kerahasiaan kata sandi staf dan berhak meminta ekspor atau penghapusan data akun kapan saja.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display font-bold text-lg text-slate-900">
                  05. Kontak Dukungan Privasi
                </h2>
                <p>
                  Untuk pertanyaan seputar keamanan data atau permintaan penghapusan akun, silakan hubungi kami melalui email{" "}
                  <a href="mailto:nalamedia.kra@gmail.com" className="text-cmyk-magenta font-semibold hover:underline">
                    nalamedia.kra@gmail.com
                  </a>{" "}
                  atau WhatsApp dukungan kami.
                </p>
              </section>
            </div>
          ) : (
            <div className="mt-8 space-y-8 text-sm sm:text-base text-slate-600 leading-relaxed">
              <section className="space-y-2.5">
                <h2 className="font-display font-bold text-lg text-slate-900">
                  01. Ruang Lingkup Penggunaan Aplikasi Digital Printing
                </h2>
                <p>
                  Dengan mendaftar dan menggunakan Aplikasi Digital Printing ini, Anda menyetujui ketentuan penggunaan perangkat lunak POS kasir, pencatatan order ukuran meteran/pcs, pemantauan status produksi internal workshop, pengelolaan kas laci &amp; piutang, stok inventori, serta laporan keuangan usaha Anda.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display font-bold text-lg text-slate-900">
                  02. Tanggung Jawab Data &amp; Operasional Toko
                </h2>
                <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                  <li>Pemilik usaha bertanggung jawab penuh atas keakuratan harga jual, tarif bahan, pengelolaan hak akses staf (Kasir/Operator), dan data transaksi yang dicatat di dalam akun toko masing-masing.</li>
                  <li>Pengguna wajib menggunakan aplikasi sesuai hukum yang berlaku di Indonesia dan tidak menggunakannya untuk aktivitas ilegal atau penipuan.</li>
                  <li>Pengaturan nama toko, slogan, format nota, serta nota markup berada sepenuhnya di bawah kendali pemilik usaha.</li>
                </ul>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display font-bold text-lg text-slate-900">
                  03. Ketersediaan Layanan &amp; Pencadangan Data
                </h2>
                <p>
                  Kami berupaya menjaga ketersediaan sistem secara optimal agar operasional kasir dan workshop Anda berjalan lancar setiap hari, termasuk menyediakan fitur ekspor dan pencadangan data laporan secara berkala.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display font-bold text-lg text-slate-900">
                  04. Pembatasan Penggunaan Teknis
                </h2>
                <p>
                  Dilarang keras melakukan upaya peretasan, akses tidak sah ke akun usaha lain, distribusi ulang kode tanpa izin tertulis, maupun eksploitasi beban server di luar penggunaan operasional percetakan yang wajar.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display font-bold text-lg text-slate-900">
                  05. Pembaruan Fitur &amp; Ketentuan
                </h2>
                <p>
                  Aplikasi Digital Printing terus dikembangkan dengan penambahan fitur operasional percetakan. Syarat &amp; Ketentuan ini dapat diperbarui sewaktu-waktu seiring pembaruan layanan demi kenyamanan seluruh pengguna.
                </p>
              </section>
            </div>
          )}

          {/* Bottom Action Footer inside Legal Doc */}
          <div className="mt-10 pt-8 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <p className="text-xs text-slate-500">
              Ada pertanyaan seputar penggunaan Aplikasi Digital Printing? Hubungi kami di{" "}
              <span className="font-semibold text-slate-700">nalamedia.kra@gmail.com</span>
            </p>
            <button
              type="button"
              onClick={() => onNavigate("saas", "#gabung-aplikasi")}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-cmyk-magenta text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <span>Lanjut ke Pendaftaran Aplikasi</span>
              <LucideIcon name="ArrowRight" size={14} />
            </button>
          </div>
        </article>
      </div>
    </section>
  );
}
