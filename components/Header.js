"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "./Logo";
import siteData from "../siteData";

function getPathname(href) {
  return href.split(/[?#]/, 1)[0] || "/";
}

function isPathActive(pathname, href) {
  const targetPath = getPathname(href);
  return pathname === targetPath || (targetPath !== "/" && pathname.startsWith(`${targetPath}/`));
}

function Dropdown({ item, icon, openMenu, setOpenMenu, onNavigate, pathname }) {
  const isOpen = openMenu === item.id;
  const isActive = isPathActive(pathname, item.href)
    || item.children.some((child) => isPathActive(pathname, child.href));

  return (
    <li className={`has-sub${isOpen ? " open" : ""}${isActive ? " is-active" : ""}`}>
      <Link
        className={isActive ? "is-active" : undefined}
        href={item.href}
        aria-current={pathname === getPathname(item.href) ? "page" : undefined}
        onClick={onNavigate}
      >
        {item.label}
      </Link>
      <button
        className="submenu-toggle"
        type="button"
        aria-label={item.submenuLabel}
        aria-expanded={isOpen}
        onClick={() => setOpenMenu(isOpen ? null : item.id)}
      >
        <i className={icon} aria-hidden="true" />
      </button>
      <ul className="sub">
        {item.children.map((child) => (
          <li key={child.href}>
            <Link
              className={isPathActive(pathname, child.href) ? "is-active" : undefined}
              href={child.href}
              aria-current={pathname === getPathname(child.href) ? "page" : undefined}
              onClick={onNavigate}
            >
              {child.label}
            </Link>
          </li>
        ))}
      </ul>
    </li>
  );
}

export default function Header({ config, settings }) {
  const pathname = usePathname() || "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const brandName = settings?.brandName?.trim() || siteData.brand.name;
  const brandSubline = settings?.brandSubline ?? siteData.brand.subline;
  const showBrandSubline = settings?.showBrandSubline ?? siteData.brand.showSubline;
  const closeMenu = () => {
    setMenuOpen(false);
    setOpenMenu(null);
  };

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > 8);
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

  return (
    <header className={`hed-row${isScrolled ? " is-scrolled" : ""}`}>
      <div className="container head-in">
        <Logo
          href={config.homeHref}
          ariaLabel="AR Techno Craft home"
          image={config.logo}
          imageAlt={config.logoAlt}
          name={brandName}
          subline={brandSubline}
          showSubline={showBrandSubline}
          priority
          onClick={closeMenu}
        />
        <button
          className="menu-btn"
          type="button"
          aria-label={config.menuButtonLabel}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <i className={config.menuIcon} aria-hidden="true" />
        </button>
        <ul className={`navigation${menuOpen ? " open" : ""}`}>
          {config.menuItems.map((item) => item.children?.length ? (
            <Dropdown
              key={item.id}
              item={item}
              icon={config.submenuIcon}
              openMenu={openMenu}
              setOpenMenu={setOpenMenu}
              onNavigate={closeMenu}
              pathname={pathname}
            />
          ) : (
            <li
              className={`${item.mobileOnly ? "m-only" : ""}${isPathActive(pathname, item.href) ? " is-active" : ""}`.trim()}
              key={item.id}
            >
              <Link
                className={isPathActive(pathname, item.href) ? "is-active" : undefined}
                href={item.href}
                aria-current={pathname === getPathname(item.href) ? "page" : undefined}
                onClick={closeMenu}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
