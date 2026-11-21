import { Exo_2 } from "next/font/google";
import styles from "./BrandWordmark.module.css";

const exo2 = Exo_2({
  subsets: ["latin"],
  weight: "800",
  style: "italic",
  display: "swap",
});

export default function BrandWordmark({ name, subline, showSubline = true, variant = "header" }) {
  return (
    <span className={`${styles.wordmark} ${styles[variant]} ${exo2.className}`}>
      <span className={styles.name}>{name}</span>
      {showSubline && subline && <span className={styles.subline}>{subline}</span>}
    </span>
  );
}
