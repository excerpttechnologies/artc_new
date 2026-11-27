import Image from "next/image";
import GalleryGrid from "../../components/GalleryGrid";
import Sidebar from "../../components/Sidebar";
import { getAll } from "../../lib/db";

export const metadata = {
  title: "AR-TECHNO- CRAFT",
  description: "Moulds Gallery",
};

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const [allGallery, settingsList] = await Promise.all([getAll("gallery"), getAll("settings")]);
  const gallery = allGallery.filter((item) => item.visible !== false);
  const moulds = gallery.filter((item) => item.mediaType !== "video").map((item) => ({
    image: item.image,
    label: item.caption,
  }));
  const videos = gallery.filter((item) => item.mediaType === "video");
  return (
    <main className="gallery-layout">
      <div className="gallery-main">
        <div className="gallery-hero">
          <div className="gallery-hero-frame">
            <Image
              src="/moulds/moulds-gallery-feature.webp"
              alt="Precision steel injection mould"
              fill
              sizes="(max-width: 860px) 100vw, 75vw"
              preload
            />
          </div>
        </div>
        <h2 className="gallery-section-title">Moulds</h2>
        <GalleryGrid moulds={moulds} />
        <h2 className="gallery-section-title gallery-videos-title">Videos</h2>
        <div className="gallery-video-grid">
          {videos.map((video) => (
            <div className="gallery-video-wrapper" key={video.id}>
              <video autoPlay muted loop playsInline>
                <source src={video.image} type="video/mp4" />
              </video>
            </div>
          ))}
        </div>
      </div>
      <Sidebar variant="gallery" settings={settingsList.find((item) => item.id === "site-settings")} />
    </main>
  );
}
