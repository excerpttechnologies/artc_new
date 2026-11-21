import Link from "next/link";
import { getAll } from "../../../lib/db";
import styles from "./dashboard.module.css";

export const dynamic = "force-dynamic";

function StatCard({ label, value, detail, href, icon }) {
  return (
    <Link className={styles.statCard} href={href}>
      <div className={styles.statTop}>
        <span>{label}</span>
        <span className={styles.statIcon} aria-hidden="true">{icon}</span>
      </div>
      <strong>{value}</strong>
      <small>{detail}</small>
    </Link>
  );
}

export default async function AdminDashboard() {
  const [products, categories, gallery, careers, enquiries, applications] = await Promise.all([
    getAll("products"),
    getAll("categories"),
    getAll("gallery"),
    getAll("careers"),
    getAll("enquiries"),
    getAll("applications"),
  ]);
  const visibleProducts = products.filter((product) => product.visible !== false).length;
  const newEnquiries = enquiries.filter(
    (enquiry) => !enquiry.status || enquiry.status === "New",
  ).length;
  const recentEnquiries = [...enquiries]
    .sort((left, right) => {
      const leftDate = new Date(left.createdAt || left.receivedAt || 0).getTime();
      const rightDate = new Date(right.createdAt || right.receivedAt || 0).getTime();
      return rightDate - leftDate;
    })
    .slice(0, 6);

  return (
    <div className={styles.dashboard}>
      <div className={styles.pageHeading}>
        <div>
          <p>OVERVIEW</p>
          <h1>Dashboard</h1>
          <span>Manage your website content and incoming enquiries.</span>
        </div>
        <Link href="/" target="_blank" rel="noopener noreferrer" className={styles.openSite}>
          Open website <span aria-hidden="true">↗</span>
        </Link>
      </div>

      <section className={styles.stats} aria-label="Website overview">
        <StatCard
          label="Total products"
          value={products.length}
          detail={`${visibleProducts} visible on website`}
          href="/admin/products"
          icon="▧"
        />
        <StatCard
          label="Visible products"
          value={visibleProducts}
          detail="Published products"
          href="/admin/products"
          icon="◉"
        />
        <StatCard
          label="Categories"
          value={categories.length}
          detail="Product categories"
          href="/admin/categories"
          icon="◫"
        />
        <StatCard
          label="Gallery images"
          value={gallery.filter((item) => item.mediaType !== "video").length}
          detail="Moulds and company images"
          href="/admin/gallery"
          icon="▣"
        />
        <StatCard
          label="New enquiries"
          value={newEnquiries}
          detail={`${enquiries.length} total enquiries`}
          href="/admin/enquiries"
          icon="✉"
        />
        <StatCard
          label="Open careers"
          value={careers.filter((career) => career.visible !== false).length}
          detail="Visible job openings"
          href="/admin/careers"
          icon="▤"
        />
        <StatCard
          label="Applications"
          value={applications.length}
          detail="Received applications"
          href="/admin/applications"
          icon="▱"
        />
      </section>

      <section className={styles.recent}>
        <div className={styles.sectionHeading}>
          <div><h2>Quick links</h2><p>Common content management tasks.</p></div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, padding: 18 }}>
          <Link className={styles.openSite} href="/admin/products?add=1">Add product</Link>
          <Link className={styles.openSite} href="/admin/gallery">Add image</Link>
          <Link className={styles.openSite} href="/" target="_blank" rel="noopener noreferrer">View site</Link>
        </div>
      </section>

      <section className={styles.recent}>
        <div className={styles.sectionHeading}>
          <div>
            <h2>Recent enquiries</h2>
            <p>Latest messages from your website visitors.</p>
          </div>
          <Link href="/admin/enquiries">View all <span aria-hidden="true">→</span></Link>
        </div>
        {recentEnquiries.length === 0 ? (
          <div className={styles.empty}>
            <span aria-hidden="true">✉</span>
            <strong>No enquiries yet</strong>
            <p>New contact form and chat enquiries will appear here.</p>
          </div>
        ) : (
          <div className={styles.tableWrap}>
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Enquiry</th>
                  <th>Received</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentEnquiries.map((enquiry) => (
                  <tr key={enquiry.id}>
                    <td>{enquiry.name || "Website visitor"}</td>
                    <td>{enquiry.product || enquiry.lookingFor || enquiry.subject || "General enquiry"}</td>
                    <td>{enquiry.createdAt || enquiry.receivedAt || "—"}</td>
                    <td><span className={styles.status}>{enquiry.status || "New"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
