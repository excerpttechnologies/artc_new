import CareerApplicationForm from "../../components/CareerApplicationForm";
import PageLayout from "../../components/PageLayout";
import { getAll } from "../../lib/db";
import siteData from "../../siteData";
import styles from "./Careers.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Careers | AR TECHNO CRAFT", description: "Career opportunities at AR TECHNO CRAFT." };

export default async function CareersPage() {
  const [jobs, settings] = await Promise.all([getAll("careers"), getAll("settings")]);
  const visibleJobs = jobs
    .filter((job) => job.visible !== false)
    .sort((left, right) => (left.sortOrder ?? 0) - (right.sortOrder ?? 0));
  const siteSettings = settings.find((item) => item.id === "site-settings") || {};
  const careerPage = siteSettings.careersPage || siteData.careersPage;
  const email = siteSettings.email || "";
  const bannerEyebrow = careerPage.bannerEyebrow || siteData.careersPage.bannerEyebrow;
  const bannerHeading = careerPage.bannerHeading || siteData.careersPage.bannerHeading;
  const bannerText = careerPage.bannerText || siteData.careersPage.bannerText;

  return (
    <PageLayout
      title={careerPage.title}
      heroContent={
        <section aria-label={bannerEyebrow} className={styles.banner}>
          <p className={styles.bannerEyebrow}>{bannerEyebrow}</p>
          <h3 className={styles.bannerHeading}>{bannerHeading}</h3>
          <p className={styles.bannerText}>{bannerText}</p>
        </section>
      }
    >
      <p className={styles.intro}>{careerPage.introLine}</p>
      {visibleJobs.length ? (
        <ul className={`about-bullets ${styles.openings}`}>
          {visibleJobs.map((job) => <li key={job.id}>{job.title}</li>)}
        </ul>
      ) : <p>{careerPage.noOpeningsMessage}</p>}
      <p className={styles.cvLine}>
        {careerPage.forwardCvLine}{" "}
        <a href={`mailto:${email}`}>{email}</a>
      </p>
      <CareerApplicationForm jobs={visibleJobs} config={careerPage.form} />
    </PageLayout>
  );
}
