"use client";

import { useEffect, useRef, useState } from "react";
import { slugify, validateCategory } from "../../lib/productValidation";
import styles from "./CategoriesManager.module.css";

export default function CategoriesManager({ initialCategories, initialProducts }) {
  const [categories, setCategories] = useState(initialCategories);
  const [products, setProducts] = useState(initialProducts);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState({ name: "", slug: "", visible: true });
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteMode, setDeleteMode] = useState("move");
  const [deleteDestination, setDeleteDestination] = useState("");
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const dialogRef = useRef(null);
  const focusReturnRef = useRef(null);
  const savingRef = useRef(false);

  useEffect(() => {
    savingRef.current = saving;
  }, [saving]);

  function notify(message, isError = false) {
    setToast({ message, isError });
    window.setTimeout(() => setToast(null), 3000);
  }

  useEffect(() => {
    if (!editorOpen || !dialogRef.current) return undefined;
    const dialog = dialogRef.current;
    function handleKeyDown(event) {
      if (event.key === "Escape" && !savingRef.current) {
        setEditorOpen(false);
        setEditing(null);
        setError("");
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = Array.from(
        dialog.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getClientRects().length > 0);
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (focusReturnRef.current instanceof HTMLElement) focusReturnRef.current.focus();
      focusReturnRef.current = null;
    };
  }, [editorOpen]);

  function openForm(category = null) {
    focusReturnRef.current = document.activeElement;
    setEditing(category);
    setDraft(category ? { ...category } : { name: "", slug: "", visible: true });
    setSlugTouched(Boolean(category));
    setError("");
    setEditorOpen(true);
  }

  function closeForm() {
    setEditorOpen(false);
    setEditing(null);
    setError("");
  }

  function change(field, value) {
    setDraft((current) => {
      const next = { ...current, [field]: value };
      if (field === "name" && !slugTouched) next.slug = slugify(value);
      return next;
    });
  }

  async function saveCategory(event) {
    event.preventDefault();
    const validation = validateCategory(draft);
    if (validation.error) {
      setError(validation.error);
      return;
    }

    setSaving(true);
    setError("");
    try {
      const isEdit = Boolean(editing);
      const response = await fetch(
        isEdit ? `/api/admin/categories/${editing.id}` : "/api/admin/categories",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify(validation.category),
        },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save category.");
      setCategories((current) =>
        isEdit
          ? current.map((category) => category.id === result.category.id ? result.category : category)
          : [...current, result.category],
      );
      closeForm();
      notify(isEdit ? "Category updated." : "Category added.");
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function setVisibility(category, visible) {
    setBusyId(category.id);
    setCategories((current) =>
      current.map((item) => item.id === category.id ? { ...item, visible } : item),
    );
    try {
      const response = await fetch(`/api/admin/categories/${category.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ visible }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to change category visibility.");
      setCategories((current) =>
        current.map((item) => item.id === category.id ? result.category : item),
      );
      notify(visible ? "Category is now visible." : "Category is now hidden.");
    } catch (visibilityError) {
      setCategories((current) =>
        current.map((item) => item.id === category.id ? category : item),
      );
      notify(visibilityError.message, true);
    } finally {
      setBusyId("");
    }
  }

  function openDeleteDialog(category) {
    setDeleteTarget(category);
    setDeleteMode("move");
    setDeleteDestination(categories.find((item) => item.id !== category.id)?.id || "");
    setDeleteConfirmation("");
  }

  async function deleteCategory(event) {
    event.preventDefault();
    if (!deleteTarget) return;
    const category = deleteTarget;
    const productCount = products.filter((product) => product.categoryId === category.id).length;
    if (productCount && deleteMode === "move" && !deleteDestination) {
      notify("Choose a destination category.", true);
      return;
    }
    if (productCount && deleteMode === "delete-products" && deleteConfirmation !== category.name) {
      notify("Type the category name exactly to delete it and its products.", true);
      return;
    }
    setBusyId(category.id);
    try {
      const response = await fetch(`/api/admin/categories/${category.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          mode: productCount ? deleteMode : undefined,
          targetCategoryId: deleteMode === "move" ? deleteDestination : undefined,
          confirmation: deleteMode === "delete-products" ? deleteConfirmation : undefined,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to delete category.");
      const reload = await fetch("/api/admin/categories", { cache: "no-store" });
      const refreshed = await reload.json();
      if (!reload.ok) throw new Error(refreshed.error || "Category deleted, but the list could not be refreshed.");
      setCategories(refreshed.categories);
      setProducts(refreshed.products);
      setDeleteTarget(null);
      notify(deleteMode === "delete-products" && productCount
        ? `Category and ${productCount} products moved to Trash.`
        : "Category deleted.");
    } catch (deleteError) {
      notify(deleteError.message, true);
    } finally {
      setBusyId("");
    }
  }

  async function moveCategory(category, direction) {
    const sorted = [...categories].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    const index = sorted.findIndex((item) => item.id === category.id);
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sorted.length) return;
    [sorted[index], sorted[targetIndex]] = [sorted[targetIndex], sorted[index]];
    const reordered = sorted.map((item, order) => ({ ...item, sortOrder: order }));
    setCategories(reordered);
    setBusyId(category.id);
    try {
      const results = await Promise.all(
        reordered
          .filter((item) => item.sortOrder !== categories.find((old) => old.id === item.id)?.sortOrder)
          .map(async (item) => {
            const response = await fetch(`/api/admin/categories/${item.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              cache: "no-store",
              body: JSON.stringify({ sortOrder: item.sortOrder }),
            });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error || "Unable to reorder categories.");
            return result.category;
          }),
      );
      const updated = new Map(results.map((item) => [item.id, item]));
      setCategories((current) => current.map((item) => updated.get(item.id) || item));
      notify("Category order saved.");
    } catch (orderError) {
      try {
        const response = await fetch("/api/admin/categories", { cache: "no-store" });
        const result = await response.json();
        if (response.ok) setCategories(result.categories);
      } catch (reloadError) {
        setCategories(categories);
        console.error("Could not reload category order after a failed save.", reloadError);
      }
      notify(orderError.message, true);
    } finally {
      setBusyId("");
    }
  }

  const orderedCategories = [...categories].sort(
    (left, right) => (left.sortOrder || 0) - (right.sortOrder || 0),
  );

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>CONTENT</p>
          <h1>Categories</h1>
          <p className={styles.subtitle}>{categories.length} product categories.</p>
        </div>
        <button type="button" className={styles.primaryButton} onClick={() => openForm()}>
          <span aria-hidden="true">＋</span> Add category
        </button>
      </header>

      {categories.length === 0 ? (
        <div className={styles.empty}>
          <strong>No categories found</strong>
          <p>Create a category before adding products.</p>
          <button type="button" className={styles.primaryButton} onClick={() => openForm()}>Add category</button>
        </div>
      ) : (
        <div className={styles.categoryList}>
          {orderedCategories.map((category, index) => {
            const productCount = products.filter((product) => product.categoryId === category.id).length;
            const visible = category.visible !== false;
            return (
              <article className={styles.categoryRow} key={category.id}>
                <div className={styles.orderButtons}>
                  <button type="button" aria-label={`Move ${category.name} up`} disabled={index === 0 || busyId === category.id} onClick={() => moveCategory(category, -1)}>↑</button>
                  <button type="button" aria-label={`Move ${category.name} down`} disabled={index === orderedCategories.length - 1 || busyId === category.id} onClick={() => moveCategory(category, 1)}>↓</button>
                </div>
                <div className={styles.categoryInfo}>
                  <strong>{category.name}</strong>
                  <span>/products?category={category.slug}</span>
                </div>
                <span className={styles.productCount}>{productCount} {productCount === 1 ? "product" : "products"}</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={visible}
                  aria-label={`${visible ? "Visible" : "Hidden"}: ${category.name}`}
                  className={`${styles.visibility} ${visible ? styles.visibilityOn : ""}`}
                  disabled={busyId === category.id}
                  onClick={() => setVisibility(category, !visible)}
                >
                  <span className={styles.switch}><i /></span>
                  <span>{visible ? "Visible" : "Hidden"}</span>
                </button>
                <div className={styles.actions}>
                  <button type="button" onClick={() => openForm(category)}>Edit</button>
                  <button type="button" className={styles.delete} disabled={busyId === category.id} title="Delete category" onClick={() => openDeleteDialog(category)}>Delete</button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {toast && <div className={`${styles.toast} ${toast.isError ? styles.toastError : ""}`} role="status">{toast.message}</div>}

      {deleteTarget && (
        <div className={styles.backdrop} onMouseDown={(event) => {
          if (event.target === event.currentTarget && !busyId) setDeleteTarget(null);
        }}>
          <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="delete-category-title">
            <header><div><p className={styles.eyebrow}>MOVE TO TRASH</p><h2 id="delete-category-title">Delete {deleteTarget.name}</h2></div><button type="button" aria-label="Close dialog" disabled={Boolean(busyId)} onClick={() => setDeleteTarget(null)}>×</button></header>
            <form onSubmit={deleteCategory}>
              <p className={styles.deleteSummary}>{products.filter((product) => product.categoryId === deleteTarget.id).length} products are in this category.</p>
              {products.some((product) => product.categoryId === deleteTarget.id) && (
                <>
                  <label className={styles.deleteChoice}>
                    <input type="radio" name="delete-mode" checked={deleteMode === "move"} onChange={() => setDeleteMode("move")} />
                    Move products to another category
                    <select aria-label="Destination category" value={deleteDestination} disabled={deleteMode !== "move"} onChange={(event) => setDeleteDestination(event.target.value)} required={deleteMode === "move"}>
                      <option value="">Choose category</option>
                      {orderedCategories.filter((item) => item.id !== deleteTarget.id).map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}
                    </select>
                  </label>
                  <label className={styles.deleteChoice}>
                    <input type="radio" name="delete-mode" checked={deleteMode === "uncategorized"} onChange={() => setDeleteMode("uncategorized")} />
                    Move products to Uncategorized
                  </label>
                  <label className={styles.deleteChoice}>
                    <input type="radio" name="delete-mode" checked={deleteMode === "delete-products"} onChange={() => setDeleteMode("delete-products")} />
                    Delete this category and all its products
                  </label>
                  {deleteMode === "delete-products" && (
                    <label className={styles.deleteConfirm}>Type <strong>{deleteTarget.name}</strong> to confirm
                      <input autoComplete="off" value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} required />
                    </label>
                  )}
                </>
              )}
              {error && <p className={styles.error} role="alert">{error}</p>}
              <footer>
                <button type="button" className={styles.cancel} disabled={Boolean(busyId)} onClick={() => setDeleteTarget(null)}>Cancel</button>
                <button type="submit" className={styles.dangerButton} disabled={Boolean(busyId)}>{busyId ? "Deleting…" : "Move to Trash"}</button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {editorOpen && (
        <div className={styles.backdrop} onMouseDown={(event) => {
          if (event.target === event.currentTarget && !saving) closeForm();
        }}>
          <section ref={dialogRef} className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="category-title">
            <header><div><p className={styles.eyebrow}>{editing ? "EDIT CATEGORY" : "NEW CATEGORY"}</p><h2 id="category-title">{editing ? "Edit category" : "Add category"}</h2></div><button type="button" aria-label="Close form" disabled={saving} onClick={closeForm}>×</button></header>
            <form onSubmit={saveCategory}>
              <label>Name <input autoFocus maxLength={80} required value={draft.name} onChange={(event) => change("name", event.target.value)} /></label>
              <label>Slug <input maxLength={80} required value={draft.slug} onChange={(event) => { setSlugTouched(true); change("slug", event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")); }} /></label>
              <div className={styles.modalVisibility}>
                <span>Visible on website</span>
                <button type="button" role="switch" aria-checked={draft.visible} onClick={() => change("visible", !draft.visible)}>
                  <span className={`${styles.switch} ${draft.visible ? styles.switchActive : ""}`}><i /></span>{draft.visible ? "Visible" : "Hidden"}
                </button>
              </div>
              {error && <p className={styles.error} role="alert">{error}</p>}
              <footer><button type="button" className={styles.cancel} disabled={saving} onClick={closeForm}>Cancel</button><button type="submit" className={styles.primaryButton} disabled={saving}>{saving ? "Saving…" : "Save category"}</button></footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
