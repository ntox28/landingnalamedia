import { useState, useEffect, useCallback } from "react";
import type { AppRoute } from "./types";
import {
  DEFAULT_SITE_SETTINGS,
  FALLBACK_ARTICLES,
  fetchPublicLandingData,
  type PublicLandingData,
} from "./lib/cms";
import Header from "./components/Header";
import Hero from "./components/Hero";
import Services from "./components/Services";
import WhyChooseUs from "./components/WhyChooseUs";
import HowToOrder from "./components/HowToOrder";
import Testimonials from "./components/Testimonials";
import ArticlesListPage from "./components/ArticlesListPage";
import ArticleDetailPage from "./components/ArticleDetailPage";
import DashboardPage from "./components/dashboard/DashboardPage";
import Location from "./components/Location";
import CTA from "./components/CTA";
import Footer from "./components/Footer";
import FloatingAIChat from "./components/FloatingAIChat";
import SaasPage from "./components/SaasPage";
import LegalPage from "./components/LegalPage";
import OrderTrackingPage from "./components/OrderTrackingPage";
import BriefBuilderModal from "./components/BriefBuilderModal";
import OnlineOrderPage from "./components/order/OnlineOrderPage";

interface ParsedLocation {
  route: AppRoute;
  tenantSlug: string | null;
  articleSlug: string | null;
}

function parseLocationFromPathname(pathname: string): ParsedLocation {
  const normalized = pathname.replace(/\/+$/, "") || "/";

  if (normalized === "/dashboard") {
    return { route: "dashboard", tenantSlug: null, articleSlug: null };
  }

  if (normalized === "/order") {
    return { route: "order", tenantSlug: null, articleSlug: null };
  }

  if (normalized === "/artikel") {
    return { route: "articles", tenantSlug: null, articleSlug: null };
  }

  const articleMatch = /^\/artikel\/([^/]+)$/.exec(normalized);
  if (articleMatch) {
    try {
      const decoded = decodeURIComponent(articleMatch[1]).trim().slice(0, 160);
      return {
        route: decoded ? "article-detail" : "articles",
        tenantSlug: null,
        articleSlug: decoded || null,
      };
    } catch {
      const fallbackSlug = articleMatch[1].trim().slice(0, 160);
      return {
        route: fallbackSlug ? "article-detail" : "articles",
        tenantSlug: null,
        articleSlug: fallbackSlug || null,
      };
    }
  }

  if (normalized === "/aplikasi" || normalized === "/saas") {
    return { route: "saas", tenantSlug: null, articleSlug: null };
  }

  if (normalized === "/cek-order" || normalized === "/track") {
    return { route: "track", tenantSlug: null, articleSlug: null };
  }

  const trackMatch = /^\/track\/([^/]+)$/.exec(normalized);
  if (trackMatch) {
    try {
      const decoded = decodeURIComponent(trackMatch[1]).trim().slice(0, 120);
      return { route: "track", tenantSlug: decoded || null, articleSlug: null };
    } catch {
      return {
        route: "track",
        tenantSlug: trackMatch[1].trim().slice(0, 120) || null,
        articleSlug: null,
      };
    }
  }

  if (normalized === "/privasi" || normalized === "/privacy-policy") {
    return { route: "privacy", tenantSlug: null, articleSlug: null };
  }

  if (normalized === "/syarat-ketentuan" || normalized === "/terms") {
    return { route: "terms", tenantSlug: null, articleSlug: null };
  }

  return { route: "home", tenantSlug: null, articleSlug: null };
}

function getPathnameForRoute(
  route: AppRoute,
  slug?: string | null
): string {
  switch (route) {
    case "dashboard":
      return "/dashboard";
    case "order":
      return "/order";
    case "articles":
      return "/artikel";
    case "article-detail":
      if (slug && slug.trim()) {
        return `/artikel/${encodeURIComponent(slug.trim())}`;
      }
      return "/artikel";
    case "saas":
      return "/aplikasi";
    case "track":
      if (slug && slug.trim()) {
        return `/track/${encodeURIComponent(slug.trim())}`;
      }
      return "/cek-order";
    case "privacy":
      return "/privasi";
    case "terms":
      return "/syarat-ketentuan";
    default:
      return "/";
  }
}

export default function App() {
  const [locationState, setLocationState] = useState<ParsedLocation>(() =>
    parseLocationFromPathname(window.location.pathname)
  );
  const [landingData, setLandingData] = useState<PublicLandingData>({
    settings: DEFAULT_SITE_SETTINGS,
    products: null,
    portfolioItems: null,
    testimonials: null,
    latestArticles: FALLBACK_ARTICLES.slice(0, 3),
    articlesFromDatabase: false,
  });
  const [briefModalOpen, setBriefModalOpen] = useState(false);
  const [selectedOrderProductId, setSelectedOrderProductId] = useState<
    string | null
  >(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get("product")?.trim() || null;
    } catch {
      return null;
    }
  });

  const { route: currentRoute, tenantSlug, articleSlug } = locationState;

  const refreshLandingData = useCallback(() => {
    fetchPublicLandingData().then((data) => {
      setLandingData(data);
    });
  }, []);

  useEffect(() => {
    let active = true;
    fetchPublicLandingData().then((data) => {
      if (!active) return;
      setLandingData(data);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setLocationState(parseLocationFromPathname(window.location.pathname));
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const handleNavigate = useCallback(
    (route: AppRoute, hash?: string, nextSlug?: string | null) => {
      const resolvedTenantSlug = route === "track" ? nextSlug ?? null : null;
      const resolvedArticleSlug =
        route === "article-detail" ? nextSlug ?? null : null;
      const targetPath = getPathnameForRoute(
        route,
        route === "track" ? resolvedTenantSlug : resolvedArticleSlug
      );
      const nextUrl = hash ? `${targetPath}${hash}` : targetPath;

      if (`${window.location.pathname}${window.location.hash}` !== nextUrl) {
        window.history.pushState({}, "", nextUrl);
      }

      setLocationState({
        route,
        tenantSlug: resolvedTenantSlug,
        articleSlug: resolvedArticleSlug,
      });

      if (hash) {
        setTimeout(() => {
          const targetEl = document.getElementById(hash.replace(/^#/, ""));
          if (targetEl) {
            targetEl.scrollIntoView({ behavior: "smooth" });
          }
        }, 60);
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    []
  );

  const handleSelectProductForOrder = useCallback(
    (productId: string) => {
      setSelectedOrderProductId(productId);
      handleNavigate("order");
    },
    [handleNavigate]
  );

  if (currentRoute === "dashboard") {
    return (
      <div className="min-h-screen selection:bg-rose-500 selection:text-white">
        <DashboardPage
          onNavigate={handleNavigate}
          onContentMutated={refreshLandingData}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col justify-between selection:bg-rose-500 selection:text-white">
      {/* Sticky Header Nav */}
      <Header
        currentRoute={currentRoute}
        siteSettings={landingData.settings}
        onNavigate={handleNavigate}
      />

      {/* Main View Content */}
      <main className="flex-grow">
        {currentRoute === "home" && (
          <>
            <Hero
              siteSettings={landingData.settings}
              onNavigate={handleNavigate}
              onOpenBriefBuilder={() => setBriefModalOpen(true)}
            />
            <Services
              products={landingData.products}
              portfolioItems={landingData.portfolioItems}
              whatsappNumber={landingData.settings.whatsapp_number}
              onOpenBriefBuilder={() => setBriefModalOpen(true)}
              onSelectProductForOrder={handleSelectProductForOrder}
            />
            <WhyChooseUs whatsappNumber={landingData.settings.whatsapp_number} />
            <HowToOrder whatsappNumber={landingData.settings.whatsapp_number} />
            <Location siteSettings={landingData.settings} />
            <Testimonials testimonials={landingData.testimonials} />
            <CTA
              siteSettings={landingData.settings}
              onOpenBriefBuilder={() => setBriefModalOpen(true)}
            />
          </>
        )}

        {currentRoute === "order" && (
          <OnlineOrderPage
            products={landingData.products}
            siteSettings={landingData.settings}
            initialProductId={selectedOrderProductId}
            onInitialProductHandled={() => setSelectedOrderProductId(null)}
            onNavigate={handleNavigate}
            onOpenBriefBuilder={() => setBriefModalOpen(true)}
          />
        )}

        {currentRoute === "articles" && (
          <ArticlesListPage onNavigate={handleNavigate} />
        )}

        {currentRoute === "article-detail" && (
          <ArticleDetailPage
            slug={articleSlug || ""}
            siteSettings={landingData.settings}
            onNavigate={handleNavigate}
          />
        )}

        {currentRoute === "saas" && <SaasPage onNavigate={handleNavigate} />}

        {currentRoute === "track" && (
          <OrderTrackingPage
            tenantSlug={tenantSlug}
            onNavigate={handleNavigate}
          />
        )}

        {currentRoute === "privacy" && (
          <LegalPage mode="privacy" onNavigate={handleNavigate} />
        )}

        {currentRoute === "terms" && (
          <LegalPage mode="terms" onNavigate={handleNavigate} />
        )}
      </main>

      {/* Footer Details (disembunyikan khusus di mobile /order agar tidak menumpuk dengan bottom nav) */}
      <div className={currentRoute === "order" ? "hidden md:block" : ""}>
        <Footer
          siteSettings={landingData.settings}
          onNavigate={handleNavigate}
        />
      </div>

      {/* AI Floating Chat Widget (disembunyikan saat berada di /order agar tidak bertumpuk dengan sticky bar) */}
      {currentRoute !== "order" && (
        <FloatingAIChat whatsappNumber={landingData.settings.whatsapp_number} />
      )}

      {/* Client-side Rule-based Brief & AI Prompt Builder Modal */}
      <BriefBuilderModal
        isOpen={briefModalOpen}
        onClose={() => setBriefModalOpen(false)}
        whatsappNumber={landingData.settings.whatsapp_number}
      />
    </div>
  );
}
