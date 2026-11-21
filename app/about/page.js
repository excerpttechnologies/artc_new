import PageLayout from "../../components/PageLayout";
import PublicPageSections from "../../components/PublicPageSections";
import { notFound } from "next/navigation";
import { getById } from "../../lib/db";
import { getPageMetadata } from "../../lib/pageMetadata";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return getPageMetadata("about-us", { title: "AR-TECHNO- CRAFT", description: "Company Profile" });
}

export default async function AboutPage() {
  const page = await getById("pages", "about-us");
  if (page?.visible === false) notFound();
  const sections = page?.sections || [];
  const visibleSections = sections.filter((section) => section.visible !== false);
  const valueSections = visibleSections.filter((section) => ["Vision", "Mission", "Quality Policy"].includes(section.heading));
  const textSections = visibleSections.filter((section) => section.type === "text" && !["Vision", "Mission", "Quality Policy"].includes(section.heading));
  const visualSections = visibleSections.filter((section) => section.type !== "text");
  return (
    <PageLayout title={page?.title || "Company Profile"} heroImage={page?.heroImage || "/assets/images/company_profile_1-CVaGTy2M.jpg"}>
      {textSections.map((section, index) => <p key={`${section.heading || "text"}-${index}`}>{section.text}</p>)}
      {valueSections.length > 0 && (
        <div className="about-values">
          {valueSections.map((section) => <section key={section.heading}><h4>{section.heading}</h4><p>{section.text}</p></section>)}
        </div>
      )}
      <PublicPageSections pageTitle={page?.title || "Company Profile"} sections={visualSections} />
    </PageLayout>
  );
}
