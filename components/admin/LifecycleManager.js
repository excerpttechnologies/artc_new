"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./LifecycleManager.module.css";

function dateLabel(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function detailsLabel(details) {
  if (!details || typeof details !== "object") return "";
  return Object.entries(details).map(([key, value]) => {
    const text = Array.isArray(value) ? value.join(", ") : value && typeof value === "object"
      ? Object.values(value).join(", ")
      : String(value);
    return `${key}: ${text}`;
  }).join(" · ");
}

export default function LifecycleManager({ type }) {
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const isTrash = type === "trash";

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(isTrash ? "/api/admin/trash" : "/api/admin/activity", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to load this list.");
      setItems(isTrash ? result.items : result.entries);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    async function initialLoad() {
      try {
        const response = await fetch(isTrash ? "/api/admin/trash" : "/api/admin/activity", { cache: "no-store" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to load this list.");
        if (active) setItems(isTrash ? result.items : result.entries);
      } catch (loadError) {
        if (active) setError(loadError.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    initialLoad();
    return () => { active = false; };
  }, [isTrash]);

  async function act(url, method, body, successMessage) {
    setError("");
    try {
      const response = await fetch(url, {
        method,
        cache: "no-store",
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The action could not be completed.");
      await load();
      if (successMessage) window.alert(successMessage);
      router.refresh();
    } catch (actionError) {
      setError(actionError.message);
    }
  }

  async function permanentlyDelete(item) {
    const confirmation = window.prompt(`Type "${item.name}" to permanently delete this item.`);
    if (confirmation === null) return;
    await act(`/api/admin/trash/${encodeURIComponent(item.id)}`, "DELETE", { confirmation });
  }

  async function emptyTrash() {
    const confirmation = window.prompt('Type "EMPTY TRASH" to permanently delete every item in Trash.');
    if (confirmation === null) return;
    await act("/api/admin/trash", "DELETE", { confirmation });
  }

  return (
    <section className={styles.page}>
      <header className={styles.heading}>
        <div>
          <p>ADMINISTRATION</p>
          <h1>{isTrash ? "Trash" : "Activity log"}</h1>
          <span>{isTrash ? `${items.length} deleted items` : `${items.length} recent actions`}</span>
        </div>
        {isTrash && items.length > 0 && (
          <button type="button" className={styles.danger} onClick={emptyTrash}>Empty trash</button>
        )}
      </header>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {loading ? <p className={styles.empty}>Loading…</p> : items.length === 0 ? (
        <p className={styles.empty}>{isTrash ? "Trash is empty." : "No activity has been recorded."}</p>
      ) : (
        <div className={styles.list}>
          {items.map((item) => (
            <article className={styles.row} key={item.id}>
              <div className={styles.details}>
                <strong>{isTrash ? item.name : item.what}</strong>
                <span>{isTrash ? `${item.type} · Deleted ${dateLabel(item.deletedAt)} by ${item.deletedBy}` : `${item.who} · ${dateLabel(item.when)}`}</span>
                {!isTrash && item.details && <small>{detailsLabel(item.details)}</small>}
              </div>
              {isTrash && (
                <div className={styles.actions}>
                  <button type="button" onClick={() => act(`/api/admin/trash/${encodeURIComponent(item.id)}/restore`, "POST", {})}>Restore</button>
                  <button type="button" className={styles.dangerText} onClick={() => permanentlyDelete(item)}>Delete permanently</button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
