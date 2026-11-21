import siteData from "../siteData";
import { getPublicBrochureAction } from "../lib/brochureServer";

export default function Sidebar({ variant = "standard", settings }) {
  const brochure = settings?.brochure || siteData.brochure;
  const brochureAction = getPublicBrochureAction(brochure);
  const industries = settings?.industries || siteData.sidebar.industries;
  const industriesLabel = settings?.industriesLabel || siteData.sidebar.industriesLabel;
  if (variant === "gallery") {
    return (
      <aside className="gallery-sidebar">
        <div className="gallery-sidebar-card">
          <h3 className="gallery-sidebar-title">{industriesLabel}</h3>
          <ul className="gallery-sidebar-list">
            {industries.map((industry) => (
              <li key={industry.name}><i className={`fa ${industry.icon} icon9`} aria-hidden="true" />{industry.name}</li>
            ))}
          </ul>
        </div>
        {brochureAction && <a className="gallery-brochure" href={brochureAction.href} target={brochureAction.target} rel={brochureAction.rel} download={brochureAction.download}>
          <i className={brochure.icon} aria-hidden="true" />
          <span>{brochure.label}</span>
        </a>}
      </aside>
    );
  }

  return (
    <aside className="about-industries">
      <h3>{industriesLabel}</h3>
      <ul>
        {industries.map((industry) => (
          <li key={industry.name}><i className={`fa ${industry.icon}`} aria-hidden="true" />{industry.name}</li>
        ))}
      </ul>
      {brochureAction && <a className="brochure-button" href={brochureAction.href} target={brochureAction.target} rel={brochureAction.rel} download={brochureAction.download}>
        <i className={brochure.icon} aria-hidden="true" />
        {brochure.label}
      </a>}
    </aside>
  );
}
