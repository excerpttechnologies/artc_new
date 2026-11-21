import { notFound } from "next/navigation";
import PageLayout from "./PageLayout";
import PublicPageSections from "./PublicPageSections";
import { getById } from "../lib/db";

export default async function ContentDataPage({ pageId, fallbackTitle, fallbackImage }) {
  const page = await getById("pages", pageId);
  if (page?.visible === false) notFound();
  const title = page?.title || fallbackTitle;
  return (
    <PageLayout title={title} heroImage={page?.heroImage || fallbackImage}>
      <PublicPageSections pageTitle={title} sections={page?.sections || []} />
    </PageLayout>
  );
}
