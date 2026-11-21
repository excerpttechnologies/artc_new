"use client";

import { useState } from "react";
import Image from "next/image";
import seed from "../../data/home-bottom-seed.json";
import styles from "./PageSectionEditor.module.css";

const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxImageSize = 5 * 1024 * 1024;
const maxVideoSize = 20 * 1024 * 1024;
const iconOptions = [
  ["FaDraftingCompass", "Design / drafting compass"],
  ["FaCubes", "Raw material / cubes"],
  ["FaIndustry", "Factory"],
  ["FaTruck", "Delivery / truck"],
  ["FaTools", "Tools"],
  ["FaCogs", "Gears"],
  ["FaBox", "Box"],
  ["FaCheckCircle", "Check mark"],
];

function createId(prefix) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;
}

function reorder(items, from, to) {
  if (from < 0 || from >= items.length || to < 0 || to >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

async function uploadImages(files) {
  const selected = Array.from(files);
  if (!selected.length) return [];
  for (const file of selected) {
    if (!imageTypes.has(file.type)) throw new Error("Choose JPG, PNG, or WebP images.");
    if (!file.size || file.size > maxImageSize) throw new Error("Each image must be no larger than 5 MB.");
  }
  const formData = new FormData();
  selected.forEach((file) => formData.append("files", file));
  const response = await fetch("/api/admin/uploads/gallery", { method: "POST", body: formData, cache: "no-store" });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Image upload failed.");
  return result.urls;
}

async function uploadVideo(file) {
  if (file.type !== "video/mp4" || !file.size || file.size > maxVideoSize) {
    throw new Error("Choose an MP4 video no larger than 20 MB.");
  }
  const formData = new FormData();
  formData.append("file", file);
  const response = await fetch("/api/admin/uploads/home-video", { method: "POST", body: formData, cache: "no-store" });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Video upload failed.");
  return result.url;
}

function TextField({ label, value, onChange, type = "text", placeholder, error }) {
  return <label className={styles.field}>
    <span>{label}</span>
    <input type={type} value={value ?? ""} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    {error && <small className={styles.fieldError} role="alert">{error}</small>}
  </label>;
}

function ImageUpload({ label, value, onChange, onError, multiple = false, onUploaded, uploading, onUploading, error }) {
  return <div className={styles.imageField}>
    <span className={styles.fieldLabel}>{label}</span>
    {value
      ? <div className={styles.imagePreview}>
        <Image src={value} alt={`${label} preview`} width={150} height={90} />
        <button type="button" className={styles.removeButton} onClick={() => { if (window.confirm("Remove this image from the home page?")) onChange(""); }}>Remove</button>
      </div>
      : <p className={styles.noImage}>No image selected</p>}
    <label className={styles.uploadButton}>
      {uploading ? "Uploading…" : multiple ? "+ Add images" : "Upload image"}
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple={multiple} disabled={uploading} onChange={async (event) => {
        const input = event.currentTarget;
        const files = input.files;
        if (!files?.length) return;
        onUploading?.(true);
        onError("");
        try {
          const urls = await uploadImages(files);
          onUploaded ? onUploaded(urls, Array.from(files)) : onChange(urls[0]);
        } catch (error) {
          onError(error.message);
        } finally {
          onUploading?.(false);
          input.value = "";
        }
      }} />
    </label>
    {error && <span className={styles.fieldError} role="alert">{error}</span>}
  </div>;
}

export default function HomeBottomEditor({ value, onChange, onError, errors = {} }) {
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const data = {
    ...seed,
    ...value,
    process: { ...seed.process, ...value?.process, steps: value?.process?.steps || seed.process.steps },
    moulds: { ...seed.moulds, ...value?.moulds, items: value?.moulds?.items || seed.moulds.items },
    certification: { ...seed.certification, ...value?.certification },
    video: { ...seed.video, ...value?.video },
  };

  function patchProcess(values) {
    onChange({ ...data, process: { ...data.process, ...values } });
  }

  function updateStep(index, values) {
    patchProcess({ steps: data.process.steps.map((step, position) => position === index ? { ...step, ...values } : step) });
  }

  function patchMoulds(values) {
    onChange({ ...data, moulds: { ...data.moulds, ...values } });
  }

  function updateMould(index, values) {
    patchMoulds({ items: data.moulds.items.map((item, position) => position === index ? { ...item, ...values } : item) });
  }

  function reset() {
    if (!window.confirm("Reset the bottom section to the live site content? Unsaved bottom-section changes will be replaced.")) return;
    onChange(JSON.parse(JSON.stringify(seed)));
    onError("");
  }

  function reorderSteps(event, index) {
    event.preventDefault();
    patchProcess({ steps: reorder(data.process.steps, Number(event.dataTransfer.getData("text/plain")), index) });
  }

  function reorderMoulds(event, index) {
    event.preventDefault();
    patchMoulds({ items: reorder(data.moulds.items, Number(event.dataTransfer.getData("text/plain")), index) });
  }

  return <section className={styles.facilitiesCarouselEditor}>
    <div className={styles.sectionHeading}>
      <div><h2>Bottom section</h2><p>Edit the process steps, moulds, certificate, and corporate video.</p></div>
      <button type="button" className={styles.secondaryButton} onClick={reset}>Reset to live site content</button>
    </div>

    <fieldset className={styles.itemCard}>
      <legend>Process steps</legend>
      <TextField label="Heading" value={data.process.heading} error={errors.homeBottomProcessHeading} onChange={(heading) => patchProcess({ heading })} />
      <div className={styles.itemList}>
        {data.process.steps.map((step, index) => <fieldset className={styles.itemCard} key={step.id}>
          <legend>Step {index + 1}</legend>
          <div className={styles.itemTop}>
            <span className={styles.dragHandle} draggable aria-label={`Drag step ${index + 1}`} onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))} onDragOver={(event) => event.preventDefault()} onDrop={reorderSteps}>⠿ Drag to reorder</span>
            <button type="button" className={styles.iconButton} aria-label={`Move step ${index + 1} up`} onClick={() => patchProcess({ steps: reorder(data.process.steps, index, index - 1) })}>↑</button>
            <button type="button" className={styles.iconButton} aria-label={`Move step ${index + 1} down`} onClick={() => patchProcess({ steps: reorder(data.process.steps, index, index + 1) })}>↓</button>
            <button type="button" className={styles.removeButton} onClick={() => { if (window.confirm(`Move process step ${index + 1} to Trash?`)) patchProcess({ steps: data.process.steps.filter((_, position) => position !== index) }); }}>Delete</button>
          </div>
          <div className={styles.fieldsGrid}>
            <TextField label="Title" value={step.title} error={errors[`homeBottomStep-${index}-title`]} onChange={(title) => updateStep(index, { title })} />
            <TextField label="Subtitle" value={step.subtitle} error={errors[`homeBottomStep-${index}-subtitle`]} onChange={(subtitle) => updateStep(index, { subtitle })} />
            <label className={styles.field}><span>Icon</span><select value={step.icon} onChange={(event) => updateStep(index, { icon: event.target.value })}>
              {iconOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select></label>
            <label className={styles.field}><span>Icon colour</span><input type="color" value={step.color || "#0097a7"} onChange={(event) => updateStep(index, { color: event.target.value })} /></label>
            <label className={styles.switch}><input type="checkbox" checked={step.visible !== false} onChange={(event) => updateStep(index, { visible: event.target.checked })} /> Visible</label>
          </div>
        </fieldset>)}
        <button type="button" className={styles.secondaryButton} onClick={() => patchProcess({ steps: [...data.process.steps, { id: createId("step"), title: "", subtitle: "", icon: "FaDraftingCompass", color: "#2f6fb5", visible: true }] })}>+ Add step</button>
      </div>
    </fieldset>

    <fieldset className={styles.itemCard}>
      <legend>Moulds</legend>
      <TextField label="Heading" value={data.moulds.heading} error={errors.homeBottomMouldsHeading} onChange={(heading) => patchMoulds({ heading })} />
      <div className={styles.itemList}>
        <ImageUpload
          label="Add mould images (JPG, PNG, or WebP; up to 5 MB each)"
          multiple
          uploading={uploadingImages}
          value=""
          onChange={() => {}}
          onError={onError}
          onUploading={setUploadingImages}
          onUploaded={(urls) => patchMoulds({ items: [...data.moulds.items, ...urls.map((image) => ({ id: createId("mould"), title: "", image, link: "", visible: true }))] })}
        />
        {data.moulds.items.map((item, index) => <fieldset className={styles.itemCard} key={item.id}>
          <legend>Mould {index + 1}</legend>
          <div className={styles.itemTop}>
            <span className={styles.dragHandle} draggable aria-label={`Drag mould ${index + 1}`} onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))} onDragOver={(event) => event.preventDefault()} onDrop={reorderMoulds}>⠿ Drag to reorder</span>
            <button type="button" className={styles.iconButton} aria-label={`Move mould ${index + 1} up`} onClick={() => patchMoulds({ items: reorder(data.moulds.items, index, index - 1) })}>↑</button>
            <button type="button" className={styles.iconButton} aria-label={`Move mould ${index + 1} down`} onClick={() => patchMoulds({ items: reorder(data.moulds.items, index, index + 1) })}>↓</button>
            <button type="button" className={styles.removeButton} onClick={() => { if (window.confirm(`Move mould item ${index + 1} to Trash?`)) patchMoulds({ items: data.moulds.items.filter((_, position) => position !== index) }); }}>Delete</button>
          </div>
          <div className={styles.fieldsGrid}>
            <ImageUpload label="Mould image" value={item.image} error={errors[`homeBottomMould-${index}-image`]} onChange={(image) => updateMould(index, { image })} onError={onError} />
            <TextField label="Title" value={item.title} error={errors[`homeBottomMould-${index}-title`]} onChange={(title) => updateMould(index, { title })} />
            <TextField label="Link (optional)" value={item.link} onChange={(link) => updateMould(index, { link })} />
            <label className={styles.switch}><input type="checkbox" checked={item.visible !== false} onChange={(event) => updateMould(index, { visible: event.target.checked })} /> Visible</label>
          </div>
        </fieldset>)}
        <button type="button" className={styles.secondaryButton} onClick={() => patchMoulds({ items: [...data.moulds.items, { id: createId("mould"), title: "", image: "", link: "", visible: true }] })}>+ Add mould</button>
      </div>
    </fieldset>

    <fieldset className={styles.itemCard}>
      <legend>Certification</legend>
      <TextField label="Heading" value={data.certification.heading} error={errors.homeBottomCertificationHeading} onChange={(heading) => onChange({ ...data, certification: { ...data.certification, heading } })} />
      <label className={styles.switch}>
        <input type="checkbox" checked={data.certification.useCertificatesPageImage} onChange={(event) => onChange({ ...data, certification: { ...data.certification, useCertificatesPageImage: event.target.checked } })} />
        Use Certificates page image
      </label>
      {!data.certification.useCertificatesPageImage && <ImageUpload
        label="Certification image"
        value={data.certification.image}
        error={errors.homeBottomCertificationImage}
        onChange={(image) => onChange({ ...data, certification: { ...data.certification, image } })}
        onError={onError}
      />}
    </fieldset>

    <fieldset className={styles.itemCard}>
      <legend>Corporate video</legend>
      <TextField label="Heading" value={data.video.heading} error={errors.homeBottomVideoHeading} onChange={(heading) => onChange({ ...data, video: { ...data.video, heading } })} />
      <div className={styles.fieldsGrid}>
        <label className={styles.field}><span>MP4 video (up to 20 MB)</span>
          <input type="file" accept="video/mp4,.mp4" disabled={uploadingVideo} onChange={async (event) => {
            const input = event.currentTarget;
            const file = input.files?.[0];
            if (!file) return;
            setUploadingVideo(true);
            onError("");
            try {
              const url = await uploadVideo(file);
              onChange({ ...data, video: { ...data.video, file: url } });
            } catch (error) {
              onError(error.message);
            } finally {
              setUploadingVideo(false);
              input.value = "";
            }
          }} />
        </label>
        <TextField label="Video file URL" value={data.video.file} error={errors.homeBottomVideoFile} onChange={(file) => onChange({ ...data, video: { ...data.video, file } })} />
        <ImageUpload label="Poster image" value={data.video.poster} onChange={(poster) => onChange({ ...data, video: { ...data.video, poster } })} onError={onError} />
        <label className={styles.switch}><input type="checkbox" checked={data.video.loop !== false} onChange={(event) => onChange({ ...data, video: { ...data.video, loop: event.target.checked } })} /> Loop</label>
        <label className={styles.switch}><input type="checkbox" checked={data.video.muted !== false} onChange={(event) => onChange({ ...data, video: { ...data.video, muted: event.target.checked } })} /> Muted</label>
        <label className={styles.switch}><input type="checkbox" checked={data.video.showControls === true} onChange={(event) => onChange({ ...data, video: { ...data.video, showControls: event.target.checked } })} /> Show player controls</label>
      </div>
    </fieldset>
  </section>;
}
