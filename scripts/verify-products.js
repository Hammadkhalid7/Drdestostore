#!/usr/bin/env node
/**
 * Read-only post-migration verification for the `drdesta.products` collection.
 * Performs no writes. Checks document count, required fields, and a few
 * specific spot-checks requested for the migration sign-off.
 */

const fs = require("fs");
const path = require("path");
const { MongoClient } = require("mongodb");

const ROOT = process.cwd();

function loadEnvLocal() {
  const envPath = path.join(ROOT, ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf-8").split("\n");
  for (const line of lines) {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
    }
  }
}

const REQUIRED_FIELDS = [
  "id",
  "name",
  "brand",
  "description",
  "price",
  "oldPrice",
  "image",
  "href",
  "available",
  "categories",
  "stock",
];

async function main() {
  loadEnvLocal();
  const client = new MongoClient(process.env.MONGODB_URI);

  try {
    await client.connect();
    const db = client.db("drdesta");
    const collection = db.collection("products");

    const count = await collection.countDocuments();
    console.log(`Total documents in drdesta.products: ${count}\n`);

    const all = await collection.find({}, { projection: { _id: 0 } }).toArray();

    const missingFields = [];
    const missingIds = new Set();
    const duplicateIds = new Map();
    const seenIds = new Set();

    for (const doc of all) {
      for (const field of REQUIRED_FIELDS) {
        if (doc[field] === undefined) {
          missingFields.push({ id: doc.id, field });
        }
      }
      if (!doc.id) missingIds.add(doc.name ?? "(unnamed)");
      if (seenIds.has(doc.id)) {
        duplicateIds.set(doc.id, (duplicateIds.get(doc.id) ?? 1) + 1);
      }
      seenIds.add(doc.id);
    }

    console.log(`Documents missing one or more required fields: ${missingFields.length}`);
    if (missingFields.length > 0) console.log(missingFields.slice(0, 10));

    console.log(`Documents with no id at all: ${missingIds.size}`);
    console.log(`Duplicate ids (should be 0 — ids are the upsert key): ${duplicateIds.size}`);
    if (duplicateIds.size > 0) console.log([...duplicateIds.entries()]);

    // Spot check 1: Tresemme shampoo price
    const tresemme = await collection.findOne(
      { id: "tresemme-shampoo-pro-collection" },
      { projection: { _id: 0 } }
    );
    console.log(`\nTresemme shampoo -> price: ${tresemme?.price}, id: ${tresemme?.id}`);

    // Spot check 2: duplicate-href products retained distinct ids
    const palmers = await collection
      .find({ href: "/product/palmers-hair-cream" }, { projection: { _id: 0, id: 1, href: 1, name: 1 } })
      .toArray();
    const hemani = await collection
      .find({ href: "/product/hemani-clove-oil" }, { projection: { _id: 0, id: 1, href: 1, name: 1 } })
      .toArray();

    console.log(`\npalmers-hair-cream href matches (${palmers.length}):`);
    console.log(palmers);
    console.log(`\nhemani-clove-oil href matches (${hemani.length}):`);
    console.log(hemani);

    // Sample of 3 arbitrary full documents for a visual field check (no secrets in these).
    console.log("\nSample documents:");
    console.log(all.slice(0, 2));
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("Verification script failed:", err.message);
  process.exit(1);
});
