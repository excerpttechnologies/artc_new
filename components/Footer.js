import Link from "next/link";
import Logo from "./Logo";

const hasText = (value) => typeof value === "string" && value.trim().length > 0;

export default function Footer({ data, site, settings }) {
  const brandName = settings?.brandName?.trim() || site.brand?.name || data.companyName;
  const brandSubline = settings?.brandSubline ?? site.brand?.subline;
  const showBrandSubline = settings?.showBrandSubline ?? site.brand?.showSubline;
  const tagline = settings?.footerTagline || data.tagline;
  const socialSource = settings?.socialLinks ?? site.socialLinks;
  const socialLinks = (Array.isArray(socialSource) ? socialSource : [])
    .filter((item) => item && item.visible !== false && item.showInFooter === true && hasText(item.id) && hasText(item.label) && hasText(item.url) && hasText(item.icon));
  const configuredQuickLinks = settings?.footerQuickLinks ?? site.footerQuickLinks;
  const quickLinks = (Array.isArray(configuredQuickLinks) ? configuredQuickLinks : [])
    .filter((item) => item && hasText(item.id) && hasText(item.label) && hasText(item.href));
  const addressLabel = settings?.footerAddress || settings?.address || data.contactInfo.address.label;
  const addressHref = settings?.addressHref || data.contactInfo.address.href;
  const phoneLabel = settings?.footerPhone || settings?.phone || data.contactInfo.phone.label;
  const phoneHref = settings?.phoneE164
    ? site.contactLinkTemplates.phone.replace("{phone}", settings.phoneE164)
    : data.contactInfo.phone.href;
  const emailLabel = settings?.email || data.contactInfo.email.label;
  const departmentEmails = [
    { id: "general", label: "General", email: emailLabel },
    { id: "management", label: "Management", email: "ramchandra@gmail.com" },
    { id: "tool-room", label: "Tool Room", email: "toolroom@gmail.com" },
    { id: "accounts", label: "Accounts", email: "accounts@gmail.com" },
    { id: "production", label: "Production", email: "production@gmail.com" },
  ].filter((item) => hasText(item.email));
  const emailHref = (email) => site.contactLinkTemplates.email.replace("{email}", email);
  const contactItems = [
    { ...data.contactInfo.address, id: "address", label: addressLabel, href: addressHref },
    { ...data.contactInfo.phone, id: "phone", label: phoneLabel, href: phoneHref },
  ].filter((item) => hasText(item.label) && hasText(item.href) && hasText(item.icon));
  const copyright = { ...data.copyright, ...settings?.copyright };
  const legacyCopyright = [
    copyright.symbol,
    copyright.year,
    hasText(copyright.owner) ? `${copyright.owner}.` : "",
    copyright.rightsText,
    copyright.designerPrefix,
  ].filter((part) => hasText(String(part || ""))).join(" ");
  const beforeDesigner = copyright.text || legacyCopyright || copyright.beforeDesigner;
  const designerName = copyright.designerName;
  const designerHref = copyright.designerHref || copyright.designerUrl;
  const hasCopyright = hasText(beforeDesigner) || (hasText(designerName) && hasText(designerHref));

  return (
    <footer className="footer9">
      <div className="footer9-container">
        <div className="footer9-top">
          <div className="footer9-brand">
            <div className="footer9-logo">
              <Logo
                href={site.header.homeHref}
                ariaLabel="AR Techno Craft home"
                image={site.header.logo}
                imageAlt={site.header.logoAlt}
                name={brandName}
                subline={brandSubline}
                showSubline={showBrandSubline}
                wordmarkVariant="footer"
              />
            </div>
            {hasText(tagline) && (
              <p className={`footer9-description9${socialLinks.length === 0 ? " footer9-description9-no-social" : ""}`}>{tagline}</p>
            )}
          </div>
          {quickLinks.length > 0 && (
            <div className="footer9-links9">
              {hasText(data.sectionTitles.quickLinks) && (
                <h4 className="footer9-title9">{data.sectionTitles.quickLinks}</h4>
              )}
              <ul className="footer9-list9">
                {quickLinks.map((item) => (
                  <li key={item.id}>
                    <Link className="footer9-link9" href={item.href}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {(contactItems.length > 0 || departmentEmails.length > 0) && (
            <div className="footer9-contact9">
              {hasText(data.sectionTitles.contactInfo) && (
                <h4 className="footer9-title9">{data.sectionTitles.contactInfo}</h4>
              )}
              {contactItems.map((item) => (
                <div className="contact9-item9" key={item.id}>
                  <i className={`${item.icon} contact9-icon9`} aria-hidden="true" />
                  <a
                    className="contact9-text9"
                    href={item.href}
                    target={item.target}
                    rel={item.rel}
                  >
                    {item.label}
                  </a>
                </div>
              ))}
              {departmentEmails.length > 0 && (
                <div className="footer9-emails">
                  <h5 className="footer9-email-heading">Email Us</h5>
                  <ul className="footer9-email-grid">
                    {departmentEmails.map((item) => (
                      <li className="footer9-email-item" key={item.id}>
                        <span className="footer9-email-label">{item.label}</span>
                        <a className="footer9-email-link" href={emailHref(item.email)}>
                          <i className="fa-solid fa-envelope" aria-hidden="true" />
                          <span>{item.email}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
        {(hasCopyright || socialLinks.length > 0) && (
          <div className="footer9-bottom">
            {hasCopyright && (
              <div className="footer9-copyright9">
                <p className="copyright9-text9">
                  {beforeDesigner}
                  {hasText(designerName) && hasText(designerHref) && (
                    <> <a className="designer9-link9" href={designerHref}>{designerName}</a></>
                  )}
                </p>
              </div>
            )}
            {socialLinks.length > 0 && (
              <div className="footer9-social9">
                {socialLinks.map((item) => (
                  <a
                    className="social9-icon9"
                    href={item.url}
                    key={item.id}
                    aria-label={item.label}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <i className={item.icon} aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </footer>
  );
}
