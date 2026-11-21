"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./FloatingContactButton.module.css";

export default function FloatingContactButton({ settings, config }) {
  const [isOpen, setIsOpen] = useState(false);
  const launcherRef = useRef(null);
  const closeButtonRef = useRef(null);

  const companyName = settings?.companyName || config?.companyName || "AR TECHNO CRAFT";
  const address = settings?.address || config?.address || "";
  const email = settings?.email || config?.email || "";
  const phone = settings?.phoneDisplay || settings?.phone || config?.phoneDisplay || config?.phone || "";
  const phoneHref = String(settings?.phoneE164 || config?.phoneE164 || phone).replace(/[^\d+]/g, "");
  const logo = config?.header?.logo || "";
  const logoAlt = config?.header?.logoAlt || companyName;
  const contactHref =
    config?.topBar?.links?.find((item) => item.id === "contact" && item.visible !== false)?.href ||
    "/Contact";

  useEffect(() => {
    if (!isOpen) return undefined;

    const launcher = launcherRef.current;
    closeButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") setIsOpen(false);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      launcher?.focus();
    };
  }, [isOpen]);

  function closePopup() {
    setIsOpen(false);
  }

  return (
    <>
      <button
        aria-label="Open AR Techno Craft contact details"
        aria-expanded={isOpen}
        aria-controls={isOpen ? "floating-contact-dialog" : undefined}
        className={styles.launcher}
        onClick={() => setIsOpen(true)}
        ref={launcherRef}
        title="Contact us"
        type="button"
      >
        <i className="fa-solid fa-comments" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          className={styles.backdrop}
          onClick={(event) => {
            if (event.target === event.currentTarget) closePopup();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") closePopup();
          }}
        >
          <section
            aria-labelledby="floating-contact-title"
            aria-modal="true"
            className={styles.dialog}
            id="floating-contact-dialog"
            role="dialog"
          >
            <button
              aria-label="Close contact details"
              className={styles.closeButton}
              onClick={closePopup}
              ref={closeButtonRef}
              type="button"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>

            {logo && (
              <div className={styles.logoFrame}>
                <Image alt={logoAlt} className={styles.logo} fill loading="eager" sizes="160px" src={logo} />
              </div>
            )}

            <h2 className={styles.title} id="floating-contact-title">Contact us</h2>
            <p className={styles.companyName}>{companyName}</p>

            <div className={styles.details}>
              {address && (
                <div className={styles.detail}>
                  <i className="fa-solid fa-location-dot" aria-hidden="true" />
                  <address>{address}</address>
                </div>
              )}
              {phone && (
                <div className={styles.detail}>
                  <i className="fa-solid fa-phone" aria-hidden="true" />
                  <a href={`tel:${phoneHref}`}>{phone}</a>
                </div>
              )}
              {email && (
                <div className={styles.detail}>
                  <i className="fa-solid fa-envelope" aria-hidden="true" />
                  <a href={`mailto:${email}`}>{email}</a>
                </div>
              )}
            </div>

            <Link className={styles.contactLink} href={contactHref} onClick={closePopup}>
              Get in touch
            </Link>
          </section>
        </div>
      )}
    </>
  );
}
