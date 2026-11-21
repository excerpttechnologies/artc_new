"use client";

import Image from "next/image";
import styles from "./PageSectionEditor.module.css";

const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxImageSize = 5 * 1024 * 1024;

function createId() {
  return `highlight-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;
}

function reorder(items, from, to) {
  if (from < 0 || from >= items.length || to < 0 || to >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

async function uploadImage(file) {
  if (!imageTypes.has(file.type)) throw new Error("Choose a JPG, PNG, or WebP image.");
  if (!file.size || file.size > maxImageSize) throw new Error("The image must be no larger than 5 MB.");
  const formData = new FormData();
  formData.append("files", file);
  const response = await fetch("/api/admin/uploads/gallery", { method: "POST", body: formData, cache: "no-store" });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Image upload failed.");
  return result.urls[0];
}

function Field({ label, value, onChange, error, type = "text", min, max, multiline = false }) {
  const Control = multiline ? "textarea" : "input";
  return <label className={styles.field}>
    <span>{label}</span>
    <Control type={multiline ? undefined : type} value={value ?? ""} min={min} max={max} onChange={(event) => onChange(event.target.value)} />
    {error && <small className={styles.fieldError} role="alert">{error}</small>}
  </label>;
}

export default function HomeHighlightsEditor({ value, onChange, onError, errors = {} }) {
  const data = value;

  function patch(values) {
    onChange({ ...data, ...values });
  }

  function updateItem(index, values) {
    patch({ items: data.items.map((item, position) => position === index ? { ...item, ...values } : item) });
  }

  function moveItem(from, to) {
    patch({ items: reorder(data.items, from, to) });
  }

  return <section className={styles.facilitiesCarouselEditor}>
    <div className={styles.sectionHeading}>
      <div><h2>Highlights</h2><p>Edit the feature points and collage image shown below the home-page feature cards.</p></div>
    </div>

    <div className={styles.fieldsGrid}>
      <label className={styles.switch}>
        <input type="checkbox" checked={data.enabled} onChange={(event) => patch({ enabled: event.target.checked })} />
        Show highlights
      </label>
      <label className={styles.field}>
        <span>Check icon colour</span>
        <input type="color" value={data.iconColor} onChange={(event) => patch({ iconColor: event.target.value })} />
        {errors.homeHighlightsIconColor && <small className={styles.fieldError} role="alert">{errors.homeHighlightsIconColor}</small>}
      </label>
    </div>

    <div className={styles.itemList}>
      {data.items.map((item, index) => <fieldset className={styles.itemCard} key={item.id}>
        <legend>Highlight {index + 1}</legend>
        <div className={styles.itemTop}>
          <span className={styles.dragHandle} draggable aria-label={`Drag highlight ${index + 1}`} onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))} onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
            event.preventDefault();
            moveItem(Number(event.dataTransfer.getData("text/plain")), index);
          }}>⠿ Drag to reorder</span>
          <button type="button" className={styles.iconButton} aria-label={`Move highlight ${index + 1} up`} onClick={() => moveItem(index, index - 1)}>↑</button>
          <button type="button" className={styles.iconButton} aria-label={`Move highlight ${index + 1} down`} onClick={() => moveItem(index, index + 1)}>↓</button>
          <button type="button" className={styles.removeButton} onClick={() => patch({ items: data.items.filter((_, position) => position !== index) })}>Delete</button>
        </div>
        <div className={styles.fieldsGrid}>
          <Field label="Title" value={item.title} error={errors[`homeHighlights-${index}-title`]} onChange={(title) => updateItem(index, { title })} />
          <Field label="Text" value={item.text} multiline error={errors[`homeHighlights-${index}-text`]} onChange={(text) => updateItem(index, { text })} />
          <label className={styles.switch}>
            <input type="checkbox" checked={item.visible !== false} onChange={(event) => updateItem(index, { visible: event.target.checked })} />
            Visible
          </label>
        </div>
      </fieldset>)}
      <button type="button" className={styles.secondaryButton} onClick={() => patch({
        items: [...data.items, { id: createId(), title: "", text: "", visible: true }],
      })}>+ Add highlight</button>
    </div>

    <fieldset className={styles.itemCard}>
      <legend>Collage image</legend>
      {data.image.src
        ? <div className={styles.imagePreview}>
          <Image src={data.image.src} alt={data.image.alt || "Collage preview"} width={150} height={100} />
          <button type="button" className={styles.removeButton} onClick={() => patch({ image: { ...data.image, src: "" } })}>Remove</button>
        </div>
        : <p className={styles.noImage}>No image selected</p>}
      <label className={styles.uploadButton}>
        Upload image
        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={async (event) => {
          const input = event.currentTarget;
          const file = input.files?.[0];
          if (!file) return;
          onError("");
          try {
            const src = await uploadImage(file);
            onChange((current) => ({ ...current, image: { ...current.image, src } }));
          } catch (error) {
            onError(error.message);
          } finally {
            input.value = "";
          }
        }} />
      </label>
      <div className={styles.fieldsGrid}>
        <Field label="Image alt text" value={data.image.alt} error={errors.homeHighlightsImageAlt} onChange={(alt) => patch({ image: { ...data.image, alt } })} />
        <Field label="Maximum image height (px)" type="number" min="1" max="1200" value={data.image.maxHeight} error={errors.homeHighlightsImageMaxHeight} onChange={(maxHeight) => patch({ image: { ...data.image, maxHeight: Number(maxHeight) } })} />
      </div>
      {errors.homeHighlightsImageSrc && <small className={styles.fieldError} role="alert">{errors.homeHighlightsImageSrc}</small>}
    </fieldset>
  </section>;
}
