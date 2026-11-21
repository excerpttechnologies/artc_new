"use client";

import { usePathname } from "next/navigation";
import BackToTopButton from "./BackToTopButton";
import ChatAssistant from "./ChatAssistant";
import Footer from "./Footer";
import Header from "./Header";
import TopBar from "./TopBar";
import WhatsAppButton from "./WhatsAppButton";
import { BrochureActionContext } from "./BrochureActionContext";

export default function PublicSiteChrome({ children, settings, siteData, footerData, brochure, brochureAction }) {
  const pathname = usePathname();
  const isAdminRoute = pathname === "/admin" || pathname?.startsWith("/admin/");

  if (isAdminRoute) return children;

  return (
    <BrochureActionContext.Provider value={{ brochure, brochureAction }}>
      <>
        <TopBar settings={settings} config={siteData.topBar} socialLinks={siteData.socialLinks} />
        <Header config={siteData.header} settings={settings} />
        {children}
        <WhatsAppButton settings={settings} config={siteData.whatsapp} />
        <ChatAssistant configuredFlow={settings?.chatFlow} settings={settings} />
        <BackToTopButton config={siteData.backToTop} />
        <Footer data={footerData} site={siteData} settings={settings} />
      </>
    </BrochureActionContext.Provider>
  );
}
