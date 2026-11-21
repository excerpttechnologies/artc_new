import ImageLightboxGrid from "../../components/ImageLightboxGrid";
import PageLayout from "../../components/PageLayout";
import PublicPageSections from "../../components/PublicPageSections";
import { notFound } from "next/navigation";
import { getById } from "../../lib/db";
import { getPageMetadata } from "../../lib/pageMetadata";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return getPageMetadata("infrastructure", { title: "AR-TECHNO- CRAFT", description: "Infrastructure" });
}

export default async function InfrastructurePage() {
  const page = await getById("pages", "infrastructure");
  if (page?.visible === false) notFound();
  const sections = page?.sections || [];
  const tableSections = sections.filter((section) => section.type === "table");
  const gallerySection = sections.find((section) => section.type === "gallery");
  const otherSections = sections.filter((section) => !["text", "table", "gallery"].includes(section.type));
  const images = (page?.images || []).map((image) => ({
    src: image.image,
    alt: image.caption || "Infrastructure",
  }));
  const galleryImages = (gallerySection?.items || [])
    .filter((image) => image.visible !== false && image.image)
    .map((image) => ({ src: image.image, alt: image.caption || "Infrastructure" }));
  return (
    <PageLayout title={page?.title || "Infrastructure"} heroImage={page?.heroImage || "/assets/images/Gallery/images/moulds/thumb/opti/54.webp"} heroAlt="Infrastructure Banner">
      {sections.filter((section) => section.type === "text" && section.visible !== false).map((section, index) => <p key={`${section.heading || "text"}-${index}`}>{section.text}</p>)}
      {gallerySection ? <>
        {gallerySection.heading && <h3 className="detail-section-title">{gallerySection.heading}</h3>}
        <ImageLightboxGrid className="infrastructure-grid" itemClassName="infrastructure-item" images={galleryImages} />
      </> : <ImageLightboxGrid className="infrastructure-grid" itemClassName="infrastructure-item" images={images} />}
      {tableSections.length > 0 ? <PublicPageSections pageTitle={page?.title || "Infrastructure"} sections={tableSections} /> : (page?.tables || []).map((table) => (
        <section key={table.title} style={{ margin: "28px 0", overflowX: "auto" }}>
          <h3 className="detail-section-title">{table.title}</h3>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead><tr>{table.columns.map((column) => <th key={column} style={{ padding: 10, border: "1px solid #ddd", textAlign: "left" }}>{column}</th>)}</tr></thead>
            <tbody>{table.rows.map((row, index) => <tr key={`${row.machine}-${index}`}>{table.columns.map((column) => {
              const field = column === "Machine / Make" ? (row.process ? "machine" : "machine") :
                column === "Specification" ? "specification" :
                column === "Process" ? "process" :
                column === "Machine" ? "machine" :
                column === "Tonnage" ? "tonnage" :
                column === "Make" ? "make" :
                column === "Shot Weight" ? "shotWeight" :
                column === "Tie-bar Distance" ? "tieBarDistance" : column.toLowerCase();
              const value = row[field] || "";
              return <td key={column} style={{ padding: 10, border: "1px solid #ddd" }}>{value}</td>;
            })}</tr>)}</tbody>
          </table>
        </section>
      ))}
      <PublicPageSections pageTitle={page?.title || "Infrastructure"} sections={otherSections} />
    </PageLayout>
  );
}
