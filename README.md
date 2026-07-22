# Glasync PWA (Prototype Shell)

Offline-first estimation & quotation app for glass and aluminum businesses.

## Run locally
    cd glasync-pwa
    python3 -m http.server 8080
Open http://localhost:8080 — service workers require localhost or HTTPS.

## Install on a phone
1. Host the folder anywhere with HTTPS (GitHub Pages, Netlify, Cloudflare Pages — all free).
2. Open the URL in Chrome on the phone.
3. Menu → "Add to Home Screen". It now launches full-screen and works offline.

## What works offline
Everything currently in the app: estimation engine, bill of materials,
negotiation check, price tables, saved projects (IndexedDB, on-device).

## Structure
- index.html — UI shell (Estimate / Projects / Prices tabs)
- app.js     — engine (validated v2 logic) + persistence
- sw.js      — offline cache (bump CACHE_VERSION on deploy)
- manifest.json, icon-*.png — installability

## Next milestones
- Generative quotation layer (needs a small backend proxy for the LLM call)
- Printable customer quotation (dimensions x rate view)
