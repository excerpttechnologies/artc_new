import ContactForm from "../../components/ContactForm";
import PageLayout from "../../components/PageLayout";
import PublicPageSections from "../../components/PublicPageSections";
import { notFound } from "next/navigation";
import { getAll } from "../../lib/db";
import { getPageMetadata } from "../../lib/pageMetadata";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return getPageMetadata("contact", { title: "AR-TECHNO- CRAFT", description: "Contact Us" });
}

export default async function ContactPage() {
  const [settingsList, pageList] = await Promise.all([getAll("settings"), getAll("pages")]);
  const settings = settingsList.find((item) => item.id === "site-settings") || {};
  const page = pageList.find((item) => item.id === "contact") || {};
  if (page.visible === false) notFound();
  const contactHeading = settings.companyName || "AR Techno Craft";
  const address = settings.address || "";
  const phone = settings.phone || "";
  const phoneHref = settings.phoneE164 ? `tel:${settings.phoneE164}` : "";
  const email = settings.email || "";
  const emailHref = email ? `mailto:${email}` : "";
  const website = settings.website || "";
  const pageSections = page.sections || [];
  const enquirySection = pageSections.find((section) => section.type === "text" && section.visible !== false);

  return (
    <PageLayout
      title={page.title || "Contact Us"}
      heroImage={page.heroImage || "/assets/images/Contact/inner-bann/opti/contact.webp"}
      heroAlt="Contact Banner"
    >
      <PublicPageSections pageTitle={page.title || "Contact Us"} sections={pageSections.filter((section) => section.type !== "contact" && section !== enquirySection)} />
      <div className="contact-columns">
        <section className="contact-details" id="office-details">
          <h4>{contactHeading}</h4>
          <p>
            {address}
            {settings.contactPerson && <><br /><strong>Contact person:</strong> {settings.contactPerson}</>}
            <br />
            <strong>Phone No:</strong> <a href={phoneHref}>{phone}</a>
            <br />
            <strong>Email-Id:</strong> <a href={emailHref}>{email}</a>
            <br />
            <strong>Web:</strong> {website}
            {settings.workingHours && <><br /><strong>Working hours:</strong> {settings.workingHours}</>}
          </p>
          <iframe
            className="contact-map"
            src={settings.mapEmbedUrl || ""}
            title="AR Techno Craft location map"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </section>
        <section className="contact-form-section">
          <h4>{enquirySection?.heading || "Enquiry"}</h4>
          {enquirySection?.text && <p>{enquirySection.text}</p>}
          <ContactForm successMessage={settings.contactFormSuccessMessage} />
        </section>
      </div>
    </PageLayout>
  );
}
