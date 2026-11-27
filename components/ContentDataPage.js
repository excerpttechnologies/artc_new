import { notFound } from "next/navigation";
import PageLayout from "./PageLayout";
import PublicPageSections from "./PublicPageSections";
import MouldDesignGallery from "./MouldDesignGallery";
import { getById } from "../lib/db";

export default async function ContentDataPage({ pageId, fallbackTitle, fallbackImage, fallbackAlt = "", children }) {
  const page = await getById("pages", pageId);
  if (page?.visible === false) notFound();
  const title = page?.title || fallbackTitle;
  return (
    <PageLayout
      title={title}
      heroImage={page?.heroImage || fallbackImage}
      heroAlt={page?.heroAlt || fallbackAlt || (pageId === "mould-design" ? "3D injection mould design" : "")}
      heroClassName={pageId === "mould-design" ? "mould-design-hero" : ""}
    >
      <PublicPageSections pageTitle={title} sections={page?.sections || []} />
      {page?.gallery && <MouldDesignGallery gallery={page.gallery} />}
      {children}
    </PageLayout>
  );
}
