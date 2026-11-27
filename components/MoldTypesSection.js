"use client";

import Image from "next/image";
import { useState } from "react";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import styles from "./MoldTypesSection.module.css";

export const moldTypeSlides = [
  {
    id: "hot-runner",
    title: "Hot Runner Mold",
    images: [
      { src: "/moulds/thumbs/mould-10-runner-cavity.webp", alt: "Runner cavity mold design" },
      { src: "/moulds/thumbs/mould-09-assembly.webp", alt: "Mold assembly design" },
    ],
  },
  {
    id: "cold-runner",
    title: "Cold Runner Mold",
    images: [
      { src: "/moulds/thumbs/mould-02-precision-base.webp", alt: "Precision mold base" },
      { src: "/moulds/thumbs/mould-11-slider-side.webp", alt: "Mold side-action detail" },
    ],
  },
  {
    id: "multi-cavity",
    title: "Multi-Cavity Mold",
    images: [
      { src: "/moulds/thumbs/mould-01-12-cavity.webp", alt: "Twelve-cavity mold layout" },
      { src: "/moulds/thumbs/mould-08-4-cavity.webp", alt: "Four-cavity mold layout" },
    ],
  },
  {
    id: "family-mold",
    title: "Family Mold",
    images: [
      { src: "/moulds/thumbs/mould-03-3d-design.webp", alt: "Three-dimensional mold design" },
      { src: "/moulds/thumbs/mould-07-fitting-check.webp", alt: "Mold fitting check" },
    ],
  },
  {
    id: "insert-mold",
    title: "Insert Mold",
    images: [
      { src: "/moulds/thumbs/mould-05-insert-plates.webp", alt: "Mold insert plates" },
      { src: "/moulds/thumbs/mould-04-core-cavity.webp", alt: "Core and cavity mold design" },
    ],
  },
  {
    id: "two-shot",
    title: "Two-Shot Mold",
    images: [
      { src: "/moulds/thumbs/mould-06-slider-mould.webp", alt: "Slider mold design" },
      { src: "/moulds/thumbs/mould-12-slider-tall.webp", alt: "Tall slider mold design" },
    ],
  },
];

export default function MoldTypesSection({ slides = moldTypeSlides }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const availableSlides = (Array.isArray(slides) ? slides : [])
    .filter((slide) => slide?.id && slide.title && slide.images?.length);
  if (availableSlides.length === 0) return null;

  const slideIndex = activeIndex % availableSlides.length;
  const activeSlide = availableSlides[slideIndex];
  const showPrevious = () => setActiveIndex((index) => (index - 1 + availableSlides.length) % availableSlides.length);
  const showNext = () => setActiveIndex((index) => (index + 1) % availableSlides.length);

  return (
    <section className={styles.section} aria-labelledby="mold-types-heading">
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>Tooling Experience</p>
          <h2 id="mold-types-heading">Types of Molds We Develop</h2>
          <p className={styles.description}>
            Explore examples of mold structures and design approaches used for plastic components.
          </p>
        </div>

        <div className={styles.carousel} role="region" aria-label="Mold type carousel">
          <div className={styles.imageGrid} key={activeSlide.id}>
            {activeSlide.images.slice(0, 2).map((image, index) => (
              <figure className={styles.imageCard} key={`${activeSlide.id}-${image.src}`}>
                <div className={styles.imageFrame}>
                  <Image
                    className={styles.image}
                    src={image.src}
                    alt={image.alt || `${activeSlide.title} example ${index + 1}`}
                    fill
                    sizes="(max-width: 560px) 90vw, (max-width: 860px) 42vw, 28vw"
                  />
                </div>
              </figure>
            ))}
          </div>

          <div className={styles.slideFooter}>
            <p className={styles.slideTitle} aria-live="polite">{activeSlide.title}</p>
            <div className={styles.controls}>
              <button
                className={styles.arrowButton}
                type="button"
                aria-label="Previous mold type"
                onClick={showPrevious}
              >
                <FaChevronLeft aria-hidden="true" />
              </button>
              <div className={styles.dots} role="group" aria-label="Choose a mold type">
                {availableSlides.map((slide, index) => (
                  <button
                    className={`${styles.dotButton} ${index === slideIndex ? styles.activeDot : ""}`}
                    type="button"
                    key={slide.id}
                    aria-label={`Show ${slide.title}`}
                    aria-pressed={index === slideIndex}
                    onClick={() => setActiveIndex(index)}
                  />
                ))}
              </div>
              <button
                className={styles.arrowButton}
                type="button"
                aria-label="Next mold type"
                onClick={showNext}
              >
                <FaChevronRight aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
