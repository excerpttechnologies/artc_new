import { notFound } from "next/navigation";
import Image from "next/image";
import PageLayout from "../../../components/PageLayout";
import { getAll } from "../../../lib/db";
import styles from "./productDetails.module.css";

export const dynamic = "force-dynamic";

async function findVisibleProduct(slug) {
  const [products, categories] = await Promise.all([
    getAll("products"),
    getAll("categories"),
  ]);
  const product = products.find((item) => item.slug === slug && item.visible !== false);
  if (!product) return null;
  const category = categories.find((item) => item.id === product.categoryId);
  if (!category || category.visible === false) return null;
  return product;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await findVisibleProduct(slug);
  if (!product) return { title: "Product not found | AR TECHNOCRAFT" };
  return {
    title: product.seoTitle || product.name,
    description: product.seoDescription || product.shortDescription || product.name,
  };
}

export default async function ProductDetailsPage({ params }) {
  const { slug } = await params;
  const product = await findVisibleProduct(slug);
  if (!product) notFound();

  const images = product.images?.length ? product.images : [];
  const heroImage = product.mainImage || images[0] || "/assets/images/product-placeholder.svg";
  return (
    <PageLayout title={product.name} heroImage={heroImage}>
      <div className={styles.details}>
        {product.shortDescription && <p className={styles.summary}>{product.shortDescription}</p>}
        {product.description && <p className={styles.description}>{product.description}</p>}
        {product.specifications?.length > 0 && (
          <section className={styles.specifications} aria-labelledby="product-specifications">
            <h3 id="product-specifications">Specifications</h3>
            <dl>
              {product.specifications.map((specification) => (
                <div key={`${specification.key}-${specification.value}`}>
                  <dt>{specification.key}</dt>
                  <dd>{specification.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        {images.length > 1 && (
          <div className={styles.imageGrid} aria-label={`${product.name} images`}>
            {images.filter((image) => image !== heroImage).map((image) => (
              <div className={styles.detailImage} key={image}>
                <Image src={image} alt={product.name} fill sizes="(max-width: 640px) 50vw, 25vw" />
              </div>
            ))}
          </div>
        )}
      </div>
    </PageLayout>
  );
}
