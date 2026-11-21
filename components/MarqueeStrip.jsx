import Image from "next/image";
import styles from "./MarqueeStrip.module.css";

export default function MarqueeStrip({ facilitiesCarousel }) {
  const images = (facilitiesCarousel?.images || []).filter(
    (image) => image.visible !== false && image.src,
  );
  if (!facilitiesCarousel?.enabled || images.length === 0) return null;

  const copiesPerGroup = Math.max(1, Math.ceil(64 / images.length));
  const speed = Number.isFinite(facilitiesCarousel.speed) && facilitiesCarousel.speed > 0
    ? facilitiesCarousel.speed
    : 30;
  const trackClassName = [
    styles.track,
    facilitiesCarousel.autoplay === false ? styles.staticTrack : "",
  ].filter(Boolean).join(" ");

  return (
    <section
      className={`${styles.strip}${facilitiesCarousel.pauseOnHover === false ? "" : ` ${styles.pauseOnHover}`}`}
      aria-label={facilitiesCarousel.ariaLabel}
    >
      <div
        className={trackClassName}
        style={{
          "--marquee-speed": `${speed}s`,
          "--marquee-iterations": facilitiesCarousel.loop === false ? "1" : "infinite",
        }}
      >
        {[0, 1].map((groupIndex) => (
          <div className={styles.group} key={groupIndex} aria-hidden={groupIndex === 1}>
            {Array.from({ length: copiesPerGroup }, (_, copyIndex) => (
              <div className={styles.copy} key={copyIndex} aria-hidden={copyIndex !== 0}>
                {images.map((image, imageIndex) => {
                  const item = (
                    <div className={styles.item}>
                      <Image
                        src={image.src}
                        alt={image.alt || ""}
                        fill
                        sizes="(max-width: 600px) 150px, 200px"
                        loading={groupIndex === 0 && copyIndex === 0 && imageIndex < 4 ? "eager" : "lazy"}
                      />
                    </div>
                  );
                  return image.link
                    ? <a className={styles.link} href={image.link} key={image.id}>{item}</a>
                    : <div className={styles.itemWrapper} key={image.id}>{item}</div>;
                })}
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
