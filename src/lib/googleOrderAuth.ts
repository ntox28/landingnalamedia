/**
 * Client-side Google Identity Services (GIS) helper khusus halaman `/order`.
 *
 * Prinsip keamanan & isolasi:
 * - Tidak menggunakan Supabase Auth dan tidak menyimpan data ke database/backend.
 * - Tidak menyimpan access_token jangka panjang di localStorage; hanya mengambil
 *   identitas profil terverifikasi (sub, email, name, picture) saat login.
 * - Tetap aman (graceful fallback) apabila `VITE_GOOGLE_CLIENT_ID` belum dikonfigurasi.
 */

export interface GoogleOrderUserInfo {
  sub: string;
  email: string;
  name: string;
  avatarUrl: string;
}

interface GisTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
}

interface GoogleAccountsNamespace {
  oauth2?: {
    initTokenClient: (config: {
      client_id: string;
      scope: string;
      prompt?: string;
      callback: (response: GisTokenResponse) => void;
      error_callback?: (error: { type?: string; message?: string }) => void;
    }) => GisTokenClient;
    revoke?: (token: string, done?: () => void) => void;
  };
}

declare global {
  interface Window {
    google?: {
      accounts?: GoogleAccountsNamespace;
    };
  }
}

const GIS_SCRIPT_URL = "https://accounts.google.com/gsi/client";

const rawGoogleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();

export const isGoogleOrderAuthConfigured = Boolean(
  rawGoogleClientId &&
    !rawGoogleClientId.includes("YOUR_GOOGLE_CLIENT_ID") &&
    rawGoogleClientId.includes(".apps.googleusercontent.com")
);

export function deriveGoogleAccountId(googleSub: string): string {
  const cleanSub = googleSub.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48);
  return cleanSub ? `g_${cleanSub}` : "guest";
}

let gisLoadPromise: Promise<void> | null = null;

function ensureGisScriptLoaded(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser tidak tersedia."));
  }
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  if (gisLoadPromise) {
    return gisLoadPromise;
  }

  gisLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GIS_SCRIPT_URL}"]`
    );

    const onReady = () => {
      if (window.google?.accounts?.oauth2) {
        resolve();
      } else {
        gisLoadPromise = null;
        reject(new Error("Layanan Google Sign-In belum siap."));
      }
    };

    if (existing) {
      if (window.google?.accounts?.oauth2) {
        resolve();
        return;
      }
      existing.addEventListener("load", onReady, { once: true });
      existing.addEventListener(
        "error",
        () => {
          gisLoadPromise = null;
          reject(new Error("Gagal memuat skrip Google Sign-In."));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement("script");
    script.src = GIS_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.onload = onReady;
    script.onerror = () => {
      gisLoadPromise = null;
      reject(
        new Error(
          "Gagal memuat layanan Google Sign-In. Periksa koneksi internet Anda."
        )
      );
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

export async function signInWithGoogleClientSide(options?: {
  selectAccount?: boolean;
}): Promise<GoogleOrderUserInfo> {
  if (!isGoogleOrderAuthConfigured) {
    throw new Error(
      "Login Google belum diaktifkan pada server ini. Silakan lanjutkan dengan mengisi Nama & Nomor WhatsApp."
    );
  }

  await ensureGisScriptLoaded();

  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new Error("Google Identity Services tidak tersedia di browser ini.");
  }

  const accessToken = await new Promise<string>((resolve, reject) => {
    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error("Proses login Google melebihi batas waktu."));
      }
    }, 60_000);

    const client = oauth2.initTokenClient({
      client_id: rawGoogleClientId,
      scope: "openid email profile",
      prompt: options?.selectAccount ? "select_account" : "consent select_account",
      callback: (response) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        if (response.error || !response.access_token) {
          reject(
            new Error(
              response.error_description ||
                "Login Google dibatalkan atau tidak diizinkan."
            )
          );
          return;
        }
        resolve(response.access_token);
      },
      error_callback: (err) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeoutId);
        if (err?.type === "popup_closed") {
          reject(new Error("Jendela login Google ditutup sebelum selesai."));
        } else {
          reject(
            new Error(
              err?.message || "Gagal membuka jendela login Google di browser ini."
            )
          );
        }
      },
    });

    client.requestAccessToken({
      prompt: options?.selectAccount ? "select_account" : "",
    });
  });

  const userInfoRes = await fetch(
    "https://www.googleapis.com/oauth2/v3/userinfo",
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  // Segera cabut token di memori setelah info profil diperoleh agar tidak tersimpan permanen
  try {
    oauth2.revoke?.(accessToken);
  } catch {
    // Abaikan error revoke non-kritis
  }

  if (!userInfoRes.ok) {
    throw new Error("Gagal membaca profil akun Google Anda.");
  }

  const info = (await userInfoRes.json()) as {
    sub?: string;
    email?: string;
    name?: string;
    picture?: string;
  };

  if (!info.sub || !info.email) {
    throw new Error("Data identitas akun Google tidak lengkap.");
  }

  return {
    sub: info.sub,
    email: info.email,
    name: (info.name || info.email.split("@")[0] || "Pelanggan").trim(),
    avatarUrl: info.picture || "",
  };
}
