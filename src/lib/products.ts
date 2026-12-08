import { getDb } from "@/lib/mongodb";
import type { AdminProduct } from "@/lib/productFormat";

// Read-only storefront product data layer, backed by MongoDB. Server-side
// only — never import this file from a "use client" component.
const COLLECTION = "products";

export async function getAllProducts(): Promise<AdminProduct[]> {
  try {
    const db = await getDb();
    const docs = await db
      .collection<AdminProduct>(COLLECTION)
      .find({}, { projection: { _id: 0 } })
      .toArray();
    return docs;
  } catch {
    return [];
  }
}

export async function getProductBySlug(slug: string): Promise<AdminProduct | null> {
  const href = `/product/${slug}`;
  try {
    const db = await getDb();
    const doc = await db
      .collection<AdminProduct>(COLLECTION)
      .findOne({ href }, { projection: { _id: 0 } });
    return doc ?? null;
  } catch {
    return null;
  }
}
