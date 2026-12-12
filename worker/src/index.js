// license.stanchionai.com / license-mirror.stanchionai.com
//
// Serves the vendor-signed revocation list byte-for-byte from this public repo.
// The daemon verifies the Ed25519 signature itself, so this Worker is a dumb,
// cache-friendly relay: it never parses-and-rewrites the envelope, and anything
// that is not a well-formed revocation envelope is a 502 (the daemon then treats
// the list as unreachable — "cannot confirm", never "nothing is revoked").
//
// The daemon never follows redirects (F-29), so this answers 200 directly.

const RAW = "https://raw.githubusercontent.com/dw425/stanchion-license-control/main/licenses/revocations.json";
const CDN = "https://cdn.jsdelivr.net/gh/dw425/stanchion-license-control@main/licenses/revocations.json";

const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "public, max-age=300",
  "x-content-type-options": "nosniff",
};

async function fetchList(url) {
  const r = await fetch(url, { cf: { cacheTtl: 300, cacheEverything: true } });
  if (r.status !== 200) return null;
  const body = await r.text();
  let env;
  try {
    env = JSON.parse(body);
  } catch {
    return null;
  }
  if (!env || env.kind !== "revocation" || typeof env.sig !== "string" || !env.payload) return null;
  return body;
}

export function upstreams(hostname) {
  // The mirror prefers a different upstream so one outage does not take both.
  return hostname.startsWith("license-mirror.") ? [CDN, RAW] : [RAW, CDN];
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/revocations.json" || url.pathname === "/licenses/revocations.json") {
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response("method not allowed\n", { status: 405, headers: { allow: "GET, HEAD" } });
      }
      for (const u of upstreams(url.hostname)) {
        const body = await fetchList(u);
        if (body !== null) {
          return new Response(request.method === "HEAD" ? null : body, { status: 200, headers: JSON_HEADERS });
        }
      }
      return new Response('{"error":"revocation list upstream unavailable"}\n', {
        status: 502,
        headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
      });
    }
    // The seat registry (/v1/...) is not hosted yet. A non-200 is read by the
    // daemon as "unknown", which leaves the prior seat status untouched.
    return new Response('{"error":"not found"}\n', {
      status: 404,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });
  },
};
