import PageLayout from "../../components/PageLayout";
import PublicPageSections from "../../components/PublicPageSections";
import { notFound } from "next/navigation";
import { getById } from "../../lib/db";
import { getPageMetadata } from "../../lib/pageMetadata";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return getPageMetadata("clients", { title: "AR-TECHNO- CRAFT", description: "Clients" });
}

export default async function ClientsPage() {
  const page = await getById("pages", "clients");
  if (page?.visible === false) notFound();
  const sections = page?.sections || [];
  const logoSection = sections.find((section) => ["logoGrid", "clientCarousel"].includes(section.type) && section.visible !== false);
  const clientLogos = (logoSection?.items || page?.items || []).filter((client) => client.visible !== false);
  return (
    <PageLayout title={page?.title || "Clients"} heroImage={page?.heroImage || "/assets/images/clients-Bm6C7IKY.jpg"}>
      {(page?.sections || []).filter((section) => section.type === "text" && section.visible !== false).map((section, index) => <p key={`${section.heading || "section"}-${index}`}>{section.text}</p>)}
      <PublicPageSections pageTitle={page?.title || "Clients"} sections={sections.filter((section) => !["text", "logoGrid", "clientCarousel"].includes(section.type))} />
      <ul className="clients-grid">
        {clientLogos.map((client) => (
          <li key={client.name}>
            <span>{client.image ? <img src={client.image} alt={client.name} /> : <strong>{client.name}</strong>}</span>
          </li>
        ))}
      </ul>
    </PageLayout>
  );
}
