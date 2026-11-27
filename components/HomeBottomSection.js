"use client";

import Image from "next/image";
import ImageLightbox from "./ImageLightbox";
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

const workflowColors = ["#00B4D8", "#FF6B35", "#0B2D48", "#00B4D8"];

export default function HomeBottomSection({ data }) {
  if (!data) return null;
  const steps = (data.process?.steps || []).filter((step) => step.visible !== false);
  const moulds = (data.moulds?.items || []).filter((item) => item.visible !== false && item.image);
  const certificate = data.certification || {};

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
              <article className={styles.processStep} style={{ "--step-color": workflowColors[index % workflowColors.length] }}>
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
          {certificate.image && <ImageLightbox
            src={certificate.image}
            previewSrc={certificate.previewImage}
            alt={certificate.alt || certificate.heading}
            style={{ width: "min(100%, 360px)", marginInline: "auto" }}
          />}
        </section>

      </div>
    </div>
  </section>;
}
