import { notFound } from "next/navigation";
import PageLayout from "../../../components/PageLayout";
import ImageLightboxGrid from "../../../components/ImageLightboxGrid";
import styles from "../../../components/IndustryGallery.module.css";
import industries from "../../../data/industries.json";

export function generateStaticParams() {
  return industries.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const industry = industries.find((item) => item.slug === slug);
  return industry
    ? { title: `${industry.title} | AR TECHNO CRAFT`, description: industry.description }
    : { title: "Industry not found | AR TECHNO CRAFT" };
}

export default async function IndustryPage({ params }) {
  const { slug } = await params;
  const industry = industries.find((item) => item.slug === slug);
  if (!industry) notFound();

  return (
    <PageLayout title={industry.title}>
      <p>{industry.description}</p>
      <ImageLightboxGrid
        images={industry.images}
        className={styles.grid}
        itemClassName={styles.card}
        imageClassName={styles.image}
        imageFrameClassName={styles.imageFrame}
        captionClassName={styles.caption}
        useNextImage
        imageWidth={800}
        imageHeight={600}
        sizes="(max-width: 560px) 90vw, (max-width: 860px) 44vw, 25vw"
      />
    </PageLayout>
  );
}
