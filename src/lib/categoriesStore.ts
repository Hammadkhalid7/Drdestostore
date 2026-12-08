import { getDb } from "@/lib/mongodb";
import { CATEGORY_OPTIONS, slugify } from "@/lib/productFormat";

// MongoDB-backed store for the custom categories the admin adds beyond the
// built-in CATEGORY_OPTIONS list. One document per custom category slug in
// the `categories` collection, e.g. { slug: "gift-sets" }.
const COLLECTION = "categories";

type CategoryDoc = { slug: string };

async function readCustom(): Promise<string[]> {
  const db = await getDb();
  const docs = await db
    .collection<CategoryDoc>(COLLECTION)
    .find({}, { projection: { _id: 0 } })
    .toArray();
  return docs.map((d) => d.slug);
}

export async function getAllCategories(): Promise<string[]> {
  const custom = await readCustom();
  return [...CATEGORY_OPTIONS, ...custom.filter((c) => !CATEGORY_OPTIONS.includes(c))];
}

export async function addCategory(name: string): Promise<string[]> {
  const slug = slugify(name);
  if (!slug) return getAllCategories();

  if (!CATEGORY_OPTIONS.includes(slug)) {
    const db = await getDb();
    // Upsert keeps this add-only and idempotent: re-adding an existing
    // category never creates a duplicate record or overwrites anything.
    await db
      .collection<CategoryDoc>(COLLECTION)
      .updateOne({ slug }, { $setOnInsert: { slug } }, { upsert: true });
  }
  return getAllCategories();
}
