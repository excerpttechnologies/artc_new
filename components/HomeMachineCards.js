"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import styles from "./HomeMachineCards.module.css";

export default function HomeMachineCards({ machines }) {
  const sectionRef = useRef(null);
  const items = (machines.items || []).filter((item) => item.visible !== false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || !("IntersectionObserver" in window)) return undefined;

    const cards = section.querySelectorAll("[data-machine-card]");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add(styles.visible);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -32px 0px" });

    cards.forEach((card) => {
      card.classList.add(styles.revealPending);
      observer.observe(card);
    });

    return () => observer.disconnect();
  }, [items.length]);

  if (items.length === 0) return null;

  return (
    <section ref={sectionRef} className={styles.section} aria-label={machines.ariaLabel}>
      <div className={styles.list}>
        {items.map((machine, index) => (
          <article className={styles.card} data-machine-card key={`${machine.image}-${index}`}>
            <div className={styles.imagePanel}>
              <span className={styles.badge} aria-hidden="true">{machine.category || machine.title}</span>
              <Image
                className={styles.image}
                src={machine.image}
                alt={machine.imageAlt || machine.title}
                width={machine.imageWidth || 740}
                height={machine.imageHeight || 525}
                sizes="(max-width: 760px) 90vw, (max-width: 1170px) 42vw, 500px"
              />
            </div>
            <div className={styles.content}>
              <h3 className={styles.title}>{machine.title}</h3>
              <p className={styles.description}>{machine.text}</p>
              <Link className={styles.quoteLink} href="/Contact">
                Get a Quote
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
