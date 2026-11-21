import PageLayout from "../../components/PageLayout";
import PublicPageSections from "../../components/PublicPageSections";
import { notFound } from "next/navigation";
import { getById } from "../../lib/db";
import { getPageMetadata } from "../../lib/pageMetadata";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return getPageMetadata("certificates", { title: "Certificates | AR TECHNO CRAFT", description: "AR TECHNO CRAFT certifications." });
}

export default async function CertificatesPage() {
  const page = await getById("pages", "certificates");
  if (page?.visible === false) notFound();
  const sections = page?.sections || [];
  return (
    <PageLayout title={page?.title || "Certificates"} heroImage={page?.heroImage || "/assets/images/certify3.webp"}>
      <PublicPageSections pageTitle={page?.title || "Certificates"} sections={sections} />
    </PageLayout>
  );
}
