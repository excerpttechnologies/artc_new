import Image from "next/image";
import Sidebar from "./Sidebar";
import { getAll } from "../lib/db";
import { isLocalImageSource } from "../lib/imageSource";

const knownHeroDimensions = {
  "/assets/images/company_profile_1-CVaGTy2M.jpg": { width: 8535, height: 3767 },
  "/assets/images/values_1-Bq2m-76r.jpg": { width: 6544, height: 2869 },
  "/assets/images/certicates_1-Dua14a-F.jpg": { width: 5376, height: 2427 },
};

export default async function PageLayout({ title, heroImage, heroAlt = "", heroContent, heroClassName = "", children }) {
  const settings = (await getAll("settings")).find((item) => item.id === "site-settings");
  const heroImageDimensions = isLocalImageSource(heroImage)
    ? knownHeroDimensions[heroImage] || { width: 1600, height: 900 }
    : null;
  return (
    <main className="about-layout">
      <div className="about-main">
        {heroContent ? (
          <div className="about-hero">{heroContent}</div>
        ) : heroImage ? (
          <div className={`about-hero ${heroClassName}`.trim()}>
            {heroImageDimensions
              ? <Image
                src={heroImage}
                alt={heroAlt}
                width={heroImageDimensions.width}
                height={heroImageDimensions.height}
                sizes="(max-width: 860px) 100vw, 75vw"
                preload
              />
              : <img src={heroImage} alt={heroAlt} />}
          </div>
        ) : null}
        <h2 className="about-title">{title}</h2>
        {children}
      </div>
      <Sidebar settings={settings} />
    </main>
  );
}
