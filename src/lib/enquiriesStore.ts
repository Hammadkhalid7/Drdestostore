import { getDb } from "@/lib/mongodb";

// MongoDB-backed store for contact form enquiries, following the same
// pattern as ordersStore.ts / productsStore.ts: one collection, plain
// exported functions, every read projects out `_id`, writes are upserts
// keyed on our own `id` so a retry can never silently create a duplicate.
const COLLECTION = "enquiries";

export type Enquiry = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
  read: boolean;
};

export type EnquiryInput = {
  name: string;
  email: string;
  subject: string;
  message: string;
};

async function getCollection() {
  const db = await getDb();
  return db.collection<Enquiry>(COLLECTION);
}

export async function getAllEnquiries(): Promise<Enquiry[]> {
  const collection = await getCollection();
  return collection
    .find({}, { projection: { _id: 0 } })
    .sort({ createdAt: -1 })
    .toArray();
}

export async function getEnquiryById(id: string): Promise<Enquiry | undefined> {
  const collection = await getCollection();
  const enquiry = await collection.findOne({ id }, { projection: { _id: 0 } });
  return enquiry ?? undefined;
}

export async function createEnquiry(input: EnquiryInput): Promise<Enquiry> {
  const collection = await getCollection();
  const id = crypto.randomUUID();
  const enquiry: Enquiry = {
    id,
    ...input,
    createdAt: new Date().toISOString(),
    read: false,
  };
  await collection.updateOne({ id }, { $setOnInsert: enquiry }, { upsert: true });
  return enquiry;
}

export async function setEnquiryRead(id: string, read: boolean): Promise<Enquiry | null> {
  const collection = await getCollection();
  const result = await collection.findOneAndUpdate(
    { id },
    { $set: { read } },
    { returnDocument: "after", projection: { _id: 0 } }
  );
  return result ?? null;
}

export async function deleteEnquiry(id: string): Promise<boolean> {
  const collection = await getCollection();
  const result = await collection.deleteOne({ id });
  return result.deletedCount > 0;
}
