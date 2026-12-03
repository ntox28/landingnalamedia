import { useState, useEffect, useCallback } from "react";
import { AppRoute } from "./types";
import Header from "./components/Header";
import Hero from "./components/Hero";
import Portfolio from "./components/Portfolio";
import Services from "./components/Services";
import WhyChooseUs from "./components/WhyChooseUs";
import HowToOrder from "./components/HowToOrder";
import Testimonials from "./components/Testimonials";
import Location from "./components/Location";
import CTA from "./components/CTA";
import Footer from "./components/Footer";
import FloatingWhatsApp from "./components/FloatingWhatsApp";
import SaasPage from "./components/SaasPage";
import LegalPage from "./components/LegalPage";
import OrderTrackingPage from "./components/OrderTrackingPage";

interface ParsedLocation {
  route: AppRoute;
  tenantSlug: string | null;
}

function parseLocationFromPathname(pathname: string): ParsedLocation {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  if (normalized === "/aplikasi" || normalized === "/saas") {
    return { route: "saas", tenantSlug: null };
  }
  if (normalized === "/cek-order" || normalized === "/track") {
    return { route: "track", tenantSlug: null };
  }
  const trackMatch = /^\/track\/([^/]+)$/.exec(normalized);
  if (trackMatch) {
    try {
      const decoded = decodeURIComponent(trackMatch[1]).trim().slice(0, 120);
      return { route: "track", tenantSlug: decoded || null };
    } catch {
      return { route: "track", tenantSlug: trackMatch[1].trim().slice(0, 120) || null };
    }
  }
  if (normalized === "/privasi" || normalized === "/privacy-policy") {
    return { route: "privacy", tenantSlug: null };
  }
  if (normalized === "/syarat-ketentuan" || normalized === "/terms") {
    return { route: "terms", tenantSlug: null };
  }
  return { route: "home", tenantSlug: null };
}

function getPathnameForRoute(route: AppRoute, tenantSlug?: string | null): string {
  switch (route) {
    case "saas":
      return "/aplikasi";
    case "track":
      if (tenantSlug && tenantSlug.trim()) {
        return `/track/${encodeURIComponent(tenantSlug.trim())}`;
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
  const { route: currentRoute, tenantSlug } = locationState;

  useEffect(() => {
    const handlePopState = () => {
      setLocationState(parseLocationFromPathname(window.location.pathname));
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const handleNavigate = useCallback(
    (route: AppRoute, hash?: string, nextTenantSlug?: string | null) => {
      const resolvedTenantSlug =
        route === "track" ? nextTenantSlug ?? null : null;
      const targetPath = getPathnameForRoute(route, resolvedTenantSlug);
      const nextUrl = hash ? `${targetPath}${hash}` : targetPath;

      if (`${window.location.pathname}${window.location.hash}` !== nextUrl) {
        window.history.pushState({}, "", nextUrl);
      }

      setLocationState({ route, tenantSlug: resolvedTenantSlug });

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

  return (
    <div className="min-h-screen flex flex-col justify-between selection:bg-rose-500 selection:text-white">
      {/* Sticky Header Nav */}
      <Header currentRoute={currentRoute} onNavigate={handleNavigate} />

      {/* Main View Content */}
      <main className="flex-grow">
        {currentRoute === "home" && (
          <>
            <Hero onNavigate={handleNavigate} />
            <Portfolio />
            <Services />
            <WhyChooseUs />
            <HowToOrder />
            <Testimonials />
            <Location />
            <CTA />
          </>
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

      {/* Footer Details */}
      <Footer onNavigate={handleNavigate} />

      {/* CRO Conversion Optimized floating chat button */}
      <FloatingWhatsApp />
    </div>
  );
}
