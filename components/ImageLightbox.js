"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./ImageLightbox.module.css";

export default function ImageLightbox({
  src,
  alt,
  hint = "Click to view full certificate",
  className = "",
  style,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previousActiveElement = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function trapFocus(event) {
      if (event.key === "Escape") {
        setIsOpen(false);
        return;
      }
      if (event.key !== "Tab") return;

      const focusableElements = dialogRef.current?.querySelectorAll(
        'button:not(:disabled), a[href]',
      );
      if (!focusableElements?.length) {
        event.preventDefault();
        return;
      }

      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];
      const focusIsOutside = !dialogRef.current.contains(document.activeElement);
      if (event.shiftKey && (document.activeElement === first || focusIsOutside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || focusIsOutside)) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", trapFocus);
    return () => {
      document.removeEventListener("keydown", trapFocus);
      document.body.style.overflow = previousOverflow;
      previousActiveElement?.focus?.();
    };
  }, [isOpen]);

  const downloadName = src?.split(/[?#]/)[0].split("/").pop() || "certificate";

  function close() {
    setIsOpen(false);
    setZoom(1);
  }

  return (
    <div className={`${styles.root} ${className}`} style={style}>
      <button
        className={styles.thumbnail}
        type="button"
        aria-label={`${hint}: ${alt || "certificate"}`}
        onClick={() => {
          setZoom(1);
          setIsOpen(true);
        }}
      >
        <img className={styles.thumbnailImage} src={src} alt={alt || ""} />
      </button>
      <span className={styles.hint}>{hint}</span>
      {isOpen && (
        <div
          ref={dialogRef}
          className={styles.backdrop}
          role="dialog"
          aria-modal="true"
          aria-label={alt || "Full-size certificate"}
          onClick={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div className={styles.toolbar}>
            <button type="button" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => setZoom((value) => Math.max(1, value - 0.5))}>−</button>
            <span aria-live="polite">{Math.round(zoom * 100)}%</span>
            <button type="button" aria-label="Zoom in" disabled={zoom >= 3} onClick={() => setZoom((value) => Math.min(3, value + 0.5))}>+</button>
            <a href={src} download={downloadName}>Download</a>
            <button ref={closeButtonRef} type="button" aria-label="Close full-size certificate" onClick={close}>×</button>
          </div>
          <div
            className={styles.viewport}
            onClick={(event) => {
              if (event.target === event.currentTarget) close();
            }}
          >
            <img
              className={styles.fullImage}
              src={src}
              alt={alt || ""}
              style={{ transform: `scale(${zoom})` }}
              onClick={() => setZoom((value) => value === 1 ? 2 : 1)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
