"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "./ImageLightbox.module.css";
import { isLocalImageSource } from "../lib/imageSource";

export default function ImageLightbox({
  src,
  previewSrc,
  alt,
  hint = "Click to view",
  className = "",
  style,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const isPdf = /\.pdf(?:[?#]|$)/i.test(src || "");
  const thumbnailSrc = previewSrc || (isPdf ? "" : src);
  const imageSrc = isPdf ? previewSrc : src;
  const showsImage = Boolean(imageSrc);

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
        {thumbnailSrc
          ? isLocalImageSource(thumbnailSrc)
            ? <Image className={styles.thumbnailImage} src={thumbnailSrc} alt="" fill sizes="300px" loading="lazy" />
            : <img className={styles.thumbnailImage} src={thumbnailSrc} alt="" />
          : <span className={styles.pdfPlaceholder}><strong>PDF</strong><small>Certificate</small></span>}
        <span className={styles.thumbnailOverlay}>{hint}</span>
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
            {(showsImage || isPdf) && <>
              <button type="button" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => setZoom((value) => Math.max(1, value - 0.5))}>−</button>
              <span aria-live="polite">{zoom === 1 ? "Fit" : `${Math.round(zoom * 100)}%`}</span>
              <button type="button" aria-label="Zoom in" disabled={zoom >= 3} onClick={() => setZoom((value) => Math.min(3, value + 0.5))}>+</button>
              <button type="button" aria-label="Fit certificate to screen" disabled={zoom === 1} onClick={() => setZoom(1)}>Fit to screen</button>
            </>}
            <a href={src} download={downloadName}>Download</a>
            <button ref={closeButtonRef} type="button" aria-label="Close full-size certificate" onClick={close}>×</button>
          </div>
          <div
            className={`${styles.viewport} ${zoom > 1 ? styles.zoomedViewport : ""}`}
            onClick={(event) => {
              if (event.target === event.currentTarget) close();
            }}
          >
            {showsImage
                ? isLocalImageSource(imageSrc)
                  ? <Image
                    className={styles.fullImage}
                    src={imageSrc}
                    alt={alt || ""}
                    width={1600}
                    height={1200}
                    sizes="90vw"
                    loading="lazy"
                    style={{ transform: `scale(${zoom})` }}
                  />
                  : <img
                    className={styles.fullImage}
                    src={imageSrc}
                    alt={alt || ""}
                    style={{ transform: `scale(${zoom})` }}
                  />
              : isPdf
                ? <iframe
                className={styles.pdfFrame}
                src={`${src}#toolbar=0&navpanes=0&view=Fit&zoom=page-fit`}
                style={{ transform: `scale(${zoom})` }}
                title={alt || "Certificate PDF"}
              >
                <a href={src}>Open the certificate PDF</a>
              </iframe>
                : null}
          </div>
        </div>
      )}
    </div>
  );
}
