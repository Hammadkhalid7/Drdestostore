import type { Metadata } from "next";
import type { AdminProduct } from "@/lib/productFormat";
import { parsePrice } from "@/lib/productFormat";

// Centralized SEO helpers so every page builds metadata/canonical/OG the
// same way instead of hardcoding it per route. SITE_URL is the single
// source of truth for the production domain (confirmed by the project
// owner — never guess this value).
export const SITE_URL = "https://drdestastore.com";
export const SITE_NAME = "Dr Desta Store";

function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

function truncate(text: string, max: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1).trimEnd()}…`;
}

export function productMetaDescription(product: AdminProduct): string {
  const base = product.description?.trim();
  if (base) return truncate(base, 160);
  return truncate(`${product.name} by ${product.brand} — available now at Dr Desta Store.`, 160);
}

export function buildProductMetadata(product: AdminProduct): Metadata {
  // Plain string title picks up the root layout's "%s | Dr Desta Store"
  // template automatically — don't append the site name here too.
  const title = `${product.name} | ${product.brand}`;
  const description = productMetaDescription(product);
  const url = absoluteUrl(product.href);
  const images = product.image ? [{ url: absoluteUrl(product.image), alt: product.name }] : undefined;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type: "website",
      images,
    },
  };
}

type CategoryMetaInput = {
  name: string;
  description?: string;
  path: string;
  page?: number;
};

export function buildCategoryMetadata({ name, description, path, page }: CategoryMetaInput): Metadata {
  // Plain string title picks up the root layout's "%s | Dr Desta Store"
  // template automatically — don't append the site name here too.
  const pageSuffix = page && page > 1 ? ` | Page ${page}` : "";
  const title = `${name}${pageSuffix}`;
  const desc = truncate(
    description?.trim() || `Shop ${name.toLowerCase()} at ${SITE_NAME} — curated beauty and personal-care essentials.`,
    160
  );
  const canonicalPath = page && page > 1 ? `${path}/${page}` : path;
  const url = absoluteUrl(canonicalPath);

  return {
    title,
    description: desc,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: desc,
      url,
      siteName: SITE_NAME,
      type: "website",
    },
  };
}

export function absoluteProductUrl(href: string): string {
  return absoluteUrl(href);
}

export function absoluteImageUrl(path: string): string {
  return absoluteUrl(path);
}

// Structured data (JSON-LD). Every field below is taken directly from the
// product/store record customers actually see — nothing here is invented
// (no fabricated ratings/reviews).
export function buildProductJsonLd(product: AdminProduct): Record<string, unknown> {
  const price = parsePrice(product.price) || parsePrice(product.oldPrice);
  const inStock = product.available !== false && (product.stock ?? 1) > 0;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: productMetaDescription(product),
    image: product.image ? [absoluteUrl(product.image)] : undefined,
    brand: { "@type": "Brand", name: product.brand },
    url: absoluteUrl(product.href),
    offers: {
      "@type": "Offer",
      url: absoluteUrl(product.href),
      priceCurrency: "AED",
      price: price.toFixed(2),
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
  };
}

export function buildOrganizationJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "OnlineStore",
    name: SITE_NAME,
    url: SITE_URL,
  };
}

export type BreadcrumbItem = { name: string; path: string };

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
