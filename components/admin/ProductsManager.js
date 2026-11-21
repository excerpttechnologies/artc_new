"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { slugify, validateProduct } from "../../lib/productValidation";
import styles from "./ProductsManager.module.css";

const EMPTY_DRAFT = {
  name: "",
  slug: "",
  categoryId: "",
  shortDescription: "",
  description: "",
  images: [],
  mainImage: "",
  specifications: [],
  visible: true,
  seoTitle: "",
  seoDescription: "",
  sortOrder: 0,
};

function ProductIcon({ name }) {
  if (name === "eye") {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.2-6 9.5-6 9.5 6 9.5 6-3.2 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.5" /></svg>;
  }
  if (name === "external") {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6" /></svg>;
  }
  if (name === "edit") {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16.5-.8 4.3 4.3-.8L20 7.5 16.5 4 4 16.5Z" /><path d="m14.8 5.7 3.5 3.5" /></svg>;
  }
  if (name === "delete") {
    return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m4 4v5m4-5v5" /></svg>;
  }
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>;
}

function toDraft(product, categories) {
  if (!product) {
    return {
      ...EMPTY_DRAFT,
      categoryId: categories[0]?.id || "",
      sortOrder: 0,
    };
  }
  return {
    ...EMPTY_DRAFT,
    ...product,
    images: Array.isArray(product.images) ? [...product.images] : [],
    specifications: Array.isArray(product.specifications)
      ? product.specifications.map((item) => ({ ...item }))
      : [],
    mainImage: product.mainImage || product.images?.[0] || "",
  };
}

export default function ProductsManager({ initialProducts, initialCategories, initialOpenAdd = false }) {
  const [products, setProducts] = useState(initialProducts);
  const [categories, setCategories] = useState(initialCategories);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [showOnlyMissingImages, setShowOnlyMissingImages] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkCategoryId, setBulkCategoryId] = useState("");
  const [bulkImageFiles, setBulkImageFiles] = useState([]);
  const [bulkImageBusy, setBulkImageBusy] = useState(false);
  const [replaceImageIndex, setReplaceImageIndex] = useState(-1);
  const [editorOpen, setEditorOpen] = useState(initialOpenAdd);
  const [editingProduct, setEditingProduct] = useState(null);
  const [draft, setDraft] = useState(() => toDraft(null, initialCategories));
  const [slugTouched, setSlugTouched] = useState(false);
  const [previewProduct, setPreviewProduct] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyProductId, setBusyProductId] = useState("");
  const [formError, setFormError] = useState("");
  const [toast, setToast] = useState(null);
  const searchRef = useRef(null);
  const editorRef = useRef(null);
  const previewRef = useRef(null);
  const focusReturnRef = useRef(null);
  const toastTimer = useRef(null);
  const fileInputRef = useRef(null);
  const replaceFileInputRef = useRef(null);
  const bulkImageInputRef = useRef(null);

  const showToast = useCallback((message, kind = "success") => {
    setToast({ message, kind });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  useEffect(() => {
    function handleSlash(event) {
      const target = event.target;
      const isTyping =
        target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      if (event.key === "/" && !isTyping && !editorOpen) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleSlash);
    return () => window.removeEventListener("keydown", handleSlash);
  }, [editorOpen]);

  useEffect(() => {
    if (!editorOpen) return undefined;
    function handleEscape(event) {
      if (event.key === "Escape" && !saving && !uploading) {
        setEditorOpen(false);
        setEditingProduct(null);
        setDraft(EMPTY_DRAFT);
        setFormError("");
      }
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [editorOpen, editingProduct, saving, uploading]);

  useEffect(() => {
    if (!previewProduct) return undefined;
    function handleEscape(event) {
      if (event.key === "Escape") setPreviewProduct(null);
    }
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [previewProduct]);

  useEffect(() => {
    const dialog = editorOpen
      ? editorRef.current
      : previewProduct
        ? previewRef.current
        : null;
    if (!dialog) return undefined;

    const getFocusable = () =>
      Array.from(
        dialog.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getClientRects().length > 0);
    function trapTab(event) {
      if (event.key !== "Tab") return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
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

    document.addEventListener("keydown", trapTab);
    return () => {
      document.removeEventListener("keydown", trapTab);
      if (focusReturnRef.current instanceof HTMLElement) focusReturnRef.current.focus();
      focusReturnRef.current = null;
    };
  }, [editorOpen, previewProduct]);

  const visibleCount = useMemo(() => {
    const visibleCategories = new Set(
      categories.filter((category) => category.visible !== false).map((category) => category.id),
    );
    return products.filter(
      (product) => product.visible !== false && visibleCategories.has(product.categoryId),
    ).length;
  }, [categories, products]);

  const filteredProducts = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory = categoryFilter === "all" || product.categoryId === categoryFilter;
      const hasImage = Boolean(product.mainImage || product.images?.length);
      const matchesImage = !showOnlyMissingImages || !hasImage;
      const matchesSearch =
        !needle ||
        product.name.toLowerCase().includes(needle) ||
        product.slug.toLowerCase().includes(needle);
      return matchesCategory && matchesImage && matchesSearch;
    });
  }, [categoryFilter, products, search, showOnlyMissingImages]);

  const groups = useMemo(
    () =>
      [...categories]
        .sort((left, right) => (left.sortOrder || 0) - (right.sortOrder || 0))
        .filter((category) => categoryFilter === "all" || category.id === categoryFilter)
        .map((category) => ({
          category,
          products: filteredProducts
            .filter((product) => product.categoryId === category.id)
            .sort((left, right) => (left.sortOrder || 0) - (right.sortOrder || 0)),
        }))
        .filter((group) => group.products.length > 0),
    [categories, categoryFilter, filteredProducts],
  );

  function openEditor(product = null) {
    focusReturnRef.current = document.activeElement;
    setEditorOpen(true);
    setEditingProduct(product);
    setDraft(toDraft(product, categories));
    setSlugTouched(Boolean(product));
    setFormError("");
  }

  function closeEditor() {
    setEditorOpen(false);
    setEditingProduct(null);
    setDraft(EMPTY_DRAFT);
    setFormError("");
  }

  function openPreview(product) {
    focusReturnRef.current = document.activeElement;
    setPreviewProduct(product);
  }

  function changeField(field, value) {
    setDraft((current) => {
      const next = { ...current, [field]: value };
      if (field === "name" && !slugTouched) {
        next.slug = slugify(value);
        if (!current.seoTitle || current.seoTitle === current.name) next.seoTitle = value;
      }
      return next;
    });
  }

  async function saveProduct(event) {
    event.preventDefault();
    const validation = validateProduct(
      draft,
      new Set(categories.map((category) => category.id)),
    );
    if (validation.error) {
      setFormError(validation.error);
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      const isEdit = Boolean(editingProduct);
      const response = await fetch(
        isEdit ? `/api/admin/products/${editingProduct.id}` : "/api/admin/products",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify(validation.product),
        },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save product.");
      setProducts((current) =>
        isEdit
          ? current.map((product) => (product.id === result.product.id ? result.product : product))
          : [...current, result.product],
      );
      closeEditor();
      showToast(isEdit ? "Product updated." : "Product added.");
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleVisibility(product) {
    const visible = product.visible === false;
    setBusyProductId(product.id);
    setProducts((current) =>
      current.map((item) => (item.id === product.id ? { ...item, visible } : item)),
    );
    try {
      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ visible }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to change visibility.");
      setProducts((current) =>
        current.map((item) => (item.id === product.id ? result.product : item)),
      );
      showToast(visible ? "Product is now visible." : "Product is now hidden.");
    } catch (error) {
      setProducts((current) =>
        current.map((item) =>
          item.id === product.id ? { ...item, visible: product.visible } : item,
        ),
      );
      showToast(error.message, "error");
    } finally {
      setBusyProductId("");
    }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Move "${product.name}" to Trash?`)) return;
    setBusyProductId(product.id);
    try {
      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: "DELETE",
        cache: "no-store",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to delete product.");
      setProducts((current) => current.filter((item) => item.id !== product.id));
      setSelectedIds((current) => current.filter((id) => id !== product.id));
      showToast("Product moved to Trash.");
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setBusyProductId("");
    }
  }

  function toggleSelected(productId, checked) {
    setSelectedIds((current) => checked
      ? current.includes(productId) ? current : [...current, productId]
      : current.filter((id) => id !== productId));
  }

  function toggleSelectAll(checked) {
    const visibleIds = filteredProducts.map((product) => product.id);
    setSelectedIds((current) => checked
      ? Array.from(new Set([...current, ...visibleIds]))
      : current.filter((id) => !visibleIds.includes(id)));
  }

  async function applyBulkAction(action) {
    if (!selectedIds.length) return;
    if (action === "delete" && !window.confirm(`Move ${selectedIds.length} selected products to Trash?`)) return;
    if (action === "move" && !bulkCategoryId) {
      showToast("Choose a destination category.", "error");
      return;
    }
    try {
      const response = await fetch("/api/admin/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          collection: "products",
          action,
          ids: selectedIds,
          ...(action === "move" ? { categoryId: bulkCategoryId } : {}),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Bulk action failed.");
      if (action === "delete") {
        setProducts((current) => current.filter((product) => !selectedIds.includes(product.id)));
      } else {
        setProducts((current) => current.map((product) => {
          if (!selectedIds.includes(product.id)) return product;
          if (action === "move") return { ...product, categoryId: bulkCategoryId };
          return { ...product, visible: action === "show" };
        }));
      }
      setSelectedIds([]);
      showToast(`${result.count} product${result.count === 1 ? "" : "s"} updated.`);
    } catch (error) {
      showToast(error.message, "error");
    }
  }

  function selectBulkImageFiles(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    const invalid = files.find((file) =>
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024);
    if (invalid) {
      showToast(`${invalid.name}: choose JPG, PNG, or WebP under 5 MB.`, "error");
      return;
    }
    setBulkImageFiles(files.map((file) => {
      const baseName = file.name.replace(/\.[^.]+$/, "");
      const normalizedName = slugify(baseName);
      const match = products.find((product) =>
        product.slug === normalizedName || slugify(product.name) === normalizedName);
      return { file, productId: match?.id || "" };
    }));
  }

  async function applyBulkImages() {
    if (!bulkImageFiles.length || bulkImageFiles.some((item) => !item.productId)) {
      showToast("Assign every file to a product before uploading.", "error");
      return;
    }
    setBulkImageBusy(true);
    try {
      const uploadedByProduct = new Map();
      for (const item of bulkImageFiles) {
        const body = new FormData();
        body.set("file", item.file);
        const response = await fetch("/api/admin/uploads/products", { method: "POST", body });
        const result = await response.json();
        if (!response.ok) throw new Error(`${item.file.name}: ${result.error || "Upload failed."}`);
        const current = uploadedByProduct.get(item.productId) ||
          products.find((product) => product.id === item.productId);
        const images = [...(current.images || []), result.url];
        uploadedByProduct.set(item.productId, {
          ...current,
          images,
          mainImage: current.mainImage || images[0],
        });
      }
      const updatedProducts = new Map();
      for (const [productId, product] of uploadedByProduct) {
        const response = await fetch(`/api/admin/products/${productId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify(product),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || `Unable to assign images to ${product.name}.`);
        updatedProducts.set(productId, result.product);
      }
      setProducts((current) => current.map((product) => updatedProducts.get(product.id) || product));
      setBulkImageFiles([]);
      showToast(`${bulkImageFiles.length} image${bulkImageFiles.length === 1 ? "" : "s"} assigned.`);
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setBulkImageBusy(false);
    }
  }

  async function replaceImage(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    const index = replaceImageIndex;
    setReplaceImageIndex(-1);
    if (!file || index < 0) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setFormError("Choose a JPG, PNG, or WebP image under 5 MB.");
      return;
    }
    setUploading(true);
    setFormError("");
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/admin/uploads/products", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Image replacement failed.");
      setDraft((current) => {
        const oldImage = current.images[index];
        const images = current.images.map((image, imageIndex) => imageIndex === index ? result.url : image);
        return { ...current, images, mainImage: current.mainImage === oldImage ? result.url : current.mainImage };
      });
      showToast("Image replaced.");
    } catch (error) {
      setFormError(error.message);
    } finally {
      setUploading(false);
    }
  }

  async function uploadImages(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;
    setUploading(true);
    setFormError("");
    const uploaded = [];
    try {
      for (const file of files) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
          throw new Error("Only JPG, PNG, and WebP images are allowed.");
        }
        if (file.size > 5 * 1024 * 1024) {
          throw new Error("Each image must be 5 MB or smaller.");
        }
        const body = new FormData();
        body.set("file", file);
        const response = await fetch("/api/admin/uploads/products", {
          method: "POST",
          body,
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Image upload failed.");
        uploaded.push(result.url);
      }
      setDraft((current) => {
        const images = [...current.images, ...uploaded];
        return { ...current, images, mainImage: current.mainImage || images[0] };
      });
      showToast(`${uploaded.length} image${uploaded.length === 1 ? "" : "s"} uploaded.`);
    } catch (error) {
      setFormError(error.message);
      if (uploaded.length) {
        setDraft((current) => {
          const images = [...current.images, ...uploaded];
          return { ...current, images, mainImage: current.mainImage || images[0] };
        });
      }
    } finally {
      setUploading(false);
    }
  }

  function moveImage(index, offset) {
    setDraft((current) => {
      const nextIndex = index + offset;
      if (nextIndex < 0 || nextIndex >= current.images.length) return current;
      const images = [...current.images];
      [images[index], images[nextIndex]] = [images[nextIndex], images[index]];
      return { ...current, images, mainImage: current.mainImage || images[0] };
    });
  }

  function reorderImage(fromIndex, toIndex) {
    setDraft((current) => {
      if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 ||
          fromIndex >= current.images.length || toIndex >= current.images.length) return current;
      const images = [...current.images];
      const [moved] = images.splice(fromIndex, 1);
      images.splice(toIndex, 0, moved);
      return { ...current, images };
    });
  }

  function removeImage(image) {
    setDraft((current) => {
      const images = current.images.filter((item) => item !== image);
      return {
        ...current,
        images,
        mainImage: current.mainImage === image ? images[0] || "" : current.mainImage,
      };
    });
  }

  function updateSpecification(index, field, value) {
    setDraft((current) => ({
      ...current,
      specifications: current.specifications.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    }));
  }

  function addSpecification() {
    setDraft((current) => ({
      ...current,
      specifications: [...current.specifications, { key: "", value: "" }],
    }));
  }

  function removeSpecification(index) {
    setDraft((current) => ({
      ...current,
      specifications: current.specifications.filter((_item, itemIndex) => itemIndex !== index),
    }));
  }

  return (
    <div className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>CONTENT</p>
          <h1>Products</h1>
          <p className={styles.subtitle}>{visibleCount} products visible on the website.</p>
        </div>
        <div className={styles.headerActions}>
          <Link className={styles.secondaryButton} href="/admin/categories">Categories</Link>
          <button className={styles.primaryButton} type="button" onClick={() => openEditor()}>
            <ProductIcon name="add" /> Add product
          </button>
        </div>
      </header>

      <div className={styles.toolbar}>
        <label className={styles.search}>
          <span aria-hidden="true">⌕</span>
          <input
            ref={searchRef}
            type="search"
            placeholder="Search products... (press /)"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search products"
          />
          <kbd>/</kbd>
        </label>
        <label className={styles.filter}>
          <span className={styles.visuallyHidden}>Filter by category</span>
          <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
            <option value="all">All categories ({categories.length})</option>
            {categories.map((category) => (
              <option value={category.id} key={category.id}>{category.name}</option>
            ))}
          </select>
        </label>
        <label className={styles.missingFilter}>
          <input type="checkbox" checked={showOnlyMissingImages} onChange={(event) => setShowOnlyMissingImages(event.target.checked)} />
          Show only products without image
        </label>
        <button type="button" className={styles.secondaryButton} onClick={() => bulkImageInputRef.current?.click()}>
          Bulk image upload
        </button>
        <input ref={bulkImageInputRef} className={styles.visuallyHidden} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={selectBulkImageFiles} />
      </div>

      {filteredProducts.length > 0 && (
        <div className={styles.bulkBar}>
          <label><input type="checkbox" checked={filteredProducts.every((product) => selectedIds.includes(product.id))} onChange={(event) => toggleSelectAll(event.target.checked)} /> Select all filtered</label>
          <span>{selectedIds.length} selected</span>
          <button type="button" disabled={!selectedIds.length} onClick={() => applyBulkAction("show")}>Show</button>
          <button type="button" disabled={!selectedIds.length} onClick={() => applyBulkAction("hide")}>Hide</button>
          <select aria-label="Move selected products to category" value={bulkCategoryId} onChange={(event) => setBulkCategoryId(event.target.value)}>
            <option value="">Move to category…</option>
            {categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
          </select>
          <button type="button" disabled={!selectedIds.length || !bulkCategoryId} onClick={() => applyBulkAction("move")}>Move</button>
          <button type="button" className={styles.bulkDelete} disabled={!selectedIds.length} onClick={() => applyBulkAction("delete")}>Move to Trash</button>
        </div>
      )}

      {bulkImageFiles.length > 0 && (
        <section className={styles.bulkImagePanel} aria-labelledby="bulk-image-heading">
          <header><h2 id="bulk-image-heading">Match images to products</h2><p>Files are matched by filename; select a product for any unmatched file.</p></header>
          <div className={styles.bulkImageTable}>
            {bulkImageFiles.map((item, index) => (
              <div className={styles.bulkImageRow} key={`${item.file.name}-${index}`}>
                <span>{item.file.name}</span>
                <select aria-label={`Product for ${item.file.name}`} value={item.productId} onChange={(event) => setBulkImageFiles((current) => current.map((entry, entryIndex) => entryIndex === index ? { ...entry, productId: event.target.value } : entry))}>
                  <option value="">No match — choose product</option>
                  {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
                </select>
              </div>
            ))}
          </div>
          <div className={styles.bulkImageActions}>
            <button type="button" className={styles.secondaryButton} disabled={bulkImageBusy} onClick={() => setBulkImageFiles([])}>Cancel</button>
            <button type="button" className={styles.primaryButton} disabled={bulkImageBusy || bulkImageFiles.some((item) => !item.productId)} onClick={applyBulkImages}>{bulkImageBusy ? "Uploading…" : "Upload and assign"}</button>
          </div>
        </section>
      )}

      {filteredProducts.length === 0 ? (
        <div className={styles.empty}>
          <span aria-hidden="true">▧</span>
          <strong>No products found</strong>
          <p>{search ? "Try another search or category." : "Add a product to get started."}</p>
          {!search && (
            <button type="button" className={styles.primaryButton} onClick={() => openEditor()}>
              <ProductIcon name="add" /> Add product
            </button>
          )}
        </div>
      ) : (
        <div className={styles.groups}>
          {groups.map(({ category, products: groupProducts }) => (
            <section className={styles.categoryCard} key={category.id}>
              <header className={styles.categoryHeader}>
                <div>
                  <h2>{category.name}</h2>
                  {category.visible === false && <span className={styles.categoryHidden}>Hidden</span>}
                </div>
                <span className={styles.countBadge}>{groupProducts.length}</span>
              </header>
              <div className={styles.productGrid}>
                {groupProducts.map((product) => {
                  const hasImage = Boolean(product.mainImage || product.images?.length);
                  const image = product.mainImage || product.images?.[0] || "/assets/images/product-placeholder.svg";
                  const visible = product.visible !== false;
                  return (
                    <article className={styles.productCard} key={product.id}>
                      <div className={styles.thumbnail}>
                        <Image src={image} alt={product.name} fill sizes="(max-width: 640px) 34vw, 25vw" />
                        {!hasImage && <span className={styles.noImageBadge}>No image</span>}
                        {product.images?.length > 1 && (
                          <span className={styles.imageCount}>{product.images.length} images</span>
                        )}
                      </div>
                      <div className={styles.productBody}>
                        <label className={styles.selectProduct}><input type="checkbox" checked={selectedIds.includes(product.id)} onChange={(event) => toggleSelected(product.id, event.target.checked)} /> Select product</label>
                        <h3 title={product.name}>{product.name}</h3>
                        <p className={styles.slug}>/products/{product.slug}</p>
                        {product.shortDescription && (
                          <p className={styles.description}>{product.shortDescription}</p>
                        )}
                        <div className={styles.productMeta}>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={visible}
                            aria-label={`${visible ? "Visible" : "Hidden"}: ${product.name}`}
                            className={`${styles.visibility} ${visible ? styles.visibilityOn : ""}`}
                            disabled={busyProductId === product.id}
                            onClick={() => toggleVisibility(product)}
                          >
                            <span className={styles.switch}><i /></span>
                            <span>{visible ? "Visible" : "Hidden"}</span>
                          </button>
                          {busyProductId === product.id && <span className={styles.saving}>Saving…</span>}
                        </div>
                        <div className={styles.cardActions}>
                          <button type="button" title="View preview" aria-label={`View ${product.name}`}                           onClick={() => openPreview(product)}>
                            <ProductIcon name="eye" />
                          </button>
                          <a
                            href={`/products/${product.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open on website"
                            aria-label={`Open ${product.name} on website`}
                          >
                            <ProductIcon name="external" />
                          </a>
                          <button type="button" title="Edit product" aria-label={`Edit ${product.name}`} onClick={() => openEditor(product)}>
                            <ProductIcon name="edit" />
                          </button>
                          <button
                            type="button"
                            className={styles.deleteAction}
                            title="Delete product"
                            aria-label={`Delete ${product.name}`}
                            disabled={busyProductId === product.id}
                            onClick={() => deleteProduct(product)}
                          >
                            <ProductIcon name="delete" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {toast && (
        <div className={`${styles.toast} ${toast.kind === "error" ? styles.toastError : ""}`} role="status">
          <span aria-hidden="true">{toast.kind === "error" ? "!" : "✓"}</span>{toast.message}
        </div>
      )}

      {editorOpen && (
        <div className={styles.modalBackdrop} onMouseDown={(event) => {
          if (event.target === event.currentTarget && !saving && !uploading) closeEditor();
        }}>
          <section ref={editorRef} className={styles.editor} role="dialog" aria-modal="true" aria-labelledby="product-editor-title">
            <header className={styles.modalHeader}>
              <div>
                <p className={styles.eyebrow}>{editingProduct ? "EDIT PRODUCT" : "NEW PRODUCT"}</p>
                <h2 id="product-editor-title">{editingProduct ? "Edit product" : "Add product"}</h2>
              </div>
              <button type="button" className={styles.closeButton} aria-label="Close form" disabled={saving || uploading} onClick={closeEditor}>×</button>
            </header>
            <form className={styles.productForm} onSubmit={saveProduct}>
              <div className={styles.formGrid}>
                <label>Name <input autoFocus maxLength={120} value={draft.name} onChange={(event) => changeField("name", event.target.value)} required /></label>
                <label>Slug <input maxLength={120} value={draft.slug} onChange={(event) => { setSlugTouched(true); changeField("slug", event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")); }} required /></label>
                <label>Category
                  <select value={draft.categoryId} onChange={(event) => changeField("categoryId", event.target.value)} required>
                    <option value="" disabled>Select category</option>
                    {categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
                  </select>
                </label>
                <label>Short description <input maxLength={500} value={draft.shortDescription} onChange={(event) => changeField("shortDescription", event.target.value)} /></label>
                <label className={styles.fullWidth}>Full description <textarea rows={5} maxLength={10000} value={draft.description} onChange={(event) => changeField("description", event.target.value)} /></label>
              </div>

              <section className={styles.formSection}>
                <div className={styles.formSectionHeading}>
                  <div><h3>Product images</h3><p>JPG, PNG, or WebP; up to 5 MB each.</p></div>
                  <button type="button" className={styles.uploadButton} disabled={uploading || draft.images.length >= 20} onClick={() => fileInputRef.current?.click()}>
                    {uploading ? "Uploading…" : "Upload images"}
                  </button>
                  <input
                    ref={fileInputRef}
                    className={styles.visuallyHidden}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={uploadImages}
                  />
                  <input ref={replaceFileInputRef} className={styles.visuallyHidden} type="file" accept="image/jpeg,image/png,image/webp" onChange={replaceImage} />
                </div>
                {draft.images.length === 0 ? (
                  <p className={styles.noImages}>No images added yet.</p>
                ) : (
                  <div className={styles.imageList}>
                    {draft.images.map((image, index) => (
                      <div className={styles.imageItem} key={`${image}-${index}`} draggable onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); reorderImage(Number(event.dataTransfer.getData("text/plain")), index); }}>
                        <Image src={image} alt={`Product image ${index + 1}`} width={300} height={210} />
                        <div className={styles.imageControls}>
                          <button type="button" title="Move image up" aria-label={`Move image ${index + 1} up`} disabled={index === 0} onClick={() => moveImage(index, -1)}>↑</button>
                          <button type="button" title="Move image down" aria-label={`Move image ${index + 1} down`} disabled={index === draft.images.length - 1} onClick={() => moveImage(index, 1)}>↓</button>
                          <button type="button" onClick={() => { setReplaceImageIndex(index); replaceFileInputRef.current?.click(); }}>Replace</button>
                          <button
                            type="button"
                            className={draft.mainImage === image ? styles.mainSelected : ""}
                            aria-pressed={draft.mainImage === image}
                            onClick={() => changeField("mainImage", image)}
                          >
                            {draft.mainImage === image ? "Main image" : "Make main"}
                          </button>
                          <button type="button" className={styles.imageDelete} aria-label={`Delete image ${index + 1}`} onClick={() => removeImage(image)}>×</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className={styles.formSection}>
                <div className={styles.formSectionHeading}>
                  <div><h3>Specifications</h3><p>Add optional key/value details.</p></div>
                  <button type="button" className={styles.uploadButton} onClick={addSpecification}>Add row</button>
                </div>
                {draft.specifications.map((specification, index) => (
                  <div className={styles.specRow} key={`spec-${index}`}>
                    <input aria-label={`Specification ${index + 1} name`} placeholder="Name" maxLength={100} value={specification.key} onChange={(event) => updateSpecification(index, "key", event.target.value)} />
                    <input aria-label={`Specification ${index + 1} value`} placeholder="Value" maxLength={300} value={specification.value} onChange={(event) => updateSpecification(index, "value", event.target.value)} />
                    <button type="button" aria-label={`Remove specification ${index + 1}`} onClick={() => removeSpecification(index)}>×</button>
                  </div>
                ))}
              </section>

              <div className={styles.visibilityField}>
                <div><strong>Visible on website</strong><small>Hidden products are removed from the public product pages.</small></div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={draft.visible}
                  aria-label="Visible on website"
                  className={`${styles.visibility} ${draft.visible ? styles.visibilityOn : ""}`}
                  onClick={() => changeField("visible", !draft.visible)}
                >
                  <span className={styles.switch}><i /></span><span>{draft.visible ? "Visible" : "Hidden"}</span>
                </button>
              </div>

              <section className={styles.formSection}>
                <div className={styles.formSectionHeading}><div><h3>SEO</h3><p>Optional search result metadata.</p></div></div>
                <div className={styles.formGrid}>
                  <label>SEO title <input maxLength={70} value={draft.seoTitle} onChange={(event) => changeField("seoTitle", event.target.value)} /></label>
                  <label>SEO description <textarea rows={2} maxLength={300} value={draft.seoDescription} onChange={(event) => changeField("seoDescription", event.target.value)} /></label>
                </div>
              </section>

              {formError && <p className={styles.formError} role="alert">{formError}</p>}
              <footer className={styles.formFooter}>
                <button type="button" className={styles.secondaryButton} disabled={saving || uploading} onClick={closeEditor}>Cancel</button>
                <button type="submit" className={styles.primaryButton} disabled={saving || uploading}>
                  {saving ? "Saving…" : editingProduct ? "Save changes" : "Add product"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {previewProduct && (
        <div className={styles.modalBackdrop} onMouseDown={(event) => {
          if (event.target === event.currentTarget) setPreviewProduct(null);
        }}>
          <section ref={previewRef} className={styles.preview} role="dialog" aria-modal="true" aria-labelledby="product-preview-title">
            <header className={styles.modalHeader}>
              <div><p className={styles.eyebrow}>PRODUCT PREVIEW</p><h2 id="product-preview-title">{previewProduct.name}</h2></div>
              <button autoFocus type="button" className={styles.closeButton} aria-label="Close preview" onClick={() => setPreviewProduct(null)}>×</button>
            </header>
            <Image className={styles.previewImage} src={previewProduct.mainImage || previewProduct.images?.[0] || "/assets/images/product-placeholder.svg"} alt={previewProduct.name} width={800} height={525} />
            <p className={styles.previewSlug}>/products/{previewProduct.slug}</p>
            <p>{previewProduct.shortDescription || previewProduct.description || "No description added."}</p>
            <Link href={`/products/${previewProduct.slug}`} target="_blank" rel="noopener noreferrer" className={styles.primaryButton}>Open on website</Link>
          </section>
        </div>
      )}
    </div>
  );
}
