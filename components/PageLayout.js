import Sidebar from "./Sidebar";
import { getAll } from "../lib/db";

export default async function PageLayout({ title, heroImage, heroAlt = "", heroContent, children }) {
  const settings = (await getAll("settings")).find((item) => item.id === "site-settings");
  return (
    <main className="about-layout">
      <div className="about-main">
        {heroContent ? (
          <div className="about-hero">{heroContent}</div>
        ) : heroImage ? (
          <div className="about-hero">
            <img src={heroImage} alt={heroAlt} />
          </div>
        ) : null}
        <h2 className="about-title">{title}</h2>
        {children}
      </div>
      <Sidebar settings={settings} />
    </main>
  );
}
