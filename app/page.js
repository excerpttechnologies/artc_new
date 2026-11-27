import HomePageContent from "../components/HomePageContent";
import DesignNotesSection from "../components/DesignNotesSection";
import MarqueeStrip from "../components/MarqueeStrip";
import { notFound } from "next/navigation";
import { getById } from "../lib/db";
import { loadHomePageData, readContentFile } from "../lib/contentFiles";

export const dynamic = "force-dynamic";

function getCertificatesPageImage(page) {
  const item = (page?.sections || [])
    .filter((section) => section.type === "certificateGrid" && section.visible !== false)
    .flatMap((section) => section.items || [])
    .find((certificate) => certificate.visible !== false && certificate.image);
  return item?.image || "";
}

export async function generateMetadata() {
  const site = await readContentFile("site");
  return site.homeMetadata;
}

export default async function Home() {
  const [page, certificatesPage] = await Promise.all([
    getById("pages", "home"),
    getById("pages", "certificates"),
  ]);
  if (page?.visible === false) notFound();
  const data = await loadHomePageData();
  const heroSection = page?.sections?.find((section) => section.type === "slides" && section.visible !== false);
  const heroSlides = heroSection ? {
    ...data.heroSlides,
    images: (heroSection.items || [])
      .filter((slide) => slide.visible !== false)
      .map((slide, index) => ({ ...slide, id: slide.id || `home-hero-${index + 1}` })),
  } : data.heroSlides;
  const homeBottom = page?.homeBottom;
  const certificateImage = getCertificatesPageImage(certificatesPage);
  const resolvedHomeBottom = homeBottom ? {
    ...homeBottom,
    certification: {
      ...homeBottom.certification,
      image: homeBottom.certification.useCertificatesPageImage
        ? certificateImage || homeBottom.certification.image
        : homeBottom.certification.image,
    },
  } : null;
  return (
    <HomePageContent
      data={{ ...data, heroSlides }}
      marquee={<MarqueeStrip facilitiesCarousel={page?.facilitiesCarousel} />}
      homeBottom={resolvedHomeBottom}
      homeHighlights={page?.homeHighlights}
      designNotes={<DesignNotesSection />}
    />
  );
}
