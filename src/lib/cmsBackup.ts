import JSZip from "jszip";
import { supabase } from "./supabase";
import { LANDING_ASSETS_BUCKET } from "./cms";
import type {
  LandingArticle,
  LandingProduct,
  LandingSiteSettings,
  LandingTestimonial,
} from "../types";

export interface CmsBackupData {
  metadata: {
    app: string;
    schemaVersion: number;
    exportedAt: string;
    supabaseProjectRef?: string;
  };
  tables: {
    landing_site_settings: LandingSiteSettings[];
    landing_products: LandingProduct[];
    landing_testimonials: LandingTestimonial[];
    landing_articles: LandingArticle[];
  };
}

export interface BackupProgressCallback {
  (step: string, percent: number): void;
}

export interface RestorePreviewResult {
  isValid: boolean;
  error?: string;
  metadata?: CmsBackupData["metadata"];
  counts?: {
    settings: number;
    products: number;
    testimonials: number;
    articles: number;
    assets: number;
  };
  backupData?: CmsBackupData;
  zipFileMap?: Map<string, ArrayBuffer>;
}

/**
  * Ekstrak path file storage dari URL publik Supabase bucket landing-assets.
  */
function getStoragePathFromUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const marker = `/object/public/${LANDING_ASSETS_BUCKET}/`;
    const idx = parsed.pathname.indexOf(marker);
    if (idx !== -1) {
      return decodeURIComponent(parsed.pathname.slice(idx + marker.length));
    }
    // Cek jika path diawali langsung dengan assets/
    if (url.startsWith("assets/")) {
      return url.replace(/^assets\//, "");
    }
    return null;
  } catch {
    if (url.startsWith("assets/")) {
      return url.replace(/^assets\//, "");
    }
    return null;
  }
}

/**
  * Mengambil seluruh data CMS dan aset gambar, lalu mengemasnya menjadi arsip .zip
  */
export async function exportCmsBackup(
  onProgress?: BackupProgressCallback
): Promise<{ success: boolean; error?: string; fileName?: string }> {
  if (!supabase) {
    return { success: false, error: "Koneksi Supabase belum dikonfigurasi." };
  }

  try {
    onProgress?.("Mengambil data dari 4 tabel CMS...", 10);

    const [settingsRes, productsRes, testimonialsRes, articlesRes] =
      await Promise.all([
        supabase.from("landing_site_settings").select("*"),
        supabase.from("landing_products").select("*"),
        supabase.from("landing_testimonials").select("*"),
        supabase.from("landing_articles").select("*"),
      ]);

    if (settingsRes.error) throw new Error(`Settings: ${settingsRes.error.message}`);
    if (productsRes.error) throw new Error(`Products: ${productsRes.error.message}`);
    if (testimonialsRes.error) throw new Error(`Testimonials: ${testimonialsRes.error.message}`);
    if (articlesRes.error) throw new Error(`Articles: ${articlesRes.error.message}`);

    const settings = (settingsRes.data || []) as LandingSiteSettings[];
    const products = (productsRes.data || []) as LandingProduct[];
    const testimonials = (testimonialsRes.data || []) as LandingTestimonial[];
    const articles = (articlesRes.data || []) as LandingArticle[];

    onProgress?.("Mengumpulkan daftar aset gambar...", 30);

    const zip = new JSZip();
    const assetsFolder = zip.folder("assets");

    // Kumpulkan seluruh URL gambar unik
    const imageUrls = new Set<string>();

    settings.forEach((s) => {
      if (s.hero_image_url) imageUrls.add(s.hero_image_url);
    });
    products.forEach((p) => {
      if (p.image_url) imageUrls.add(p.image_url);
    });
    testimonials.forEach((t) => {
      if (t.avatar_url) imageUrls.add(t.avatar_url);
    });
    articles.forEach((a) => {
      if (a.cover_image_url) imageUrls.add(a.cover_image_url);
    });

    const urlToAssetPathMap = new Map<string, string>();
    const totalImages = imageUrls.size;
    let processedImages = 0;

    for (const imgUrl of imageUrls) {
      processedImages++;
      const percent = 30 + Math.floor((processedImages / Math.max(1, totalImages)) * 40);
      onProgress?.(`Mengunduh gambar ${processedImages}/${totalImages}...`, percent);

      // Abaikan URL eksternal selain http/https atau data URI
      if (!imgUrl.startsWith("http://") && !imgUrl.startsWith("https://")) {
        continue;
      }

      try {
        const res = await fetch(imgUrl);
        if (!res.ok) continue;
        const blob = await res.blob();

        // Tentukan nama file dari URL atau storage path
        const storagePath = getStoragePathFromUrl(imgUrl);
        let fileName = storagePath ? storagePath.replace(/\//g, "_") : "";
        if (!fileName) {
          try {
            const parsedUrl = new URL(imgUrl);
            const segments = parsedUrl.pathname.split("/");
            fileName = segments[segments.length - 1] || `image_${Date.now()}.png`;
          } catch {
            fileName = `image_${Date.now()}.png`;
          }
        }

        // Sanitasi nama file
        fileName = fileName.replace(/[^a-zA-Z0-9_.-]/g, "_");
        const assetZipPath = `assets/${fileName}`;

        assetsFolder?.file(fileName, blob);
        urlToAssetPathMap.set(imgUrl, assetZipPath);
      } catch (err) {
        console.warn(`Gagal mengunduh gambar backup: ${imgUrl}`, err);
        // Lanjutkan tanpa menggagalkan backup keseluruhan
      }
    }

    onProgress?.("Membuat file data.json...", 80);

    // Salin data dan ganti URL gambar dengan path relatif assets/
    const clonedSettings = settings.map((s) => ({
      ...s,
      hero_image_url: s.hero_image_url ? (urlToAssetPathMap.get(s.hero_image_url) || s.hero_image_url) : "",
    }));
    const clonedProducts = products.map((p) => ({
      ...p,
      image_url: p.image_url ? (urlToAssetPathMap.get(p.image_url) || p.image_url) : "",
    }));
    const clonedTestimonials = testimonials.map((t) => ({
      ...t,
      avatar_url: t.avatar_url ? (urlToAssetPathMap.get(t.avatar_url) || t.avatar_url) : "",
    }));
    const clonedArticles = articles.map((a) => ({
      ...a,
      cover_image_url: a.cover_image_url ? (urlToAssetPathMap.get(a.cover_image_url) || a.cover_image_url) : "",
    }));

    const backupData: CmsBackupData = {
      metadata: {
        app: "Nala Media CMS",
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
      },
      tables: {
        landing_site_settings: clonedSettings,
        landing_products: clonedProducts,
        landing_testimonials: clonedTestimonials,
        landing_articles: clonedArticles,
      },
    };

    zip.file("data.json", JSON.stringify(backupData, null, 2));

    onProgress?.("Mengompresi arsip ZIP...", 95);
    const content = await zip.generateAsync({ type: "blob" });

    const dateStr = new Date().toISOString().slice(0, 10);
    const fileName = `cms-backup-${dateStr}.zip`;

    const downloadUrl = URL.createObjectURL(content);
    const a = document.createElement("a");
    a.href = downloadUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(downloadUrl);

    onProgress?.("Backup selesai!", 100);
    return { success: true, fileName };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : "Kesalahan tidak diketahui saat backup.";
    return { success: false, error: errMsg };
  }
}

/**
  * Parsing dan validasi file backup (.json atau .zip)
  */
export async function parseBackupFile(file: File): Promise<RestorePreviewResult> {
  try {
    const fileName = file.name.toLowerCase();
    let jsonText = "";
    const zipFileMap = new Map<string, ArrayBuffer>();

    if (fileName.endsWith(".zip")) {
      const zip = new JSZip();
      const loadedZip = await zip.loadAsync(file);

      const dataFile = loadedZip.file("data.json");
      if (!dataFile) {
        return { isValid: false, error: "Arsip ZIP tidak memiliki file 'data.json'." };
      }
      jsonText = await dataFile.async("text");

      // Muat file dalam folder assets/
      const assetFiles = loadedZip.folder("assets")?.files || {};
      for (const [relativePath, zipEntry] of Object.entries(assetFiles)) {
        if (!zipEntry.dir) {
          const arrayBuffer = await zipEntry.async("arraybuffer");
          // Key format: assets/filename atau filename
          const cleanKey = relativePath.startsWith("assets/") ? relativePath : `assets/${relativePath}`;
          zipFileMap.set(cleanKey, arrayBuffer);
        }
      }
    } else if (fileName.endsWith(".json")) {
      jsonText = await file.text();
    } else {
      return { isValid: false, error: "Format file harus berformat .zip atau .json." };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText);
    } catch {
      return { isValid: false, error: "File tidak berisi format JSON yang valid." };
    }

    if (!parsed || typeof parsed !== "object") {
      return { isValid: false, error: "Struktur JSON backup tidak valid." };
    }

    const dataObj = parsed as Partial<CmsBackupData>;
    if (!dataObj.tables || typeof dataObj.tables !== "object") {
      return { isValid: false, error: "Properti 'tables' tidak ditemukan dalam file backup." };
    }

    const tables = dataObj.tables;
    const settingsCount = Array.isArray(tables.landing_site_settings) ? tables.landing_site_settings.length : 0;
    const productsCount = Array.isArray(tables.landing_products) ? tables.landing_products.length : 0;
    const testimonialsCount = Array.isArray(tables.landing_testimonials) ? tables.landing_testimonials.length : 0;
    const articlesCount = Array.isArray(tables.landing_articles) ? tables.landing_articles.length : 0;

    return {
      isValid: true,
      metadata: dataObj.metadata || {
        app: "Nala Media CMS",
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
      },
      counts: {
        settings: settingsCount,
        products: productsCount,
        testimonials: testimonialsCount,
        articles: articlesCount,
        assets: zipFileMap.size,
      },
      backupData: dataObj as CmsBackupData,
      zipFileMap,
    };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : "Gagal membaca file backup.";
    return { isValid: false, error: errMsg };
  }
}

/**
  * Proses pemulihan (restore) data CMS ke Supabase & upload ulang aset gambar ke storage
  */
export async function restoreCmsData(
  backupData: CmsBackupData,
  zipFileMap?: Map<string, ArrayBuffer>,
  onProgress?: BackupProgressCallback
): Promise<{ success: boolean; error?: string; stats?: { restoredTables: number; uploadedAssets: number } }> {
  if (!supabase) {
    return { success: false, error: "Koneksi Supabase belum dikonfigurasi." };
  }

  try {
    onProgress?.("Menyiapkan pemulihan aset gambar...", 10);

    const tables = backupData.tables;
    const assetPathToNewUrlMap = new Map<string, string>();

    if (zipFileMap && zipFileMap.size > 0) {
      let uploadedCount = 0;
      const totalAssets = zipFileMap.size;

      for (const [zipPath, buffer] of zipFileMap.entries()) {
        uploadedCount++;
        const percent = 10 + Math.floor((uploadedCount / Math.max(1, totalAssets)) * 40);
        onProgress?.(`Mengunggah aset ${uploadedCount}/${totalAssets}...`, percent);

        // Ekstrak nama file asli dari zipPath (misal assets/foto.png -> foto.png)
        const fileName = zipPath.split("/").pop() || `restored_${Date.now()}.png`;
        const storagePath = `restored/${Date.now()}-${fileName}`;

        // Tentukan content type berdasarkan ekstensi
        let contentType = "image/png";
        const lowerName = fileName.toLowerCase();
        if (lowerName.endsWith(".jpg") || lowerName.endsWith(".jpeg")) contentType = "image/jpeg";
        else if (lowerName.endsWith(".webp")) contentType = "image/webp";
        else if (lowerName.endsWith(".gif")) contentType = "image/gif";
        else if (lowerName.endsWith(".avif")) contentType = "image/avif";

        const { error: uploadErr } = await supabase.storage
          .from(LANDING_ASSETS_BUCKET)
          .upload(storagePath, buffer, {
            upsert: true,
            contentType,
            cacheControl: "3600",
          });

        if (!uploadErr) {
          const { data: publicData } = supabase.storage
            .from(LANDING_ASSETS_BUCKET)
            .getPublicUrl(storagePath);

          if (publicData?.publicUrl) {
            assetPathToNewUrlMap.set(zipPath, publicData.publicUrl);
            // Petakan juga tanpa prefiks assets/ jika ada yang cocok
            const cleanKey = zipPath.replace(/^assets\//, "");
            assetPathToNewUrlMap.set(cleanKey, publicData.publicUrl);
          }
        }
      }
    }

    onProgress?.("Memulihkan tabel 1/4: Pengaturan Website (Settings)...", 55);

    // 1. Restore landing_site_settings
    if (Array.isArray(tables.landing_site_settings) && tables.landing_site_settings.length > 0) {
      const rawSetting = { ...tables.landing_site_settings[0], id: "default" };
      if (rawSetting.hero_image_url && assetPathToNewUrlMap.has(rawSetting.hero_image_url)) {
        rawSetting.hero_image_url = assetPathToNewUrlMap.get(rawSetting.hero_image_url)!;
      }

      const { error: setErr } = await supabase
        .from("landing_site_settings")
        .upsert(rawSetting, { onConflict: "id" });

      if (setErr) throw new Error(`Gagal restore settings: ${setErr.message}`);
    }

    onProgress?.("Memulihkan tabel 2/4: Katalog Produk & Portofolio...", 70);

    // 2. Restore landing_products
    if (Array.isArray(tables.landing_products) && tables.landing_products.length > 0) {
      const cleanedProducts = tables.landing_products.map((p) => {
        const item = { ...p };
        if (item.image_url && assetPathToNewUrlMap.has(item.image_url)) {
          item.image_url = assetPathToNewUrlMap.get(item.image_url)!;
        }
        return item;
      });

      // Upsert batch atau satu per satu
      const { error: prodErr } = await supabase
        .from("landing_products")
        .upsert(cleanedProducts, { onConflict: "id" });

      if (prodErr) throw new Error(`Gagal restore products: ${prodErr.message}`);
    }

    onProgress?.("Memulihkan tabel 3/4: Testimoni Pelanggan...", 85);

    // 3. Restore landing_testimonials
    if (Array.isArray(tables.landing_testimonials) && tables.landing_testimonials.length > 0) {
      const cleanedTes = tables.landing_testimonials.map((t) => {
        const item = { ...t };
        if (item.avatar_url && assetPathToNewUrlMap.has(item.avatar_url)) {
          item.avatar_url = assetPathToNewUrlMap.get(item.avatar_url)!;
        }
        return item;
      });

      const { error: tesErr } = await supabase
        .from("landing_testimonials")
        .upsert(cleanedTes, { onConflict: "id" });

      if (tesErr) throw new Error(`Gagal restore testimonials: ${tesErr.message}`);
    }

    onProgress?.("Memulihkan tabel 4/4: Artikel Edukasi...", 95);

    // 4. Restore landing_articles
    if (Array.isArray(tables.landing_articles) && tables.landing_articles.length > 0) {
      const cleanedArt = tables.landing_articles.map((a) => {
        const item = { ...a };
        if (item.cover_image_url && assetPathToNewUrlMap.has(item.cover_image_url)) {
          item.cover_image_url = assetPathToNewUrlMap.get(item.cover_image_url)!;
        }
        return item;
      });

      const { error: artErr } = await supabase
        .from("landing_articles")
        .upsert(cleanedArt, { onConflict: "id" });

      if (artErr) throw new Error(`Gagal restore articles: ${artErr.message}`);
    }

    onProgress?.("Pemulihan CMS selesai!", 100);
    return {
      success: true,
      stats: {
        restoredTables: 4,
        uploadedAssets: assetPathToNewUrlMap.size,
      },
    };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : "Kesalahan tidak diketahui saat proses restore.";
    return { success: false, error: errMsg };
  }
}
