"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import BackToTopButton from "./BackToTopButton";
import ChatAssistant from "./ChatAssistant";
import Footer from "./Footer";
import FloatingContactButton from "./FloatingContactButton";
import Header from "./Header";
import TopBar from "./TopBar";
import WhatsAppButton from "./WhatsAppButton";
import { BrochureActionContext } from "./BrochureActionContext";

export default function PublicSiteChrome({ children, settings, siteData, footerData, brochure, brochureAction, publicFontVariables }) {
  const pathname = usePathname();
  const isAdminRoute = pathname === "/admin" || pathname?.startsWith("/admin/");
  const [isContactOpen, setIsContactOpen] = useState(false);

  useEffect(() => {
    if (isAdminRoute || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const sections = Array.from(
      document.querySelectorAll(".public-site main section:not([data-no-reveal])"),
    );
    if (!("IntersectionObserver" in window)) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -24px 0px" },
    );

    sections.forEach((section) => {
      section.classList.add("public-reveal");
      observer.observe(section);
    });

    return () => {
      observer.disconnect();
      sections.forEach((section) => section.classList.remove("public-reveal", "is-visible"));
    };
  }, [isAdminRoute, pathname]);
  const floatingContact = (
    <FloatingContactButton
      settings={settings}
      config={siteData}
      isOpen={isContactOpen}
      onOpenChange={setIsContactOpen}
    />
  );

  if (isAdminRoute) return <>{children}{floatingContact}</>;

  return (
    <div className={`public-site ${publicFontVariables}`}>
      <BrochureActionContext.Provider value={{ brochure, brochureAction }}>
        <>
          <TopBar
            settings={settings}
            config={siteData.topBar}
            socialLinks={siteData.socialLinks}
            onOpenContact={() => setIsContactOpen(true)}
          />
          <Header config={siteData.header} settings={settings} />
          {children}
          <WhatsAppButton settings={settings} config={siteData.whatsapp} />
          <ChatAssistant
            configuredFlow={settings?.chatFlow}
            settings={settings}
            isHomePage={pathname === "/"}
          />
          <BackToTopButton config={siteData.backToTop} />
          <Footer data={footerData} site={siteData} settings={settings} />
          {floatingContact}
        </>
      </BrochureActionContext.Provider>
    </div>
  );
}
