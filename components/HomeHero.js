"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./HomeHero.module.css";

const AUTOPLAY_MS = 6000;
const TRANSITION_LOCK_MS = 1400;
const WORD_STAGGER_MS = 80;

function firstWord(value) {
  return value.trim().split(/\s+/)[0] || "";
}

function renderHeadingWords(heading, highlightedWord, delayStart) {
  const highlightedCount = highlightedWord.trim().split(/\s+/).filter(Boolean).length;
  let wordIndex = 0;

  return (heading.match(/\s+|[^\s]+/g) || []).map((part, partIndex) => {
    if (/^\s+$/.test(part)) return part;

    const isHighlighted = wordIndex < highlightedCount;
    const index = wordIndex;
    wordIndex += 1;

    return (
      <span
        className={`${styles.headingWord} ${isHighlighted ? styles.highlight : ""}`}
        key={`${part}-${partIndex}`}
        style={delayStart === null ? undefined : {
          animationDelay: `${delayStart + index * WORD_STAGGER_MS}ms`,
        }}
      >
        {part}
      </span>
    );
  });
}

function renderHighlightedText(text, highlightedText) {
  if (!highlightedText) return text;

  const matchIndex = text.toLocaleLowerCase().indexOf(highlightedText.toLocaleLowerCase());
  if (matchIndex < 0) return text;

  return (
    <>
      {text.slice(0, matchIndex)}
      <span className={styles.highlight}>{text.slice(matchIndex, matchIndex + highlightedText.length)}</span>
      {text.slice(matchIndex + highlightedText.length)}
    </>
  );
}

function makeSlides(heroSlides) {
  const sourceSlides = (heroSlides?.images || [])
    .filter((slide) => typeof slide === "string" || slide.visible !== false)
    .map((slide, index) => {
      const isLegacyImage = typeof slide === "string";
      return {
        id: isLegacyImage ? `home-hero-${index + 1}` : slide.id || `home-hero-${index + 1}`,
        image: isLegacyImage ? slide : slide.image,
        heading: isLegacyImage ? heroSlides.heading : slide.heading ?? heroSlides.heading,
        text: isLegacyImage ? heroSlides.text : slide.subText || slide.text || heroSlides.text,
        highlightedWord: isLegacyImage ? "" : slide.highlightedWord || slide.highlight || "",
        highlightedSubText: isLegacyImage ? "" : slide.highlightedSubText || slide.subTextHighlight || "",
        buttonLabel: isLegacyImage ? heroSlides.buttonLabel : slide.buttonLabel ?? heroSlides.buttonLabel,
        buttonHref: isLegacyImage
          ? heroSlides.buttonHref
          : slide.buttonHref ?? slide.buttonLink ?? heroSlides.buttonHref,
        imageAlt: isLegacyImage ? heroSlides.imageAlt : slide.alt ?? slide.imageAlt ?? heroSlides.imageAlt,
        backgroundImage: isLegacyImage ? "" : slide.backgroundImage || "",
        featureImage: isLegacyImage ? "" : slide.featureImage || "",
        leftImage: isLegacyImage ? "" : slide.leftImage || "",
        rightImage: isLegacyImage ? "" : slide.rightImage || "",
        extraImages: isLegacyImage || !Array.isArray(slide.images) ? [] : slide.images.filter(Boolean),
      };
    })
    .filter((slide) => slide.image);

  return sourceSlides.map((slide, index) => {
    const count = sourceSlides.length;
    const previous = sourceSlides[(index + count - 1) % count];
    const next = sourceSlides[(index + 1) % count];
    const layout = index % 2 === 0 ? "split" : "centered";

    return {
      ...slide,
      layout,
      highlightedWord: slide.highlightedWord || firstWord(slide.heading || ""),
      highlightedSubText: slide.highlightedSubText || firstWord(slide.text || ""),
      images: {
        background: slide.backgroundImage || next?.image || slide.image,
        feature: slide.featureImage || slide.extraImages[0] || slide.image,
        left: slide.leftImage || slide.extraImages[0] || previous?.image || slide.image,
        right: slide.rightImage || slide.extraImages[1] || slide.image,
      },
    };
  });
}

function HeroImage({ src, alt = "", className }) {
  if (!src) return null;

  return (
    <div className={className}>
      <Image src={src} alt={alt} fill sizes="100vw" />
    </div>
  );
}

export default function HomeHero({ heroSlides = {} }) {
  const slides = makeSlides(heroSlides);
  const [activeSlide, setActiveSlide] = useState(0);
  const [previousSlide, setPreviousSlide] = useState(null);
  const [isEntering, setIsEntering] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [isDocumentVisible, setIsDocumentVisible] = useState(true);
  const [transitionDirection, setTransitionDirection] = useState("next");
  const activeSlideRef = useRef(0);
  const transitionLockRef = useRef(true);
  const transitionTimerRef = useRef(null);
  const autoplayTimerRef = useRef(null);
  const touchStartXRef = useRef(null);

  const changeSlide = useCallback((targetIndex, direction) => {
    if (transitionLockRef.current || slides.length < 2) return;

    const currentIndex = activeSlideRef.current;
    const nextIndex = (targetIndex + slides.length) % slides.length;
    if (nextIndex === currentIndex) return;

    transitionLockRef.current = true;
    activeSlideRef.current = nextIndex;
    setPreviousSlide(currentIndex);
    setActiveSlide(nextIndex);
    setIsEntering(true);
    setTransitionDirection(direction);

    window.clearTimeout(transitionTimerRef.current);
    transitionTimerRef.current = window.setTimeout(() => {
      transitionLockRef.current = false;
      setPreviousSlide(null);
      setIsEntering(false);
    }, TRANSITION_LOCK_MS);
  }, [slides.length]);

  useEffect(() => {
    transitionTimerRef.current = window.setTimeout(() => {
      transitionLockRef.current = false;
      setIsEntering(false);
    }, TRANSITION_LOCK_MS);

    return () => window.clearTimeout(transitionTimerRef.current);
  }, []);

  useEffect(() => {
    function handleVisibilityChange() {
      setIsDocumentVisible(!document.hidden);
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  useEffect(() => {
    if (slides.length < 2 || isPaused || !isDocumentVisible) return undefined;

    autoplayTimerRef.current = window.setTimeout(() => {
      changeSlide(activeSlideRef.current + 1, "next");
    }, AUTOPLAY_MS);

    return () => window.clearTimeout(autoplayTimerRef.current);
  }, [activeSlide, changeSlide, isPaused, isDocumentVisible, slides.length]);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && target.matches("input, textarea, select, [contenteditable='true']")) return;

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        changeSlide(activeSlideRef.current - 1, "previous");
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        changeSlide(activeSlideRef.current + 1, "next");
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [changeSlide]);

  useEffect(() => () => {
    window.clearTimeout(transitionTimerRef.current);
    window.clearTimeout(autoplayTimerRef.current);
  }, []);

  function goBy(offset, direction) {
    changeSlide(activeSlideRef.current + offset, direction);
  }

  function handleTouchStart(event) {
    if (event.target.closest("button, a, input")) {
      touchStartXRef.current = null;
      return;
    }
    touchStartXRef.current = event.changedTouches[0].clientX;
  }

  function handleTouchEnd(event) {
    if (touchStartXRef.current === null) return;

    const distance = event.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(distance) < 45) return;
    goBy(distance < 0 ? 1 : -1, distance < 0 ? "next" : "previous");
  }

  if (!slides.length) return null;

  return (
    <section
      className={styles.hero}
      aria-label={heroSlides.ariaLabel}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className={styles.slides} aria-live="polite">
        {slides.map((slide, index) => {
          const isActive = index === activeSlide;
          const isLeaving = index === previousSlide;
          const isAnimatingIn = isActive && isEntering;
          const headingDelay = slide.layout === "split" ? 400 : 600;
          const slideClass = [
            styles.slide,
            slide.layout === "split" ? styles.split : styles.centered,
            isActive ? styles.active : "",
            isAnimatingIn ? styles.entering : "",
            isLeaving ? styles.leaving : "",
          ].filter(Boolean).join(" ");
          const Heading = index === 0 ? "h1" : "h2";

          return (
            <article
              aria-hidden={!isActive}
              className={slideClass}
              data-direction={transitionDirection}
              key={slide.id}
            >
              {/* Layer 1: the blurred, white-veiled background photo. */}
              <HeroImage
                className={styles.backgroundFrame}
                src={slide.images.background}
              />
              <div className={styles.backgroundVeil} aria-hidden="true" />

              {slide.layout === "split" ? (
                <>
                  {/* Layer 2: the diagonal feature photo and its separate blue accent. */}
                  <HeroImage
                    className={`${styles.photoFrame} ${styles.featureFrame}`}
                    src={slide.images.feature}
                    alt={slide.imageAlt}
                  />
                  <div className={styles.triangleAccent} aria-hidden="true" />

                  {/* Layer 3: left-aligned text, with individually animated heading words. */}
                  <div className={`${styles.copy} ${styles.splitCopy}`}>
                    <Heading className={`${styles.heading} ${styles.splitHeading}`}>
                      {renderHeadingWords(slide.heading || "", slide.highlightedWord, isAnimatingIn ? headingDelay : null)}
                    </Heading>
                    {slide.text && <p className={styles.subText}>
                      {renderHighlightedText(slide.text, slide.highlightedSubText)}
                    </p>}
                    {slide.buttonLabel && slide.buttonHref && (
                      <Link className={styles.slideLink} href={slide.buttonHref}>
                        {slide.buttonLabel}
                      </Link>
                    )}
                  </div>
                </>
              ) : (
                <>
                  {/* Layer 2: two different existing photos clipped to opposite edges. */}
                  <HeroImage
                    className={`${styles.photoFrame} ${styles.leftFrame}`}
                    src={slide.images.left}
                    alt=""
                  />
                  <HeroImage
                    className={`${styles.photoFrame} ${styles.rightFrame}`}
                    src={slide.images.right}
                    alt={slide.imageAlt}
                  />

                  {/* Layer 3: centered, word-by-word heading. */}
                  <div className={`${styles.copy} ${styles.centeredCopy}`}>
                    <Heading className={`${styles.heading} ${styles.centeredHeading}`}>
                      {renderHeadingWords(slide.heading || "", slide.highlightedWord, isAnimatingIn ? headingDelay : null)}
                    </Heading>
                    {slide.buttonLabel && slide.buttonHref && (
                      <Link className={styles.slideLink} href={slide.buttonHref}>
                        {slide.buttonLabel}
                      </Link>
                    )}
                  </div>
                </>
              )}
            </article>
          );
        })}
      </div>

      {slides.length > 1 && (
        <>
          <button
            aria-label={heroSlides.previousLabel}
            className={`${styles.arrow} ${styles.previousArrow}`}
            onClick={() => goBy(-1, "previous")}
            type="button"
          >
            {heroSlides.previousIcon}
          </button>
          <button
            aria-label={heroSlides.nextLabel}
            className={`${styles.arrow} ${styles.nextArrow}`}
            onClick={() => goBy(1, "next")}
            type="button"
          >
            {heroSlides.nextIcon}
          </button>
          <div className={styles.dots} role="group" aria-label={heroSlides.showSlideLabel}>
            {slides.map((slide, index) => (
              <button
                aria-label={`${heroSlides.showSlideLabel} ${index + 1}`}
                aria-current={index === activeSlide ? "true" : undefined}
                className={`${styles.dot} ${index === activeSlide ? styles.activeDot : ""}`}
                key={`${slide.id}-dot`}
                onClick={() => changeSlide(index, index > activeSlide ? "next" : "previous")}
                type="button"
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
