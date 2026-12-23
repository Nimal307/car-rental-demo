// Writes dist/_redirects for Netlify after `npm run build` (see netlify.toml).
//
// API_ORIGIN (set in Netlify > Site configuration > Environment variables) is the
// backend's address, e.g. https://spring-car-hire-api.onrender.com
// Netlify then forwards /api/* to it, so the browser only ever talks to the Netlify
// domain: no CORS, and the backend URL is not baked into the JavaScript.

import { writeFileSync } from "node:fs";

const origin = (process.env.API_ORIGIN ?? "").trim().replace(/\/+$/, "");

if (!/^https:\/\/[^/\s]+$/.test(origin)) {
  console.error(
    `API_ORIGIN must be the backend's https address with no path, e.g. https://my-api.onrender.com (got "${origin}").`,
  );
  process.exit(1);
}

const rules = [
  // Proxy (status 200 = rewrite, the browser URL stays on Netlify)
  `/api/*  ${origin}/api/:splat  200`,
  // React Router: every other path loads the app
  `/*  /index.html  200`,
];

writeFileSync("dist/_redirects", rules.join("\n") + "\n");
console.log(`dist/_redirects: /api/* -> ${origin}/api/`);
