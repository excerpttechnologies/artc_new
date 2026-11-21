"use client";

import { useState } from "react";
import Link from "next/link";
import Logo from "./Logo";
import siteData from "../siteData";

function Dropdown({ item, icon, openMenu, setOpenMenu, onNavigate }) {
  const isOpen = openMenu === item.id;

  return (
    <li className={`has-sub${isOpen ? " open" : ""}`}>
      <Link href={item.href} onClick={onNavigate}>{item.label}</Link>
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
          <li key={child.href}><Link href={child.href} onClick={onNavigate}>{child.label}</Link></li>
        ))}
      </ul>
    </li>
  );
}

export default function Header({ config, settings }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState(null);
  const brandName = settings?.brandName?.trim() || siteData.brand.name;
  const brandSubline = settings?.brandSubline ?? siteData.brand.subline;
  const showBrandSubline = settings?.showBrandSubline ?? siteData.brand.showSubline;
  const closeMenu = () => {
    setMenuOpen(false);
    setOpenMenu(null);
  };
  return (
    <header className="hed-row">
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
            />
          ) : (
            <li className={item.mobileOnly ? "m-only" : ""} key={item.id}>
              <Link href={item.href} onClick={closeMenu}>{item.label}</Link>
            </li>
          ))}
        </ul>
      </div>
    </header>
  );
}
