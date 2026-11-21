import Link from "next/link";
import Image from "next/image";
import BrandWordmark from "./BrandWordmark";
import styles from "./Logo.module.css";

export default function Logo({
  href,
  ariaLabel,
  image,
  imageAlt,
  name,
  subline,
  showSubline = true,
  priority = false,
  onClick,
  wordmarkVariant = "header",
}) {
  const variant = wordmarkVariant === "footer" ? styles.footer : styles.header;

  return (
    <Link className={`${styles.logo} ${variant}`} href={href} aria-label={ariaLabel} onClick={onClick}>
      <Image className={styles.image} src={image} alt={imageAlt} width={60} height={60} priority={priority} />
      <BrandWordmark
        name={name}
        subline={subline}
        showSubline={showSubline}
        variant={wordmarkVariant}
      />
    </Link>
  );
}
