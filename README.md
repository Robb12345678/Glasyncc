# Glasync PWA (v7)

Offline-first estimation & quotation app for glass and aluminum businesses.

## v7 changes (hardening)
- Guarded currency formatting (no NaN/Infinity display)
- All numeric inputs sanitized and capped (prices, rates, labor, glass, offer)
- Quantity capped at 10,000 sets per line item
- Bar packing rewritten as batched exact-FFD: identical results, no freeze on
  very large projects (verified equivalent on the canonical scenario + 300
  random cases)
- Friendly errors instead of crashes for oversized cuts / oversized projects

## Deploy
Push this folder to the GitHub Pages repo. CACHE_VERSION is v7 — phones will
pick up the update on next load.

## Implemented
- Deterministic estimation engine (ceil-foot billing, exact cut lengths, FFD bar packing)
- Per-series prices (798 fully receipt-verified; 900 partial), rates, labor — all editable
- Generative quotation layer (Cloudflare Worker proxy; customer quotation + owner brief,
  rate-concealing customer output)
- Saved projects, offline core, unverified-price warnings, print view

## Next milestones
- Usability testing with participating businesses (Aug 2026)
- Series 900 DS / TB supplier prices
- Offcut/remnant inventory tracking (Capstone 2)
