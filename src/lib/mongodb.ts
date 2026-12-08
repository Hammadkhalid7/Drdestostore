import { MongoClient, type Db } from "mongodb";

// Singleton MongoClient for Next.js dev/server environments. In development,
// Next.js hot-reloads modules, which would otherwise open a new connection on
// every edit — so the client promise is cached on `globalThis` and reused.
// In production, a module-scoped singleton is enough since the module is
// only evaluated once per server instance.

const DB_NAME = "drdesta";

function getUri(): string {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not set. Add it to .env.local.");
  }
  return uri;
}

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

function createClientPromise(): Promise<MongoClient> {
  const client = new MongoClient(getUri());
  return client.connect();
}

let clientPromise: Promise<MongoClient>;

if (process.env.NODE_ENV === "development") {
  if (!global._mongoClientPromise) {
    global._mongoClientPromise = createClientPromise();
  }
  clientPromise = global._mongoClientPromise;
} else {
  clientPromise = createClientPromise();
}

export default clientPromise;

export async function getDb(): Promise<Db> {
  const client = await clientPromise;
  return client.db(DB_NAME);
}
