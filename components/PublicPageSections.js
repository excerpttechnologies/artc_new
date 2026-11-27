"use client";

import Link from "next/link";
import Image from "next/image";
import ImageLightboxGrid from "./ImageLightboxGrid";
import ImageLightbox from "./ImageLightbox";
import { useBrochureAction } from "./BrochureActionContext";
import siteData from "../siteData";
import { getBrochureAction } from "../lib/brochure";
import { isLocalImageSource } from "../lib/imageSource";

function normalizeHeading(value) {
  return String(value || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

export function isSameHeading(pageTitle, sectionHeading) {
  const normalizedTitle = normalizeHeading(pageTitle);
  return Boolean(normalizedTitle && normalizedTitle === normalizeHeading(sectionHeading));
}

function visibleHeading(pageTitle, heading) {
  return heading && !isSameHeading(pageTitle, heading) ? heading : "";
}

function textSection(section, index, pageTitle) {
  const rawHeading = section.heading || section.title || "";
  const heading = section.hideHeading ? "" : visibleHeading(pageTitle, rawHeading);
  const hasItems = Array.isArray(section.items) && section.items.length > 0;
  const hasLink = Boolean(section.linkLabel && section.href);
  if (!heading && !section.text && !hasItems && !hasLink) return null;
  return <section key={section.id || `${section.type || "text"}-${heading}-${index}`}>
    {heading && <h3 className="detail-section-title">{heading}</h3>}
    {section.text && <p>{section.text}</p>}
    {hasItems && (
      <ul className="about-bullets">{section.items.map((item, itemIndex) => <li key={item?.id || `${section.id || "text"}-item-${itemIndex}`}>{typeof item === "string" ? item : item.text || item.heading || item.title}</li>)}</ul>
    )}
    {hasLink && <Link className="btn" href={section.href}>{section.linkLabel}</Link>}
  </section>;
}

function imageTextSection(section, index, pageTitle) {
  const heading = visibleHeading(pageTitle, section.heading);
  const imageOrder = section.imagePosition === "right" ? 2 : 0;
  if (!heading && !section.image && !section.text && !(section.buttonLabel && section.buttonHref)) return null;
  return <section key={section.id || `image-text-${index}`} style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 24, margin: "24px 0" }}>
    {section.image && (section.certificate
      ? <ImageLightbox
        src={section.image}
        previewSrc={section.previewImage}
        alt={section.heading || ""}
        style={{ order: imageOrder }}
      />
      : isLocalImageSource(section.image)
        ? <Image
          src={section.image}
          alt={section.heading || ""}
          width={800}
          height={600}
          sizes="(max-width: 560px) 100vw, 360px"
          loading="lazy"
          style={{ width: "min(100%, 360px)", maxHeight: 300, objectFit: "contain", order: imageOrder }}
        />
        : <img src={section.image} alt={section.heading || ""} style={{ width: "min(100%, 360px)", maxHeight: 300, objectFit: "contain", order: imageOrder }} />)}
    <div style={{ flex: "1 1 280px" }}>
      {heading && <h3 className="detail-section-title">{heading}</h3>}
      {section.text && <p>{section.text}</p>}
      {section.buttonLabel && section.buttonHref && <Link className="btn" href={section.buttonHref}>{section.buttonLabel}</Link>}
    </div>
  </section>;
}

function certificateGridSection(section, index) {
  const certificates = (section.items || []).filter(
    (item) => item.visible !== false && item.image && typeof item.title === "string" && item.title.trim(),
  );
  return <section key={section.id || `certificates-${index}`}>
    <ul className="certificate-grid">
      {certificates.map((item, itemIndex) => {
        const title = item.title.trim();
        return <li key={item.id || `${section.id || "certificate"}-${itemIndex}`}>
          <ImageLightbox
            src={item.image}
            previewSrc={item.previewImage}
            alt={title}
          />
        </li>;
      })}
    </ul>
  </section>;
}

function cardsSection(section, index, pageTitle) {
  const heading = visibleHeading(pageTitle, section.heading);
  const items = (section.items || []).filter((item) => item.visible !== false);
  if (!heading && items.length === 0) return null;
  return <section key={section.id || `cards-${index}`}>
    {heading && <h3 className="detail-section-title">{heading}</h3>}
    <div className="values-grid">
      {items.map((item, itemIndex) => {
        const heading = Array.isArray(item) ? item[0] : item.heading || item.title || item.name || "";
        const text = Array.isArray(item) ? item[1] : item.text || item.description || "";
        return <article className="value-card" key={item?.id || `${section.id || "card"}-${heading}-${itemIndex}`}>
          {item.image && (isLocalImageSource(item.image)
            ? <Image src={item.image} alt={heading} width={300} height={300} sizes="150px" loading="lazy" />
            : <img src={item.image} alt={heading} />)}
          {heading && <h3>{heading}</h3>}
          {text && <p>{text}</p>}
        </article>;
      })}
    </div>
  </section>;
}

function tableSection(section, index, pageTitle) {
  const heading = visibleHeading(pageTitle, section.title);
  const columns = section.columns || [];
  const rows = section.rows || [];
  if (!heading && columns.length === 0 && rows.length === 0) return null;
  return <section key={section.id || `table-${index}`} style={{ margin: "28px 0", overflowX: "auto" }}>
    {heading && <h3 className="detail-section-title">{heading}</h3>}
    <table style={{ width: "100%", borderCollapse: "collapse" }}>
      <thead><tr>{columns.map((column, columnIndex) => <th key={`${column}-${columnIndex}`} style={{ padding: 10, border: "1px solid #ddd", textAlign: "left" }}>{column}</th>)}</tr></thead>
      <tbody>{rows.map((row, rowIndex) => <tr key={row.id || `${section.id || "table"}-row-${rowIndex}`}>
        {columns.map((column, columnIndex) => {
          const value = row[column] ?? row[column.toLowerCase().replace(/[^a-z0-9]+(.)/g, (_match, next) => next.toUpperCase())] ?? "";
          return <td key={`${column}-${columnIndex}`} style={{ padding: 10, border: "1px solid #ddd" }}>{value}</td>;
        })}
      </tr>)}</tbody>
    </table>
  </section>;
}

export default function PublicPageSections({ sections = [], brochure, pageTitle = "" }) {
  const brochureContext = useBrochureAction();
  const activeBrochure = brochure || brochureContext?.brochure || siteData.brochure;
  const activeBrochureAction = brochure
    ? getBrochureAction(brochure)
    : brochureContext?.brochureAction || getBrochureAction(activeBrochure);
  return <>{sections.filter((section) => section.visible !== false).map((section, index) => {
    if (section.type === "imageText" || section.type === "aboutSummary") return imageTextSection(section, index, pageTitle);
    if (section.type === "certificateGrid") return certificateGridSection(section, index);
    if (section.type === "gallery") {
      const images = (section.items || []).filter((item) => item.visible !== false && item.image).map((item) => ({ id: item.id, src: item.image, alt: item.caption || section.heading || "Gallery image" }));
      const heading = visibleHeading(pageTitle, section.heading);
      if (!heading && images.length === 0) return null;
      return <section key={section.id || `gallery-${index}`}>
        {heading && <h3 className="detail-section-title">{heading}</h3>}
        {images.length > 0 && <ImageLightboxGrid className="infrastructure-grid" itemClassName="infrastructure-item" images={images} />}
      </section>;
    }
    if (section.type === "logoGrid" || section.type === "clientCarousel") {
      const logos = (section.items || []).filter((item) => item.visible !== false);
      const heading = visibleHeading(pageTitle, section.heading);
      if (!heading && logos.length === 0) return null;
      return <section key={section.id || `logos-${index}`}>
        {heading && <h3 className="detail-section-title">{heading}</h3>}
        <ul className="clients-grid">{logos.map((item, itemIndex) => <li key={item.id || `${section.id || "logo"}-${item.name || item.label}-${itemIndex}`}>
          <span>{item.image
            ? isLocalImageSource(item.image)
              ? <Image src={item.image} alt={item.name || item.label || ""} width={400} height={200} sizes="(max-width: 560px) 100vw, 25vw" loading="lazy" />
              : <img src={item.image} alt={item.name || item.label || ""} />
            : <strong>{item.name || item.label}</strong>}</span>
        </li>)}</ul>
      </section>;
    }
    if (["cards", "values", "services", "features", "machinery"].includes(section.type)) return cardsSection(section, index, pageTitle);
    if (section.type === "table") return tableSection(section, index, pageTitle);
    if (section.type === "download") {
      const usesSiteBrochure = section.usesSiteBrochure === true ||
        (!Object.prototype.hasOwnProperty.call(section, "usesSiteBrochure") && section.label === activeBrochure.label);
      if (usesSiteBrochure) {
        const action = activeBrochureAction;
        if (!action) return null;
        return <p key={section.id || `download-${index}`}><a className="btn" href={action.href} target={action.target} rel={action.rel} download={action.download}>{activeBrochure.label}</a></p>;
      }
      if (!section.href) return null;
      return <p key={section.id || `download-${index}`}><a className="btn" href={section.href}>{section.label}</a></p>;
    }
    if (section.type === "contact") return null;
    return textSection(section, index, pageTitle);
  })}</>;
}
