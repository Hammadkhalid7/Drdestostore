#!/usr/bin/env node
/**
 * One-time product migration/seed script: static catalog + admin overrides -> MongoDB.
 *
 * Usage:
 *   node scripts/migrate-products.js --dry-run   (default; reads only, writes nothing)
 *   node scripts/migrate-products.js --execute    (NOT to be run until explicitly approved)
 *
 * Safety:
 *   - Without --execute, this script performs ZERO writes of any kind (no inserts,
 *     updates, or index creation). It only reads local files and queries MongoDB
 *     read-only to report what a real run would do.
 *   - Idempotency (for the future --execute path): each document is upserted by its
 *     stable `id` field via updateOne({ id }, { $set: doc }, { upsert: true }), so
 *     running this script multiple times never creates duplicates.
 *   - Admin overrides always win over static values for any product that exists in
 *     both sources (see buildMergedCatalog below).
 */

const fs = require("fs");
const path = require("path");
const ts = require("typescript");

const ROOT = process.cwd();

// ---------------------------------------------------------------------------
// Tiny .env.local loader (no dependency on `dotenv`). Never logs the value.
// ---------------------------------------------------------------------------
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

// ---------------------------------------------------------------------------
// Load a plain-data TS module (string/number/boolean/array literals only) by
// transpiling it with the TypeScript compiler already in this project's
// devDependencies, then evaluating the CommonJS output. Type-only imports are
// elided by the transpiler, so no path-alias resolution is needed.
// ---------------------------------------------------------------------------
function loadTsModuleExports(relativePath) {
  const fullPath = path.join(ROOT, relativePath);
  const source = fs.readFileSync(fullPath, "utf-8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2019,
    },
    fileName: fullPath,
  });
  const sandboxModule = { exports: {} };
  const wrapper = new Function("module", "exports", "require", outputText);
  wrapper(sandboxModule, sandboxModule.exports, () => ({}));
  return sandboxModule.exports;
}

function loadStaticProducts() {
  const exportsObj = loadTsModuleExports("src/data/products.ts");
  return exportsObj.PRODUCTS;
}

function loadCategoryOptions() {
  const exportsObj = loadTsModuleExports("src/lib/productFormat.ts");
  return exportsObj.CATEGORY_OPTIONS;
}

function loadJsonIfExists(relativePath) {
  const fullPath = path.join(ROOT, relativePath);
  if (!fs.existsSync(fullPath)) return null;
  return JSON.parse(fs.readFileSync(fullPath, "utf-8"));
}

// ---------------------------------------------------------------------------
// Id derivation — must match src/lib/productsStore.ts exactly, so ids (and
// therefore /product/<id> continuity for already-admin-edited products) never
// change as a side effect of this script.
// ---------------------------------------------------------------------------
function slugFromHref(href) {
  return href.replace(/^\/product\//, "");
}

function uniqueId(base, existingIds) {
  const safeBase = base || "product";
  let id = safeBase;
  let n = 1;
  while (existingIds.has(id)) {
    id = `${safeBase}-${n}`;
    n += 1;
  }
  return id;
}

// ---------------------------------------------------------------------------
// Merge: static catalog is the baseline; any product the admin already has in
// products-overrides.json (edited stock/price/availability/etc., or added
// outright) wins. Nothing here mutates the source files.
// ---------------------------------------------------------------------------
function buildMergedCatalog(staticProducts, overrides) {
  const seededIds = new Set();
  const staticWithIds = staticProducts.map((p) => {
    const id = uniqueId(slugFromHref(p.href), seededIds);
    seededIds.add(id);
    return {
      id,
      name: p.name,
      brand: p.brand,
      description: p.description,
      price: p.price,
      oldPrice: p.oldPrice,
      image: p.image,
      href: p.href,
      available: p.available !== false,
      categories: p.categories ?? [],
      stock: p.available === false ? 0 : 20,
    };
  });

  const overridesById = new Map((overrides ?? []).map((o) => [o.id, o]));
  const staticIds = new Set(staticWithIds.map((p) => p.id));

  const merged = [];
  let overriddenCount = 0;

  for (const staticProduct of staticWithIds) {
    const override = overridesById.get(staticProduct.id);
    if (override) {
      merged.push({
        available: override.available !== false,
        stock: override.available === false ? 0 : override.stock ?? staticProduct.stock,
        categories: override.categories ?? staticProduct.categories,
        ...override,
        _source: "override",
      });
      overriddenCount += 1;
    } else {
      merged.push({ ...staticProduct, _source: "static" });
    }
  }

  const adminOnly = [];
  for (const [id, override] of overridesById) {
    if (!staticIds.has(id)) {
      merged.push({
        available: override.available !== false,
        stock: override.stock ?? 20,
        categories: override.categories ?? [],
        ...override,
        _source: "override-only",
      });
      adminOnly.push(id);
    }
  }

  return {
    merged,
    stats: {
      staticTotal: staticWithIds.length,
      overridesTotal: overridesById.size,
      overriddenCount,
      adminOnlyCount: adminOnly.length,
      adminOnlyIds: adminOnly,
    },
  };
}

function toMongoDoc(product) {
  // eslint-disable-next-line no-unused-vars
  const { _source, ...rest } = product;
  return rest;
}

function isEqualDoc(a, b) {
  const normalize = (d) => JSON.stringify(d, Object.keys(d).sort());
  return normalize(a) === normalize(b);
}

async function main() {
  const args = process.argv.slice(2);
  const execute = args.includes("--execute");
  const dryRun = !execute || !args.includes("--confirm");

  loadEnvLocal();

  console.log("=== Product migration: inspection ===\n");

  const staticProducts = loadStaticProducts();
  const categoryOptions = loadCategoryOptions();
  const overrides = loadJsonIfExists("data/products-overrides.json");
  const customCategories = loadJsonIfExists("data/categories-custom.json") ?? [];

  const { merged, stats } = buildMergedCatalog(staticProducts, overrides);
  const mergedCategories = [
    ...categoryOptions,
    ...customCategories.filter((c) => !categoryOptions.includes(c)),
  ];

  console.log(`Static products found:         ${stats.staticTotal}`);
  console.log(
    `Existing overrides file:      ${overrides ? `found (${stats.overridesTotal} entries)` : "not found"}`
  );
  console.log(`Products with admin edits:    ${stats.overriddenCount} (override wins)`);
  console.log(`Admin-only products (no static match): ${stats.adminOnlyCount}`);
  if (stats.adminOnlyCount > 0) {
    console.log(`  -> ${stats.adminOnlyIds.join(", ")}`);
  }
  console.log(`Base categories:               ${categoryOptions.length}`);
  console.log(`Custom categories file:        ${customCategories.length ? customCategories.join(", ") : "(none)"}`);
  console.log(`Total categories after merge:  ${mergedCategories.length}`);
  console.log(`\nFinal merged catalog size:     ${merged.length} documents\n`);

  if (!process.env.MONGODB_URI) {
    console.log("MONGODB_URI not set — skipping the MongoDB read-only comparison.");
    console.log("\n(no database connection attempted, no writes performed)");
    return;
  }

  console.log("=== Comparing against MongoDB (read-only) ===\n");

  const { MongoClient } = require("mongodb");
  const client = new MongoClient(process.env.MONGODB_URI);

  try {
    await client.connect();
    const db = client.db("drdesta");
    const collection = db.collection("products");

    const existingDocs = await collection.find({}, { projection: { _id: 0 } }).toArray();
    const existingById = new Map(existingDocs.map((d) => [d.id, d]));

    const toInsert = [];
    const toUpdate = [];
    const unchanged = [];

    for (const product of merged) {
      const doc = toMongoDoc(product);
      const existing = existingById.get(doc.id);
      if (!existing) {
        toInsert.push(doc);
      } else if (!isEqualDoc(existing, doc)) {
        toUpdate.push(doc);
      } else {
        unchanged.push(doc);
      }
    }

    console.log(`Existing documents in MongoDB 'products' collection: ${existingDocs.length}`);
    console.log(`Would insert:   ${toInsert.length}`);
    console.log(`Would update:   ${toUpdate.length}`);
    console.log(`Would preserve (already identical): ${unchanged.length}`);

    if (toInsert.length > 0) {
      console.log("\nSample of products that would be inserted (first 5):");
      for (const p of toInsert.slice(0, 5)) {
        console.log(`  - ${p.id}  (${p.name})`);
      }
    }

    if (dryRun) {
      console.log("\nDRY RUN — no documents were inserted, updated, or modified.");
    } else {
      // Guarded by --execute --confirm, intentionally not invoked in this stage.
      console.log("\nExecuting upserts...");
      for (const p of [...toInsert, ...toUpdate]) {
        await collection.updateOne({ id: p.id }, { $set: p }, { upsert: true });
      }
      console.log(`Upserted ${toInsert.length + toUpdate.length} documents.`);
    }
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("Migration script failed:", err.message);
  process.exit(1);
});
