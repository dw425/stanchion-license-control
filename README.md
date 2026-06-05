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
