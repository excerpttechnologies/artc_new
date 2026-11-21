"use client";

import { useEffect, useState } from "react";

export default function BackToTopButton({ config }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const updateVisibility = () => setVisible(window.scrollY > 300);
    window.addEventListener("scroll", updateVisibility, { passive: true });
    updateVisibility();
    return () => window.removeEventListener("scroll", updateVisibility);
  }, []);

  if (!visible) return null;

  return (
    <button
      className="back-to-top"
      type="button"
      aria-label={config.ariaLabel}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
    >
      <i className={config.icon} aria-hidden="true" />
    </button>
  );
}
