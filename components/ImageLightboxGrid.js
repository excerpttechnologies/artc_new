"use client";

import { useEffect, useState } from "react";

export default function ImageLightboxGrid({
  images,
  className,
  itemClassName,
  imageClassName,
}) {
  const [selectedIndex, setSelectedIndex] = useState(null);
  const isOpen = selectedIndex !== null;

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSelectedIndex(null);
      if (event.key === "ArrowRight") {
        setSelectedIndex((current) => (current + 1) % images.length);
      }
      if (event.key === "ArrowLeft") {
        setSelectedIndex((current) => (current - 1 + images.length) % images.length);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.classList.add("lightbox-open");
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.classList.remove("lightbox-open");
    };
  }, [images.length, isOpen]);

  return (
    <>
      <ul className={className}>
        {images.map((image, index) => (
          <li key={image.id || image.src}>
            <button
              className={itemClassName}
              type="button"
              aria-label={`View ${image.alt || "image"}`}
              onClick={() => setSelectedIndex(index)}
            >
              <img className={imageClassName} src={image.src} alt={image.alt} />
            </button>
          </li>
        ))}
      </ul>
      {isOpen && (
        <div
          className="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={images[selectedIndex].alt || "Image"}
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
              setSelectedIndex((current) => (current - 1 + images.length) % images.length);
            }}
          >
            ‹
          </button>
          <img
            className="gallery-lightbox-image"
            src={images[selectedIndex].src}
            alt={images[selectedIndex].alt}
            onClick={(event) => event.stopPropagation()}
          />
          <button
            className="gallery-lightbox-arrow next"
            type="button"
            aria-label="Next image"
            onClick={(event) => {
              event.stopPropagation();
              setSelectedIndex((current) => (current + 1) % images.length);
            }}
          >
            ›
          </button>
        </div>
      )}
    </>
  );
}
