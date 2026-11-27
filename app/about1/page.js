import Image from "next/image";
import PageLayout from "../../components/PageLayout";
import PublicPageSections from "../../components/PublicPageSections";
import { notFound } from "next/navigation";
import { getById } from "../../lib/db";
import { getPageMetadata } from "../../lib/pageMetadata";
import { isLocalImageSource } from "../../lib/imageSource";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return getPageMetadata("values", { title: "AR-TECHNO- CRAFT", description: "Values" });
}

export default async function ValuesPage() {
  const page = await getById("pages", "values");
  if (page?.visible === false) notFound();
  const sections = (page?.sections || []).filter((section) => section.visible !== false);
  const extras = sections.filter((section) => !["values", "cards", "value"].includes(section.type));
  return (
    <PageLayout title={page?.title || "Values"} heroImage={page?.heroImage || "/assets/images/values_1-Bq2m-76r.jpg"}>
      <div className="values-grid">
        {sections.flatMap((section, index) => {
          const values = section.type === "values" || section.type === "cards"
            ? section.items || []
            : section.type === "value" ? [section] : [];
          return values.filter((value) => value.visible !== false).map((value, valueIndex) => (
            <article className="value-card" key={`${value.heading || value.title || "value"}-${index}-${valueIndex}`}>
              {value.image && (isLocalImageSource(value.image)
                ? <Image src={value.image} alt={value.heading || value.title || ""} width={300} height={300} sizes="150px" loading="lazy" />
                : <img src={value.image} alt={value.heading || value.title || ""} />)}
              <p>{value.heading || value.title}</p>
              {value.text && <p>{value.text}</p>}
            </article>
          ));
        })}
      </div>
      <PublicPageSections pageTitle={page?.title || "Values"} sections={extras} />
    </PageLayout>
  );
}
