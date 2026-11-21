import Image from "next/image";
import { FaCheck } from "react-icons/fa";
import styles from "./HomeHighlights.module.css";

export default function HomeHighlights({ data }) {
  const items = (data?.items || []).filter((item) => item.visible !== false);
  if (!data?.enabled || (!items.length && !data.image?.src)) return null;

  const maxHeight = Number.isFinite(data.image?.maxHeight) && data.image.maxHeight > 0
    ? `${data.image.maxHeight}px`
    : undefined;

  return <section className={styles.section}>
    <div className="container">
      <div className={styles.layout}>
        {items.length > 0 && <ul className={styles.list}>
          {items.map((item) => <li className={styles.item} key={item.id}>
            <FaCheck className={styles.check} aria-hidden="true" />
            <div className={styles.copy}>
              <h2>{item.title}</h2>
              <p>{item.text}</p>
            </div>
          </li>)}
        </ul>}
        {data.image?.src && <Image
          className={styles.image}
          src={data.image.src}
          alt={data.image.alt || ""}
          width={1200}
          height={800}
          sizes="(max-width: 768px) 100vw, 50vw"
          loading="lazy"
          style={{ maxHeight }}
        />}
      </div>
    </div>
  </section>;
}
