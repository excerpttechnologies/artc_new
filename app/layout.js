import "./globals.css";
import "./public-theme.css";
import { PT_Sans, Signika } from "next/font/google";
import PublicSiteChrome from "../components/PublicSiteChrome";
import { getAll } from "../lib/db";
import { getPublicBrochureAction } from "../lib/brochureServer";
import { readContentFile } from "../lib/contentFiles";

export const dynamic = "force-dynamic";

const displayFont = Signika({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
  display: "swap",
  preload: false,
});
const bodyFont = PT_Sans({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-body",
  display: "swap",
  preload: false,
});

export async function generateMetadata() {
  const site = await readContentFile("site");
  return site.metadata;
}

export default async function RootLayout({ children }) {
  const settings = (await getAll("settings")).find((item) => item.id === "site-settings") || null;
  const [siteData, footerData] = await Promise.all([
    readContentFile("site"),
    readContentFile("footer"),
  ]);
  const brochure = settings?.brochure || siteData.brochure;
  const brochureAction = getPublicBrochureAction(brochure);
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css?family=Signika|PT+Sans"
          rel="stylesheet"
        />
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"
        />
      </head>
      <body suppressHydrationWarning={true}>
        <PublicSiteChrome
          settings={settings}
          siteData={siteData}
          footerData={footerData}
          brochure={brochure}
          brochureAction={brochureAction}
          publicFontVariables={`${displayFont.variable} ${bodyFont.variable}`}
        >
          {children}
        </PublicSiteChrome>
      </body>
    </html>
  );
}
