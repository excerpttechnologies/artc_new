"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import styles from "./AdminShell.module.css";

const navigation = [
  {
    heading: "OVERVIEW",
    items: [{ label: "Dashboard", href: "/admin", icon: "▦" }],
  },
  {
    heading: "CONTENT",
    items: [
      { label: "Products", href: "/admin/products", icon: "▧" },
      { label: "Categories", href: "/admin/categories", icon: "◫" },
      { label: "Gallery", href: "/admin/gallery", icon: "▣" },
      { label: "Careers", href: "/admin/careers", icon: "▤" },
      { label: "Trash", href: "/admin/trash", icon: "▱" },
      { label: "Activity log", href: "/admin/activity", icon: "◷" },
    ],
  },
  {
    heading: "INBOX",
    items: [
      { label: "Enquiries", href: "/admin/enquiries", icon: "✉", badge: "unread" },
      { label: "Applications", href: "/admin/applications", icon: "▱", badge: "new-applications" },
    ],
  },
  {
    heading: "WEBSITE",
    items: [
      { label: "Home page", href: "/admin/pages/home", icon: "⌂" },
      { label: "About Us page", href: "/admin/pages/about-us", icon: "◉" },
      { label: "Company Profile", href: "/admin/pages/company-profile", icon: "▤" },
      { label: "Values", href: "/admin/pages/values", icon: "✧" },
      { label: "Infrastructure", href: "/admin/pages/infrastructure", icon: "▦" },
      { label: "Clients", href: "/admin/pages/clients", icon: "♧" },
      { label: "Certificates", href: "/admin/pages/certificates", icon: "▣" },
      { label: "Contact page", href: "/admin/pages/contact", icon: "⌖" },
      { label: "Product Design", href: "/admin/pages/product-design", icon: "✎" },
      { label: "Rapid Prototype", href: "/admin/pages/rapid-prototype", icon: "◌" },
      { label: "Mould Design", href: "/admin/pages/mould-design", icon: "⌘" },
      { label: "Mould Manufacturing", href: "/admin/pages/mould-manufacturing", icon: "⚒" },
      { label: "Mould Testing", href: "/admin/pages/mould-testing", icon: "✓" },
      { label: "Mass Production", href: "/admin/pages/mass-production", icon: "▤" },
    ],
  },
  {
    heading: "SETTINGS",
    items: [
      { label: "Contact details & footer", href: "/admin/settings", icon: "⚙" },
      { label: "Chat assistant flow", href: "/admin/chat-flow", icon: "☏" },
      { label: "Change password", href: "/admin/change-password", icon: "⌑" },
    ],
  },
];

const routeLabels = Object.fromEntries(
  navigation.flatMap((section) => section.items.map((item) => [item.href, item.label])),
);

function isActive(pathname, href) {
  return href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

export default function AdminShell({ children, unreadCount = 0, newApplicationCount = 0, adminName }) {
  const pathname = usePathname() || "/admin";
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const breadcrumb =
    routeLabels[pathname] ||
    pathname
      .split("/")
      .filter(Boolean)
      .slice(1)
      .map((part) => part.replace(/-/g, " "))
      .join(" / ");

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError("");
    try {
      const response = await fetch("/api/admin/logout", {
        method: "POST",
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Logout failed.");
      router.replace("/admin/login");
      router.refresh();
    } catch (error) {
      setLogoutError(error.message);
      setLoggingOut(false);
    }
  }

  return (
    <div className={styles.admin}>
      {sidebarOpen && (
        <button
          className={styles.scrim}
          type="button"
          aria-label="Close admin navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : ""}`}>
        <Link className={styles.brand} href="/admin" onClick={() => setSidebarOpen(false)}>
          <span className={styles.brandIcon}>AR</span>
          <span>AR TECHNOCRAFT <small>ADMIN</small></span>
        </Link>
        <nav className={styles.navigation} aria-label="Admin navigation">
          {navigation.map((section) => (
            <section className={styles.navSection} key={section.heading}>
              <h2>{section.heading}</h2>
              {section.items.map((item) => (
                <Link
                  aria-current={isActive(pathname, item.href) ? "page" : undefined}
                  className={`${styles.navLink} ${
                    isActive(pathname, item.href) ? styles.active : ""
                  }`}
                  href={item.href}
                  key={item.href}
                  onClick={() => setSidebarOpen(false)}
                >
                  <span className={styles.navIcon} aria-hidden="true">{item.icon}</span>
                  <span>{item.label}</span>
                  {item.badge === "unread" && unreadCount > 0 && (
                    <span className={styles.badge}>{unreadCount}</span>
                  )}
                  {item.badge === "new-applications" && newApplicationCount > 0 && (
                    <span className={styles.badge}>{newApplicationCount}</span>
                  )}
                </Link>
              ))}
            </section>
          ))}
        </nav>
        <div className={styles.sidebarBottom}>
          <a className={styles.viewSite} href="/" target="_blank" rel="noopener noreferrer">
            <span aria-hidden="true">↗</span> View website
          </a>
          <button className={styles.logout} type="button" onClick={logout} disabled={loggingOut}>
            <span aria-hidden="true">⇥</span>
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
          {logoutError && <p className={styles.logoutError} role="alert">{logoutError}</p>}
          <div className={styles.adminUser}>
            <span className={styles.userAvatar}>{adminName?.slice(0, 1).toUpperCase() || "A"}</span>
            <span><strong>{adminName || "Administrator"}</strong><small>Administrator</small></span>
          </div>
        </div>
      </aside>

      <div className={styles.main}>
        <header className={styles.topbar}>
          <button
            className={styles.menuButton}
            type="button"
            aria-label="Open admin navigation"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            <span />
            <span />
            <span />
          </button>
          <div className={styles.breadcrumb}>
            <span>Admin</span><i>/</i><strong>{breadcrumb || "Dashboard"}</strong>
          </div>
          <div className={styles.topbarActions}>
            <Link href="/" target="_blank" rel="noopener noreferrer" className={styles.viewButton}>
              View site <span aria-hidden="true">↗</span>
            </Link>
            <Link
              className={styles.notification}
              href="/admin/enquiries"
              aria-label={`${unreadCount} new enquiries`}
              title={`${unreadCount} new enquiries`}
            >
              <span aria-hidden="true">♧</span>
              {unreadCount > 0 && <b>{unreadCount}</b>}
            </Link>
          </div>
        </header>
        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
