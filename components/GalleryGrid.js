"use client";

import { useEffect, useState } from "react";

export default function GalleryGrid({ moulds }) {
  const [selectedIndex, setSelectedIndex] = useState(null);
  const isOpen = selectedIndex !== null;

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSelectedIndex(null);
      if (event.key === "ArrowRight") {
        setSelectedIndex((current) => (current + 1) % moulds.length);
      }
      if (event.key === "ArrowLeft") {
        setSelectedIndex((current) => (current - 1 + moulds.length) % moulds.length);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.classList.add("lightbox-open");
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.classList.remove("lightbox-open");
    };
  }, [isOpen, moulds.length]);

  return (
    <>
      <ul className="gallery-mould-grid">
        {moulds.map((mould, index) => (
          <li className="gallery-mould-item" key={`${mould.image}-${mould.label}`}>
            <button
              className="gallery-mould-card"
              type="button"
              onClick={() => setSelectedIndex(index)}
              aria-label={`View ${mould.label}`}
            >
              <img src={mould.image} alt={mould.label} />
              <span>{mould.label}</span>
            </button>
          </li>
        ))}
      </ul>
      {isOpen && (
        <div
          className="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={moulds[selectedIndex].label}
          onClick={() => setSelectedIndex(null)}
        >
          <button
            className="gallery-lightbox-close"
            type="button"
            aria-label="Close image"
            onClick={() => setSelectedIndex(null)}
          >
            ×
          </button>
          <button
            className="gallery-lightbox-arrow previous"
            type="button"
            aria-label="Previous image"
            onClick={(event) => {
              event.stopPropagation();
              setSelectedIndex((current) => (current - 1 + moulds.length) % moulds.length);
            }}
          >
            ‹
          </button>
          <img
            className="gallery-lightbox-image"
            src={moulds[selectedIndex].image}
            alt={moulds[selectedIndex].label}
            onClick={(event) => event.stopPropagation()}
          />
          <button
            className="gallery-lightbox-arrow next"
            type="button"
            aria-label="Next image"
            onClick={(event) => {
              event.stopPropagation();
              setSelectedIndex((current) => (current + 1) % moulds.length);
            }}
          >
            ›
          </button>
        </div>
      )}
    </>
  );
}
