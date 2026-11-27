"use client";

import { useMemo, useState } from "react";
import styles from "./ContentManager.module.css";
import PageSectionEditor from "./PageSectionEditor";
import siteData from "../../siteData";
import { getBrochureAction, getGoogleDriveLinks, isValidHttpsUrl } from "../../lib/brochure";

const endpoint = (collection, id) =>
  `/api/admin/collections/${collection}${id ? `/${encodeURIComponent(id)}` : ""}`;

async function requestJson(url, options) {
  const response = await fetch(url, { cache: "no-store", ...options });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "The request could not be completed.");
  return result;
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function useMessages() {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  return {
    message,
    error,
    clear: () => { setMessage(""); setError(""); },
    success: (value) => { setError(""); setMessage(value); },
    fail: (value) => { setMessage(""); setError(value); },
  };
}

function PageHeading({ title, subtitle, actions }) {
  return (
    <header className={styles.heading}>
      <div>
        <p>WEBSITE ADMINISTRATION</p>
        <h1>{title}</h1>
        {subtitle && <span>{subtitle}</span>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}

function Notice({ message, error }) {
  if (!message && !error) return null;
  return <p className={error ? styles.error : styles.success} role={error ? "alert" : "status"}>{error || message}</p>;
}

function BulkActions({ collection, ids, onComplete, onError }) {
  const [busy, setBusy] = useState(false);
  if (!ids.length) return null;
  async function run(action) {
    if (action === "delete" && !window.confirm(`Move ${ids.length} selected ${collection} item${ids.length === 1 ? "" : "s"} to Trash?`)) return;
    setBusy(true);
    try {
      await requestJson("/api/admin/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collection, action, ids }),
      });
      await onComplete();
    } catch (error) {
      onError(error.message);
    } finally {
      setBusy(false);
    }
  }
  return <div className={styles.bulkActions}>
    <strong>{ids.length} selected</strong>
    <button type="button" disabled={busy} onClick={() => run("show")}>Show</button>
    <button type="button" disabled={busy} onClick={() => run("hide")}>Hide</button>
    <button type="button" disabled={busy} onClick={() => run("delete")}>{busy ? "Working…" : "Move to Trash"}</button>
  </div>;
}

function useCollection(collection, initialRecords) {
  const [records, setRecords] = useState(initialRecords || []);
  const [loading, setLoading] = useState(false);
  const notices = useMessages();

  async function refresh() {
    setLoading(true);
    try {
      const { records: nextRecords } = await requestJson(endpoint(collection));
      setRecords(nextRecords);
    } catch (error) {
      notices.fail(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function save(record) {
    const result = record.id
      ? await requestJson(endpoint(collection, record.id), {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(record),
        })
      : await requestJson(endpoint(collection), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(record),
        });
    await refresh();
    notices.success(record.id ? "Changes saved." : "Record added.");
    return result.record;
  }

  async function remove(id) {
    await requestJson(endpoint(collection, id), { method: "DELETE" });
    await refresh();
    notices.success("Record deleted.");
  }

  return { records, setRecords, loading, refresh, save, remove, notices };
}

function GalleryManager({ initialRecords }) {
  const state = useCollection("gallery", initialRecords);
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [draggedId, setDraggedId] = useState("");
  const [busy, setBusy] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const visible = useMemo(() => state.records
    .filter((record) => !query || `${record.caption} ${record.category}`.toLowerCase().includes(query.toLowerCase()))
    .filter((record) => !filter || record.category === filter)
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)), [filter, query, state.records]);
  const categories = [...new Set(state.records.map((record) => record.category).filter(Boolean))];

  async function uploadFiles(files) {
    const formData = new FormData();
    files.forEach((file) => formData.append("files", file));
    const result = await requestJson("/api/admin/uploads/gallery", { method: "POST", body: formData });
    return result.urls;
  }

  async function addImages(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const files = Array.from(form.elements.images.files || []);
    if (!files.length) {
      state.notices.fail("Choose at least one image.");
      return;
    }
    setBusy(true);
    state.notices.clear();
    try {
      const urls = await uploadFiles(files);
      for (let index = 0; index < urls.length; index += 1) {
        await requestJson(endpoint("gallery"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image: urls[index],
            caption: files[index].name.replace(/\.[^.]+$/, ""),
            category: form.elements.category.value.trim() || "Moulds",
            mediaType: "image",
            visible: true,
            sortOrder: state.records.length + index,
          }),
        });
      }
      await state.refresh();
      form.reset();
      state.notices.success(`${urls.length} image${urls.length === 1 ? "" : "s"} added.`);
    } catch (error) {
      state.notices.fail(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function move(record, offset) {
    const current = visible.findIndex((item) => item.id === record.id);
    const target = visible[current + offset];
    if (!target) return;
    try {
      await Promise.all([
        requestJson(endpoint("gallery", record.id), { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sortOrder: target.sortOrder }) }),
        requestJson(endpoint("gallery", target.id), { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sortOrder: record.sortOrder }) }),
      ]);
      await state.refresh();
      state.notices.success("Gallery order updated.");
    } catch (error) {
      state.notices.fail(error.message);
    }
  }

  return (
    <div>
      <PageHeading title="Moulds Gallery" subtitle={`${state.records.length} gallery items`} />
      <Notice message={state.notices.message} error={state.notices.error} />
      <form className={styles.uploadBar} onSubmit={addImages}>
        <label>Images <input name="images" type="file" accept="image/jpeg,image/png,image/webp" multiple required /></label>
        <label>Category <input name="category" placeholder="Moulds" defaultValue="Moulds" /></label>
        <button className={styles.primary} disabled={busy}>{busy ? "Uploading..." : "Add image(s)"}</button>
      </form>
      <div className={styles.toolbar}>
        <input aria-label="Search gallery" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search images" />
        <select aria-label="Filter by gallery category" value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="">All categories</option>
          {categories.map((category) => <option key={category}>{category}</option>)}
        </select>
      </div>
      <div className={styles.bulkSelectBar}>
        <label><input type="checkbox" checked={visible.length > 0 && visible.every((item) => selectedIds.includes(item.id))} onChange={(event) => {
          const visibleIds = visible.map((item) => item.id);
          setSelectedIds((current) => event.target.checked
            ? Array.from(new Set([...current, ...visibleIds]))
            : current.filter((id) => !visibleIds.includes(id)));
        }} /> Select all filtered</label>
        <BulkActions collection="gallery" ids={selectedIds} onComplete={async () => { setSelectedIds([]); await state.refresh(); }} onError={state.notices.fail} />
      </div>
      {editing && (
        <form className={styles.inlineForm} onSubmit={async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          try {
            await state.save({ ...editing, caption: form.elements.caption.value.trim(), category: form.elements.category.value.trim() });
            setEditing(null);
          } catch (error) { state.notices.fail(error.message); }
        }}>
          <h2>Edit gallery item</h2>
          <label>Caption <input name="caption" defaultValue={editing.caption} required maxLength={160} /></label>
          <label>Category <input name="category" defaultValue={editing.category} required maxLength={80} /></label>
          <button className={styles.primary}>Save</button>
          <button type="button" className={styles.secondary} onClick={() => setEditing(null)}>Cancel</button>
        </form>
      )}
      {state.loading ? <p className={styles.empty}>Loading gallery…</p> : visible.length === 0 ? <p className={styles.empty}>No gallery images found.</p> : (
        <div className={styles.galleryGrid}>
          {visible.map((item, index) => (
            <article
              className={styles.galleryCard}
              key={item.id}
              draggable
              onDragStart={() => setDraggedId(item.id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={async () => {
                if (!draggedId || draggedId === item.id) return;
                const reordered = [...visible];
                const from = reordered.findIndex((entry) => entry.id === draggedId);
                const to = reordered.findIndex((entry) => entry.id === item.id);
                const [moved] = reordered.splice(from, 1);
                reordered.splice(to, 0, moved);
                try {
                  await Promise.all(reordered.map((entry, sortOrder) => requestJson(endpoint("gallery", entry.id), {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ sortOrder }),
                  })));
                  await state.refresh();
                  state.notices.success("Gallery order updated.");
                } catch (error) {
                  state.notices.fail(error.message);
                } finally {
                  setDraggedId("");
                }
              }}
            >
              {item.mediaType === "video" ? <video src={item.image} muted controls /> : <img src={item.image} alt={item.caption || ""} />}
              <strong>{item.caption}</strong><small>{item.category}</small>
              <div className={styles.cardActions}>
                <label className={styles.toggle}><input type="checkbox" checked={selectedIds.includes(item.id)} onChange={(event) => setSelectedIds((current) => event.target.checked ? [...new Set([...current, item.id])] : current.filter((id) => id !== item.id))} /> Select</label>
                <button type="button" title="Move up" aria-label="Move up" disabled={index === 0} onClick={() => move(item, -1)}>↑</button>
                <button type="button" title="Move down" aria-label="Move down" disabled={index === visible.length - 1} onClick={() => move(item, 1)}>↓</button>
                <label className={styles.toggle}><input type="checkbox" checked={item.visible !== false} onChange={async (event) => {
                  try { await state.save({ ...item, visible: event.target.checked }); }
                  catch (error) { state.notices.fail(error.message); }
                }} /> Visible</label>
                <button type="button" onClick={() => setEditing(item)}>Edit</button>
                <button type="button" className={styles.dangerText} onClick={async () => {
                  if (!window.confirm(`Move "${item.caption}" to Trash?`)) return;
                  try { await state.remove(item.id); } catch (error) { state.notices.fail(error.message); }
                }}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function EnquiriesManager({ initialRecords }) {
  const state = useCollection("enquiries", initialRecords);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [source, setSource] = useState("");
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const sources = [...new Set([...state.records.map((record) => record.source), "Chat assistant"])]
    .filter(Boolean)
    .sort();
  const records = state.records.filter((record) =>
    (!status || record.status === status) &&
    (!source || record.source === source) &&
    (!query || `${record.name} ${record.phone} ${record.email} ${record.product} ${record.requirement} ${(record.conversation || []).map((message) => message.text).join(" ")}`.toLowerCase().includes(query.toLowerCase())),
  );

  function exportCsv() {
    const fields = ["name", "phone", "email", "product", "requirement", "source", "createdAt", "status", "pageUrl", "conversation"];
    const csvCell = (value) => {
      const text = String(value ?? "");
      const safeText = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
      return `"${safeText.replace(/"/g, '""')}"`;
    };
    const csv = [
      fields.map(csvCell).join(","),
      ...records.map((item) => fields.map((field) => {
        const value = field === "conversation"
          ? (item.conversation || []).map((message) => `${message.role} [${message.time}]: ${message.text}`).join("\n")
          : item[field];
        return csvCell(value);
      }).join(",")),
    ].join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = "enquiries.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <div>
      <PageHeading title="Enquiries" subtitle={`${records.length} enquiries`} actions={<><button className={styles.secondary} onClick={exportCsv}>Export CSV</button><button className={styles.primary} onClick={() => setEditing({ status: "New", source: "Admin" })}>+ Add enquiry</button></>} />
      <Notice message={state.notices.message} error={state.notices.error} />
      <div className={styles.toolbar}>
        <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search enquiries" placeholder="Search name, contact or requirement" />
        <select aria-label="Filter enquiries by status" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All statuses</option><option>New</option><option>Contacted</option><option>Closed</option>
        </select>
        <select aria-label="Filter enquiries by source" value={source} onChange={(event) => setSource(event.target.value)}>
          <option value="">All sources</option>
          {sources.map((itemSource) => <option key={itemSource}>{itemSource}</option>)}
        </select>
      </div>
      <div className={styles.bulkSelectBar}>
        <label><input type="checkbox" checked={records.length > 0 && records.every((item) => selectedIds.includes(item.id))} onChange={(event) => {
          const ids = records.map((item) => item.id);
          setSelectedIds((current) => event.target.checked
            ? Array.from(new Set([...current, ...ids]))
            : current.filter((id) => !ids.includes(id)));
        }} /> Select all filtered</label>
        <BulkActions collection="enquiries" ids={selectedIds} onComplete={async () => { setSelectedIds([]); await state.refresh(); }} onError={state.notices.fail} />
      </div>
      {records.length === 0 ? <p className={styles.empty}>No enquiries found.</p> : (
        <div className={styles.tableWrap}><table><thead><tr><th>Select</th><th>Name</th><th>Phone</th><th>Email</th><th>Product / requirement</th><th>Source</th><th>Date</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{records.map((item) => <tr key={item.id}>
            <td><input aria-label={`Select enquiry from ${item.name || "Website visitor"}`} type="checkbox" checked={selectedIds.includes(item.id)} onChange={(event) => setSelectedIds((current) => event.target.checked ? [...new Set([...current, item.id])] : current.filter((id) => id !== item.id))} /></td>
            <td>{item.name || (item.source === "Chat assistant" ? "Website visitor" : "—")}{item.sample && <small className={styles.sample}>Sample</small>}</td><td>{item.phone || "—"}</td><td>{item.email || "—"}</td>
            <td>{item.product || item.lookingFor || item.requirement || item.subject || "—"}</td><td>{item.source || "Contact form"}</td><td>{formatDate(item.createdAt || item.receivedAt)}</td>
            <td><select aria-label={`Status for ${item.name}`} value={item.status || "New"} onChange={async (event) => {
              try {
                await requestJson(endpoint("enquiries", item.id), {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ status: event.target.value }),
                });
                await state.refresh();
                state.notices.success("Enquiry status updated.");
              } catch (error) { state.notices.fail(error.message); }
            }}><option>New</option><option>Contacted</option><option>Closed</option></select></td>
            <td><button className={styles.smallButton} onClick={() => setSelected(item)}>View</button> <button className={styles.smallButton} onClick={() => setEditing(item)}>Edit</button> <button className={styles.smallDanger} onClick={async () => {
              if (!window.confirm("Move this enquiry to Trash?")) return;
              try { await state.remove(item.id); } catch (error) { state.notices.fail(error.message); }
            }}>Delete</button></td>
          </tr>)}</tbody>
        </table></div>
      )}
      {selected && <div className={styles.overlay} role="presentation" onClick={() => setSelected(null)}><section className={styles.drawer} role="dialog" aria-modal="true" aria-label="Enquiry details" onClick={(event) => event.stopPropagation()}>
        <button className={styles.close} onClick={() => setSelected(null)} aria-label="Close enquiry details">×</button><h2>{selected.name || (selected.source === "Chat assistant" ? "Website visitor" : "Enquiry")}</h2><p>{selected.product || selected.lookingFor || selected.subject || selected.requirement || "—"}</p>
        {selected.source === "Chat assistant" && <>
          <section className={styles.chatEnquiryDetails}>
            <p><strong>Page:</strong> {selected.pageUrl ? <a href={selected.pageUrl} target="_blank" rel="noopener noreferrer">{selected.pageUrl}</a> : "—"}</p>
            <p><strong>Phone:</strong> {selected.phone || "—"}</p>
            <p><strong>Email:</strong> {selected.email || "—"}</p>
          </section>
          <h3 className={styles.chatConversationHeading}>Chat conversation</h3>
          <div className={styles.chatConversation}>
            {(selected.conversation || []).map((message, index) => <article className={styles.chatMessage} key={`${message.time}-${index}`}>
              <strong>{message.role === "assistant" ? "Assistant" : "Visitor"}</strong>
              <time>{formatDate(message.time)}</time>
              <p>{message.text}</p>
            </article>)}
          </div>
        </>}
        <dl>{Object.entries(selected).filter(([key]) => {
          if (["id", "sample"].includes(key)) return false;
          if (selected.source === "Chat assistant" && ["conversation", "sessionId", "pageUrl", "name", "phone", "email"].includes(key)) return false;
          return true;
        }).map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{typeof value === "string" ? value : Array.isArray(value) ? value.join(", ") : value && typeof value === "object" ? Object.values(value).join(", ") : String(value ?? "—")}</dd></div>)}</dl>
        <button className={styles.primary} onClick={() => { setEditing(selected); setSelected(null); }}>Edit enquiry</button>
      </section></div>}
      {editing && <div className={styles.overlay} onClick={() => setEditing(null)}><form className={styles.modal} onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const values = Object.fromEntries(["name", "phone", "email", "product", "requirement", "source", "message"].map((key) => [key, form.elements[key].value.trim()]));
        try {
          if (editing.source !== "Chat assistant" && !values.phone && !values.email) throw new Error("Enter a phone number or email address.");
          await state.save({
            id: editing.id,
            ...values,
            status: form.elements.status.value,
            createdAt: editing.createdAt || new Date().toISOString(),
          });
          setEditing(null);
          setSelected(null);
        } catch (error) { state.notices.fail(error.message); }
      }} onClick={(event) => event.stopPropagation()}>
        <button type="button" className={styles.close} onClick={() => setEditing(null)} aria-label="Close enquiry form">×</button><h2>{editing.id ? "Edit enquiry" : "Add enquiry"}</h2>
        <label>Name<input name="name" defaultValue={editing.name || ""} required={editing.source !== "Chat assistant"} /></label>
        <label>Phone<input name="phone" defaultValue={editing.phone || ""} /></label>
        <label>Email<input name="email" type="email" defaultValue={editing.email || ""} /></label>
        <label>Product / enquiry<input name="product" defaultValue={editing.product || editing.lookingFor || ""} /></label>
        <label>Requirement<textarea name="requirement" defaultValue={editing.requirement || editing.message || ""} /></label>
        <label>Source<input name="source" defaultValue={editing.source || ""} /></label>
        <label>Status<select name="status" defaultValue={editing.status || "New"}><option>New</option><option>Contacted</option><option>Closed</option></select></label>
        <div className={styles.actions}><button className={styles.primary}>Save enquiry</button><button type="button" className={styles.secondary} onClick={() => setEditing(null)}>Cancel</button></div>
      </form></div>}
    </div>
  );
}

const defaultCareersPage = siteData.careersPage;

function CareersManager({ initialRecords, initialSettings }) {
  const state = useCollection("careers", initialRecords);
  const [editing, setEditing] = useState(null);
  const [settings, setSettings] = useState(initialSettings);
  const [careerPage, setCareerPage] = useState({
    ...defaultCareersPage,
    ...(initialSettings?.careersPage || {}),
    form: {
      ...defaultCareersPage.form,
      ...(initialSettings?.careersPage?.form || {}),
      fields: { ...defaultCareersPage.form.fields, ...(initialSettings?.careersPage?.form?.fields || {}) },
      errors: { ...defaultCareersPage.form.errors, ...(initialSettings?.careersPage?.form?.errors || {}) },
    },
  });
  const [savingPage, setSavingPage] = useState(false);
  const fields = ["title", "department", "location", "type", "description", "requirements", "lastDate"];
  async function saveCareerPage(event) {
    event.preventDefault();
    setSavingPage(true);
    state.notices.clear();
    try {
      const result = await requestJson(endpoint("settings", settings.id), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...settings, careersPage: careerPage }),
      });
      setSettings(result.record);
      setCareerPage(result.record.careersPage);
      state.notices.success("Careers page content saved and published.");
    } catch (error) {
      state.notices.fail(error.message);
    } finally {
      setSavingPage(false);
    }
  }
  async function moveOpening(item, offset) {
    const ordered = [...state.records].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    const index = ordered.findIndex((entry) => entry.id === item.id);
    const target = index + offset;
    if (target < 0 || target >= ordered.length) return;
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    try {
      await Promise.all(ordered.map((entry, sortOrder) => requestJson(endpoint("careers", entry.id), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sortOrder }),
      })));
      await state.refresh();
      state.notices.success("Opening order updated.");
    } catch (error) {
      state.notices.fail(error.message);
    }
  }
  return (
    <div>
      <PageHeading title="Careers page content" subtitle="Edit the public careers page text and application form." />
      <Notice message={state.notices.message} error={state.notices.error} />
      <form className={styles.editor} onSubmit={saveCareerPage}>
        <label>Page title<input value={careerPage.title} onChange={(event) => setCareerPage((current) => ({ ...current, title: event.target.value }))} required /></label>
        <label>Vacancies intro line<input value={careerPage.introLine} onChange={(event) => setCareerPage((current) => ({ ...current, introLine: event.target.value }))} required /></label>
        <label>No openings message<textarea value={careerPage.noOpeningsMessage} onChange={(event) => setCareerPage((current) => ({ ...current, noOpeningsMessage: event.target.value }))} required /></label>
        <label>Forward your CV line<input value={careerPage.forwardCvLine} onChange={(event) => setCareerPage((current) => ({ ...current, forwardCvLine: event.target.value }))} required /></label>
        <label>Hero image path<input value={careerPage.heroImage} onChange={(event) => setCareerPage((current) => ({ ...current, heroImage: event.target.value }))} required /></label>
        <label>Hero image alt text<input value={careerPage.heroAlt} onChange={(event) => setCareerPage((current) => ({ ...current, heroAlt: event.target.value }))} /></label>
        <label className={styles.check}><input type="checkbox" checked={careerPage.showCoverNote} onChange={(event) => setCareerPage((current) => ({ ...current, showCoverNote: event.target.checked }))} />Show cover note</label>
        <label>Application success message<textarea value={careerPage.successMessage} onChange={(event) => setCareerPage((current) => ({ ...current, successMessage: event.target.value }))} required /></label>
        <label>Consent text<textarea value={careerPage.consentText} onChange={(event) => setCareerPage((current) => ({ ...current, consentText: event.target.value }))} required /></label>
        <div className={styles.actions}><button className={styles.primary} disabled={savingPage}>{savingPage ? "Saving…" : "Save careers page"}</button></div>
      </form>
      <PageHeading title="Careers" subtitle={`${state.records.length} job openings`} actions={<button className={styles.primary} onClick={() => setEditing({ visible: true, type: "Full-time", sortOrder: state.records.length })}>+ Add opening</button>} />
      {state.records.length === 0 ? <p className={styles.empty}>No job openings yet.</p> : <div className={styles.tableWrap}><table><thead><tr><th>Position</th><th>Department</th><th>Location</th><th>Last date</th><th>Visible</th><th>Actions</th></tr></thead><tbody>
        {[...state.records].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)).map((item, index, ordered) => <tr key={item.id}><td>{item.title}{item.sample && <small className={styles.sample}>Sample</small>}</td><td>{item.department || "—"}</td><td>{item.location || "—"}</td><td>{item.lastDate || "—"}</td>
          <td><input aria-label={`Show ${item.title} on careers page`} type="checkbox" checked={item.visible !== false} onChange={async (event) => { try { await state.save({ ...item, visible: event.target.checked }); } catch (error) { state.notices.fail(error.message); } }} /></td>
          <td><button className={styles.smallButton} aria-label={`Move ${item.title} up`} disabled={index === 0} onClick={() => moveOpening(item, -1)}>↑</button> <button className={styles.smallButton} aria-label={`Move ${item.title} down`} disabled={index === ordered.length - 1} onClick={() => moveOpening(item, 1)}>↓</button> <button className={styles.smallButton} onClick={() => setEditing(item)}>Edit</button> <button className={styles.smallDanger} onClick={async () => { if (!window.confirm(`Move "${item.title}" to Trash?`)) return; try { await state.remove(item.id); } catch (error) { state.notices.fail(error.message); } }}>Delete</button></td>
        </tr>)}</tbody></table></div>}
      {editing && <div className={styles.overlay}><form className={styles.modal} onSubmit={async (event) => {
        event.preventDefault(); const form = event.currentTarget; const values = Object.fromEntries(fields.map((field) => [field, form.elements[field].value.trim()]));
        try { await state.save({ ...editing, ...values, visible: form.elements.visible.checked }); setEditing(null); } catch (error) { state.notices.fail(error.message); }
      }}>
        <button type="button" className={styles.close} onClick={() => setEditing(null)} aria-label="Close">×</button><h2>{editing.id ? "Edit opening" : "Add opening"}</h2>
        {fields.map((field) => <label key={field}>{field.replace(/[A-Z]/g, (letter) => ` ${letter}`).replace(/^./, (letter) => letter.toUpperCase())}
          {["description", "requirements"].includes(field) ? <textarea name={field} defaultValue={editing[field] || ""} required={field === "description"} /> : <input name={field} defaultValue={editing[field] || ""} required={field === "title"} />}</label>)}
        <label className={styles.check}><input name="visible" type="checkbox" defaultChecked={editing.visible !== false} /> Visible on website</label>
        <div className={styles.actions}><button className={styles.primary}>Save opening</button><button type="button" className={styles.secondary} onClick={() => setEditing(null)}>Cancel</button></div>
      </form></div>}
    </div>
  );
}

function ApplicationsManager({ initialRecords }) {
  const state = useCollection("applications", initialRecords);
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  function exportCsv() {
    const fields = ["name", "email", "phone", "location", "experience", "functionalArea", "jobId", "jobTitle", "status", "createdAt", "consent", "resumeFile", "resumeOriginalName"];
    const csv = [fields.join(","), ...state.records.map((item) => fields.map((field) => `"${String(item[field] ?? "").replace(/"/g, '""')}"`).join(","))].join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = "applications.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }
  return (
    <div><PageHeading title="Applications" subtitle={`${state.records.length} job applications`} actions={<><button className={styles.secondary} onClick={exportCsv}>Export CSV</button><button className={styles.primary} onClick={() => setEditing({ status: "New" })}>+ Add application</button></>} /><Notice message={state.notices.message} error={state.notices.error} />
      <div className={styles.bulkSelectBar}>
        <label><input type="checkbox" checked={state.records.length > 0 && state.records.every((item) => selectedIds.includes(item.id))} onChange={(event) => setSelectedIds(event.target.checked ? state.records.map((item) => item.id) : [])} /> Select all</label>
        <BulkActions collection="applications" ids={selectedIds} onComplete={async () => { setSelectedIds([]); await state.refresh(); }} onError={state.notices.fail} />
      </div>
      {state.records.length === 0 ? <p className={styles.empty}>No applications found.</p> : <div className={styles.tableWrap}><table><thead><tr><th>Select</th><th>Applicant</th><th>Phone</th><th>Email</th><th>Job applied</th><th>Date</th><th>Status</th><th>Resume</th><th>Actions</th></tr></thead><tbody>
        {state.records.map((item) => <tr key={item.id}><td><input aria-label={`Select application from ${item.name}`} type="checkbox" checked={selectedIds.includes(item.id)} onChange={(event) => setSelectedIds((current) => event.target.checked ? [...new Set([...current, item.id])] : current.filter((id) => id !== item.id))} /></td><td>{item.name}</td><td>{item.phone || "—"}</td><td>{item.email}</td><td>{item.jobTitle}</td><td>{formatDate(item.createdAt)}</td>
          <td><select value={item.status || "New"} aria-label={`Application status for ${item.name}`} onChange={async (event) => { try { await state.save({ ...item, status: event.target.value }); } catch (error) { state.notices.fail(error.message); } }}><option>New</option><option>Reviewing</option><option>Shortlisted</option><option>Rejected</option><option>Hired</option></select></td><td>{item.resumeFile ? <a href={`/api/admin/applications/${encodeURIComponent(item.id)}/resume`}>Download resume</a> : "—"}</td>
          <td><button className={styles.smallButton} onClick={() => setSelected(item)}>View</button> <button className={styles.smallButton} onClick={() => setEditing(item)}>Edit</button> <button className={styles.smallDanger} onClick={async () => { if (!window.confirm("Move this application to Trash?")) return; try { await state.remove(item.id); } catch (error) { state.notices.fail(error.message); } }}>Delete</button></td>
        </tr>)}</tbody></table></div>}
      {selected && <div className={styles.overlay} onClick={() => setSelected(null)}><section className={styles.drawer} role="dialog" aria-modal="true" aria-label="Application details" onClick={(event) => event.stopPropagation()}><button className={styles.close} onClick={() => setSelected(null)} aria-label="Close">×</button><h2>{selected.name}</h2><p>{selected.jobTitle}</p>{selected.resumeFile && <p><a href={`/api/admin/applications/${encodeURIComponent(selected.id)}/resume`}>Download resume</a></p>}{selected.resumeUrl && <a href={selected.resumeUrl} target="_blank" rel="noreferrer">View resume</a>}<dl>{Object.entries(selected).filter(([key]) => key !== "id" && key !== "resumeFile").map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{typeof value === "string" ? value : Array.isArray(value) ? value.join(", ") : value && typeof value === "object" ? Object.values(value).join(", ") : String(value ?? "—")}</dd></div>)}</dl><button className={styles.primary} onClick={() => { setEditing(selected); setSelected(null); }}>Edit application</button></section></div>}
      {editing && <div className={styles.overlay} onClick={() => setEditing(null)}><form className={styles.modal} onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const values = Object.fromEntries(["name", "phone", "email", "location", "experience", "functionalArea", "jobTitle", "resumeUrl", "coverNote"].map((key) => [key, form.elements[key].value.trim()]));
        try {
          await state.save({ ...editing, ...values, status: form.elements.status.value, createdAt: editing.createdAt || new Date().toISOString() });
          setEditing(null);
          setSelected(null);
        } catch (error) { state.notices.fail(error.message); }
      }} onClick={(event) => event.stopPropagation()}>
        <button type="button" className={styles.close} onClick={() => setEditing(null)} aria-label="Close application form">×</button><h2>{editing.id ? "Edit application" : "Add application"}</h2>
        <label>Applicant name<input name="name" defaultValue={editing.name || ""} required /></label>
        <label>Phone<input name="phone" defaultValue={editing.phone || ""} /></label>
        <label>Email<input name="email" type="email" defaultValue={editing.email || ""} required /></label>
        <label>Job applied for<input name="jobTitle" defaultValue={editing.jobTitle || ""} required /></label>
        <label>Location<input name="location" defaultValue={editing.location || ""} /></label>
        <label>Years of experience<input name="experience" defaultValue={editing.experience || ""} /></label>
        <label>Functional area<input name="functionalArea" defaultValue={editing.functionalArea || ""} /></label>
        <label>Resume URL<input name="resumeUrl" type="url" defaultValue={editing.resumeUrl || ""} /></label>
        <label>Cover note<textarea name="coverNote" defaultValue={editing.coverNote || editing.coverLetter || ""} /></label>
        <label>Status<select name="status" defaultValue={editing.status || "New"}><option>New</option><option>Reviewing</option><option>Shortlisted</option><option>Rejected</option><option>Hired</option></select></label>
        <div className={styles.actions}><button className={styles.primary}>Save application</button><button type="button" className={styles.secondary} onClick={() => setEditing(null)}>Cancel</button></div>
      </form></div>}
    </div>
  );
}

function SettingsEditor({ record, onSave, notices, busy }) {
  const [draft, setDraft] = useState({
    ...record,
    brandName: record.brandName ?? siteData.brand.name,
    brandSubline: record.brandSubline ?? siteData.brand.subline,
    showBrandSubline: record.showBrandSubline ?? siteData.brand.showSubline,
    brochure: { ...siteData.brochure, ...record.brochure },
  });
  const [uploadingBrochure, setUploadingBrochure] = useState(false);
  const [socialLinks, setSocialLinks] = useState(() => {
    const links = Array.isArray(record.socialLinks) ? record.socialLinks : siteData.socialLinks;
    return links.map((item) => {
      const defaults = siteData.socialLinks.find((entry) => entry.id === item.id) || {};
      return {
        ...defaults,
        ...item,
        showInTopBar: item.showInTopBar ?? defaults.showInTopBar ?? true,
        showInFooter: item.showInFooter ?? defaults.showInFooter ?? false,
      };
    });
  });
  const [topBarEnabled, setTopBarEnabled] = useState(record.topBar?.enabled ?? siteData.topBar.enabled);
  const [showSocialIcons, setShowSocialIcons] = useState(record.topBar?.showIcons ?? siteData.topBar.showIcons);
  const [topBarLinks, setTopBarLinks] = useState(
    Array.isArray(record.topBar?.links) ? record.topBar.links :
      Array.isArray(record.topBarLinks) ? record.topBarLinks : siteData.topBar.links,
  );
  const brochureSource = draft.brochure?.mode === "file"
    ? "file"
    : draft.brochure?.linkType === "external" ? "external" : "googleDrive";
  const [quickLinks, setQuickLinks] = useState(record.footerQuickLinks || []);
  const [adminAccess, setAdminAccess] = useState(record.adminAccess || {});
  const fields = [
    ["companyName", "Company name"], ["tagline", "Tagline"], ["phone", "Phone"], ["phoneE164", "Phone in E.164 format"],
    ["contactPerson", "Contact person"],
    ["email", "Email"], ["contactFormNotificationEmail", "Enquiry notification email"], ["contactFormSuccessMessage", "Enquiry success message"],
    ["workingHours", "Working hours"], ["address", "Contact page address"], ["footerAddress", "Footer address"], ["mapEmbedUrl", "Map embed URL"],
    ["website", "Website"], ["whatsappNumber", "WhatsApp number"], ["whatsappMessage", "WhatsApp message"],
  ];
  function updateEntry(setter, entries, index, key, value) {
    setter(entries.map((entry, entryIndex) => entryIndex === index ? { ...entry, [key]: value } : entry));
  }
  function moveEntry(setter, entries, index, offset) {
    const target = index + offset;
    if (target < 0 || target >= entries.length) return;
    const reordered = [...entries];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
    setter(reordered);
  }
  function addEntry(setter, entries, value) {
    setter([...entries, { id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, ...value }]);
  }
  return <form className={styles.editor} onSubmit={async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const changes = Object.fromEntries(fields.map(([key]) => [key, form.elements[key].value.trim()]));
    try {
      const selectedBrochureSource = form.elements.brochureMode.value;
      const brochure = {
        ...draft.brochure,
        label: form.elements.brochureLabel.value.trim(),
        downloadName: form.elements.brochureDownloadName.value.trim(),
        mode: selectedBrochureSource === "file" ? "file" : "link",
        linkType: selectedBrochureSource === "external" ? "external" : "googleDrive",
        url: form.elements.brochureUrl?.value.trim() || draft.brochure.url || "",
        clickAction: form.elements.brochureClickAction?.value || draft.brochure.clickAction || "view",
        openInNewTab: form.elements.brochureOpenInNewTab?.checked ?? draft.brochure.openInNewTab !== false,
        visible: form.elements.brochureVisible.checked,
      };
      if (brochure.mode === "link") {
        if (!isValidHttpsUrl(brochure.url)) throw new Error("Enter a valid HTTPS brochure URL.");
        if (brochure.linkType === "googleDrive" && !getGoogleDriveLinks(brochure.url)) {
          throw new Error("Enter a valid Google Drive file URL.");
        }
      }
      await onSave({
        ...draft,
        ...changes,
        socialLinks,
        topBar: { enabled: topBarEnabled, showIcons: showSocialIcons, links: topBarLinks },
        topBarLinks,
        footerQuickLinks: quickLinks,
        adminAccess,
        brochure,
        copyright: { ...draft.copyright, text: form.elements.copyright.value.trim() },
      });
    } catch (error) { notices.fail(error.message); }
  }}>
    <fieldset className={styles.tableEditor}>
      <legend>Company brand</legend>
      <label>Brand name<input name="brandName" value={draft.brandName} onChange={(event) => setDraft((current) => ({ ...current, brandName: event.target.value }))} required /></label>
      <label>Brand subline<input name="brandSubline" value={draft.brandSubline} onChange={(event) => setDraft((current) => ({ ...current, brandSubline: event.target.value }))} /></label>
      <label className={styles.check}><input name="showBrandSubline" type="checkbox" checked={draft.showBrandSubline} onChange={(event) => setDraft((current) => ({ ...current, showBrandSubline: event.target.checked }))} />Show subline</label>
    </fieldset>
    {fields.map(([key, label]) => <label key={key}>{label}{["tagline", "address", "footerAddress", "whatsappMessage", "contactFormSuccessMessage", "workingHours"].includes(key) ? <textarea name={key} defaultValue={record[key] || ""} /> : <input name={key} type={key === "contactFormNotificationEmail" || key === "email" ? "email" : "text"} defaultValue={record[key] || ""} />}</label>)}
    <fieldset className={styles.tableEditor}>
      <legend>Top bar</legend>
      <label className={styles.check}><input type="checkbox" checked={topBarEnabled} onChange={(event) => setTopBarEnabled(event.target.checked)} />Show the utility bar</label>
      <label className={styles.check}><input type="checkbox" checked={showSocialIcons} onChange={(event) => setShowSocialIcons(event.target.checked)} />Show social icons</label>
      <h3>Social links</h3>
      {socialLinks.map((item, index) => <div className={styles.rowEditor} key={item.id || `social-${index}`}>
        <label>Label<input value={item.label || ""} onChange={(event) => updateEntry(setSocialLinks, socialLinks, index, "label", event.target.value)} /></label>
        <label>Icon class<input value={item.icon || ""} onChange={(event) => updateEntry(setSocialLinks, socialLinks, index, "icon", event.target.value)} /></label>
        <label>URL<input value={item.url || ""} onChange={(event) => updateEntry(setSocialLinks, socialLinks, index, "url", event.target.value)} /></label>
        <label className={styles.check}><input type="checkbox" checked={item.visible !== false} onChange={(event) => updateEntry(setSocialLinks, socialLinks, index, "visible", event.target.checked)} />Visible</label>
        <label className={styles.check}><input type="checkbox" checked={item.showInTopBar === true} onChange={(event) => updateEntry(setSocialLinks, socialLinks, index, "showInTopBar", event.target.checked)} />Show in top bar</label>
        <label className={styles.check}><input type="checkbox" checked={item.showInFooter === true} onChange={(event) => updateEntry(setSocialLinks, socialLinks, index, "showInFooter", event.target.checked)} />Show in footer</label>
        <div className={styles.cardActions}>
          <button type="button" aria-label="Move social link up" onClick={() => moveEntry(setSocialLinks, socialLinks, index, -1)}>↑</button>
          <button type="button" aria-label="Move social link down" onClick={() => moveEntry(setSocialLinks, socialLinks, index, 1)}>↓</button>
          <button type="button" className={styles.smallDanger} aria-label={`Delete ${item.label || "social link"}`} onClick={() => setSocialLinks(socialLinks.filter((_, entryIndex) => entryIndex !== index))}>Delete</button>
        </div>
      </div>)}
      <button type="button" className={styles.secondary} onClick={() => addEntry(setSocialLinks, socialLinks, { label: "", icon: "", url: "", visible: true, showInTopBar: true, showInFooter: false })}>Add social link</button>
      <h3>Text links</h3>
      {topBarLinks.map((item, index) => <div className={styles.rowEditor} key={item.id || `topbar-${index}`}>
        <label>Label<input value={item.label || ""} onChange={(event) => updateEntry(setTopBarLinks, topBarLinks, index, "label", event.target.value)} /></label>
        <label>URL<input value={item.href || item.url || ""} onChange={(event) => updateEntry(setTopBarLinks, topBarLinks, index, "href", event.target.value)} /></label>
        <label className={styles.check}><input type="checkbox" checked={item.visible !== false} onChange={(event) => updateEntry(setTopBarLinks, topBarLinks, index, "visible", event.target.checked)} />Visible</label>
        <div className={styles.cardActions}>
          <button type="button" aria-label="Move top bar link up" onClick={() => moveEntry(setTopBarLinks, topBarLinks, index, -1)}>↑</button>
          <button type="button" aria-label="Move top bar link down" onClick={() => moveEntry(setTopBarLinks, topBarLinks, index, 1)}>↓</button>
          <button type="button" className={styles.smallDanger} aria-label={`Delete ${item.label || "top bar link"}`} onClick={() => setTopBarLinks(topBarLinks.filter((_, entryIndex) => entryIndex !== index))}>Delete</button>
        </div>
      </div>)}
      <button type="button" className={styles.secondary} onClick={() => addEntry(setTopBarLinks, topBarLinks, { label: "", href: "", visible: true })}>Add text link</button>
    </fieldset>
    <fieldset className={styles.tableEditor}>
      <legend>Corporate brochure</legend>
      <label>Brochure button label<input name="brochureLabel" value={draft.brochure?.label || ""} onChange={(event) => setDraft((current) => ({ ...current, brochure: { ...current.brochure, label: event.target.value } }))} required /></label>
      <div role="group" aria-label="Brochure source">
        <strong>Source</strong>
        <label className={styles.check}><input type="radio" name="brochureMode" value="googleDrive" checked={brochureSource === "googleDrive"} onChange={() => setDraft((current) => ({ ...current, brochure: { ...current.brochure, mode: "link", linkType: "googleDrive" } }))} />Google Drive</label>
        <label className={styles.check}><input type="radio" name="brochureMode" value="external" checked={brochureSource === "external"} onChange={() => setDraft((current) => ({ ...current, brochure: { ...current.brochure, mode: "link", linkType: "external" } }))} />External link</label>
        <label className={styles.check}><input type="radio" name="brochureMode" value="file" checked={brochureSource === "file"} onChange={() => setDraft((current) => ({ ...current, brochure: { ...current.brochure, mode: "file" } }))} />Uploaded PDF</label>
      </div>
      {brochureSource !== "file" && <>
        <label>URL<input name="brochureUrl" type="url" value={draft.brochure?.url || ""} onChange={(event) => setDraft((current) => ({ ...current, brochure: { ...current.brochure, url: event.target.value } }))} required /></label>
        {brochureSource === "googleDrive" && <>
          <label>When clicked<select name="brochureClickAction" value={draft.brochure?.clickAction || "view"} onChange={(event) => setDraft((current) => ({ ...current, brochure: { ...current.brochure, clickAction: event.target.value } }))}>
            <option value="view">Open in Drive viewer</option>
            <option value="download">Direct download</option>
          </select></label>
          <p className={styles.helpText}>Share the Drive file as &apos;Anyone with the link - Viewer&apos; or visitors will see an access-denied page.</p>
        </>}
        <label className={styles.check}><input name="brochureOpenInNewTab" type="checkbox" checked={draft.brochure?.openInNewTab !== false} onChange={(event) => setDraft((current) => ({ ...current, brochure: { ...current.brochure, openInNewTab: event.target.checked } }))} />Open in new tab</label>
        <button type="button" className={styles.secondary} onClick={() => {
          const action = getBrochureAction({ ...draft.brochure, mode: "link", linkType: brochureSource, openInNewTab: true });
          if (!action || action.kind !== "link") {
            notices.fail(brochureSource === "googleDrive" ? "Enter a valid Google Drive file URL first." : "Enter a valid HTTPS URL first.");
            return;
          }
          notices.clear();
          window.open(action.href, "_blank", "noopener,noreferrer");
        }}>Test link</button>
      </>}
      <label className={styles.check}><input name="brochureVisible" type="checkbox" checked={draft.brochure?.visible !== false} onChange={(event) => setDraft((current) => ({ ...current, brochure: { ...current.brochure, visible: event.target.checked } }))} />Visible</label>
      <label>Download filename<input name="brochureDownloadName" value={draft.brochure?.downloadName || siteData.brochure.downloadName} onChange={(event) => setDraft((current) => ({ ...current, brochure: { ...current.brochure, downloadName: event.target.value } }))} required /></label>
      {draft.brochure?.file && <p>Current PDF: <a href={draft.brochure.file} download={draft.brochure.downloadName}>{draft.brochure.file}</a></p>}
      <label>Upload / replace brochure PDF<input type="file" accept="application/pdf" disabled={uploadingBrochure} onChange={async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;
        if (file.type !== "application/pdf" || file.size === 0 || file.size > 20 * 1024 * 1024) {
          notices.fail("Choose a valid PDF no larger than 20 MB.");
          event.target.value = "";
          return;
        }
        setUploadingBrochure(true);
        notices.clear();
        try {
          const formData = new FormData();
          formData.append("file", file);
          const result = await requestJson("/api/admin/uploads/brochure", { method: "POST", body: formData });
          setDraft((current) => ({ ...current, brochure: { ...current.brochure, file: result.url } }));
          notices.success("Brochure uploaded. Save settings to publish it.");
        } catch (error) {
          notices.fail(error.message);
        } finally {
          setUploadingBrochure(false);
          event.target.value = "";
        }
      }} /></label>
    </fieldset>
    <fieldset className={styles.tableEditor}>
      <legend>Footer links</legend>
      {quickLinks.map((item, index) => <div className={styles.rowEditor} key={item.id}>
        <label>Label<input value={item.label || ""} onChange={(event) => updateEntry(setQuickLinks, quickLinks, index, "label", event.target.value)} /></label>
        <label>URL<input value={item.href || ""} onChange={(event) => updateEntry(setQuickLinks, quickLinks, index, "href", event.target.value)} /></label>
        <div className={styles.cardActions}>
          <button type="button" aria-label="Move footer link up" onClick={() => moveEntry(setQuickLinks, quickLinks, index, -1)}>↑</button>
          <button type="button" aria-label="Move footer link down" onClick={() => moveEntry(setQuickLinks, quickLinks, index, 1)}>↓</button>
          <button type="button" className={styles.smallDanger} aria-label={`Delete ${item.label || "footer link"}`} onClick={() => { if (window.confirm(`Move "${item.label || "footer link"}" to Trash?`)) setQuickLinks(quickLinks.filter((_, entryIndex) => entryIndex !== index)); }}>Delete</button>
        </div>
      </div>)}
      <button type="button" className={styles.secondary} onClick={() => addEntry(setQuickLinks, quickLinks, { label: "", href: "" })}>Add footer link</button>
    </fieldset>
    <fieldset className={styles.tableEditor}>
      <legend>Public admin link</legend>
      <label className={styles.check}><input type="checkbox" checked={adminAccess.enabled !== false} onChange={(event) => setAdminAccess((current) => ({ ...current, enabled: event.target.checked }))} />Show admin link</label>
      <label>URL<input value={adminAccess.href || ""} onChange={(event) => setAdminAccess((current) => ({ ...current, href: event.target.value }))} /></label>
      <label>Label<input value={adminAccess.label || ""} onChange={(event) => setAdminAccess((current) => ({ ...current, label: event.target.value }))} /></label>
      <label>Tooltip<input value={adminAccess.tooltip || ""} onChange={(event) => setAdminAccess((current) => ({ ...current, tooltip: event.target.value }))} /></label>
    </fieldset>
    <label>Copyright text<input name="copyright" defaultValue={record.copyright?.text || `${record.copyright?.symbol || "©"} ${record.copyright?.year || new Date().getFullYear()} ${record.copyright?.owner || "AR TECHNO CRAFT"} ${record.copyright?.rightsText || "All rights reserved."}`} /></label>
    <button className={styles.primary} disabled={busy}>{busy ? "Saving…" : "Save settings"}</button>
  </form>;
}

function ChatFlowEditor({ record, onSave, notices, busy }) {
  const [flow, setFlow] = useState(() => JSON.parse(JSON.stringify(record.chatFlow || {})));
  const updateStep = (index, key, value) => setFlow((current) => ({
    ...current,
    steps: current.steps.map((step, stepIndex) => stepIndex === index ? { ...step, [key]: value } : step),
  }));
  const updateOption = (stepIndex, optionIndex, key, value) => setFlow((current) => ({
    ...current,
    steps: current.steps.map((step, index) => {
      if (index !== stepIndex) return step;
      const options = step.options.map((option, indexInStep) => indexInStep === optionIndex ? value : option);
      let next = step.next;
      if (next && typeof next === "object" && !Array.isArray(next)) {
        const entries = Object.entries(next);
        const oldOption = step.options[optionIndex];
        const destination = key === "destination" ? value : next[oldOption];
        const label = key === "label" ? value : oldOption;
        const mapped = Object.fromEntries(entries.filter(([name]) => name !== oldOption));
        if (label) mapped[label] = destination || "";
        next = mapped;
      }
      return { ...step, options, ...(next ? { next } : {}) };
    }),
  }));
  const updateAction = (index, key, value) => setFlow((current) => ({
    ...current,
    final: {
      ...current.final,
      actions: current.final.actions.map((action, actionIndex) => actionIndex === index ? { ...action, [key]: value } : action),
    },
  }));

  return <form className={styles.editor} onSubmit={async (event) => {
    event.preventDefault();
    try {
      if (!Array.isArray(flow.steps) || !flow.steps.length) throw new Error("Chat flow needs at least one step.");
      const ids = flow.steps.map((step) => step.id.trim());
      if (ids.some((id) => !id) || new Set(ids).size !== ids.length) throw new Error("Every step needs a unique ID.");
      if (flow.steps.some((step) => !step.botMessage.trim())) throw new Error("Every step needs a bot message.");
      await onSave({ ...record, chatFlow: flow });
    } catch (error) { notices.fail(error.message); }
  }}>
    <fieldset className={styles.tableEditor}>
      <legend>Chat widget labels</legend>
      {Object.entries(flow.ui || {}).filter(([, value]) => typeof value === "string").map(([key, value]) => (
        <label key={key}>{key.replace(/[A-Z]/g, (letter) => ` ${letter}`).replace(/^./, (letter) => letter.toUpperCase())}
          <input value={value} onChange={(event) => setFlow((current) => ({ ...current, ui: { ...current.ui, [key]: event.target.value } }))} />
        </label>
      ))}
      <label>Assistant avatar text<input value={flow.avatar?.text || ""} onChange={(event) => setFlow((current) => ({ ...current, avatar: { ...current.avatar, text: event.target.value } }))} /></label>
      <label>Assistant avatar label<input value={flow.avatar?.label || ""} onChange={(event) => setFlow((current) => ({ ...current, avatar: { ...current.avatar, label: event.target.value } }))} /></label>
      {Object.entries(flow.ui?.time || {}).map(([key, value]) => <label key={key}>Time label: {key}<input value={value} onChange={(event) => setFlow((current) => ({ ...current, ui: { ...current.ui, time: { ...current.ui.time, [key]: event.target.value } } }))} /></label>)}
      <label>Typing delay (milliseconds)<input type="number" min="0" max="10000" value={flow.typingDelay ?? 650} onChange={(event) => setFlow((current) => ({ ...current, typingDelay: Number(event.target.value) }))} /></label>
      {Object.entries(flow.apiMessages || {}).map(([key, value]) => <label key={key}>Validation message: {key}<input value={value} onChange={(event) => setFlow((current) => ({ ...current, apiMessages: { ...current.apiMessages, [key]: event.target.value } }))} /></label>)}
      {(flow.ui?.summaryFields || []).map((field, index) => <div className={styles.rowEditor} key={field.key}>
        <label>Summary key<input value={field.key} onChange={(event) => setFlow((current) => ({ ...current, ui: { ...current.ui, summaryFields: current.ui.summaryFields.map((item, itemIndex) => itemIndex === index ? { ...item, key: event.target.value } : item) } }))} /></label>
        <label>Summary label<input value={field.label} onChange={(event) => setFlow((current) => ({ ...current, ui: { ...current.ui, summaryFields: current.ui.summaryFields.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item) } }))} /></label>
        <button type="button" className={styles.smallDanger} onClick={() => { if (window.confirm("Move this summary field to Trash?")) setFlow((current) => ({ ...current, ui: { ...current.ui, summaryFields: current.ui.summaryFields.filter((_, itemIndex) => itemIndex !== index) } })); }}>Delete</button>
      </div>)}
      <button type="button" className={styles.secondary} onClick={() => setFlow((current) => ({ ...current, ui: { ...current.ui, summaryFields: [...(current.ui.summaryFields || []), { key: "", label: "" }] } }))}>Add summary field</button>
    </fieldset>
    <fieldset className={styles.tableEditor}>
      <legend>Conversation steps</legend>
      {(flow.steps || []).map((step, index) => <article className={styles.rowEditor} key={step.id}>
        <label>Step ID<input value={step.id} onChange={(event) => updateStep(index, "id", event.target.value)} required /></label>
        <label>Answer key<input value={step.answerKey || ""} onChange={(event) => updateStep(index, "answerKey", event.target.value)} /></label>
        <label>Bot message<textarea value={step.botMessage} onChange={(event) => updateStep(index, "botMessage", event.target.value)} required /></label>
        <label>Input type<select value={step.type} onChange={(event) => updateStep(index, "type", event.target.value)}>{["options", "text", "name", "phone", "email"].map((type) => <option key={type}>{type}</option>)}</select></label>
        <label>Placeholder<input value={step.placeholder || ""} onChange={(event) => updateStep(index, "placeholder", event.target.value)} /></label>
        <label>Maximum length<input type="number" min="1" max="10000" value={step.maxLength || ""} onChange={(event) => {
          const value = event.target.value;
          if (value) updateStep(index, "maxLength", Number(value));
          else setFlow((current) => ({ ...current, steps: current.steps.map((item, stepIndex) => {
            if (stepIndex !== index) return item;
            const next = { ...item };
            delete next.maxLength;
            return next;
          }) }));
        }} /></label>
        {step.type === "options" && <div className={styles.nestedRows}>
          <strong>Quick replies and next step</strong>
          {(step.options || []).map((option, optionIndex) => <div className={styles.rowEditor} key={`${step.id}-${optionIndex}`}>
            <label>Option<input value={option} onChange={(event) => updateOption(index, optionIndex, "label", event.target.value)} /></label>
            <label>Next step<input value={typeof step.next === "object" ? step.next[option] || "" : step.next || ""} onChange={(event) => updateOption(index, optionIndex, "destination", event.target.value)} /></label>
            <button type="button" className={styles.smallDanger} onClick={() => setFlow((current) => ({ ...current, steps: current.steps.map((item, itemIndex) => {
              if (itemIndex !== index) return item;
              const next = { ...(item.next || {}) };
              delete next[option];
              return { ...item, options: item.options.filter((_, currentIndex) => currentIndex !== optionIndex), next };
            }) }))}>Delete</button>
          </div>)}
          <button type="button" className={styles.secondary} onClick={() => setFlow((current) => ({ ...current, steps: current.steps.map((item, itemIndex) => itemIndex === index ? { ...item, options: [...(item.options || []), ""], next: { ...(item.next || {}), "": "" } } : item) }))}>Add quick reply</button>
        </div>}
        {step.type !== "options" && <label>Next step<input value={typeof step.next === "string" ? step.next : ""} onChange={(event) => updateStep(index, "next", event.target.value)} /></label>}
        <div className={styles.cardActions}>
          <button type="button" aria-label="Move step up" disabled={index === 0} onClick={() => setFlow((current) => { const steps = [...current.steps]; [steps[index - 1], steps[index]] = [steps[index], steps[index - 1]]; return { ...current, steps }; })}>↑</button>
          <button type="button" aria-label="Move step down" disabled={index === flow.steps.length - 1} onClick={() => setFlow((current) => { const steps = [...current.steps]; [steps[index + 1], steps[index]] = [steps[index], steps[index + 1]]; return { ...current, steps }; })}>↓</button>
          <button type="button" className={styles.smallDanger} onClick={() => { if (window.confirm(`Move step "${step.id}" to Trash?`)) setFlow((current) => ({ ...current, steps: current.steps.filter((_, stepIndex) => stepIndex !== index) })); }}>Delete step</button>
        </div>
      </article>)}
      <button type="button" className={styles.secondary} onClick={() => setFlow((current) => ({ ...current, steps: [...current.steps, { id: `step-${Date.now()}`, answerKey: "", botMessage: "", type: "text", placeholder: "", maxLength: 1000, next: "complete" }] }))}>Add step</button>
    </fieldset>
    <fieldset className={styles.tableEditor}>
      <legend>Completion message and actions</legend>
      <label>Thank-you message<textarea value={flow.final?.thankYou || ""} onChange={(event) => setFlow((current) => ({ ...current, final: { ...current.final, thankYou: event.target.value } }))} /></label>
      <label>Summary template<textarea value={flow.final?.summaryTemplate || ""} onChange={(event) => setFlow((current) => ({ ...current, final: { ...current.final, summaryTemplate: event.target.value } }))} /></label>
      {(flow.final?.actions || []).map((action, index) => <div className={styles.rowEditor} key={action.id}>
        <label>Action ID<input value={action.id} onChange={(event) => updateAction(index, "id", event.target.value)} /></label>
        <label>Button label<input value={action.label} onChange={(event) => updateAction(index, "label", event.target.value)} /></label>
        <label>Action<select value={action.action} onChange={(event) => updateAction(index, "action", event.target.value)}>{["whatsapp", "call", "restart"].map((name) => <option key={name}>{name}</option>)}</select></label>
        <button type="button" className={styles.smallDanger} onClick={() => { if (window.confirm(`Move "${action.label}" to Trash?`)) setFlow((current) => ({ ...current, final: { ...current.final, actions: current.final.actions.filter((_, actionIndex) => actionIndex !== index) } })); }}>Delete</button>
      </div>)}
      <button type="button" className={styles.secondary} onClick={() => setFlow((current) => ({ ...current, final: { ...current.final, actions: [...current.final.actions, { id: `action-${Date.now()}`, label: "", action: "restart" }] } }))}>Add final action</button>
    </fieldset>
    <button className={styles.primary} disabled={busy}>{busy ? "Saving…" : "Save chat flow"}</button>
  </form>;
}

function ChangePassword() {
  const notices = useMessages();
  const [busy, setBusy] = useState(false);
  return <div><PageHeading title="Change password" subtitle="Your new password is stored as a bcrypt hash." /><Notice message={notices.message} error={notices.error} />
    <form className={styles.editor} onSubmit={async (event) => {
      event.preventDefault(); const form = event.currentTarget; notices.clear(); setBusy(true);
      try {
        const result = await requestJson("/api/admin/change-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ currentPassword: form.elements.currentPassword.value, newPassword: form.elements.newPassword.value }) });
        notices.success(result.message); form.reset();
      } catch (error) { notices.fail(error.message); } finally { setBusy(false); }
    }}>
      <label>Current password<input name="currentPassword" type="password" autoComplete="current-password" required /></label>
      <label>New password<input name="newPassword" type="password" autoComplete="new-password" minLength={12} required /></label>
      <button className={styles.primary} disabled={busy}>{busy ? "Updating…" : "Update password"}</button>
    </form>
  </div>;
}

export default function ContentManager({ section, title, initialRecords = [], initialRecord = null, initialSettings = null, settings = null }) {
  const collection = section === "settings" || section === "chat-flow" ? "settings" : "pages";
  const notices = useMessages();
  const [record, setRecord] = useState(initialRecord);
  const [busy, setBusy] = useState(false);
  if (section === "gallery") return <GalleryManager initialRecords={initialRecords} />;
  if (section === "enquiries") return <EnquiriesManager initialRecords={initialRecords} />;
  if (section === "careers") return <CareersManager initialRecords={initialRecords} initialSettings={initialSettings} />;
  if (section === "applications") return <ApplicationsManager initialRecords={initialRecords} />;
  if (section === "change-password") return <ChangePassword />;

  const actualSection = section === "chat-flow" ? "chat-flow" : section;

  async function save(nextRecord) {
    notices.clear();
    setBusy(true);
    try {
      const saved = await requestJson(endpoint(collection, record.id), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextRecord),
      });
      setRecord(saved.record);
      notices.success("Changes saved and public pages refreshed.");
    } catch (error) {
      notices.fail(error.message);
      throw error;
    } finally {
      setBusy(false);
    }
  }

  return <div>
    <PageHeading title={title} subtitle={actualSection.startsWith("pages/") ? "Changes are published immediately after saving." : "Manage shared website content."} />
    <Notice message={notices.message} error={notices.error} />
    {!record ? <p className={styles.empty}>No saved content was found. Run <code>npm run seed</code> to populate the site data.</p>
      : actualSection === "settings" ? <SettingsEditor record={record} onSave={save} notices={notices} busy={busy} />
      : actualSection === "chat-flow" ? <ChatFlowEditor record={record} onSave={save} notices={notices} busy={busy} />
      : <PageSectionEditor key={record.id} record={record} onSave={save} notices={notices} busy={busy} settings={settings} />}
  </div>;
}
