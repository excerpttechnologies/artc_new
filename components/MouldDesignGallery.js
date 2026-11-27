"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import styles from "./MouldDesignGallery.module.css";

export default function MouldDesignGallery({ gallery }) {
  const images = (gallery?.items || []).filter(
    (image) => image.visible !== false && image.thumbnail && image.fullImage,
  );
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

  if (images.length === 0) return null;

  const selectedImage = images[selectedIndex];

  return (
    <section className={styles.gallery} aria-label="Mould design gallery">
      <ul className={styles.grid}>
        {images.map((image, index) => (
          <li className={styles.item} key={image.id || image.thumbnail}>
            <button
              className={styles.card}
              type="button"
              aria-label={`View mould design ${index + 1}`}
              onClick={() => setSelectedIndex(index)}
            >
              <Image
                className={styles.thumbnail}
                src={image.thumbnail}
                alt={image.alt}
                width={800}
                height={600}
                sizes="(max-width: 560px) 92vw, (max-width: 860px) 45vw, 25vw"
                loading="lazy"
              />
            </button>
          </li>
        ))}
      </ul>
      {isOpen && (
        <div
          className="gallery-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={selectedImage.alt}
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
          <div className={styles.lightboxImageFrame} onClick={(event) => event.stopPropagation()}>
            <Image
              className={styles.fullImage}
              src={selectedImage.fullImage}
              alt={selectedImage.alt}
              fill
              sizes="90vw"
              loading="lazy"
            />
          </div>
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
    </section>
  );
}
