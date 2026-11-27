import Link from "next/link";

export default function TopBar({ settings, config, socialLinks: configuredSocialLinks, onOpenContact }) {
  const configuredTopBar = settings?.topBar || {};
  if ((configuredTopBar.enabled ?? config.enabled) === false) return null;

  const links = Array.isArray(configuredTopBar.links)
    ? configuredTopBar.links
    : Array.isArray(settings?.topBarLinks)
      ? settings.topBarLinks
      : config.links;
  const showIcons = configuredTopBar.showIcons ?? config.showIcons;
  const socialSource = settings?.socialLinks ?? configuredSocialLinks;
  const socialLinks = (Array.isArray(socialSource) ? socialSource : [])
    .filter((item) => item && item.visible !== false && item.showInTopBar === true && item.label && item.icon && item.url);
  const visibleLinks = links.filter((item) =>
    item && item.visible !== false && item.label && (item.href || item.url),
  );

  return (
    <div className="toprow">
      <div className="container">
        <nav className="topbar-content" aria-label={config.ariaLabel}>
          {showIcons && socialLinks.length > 0 && (
            <ul className="topbar-socials">
              {socialLinks.map((item) => (
                <li key={item.id || item.label}>
                  <a
                    href={item.url}
                    aria-label={`${item.label}: open office contact details`}
                    aria-haspopup="dialog"
                    onClick={(event) => {
                      event.preventDefault();
                      onOpenContact?.();
                    }}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <i className={item.icon} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          )}
          {visibleLinks.length > 0 && (
            <ul className="topbar-links">
              {visibleLinks.map((item) => {
                const href = item.href || item.url;
                return (
                  <li key={item.id || `${href}-${item.label}`}>
                    <Link href={href}>{item.label}</Link>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>
      </div>
    </div>
  );
}
