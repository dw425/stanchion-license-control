# Stanchion license control plane (public)

This repository hosts **only** Stanchion's public, **signed** license-control
artifacts. It contains no source code.

- `licenses/revocations.json` — the vendor-signed list of revoked license
  token-ids. Every Stanchion daemon fetches it on its license heartbeat and
  verifies the Ed25519 signature against the baked vendor public key
  (`khOcVvffBSju0AIdv/FxUtTIxbv63xGS3pXeW+6JjPQ=`) before honoring it.

## Why it's safe to be public

Its authenticity is the **signature**, not secrecy. A revoked-token-id list
reveals nothing sensitive, and nobody can forge or alter it without the vendor
private key (which is never here). Hosting it publicly is the whole point — every
daemon, including airgapped-then-reconnected ones, must be able to read it.

## How it's updated (vendor only)

Re-sign with the vendor key and push:

```sh
STANCHION_HOME=~/stanchion-signing/vendor-home \
  stanchion license revoke --id lic_xxxxxxxx -o licenses/revocations.json
git commit -am "revoke lic_xxxxxxxx" && git push
```

A daemon that sees its own token-id in this list expires immediately.

## Hosting (Cloudflare Workers)

`worker/` is the Worker behind `license.stanchionai.com` and
`license-mirror.stanchionai.com`. It relays `licenses/revocations.json` from this
repo byte-for-byte (primary: raw.githubusercontent.com, mirror: jsDelivr, each
falling back to the other) and answers 200 directly — the daemon never follows
redirects. Anything that is not a well-formed revocation envelope is a 502, which
the daemon reads as "cannot confirm". The seat registry (`/v1/...`) is not
hosted; its 404 is read as "unknown" and leaves the seat status untouched.

`www-redirect/` sends `www.stanchionai.com` to the apex (301).

Deploy: `cd worker && npx wrangler deploy` (and the same in `www-redirect/`).
The custom-domain routes create the DNS records. A revocation needs no
redeploy: push the re-signed file and caches turn over within 5 minutes.
