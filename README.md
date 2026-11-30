# Glasync PWA (v8.29)

Offline-first estimation and quotation app for glass and aluminum businesses.
Scope: two-panel aluminum sliding windows and sliding doors.

## What it does
- Deterministic estimation engine: billing by each dimension rounded up to the
  next whole foot, exact cut lengths, first-fit-decreasing packing into 21-ft bars.
- Bill of materials, aluminum cost, break-even (aluminum plus glass), live margin at any offer.
  The price check shows the profit (or loss) at the offer as its big figure; the
  cost-to-quote bar, the discount and the cost breakdown fold under Show details.
- Per-series prices (798 fully receipt-verified; 900 partial, with a warning on
  placeholder prices) and series rates, both editable.
- Sizes in feet, inches or cm. Lines can carry a label and be edited; Edit never
  drops sizes typed in the boxes without asking, and deleting a line asks first.
  A side over 21 ft is refused when it is added (every piece is cut from one 21-ft
  bar); quantities are whole numbers from 1 to 10,000 a line.
- Numbers a job cannot have are refused with the box named, never counted as 0: a
  negative amount, a down payment outside 0-100%, or more than the app's limits.
  A blank glass cost counts as not entered: the price check never says Safe until
  it is in.
- Nothing typed is lost without a question: New estimate, Open and import ask
  first; a unit change converts the sizes Edit put in the boxes; switching series
  asks (Yes / No) before replacing a rate typed for the job. The estimate on screen
  is kept on the phone and comes back by itself if the app is closed before Save.
- Customer quotation built on the device from fixed wording. It never prints the
  rate, the area or any cost figure, and can print the agreed (offered) price.
  Works offline. It can also be sent as a text message through the phone's
  share menu (or copied, where there is none).
- Optional glass and accessories allowance per billable sq ft, used when a job's
  glass cost is left blank.
- Saved projects (saving an opened project updates it; tap one to open it; a
  search box once there are more than 5), backup export and import, print view.
- Leftover aluminum (Prices tab): each job is charged for the whole bars it needs
  (the default), or only for the length it uses when leftover pieces are reused.
  The bars to buy and the quoted price are the same either way.
- The browser is asked to keep the saved jobs. The Backup card shows the last
  backup; with saved jobs and no backup in 7 days, the Projects tab says so.
- Backups also hold a record of problems (time, version, message and where in
  the app) and of each photo reading (what the AI read and what the owner
  confirmed), for checking the app during a trial. The photo itself is not
  kept. The version is shown at the foot of the Prices tab.

## What uses AI (needs a connection and the AI endpoint, `glasync_worker.js`)
- Read sizes from a photo: the AI reads the sizes written on a sketch, list or
  chat screenshot. Rules on the device check the reply and convert units. Nothing
  is added until the owner ticks each line. The AI never computes a figure.
  A photo taken sideways is turned and read again (up to twice). For one frame
  divided into panels the AI describes the grid; the device works out each
  panel's size (stating every assumption), pairs the sliding panels into 2-panel
  lines and lists the other panels as not computed. A frame read sideways (its
  sliding panels one above the other) is turned a quarter turn first, so the
  sizes are the same whichever way the photo was taken. A frame of two panels
  side by side with no type marked (no S) is offered as one unticked line,
  "If 2-panel sliding", at the frame's size; it is added only
  if the owner ticks it. Needs `glasync_worker.js` v6 or
  later (v7 recommended); after a reading with nothing that can be added, the
  app says when the endpoint looks older than v6. The photo is sent to
  Anthropic's AI service; the app says so under the button.
- The owner brief was removed in v8.29, so reading a photo is the AI's only job.
  (The worker still has its owner-brief job; the app no longer calls it.)

## Deploy
Upload `index.html`, `app.js`, `sw.js`, `manifest.json` and the icons to the
GitHub Pages repo. Add `dexie.js` (Dexie 3.2.4, `dist/dexie.js`) to the same
folder so the app's storage library loads without the internet; without it the
app loads the library from unpkg as before. `CACHE_VERSION` in `sw.js` is `glasync-v8.29`; phones pick up
the update the next time the app is opened online. Paste `glasync_worker.js`
into the Cloudflare Worker and keep the `ANTHROPIC_API_KEY` secret set. Then, in
the app, type the worker's address in Prices tab → AI connection → AI endpoint
address (and the access key there too, if you set `APP_KEY` on the worker).

## Not included
- Glass computation, labor costing (v8.29), windows other than two-panel sliding,
  inventory and offcut tracking, payroll, billing and scheduling.

Every change since v7 is listed in `Glasync_App_Change_Log.md`.
