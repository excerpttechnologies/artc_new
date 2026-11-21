"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import styles from "./PageSectionEditor.module.css";
import siteData from "../../siteData";
import facilitiesCarouselSeed from "../../data/facilities-carousel-seed.json";
import homeBottomSeed from "../../data/home-bottom-seed.json";
import homeHighlightsSeed from "../../data/home-highlights-seed.json";
import { getBrochureAction } from "../../lib/brochure";
import { isSameHeading } from "../PublicPageSections";
import HomeBottomEditor from "./HomeBottomEditor";
import HomeHighlightsEditor from "./HomeHighlightsEditor";

const sectionTypes = [
  ["text", "Text"],
  ["slides", "Slides"],
  ["imageText", "Image + text"],
  ["homeMedia", "Home media row"],
  ["certificateGrid", "Certificate list"],
  ["gallery", "Gallery"],
  ["logoGrid", "Logo grid"],
  ["cards", "Cards / Values"],
  ["table", "Table"],
  ["download", "Download / Brochure button"],
  ["contact", "Contact block"],
];
const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const certificateFileTypes = new Set([...imageTypes, "application/pdf"]);
const maxImageSize = 5 * 1024 * 1024;

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizeHomeBottom(value) {
  const bottom = value || {};
  return {
    ...homeBottomSeed,
    ...bottom,
    process: {
      ...homeBottomSeed.process,
      ...bottom.process,
      steps: Array.isArray(bottom.process?.steps) ? bottom.process.steps : clone(homeBottomSeed.process.steps),
    },
    moulds: {
      ...homeBottomSeed.moulds,
      ...bottom.moulds,
      items: Array.isArray(bottom.moulds?.items) ? bottom.moulds.items : clone(homeBottomSeed.moulds.items),
    },
    certification: { ...homeBottomSeed.certification, ...bottom.certification },
    video: { ...homeBottomSeed.video, ...bottom.video },
  };
}

function normalizeHomeHighlights(value) {
  const highlights = value || {};
  return {
    ...homeHighlightsSeed,
    ...highlights,
    items: Array.isArray(highlights.items) ? highlights.items : clone(homeHighlightsSeed.items),
    image: { ...homeHighlightsSeed.image, ...highlights.image },
  };
}

function newSection(type, settings) {
  const section = { id: createId("section"), type, visible: true };
  if (type === "text") return { ...section, heading: "", text: "" };
  if (type === "slides") return { ...section, items: [] };
  if (type === "homeMedia") return {
    ...section,
    columns: [
      { type: "moulds", title: "Moulds", items: [] },
      { type: "image", title: "Certification", image: "", alt: "" },
      { type: "video", title: "Corporate Video", src: "", poster: "" },
    ],
  };
  if (type === "certificateGrid") return { ...section, items: [] };
  if (type === "imageText") return {
    ...section,
    heading: "",
    text: "",
    image: "",
    imagePosition: "left",
  };
  if (type === "gallery" || type === "logoGrid" || type === "cards") return { ...section, items: [] };
  if (type === "table") return { ...section, title: "", columns: ["Column 1"], rows: [] };
  if (type === "download") {
    const brochure = settings?.brochure || siteData.brochure;
    return {
      ...section,
      label: brochure.label,
      href: getBrochureAction(brochure)?.href || brochure.file || "",
      usesSiteBrochure: true,
    };
  }
  return { ...section };
}

function createId(prefix) {
  const suffix = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${prefix}-${suffix}`;
}

function withItemIds(items, prefix) {
  if (!Array.isArray(items)) return items;
  return items.map((item, index) => (
    item && typeof item === "object" && !Array.isArray(item)
      ? { ...item, id: item.id || `${prefix}-${index + 1}` }
      : item
  ));
}

function normalizeSections(record) {
  let sections = (record.sections || []).map((section) => ({ ...section }));
  if (record.id === "home") {
    sections = sections.filter((section) => !["workflow", "homeMedia"].includes(section.type));
  }
  if (record.id === "values" && !sections.some((section) => section.type === "values" || section.type === "cards")) {
    const values = sections.filter((section) => section.type === "value");
    if (values.length) {
      sections = sections.filter((section) => section.type !== "value");
      sections.push({ type: "values", heading: "Our Values", visible: true, items: values.map(({ heading, text = "", image, visible = true }) => ({ heading, text, image, visible })) });
    }
  }
  if (record.id === "infrastructure") {
    if (!sections.some((section) => section.type === "table") && record.tables?.length) {
      sections.push(...record.tables.map((table) => ({ ...table, type: "table", visible: true })));
    }
    if (!sections.some((section) => section.type === "gallery") && record.images?.length) {
      sections.push({ type: "gallery", heading: "Machine Gallery", items: record.images.map((image) => ({ ...image })), visible: true });
    }
  }
  if (record.id === "clients" && !sections.some((section) => section.type === "logoGrid") && record.items?.length) {
    sections.push({ type: "logoGrid", heading: "Our Clients", items: record.items.map((item) => ({ ...item })), visible: true });
  }
  if (record.id === "certificates" && !sections.some((section) => section.type === "certificateGrid")) {
    const legacySections = sections.filter((section) => section.type === "imageText" && section.certificate);
    const legacyItems = [
      ...legacySections.map((section) => ({
        title: section.heading || "Certificate",
        image: section.image || "",
        visible: section.visible !== false,
      })),
      ...(record.items || []).map((item) => ({
        title: item.title || "Certificate",
        image: item.image || "",
        visible: item.visible !== false,
      })),
    ].filter((item, index, all) =>
      item.image && all.findIndex((candidate) => candidate.image === item.image) === index,
    );
    if (legacyItems.length) {
      sections = sections.filter((section) =>
        !(section.type === "imageText" && section.certificate) &&
        !(section.type === "text" && ["ISO 9001:2015", "Quality Policy"].includes(section.heading)),
      );
      sections.unshift({ type: "certificateGrid", visible: true, items: legacyItems });
    }
  }
  if (record.id === "contact" && !sections.some((section) => section.type === "contact")) {
    sections.push({ type: "contact", heading: "Contact details", visible: true });
  }
  return sections.map((section, index) => {
    const id = section.id || `page-${record.id}-section-${index + 1}`;
    return {
      ...section,
      id,
      ...(Array.isArray(section.items) ? { items: withItemIds(section.items, `${id}-item`) } : {}),
      ...(Array.isArray(section.columns) ? {
        columns: section.columns.map((column, columnIndex) => (
          column && typeof column === "object" && !Array.isArray(column)
            ? {
              ...column,
              id: column.id || `${id}-column-${columnIndex + 1}`,
              ...(Array.isArray(column.items) ? { items: withItemIds(column.items, `${id}-column-${columnIndex + 1}-item`) } : {}),
            }
            : column
        )),
      } : {}),
      ...(Array.isArray(section.rows) ? {
        rows: section.rows.map((row, rowIndex) => row && typeof row === "object" && !Array.isArray(row)
          ? { ...row, id: row.id || `${id}-row-${rowIndex + 1}` }
          : row),
      } : {}),
    };
  });
}

function normalizePage(record) {
  return {
    ...record,
    seoTitle: record.seoTitle || "",
    seoDescription: record.seoDescription || "",
    sections: normalizeSections(record),
    ...(record.id === "home" ? {
      homeBottom: normalizeHomeBottom(record.homeBottom),
      homeHighlights: normalizeHomeHighlights(record.homeHighlights),
      facilitiesCarousel: {
        enabled: record.facilitiesCarousel?.enabled !== false,
        ariaLabel: record.facilitiesCarousel?.ariaLabel || facilitiesCarouselSeed.ariaLabel,
        autoplay: record.facilitiesCarousel?.autoplay !== false,
        speed: record.facilitiesCarousel?.speed ?? facilitiesCarouselSeed.speed,
        pauseOnHover: record.facilitiesCarousel?.pauseOnHover !== false,
        loop: record.facilitiesCarousel?.loop !== false,
        images: Array.isArray(record.facilitiesCarousel?.images)
          ? record.facilitiesCarousel.images
          : clone(facilitiesCarouselSeed.images),
      },
    } : {}),
  };
}

function editorType(section) {
  if (section.type === "clientCarousel") return "logoGrid";
  if (["services", "features", "machinery", "workflow", "value"].includes(section.type)) return "cards";
  if (section.type === "aboutSummary") return "text";
  if (["slides", "imageText", "homeMedia", "certificateGrid", "gallery", "logoGrid", "cards", "values", "table", "download", "contact"].includes(section.type)) return section.type === "values" ? "cards" : section.type;
  return "text";
}

function sectionHeading(section) {
  return section.heading || section.title || section.label || "";
}

function updateHeading(section, heading) {
  const next = { ...section, heading };
  if (Object.prototype.hasOwnProperty.call(section, "title")) next.title = heading;
  return next;
}

function tableField(column) {
  return column.toLowerCase().replace(/[^a-z0-9]+(.)/g, (_match, next) => next.toUpperCase());
}

async function uploadFiles(files) {
  const validFiles = Array.from(files);
  if (!validFiles.length) return [];
  for (const file of validFiles) {
    if (!imageTypes.has(file.type)) throw new Error("Choose JPG, PNG, or WebP images.");
    if (!file.size || file.size > maxImageSize) throw new Error("Each image must be no larger than 5 MB.");
  }
  const formData = new FormData();
  validFiles.forEach((file) => formData.append("files", file));
  const response = await fetch("/api/admin/uploads/gallery", { method: "POST", body: formData, cache: "no-store" });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Image upload failed.");
  return result.urls;
}

async function uploadCertificateFile(file) {
  if (!certificateFileTypes.has(file.type)) {
    throw new Error("Choose a JPG, PNG, WebP, or PDF certificate.");
  }
  if (!file.size || file.size > maxImageSize) {
    throw new Error("The certificate file must be no larger than 5 MB.");
  }
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch("/api/admin/uploads/certificates", { method: "POST", body: formData, cache: "no-store" });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Certificate upload failed.");
  return result.url;
}

function ImageField({ label, value, onChange, onError, multiple = false, onUploaded, error }) {
  const [uploading, setUploading] = useState(false);
  const [advanced, setAdvanced] = useState(false);
  async function handleUpload(event) {
    const input = event.currentTarget;
    const files = input.files;
    if (!files?.length) return;
    setUploading(true);
    onError("");
    try {
      const urls = await uploadFiles(files);
      if (onUploaded) onUploaded(urls, Array.from(files));
      else onChange(urls[0]);
    } catch (uploadError) {
      onError(uploadError.message);
    } finally {
      setUploading(false);
      input.value = "";
    }
  }
  return (
    <div className={styles.imageField}>
      <span className={styles.fieldLabel}>{label}</span>
      {value ? <div className={styles.imagePreview}>
        <img src={value} alt={`${label} preview`} />
        <button type="button" className={styles.removeButton} onClick={() => { if (window.confirm(`Move the ${label.toLowerCase()} image to Trash?`)) onChange(""); }}>Remove</button>
      </div> : <p className={styles.noImage}>No image selected</p>}
      <label className={styles.uploadButton}>
        {uploading ? "Uploading…" : "Upload image"}
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple={multiple} onChange={handleUpload} disabled={uploading} />
      </label>
      <button type="button" className={styles.textButton} aria-expanded={advanced} onClick={() => setAdvanced((open) => !open)}>
        {advanced ? "Hide advanced URL" : "Advanced: enter image URL"}
      </button>
      {advanced && <input aria-label={`${label} URL`} value={value || ""} onChange={(event) => onChange(event.target.value)} placeholder="/assets/images/..." />}
      {error && <span className={styles.fieldError} role="alert">{error}</span>}
    </div>
  );
}

function Field({ label, value, onChange, textarea = false, required = false, error, type = "text", disabled = false, placeholder }) {
  const Control = textarea ? "textarea" : "input";
  return <label className={styles.field}>
    <span>{label}{required && <b aria-hidden="true"> *</b>}</span>
    <Control type={textarea ? undefined : type} value={value ?? ""} onChange={(event) => onChange(event.target.value)} required={required} disabled={disabled} placeholder={placeholder} />
    {error && <small className={styles.fieldError} role="alert">{error}</small>}
  </label>;
}

function moveItem(items, from, to) {
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function ItemActions({ onMoveUp, onMoveDown, onDelete, label }) {
  return <div className={styles.itemActions}>
    <button type="button" onClick={onMoveUp} aria-label={`Move ${label} up`}>↑</button>
    <button type="button" onClick={onMoveDown} aria-label={`Move ${label} down`}>↓</button>
    <button type="button" className={styles.removeButton} onClick={() => { if (window.confirm(`Move ${label} to Trash?`)) onDelete(); }}>Remove</button>
  </div>;
}

function FacilitiesCarouselEditor({ carousel, errors, onChange, onError, onReset }) {
  const [uploading, setUploading] = useState(false);
  const images = carousel.images || [];

  function patch(values) {
    onChange((current) => ({
      ...current,
      ...(typeof values === "function" ? values(current) : values),
    }));
  }

  function patchImage(index, values) {
    patch((current) => ({
      images: (current.images || []).map((image, position) => position === index ? { ...image, ...values } : image),
    }));
  }

  function moveImage(from, to) {
    patch((current) => ({ images: moveItem(current.images || [], from, to) }));
  }

  async function addImages(event) {
    const input = event.currentTarget;
    const files = Array.from(input.files || []);
    if (!files.length) return;
    setUploading(true);
    onError("");
    try {
      const urls = await uploadFiles(files);
      const uploadedImages = urls.map((src, index) => ({
        id: globalThis.crypto?.randomUUID?.() || `facility-${Date.now()}-${index}`,
        src,
        alt: files[index].name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "),
        visible: true,
        link: "",
      }));
      patch((current) => ({ images: [...(current.images || []), ...uploadedImages] }));
    } catch (error) {
      onError(error.message);
    } finally {
      setUploading(false);
      input.value = "";
    }
  }

  return <section className={styles.facilitiesCarouselEditor}>
    <header className={styles.sectionHeading}>
      <div>
        <h2>Facilities carousel</h2>
        <p>Manage the colourful image strip below the Products &amp; Manufacturing Facilities banner.</p>
      </div>
      <button type="button" className={styles.secondaryButton} onClick={onReset}>Reset to live site images</button>
    </header>
    <div className={styles.fieldsGrid}>
      <label className={styles.switch}><input type="checkbox" checked={carousel.enabled !== false} onChange={(event) => patch({ enabled: event.target.checked })} /> Enable carousel</label>
      <label className={styles.switch}><input type="checkbox" checked={carousel.autoplay !== false} onChange={(event) => patch({ autoplay: event.target.checked })} /> Autoplay</label>
      <label className={styles.switch}><input type="checkbox" checked={carousel.loop !== false} onChange={(event) => patch({ loop: event.target.checked })} /> Loop</label>
      <label className={styles.switch}><input type="checkbox" checked={carousel.pauseOnHover !== false} onChange={(event) => patch({ pauseOnHover: event.target.checked })} /> Pause on hover</label>
      <label className={styles.field}>
        <span>Speed (seconds per loop)</span>
        <input
          type="number"
          min="1"
          max="300"
          step="1"
          value={carousel.speed}
          onChange={(event) => patch({ speed: event.target.value === "" ? "" : Number(event.target.value) })}
        />
        {errors.facilitiesCarouselSpeed && <small className={styles.fieldError} role="alert">{errors.facilitiesCarouselSpeed}</small>}
      </label>
    </div>
    <label className={styles.uploadMultiple}>
      {uploading ? "Uploading…" : "+ Add images"}
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={uploading} onChange={addImages} />
    </label>
    {images.length === 0 && <p className={styles.empty}>No facilities images added yet.</p>}
    <div className={styles.itemList}>
      {images.map((image, index) => <fieldset
        className={styles.itemCard}
        key={image.id}
        draggable
        onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          moveImage(Number(event.dataTransfer.getData("text/plain")), index);
        }}
      >
        <legend>Image {index + 1}</legend>
        <div className={styles.itemTop}>
          <span className={styles.dragHandle} aria-label={`Drag facility image ${index + 1}`} title="Drag to reorder">⠿ Drag to reorder</span>
          <ItemActions
            label={`facility image ${index + 1}`}
            onMoveUp={() => moveImage(index, index - 1)}
            onMoveDown={() => moveImage(index, index + 1)}
            onDelete={() => patch((current) => ({ images: (current.images || []).filter((_, position) => position !== index) }))}
          />
        </div>
        <div className={styles.imagePreview}>
          {image.src ? <Image src={image.src} alt={image.alt || ""} width={150} height={90} /> : <p className={styles.noImage}>No image selected</p>}
        </div>
        <div className={styles.fieldsGrid}>
          <Field label="Alt text" required value={image.alt} error={errors[`facilitiesCarousel-${index}-alt`]} onChange={(alt) => patchImage(index, { alt })} />
          <Field label="Optional link" value={image.link} onChange={(link) => patchImage(index, { link })} />
          <label className={styles.switch}><input type="checkbox" checked={image.visible !== false} onChange={(event) => patchImage(index, { visible: event.target.checked })} /> Visible</label>
          {errors[`facilitiesCarousel-${index}-src`] && <small className={styles.fieldError} role="alert">{errors[`facilitiesCarousel-${index}-src`]}</small>}
        </div>
      </fieldset>)}
    </div>
  </section>;
}

function SectionFields({ section, sectionIndex, settings, errors, onChange, onError, pageTitle, isFirstTextSection }) {
  const type = editorType(section);
  const [uploadingCertificates, setUploadingCertificates] = useState({});
  const brochure = settings?.brochure || siteData.brochure;
  const brochureAction = getBrochureAction(brochure);
  const errorKey = (name) => `${sectionIndex}-${name}`;
  function patch(values) { onChange({ ...section, ...values }); }
  const items = section.items || [];
  function patchItem(index, values) {
    onChange({ ...section, items: items.map((item, position) => position === index ? { ...item, ...values } : item) });
  }
  function setItems(next) { onChange({ ...section, items: next }); }
  function reorderItem(index, offset) { setItems(moveItem(items, index, index + offset)); }

  if (type === "text") {
    const heading = sectionHeading(section);
    const text = section.text || (section.type !== "list" && Array.isArray(section.items) ? section.items.join("\n") : "");
    return <div className={styles.fieldsGrid}>
      <label className={styles.switch}>
        <input type="checkbox" checked={section.hideHeading !== true} onChange={(event) => patch({ hideHeading: !event.target.checked })} />
        Show heading
      </label>
      {section.hideHeading !== true && <Field label="Heading" required value={heading} error={errors[errorKey("heading")]} onChange={(value) => onChange({ ...updateHeading(section, value), ...(section.text === undefined ? { text: section.text || "" } : {}) })} />}
      {isFirstTextSection && isSameHeading(pageTitle, heading) && <p className={styles.helpText} role="status">This heading repeats the page title and is hidden on the website</p>}
      <Field label="Paragraph text" textarea value={text} error={errors[errorKey("text")]} onChange={(value) => onChange({ ...section, text: value })} />
      {section.type === "list" && Array.isArray(section.items) && <div className={styles.itemList}>
        <strong className={styles.fieldLabel}>List items</strong>
        {section.items.map((item, index) => <div className={styles.columnRow} key={`${section.id}-list-${index}`}>
          <Field label={`Item ${index + 1}`} value={item} onChange={(value) => patch({ items: section.items.map((entry, position) => position === index ? value : entry) })} />
          <button type="button" className={styles.removeButton} onClick={() => { if (window.confirm(`Move list item ${index + 1} to Trash?`)) patch({ items: section.items.filter((_, position) => position !== index) }); }}>Remove</button>
        </div>)}
        <button type="button" className={styles.secondaryButton} onClick={() => patch({ items: [...section.items, ""] })}>+ Add item</button>
      </div>}
      {Array.isArray(section.items) && section.type !== "list" && <div className={styles.legacyInfo}>Existing structured content is retained and will continue to appear on the public page.</div>}
      {section.type === "callout" && <><Field label="Button label" value={section.linkLabel} onChange={(linkLabel) => patch({ linkLabel })} /><Field label="Button link" value={section.href} onChange={(href) => patch({ href })} /></>}
      {section.type === "aboutSummary" && <><Field label="Button label" value={section.buttonLabel} onChange={(buttonLabel) => patch({ buttonLabel })} /><Field label="Button link" value={section.buttonHref} onChange={(buttonHref) => patch({ buttonHref })} /></>}
    </div>;
  }

  if (type === "slides") return <div className={styles.itemList}>
    {items.map((slide, index) => <fieldset className={styles.itemCard} key={slide.id || `${section.id}-slide-${index}`}>
      <legend>Slide {index + 1}</legend>
      <div className={styles.itemTop}><span className={styles.dragHandle} draggable aria-label={`Drag slide ${index + 1}`} onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); reorderItem(Number(event.dataTransfer.getData("text/plain")), index - Number(event.dataTransfer.getData("text/plain"))); }}>⠿ Drag to reorder</span><ItemActions label={`slide ${index + 1}`} onMoveUp={() => reorderItem(index, -1)} onMoveDown={() => reorderItem(index, 1)} onDelete={() => setItems(items.filter((_, position) => position !== index))} /></div>
      <ImageField label="Slide image" value={slide.image} error={errors[errorKey(`slide-${index}-image`)]} onError={onError} onChange={(image) => patchItem(index, { image })} />
      <div className={styles.fieldsGrid}>
        <Field label="Heading" required value={slide.heading} error={errors[errorKey(`slide-${index}-heading`)]} onChange={(heading) => patchItem(index, { heading })} />
        <Field label="Text" textarea value={slide.text} onChange={(text) => patchItem(index, { text })} />
        <Field label="Button label" value={slide.buttonLabel} onChange={(buttonLabel) => patchItem(index, { buttonLabel })} />
        <Field label="Button link" value={slide.buttonHref || slide.buttonLink} onChange={(buttonHref) => patchItem(index, { buttonHref })} />
      </div>
    </fieldset>)}
    <button type="button" className={styles.secondaryButton} onClick={() => setItems([...items, { id: createId("slide"), image: "", heading: "", text: "", buttonLabel: "", buttonHref: "" }])}>+ Add slide</button>
  </div>;

  if (type === "imageText") return <div className={styles.fieldsGrid}>
    <ImageField label="Section image" value={section.image} error={errors.image} onError={onError} onChange={(image) => patch({ image })} />
    <label className={styles.field}>
      <span>Image position</span>
      <select value={section.imagePosition || "left"} onChange={(event) => patch({ imagePosition: event.target.value })}>
        <option value="left">Left</option>
        <option value="right">Right</option>
      </select>
    </label>
    <Field label="Heading" required value={sectionHeading(section)} error={errors[errorKey("heading")]} onChange={(heading) => onChange({ ...updateHeading(section, heading) })} />
    <Field label="Text" textarea required value={section.text} error={errors[errorKey("text")]} onChange={(text) => patch({ text })} />
    {section.buttonLabel !== undefined && <Field label="Button label" value={section.buttonLabel} onChange={(buttonLabel) => patch({ buttonLabel })} />}
    {section.buttonHref !== undefined && <Field label="Button link" value={section.buttonHref} onChange={(buttonHref) => patch({ buttonHref })} />}
  </div>;

  if (type === "certificateGrid") return <div className={styles.itemList}>
    {items.map((item, index) => {
      const isPdf = /\.pdf(?:[?#]|$)/i.test(item.image || "");
      return <fieldset className={styles.itemCard} key={item.id || `${section.id}-certificate-${index}`}>
        <legend>Certificate {index + 1}</legend>
        <div className={styles.itemTop}>
          <span className={styles.dragHandle} draggable aria-label={`Drag certificate ${index + 1}`} onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); reorderItem(Number(event.dataTransfer.getData("text/plain")), index - Number(event.dataTransfer.getData("text/plain"))); }}>⠿ Drag to reorder</span>
          <ItemActions label={`certificate ${index + 1}`} onMoveUp={() => reorderItem(index, -1)} onMoveDown={() => reorderItem(index, 1)} onDelete={() => setItems(items.filter((_, position) => position !== index))} />
        </div>
        <div className={styles.fieldsGrid}>
          <div className={styles.imageField}>
            <span className={styles.fieldLabel}>Certificate file (JPG, PNG, WebP, or PDF; up to 5 MB)</span>
            {item.image
              ? <div className={styles.imagePreview}>
                {isPdf
                  ? <a href={item.image} target="_blank" rel="noopener noreferrer">Open uploaded PDF</a>
                  : <img src={item.image} alt={`${item.title || "Certificate"} preview`} />}
                <button type="button" className={styles.removeButton} onClick={() => { if (window.confirm("Move this certificate file to Trash?")) patchItem(index, { image: "" }); }}>Remove</button>
              </div>
              : <p className={styles.noImage}>No certificate file selected</p>}
            <label className={styles.uploadButton}>
              {uploadingCertificates[index] ? "Uploading…" : "Upload certificate"}
              <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf" disabled={uploadingCertificates[index]} onChange={async (event) => {
                const input = event.currentTarget;
                const file = input.files?.[0];
                if (!file) return;
                setUploadingCertificates((current) => ({ ...current, [index]: true }));
                onError("");
                try {
                  const image = await uploadCertificateFile(file);
                  patchItem(index, { image });
                } catch (uploadError) {
                  onError(uploadError.message);
                } finally {
                  setUploadingCertificates((current) => ({ ...current, [index]: false }));
                  input.value = "";
                }
              }} />
            </label>
            {errors[errorKey(`certificate-${index}-image`)] && <span className={styles.fieldError} role="alert">{errors[errorKey(`certificate-${index}-image`)]}</span>}
          </div>
          <Field label="Title (alt text)" required value={item.title} error={errors[errorKey(`certificate-${index}-title`)]} onChange={(title) => patchItem(index, { title })} />
          <label className={styles.switch}><input type="checkbox" checked={item.visible !== false} onChange={(event) => patchItem(index, { visible: event.target.checked })} /> Visible</label>
        </div>
      </fieldset>;
    })}
    <button type="button" className={styles.secondaryButton} onClick={() => setItems([...items, { id: createId("certificate"), title: "", image: "", visible: true }])}>+ Add certificate</button>
  </div>;

  if (type === "homeMedia") {
    const columns = section.columns || [];
    function patchColumn(columnIndex, values) {
      onChange({ ...section, columns: columns.map((column, index) => index === columnIndex ? { ...column, ...values } : column) });
    }
    return <div className={styles.itemList}>
      {columns.map((column, columnIndex) => <fieldset className={styles.itemCard} key={`home-media-${columnIndex}`}>
        <legend>{column.title || `Column ${columnIndex + 1}`}</legend>
        <Field label="Column heading" required value={column.title} error={errors[errorKey(`homeMedia-${columnIndex}-title`)]} onChange={(title) => patchColumn(columnIndex, { title })} />
        {column.type === "moulds" && <div className={styles.itemList}>
          {(column.items || []).map((item, itemIndex) => <fieldset className={styles.itemCard} key={`home-mould-${itemIndex}`}>
            <legend>Mould {itemIndex + 1}</legend>
            <ImageField label="Mould thumbnail" value={item.image} error={errors[errorKey(`homeMedia-${columnIndex}-mould-${itemIndex}-image`)]} onError={onError} onChange={(image) => patchColumn(columnIndex, { items: column.items.map((entry, index) => index === itemIndex ? { ...entry, image } : entry) })} />
            <Field label="Description" required textarea value={item.text} error={errors[errorKey(`homeMedia-${columnIndex}-mould-${itemIndex}-text`)]} onChange={(text) => patchColumn(columnIndex, { items: column.items.map((entry, index) => index === itemIndex ? { ...entry, text } : entry) })} />
            <button type="button" className={styles.removeButton} onClick={() => { if (window.confirm("Move this mould item to Trash?")) patchColumn(columnIndex, { items: column.items.filter((_, index) => index !== itemIndex) }); }}>Remove mould</button>
          </fieldset>)}
          <button type="button" className={styles.secondaryButton} onClick={() => patchColumn(columnIndex, { items: [...(column.items || []), { id: createId("mould"), image: "", text: "" }] })}>+ Add mould</button>
        </div>}
        {column.type === "image" && <div className={styles.fieldsGrid}>
          <ImageField label="Certification image" value={column.image} error={errors[errorKey(`homeMedia-${columnIndex}-image`)]} onError={onError} onChange={(image) => patchColumn(columnIndex, { image })} />
          <Field label="Image alt text" value={column.alt} onChange={(alt) => patchColumn(columnIndex, { alt })} />
        </div>}
        {column.type === "video" && <div className={styles.fieldsGrid}>
          <Field label="Video file URL" required value={column.src} error={errors[errorKey(`homeMedia-${columnIndex}-src`)]} onChange={(src) => patchColumn(columnIndex, { src })} />
          <ImageField label="Video poster image" value={column.poster} onError={onError} onChange={(poster) => patchColumn(columnIndex, { poster })} />
        </div>}
      </fieldset>)}
    </div>;
  }

  if (type === "gallery") return <div className={styles.itemList}>
    <Field label="Gallery heading" value={sectionHeading(section)} onChange={(heading) => onChange(updateHeading(section, heading))} />
    <label className={styles.uploadMultiple}>
      Add multiple images
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={async (event) => {
        const input = event.currentTarget;
        const files = input.files;
        if (!files?.length) return;
        try {
          const urls = await uploadFiles(files);
          setItems([...items, ...urls.map((image, index) => ({ id: createId("gallery"), image, caption: files[index].name.replace(/\.[^.]+$/, "") }))]);
          onError("");
        } catch (uploadError) { onError(uploadError.message); }
        finally { input.value = ""; }
      }} />
    </label>
    {items.map((item, index) => <fieldset className={styles.itemCard} key={item.id || `${section.id}-gallery-${index}`}>
      <legend>Image {index + 1}</legend>
      <div className={styles.itemTop}><span className={styles.dragHandle} draggable aria-label={`Drag gallery image ${index + 1}`} onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); reorderItem(Number(event.dataTransfer.getData("text/plain")), index - Number(event.dataTransfer.getData("text/plain"))); }}>⠿ Drag to reorder</span><ItemActions label={`image ${index + 1}`} onMoveUp={() => reorderItem(index, -1)} onMoveDown={() => reorderItem(index, 1)} onDelete={() => setItems(items.filter((_, position) => position !== index))} /></div>
      <ImageField label="Gallery image" value={item.image} error={errors[errorKey(`gallery-${index}-image`)]} onError={onError} onChange={(image) => patchItem(index, { image })} />
      <Field label="Caption" value={item.caption} onChange={(caption) => patchItem(index, { caption })} />
    </fieldset>)}
  </div>;

  if (type === "logoGrid") return <div className={styles.itemList}>
    <Field label="Section heading" value={sectionHeading(section)} onChange={(heading) => onChange(updateHeading(section, heading))} />
    {items.map((item, index) => <fieldset className={styles.itemCard} key={item.id || `${section.id}-logo-${index}`}>
      <legend>Logo {index + 1}</legend>
      <div className={styles.itemTop}><span className={styles.dragHandle} draggable aria-label={`Drag logo ${index + 1}`} onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); reorderItem(Number(event.dataTransfer.getData("text/plain")), index - Number(event.dataTransfer.getData("text/plain"))); }}>⠿ Drag to reorder</span><ItemActions label={`logo ${index + 1}`} onMoveUp={() => reorderItem(index, -1)} onMoveDown={() => reorderItem(index, 1)} onDelete={() => setItems(items.filter((_, position) => position !== index))} /></div>
      <ImageField label="Logo image" value={item.image} onError={onError} onChange={(image) => patchItem(index, { image })} />
      <Field label="Client name" required value={item.name || item.label} error={errors[errorKey(`logo-${index}-name`)]} onChange={(name) => patchItem(index, { name, ...(item.label !== undefined ? { label: name } : {}) })} />
      <label className={styles.switch}><input type="checkbox" checked={item.visible !== false} onChange={(event) => patchItem(index, { visible: event.target.checked })} /> Visible</label>
    </fieldset>)}
    <button type="button" className={styles.secondaryButton} onClick={() => setItems([...items, { id: createId("logo"), name: "", image: "", visible: true }])}>+ Add logo</button>
  </div>;

  if (type === "cards") return <div className={styles.itemList}>
    <Field label="Cards heading" value={sectionHeading(section)} onChange={(heading) => onChange(updateHeading(section, heading))} />
    {section.image !== undefined && <ImageField label="Section image" value={section.image} onError={onError} onChange={(image) => patch({ image })} />}
    {items.map((item, index) => {
      const tuple = Array.isArray(item);
      const titleKey = tuple ? "" : ["heading", "title", "name", "label"].find((key) => key in item) || "title";
      const textKey = tuple ? "" : ["text", "description", "detail"].find((key) => key in item) || "text";
      return <fieldset className={styles.itemCard} key={item.id || `${section.id}-card-${index}`}>
        <legend>Card {index + 1}</legend>
        <div className={styles.itemTop}><span className={styles.dragHandle} draggable aria-label={`Drag card ${index + 1}`} onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); reorderItem(Number(event.dataTransfer.getData("text/plain")), index - Number(event.dataTransfer.getData("text/plain"))); }}>⠿ Drag to reorder</span><ItemActions label={`card ${index + 1}`} onMoveUp={() => reorderItem(index, -1)} onMoveDown={() => reorderItem(index, 1)} onDelete={() => setItems(items.filter((_, position) => position !== index))} /></div>
        {!tuple && Object.prototype.hasOwnProperty.call(item, "image") && <ImageField label="Card image" value={item.image} onError={onError} onChange={(image) => patchItem(index, { image })} />}
        {tuple ? <div className={styles.fieldsGrid}>
          <Field label="Heading" required value={item[0]} error={errors[errorKey(`card-${index}-heading`)]} onChange={(value) => setItems(items.map((entry, position) => position === index ? [value, entry[1] || ""] : entry))} />
          <Field label="Text" value={item[1]} onChange={(value) => setItems(items.map((entry, position) => position === index ? [entry[0] || "", value] : entry))} />
        </div> : <div className={styles.fieldsGrid}>
          <Field label="Heading" required value={item[titleKey]} error={errors[errorKey(`card-${index}-heading`)]} onChange={(value) => patchItem(index, { [titleKey]: value })} />
          <Field label="Text" textarea value={item[textKey]} onChange={(value) => patchItem(index, { [textKey]: value })} />
          {item.visible !== undefined && <label className={styles.switch}><input type="checkbox" checked={item.visible !== false} onChange={(event) => patchItem(index, { visible: event.target.checked })} /> Visible</label>}
        </div>}
      </fieldset>;
    })}
    <button type="button" className={styles.secondaryButton} onClick={() => setItems([...items, section.type === "workflow" ? ["", ""] : { id: createId("card"), title: "", description: "", ...(section.type === "machinery" || section.type === "services" ? { image: "" } : {}) }])}>+ Add card</button>
  </div>;

  if (type === "table") return <div className={styles.tableEditor}>
    <Field label="Table title" required value={section.title || sectionHeading(section)} error={errors[errorKey("tableTitle")]} onChange={(title) => patch({ title })} />
    <div className={styles.columnList}><h4>Columns</h4>
      {(section.columns || []).map((column, columnIndex) => <div className={styles.columnRow} key={`${section.id}-column-${columnIndex}`}>
        <Field label={`Column ${columnIndex + 1}`} required value={column} error={errors[errorKey(`column-${columnIndex}`)]} onChange={(value) => {
          const oldColumn = column;
          const oldKey = tableField(oldColumn);
          const newKey = tableField(value);
          patch({ columns: section.columns.map((entry, index) => index === columnIndex ? value : entry), rows: (section.rows || []).map((row) => {
            const nextRow = { ...row };
            if (oldColumn in nextRow) { nextRow[value] = nextRow[oldColumn]; delete nextRow[oldColumn]; }
            else if (oldKey in nextRow) { nextRow[newKey] = nextRow[oldKey]; delete nextRow[oldKey]; }
            return nextRow;
          }) });
        }} />
        <button type="button" className={styles.removeButton} disabled={section.columns.length < 2} onClick={() => {
          if (!window.confirm(`Move column "${column}" and its cells to Trash?`)) return;
          const removed = column;
          const removedKey = tableField(removed);
          patch({ columns: section.columns.filter((_, index) => index !== columnIndex), rows: (section.rows || []).map((row) => {
            const nextRow = { ...row };
            delete nextRow[removed];
            delete nextRow[removedKey];
            return nextRow;
          }) });
        }}>Delete column</button>
      </div>)}
      <button type="button" className={styles.secondaryButton} onClick={() => patch({ columns: [...(section.columns || []), `Column ${(section.columns || []).length + 1}`] })}>+ Add column</button>
    </div>
    <div className={styles.tableScroll}><table><thead><tr>{section.columns?.map((column) => <th key={column}>{column}</th>)}<th>Actions</th></tr></thead><tbody>
      {(section.rows || []).map((row, rowIndex) => <tr key={row.id || `${section.id}-row-${rowIndex}`}>{section.columns?.map((column, columnIndex) => {
        const value = row[column] ?? row[tableField(column)] ?? "";
        return <td key={`${column}-${columnIndex}`}><input aria-label={`Row ${rowIndex + 1}, ${column}`} value={value} onChange={(event) => {
          const key = column in row ? column : tableField(column) in row ? tableField(column) : column;
          patch({ rows: section.rows.map((entry, index) => index === rowIndex ? { ...entry, [key]: event.target.value } : entry) });
        }} /></td>;
      })}<td><button type="button" className={styles.removeButton} onClick={() => { if (window.confirm(`Move table row ${rowIndex + 1} to Trash?`)) patch({ rows: section.rows.filter((_, index) => index !== rowIndex) }); }}>Delete row</button></td></tr>)}
    </tbody></table></div>
    <button type="button" className={styles.secondaryButton} onClick={() => patch({ rows: [...(section.rows || []), Object.fromEntries((section.columns || []).map((column) => [column, ""]))] })}>+ Add row</button>
  </div>;

  if (type === "download") return <div className={styles.fieldsGrid}>
    <label className={styles.siteBrochureToggle}>
      <input type="checkbox" checked={section.usesSiteBrochure !== false} onChange={(event) => patch({ usesSiteBrochure: event.target.checked })} />
      Use the brochure configured in Settings
    </label>
    {section.usesSiteBrochure !== false
      ? <p>{brochure.label}: {brochureAction?.href || brochure.file || "No valid brochure link configured."}</p>
      : <>
        <Field label="Button label" required value={section.label} error={errors[errorKey("label")]} onChange={(label) => patch({ label })} />
        <Field label="File or page URL" required value={section.href} error={errors[errorKey("href")]} onChange={(href) => patch({ href })} />
      </>}
  </div>;

  return <div className={styles.contactPreview}>
    <h3>{sectionHeading(section) || "Contact block"}</h3>
    <p>These details are read from Settings so the website has one source of truth.</p>
    <dl>
      <div><dt>Phone</dt><dd>{settings?.phone || "Not set"}</dd></div>
      <div><dt>Email</dt><dd>{settings?.email || "Not set"}</dd></div>
      <div><dt>Address</dt><dd>{settings?.address || "Not set"}</dd></div>
      <div><dt>Map link</dt><dd>{settings?.mapEmbedUrl ? <a href={settings.mapEmbedUrl} target="_blank" rel="noopener noreferrer">Open map</a> : "Not set"}</dd></div>
      <div><dt>Working hours</dt><dd>{settings?.workingHours || "Not set"}</dd></div>
    </dl>
    <p>Change contact details and form messages in <Link href="/admin/settings">Contact details &amp; footer</Link>.</p>
  </div>;
}

export default function PageSectionEditor({ record, onSave, notices, busy, settings }) {
  const [savedDraft, setSavedDraft] = useState(() => normalizePage(record));
  const [draft, setDraft] = useState(() => normalizePage(record));
  const [collapsed, setCollapsed] = useState({});
  const [newType, setNewType] = useState("text");
  const [errors, setErrors] = useState({});
  const [uploadError, setUploadError] = useState("");
  const isDirty = JSON.stringify(draft) !== JSON.stringify(savedDraft);

  useEffect(() => {
    if (!isDirty) return undefined;
    const beforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const confirmNavigation = (event) => {
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      if (!window.confirm("You have unsaved changes. Leave this page and discard them?")) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", confirmNavigation, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", confirmNavigation, true);
    };
  }, [isDirty]);

  function updateSection(index, nextSection) {
    setDraft((current) => ({ ...current, sections: current.sections.map((section, position) => position === index ? nextSection : section) }));
  }

  function moveSection(from, to) {
    setDraft((current) => ({ ...current, sections: moveItem(current.sections, from, to) }));
  }

  function validate() {
    const nextErrors = {};
    if (!draft.title.trim()) nextErrors.pageTitle = "Enter a page title.";
    if (record.id === "home") {
      const carousel = draft.facilitiesCarousel;
      if (!Number.isFinite(carousel.speed) || carousel.speed < 1 || carousel.speed > 300) {
        nextErrors.facilitiesCarouselSpeed = "Enter a speed between 1 and 300 seconds.";
      }
      carousel.images.forEach((image, index) => {
        if (!image.src?.trim()) nextErrors[`facilitiesCarousel-${index}-src`] = "Choose an image.";
        if (!image.alt?.trim()) nextErrors[`facilitiesCarousel-${index}-alt`] = "Enter alt text.";
      });
      const bottom = draft.homeBottom;
      if (!bottom.process.heading?.trim()) nextErrors.homeBottomProcessHeading = "Enter the process heading.";
      bottom.process.steps.forEach((step, index) => {
        if (!step.id?.trim()) nextErrors[`homeBottomStep-${index}-id`] = "Each process step needs an ID.";
        if (!step.title?.trim()) nextErrors[`homeBottomStep-${index}-title`] = "Enter a step title.";
        if (!step.subtitle?.trim()) nextErrors[`homeBottomStep-${index}-subtitle`] = "Enter a step subtitle.";
      });
      if (!bottom.moulds.heading?.trim()) nextErrors.homeBottomMouldsHeading = "Enter the moulds heading.";
      bottom.moulds.items.forEach((item, index) => {
        if (!item.id?.trim()) nextErrors[`homeBottomMould-${index}-id`] = "Each mould needs an ID.";
        if (!item.title?.trim()) nextErrors[`homeBottomMould-${index}-title`] = "Enter a mould title.";
        if (!item.image?.trim()) nextErrors[`homeBottomMould-${index}-image`] = "Choose a mould image.";
      });
      if (!bottom.certification.heading?.trim()) nextErrors.homeBottomCertificationHeading = "Enter the certification heading.";
      if (!bottom.certification.useCertificatesPageImage && !bottom.certification.image?.trim()) {
        nextErrors.homeBottomCertificationImage = "Choose a certification image.";
      }
      if (!bottom.video.heading?.trim()) nextErrors.homeBottomVideoHeading = "Enter the video heading.";
      if (!bottom.video.file?.trim()) nextErrors.homeBottomVideoFile = "Upload an MP4 video or enter its URL.";

      const highlights = draft.homeHighlights;
      if (!/^#[0-9a-f]{6}$/i.test(highlights.iconColor || "")) {
        nextErrors.homeHighlightsIconColor = "Choose a valid check icon colour.";
      }
      const highlightIds = new Set();
      highlights.items.forEach((item, index) => {
        if (!item.id?.trim() || highlightIds.has(item.id)) nextErrors[`homeHighlights-${index}-id`] = "Each highlight needs a unique ID.";
        highlightIds.add(item.id);
        if (!item.title?.trim()) nextErrors[`homeHighlights-${index}-title`] = "Enter a highlight title.";
        if (!item.text?.trim()) nextErrors[`homeHighlights-${index}-text`] = "Enter highlight text.";
      });
      if (!highlights.image.src?.trim()) nextErrors.homeHighlightsImageSrc = "Choose a collage image.";
      if (!highlights.image.alt?.trim()) nextErrors.homeHighlightsImageAlt = "Enter image alt text.";
      if (!Number.isFinite(highlights.image.maxHeight) || highlights.image.maxHeight < 1 || highlights.image.maxHeight > 1200) {
        nextErrors.homeHighlightsImageMaxHeight = "Enter a maximum height between 1 and 1200 pixels.";
      }
    }
    draft.sections.forEach((section, index) => {
      const type = editorType(section);
      if ((type === "imageText" || (type === "text" && section.hideHeading !== true)) && !sectionHeading(section).trim()) nextErrors[`${index}-heading`] = "Enter a heading.";
      if (type === "homeMedia") (section.columns || []).forEach((column, columnIndex) => {
        if (!column.title?.trim()) nextErrors[`${index}-homeMedia-${columnIndex}-title`] = "Enter a column heading.";
        if (column.type === "moulds") (column.items || []).forEach((item, itemIndex) => {
          if (!item.image?.trim()) nextErrors[`${index}-homeMedia-${columnIndex}-mould-${itemIndex}-image`] = "Choose a mould thumbnail.";
          if (!item.text?.trim()) nextErrors[`${index}-homeMedia-${columnIndex}-mould-${itemIndex}-text`] = "Enter a mould description.";
        });
        if (column.type === "image" && !column.image?.trim()) nextErrors[`${index}-homeMedia-${columnIndex}-image`] = "Choose the certification image.";
        if (column.type === "video" && !column.src?.trim()) nextErrors[`${index}-homeMedia-${columnIndex}-src`] = "Enter the corporate video URL.";
      });
      if (type === "certificateGrid") (section.items || []).forEach((item, itemIndex) => {
        if (!item.title?.trim()) nextErrors[`${index}-certificate-${itemIndex}-title`] = "Enter a certificate title.";
        if (!item.image?.trim()) nextErrors[`${index}-certificate-${itemIndex}-image`] = "Upload a certificate file.";
      });
      if (type === "slides") (section.items || []).forEach((slide, itemIndex) => {
        if (!slide.heading?.trim()) nextErrors[`${index}-slide-${itemIndex}-heading`] = "Enter a slide heading.";
        if (!slide.image?.trim()) nextErrors[`${index}-slide-${itemIndex}-image`] = "Choose a slide image.";
      });
      if (type === "imageText" && !section.text?.trim()) nextErrors[`${index}-text`] = "Enter the section text.";
      if (type === "logoGrid") (section.items || []).forEach((item, itemIndex) => {
        if (!(item.name || item.label || "").trim()) nextErrors[`${index}-logo-${itemIndex}-name`] = "Enter a client name.";
      });
      if (type === "cards") (section.items || []).forEach((item, itemIndex) => {
        const heading = Array.isArray(item) ? item[0] : item.heading || item.title || item.name || item.label;
        if (!heading?.trim()) nextErrors[`${index}-card-${itemIndex}-heading`] = "Enter a card heading.";
      });
      if (type === "table") {
        if (!section.title?.trim()) nextErrors[`${index}-tableTitle`] = "Enter a table title.";
        (section.columns || []).forEach((column, columnIndex) => {
          if (!column.trim()) nextErrors[`${index}-column-${columnIndex}`] = "Enter a column name.";
        });
      }
      if (type === "download") {
        if (!section.label?.trim()) nextErrors[`${index}-label`] = "Enter a button label.";
        if (!section.href?.trim()) nextErrors[`${index}-href`] = "Enter a file or page URL.";
      }
      if (type === "gallery") (section.items || []).forEach((item, itemIndex) => {
        if (!item.image?.trim()) nextErrors[`${index}-gallery-${itemIndex}-image`] = "Choose an image.";
      });
    });
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function save(event) {
    event.preventDefault();
    notices.clear();
    if (!validate()) {
      notices.fail("Please fix the highlighted fields.");
      return;
    }
    const payload = {
      ...draft,
      title: draft.title.trim(),
      heroImage: draft.heroImage || "",
      seoTitle: draft.seoTitle.trim(),
      seoDescription: draft.seoDescription.trim(),
      sections: draft.sections,
      ...(record.id === "home" ? { homeBottom: draft.homeBottom } : {}),
      tables: [],
      images: [],
      items: [],
    };
    try {
      const saved = await onSave(payload);
      const nextDraft = normalizePage(saved || payload);
      setSavedDraft(nextDraft);
      setDraft(nextDraft);
      notices.success("Saved. Public page updated.");
    } catch {
      // The parent surfaces the request error.
    }
  }

  function discard() {
    if (isDirty && !window.confirm("Discard all unsaved changes?")) return;
    setDraft(clone(savedDraft));
    setErrors({});
    setUploadError("");
    notices.clear();
  }

  async function updateHeroImage(files) {
    setUploadError("");
    try {
      const urls = await uploadFiles(files);
      setDraft((current) => ({ ...current, heroImage: urls[0] }));
    } catch (error) {
      setUploadError(error.message);
    }
  }

  function resetFacilitiesCarousel() {
    if (!window.confirm("Restore the seeded live site carousel images and settings? Unsaved carousel edits will be replaced.")) return;
    setDraft((current) => ({ ...current, facilitiesCarousel: clone(facilitiesCarouselSeed) }));
    setErrors((current) => Object.fromEntries(
      Object.entries(current).filter(([key]) => !key.startsWith("facilitiesCarousel")),
    ));
    setUploadError("");
  }

  const route = draft.route || "/";
  const availableSectionTypes = sectionTypes.filter(
    ([value]) =>
      value !== "homeMedia" &&
      (value !== "certificateGrid" || record.id === "certificates"),
  );
  const firstTextSectionIndex = draft.sections.findIndex((section) => editorType(section) === "text");
  return <form className={styles.editor} onSubmit={save} noValidate>
    <div className={styles.pageHeader}>
      <div className={styles.fieldsGrid}>
        <Field label="Page title" required value={draft.title} error={errors.pageTitle} onChange={(title) => setDraft((current) => ({ ...current, title }))} />
        <label className={styles.switch}><input type="checkbox" checked={draft.visible !== false} onChange={(event) => setDraft((current) => ({ ...current, visible: event.target.checked }))} /> Page enabled</label>
      </div>
      <ImageField label="Hero / banner image" value={draft.heroImage} onError={setUploadError} onChange={(heroImage) => setDraft((current) => ({ ...current, heroImage }))} onUploaded={(urls) => setDraft((current) => ({ ...current, heroImage: urls[0] }))} />
      {uploadError && <p className={styles.fieldError} role="alert">{uploadError}</p>}
      <div className={styles.seoGrid}>
        <Field label="SEO title" value={draft.seoTitle} onChange={(seoTitle) => setDraft((current) => ({ ...current, seoTitle }))} />
        <Field label="SEO description" textarea value={draft.seoDescription} onChange={(seoDescription) => setDraft((current) => ({ ...current, seoDescription }))} />
      </div>
    </div>

    {record.id === "home" && <>
      <FacilitiesCarouselEditor
        carousel={draft.facilitiesCarousel}
        errors={errors}
        onChange={(update) => setDraft((current) => ({
          ...current,
          facilitiesCarousel: typeof update === "function" ? update(current.facilitiesCarousel) : update,
        }))}
        onError={setUploadError}
        onReset={resetFacilitiesCarousel}
      />
      <HomeBottomEditor
        value={draft.homeBottom}
        errors={errors}
        onChange={(homeBottom) => setDraft((current) => ({ ...current, homeBottom }))}
        onError={setUploadError}
      />
      <HomeHighlightsEditor
        value={draft.homeHighlights}
        errors={errors}
        onChange={(update) => setDraft((current) => ({
          ...current,
          homeHighlights: typeof update === "function" ? update(current.homeHighlights) : update,
        }))}
        onError={setUploadError}
      />
    </>}

    <div className={styles.sectionHeading}><div><h2>Sections</h2><p>Drag sections to change their order. Changes appear on the public page after saving.</p></div></div>
    {draft.sections.length === 0 && <p className={styles.empty}>No sections yet. Add a section to begin.</p>}
    <div className={styles.sectionList}>
      {draft.sections.map((section, index) => {
        const type = editorType(section);
        const label = sectionTypes.find(([value]) => value === type)?.[1] || "Text";
        const heading = sectionHeading(section) || `${label} section`;
        return <article className={styles.sectionCard} key={section.id || `${section.type}-${index}`} draggable onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); const from = Number(event.dataTransfer.getData("text/plain")); moveSection(from, index); }}>
          <header className={styles.cardHeader}>
            <span className={styles.dragHandle} aria-label={`Drag ${heading}`} title="Drag to reorder">⠿</span>
            <span className={styles.typeBadge}>{label}</span>
            <strong>{heading}</strong>
            <label className={styles.switch}><input type="checkbox" checked={section.visible !== false} onChange={(event) => updateSection(index, { ...section, visible: event.target.checked })} /> Visible</label>
            <button type="button" className={styles.iconButton} aria-label={`Move ${heading} up`} onClick={() => moveSection(index, index - 1)}>↑</button>
            <button type="button" className={styles.iconButton} aria-label={`Move ${heading} down`} onClick={() => moveSection(index, index + 1)}>↓</button>
            <button type="button" className={styles.iconButton} aria-expanded={!collapsed[index]} aria-label={`${collapsed[index] ? "Expand" : "Collapse"} ${heading}`} onClick={() => setCollapsed((current) => ({ ...current, [index]: !current[index] }))}>{collapsed[index] ? "⌄" : "⌃"}</button>
            <button type="button" className={styles.secondaryButton} onClick={() => setDraft((current) => ({ ...current, sections: [...current.sections.slice(0, index + 1), clone(section), ...current.sections.slice(index + 1)] }))}>Duplicate</button>
            <button type="button" className={styles.removeButton} onClick={() => { if (window.confirm("Delete this section?")) setDraft((current) => ({ ...current, sections: current.sections.filter((_, position) => position !== index) })); }}>Delete</button>
          </header>
          {!collapsed[index] && <div className={styles.cardBody}>
            {section.type !== type && <p className={styles.legacyInfo}>This existing section is displayed as {label}. Its original content structure is preserved.</p>}
            <SectionFields section={section} sectionIndex={index} settings={settings} errors={errors} onChange={(next) => updateSection(index, next)} onError={setUploadError} pageTitle={draft.title} isFirstTextSection={index === firstTextSectionIndex && type === "text"} />
          </div>}
        </article>;
      })}
    </div>

    <div className={styles.addSection}>
      <label htmlFor="new-section-type">Section type</label>
      <select id="new-section-type" value={newType} onChange={(event) => setNewType(event.target.value)}>
        {availableSectionTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <button type="button" className={styles.secondaryButton} onClick={() => setDraft((current) => ({ ...current, sections: [...current.sections, newSection(newType, settings)] }))}>+ Add section</button>
    </div>

    {uploadError && <p className={styles.fieldError} role="alert">{uploadError}</p>}
    <footer className={styles.stickyActions}>
      <span>{isDirty ? "Unsaved changes" : "All changes saved"}</span>
      <div>
        <button type="button" className={styles.secondaryButton} onClick={discard} disabled={!isDirty || busy}>Discard changes</button>
        <Link className={styles.secondaryButton} href={route} target="_blank" rel="noopener noreferrer">View on website</Link>
        <button type="submit" className={styles.primaryButton} disabled={busy || !isDirty}>{busy ? "Saving…" : "Save"}</button>
      </div>
    </footer>
  </form>;
}
