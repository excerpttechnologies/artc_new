const PRODUCT_IMAGE_PREFIXES = ["/assets/images/", "/uploads/products/", "/products/"];

export function slugify(value) {
  return String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120)
    .replace(/-+$/g, "");
}

function boundedText(value, field, max, required = false) {
  if (typeof value !== "string") return { error: `${field} must be text.` };
  const clean = value.trim();
  if (required && !clean) return { error: `${field} is required.` };
  if (clean.length > max) return { error: `${field} must be ${max} characters or fewer.` };
  return { value: clean };
}

export function validateProduct(input, validCategoryIds) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Product details must be an object." };
  }

  const name = boundedText(input.name, "Name", 120, true);
  if (name.error) return name;
  const slug = boundedText(input.slug, "Slug", 120, true);
  if (slug.error) return slug;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.value)) {
    return { error: "Slug may contain lowercase letters, numbers, and hyphens." };
  }

  const categoryId = boundedText(input.categoryId, "Category", 100, true);
  if (categoryId.error) return categoryId;
  if (!validCategoryIds.has(categoryId.value)) {
    return { error: "Choose an existing category." };
  }

  const shortDescription = boundedText(input.shortDescription ?? "", "Short description", 500);
  if (shortDescription.error) return shortDescription;
  const description = boundedText(input.description ?? "", "Description", 10000);
  if (description.error) return description;
  const seoTitle = boundedText(input.seoTitle ?? name.value, "SEO title", 70);
  if (seoTitle.error) return seoTitle;
  const seoDescription = boundedText(input.seoDescription ?? "", "SEO description", 300);
  if (seoDescription.error) return seoDescription;

  if (!Array.isArray(input.images) || input.images.length > 20) {
    return { error: "Add no more than 20 product images." };
  }
  const images = [];
  for (const image of input.images) {
    if (
      typeof image !== "string" ||
      image.length > 500 ||
      image.includes("\\") ||
      !PRODUCT_IMAGE_PREFIXES.some((prefix) => image.startsWith(prefix)) ||
      image.includes("..")
    ) {
      return { error: "Product images must use a local site image or product upload." };
    }
    if (!images.includes(image)) images.push(image);
  }

  const mainImage = typeof input.mainImage === "string" ? input.mainImage : "";
  if (mainImage && !images.includes(mainImage)) {
    return { error: "The main image must be one of the selected product images." };
  }

  if (!Array.isArray(input.specifications) || input.specifications.length > 50) {
    return { error: "Add no more than 50 specifications." };
  }
  const specifications = [];
  for (const specification of input.specifications) {
    if (!specification || typeof specification !== "object" || Array.isArray(specification)) {
      return { error: "Each specification must have a name and value." };
    }
    const key = boundedText(specification.key ?? "", "Specification name", 100);
    const value = boundedText(specification.value ?? "", "Specification value", 300);
    if (key.error || value.error) return key.error ? key : value;
    if (!key.value && !value.value) continue;
    if (!key.value || !value.value) {
      return { error: "Complete or remove each specification row." };
    }
    specifications.push({ key: key.value, value: value.value });
  }

  if (typeof input.visible !== "boolean") {
    return { error: "Visibility must be on or off." };
  }

  return {
    product: {
      name: name.value,
      slug: slug.value,
      categoryId: categoryId.value,
      shortDescription: shortDescription.value,
      description: description.value,
      images,
      mainImage: mainImage || images[0] || "",
      specifications,
      visible: input.visible,
      seoTitle: seoTitle.value,
      seoDescription: seoDescription.value,
      sortOrder: Number.isInteger(input.sortOrder) && input.sortOrder >= 0 ? input.sortOrder : 0,
    },
  };
}

export function validateCategory(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Category details must be an object." };
  }
  const name = boundedText(input.name, "Name", 80, true);
  if (name.error) return name;
  const slug = boundedText(input.slug || slugify(name.value), "Slug", 80, true);
  if (slug.error) return slug;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.value)) {
    return { error: "Slug may contain lowercase letters, numbers, and hyphens." };
  }
  if (typeof input.visible !== "boolean") return { error: "Visibility must be on or off." };
  return {
    category: {
      name: name.value,
      slug: slug.value,
      visible: input.visible,
      sortOrder: Number.isInteger(input.sortOrder) && input.sortOrder >= 0 ? input.sortOrder : 0,
    },
  };
}
