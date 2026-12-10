import type { NextConfig } from "next";

// The app loads no third-party scripts, fonts, or stylesheets at runtime —
// next/font self-hosts Geist/Geist Mono/Playfair Display, every fetch() call
// in the app is same-origin, and Stripe Checkout is reached only via a
// full-page redirect (window.location.href), never a fetch, iframe, or
// embedded script — so the policy below can stay same-origin-only rather
// than needing to allowlist Stripe or any CDN.
const isDev = process.env.NODE_ENV === "development";

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  // 'unsafe-inline' is required here: Next.js inlines its own hydration/RSC
  // bootstrap scripts into the page, which a strict 'self'-only script-src
  // blocks outright (verified live — it broke hydration on every page).
  // Removing this would require a per-request nonce threaded through
  // proxy.ts into every page, which is a much larger change than adding
  // response headers; documented here as a known trade-off rather than
  // silently landing a CSP that breaks the site.
  // 'unsafe-eval' is added only in development: Next/Turbopack's dev-mode
  // tooling (React's dev-only stack-trace reconstruction, HMR) calls eval()
  // and a strict policy blocks it with a console error — production builds
  // never call eval() at all, so this never needs to apply there.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
].join("; ");

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    qualities: [75, 90, 95, 100],
    localPatterns: [{ pathname: "/**" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
          // Only meaningful over HTTPS (which production Vercel deployments
          // always are); harmless for local HTTP dev, since browsers ignore
          // this header on a non-HTTPS response.
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
