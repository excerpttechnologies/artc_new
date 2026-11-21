"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  FaArrowDown,
  FaArrowRight,
  FaBox,
  FaCheckCircle,
  FaCogs,
  FaCubes,
  FaDraftingCompass,
  FaIndustry,
  FaTools,
  FaTruck,
} from "react-icons/fa";
import styles from "./HomeBottomSection.module.css";

const icons = {
  FaDraftingCompass,
  FaCubes,
  FaIndustry,
  FaTruck,
  FaTools,
  FaCogs,
  FaBox,
  FaCheckCircle,
};

function CorporateVideo({ data }) {
  const frameRef = useRef(null);
  const videoRef = useRef(null);
  const [isVisible, setIsVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReducedMotion(preference.matches);
    updatePreference();
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return undefined;
    if (!("IntersectionObserver" in window)) {
      const timer = window.setTimeout(() => setIsVisible(true), 0);
      return () => window.clearTimeout(timer);
    }
    const observer = new IntersectionObserver(([entry]) => {
      setIsVisible(entry.isIntersecting);
    }, { rootMargin: "120px", threshold: 0.1 });
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!isVisible || reducedMotion || failed || data.muted === false) {
      video.pause();
      return;
    }
    const playback = video.play();
    if (playback) playback.catch(() => setFailed(true));
  }, [data.file, data.muted, failed, isVisible, reducedMotion]);

  const showPoster = reducedMotion || failed;
  const showControls = data.showControls === true;

  return <div className={styles.videoFrame} ref={frameRef}>
    {showPoster
      ? data.poster && <Image
        className={styles.videoPoster}
        src={data.poster}
        alt={data.heading}
        fill
        sizes="(max-width: 860px) 92vw, 40vw"
        loading="lazy"
      />
      : <video
        ref={videoRef}
        className={`${styles.video}${showControls ? "" : ` ${styles.videoNoControls}`}`}
        src={isVisible ? data.file : undefined}
        poster={data.poster || undefined}
        autoPlay={isVisible && data.muted !== false}
        muted={data.muted !== false}
        loop={data.loop !== false}
        playsInline
        preload={isVisible ? "metadata" : "none"}
        controls={showControls}
        aria-label={data.heading}
        onError={() => setFailed(true)}
      />}
  </div>;
}

export default function HomeBottomSection({ data }) {
  if (!data) return null;
  const steps = (data.process?.steps || []).filter((step) => step.visible !== false);
  const moulds = (data.moulds?.items || []).filter((item) => item.visible !== false && item.image);
  const certificate = data.certification || {};
  const video = data.video || {};

  return <section className={styles.section}>
    <div className="container">
      {steps.length > 0 && <div className={styles.process}>
        {data.process.heading && <h2 className={styles.processHeading}>{data.process.heading}</h2>}
        <div className={styles.processSteps}>
          {steps.map((step, index) => {
            const Icon = icons[step.icon] || FaDraftingCompass;
            return <div className={styles.processStepGroup} key={step.id}>
              {index > 0 && <span className={styles.processArrow} aria-hidden="true">
                <FaArrowRight className={styles.arrowRight} />
                <FaArrowDown className={styles.arrowDown} />
              </span>}
              <article className={styles.processStep} style={{ "--step-color": step.color }}>
                <Icon className={styles.processIcon} aria-hidden="true" />
                <h3>{step.title}</h3>
                <p>{step.subtitle}</p>
              </article>
            </div>;
          })}
        </div>
      </div>}

      <div className={styles.columns}>
        <section className={styles.column}>
          <h2 className={styles.columnHeading}>{data.moulds.heading}</h2>
          <ul className={styles.mouldList}>
            {moulds.map((item) => <li className={styles.mouldItem} key={item.id}>
              {item.link
                ? <a className={styles.mouldLink} href={item.link}>
                  <Image src={item.image} alt={item.title} width={100} height={110} sizes="100px" loading="lazy" />
                  <span>{item.title}</span>
                </a>
                : <div className={styles.mouldLink}>
                  <Image src={item.image} alt={item.title} width={100} height={110} sizes="100px" loading="lazy" />
                  <span>{item.title}</span>
                </div>}
            </li>)}
          </ul>
        </section>

        <section className={styles.column}>
          <h2 className={styles.columnHeading}>{certificate.heading}</h2>
          {certificate.image && <a className={styles.certificateLink} href={certificate.image} target="_blank" rel="noopener noreferrer">
            <Image
              className={styles.certificateImage}
              src={certificate.image}
              alt={certificate.heading}
              width={1241}
              height={1754}
              sizes="(max-width: 860px) 92vw, 24vw"
              loading="lazy"
            />
          </a>}
        </section>

        <section className={styles.column}>
          <h2 className={styles.columnHeading}>{video.heading}</h2>
          {video.file && <CorporateVideo data={video} />}
        </section>
      </div>
    </div>
  </section>;
}
