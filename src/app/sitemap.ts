import type { MetadataRoute } from "next";
import { getAllProducts } from "@/lib/products";
import { SITE_URL } from "@/lib/seo";

const STATIC_PAGES = [
  "/",
  "/about",
  "/contact",
  "/disclaimer",
  "/faq",
  "/new-arrivals",
  "/offers",
  "/privacy-policy",
  "/shipping-returns",
  "/shop",
  "/terms-conditions",
  "/track-order",
];

const CATEGORY_PAGES = [
  "/category/skincare",
  "/category/skincare/cleansers",
  "/category/skincare/face-creams",
  "/category/skincare/facial-oils",
  "/category/skincare/masks-exfoliants",
  "/category/skincare/serums-treatments",
  "/category/haircare",
  "/category/haircare/conditioners",
  "/category/haircare/growth-products",
  "/category/haircare/hair-oils",
  "/category/haircare/masks-treatments",
  "/category/haircare/shampoos",
  "/category/body-care",
  "/category/body-care/body-creams",
  "/category/body-care/body-lotions",
  "/category/body-care/soaps-cleansers",
  "/category/sunscreen",
];

const BRAND_PAGES = [
  "/brand/anua",
  "/brand/cerave",
  "/brand/eucerin",
  "/brand/mielle",
  "/brand/shiseido",
  "/brand/the-ordinary",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getAllProducts();
  const productEntries: MetadataRoute.Sitemap = products
    .filter((p) => p.available !== false && !!p.href)
    .map((p) => ({
      url: new URL(p.href, SITE_URL).toString(),
      changeFrequency: "weekly",
    }));

  const staticEntries: MetadataRoute.Sitemap = STATIC_PAGES.map((path) => ({
    url: new URL(path, SITE_URL).toString(),
    changeFrequency: path === "/" ? "daily" : "monthly",
    priority: path === "/" ? 1 : 0.6,
  }));

  const categoryEntries: MetadataRoute.Sitemap = CATEGORY_PAGES.map((path) => ({
    url: new URL(path, SITE_URL).toString(),
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const brandEntries: MetadataRoute.Sitemap = BRAND_PAGES.map((path) => ({
    url: new URL(path, SITE_URL).toString(),
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  return [...staticEntries, ...categoryEntries, ...brandEntries, ...productEntries];
}
