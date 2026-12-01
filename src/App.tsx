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

function getRouteFromPathname(pathname: string): AppRoute {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  if (normalized === "/aplikasi" || normalized === "/saas") return "saas";
  if (normalized === "/privasi" || normalized === "/privacy-policy") return "privacy";
  if (normalized === "/syarat-ketentuan" || normalized === "/terms") return "terms";
  return "home";
}

function getPathnameForRoute(route: AppRoute): string {
  switch (route) {
    case "saas":
      return "/aplikasi";
    case "privacy":
      return "/privasi";
    case "terms":
      return "/syarat-ketentuan";
    default:
      return "/";
  }
}

export default function App() {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() =>
    getRouteFromPathname(window.location.pathname)
  );

  useEffect(() => {
    const handlePopState = () => {
      setCurrentRoute(getRouteFromPathname(window.location.pathname));
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const handleNavigate = useCallback((route: AppRoute, hash?: string) => {
    const targetPath = getPathnameForRoute(route);
    const nextUrl = hash ? `${targetPath}${hash}` : targetPath;

    if (`${window.location.pathname}${window.location.hash}` !== nextUrl) {
      window.history.pushState({}, "", nextUrl);
    }

    setCurrentRoute(route);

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
  }, []);

  return (
    <div className="min-h-screen flex flex-col justify-between selection:bg-rose-500 selection:text-white">
      {/* Sticky Header Nav */}
      <Header currentRoute={currentRoute} onNavigate={handleNavigate} />

      {/* Main View Content */}
      <main className="flex-grow">
        {currentRoute === "home" && (
          <>
            <Hero />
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
