import Link from "next/link";
import styles from "./ToolLabBanner.module.css";

export default function ToolLabBanner() {
  return (
    <section className={styles.section} aria-label="Mold Calculator Tool Lab">
      <Link className={styles.banner} href="/tool-lab">
        <span className={styles.copy}>
          <span className={styles.eyebrow}>Free design and costing tools</span>
          <strong>49 Mold Calculators</strong>
          <span>Explore our free mold design &amp; costing tools</span>
        </span>
        <span className={styles.arrow} aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
