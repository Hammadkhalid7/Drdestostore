import Stripe from "stripe";

// Lazy singleton: unlike src/lib/mongodb.ts, this does NOT connect/instantiate
// at module load. Stripe doesn't need an eager connection, and instantiating
// eagerly would make any route that merely imports this file fail at build
// time whenever STRIPE_SECRET_KEY isn't set — the same class of bug that
// caused the MONGODB_URI Vercel build failure in an earlier stage.
let client: Stripe | undefined;

function getSecretKey(): string {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error("STRIPE_SECRET_KEY is not set. Add it to .env.local.");
  }
  return key;
}

export function getStripe(): Stripe {
  if (!client) {
    client = new Stripe(getSecretKey());
  }
  return client;
}
