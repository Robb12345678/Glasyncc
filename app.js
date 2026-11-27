/* =====================================================================
   GLASYNC PWA — app.js (v8)
   Deterministic estimation engine + offline persistence (Dexie).
   v8: negotiation check always uses the current quote unless an offer is
   typed; New/Clear and Open reset labor, rate, and any generated document.
   v8.1: bill of materials and warnings show full profile names, not codes.
   v8.2: quantities must be whole numbers of sets (Add refuses fractions;
   the engine refuses to compute a saved project that contains one).
   v8.3: glass & accessories start blank. Until a cost is entered (0 is a
   valid answer) the check never shows SAFE and says glass is left out.
   v8.4: a generated document is withdrawn as soon as anything it shows
   changes, so an out-of-date quotation can never be printed.
   v8.5: sizes are shown exactly as entered (no rounding to one decimal),
   and the AI is sent sizes in the unit on screen instead of feet.
   v8.6: names typed by the user are shown as text, never as page code;
   the document buttons say what to fix when an error is shown; printing
   shows only the document (no app heading, no internal figures).
   v8.7: optional AI access key (Settings), sent with every document request
   so the AI endpoint can refuse anyone who only knows its address.
   v8.8: Export / Import backup of prices, rates, projects and settings
   (the AI key stays on the device). Import checks the whole file first.
   v8.9: the customer quotation is laid out like a shop's own quotation:
   business letterhead, To / Date, work table, total, amount in words,
   payment terms and signature. No bill of materials on it (owner's
   choice); the AI writes only the opening and closing lines.
   v8.10: the opening and closing are the owner's exact words, fixed, so
   every quotation reads the same; the customer quotation no longer calls
   the AI (it also works offline). The AI writes the owner brief only.
   v8.11: Read measurement photo. The AI only reads what is written on a
   photo (sketch, list or chat screenshot); rules on the phone check the
   reply, convert sizes exactly, list anything the engine cannot compute
   without adding it, and the owner confirms the lines before they are
   added. The engine is unchanged.
   v8.12: pre-deployment audit. Photo lines are never ticked for the owner;
   the owner brief table shows each line at its billed size, so the lines
   add up to the quoted total; the cost box says so while glass is not
   entered; AI errors are reported in plain words; photo reading gives up
   after 90 seconds; the unused cut-reduction setting is removed.
   v8.13: professional use. Sizes can be entered, shown and printed in cm;
   lines can carry a label and be edited; the customer quotation can print
   the agreed (offered) price; an optional glass & accessories allowance per
   billable sq ft fills the glass cost when it is left blank; saving an
   opened project updates it; reopening one says if its cost has changed;
   the storage library loads from the app's own folder when it is there.
   v8.14: new look (light, one accent colour, sectioned cards, a price
   summary that stays in view, labor and materials folded away until
   wanted). Presentation only: a headline over the check, a cost bar,
   quick 5% / 10% offer buttons, and the billed area shown on every line.
   No figure, rule or document changes.
   v8.15: smarter photo reading. The AI now also says which way up the
   photo is and, for one frame divided into panels, describes the grid
   (columns, rows, panel types, which written size is which). The rules
   then work out each panel's size, pair sliding panels into 2-panel sets,
   cross-check totals and state every assumption; a sideways photo is read
   again the right way up automatically. The owner still confirms each line.
   v8.16: messages name the screens as they are now (Prices tab -> AI
   connection, Price check, a window or door); "sq ft" and "Total cost" are
   written the same way everywhere. Photo reading: an upside-down photo is
   called that; a frame's unusable or missing sizes are explained on the
   frame's row; a frame whose panels do not fit its columns says what to
   do; with several frames, each sliding line carries its frame's name.
   v8.17: New estimate and Open ask before unsaved work is lost; Edit keeps
   the line in its place until Update is pressed; prices and rates refuse a
   blank or negative entry; built-in prices show the date of their source
   document; the quotation says when the shop's name is blank; Add says what
   is missing; a price that only covers the cost is called break-even.
   v8.18: the size unit last chosen in "Sizes in" is remembered for the next
   time the app is opened; on a phone the quotation preview fits the screen
   (the printed page is unchanged); the home-screen icon uses the app's colours.
   v8.19: saved jobs are protected from being cleared by the browser and the
   last backup is shown; the version is shown; the photo button says where
   photos go; problems and photo readings are recorded into the backup; the
   owner chooses whether leftover aluminum is charged as whole bars (as
   before) or by the length used.
   v8.20: the price check shows the amount kept (or lost) as its big figure,
   with a bar from the cost to the quoted price; saved projects open with a
   tap and show the agreed or quoted price; a drawing of the window or door
   appears while its size is typed (and, if turned on, on the quotation);
   the customer quotation can be sent as a message.
   v8.21: the window drawings added in v8.20 are removed (the one shown while
   a size is typed, and the optional one on the quotation).
   v8.22: in a photo reading with nothing that can be added there is no Add
   button, and a note says why (and when the AI endpoint looks older than
   worker v6); Add's messages appear next to the buttons.
   v8.23: a frame read sideways (its sliding panels one above the other) is
   turned a quarter turn before its sizes are worked out, so every way the
   photo is turned gives the same sizes; a photo is turned automatically up
   to twice, never back to a way already read.
   v8.24: a frame read as one row of two panels side by side, neither marked
   with a type, offers one unticked line, "If this is a 2-panel sliding
   window", at the frame's size: the same line the app makes when both
   panels are marked S. Nothing is added unless the owner ticks it.
   v8.25: Edit never drops sizes typed in the boxes: pressing it again on the
   line being edited changes nothing, and with a change not yet Updated (or a
   new line not yet Added) it asks first, as New and Open do. A side over
   21 ft is refused when it is added, in every unit, because every piece is
   cut from one 21-ft bar; before, it was added and the price check showed
   an error.
   v8.26: from the Nov 26 analysis. A number a job cannot have (a negative
   count or amount, part of a worker, more than the app's limit, a down
   payment outside 0-100%) is refused with the box named, never counted as
   0; blank labor counts as not entered, like glass. New, Open and import
   ask before anything typed is lost, a deleted line asks first, and a unit
   or series change no longer rewrites what was typed (a typed rate is kept
   unless the owner answers Yes). The estimate on screen is kept on the
   phone and comes back by itself after a restart. Saved and imported lines
   get the same checks as Add, with the line named; cm and inches cut alike.
   v7: input sanitization, guarded formatting, fast exact-FFD bar
   packing, quantity caps — hardening against invalid/extreme inputs.
   ===================================================================== */

const APP_VERSION = "v8.26";   // v8.19: shown on screen and in the records kept for the trial; same as the cache name in sw.js
const STOCK = 252; // 21 ft, confirmed (practitioner)
const PARTS = [
  ["HAMBA","Hamba (frame)",4,"HW"],   // 1¾×3 profile for 798, 1¾×4 for 900
  ["DJ","Double Jamb",2,"H"],
  ["DH","Double Head",1,"W"],
  ["DS","Double Sill",1,"W"],
  ["IL","Interlocker",2,"H"],
  ["LS","Lockstile",2,"H"],
  ["TB","Top-Bottom",4,"W2"],         // 2-panel slider: 2 top + 2 bottom at panel width
];
const DEFAULT_SERIES = [
  { id:"798", label:"Series 798", rate:350 },
  { id:"premium", label:"Series 900", rate:395 },  // id kept for DB compatibility
];
// 798: supplier order Jul 28 2026 (DH corrected 715, IL corrected 645;
// totals cross-check to P7,302; TUB 1x3 confirmed as 798 hamba).
// 900: receipts Jun 23-24 2026; DS/TB pending real figures.
const DEFAULT_PRICES_BY_SERIES = {
  "798":     { HAMBA:710,  DJ:492, DH:715,  DS:851,  IL:645, LS:531, TB:490 },
  "premium": { HAMBA:1150, DJ:885, DH:1055, DS:1055, IL:885, LS:912, TB:800 },
};
const VERIFIED_SEED = {
  "798": ["HAMBA","DJ","DH","DS","IL","LS","TB"],
  "premium": ["HAMBA","DJ","DH","IL","LS"],       // DS, TB pending
};
// v8.17: the date of the document each built-in price list comes from (Appendix B:
// Jul 28 supplier order for 798, Jun 23-24 receipts for 900), shown as "Last updated"
// until the owner edits a price. Before, the day the app was first opened was shown.
const PRICE_SOURCE_DATE = { "798":"2026-07-28", "premium":"2026-06-24" };

/* ---------------- persistence ---------------- */
const db = new Dexie("glasync");
db.version(1).stores({
  prices: "[series+code]",
  series: "id",
  projects: "++id, name, saved",
  settings: "key",
});

let sets = [];          // internal storage in feet
let barCost = "whole";     // v8.19: leftover aluminum: "whole" = each job pays for the whole bars it needs (as before), "length" = only the length it uses
let storageProtected = null;   // v8.19: true / false once the browser has answered, null if it cannot be asked
let glassPerSqft = null;   // v8.13: optional glass & accessories allowance, pesos per billable sq ft (null = none)
let currentProject = null; // v8.13: {id, name} of the saved project on screen, or null
let editing = null;   // v8.17: index of the line whose sizes are in the boxes for editing, or null
let savedSig = "";    // v8.17: the estimate as it was last saved, opened or started
let lastEst = null;
let engineWhere = null;   // v8.26: which part of the estimate the error on screen is about
let prices = {};
let seriesList = [];

async function loadAll(){
  if(await db.series.count() === 0){
    await db.series.bulkPut(DEFAULT_SERIES);
    const now = new Date().toISOString().slice(0,10);
    for(const s of DEFAULT_SERIES)
      for(const [code] of PARTS)
        await db.prices.put({series:s.id, code,
          price:(DEFAULT_PRICES_BY_SERIES[s.id]||{})[code]??0, updated:now,
          verified:(VERIFIED_SEED[s.id]||[]).includes(code)});
  }
  // backfill verified flags for DBs seeded before the flag existed
  {
    const all = await db.prices.toArray();
    for(const r of all) if(r.verified===undefined){
      r.verified = (VERIFIED_SEED[r.series]||[]).includes(r.code);
      await db.prices.put(r);
    }
    // seed v3: 798 receipt prices verified + Series 900 label
    const sv = await db.settings.get("seedV");
    if(!sv || (sv.value||0) < 3){
      const d = new Date().toISOString().slice(0,10);
      for(const [code, price] of Object.entries(DEFAULT_PRICES_BY_SERIES["798"]))
        await db.prices.put({series:"798", code, price, updated:d,
          verified: VERIFIED_SEED["798"].includes(code)});
      const prem = await db.series.get("premium");
      if(prem){ prem.label = "Series 900"; await db.series.put(prem); }
      await db.settings.put({key:"seedV", value:3});
    }
    // v8.17: a built-in price the owner never changed gets the date of its source document
    // instead of the day the app was first opened (on a new phone and on one already set up)
    const sv4 = await db.settings.get("seedV");
    if(!sv4 || (sv4.value||0) < 4){
      for(const r of await db.prices.toArray()){
        const src=PRICE_SOURCE_DATE[r.series], def=(DEFAULT_PRICES_BY_SERIES[r.series]||{})[r.code];
        if(src && def!==undefined && r.price===def && r.updated!==src){ r.updated=src; await db.prices.put(r); }
      }
      await db.settings.put({key:"seedV", value:4});
    }
  }
  seriesList = await db.series.toArray();
  const sSel = document.getElementById("seriesSel");
  const pSel = document.getElementById("priceSeriesSel");
  sSel.innerHTML = pSel.innerHTML = seriesList.map(s=>`<option value="${esc(s.id)}">${esc(s.label)}</option>`).join("");   // v8.6 (B)
  sSel.onchange = seriesChanged;
  pSel.onchange = renderPriceTab;
  const aiu = await db.settings.get("aiUrl");
  if(aiu) document.getElementById("aiUrl").value = aiu.value || "";
  const aik = await db.settings.get("aiKey");   // v8.7 (#8)
  if(aik) document.getElementById("aiKey").value = aik.value || "";
  for(const k of BIZ_KEYS){ const r=await db.settings.get(k); if(r && r.value!==undefined && r.value!==null) document.getElementById(k).value=r.value; }   // v8.9
  const bc = await db.settings.get("barCost");   // v8.19
  if(bc && (bc.value==="whole" || bc.value==="length")) barCost=bc.value;
  document.getElementById("barWhole").checked = barCost==="whole"; document.getElementById("barLength").checked = barCost==="length";
  const ga = await db.settings.get("glassRate");   // v8.13
  if(ga && typeof ga.value==="number" && isFinite(ga.value) && ga.value>=0){ glassPerSqft=ga.value; document.getElementById("glassRate").value=ga.value; }
  const lr = await db.settings.get("laborRates");
  if(lr&&lr.value){ skRate.value=lr.value.sk; ssRate.value=lr.value.ss; lbRate.value=lr.value.lb; }
  const un = await db.settings.get("unit");   // v8.18: the size unit the owner last chose
  if(un && ["ft","in","cm"].includes(un.value)) document.getElementById("unitSel").value = un.value;
  await seriesChanged();
  renderPriceTab();
  renderProjects();
  await restoreDraft();   // v8.26 (H4)
}

/* v8.26 (H4): the estimate on screen is kept on the phone as it changes, so it comes back by itself if the
   app is closed before Save, including when the phone closes it in the background (while the camera is
   open for a photo, say). New estimate clears it. A photo reading on screen is not kept. Before, anything
   not saved was lost. */
const DRAFT_IDS = ["projName","custName","seriesSel","rate","unitSel","days","sk","ss","lb","glassCost","offerNum","inLabel","inW","inH","inQ"];
let draftReady = false, draftChain = Promise.resolve();
function saveDraft(){
  if(!draftReady) return;   // not until the draft from last time (if any) has been brought back
  const f={}; for(const id of DRAFT_IDS) f[id]=String(document.getElementById(id).value);
  const d=JSON.parse(JSON.stringify({v:1, sets, f, useOffer:document.getElementById("useOffer").checked, editing, boxFill, project:currentProject, savedSig}));
  draftChain = draftChain.then(()=>db.settings.put({key:"draft", value:d})).catch(()=>{});
  return draftChain;
}
async function restoreDraft(){
  let d=null;
  try{ const row=await db.settings.get("draft"); d=row && row.value; }catch(e){ d=null; }
  draftReady=true;
  if(!d || d.v!==1 || !Array.isArray(d.sets) || !d.f || typeof d.f!=="object") return;
  const sid=d.f.seriesSel;
  if(typeof sid==="string" && seriesList.some(s=>s.id===sid)){ document.getElementById("seriesSel").value=sid; activeSeries=sid; prices=(await activePrices(sid)).map; }
  for(const id of DRAFT_IDS) if(id!=="seriesSel" && typeof d.f[id]==="string") document.getElementById(id).value=d.f[id];
  if(!["ft","in","cm"].includes(document.getElementById("unitSel").value)) document.getElementById("unitSel").value="ft";
  sets=d.sets.filter(s=>s && typeof s==="object").map(s=>{ const o={w:+s.w, h:+s.h, q:+s.q}; if(typeof s.label==="string") o.label=s.label; return o; });
  document.getElementById("useOffer").checked = d.useOffer===true;
  editing = (Number.isInteger(d.editing) && d.editing>=0 && d.editing<sets.length) ? d.editing : null;
  boxFill = (editing!==null && d.boxFill && typeof d.boxFill.w==="string" && typeof d.boxFill.h==="string") ? {w:d.boxFill.w, h:d.boxFill.h} : null;
  currentProject=null; savedSig = typeof d.savedSig==="string" ? d.savedSig : "";
  if(d.project && Number.isInteger(d.project.id)){
    if(await db.projects.get(d.project.id)) currentProject={id:d.project.id, name:String(d.project.name||"")};
    else savedSig="";   // its saved copy is gone, so what is on screen is not saved anywhere
  }
  render();
  if(unsavedWork()) document.getElementById("projNote").textContent="The estimate you were working on is back. It has not been saved yet.";
}

async function activePrices(seriesId){
  const rows = await db.prices.where("series").equals(seriesId).toArray();
  const map = {}; let latest = ""; const unv = [];
  for(const r of rows){ map[r.code]=r.price; if(r.updated>latest) latest=r.updated; if(!r.verified) unv.push(r.code); }
  map.__unverified = unv;
  return {map, latest, unverified: unv};
}

// v8.26 (M3): switching series used to put that series' rate in the box even when the owner had typed a rate
// for this job. Now, when the box holds a rate other than the old series' own, the app asks, Yes or No.
let activeSeries = null;   // the series whose rate the box last followed
async function seriesChanged(){
  const sid = document.getElementById("seriesSel").value;
  const s = seriesList.find(x=>x.id===sid), old = seriesList.find(x=>x.id===activeSeries);
  const typed = String(document.getElementById("rate").value).trim();
  let useNew = true;
  if(s && old && old.id!==s.id && typed!=="" && typed!==String(old.rate) && typed!==String(s.rate))
    useNew = await askYesNo(s.label+"'s rate is \u20b1"+s.rate.toLocaleString("en-US")+" a sq ft. Use it instead of the \u20b1"+typed+" typed for this job?");
  if(useNew) document.getElementById("rate").value = s ? s.rate : 0;
  activeSeries = sid;
  prices = (await activePrices(sid)).map;
  render();
}
// v8.26 (M3): a question answered Yes or No; the phone's own question box only offers OK and Cancel
function askYesNo(text){
  return new Promise(resolve=>{
    const box=document.getElementById("ynBox"), yes=document.getElementById("ynYes"), no=document.getElementById("ynNo");
    document.getElementById("ynText").textContent=text;
    const done=(v)=>{ box.hidden=true; yes.onclick=no.onclick=null; resolve(v); };
    yes.onclick=()=>done(true); no.onclick=()=>done(false);
    box.hidden=false;
  });
}

async function persistSettings(){
  await db.settings.put({key:"aiUrl", value:document.getElementById("aiUrl").value.trim()});
  await db.settings.put({key:"aiKey", value:document.getElementById("aiKey").value.trim()});   // v8.7 (#8)
  {   // v8.26 (C1): a ₱/day rate is kept only when it is one the job can have. A refused one stays on
      // screen with the check naming it, and the last good rate is what the phone keeps; before, a
      // negative rate was kept and came back the next day, and a blank one was kept as ₱0.
    const row=await db.settings.get("laborRates"), keep=Object.assign({sk:1500, ss:1000, lb:500}, row && row.value);
    for(const [k,id] of [["sk","skRate"],["ss","ssRate"],["lb","lbRate"]]){ const b=boxValue(id); if(b.v!==undefined) keep[k]=b.v; }
    await db.settings.put({key:"laborRates", value:keep});
  }
  for(const k of BIZ_KEYS){   // v8.9: quotation details
    const v=document.getElementById(k).value;
    if(k==="downPct"){ const x=downPctValue(); if(x!==null) await db.settings.put({key:k, value:x}); continue; }   // v8.26 (M1): only 0-100
    await db.settings.put({key:k, value:String(v).trim()});
  }
  {   // v8.13: glass & accessories allowance (blank = none)
      // v8.26 (L4): a refused allowance (negative, or over ₱1,000,000) is not kept; setGlassRate() says so
    const g=String(document.getElementById("glassRate").value).trim();
    if(g===""){ glassPerSqft=null; await db.settings.put({key:"glassRate", value:null}); }
    else if(isFinite(+g) && +g>=0 && +g<=1e6){ glassPerSqft=+g; await db.settings.put({key:"glassRate", value:glassPerSqft}); }
  }
  checkDocFresh();   // v8.9: a quotation on screen must show the current details
}
// v8.26 (M1): the down payment must be 0 to 100%. Anything else is refused and the old value put back;
// before, -10 or a blank printed "Full payment upon completion" on the quotation, and 150 "Full payment
// upon acceptance", while the box went on showing what was typed.
async function setDownPct(){
  if(downPctValue()===null){
    const r=await db.settings.get("downPct");
    alert("Type a down payment from 0 to 100%. The old value was kept.");
    document.getElementById("downPct").value = (r && typeof r.value==="number" && r.value>=0 && r.value<=100) ? r.value : 50;
    return;
  }
  await persistSettings();
}
// v8.26 (L4): the glass & accessories allowance must be ₱0 to ₱1,000,000 per sq ft, or blank for none.
// Anything else is refused and the old allowance put back; before, a negative one was quietly taken as none.
async function setGlassRate(){
  const el=document.getElementById("glassRate"), t=String(el.value).trim(), x=+t;
  if(t!=="" && !(isFinite(x) && x>=0 && x<=1e6)){
    alert("Type an allowance from \u20b10 to \u20b11,000,000 per sq ft, or leave it blank for none. The old allowance was kept.");
    el.value = glassPerSqft===null ? "" : glassPerSqft;
    return;
  }
  await persistSettings(); render();
}
// v8.19: how leftover aluminum is charged, set once in Prices (kept on this phone, and in backups)
async function setBarCost(v){
  barCost = v==="length" ? "length" : "whole";
  document.getElementById("barWhole").checked = barCost==="whole"; document.getElementById("barLength").checked = barCost==="length";
  await db.settings.put({key:"barCost", value:barCost});
  render();
}

/* ---------------- quotation details (v8.9) ---------------- */
// Shown on every customer quotation; set once in Prices -> Quotation Details.
const BIZ_KEYS = ["bizName","bizLine","bizContact","signName","signTitle","downPct"];
// v8.26 (M1): the down payment in the box when it is 0 to 100%, else null (it is then never printed)
function downPctValue(){ const t=String(document.getElementById("downPct").value).trim(), x=+t; return (t!=="" && isFinite(x) && x>=0 && x<=100) ? x : null; }
function pesos(n){ return "PHP "+(Math.round(n*100)/100).toLocaleString("en-US",{minimumFractionDigits:2, maximumFractionDigits:2}); }
const ONES=["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
const TENS=["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
function words(n){
  if(n<20) return ONES[n];
  if(n<100) return TENS[Math.floor(n/10)]+(n%10 ? "-"+ONES[n%10] : "");
  if(n<1000) return ONES[Math.floor(n/100)]+" Hundred"+(n%100 ? " "+words(n%100) : "");
  for(const [v,name] of [[1e9,"Billion"],[1e6,"Million"],[1e3,"Thousand"]])
    if(n>=v) return words(Math.floor(n/v))+" "+name+(n%v ? " "+words(n%v) : "");
}
function pesoWords(n){
  const c=Math.round(n*100), p=Math.floor(c/100), cv=c%100;
  let t=(p ? words(p) : "Zero")+(p===1 ? " Peso" : " Pesos");
  if(cv) t+=" and "+words(cv)+(cv===1 ? " Centavo" : " Centavos");
  return t+".";
}
function longDate(d){ return d.toLocaleDateString("en-US",{month:"long", day:"numeric", year:"numeric"}); }

/* ---------------- engine ---------------- */
// v8.6 (B): anything typed by the user (or stored) is shown as plain text.
function esc(t){ return String(t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"); }
function fmt(n){ return isFinite(n) ? "₱"+Math.round(n).toLocaleString() : "—"; }
function num(v, max){ const x=+v; return (isFinite(x)&&x>=0) ? Math.min(x, max||1e9) : 0; }
// v8.26 (C1, M5, L4): the boxes the price check reads as they are typed. A number the job cannot have
// is refused: a negative count or amount, part of a worker, or more than the app's limit. The check
// names the box and gives no verdict until it is corrected, and the box is outlined in red. Before,
// such a number was counted as 0 (or cut to the limit) without a word, so a minus sign in the labor
// could turn a loss into "Safe to accept". A blank labor box counts as not entered, like a blank glass
// cost: the check never says Safe until it is filled in.
const BOX_RULES = {
  rate:     {name:"Rate \u20b1 / sq ft",          max:1e7,  peso:true},
  days:     {name:"Days on the job",              max:1e4},
  sk:       {name:"Skilled workers",              max:1e3,  whole:true},
  ss:       {name:"Semi-skilled workers",         max:1e3,  whole:true},
  lb:       {name:"Laborers",                     max:1e3,  whole:true},
  skRate:   {name:"Skilled \u20b1 / day",          max:1e6,  peso:true},
  ssRate:   {name:"Semi-skilled \u20b1 / day",     max:1e6,  peso:true},
  lbRate:   {name:"Laborer \u20b1 / day",          max:1e6,  peso:true},
  glassCost:{name:"Glass & accessories cost",     max:1e9,  peso:true},
  offerNum: {name:"Customer's offer",             max:1e12, peso:true},
};
const LABOR_IDS = ["days","sk","ss","lb","skRate","ssRate","lbRate"];
// {v}: a number the job can have; {blank}: nothing typed; {bad}: why the number is refused
function boxValue(id){
  const r=BOX_RULES[id], t=String(document.getElementById(id).value).trim();
  if(t==="") return {blank:true};
  const x=+t;
  if(!isFinite(x)) return {bad:r.name+" must be a number."};
  if(x<0) return {bad:r.name+" cannot be negative (it says "+t+")."};
  if(r.whole && !Number.isInteger(x)) return {bad:r.name+" must be a whole number (it says "+t+")."};
  if(x>r.max) return {bad:r.name+" can be at most "+(r.peso ? "\u20b1" : "")+r.max.toLocaleString("en-US")+" (it says "+t+")."};
  return {v:x};
}
// what a box holds, for saving: a blank box as null, anything else as the number typed (even a refused one)
function boxRaw(id){ const t=String(document.getElementById(id).value).trim(); return t==="" ? null : +t; }
function boxError(message, where){ const e=new Error(message); e.where=where; return e; }
// v8.26 (M4): what Add would refuse in a line, or null
function lineProblem(s){
  if(!(typeof s.w==="number" && isFinite(s.w) && s.w>0 && typeof s.h==="number" && isFinite(s.h) && s.h>0)) return "a width and a height above 0 are needed.";
  if(exactIn(s.w)>STOCK || exactIn(s.h)>STOCK) return "a side is longer than 21 ft (it is "+dimNum(s.w)+" \u00d7 "+dimNum(s.h)+" "+unit()+"), and every piece is cut from one 21-ft stock bar.";
  if(s.q>10000) return "it has "+s.q.toLocaleString("en-US")+" sets, and a line can have at most 10,000. Split it into several lines.";
  return null;
}
// v8.26: the parts of the cost not entered yet, for "Cost before labor and glass" and the like
function missingWords(e, or){ const p=[]; if(e.laborMissing) p.push("labor"); if(e.glassMissing) p.push("glass"); return p.join(or ? " or " : " and "); }
function ceilFt(inches){ return Math.ceil((inches - 1e-6)/12); }  // billing rule
// v8.26 (L6): a size in inches for cutting and for the 21-ft test, to a millionth of an inch. A size typed
// in cm reaches the engine with a rounding error far smaller than a saw can cut (33.02 cm became
// 13.000000000000002 in), and in an exact fit that error cost a bar: the same window needed one more bar
// typed in cm than in inches, and exactly 21 ft typed as 640.08 cm was refused. Billing is unchanged; it
// already allows for this (ceilFt).
function exactIn(ft){ return Math.round(ft*12*1e6)/1e6; }

function partName(code, name, seriesId){
  if(code!=="HAMBA") return name;
  return seriesId==="798" ? "Hamba 1\u00be\u00d73 (frame)" : "Hamba 1\u00be\u00d74 (frame)";
}
// v8.1: full profile name for a code, for the currently selected series
function fullName(code){
  const p = PARTS.find(x=>x[0]===code);
  return partName(code, p ? p[1] : code, document.getElementById("seriesSel").value);
}

function barsNeeded(cuts){
  // Exact first-fit-decreasing, batched per bar for identical lengths.
  // Verified equivalent to per-piece FFD (canonical scenario + 300 random
  // cases) while handling very large projects without freezing.
  if(cuts.length > 500000) throw new Error("Project too large to compute in one estimate — split it into smaller batches.");
  const counts = new Map();
  for(const c of cuts){
    if(c > STOCK) throw new Error("A required cut ("+(c/12).toFixed(1)+" ft) exceeds the 21-ft stock bar. Check dimensions and the unit setting.");
    counts.set(c, (counts.get(c)||0)+1);
  }
  const lens = [...counts.keys()].sort((a,b)=>b-a);
  const bars=[];
  for(const len of lens){
    let cnt = counts.get(len);
    for(let i=0;i<bars.length && cnt>0;i++){
      const k = Math.min(cnt, Math.floor(bars[i]/len));
      if(k>0){ bars[i]-=k*len; cnt-=k; }
    }
    if(cnt>0){
      const per = Math.floor(STOCK/len);
      const full = Math.floor(cnt/per), rem = cnt - full*per;
      for(let j=0;j<full;j++) bars.push(STOCK-per*len);
      if(rem) bars.push(STOCK-rem*len);
    }
  }
  return bars.length;
}

function compute(){
  // Estimation uses EXACT dimensions per confirmed practice (the shop-floor
  // cutting reduction is never applied here).
  // v8.2 (#3): every line must be a whole number of sets. addSet() already
  // refuses fractions; this guards projects saved before that check existed.
  sets.forEach((s,i)=>{
    if(!(Number.isInteger(s.q) && s.q>=1))
      throw boxError("Line "+(i+1)+" has a quantity of "+s.q+". Quantities must be whole numbers of sets \u2014 delete that line and add it again.", "sizes");
    // v8.26 (M4): every line is checked as Add checks it, with the line named, so a line saved by an older
    // version, or brought in by a backup, is never priced and never blanks the estimate without saying which
    const p=lineProblem(s);
    if(p) throw boxError("Line "+(i+1)+(s.label ? " ("+s.label+")" : "")+": "+p+" Edit or delete that line.", "sizes");
  });
  // v8.26 (C1, M5, L4): the rate, the labor and the glass cost are read through boxValue(), so a
  // number the job cannot have stops the check with the box named instead of counting as 0
  const R=boxValue("rate");
  if(R.bad) throw boxError(R.bad, "rate");
  if(R.blank) throw boxError("Type the rate per sq ft for this job (Rate \u20b1 / sq ft).", "rate");
  const rate=R.v;
  const lab={}, laborMissing=[];
  for(const id of LABOR_IDS){
    const b=boxValue(id);
    if(b.bad) throw boxError(b.bad, "labor");
    if(b.blank) laborMissing.push(BOX_RULES[id].name); else lab[id]=b.v;
  }
  const G=boxValue("glassCost");
  if(G.bad) throw boxError(G.bad, "glass");
  const allCuts={}; let area=0;
  for(const s of sets){
    const hI=exactIn(s.h), wI=exactIn(s.w);   // v8.26 (L6): cut lengths in exact inches
    // BILLING uses ceiled feet (42in bills as 4ft); CUTS use raw inches.
    area += ceilFt(s.w*12)*ceilFt(s.h*12)*s.q;
    for(const [code,,pcs,basis] of PARTS){
      const arr = allCuts[code] ??= [];
      for(let n=0;n<s.q;n++){
        if(basis==="HW"){ arr.push(hI,hI,wI,wI); }
        else if(basis==="W2"){ const d=wI/2; for(let k=0;k<pcs;k++) arr.push(d); }
        else { const d=(basis==="H"?hI:wI); for(let k=0;k<pcs;k++) arr.push(d); }
      }
    }
  }
  let matCost=0; const bom=[];
  for(const [code,name] of PARTS){
    const cuts=allCuts[code]||[];
    const bars=cuts.length? barsNeeded(cuts):0;
    // v8.19: with leftovers reused, a job pays only for the length it cuts; the bars to buy stay whole bars
    const charged = barCost==="length" ? cuts.reduce((t,c)=>t+c,0)/STOCK : bars;
    // v8.26 (M4): a missing price is refused with the profile named; before, it was counted as ₱0
    const pr=prices[code];
    if(!(typeof pr==="number" && isFinite(pr) && pr>=0 && pr<=1e8)) throw boxError("There is no usable price for "+fullName(code)+" in this series. Type it in the Prices tab.", "series");
    const cost=charged*pr;
    matCost+=cost;
    bom.push({code,name,cuts:cuts.length,bars,cost});
  }
  const labor = laborMissing.length ? 0 : lab.days*(lab.sk*lab.skRate+lab.ss*lab.ssRate+lab.lb*lab.lbRate);
  // v8.13: a typed glass cost always wins; left blank, the owner's allowance per
  // billable sq ft (if one is set in Prices) supplies it; with neither it is missing.
  const typed=!G.blank, auto=!typed && glassPerSqft!==null;
  const glass = auto ? Math.round(glassPerSqft*area*100)/100 : (typed ? G.v : 0);
  return {area, quote:area*rate, rate, bom, matCost, labor, glass, total:matCost+labor+glass,
          laborMissing: laborMissing.length ? laborMissing : null, laborBoxes: lab,   // v8.26 (C1)
          unverified:[...(prices.__unverified||[])].filter(c=>(allCuts[c]||[]).length),
          glassMissing: !typed && !auto,   // v8.3 (#4)
          ...(barCost==="length" ? {byLength:true} : {}),   // v8.19
          ...(auto ? {glassAuto:glassPerSqft} : {})};
}

/* ---------------- estimate tab UI ---------------- */
function unit(){ return document.getElementById("unitSel").value; }
// v8.13: cm added (1 ft = 30.48 cm exactly). Feet and inches are computed exactly as before.
function toFeet(v){ const u=unit(); return u==="in" ? v/12 : u==="cm" ? v/30.48 : v; }
function disp(vFt){ const u=unit(); return u==="in" ? vFt*12 : u==="cm" ? vFt*30.48 : vFt; }
// v8.5 (C): a size in the unit on screen, exactly as entered (up to 4 decimal
// places, trailing zeros dropped) — 42.75 stays 42.75 instead of 42.8.
function dimNum(vFt){ return +(+disp(vFt)).toFixed(4); }

function addSet(){
  let w=toFeet(+inW.value), h=toFeet(+inH.value); const q=+inQ.value;
  // v8.26 (H2): a size left as Edit showed it keeps its exact saved value; the box shows it to 4 decimals,
  // so Update used to change, say, 100 cm edited in inches by a few millionths of a foot
  if(editing!==null && sets[editing]){ const s=sets[editing]; if(+inW.value===dimNum(s.w)) w=s.w; if(+inH.value===dimNum(s.h)) h=s.h; }
  // v8.17: say what is missing instead of doing nothing
  if(!(w>0&&h>0)){
    alert("Type a "+[!(w>0) && "width", !(h>0) && "height"].filter(Boolean).join(" and a ")+" greater than 0, then press "+(editing===null ? "Add" : "Update")+".");
    return;
  }
  // v8.25: every piece is cut from one 21-ft (252-in) bar, and the frame takes the full width and
  // the full height, so a longer side cannot be made. It is refused here, in every unit, before
  // anything is asked; before, it was added and the price check showed "exceeds the 21-ft stock bar".
  // The test is the engine's own (barsNeeded), so whatever is added can be computed.
  if(exactIn(w)>STOCK || exactIn(h)>STOCK){   // v8.26 (L6): exact inches, so 640.08 cm (21 ft) is accepted
    alert("A side can be at most 21 ft (252 in, about 640 cm): every piece is cut from one 21-ft stock bar. Check the "+[exactIn(w)>STOCK && "width", exactIn(h)>STOCK && "height"].filter(Boolean).join(" and the ")+" and the unit ("+({ft:"feet","in":"inches",cm:"cm"})[unit()]+").");
    return;
  }
  // v8.2 (#3): a set is one whole window or door; a fraction cannot be cut.
  // Nothing is rounded: the line is refused and the typed values are kept.
  if(!(Number.isInteger(q) && q>=1)){ alert("Quantity must be a whole number of sets (1, 2, 3 \u2026)."); return; }
  if(q>10000){ alert("Maximum 10,000 sets per line item — split larger orders into multiple lines."); return; }
  if(unit()==="ft" && (w>15||h>15) &&
     !confirm("That dimension is over 15 ft — did you mean INCHES? Press OK to add it as feet anyway.")){
    return;
  }
  const label=String(inLabel.value).trim().slice(0,60);   // v8.13: optional label, printed on the quotation
  const line = label ? {w,h,q,label} : {w,h,q};
  if(editing!==null && sets[editing]) sets[editing]=line; else sets.push(line);   // v8.17: Update replaces the line in its place
  editing=null;
  inW.value=inH.value=""; inQ.value=1; inLabel.value=""; render();
}
function delSet(i){
  const s=sets[i]; if(!s) return;
  // v8.26 (H5): the delete button asks first, the same as deleting a saved project; before, one tap removed
  // the line, and the delete button sits next to the edit button
  if(!confirm("Delete "+(s.label ? "\u201c"+s.label+"\u201d" : "item "+(i+1))+" ("+dimNum(s.w)+" \u00d7 "+dimNum(s.h)+" "+unit()+", "+s.q+(s.q===1 ? " set" : " sets")+")?")) return;
  // v8.17: deleting the line being edited ends the edit; deleting one above it keeps the edit on the right line
  if(editing!==null){ if(i===editing){ editing=null; inW.value=inH.value=""; inQ.value=1; inLabel.value=""; } else if(i<editing) editing--; }
  sets.splice(i,1); render();
}
// v8.13: edit = the line's sizes go into the boxes (in the unit on screen).
// v8.17: the line stays in its place, marked "editing", until Update is pressed;
// before, it was taken off the list, and saving in between lost it.
// v8.25: the boxes are never overwritten without asking. Edit on the line already being edited
// changes nothing (before, it put the saved sizes back over what had been typed). With sizes in
// the boxes that are not saved yet (a change not Updated, or a new line not Added) it asks first,
// as New estimate and Open do.
function boxesUnsaved(){
  const v=(el)=>String(el.value).trim(), n=(x)=>x==="" ? NaN : +x;
  if(editing!==null && sets[editing]){
    const s=sets[editing];
    return n(v(inW))!==dimNum(s.w) || n(v(inH))!==dimNum(s.h) || n(v(inQ))!==s.q || v(inLabel)!==String(s.label||"").trim();
  }
  return v(inW)!=="" || v(inH)!=="" || v(inLabel)!=="";
}
function editSet(i){
  const s=sets[i]; if(!s) return;
  if(editing===i) return;
  if(boxesUnsaved() && !confirm("Drop "+(editing!==null ? "the change to "+editLabel()+", which has not been updated," : "the sizes typed in the boxes, which have not been added,")
      +" and edit "+(s.label ? "“"+s.label+"”" : "item "+(i+1))+"? Press Cancel to go back and press "+(editing!==null ? "Update" : "Add")+" first.")) return;
  inW.value=dimNum(s.w); inH.value=dimNum(s.h); inQ.value=s.q; inLabel.value=s.label||"";
  editing=i; boxFill={w:String(inW.value), h:String(inH.value)}; render();   // v8.26 (H2)
}
// v8.26 (H2): Edit puts a line's sizes in the boxes in the unit on screen. If the unit is changed before
// Update, a size still exactly as Edit put it is converted to the new unit; a size the owner typed is left
// as typed (the unit is being chosen for it). Before, the numbers stayed, so Update turned 12 x 14 in into
// 12 x 14 ft.
let boxFill = null;   // {w, h}: the sizes Edit put in the boxes, as text, or null
function unitChanged(){
  if(editing!==null && boxFill && sets[editing]){
    const s=sets[editing];
    if(String(inW.value)===boxFill.w){ inW.value=dimNum(s.w); boxFill.w=String(inW.value); }
    if(String(inH.value)===boxFill.h){ inH.value=dimNum(s.h); boxFill.h=String(inH.value); }
  }
  render();
}
function cancelEdit(){ editing=null; inW.value=inH.value=""; inQ.value=1; inLabel.value=""; render(); }
function editLabel(){ const s=sets[editing]; return s && s.label ? "\u201c"+s.label+"\u201d" : "item "+(editing+1); }

function render(){
  if(editing===null) boxFill=null;   // v8.26 (H2)
  const u=unit();
  document.getElementById("thW").textContent="W ("+u+")";
  document.getElementById("thH").textContent="H ("+u+")";
  const tb=setsTable.tBodies[0]; tb.innerHTML="";
  sets.forEach((s,i)=>{
    // v8.14: every line is headed by its label (or its number) and its billed area
    tb.insertRow().innerHTML=`<td colspan="4" class="pread"><b>${s.label ? esc(s.label) : "Item "+(i+1)}</b><span class="billed">billed as ${(ceilFt(s.w*12)*ceilFt(s.h*12)*s.q).toLocaleString()} sq ft</span>${i===editing ? '<span class="editing">editing</span>' : ""}</td>`;
    tb.insertRow().innerHTML=`<td>${dimNum(s.w)}</td><td>${dimNum(s.h)}</td><td>${s.q}</td>
      <td><button class="edit" onclick="editSet(${i})">✎</button><button class="del" onclick="delSet(${i})">✕</button></td>`;
  });
  // v8.17: while a line is being edited, the button says Update and a note says which line
  document.getElementById("addBtn").textContent = editing===null ? "Add" : "Update";
  document.getElementById("editHint").hidden = editing===null;
  document.getElementById("editNo").textContent = editing===null ? "" : editLabel();
  let engineError = null; engineWhere = null;
  try { lastEst = sets.length? compute():null; }
  catch(e){ lastEst = null; engineError = e.message; engineWhere = e.where || "sizes"; }
  const bt=bomTable.tBodies[0]; bt.innerHTML="";
  if(lastEst){
    kArea.textContent=lastEst.area.toLocaleString()+" sq ft";
    kQuote.textContent=fmt(lastEst.quote);
    kCost.textContent=fmt(lastEst.total);
    document.getElementById("kCostLabel").textContent = missingWords(lastEst) ? "Cost before "+missingWords(lastEst) : "Total cost";   // v8.12, v8.26
    const sidNow = document.getElementById("seriesSel").value;
    for(const r of lastEst.bom){
      bt.insertRow().innerHTML=`<td>${partName(r.code, r.name, sidNow)}</td><td class="r">${r.cuts}</td>
        <td class="r"><b>${r.bars}</b></td><td class="r">${fmt(r.cost)}</td>`;
    }
    const tr=bt.insertRow();
    tr.innerHTML=`<td colspan="3"><b>Materials</b> · Labor ${lastEst.laborMissing ? "not entered" : fmt(lastEst.labor)} · Glass/acc. ${lastEst.glassMissing ? "not entered" : fmt(lastEst.glass)+(lastEst.glassAuto!==undefined ? " (allowance)" : "")}</td>
      <td class="r"><b>${fmt(lastEst.matCost)}</b></td>`;
    if(lastEst.byLength){   // v8.19
      const nr=bt.insertRow();
      nr.innerHTML=`<td colspan="4" class="hint" style="font-size:12px;">Charged by the length used (leftover pieces are reused). The bars are what to buy.</td>`;
    }
    if(lastEst.unverified.length){
      const wr=bt.insertRow();
      wr.innerHTML=`<td colspan="4" style="color:var(--bad); font-size:12px;">⚠ Placeholder prices (unverified): ${lastEst.unverified.map(fullName).join(", ")} — edit in Prices tab when real figures arrive.</td>`;
    }
  } else {
    kArea.textContent=kQuote.textContent=kCost.textContent="—";
    document.getElementById("kCostLabel").textContent="Total cost";
  }
  // v8.13: say where an automatic glass figure comes from; any change ends the "when saved" note
  document.getElementById("glassNote").textContent = (lastEst && lastEst.glassAuto!==undefined)
    ? "Using your allowance: "+fmt(lastEst.glassAuto)+" \u00d7 "+lastEst.area.toLocaleString()+" sq ft = "+fmt(lastEst.glass)+". Type a cost above to override it for this job." : "";
  document.getElementById("projNote").textContent="";
  renderMargin(engineError);
  checkDocFresh();   // v8.4 (A)
  renderLook();      // v8.14
  saveDraft();       // v8.26 (H4)
}

/* ---------------- look (v8.14): presentation only, no figures of its own ---------------- */
// A headline over the check, one-line summaries for the folded cards, and a bar
// showing where the cost goes. Everything is read from the estimate already computed.
function renderLook(){
  markBoxes();   // v8.26
  const e=lastEst, cls=marginBox.className.replace("margin-box","").trim(), op = e ? offerProblem() : null;
  let state="safe", head="Safe to accept";
  if(!sets.length){ state="idle"; head="Add a window or door to start"; }
  else if(!e){ state="unsafe"; head=({labor:"Check the labor", rate:"Check the rate", glass:"Check the glass cost", series:"Check the prices"})[engineWhere] || "Check the sizes"; }   // v8.26
  else if(op){ state="unsafe"; head="Check the offer"; }   // v8.26 (M5)
  else if(cls==="warn"){ state="warn"; head = e.laborMissing ? "Add the "+(e.glassMissing ? "labor and glass cost" : "labor")+" to finish the check" : "Add the glass cost to finish the check"; }
  else if(cls==="unsafe"){ state="unsafe"; head = Math.round(currentOffer()-e.total)===0 ? "At break-even" : "Below break-even"; }   // v8.17
  // v8.20: under the headline, the amount kept (or lost) at the offer in force is the big figure, and a bar
  // runs from the total cost to the quoted price with the offer marked on it. One short line follows only
  // when there is more to say: the discount, or that any glass cost turns a break-even price into a loss.
  // All from the same figures as the full check, which stays in #marginBox and is shown instead
  // whenever there is no estimate to summarise.
  let detail="", fig="";
  if(e && !op){
    const o=currentOffer(), m=o-e.total, pct=o ? (m/o*100) : 0, disc=Math.max(e.quote-o,0), even=Math.round(m)===0;
    const bg = missingWords(e) ? " before "+missingWords(e) : "";
    fig = even ? "\u20b10<small>no margin"+bg+"</small>"
        : m>0 ? fmt(m)+"<small>kept"+bg+" \u00b7 "+pct.toFixed(1)+"%</small>"
              : "\u2212"+fmt(-m)+"<small>loss"+bg+"</small>";
    detail = [offerTyped() && disc>0 ? fmt(disc)+" ("+(disc/e.quote*100).toFixed(1)+"%) off the quoted price." : "",
              even && missingWords(e) ? "Any "+missingWords(e, true)+" cost makes it a loss." : ""].filter(Boolean).join(" ");
    const lo=e.total, hi=e.quote, p = hi>lo ? Math.max(0, Math.min(1, (o-lo)/(hi-lo))) : (o>=lo ? 1 : 0), at=(p*100).toFixed(1);
    document.getElementById("vTrack").innerHTML=`<div class="fill" style="width:${at}%"></div><div class="mark" style="left:${at}%"></div>`;
    document.getElementById("vLo").textContent="Cost"+bg+" "+fmt(lo);
    document.getElementById("vHi").textContent="Quoted "+fmt(hi);
  }
  document.getElementById("verdictFig").innerHTML=fig;
  document.getElementById("verdictFig").hidden = document.getElementById("vRange").hidden = !(e && !op);
  document.getElementById("verdict").className="verdict "+state+(e && !op ? " has-fig" : "")+(detail ? " has-detail" : "");
  document.getElementById("verdictHead").textContent=head;
  document.getElementById("verdictDetail").textContent=detail;
  document.getElementById("noLines").hidden = sets.length>0;
  document.getElementById("costWrap").hidden = !e;
  if(e){
    const g = e.glassMissing ? 0 : e.glass, l = e.laborMissing ? 0 : e.labor;
    const seg=(id,v)=> v>0 ? `<div id="${id}" style="flex:${v}"></div>` : "";
    document.getElementById("costBar").innerHTML = seg("barMat",e.matCost)+seg("barLab",l)+seg("barGls",g);
    document.getElementById("costLegend").textContent = "Aluminum "+fmt(e.matCost)+" \u00b7 Labor "+(e.laborMissing ? "not entered" : fmt(e.labor))+" \u00b7 Glass & accessories "+(e.glassMissing ? "not entered" : fmt(e.glass));
    if(e.laborMissing) document.getElementById("laborSum").textContent = "Not entered: "+e.laborMissing.join(", ");   // v8.26
    else {
      const L=e.laborBoxes, workers=L.sk+L.ss+L.lb, d=L.days;
      document.getElementById("laborSum").textContent = fmt(e.labor)+" \u00b7 "+d+(d===1 ? " day" : " days")+" \u00b7 "+workers+(workers===1 ? " worker" : " workers");
    }
    const bars=e.bom.reduce((t,r)=>t+r.bars,0);
    document.getElementById("bomSum").textContent = bars.toLocaleString()+(bars===1 ? " bar" : " bars")+" \u00b7 "+fmt(e.matCost)+(e.unverified.length ? " \u00b7 \u26a0 placeholder prices" : "");
  } else {
    document.getElementById("laborSum").textContent="\u2014";
    document.getElementById("bomSum").textContent="\u2014";
  }
}
// Quick offers: the quoted price itself (empties the box), or the quote less 5% / 10%.
// Exactly the same as typing that figure into the offer box.
function quickOffer(pct){
  if(!lastEst) return;
  offerNum.value = pct===null ? "" : String(Math.round(lastEst.quote*(100-pct)/100));
  renderMargin(); checkDocFresh(); renderLook();
}

// v8 (#1): the offer field holds only what the owner types. When it is empty,
// the check uses the CURRENT quoted price, so it can never run on a stale figure.
function offerTyped(){ return String(offerNum.value).trim()!==""; }
// v8.26 (M5): a refused offer (negative, or over the limit) is named in the check; before, it counted as ₱0
function offerProblem(){ return boxValue("offerNum").bad || null; }
function currentOffer(){ if(!offerTyped()) return Math.round(lastEst.quote); const b=boxValue("offerNum"); return b.bad ? NaN : b.v; }
// v8.26: outline in red every box holding a number the job cannot have
function markBoxes(){ for(const id of Object.keys(BOX_RULES)){ const el=document.getElementById(id); if(el && el.classList) el.classList.toggle("bad", !!boxValue(id).bad); } }
// v8.3 (#4): glass & accessories count as entered only when the owner types a
// cost (0 is a valid answer). Blank, or anything that is not a number of 0 or
// more, means "not entered yet".
// v8.13: the price to print on the customer quotation when the owner has ticked
// "print this offer as the agreed price" and typed an offer above 0; otherwise null.
function agreedPrice(){
  const c=document.getElementById("useOffer");
  if(!(c && c.checked && offerTyped())) return null;
  const b=boxValue("offerNum"); if(b.bad) return null;   // v8.26: a refused offer is never printed
  const o=Math.round(b.v*100)/100;
  return o>0 ? o : null;
}
// v8.26: the check itself reads the glass box through boxValue(); a refused number (negative, or over the
// limit) is not "entered" here, and the check names it instead of treating it as not entered
function glassEntered(){ const b=boxValue("glassCost"); return !b.blank && !b.bad; }

function renderMargin(engineError){
  const box=marginBox;
  if(engineError){ box.className="margin-box unsafe"; box.textContent="⚠ "+engineError; return; }
  if(!lastEst){ box.className="margin-box safe"; box.textContent="Add line items first."; return; }
  const op=offerProblem();   // v8.26 (M5)
  if(op){ box.className="margin-box unsafe"; box.textContent="\u26a0 "+op; return; }
  const typed=offerTyped(), o=currentOffer(), m=o-lastEst.total, pct=o?(m/o*100):0;
  const disc=lastEst.quote-o;
  const even=Math.round(m)===0;   // v8.17: the margin rounds to ₱0 — break-even, neither a margin nor a loss
  const at = typed ? `At <b>${fmt(o)}</b> (discount ${fmt(Math.max(disc,0))})`
                   : `At the quoted price <b>${fmt(o)}</b> (no discount)`;
  // v8.3 (#4): without a glass & accessories cost the verdict is incomplete, so
  // it is never shown as SAFE. A loss stays a loss (glass can only add cost).
  // v8.26 (C1): labor not entered is handled like glass not entered; the glass-only wording is unchanged
  if(lastEst.glassMissing || lastEst.laborMissing){
    const lm=lastEst.laborMissing, gm=lastEst.glassMissing, names=lm ? esc(lm.join(", ")) : "";
    const long = lm && gm ? "labor and glass &amp; accessories" : lm ? "labor" : "glass &amp; accessories";
    const enter = lm && gm ? `Fill in ${names} under Labor, and enter the glass &amp; accessories cost, to complete the check.`
                : lm ? `Fill in ${names} under Labor to complete the check.` : "Enter their cost above to complete the check.";
    if(even){
      box.className="margin-box unsafe";
      box.innerHTML=`✘ AT BREAK-EVEN BEFORE ${missingWords(lastEst).toUpperCase()} — ${at}, the price only covers the cost before ${long}, so any ${missingWords(lastEst, true)} cost makes it a loss.`;
    } else if(m>0){
      box.className="margin-box warn";
      box.innerHTML=`⚠ ${long.toUpperCase().replace("&AMP;","&amp;")} NOT ENTERED — ${at}, the margin before ${long} is <b>${fmt(m)}</b> (${pct.toFixed(1)}%). ${enter}`;
    } else {
      box.className="margin-box unsafe";
      box.innerHTML=`✘ BELOW BREAK-EVEN — ${at}, the loss is at least <b>${fmt(-m)}</b> (${long} not entered yet).`;
    }
    return;
  }
  if(even){
    box.className="margin-box unsafe";
    box.innerHTML=`✘ AT BREAK-EVEN — ${at}, there is no margin: the price only covers the cost.`;
  } else if(m>0){
    box.className="margin-box safe";
    box.innerHTML=`✔ SAFE — ${at}, margin <b>${fmt(m)}</b> (${pct.toFixed(1)}%).`;
  } else {
    box.className="margin-box unsafe";
    box.innerHTML=`✘ BELOW BREAK-EVEN — ${at}, the loss is <b>${fmt(-m)}</b>.`;
  }
}

// v8 (#2): New/Clear resets everything that belongs to one estimate.
// Kept on purpose (business setup): series, unit, labor ₱/day rates, prices, settings.
const LABOR_DEFAULTS = {days:1, sk:1, ss:1, lb:1};   // same defaults as index.html
function resetDocument(){
  docState=null;   // v8.4 (A)
  document.getElementById("quoteOut").hidden=true;
  document.getElementById("quoteProse").textContent="";
  document.getElementById("quoteTable").innerHTML="";
  document.getElementById("genStatus").textContent="";
  document.getElementById("shareBtn").hidden=true;   // v8.20
}
// v8.4 (A): the document on screen is tied to the exact data it was made from.
// If any of that data changes (lines, rate, series, unit, labor, glass, offer,
// prices, project name), the document is withdrawn and must be generated again.
let docState = null;   // {type, sig} of the document on screen, or null
function docSig(docType){
  if(!lastEst) return null;
  // v8.10: the customer quotation is exactly what is printed on it
  if(docType==="customer") return JSON.stringify(["customer", customerQuotation()]);
  return JSON.stringify([docType, engineJSON(docType), localQuoteTable(docType)]);
}
function checkDocFresh(){
  if(!docState || docSig(docState.type)===docState.sig) return;
  resetDocument();
  document.getElementById("genStatus").textContent="The estimate changed after the document was made \u2014 generate it again before printing.";
}
function clearEstimate(){
  editing=null;   // v8.17
  sets=[]; projName.value=""; offerNum.value=""; custName.value="";   // v8.9: customer name too
  document.getElementById("glassCost").value="";   // v8.3 (#4): blank = not entered
  for(const [id,v] of Object.entries(LABOR_DEFAULTS)) document.getElementById(id).value=v;
  const s=seriesList.find(x=>x.id===document.getElementById("seriesSel").value);
  document.getElementById("rate").value = s ? s.rate : 0;   // back to the series rate
  inW.value=""; inH.value=""; inQ.value=1; inLabel.value="";
  document.getElementById("useOffer").checked=false;   // v8.13
  currentProject=null;                                 // v8.13: a new estimate is not the saved project any more
  resetDocument();
  discardPhoto();   // v8.11: a photo reading belongs to the estimate being cleared
  render();
  savedSig=estimateSig();   // v8.17: a new estimate has nothing unsaved
  saveDraft();              // v8.26 (H4)
}

// v8.17: what the owner would lose by starting again or opening another project.
// Business setup kept across estimates (unit, ₱/day rates, prices) is not counted.
function estimateSig(){
  const v=(id)=>String(document.getElementById(id).value);
  return JSON.stringify([sets, v("projName"), v("custName"), v("seriesSel"), v("rate"), v("days"), v("sk"), v("ss"), v("lb"), v("glassCost"), v("offerNum"), document.getElementById("useOffer").checked]);
}
// v8.26 (H1, M2, L2, L7): everything New estimate, Open and import would lose. Before, only lines not yet
// saved counted, so sizes still in the boxes, an edit not yet Updated, details typed before the first line,
// a photo reading on screen, and an estimate whose saved copy had been deleted went without a question.
function unsavedList(){
  const L=[];
  if(sets.length ? estimateSig()!==savedSig : typedWork()) L.push(sets.length ? "the windows and doors on screen" : "the job details typed");
  if(boxesUnsaved()) L.push(editing!==null ? "the change to "+editLabel()+", not updated" : "the sizes typed in the boxes, not added");
  if(photoState) L.push("the photo reading, not added");
  return L;
}
function unsavedWork(){ return unsavedList().length>0; }
// details typed before the first line is added (M2): anything New would put back to its starting value
function typedWork(){
  const v=(id)=>String(document.getElementById(id).value).trim();
  const s=seriesList.find(x=>x.id===document.getElementById("seriesSel").value);
  return v("projName")!=="" || v("custName")!=="" || v("glassCost")!=="" || v("offerNum")!=="" || document.getElementById("useOffer").checked
    || Object.entries(LABOR_DEFAULTS).some(([id,d])=>v(id)!==String(d)) || (!!s && v("rate")!==String(s.rate));
}
const onlyLines=(L)=>L.length===1 && L[0]==="the windows and doors on screen";
// the "New estimate" button
function newEstimate(){
  const L=unsavedList();
  if(L.length && !confirm(onlyLines(L) ? "Start a new estimate? The windows and doors on screen have not been saved and will be lost. Press Cancel to go back and save them."
                                       : "Start a new estimate? Not saved, and will be lost: "+L.join("; ")+". Press Cancel to go back.")) return;
  clearEstimate();
}
// the "Open" button of a saved project
async function openSaved(id){
  const r=await db.projects.get(id); if(!r) return;
  const L=unsavedList();
  if(L.length && !confirm(onlyLines(L) ? "Open \u201c"+r.name+"\u201d? The estimate on screen has not been saved and will be replaced. Press Cancel to go back and save it."
                                       : "Open \u201c"+r.name+"\u201d? Not saved, and will be replaced: "+L.join("; ")+". Press Cancel to go back.")) return;
  await openProject(id);
}

/* ---------------- v8.19: records kept for safety and for the trial (all go into the backup file) ---------------- */
// One queue, so two records written at nearly the same time do not overwrite each other.
let recChain = Promise.resolve();
function recUpdate(key, cap, fn){
  recChain = recChain.then(async ()=>{
    const row = await db.settings.get(key);
    const list = (row && Array.isArray(row.value)) ? row.value : [];
    fn(list);
    while(list.length > cap) list.shift();
    await db.settings.put({key, value:list});
  }).catch(()=>{});
  return recChain;
}
// Problems: anything that goes wrong unexpectedly, and the failures the owner is shown
// (photo reading, owner brief, backup, import): time, version, message and where.
function logProblem(message, where){
  return recUpdate("errorLog", 50, list=>list.push({t:new Date().toISOString(), v:APP_VERSION, m:String(message||"unknown").slice(0,300), w:String(where||"").slice(0,120)}));
}
window.addEventListener("error", e=>{ logProblem(e && e.message, e ? String(e.filename||"").split("/").pop()+":"+(e.lineno||"") : ""); });
window.addEventListener("unhandledrejection", e=>{ const r=e && e.reason; logProblem("unhandled: "+((r && r.message) || String(r)), ""); });
// Photo readings: what the AI read, and what the owner confirmed (compared size by size in the trial)
let photoLogId = null;
function photoLogStart(reading){
  // copied now, before the owner can change a size on screen
  const rec = {id: Date.now().toString(36)+Math.random().toString(36).slice(2,6), t:new Date().toISOString(), v:APP_VERSION, unit:reading.unit, turns:photoTurns,
    read: reading.items.map(it=>({kind:it.kind, desc:it.desc, w:it.w, h:it.h, q:it.q})), outcome:"open"};
  photoLogId = rec.id;
  return recUpdate("photoLog", 200, list=>list.push(rec));
}
// outcome: "added" (with the sizes as confirmed), "discarded", "replaced" (read again or another photo chosen)
// or "nothing read"; "open" if the app was closed with the reading on screen
function photoLogEnd(outcome, confirmed){
  const id = photoLogId, ended = new Date().toISOString(); photoLogId = null;
  if(!id) return Promise.resolve();
  return recUpdate("photoLog", 200, list=>{ const r=list.find(x=>x.id===id); if(r){ r.outcome=outcome; r.ended=ended; if(confirmed) r.confirmed=confirmed; } });
}
// Saved jobs: ask the browser to keep them, and say when the last backup was made
async function protectStorage(){
  try{
    if(navigator.storage && navigator.storage.persist){
      storageProtected = (navigator.storage.persisted && await navigator.storage.persisted()) || await navigator.storage.persist();
    }
  }catch(e){ storageProtected = null; }
  await renderBackupInfo();
}
function shortDate(iso){ return new Date(iso).toLocaleDateString("en-US",{month:"short", day:"numeric", year:"numeric"}); }
async function renderBackupInfo(){
  const last = await db.settings.get("lastBackup"), errs = await db.settings.get("errorLog"), reads = await db.settings.get("photoLog");
  const n = (r)=>(r && Array.isArray(r.value)) ? r.value.length : 0;
  const lastT = (last && typeof last.value==="string") ? Date.parse(last.value) : NaN;
  const lines = ["Last backup: "+(isFinite(lastT) ? shortDate(last.value) : "never")+"."];
  if(storageProtected===false) lines.push("This browser may delete saved jobs when the phone runs low on space, so export a backup now and then.");
  const parts = [n(reads) && n(reads)+(n(reads)===1 ? " photo reading" : " photo readings"), n(errs) && n(errs)+(n(errs)===1 ? " problem" : " problems")].filter(Boolean);
  if(parts.length) lines.push("Backups also include records of "+parts.join(" and ")+".");
  document.getElementById("backupInfo").textContent = lines.join("\n");   // one line each (the box keeps line breaks)
  // a quiet reminder on the Projects tab when there are saved jobs and no backup in the last 7 days
  const projects = await db.projects.count();
  const age = isFinite(lastT) ? (Date.now()-lastT)/864e5 : Infinity;
  const nudge = document.getElementById("backupNudge");
  nudge.hidden = !(projects>0 && age>7);
  nudge.textContent = projects>0 && age>7 ? "Last backup: "+(isFinite(age) ? Math.floor(age)+" days ago" : "never")+". Export one in Prices \u2192 Backup." : "";
}

/* ---------------- projects tab ---------------- */
async function saveProject(){
  if(!sets.length){ alert("Add a window or door first."); return; }
  // v8.17: sizes changed in the boxes for an edit are not part of the line until Update is pressed
  if(editing!==null && !confirm("You are still editing "+editLabel()+". Save without the changes in the boxes? Press Cancel to go back and press Update first.")) return;
  const name = projName.value.trim() || "Untitled project";
  // v8.13: saving a project that was opened (or just saved) updates it, after asking;
  // Cancel keeps the old one and saves this as a separate project.
  const update = currentProject!==null && (await db.projects.get(currentProject.id)) &&
    confirm("Update the saved project \u201c"+currentProject.name+"\u201d? Press Cancel to keep it and save this as a separate project.");
  const rec = {
    name, saved: new Date().toISOString(),
    customer: custName.value.trim(),   // v8.9: shown after "To:" on the quotation
    series: document.getElementById("seriesSel").value,
    // v8.26 (C1): numbers are kept as typed and a blank box as null, so a reopened job shows exactly what
    // was on screen; before, a blank box was saved as 0 and a refused number as 0.
    rate: boxRaw("rate"),
    unit: unit(),
    sets: JSON.parse(JSON.stringify(sets)),
    labor: {days:boxRaw("days"), sk:boxRaw("sk"), ss:boxRaw("ss"), lb:boxRaw("lb"),
            rates:{sk:boxRaw("skRate"), ss:boxRaw("ssRate"), lb:boxRaw("lbRate")}},
    offer: boxRaw("offerNum"),   // null = no offer typed
    glass: boxRaw("glassCost"),  // v8.3: null = not entered
    glassEntered: boxRaw("glassCost")!==null,
    agreed: agreedPrice()!==null,   // v8.13: the offer is the price printed on the quotation
    snapshot: lastEst ? {quote:lastEst.quote, total:lastEst.total, area:lastEst.area} : null,
  };
  let id;
  if(update){ id=currentProject.id; await db.projects.put({...rec, id}); }
  else id=await db.projects.add(rec);
  currentProject={id, name};
  savedSig=estimateSig();   // v8.17: just saved, nothing unsaved
  saveDraft();              // v8.26 (H4)
  renderBackupInfo();       // v8.19
  renderProjects();
  showTab("projects");
}

async function renderProjects(){
  // v8.20: tap a project to open it (it still asks first if the estimate on screen is not saved). Each row
  // shows the customer and the date, and the agreed price when one was printed, else the quoted price.
  // A search box appears only with more than 5 projects, month headings only when they span more than one month.
  const list=document.getElementById("projList"), search=document.getElementById("projSearch");
  const all=await db.projects.orderBy("saved").reverse().toArray();
  document.getElementById("projHint").hidden = !all.length;
  search.hidden = all.length<=5; if(search.hidden) search.value="";
  if(!all.length){ list.innerHTML=`<div class="empty">No saved projects yet.</div>`; return; }
  const q=String(search.value).trim().toLowerCase();
  const rows=q ? all.filter(r=>(r.name+" "+(r.customer||"")).toLowerCase().includes(q)) : all;
  if(!rows.length){ list.innerHTML=`<div class="empty">No project or customer matches \u201c${esc(search.value.trim())}\u201d.</div>`; return; }
  const month=(r)=>new Date(r.saved).toLocaleDateString("en-US",{month:"long", year:"numeric"});
  const heads=new Set(rows.map(month)).size>1, thisYear=new Date().getFullYear();
  let html="", last="";
  for(const r of rows){
    const d=new Date(r.saved), m=month(r);
    if(heads && m!==last){ html+=`<div class="mhead">${esc(m)}</div>`; last=m; }
    const agreed = r.agreed===true && typeof r.offer==="number" && r.offer>0;
    const price = agreed ? r.offer : (r.snapshot && isFinite(r.snapshot.quote) ? r.snapshot.quote : null);
    const on = currentProject!==null && currentProject.id===r.id;
    const day = d.toLocaleDateString("en-US", d.getFullYear()===thisYear ? {month:"short", day:"numeric"} : {month:"short", day:"numeric", year:"numeric"});
    html+=`<div class="prow${on ? " on" : ""}" onclick="openSaved(${r.id})">
      <div class="pmain"><div class="pname">${esc(r.name)}${on ? '<span class="ontag">on screen</span>' : ""}</div>
        <div class="psub">${r.customer ? esc(r.customer)+" \u00b7 " : ""}${esc(day)}</div></div>
      <div class="pprice">${price!==null ? fmt(price) : "\u2014"}${agreed ? "<small>agreed</small>" : ""}</div>
      <button class="pdel" onclick="event.stopPropagation(); deleteProject(${r.id})" aria-label="Delete ${esc(r.name)}">\u2715</button>
    </div>`;
  }
  list.innerHTML=html;
}

async function openProject(id){
  const r=await db.projects.get(id);
  if(!r) return;
  // v8.26 (M4): a project whose series is not on this phone has no prices; it is not opened (before, its
  // aluminum came to ₱0 and the check could say Safe)
  if(!seriesList.some(s=>s.id===r.series)){ alert("\u201c"+r.name+"\u201d uses a series that is not on this phone, so it was not opened."); return; }
  resetDocument();   // v8 (#2): never leave another project's document on screen
  discardPhoto();    // v8.11: nor a photo reading meant for another estimate
  editing=null;      // v8.17: nor an edit begun on another estimate
  projName.value=r.name;
  custName.value=r.customer||"";   // v8.9
  document.getElementById("seriesSel").value=r.series; activeSeries=r.series;   // v8.26 (M3)
  prices=(await activePrices(r.series)).map;
  document.getElementById("rate").value=r.rate;
  document.getElementById("unitSel").value=r.unit;
  sets=r.sets||[];
  days.value=r.labor.days; sk.value=r.labor.sk; ss.value=r.labor.ss; lb.value=r.labor.lb;
  if(r.labor.rates){ skRate.value=r.labor.rates.sk; ssRate.value=r.labor.rates.ss; lbRate.value=r.labor.rates.lb; }
  // v8.26: an offer is shown as saved, a refused (negative) one included; 0 still means no offer, as older
  // versions saved a blank offer box as 0
  offerNum.value=(typeof r.offer==="number" && isFinite(r.offer) && r.offer!==0) ? r.offer : "";
  document.getElementById("useOffer").checked = r.agreed===true;   // v8.13
  inW.value=""; inH.value=""; inQ.value=1; inLabel.value="";
  currentProject={id:r.id, name:r.name};
  // v8.3 (#4): projects saved before v8.3 always stored a number (0 by default),
  // so an old 0 is treated as "not entered"; newer saves record it explicitly.
  const gIn = (typeof r.glassEntered==="boolean") ? r.glassEntered : (r.glass>0);
  document.getElementById("glassCost").value = gIn ? (r.glass ?? 0) : "";
  render();
  // v8.13: material prices and rates are today's, so say when the cost is no longer what it was when saved
  if(lastEst && r.snapshot && isFinite(r.snapshot.total) && Math.abs(lastEst.total-r.snapshot.total)>=1)
    document.getElementById("projNote").textContent="Saved "+new Date(r.saved).toLocaleDateString()+": total cost was "+fmt(r.snapshot.total)
      +". At today's prices and settings it is "+fmt(lastEst.total)+" ("+(lastEst.total>r.snapshot.total ? "+" : "\u2212")+fmt(Math.abs(lastEst.total-r.snapshot.total))+").";
  savedSig=estimateSig();   // v8.17: just opened, nothing unsaved
  saveDraft();              // v8.26 (H4)
  showTab("estimate");
}

async function deleteProject(id){
  // v8.26 (L7): when the project deleted is the one on screen, what is on screen is no longer saved anywhere,
  // so New and Open ask before clearing it; before, they cleared it without a question.
  if(confirm("Delete this saved project?")){ await db.projects.delete(id); if(currentProject && currentProject.id===id){ currentProject=null; savedSig=""; saveDraft(); } renderProjects(); renderBackupInfo(); }
}

/* ---------------- prices tab ---------------- */
async function renderPriceTab(){
  const sid=document.getElementById("priceSeriesSel").value || (seriesList[0]&&seriesList[0].id);
  if(!sid) return;
  const {map, latest}=await activePrices(sid);
  const unvSet = new Set(map.__unverified||[]);
  const pt=priceTable.tBodies[0]; pt.innerHTML="";
  for(const [code,name] of PARTS){
    pt.insertRow().innerHTML=`<td>${unvSet.has(code)?"⚠ ":""}${partName(code,name,sid)}</td><td class="r">
      <input class="price" type="number" value="${map[code]??0}"
        onchange="updatePrice('${sid}','${code}',this.value)"></td>`;
  }
  document.getElementById("priceUpdated").textContent = latest? ("Last updated: "+latest) : "";
  const rt=rateTable.tBodies[0]; rt.innerHTML="";
  for(const s of seriesList){
    rt.insertRow().innerHTML=`<td>${esc(s.label)}</td><td class="r">
      <input class="price" type="number" value="${s.rate}"
        onchange="updateRate('${s.id}',this.value)"></td>`;
  }
}

// v8.17: a price or rate must be a number of 0 or more; a blank, negative or non-numeric
// entry used to be saved as ₱0 (and a price marked verified). It is refused and the old value kept.
function validMoney(v){ const t=String(v).trim(); return t!=="" && isFinite(+t) && +t>=0; }
async function updatePrice(sid, code, val){
  if(!validMoney(val)){ alert("Type a price of 0 or more. The old price was kept."); renderPriceTab(); return; }
  if(+String(val).trim()>1e8){ alert("A bar price can be at most \u20b1100,000,000. The old price was kept."); renderPriceTab(); return; }   // v8.26 (L4): before, cut to the limit
  await db.prices.put({series:sid, code, price:num(val,1e8), updated:new Date().toISOString().slice(0,10), verified:true});
  if(document.getElementById("seriesSel").value===sid){
    prices=(await activePrices(sid)).map; render();
  }
  renderPriceTab();
}

async function updateRate(sid, val){
  if(!validMoney(val)){ alert("Type a rate of 0 or more. The old rate was kept."); renderPriceTab(); return; }   // v8.17
  if(+String(val).trim()>1e7){ alert("A rate can be at most \u20b110,000,000 a sq ft. The old rate was kept."); renderPriceTab(); return; }   // v8.26 (L4)
  const s=await db.series.get(sid), before=s.rate;
  s.rate=num(val,1e7);
  await db.series.put(s);
  seriesList=await db.series.toArray();
  if(document.getElementById("seriesSel").value===sid){
    // v8.26 (M3): a rate typed for this job stays; only the series' own rate follows the change
    if(String(document.getElementById("rate").value).trim()===String(before)) document.getElementById("rate").value=s.rate;
    render();
  }
  renderPriceTab();
}

/* ---------------- backup (v8.8, #12) ---------------- */
// One file with everything the app keeps on this device, so clearing the
// browser or changing phones does not lose prices, rates or projects.
// The AI access key is never written to the file.
const BACKUP_FORMAT = 1;
async function exportBackup(){
  const st=document.getElementById("backupStatus");
  try{
    const exported=new Date().toISOString();
    // v8.19: the file records its own date as the last backup, so a phone restored from it shows that date
    // v8.26 (H4): the estimate being worked on stays on this phone; it is not part of the backup
    const settings=(await db.settings.toArray()).filter(r=>r.key!=="aiKey" && r.key!=="lastBackup" && r.key!=="draft").concat([{key:"lastBackup", value:exported}]);
    const data={app:"glasync", format:BACKUP_FORMAT, exported,
      series:await db.series.toArray(), prices:await db.prices.toArray(),
      projects:await db.projects.toArray(), settings};
    const blob=new Blob([JSON.stringify(data,null,1)],{type:"application/json"});
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);
    a.download="glasync-backup-"+data.exported.slice(0,10)+".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href), 10000);
    st.textContent="Backup saved: "+data.projects.length+" project(s), "+data.prices.length+" prices. Keep the file somewhere safe.";
    await db.settings.put({key:"lastBackup", value:data.exported}); await renderBackupInfo();   // v8.19
  }catch(e){ st.textContent="Backup failed: "+e.message; logProblem("backup failed: "+e.message, "exportBackup"); }
}
// Returns null if the file is a complete, undamaged backup, else the reason.
function backupProblem(d){
  const isNum=(x)=>typeof x==="number" && isFinite(x) && x>=0;
  if(!d || typeof d!=="object" || d.app!=="glasync") return "this is not a Glasync backup file";
  if(d.format!==BACKUP_FORMAT) return "this backup was made by a different version (format "+String(d.format)+")";
  for(const k of ["series","prices","projects","settings"]) if(!Array.isArray(d[k])) return "the file is incomplete ("+k+" missing)";
  if(!d.series.length) return "the file has no series";
  const ids=new Set();
  for(const s of d.series){
    if(!s || typeof s.id!=="string" || !/^[\w-]{1,40}$/.test(s.id) || typeof s.label!=="string" || s.label.length>80 || !isNum(s.rate)) return "a series entry is damaged";
    ids.add(s.id);
  }
  const codes=new Set(PARTS.map(p=>p[0]));
  for(const p of d.prices)
    if(!p || !ids.has(p.series) || !codes.has(p.code) || !isNum(p.price) || p.price>1e8 || typeof p.verified!=="boolean" || typeof p.updated!=="string") return "a price entry is damaged";
  // v8.26 (M4): every series needs a price for every profile (before, a missing price was counted as ₱0),
  // every project's series must be in the file, a series rate is at most ₱10,000,000, and the down payment 0-100%
  for(const sid of ids) for(const c of codes) if(!d.prices.some(p=>p.series===sid && p.code===c)) return "the file is missing prices for "+sid;
  for(const s of d.series) if(s.rate>1e7) return "a series entry is damaged";
  for(const r of d.projects) if(r && typeof r.series==="string" && !ids.has(r.series)) return "a project uses a series that is not in the file";
  { const dp=d.settings.find(s=>s && s.key==="downPct"); if(dp && !(typeof dp.value==="number" && dp.value>=0 && dp.value<=100)) return "a setting is damaged (down payment)"; }
  for(const r of d.projects){
    if(!r || !Number.isInteger(r.id) || r.id<1 || typeof r.name!=="string" || typeof r.saved!=="string" || typeof r.series!=="string" ||
       !(r.unit==="ft"||r.unit==="in"||r.unit==="cm") || !Array.isArray(r.sets) || !r.labor || typeof r.labor!=="object") return "a project entry is damaged";
    for(const s of r.sets) if(!s || !isNum(s.w) || !isNum(s.h) || !isNum(s.q) || !(s.label===undefined || typeof s.label==="string")) return "a line in a project is damaged";
  }
  for(const s of d.settings) if(!s || typeof s.key!=="string") return "a setting is damaged";
  return null;
}
async function importBackup(file){
  const st=document.getElementById("backupStatus");
  if(!file) return;
  let d;
  try{ d=JSON.parse(await file.text()); }catch(e){ st.textContent="Import failed: the file could not be read as a backup. Nothing was changed."; return; }
  const problem=backupProblem(d);
  if(problem){ st.textContent="Import failed: "+problem+". Nothing was changed."; return; }
  const when=(typeof d.exported==="string" && d.exported.slice(0,10)) || "an unknown date";
  const lose=unsavedList();   // v8.26 (L3): the app starts again after an import, so say what on screen is lost
  if(!confirm("Replace ALL prices, rates, projects and settings on this device with the backup from "+when+" ("+d.projects.length+" project(s))? This cannot be undone."
      +(lose.length ? " Not saved, and will be lost: "+lose.join("; ")+"." : ""))){
    st.textContent="Import cancelled. Nothing was changed."; return;
  }
  try{
    const key=await db.settings.get("aiKey");   // keep this device's AI key
    await db.transaction("rw", db.series, db.prices, db.projects, db.settings, async ()=>{
      await db.series.clear(); await db.prices.clear(); await db.projects.clear(); await db.settings.clear();
      await db.series.bulkPut(d.series); await db.prices.bulkPut(d.prices); await db.projects.bulkPut(d.projects);
      await db.settings.bulkPut(d.settings.filter(r=>r.key!=="aiKey" && r.key!=="draft"));   // v8.26: never another phone's estimate
      if(key) await db.settings.put(key);
    });
  }catch(e){ st.textContent="Import failed: "+e.message+". Nothing was changed."; logProblem("import failed: "+e.message, "importBackup"); return; }
  location.reload();   // start again from the restored data
}

/* ---------------- v8.20: send the customer quotation as a message ---------------- */
// The same words as the printed quotation, as plain text: no rate, no area and no cost.
function quotationText(){
  const v=(id)=>String(document.getElementById(id).value).trim();
  const series=quoteSeries(), {total, terms}=quoteMoney(), L=[];
  if(v("bizName")) L.push(v("bizName"));
  if(v("bizLine")) L.push(v("bizLine"));
  if(v("bizContact")) L.push("Contact No. "+v("bizContact"));
  if(L.length) L.push("");
  L.push("QUOTATION");
  if(v("custName")) L.push("To: "+v("custName"));
  L.push("Date: "+longDate(new Date()), "", QUOTE_OPENING, "");
  sets.forEach((s,i)=>L.push((i+1)+". "+quoteLine(s, series), "   Size (W \u00d7 H): "+dimNum(s.w)+" \u00d7 "+dimNum(s.h)+" "+unit()+" \u00b7 Qty: "+s.q+(s.q===1 ? " set" : " sets")));
  L.push("", "TOTAL AMOUNT: "+pesos(total), "Amount in words: "+pesoWords(total), "", "Payment: "+terms, "", QUOTE_CLOSING, "", "Sincerely,");
  if(v("signName")) L.push(v("signName"));
  if(v("signTitle")) L.push(v("signTitle"));
  return L.join("\n");
}
// Through the phone's share menu (Messenger, text message …); where there is none, the text is copied to paste.
async function shareQuotation(){
  const status=document.getElementById("genStatus");
  if(!lastEst || !docState || docState.type!=="customer" || docSig("customer")!==docState.sig){ status.textContent="Make the customer quotation first, then send it."; return; }
  const text=quotationText();
  if(navigator.share){
    try{ await navigator.share({title:"Quotation", text}); status.textContent="Quotation shared."; return; }
    catch(e){ if(e && e.name==="AbortError") return; }   // closed without sending: nothing to say
  }
  if(navigator.clipboard && navigator.clipboard.writeText){
    try{ await navigator.clipboard.writeText(text); status.textContent="Quotation copied. Paste it into Messenger or a text message."; return; }catch(e){}
  }
  status.textContent="This browser cannot share or copy the quotation. Use Print or save as PDF instead.";
  logProblem("send as message: neither sharing nor copying worked", "shareQuotation");
}

/* ---------------- generative layer (neural half) ---------------- */
function engineJSON(docType){
  // v8.10: used for the owner brief only (the customer quotation has no AI text)
  const rate=lastEst.rate;   // v8.26: the rate the check used
  const sidNow=document.getElementById("seriesSel").value;
  const base={
    project: projName.value.trim()||"Untitled project",
    unit: unit(),
    line_items: sets.map(s=>({width:dimNum(s.w), height:dimNum(s.h), quantity:s.q})),   // v8.5 (#5): in the unit above
    quoted_price: Math.round(lastEst.quote),
  };
  {
    base.total_sqft = lastEst.area;
    base.rate_per_sqft = rate;
    base.billing_rule = "each dimension rounded up to the next whole foot for billing; cuts use actual dimensions";
    base.bill_of_materials = lastEst.bom.map(r=>({profile:partName(r.code, r.name, sidNow), bars:r.bars, cost:Math.round(r.cost)}));
    if(lastEst.byLength) base.material_cost_basis = "length used: leftover pieces are reused, so each profile costs its bar price times the length cut; the bars listed are what to buy";   // v8.19
    base.material_cost = Math.round(lastEst.matCost);
    base.labor_cost = lastEst.laborMissing ? null : Math.round(lastEst.labor);   // v8.26
    base.glass_and_accessories_cost = lastEst.glassMissing ? null : Math.round(lastEst.glass);   // v8.3
    base.break_even_total = Math.round(lastEst.total);
    base.current_offer = currentOffer();
    base.margin_at_offer = Math.round(currentOffer() - lastEst.total);
    if(lastEst.glassMissing && lastEst.laborMissing) base.note = "Labor and the glass and accessories cost have not been entered yet; break_even_total and margin_at_offer exclude them.";   // v8.26
    else if(lastEst.laborMissing) base.note = "Labor has not been entered yet; break_even_total and margin_at_offer exclude it.";   // v8.26
    else if(lastEst.glassMissing) base.note = "Glass and accessories cost has not been entered yet; break_even_total and margin_at_offer exclude it.";   // v8.3
  }
  return base;
}

function localQuoteTable(docType){
  // Jul 27 rule: customer documents NEVER show the per-sqft rate, areas,
  // or per-line amounts.
  const sidNow = document.getElementById("seriesSel").value;
  if(docType==="customer") return customerQuotation();
  const rate=lastEst.rate;   // v8.26
  let rows = sets.map(s=>{
    // v8.12: billed area (each dimension rounded up to the next whole foot), the same rule as the quoted total
    const sq=ceilFt(s.w*12)*ceilFt(s.h*12)*s.q;
    return `<tr><td>${s.q} set(s) — ${dimNum(s.w)} × ${dimNum(s.h)} ${unit()}</td>
      <td class="r">${sq.toLocaleString()} sq ft</td><td class="r">${fmt(sq*rate)}</td></tr>`;
  }).join("");
  const extra = `<tr><td colspan="2">Material cost${lastEst.byLength ? " (by length used)" : ""}</td><td class="r">${fmt(lastEst.matCost)}</td></tr>
      <tr><td colspan="2">Labor cost</td><td class="r">${lastEst.laborMissing ? "not entered" : fmt(lastEst.labor)}</td></tr>
      <tr><td colspan="2">Glass &amp; accessories</td><td class="r">${lastEst.glassMissing ? "not entered" : fmt(lastEst.glass)+(lastEst.glassAuto!==undefined ? " (allowance)" : "")}</td></tr>
      <tr><td colspan="2"><b>Break-even total${lastEst.glassMissing || lastEst.laborMissing ? " (excl. "+(lastEst.laborMissing && lastEst.glassMissing ? "labor and glass &amp; accessories" : lastEst.laborMissing ? "labor" : "glass &amp; accessories")+")" : ""}</b></td><td class="r"><b>${fmt(lastEst.total)}</b></td></tr>`;
  return `<table><thead><tr><th>Item</th><th class="r">Billed area</th><th class="r">Amount</th></tr></thead>
    <tbody>${rows}
    <tr><td colspan="2"><b>Quoted total @ ${fmt(rate)}/sq ft</b></td><td class="r"><b>${fmt(lastEst.quote)}</b></td></tr>
    ${extra}</tbody></table>`;
}

// v8.9: the customer quotation, laid out like a shop's own printed quotation.
// v8.10: opening and closing are the owner's own words, the same on every quotation.
const QUOTE_OPENING = "We are pleased to submit our quotation for the supply and installation of the following aluminum works:";
const QUOTE_CLOSING = "We hope for your favorable approval of this quotation.";
// v8.20: the total and the payment terms, and each line's description, come from one place,
// so the printed quotation and the message (Send as message) cannot say different things
function quoteMoney(){
  const v=(id)=>String(document.getElementById(id).value).trim();
  const agreed=agreedPrice();   // v8.13
  const total = agreed!==null ? agreed : Math.round(lastEst.quote*100)/100;
  const pct=Math.min(100, num(v("downPct"),100));
  const down=Math.round(total*pct)/100, bal=Math.round((total-down)*100)/100;
  const terms = pct>=100 ? `Full payment (${pesos(total)}) upon acceptance of this quotation.`
              : pct<=0   ? `Full payment (${pesos(total)}) upon completion.`
              : `${pct}% down payment (${pesos(down)}) upon acceptance of this quotation, and ${+(100-pct).toFixed(2)}% balance (${pesos(bal)}) upon completion.`;
  return {total, terms};
}
function quoteSeries(){ return (seriesList.find(x=>x.id===document.getElementById("seriesSel").value)||{}).label||""; }
function quoteLine(s, series){ return (s.label ? s.label+" \u2014 " : "")+series+" aluminum sliding window / door (2 panels)"; }
function customerQuotation(){
  const opening=QUOTE_OPENING, closing=QUOTE_CLOSING;
  const v=(id)=>String(document.getElementById(id).value).trim();
  const series=quoteSeries();
  const {total, terms}=quoteMoney();
  const head=[v("bizName") && `<div class="q-name">${esc(v("bizName"))}</div>`,
              v("bizLine") && `<div class="q-line1">${esc(v("bizLine"))}</div>`,
              v("bizContact") && `<div class="q-contact">Contact No. ${esc(v("bizContact"))}</div>`].filter(Boolean).join("");
  const rows=sets.map((s,i)=>`<tr><td class="c">${i+1}</td><td>${esc(quoteLine(s, series))}</td>
      <td class="c">${dimNum(s.w)} × ${dimNum(s.h)}</td><td class="c">${s.q} ${s.q===1 ? "set" : "sets"}</td></tr>`).join("");
  const para=(t)=> t ? `<p class="q-text">${esc(t)}</p>` : "";
  return `<div class="paper">
    ${head ? `<div class="q-head">${head}</div>` : ""}
    <div class="q-title">QUOTATION</div>
    <table class="q-meta"><tr><td><b>To:</b></td><td>${esc(v("custName")) || "______________________"}</td>
      <td class="r"><b>Date:</b></td><td class="r">${longDate(new Date())}</td></tr></table>
    ${para(opening)}
    <div class="q-h">DESCRIPTION OF WORK</div>
    <table class="q-work"><thead><tr><th>No.</th><th>Description</th><th>Size (W × H, ${unit()})</th><th>Qty</th></tr></thead>
      <tbody>${rows}
      <tr class="q-total"><td colspan="3" class="r"><b>TOTAL AMOUNT</b></td><td class="r"><b>${pesos(total)}</b></td></tr></tbody></table>
    <p><b>Amount in words:</b> ${pesoWords(total)}</p>
    <div class="q-h">TERMS AND CONDITIONS</div>
    <p>1. <b>Payment:</b> ${terms}</p>
    ${para(closing)}
    <p class="q-sincerely">Sincerely,</p>
    <div class="q-sign"><div class="q-signline"></div>${v("signName") ? `<div>${esc(v("signName"))}</div>` : ""}${v("signTitle") ? `<div>${esc(v("signTitle"))}</div>` : ""}</div>
  </div>`;
}
// v8.12: what the AI endpoint sent back, or a plain reason why it could not be used
async function aiJson(r){
  let j;
  try{ j=await r.json(); }
  catch(e){ j=null; }
  if(!j || typeof j!=="object") throw new Error("the AI endpoint did not send a proper answer \u2014 check its address in the Prices tab \u2192 AI connection.");
  if(j.error==="upstream"){
    const m=/"message"\s*:\s*"([^"]*)/.exec(String(j.detail||""));
    throw new Error("the AI service refused the request"+(m ? ": "+m[1] : (j.detail ? ": "+String(j.detail).slice(0,160) : ".")));
  }
  return j;
}
async function generateDoc(docType){
  const status=document.getElementById("genStatus");
  const out=document.getElementById("quoteOut");
  // v8.6 (D): with lines but no estimate, an error is showing — say so
  if(!lastEst){ status.textContent = sets.length ? "Fix the problem shown under Price check first." : "Add a window or door first."; return; }
  if(offerProblem()){ status.textContent="Fix the customer's offer first: "+offerProblem(); return; }   // v8.26 (M5)
  if(docType==="customer" && downPctValue()===null){   // v8.26 (M1): never printed with terms the shop did not set
    const t=String(document.getElementById("downPct").value).trim();
    status.textContent="The down payment in Prices \u2192 Quotation details must be from 0 to 100% ("+(t==="" ? "it is blank" : "it says "+t)+"). Correct it, then make the quotation."; return;
  }
  // v8.10: the customer quotation is built entirely on the phone — no AI, no connection
  if(docType==="customer"){
    document.getElementById("quoteProse").textContent="";
    document.getElementById("quoteTable").innerHTML=customerQuotation();
    out.hidden=false;
    docState={type:"customer", sig:docSig("customer")};
    document.getElementById("shareBtn").hidden=false;   // v8.20
    { const a=agreedPrice();   // v8.13
      const even = a!==null && Math.round(a-lastEst.total)===0;   // v8.17
      status.textContent="Customer quotation ready"+(a!==null ? " at the agreed price "+fmt(a)+(even ? " \u2014 \u26a0 this only breaks even, with no margin" : a<lastEst.total ? " \u2014 \u26a0 this is below break-even" : "") : "")+". Figures in the table are engine-computed."
        // v8.17: a quotation without the shop's name has no letterhead; say where to add it
        +(String(document.getElementById("bizName").value).trim() ? "" : " Your shop's name is blank, so the quotation has no letterhead \u2014 add it in the Prices tab \u2192 Quotation details."); }
    return;
  }
  if(!navigator.onLine){ status.textContent="Offline — document generation needs a connection. Estimation still works."; return; }
  const urlRow=await db.settings.get("aiUrl");
  const url=(urlRow&&urlRow.value)||"";
  if(!url){ status.textContent="Set the AI endpoint address in the Prices tab → AI connection first."; return; }
  status.textContent="Generating…";
  out.hidden=true; docState=null;   // v8.4 (A)
  document.getElementById("shareBtn").hidden=true;   // v8.20: sending is for the customer quotation only
  const reqSig=docSig(docType);     // v8.4 (A): the data this document is made from
  // v8.7 (#8): the access key, if one is set, goes in a header (never in the URL)
  const keyRow=await db.settings.get("aiKey");
  const headers={"Content-Type":"application/json"};
  if(keyRow&&keyRow.value) headers["X-Glasync-Key"]=keyRow.value;
  try{
    const r=await fetch(url,{method:"POST",headers,
      body:JSON.stringify({type:docType, data:engineJSON(docType)})});
    if(r.status===401) throw new Error("the AI access key is missing or wrong (Prices tab \u2192 AI connection).");   // v8.7 (#8)
    const j=await aiJson(r);
    if(j.error) throw new Error(j.error);
    if(!String(j.text||"").trim()) throw new Error("the AI sent an empty answer \u2014 try again.");   // v8.12
    // v8.4 (A): if anything changed while waiting, the reply is for old data
    if(docSig(docType)!==reqSig){ status.textContent="The estimate changed while the document was being made \u2014 generate it again."; return; }
    document.getElementById("quoteProse").textContent=j.text||"";
    document.getElementById("quoteTable").innerHTML=localQuoteTable(docType);
    out.hidden=false;
    docState={type:docType, sig:reqSig};   // v8.4 (A)
    status.textContent="Owner brief generated. Figures in the table are engine-computed.";
  }catch(e){
    status.textContent="Generation failed: "+e.message;
    logProblem("owner brief failed: "+e.message, "generateDoc");   // v8.19
  }
}

/* ---------------- measurement photo (v8.11: neural reading, symbolic checks) ---------------- */
// The AI only READS a photo of measurements (a sketch, a written list or a chat
// screenshot) and returns what is written, as JSON. Everything after that is
// rules on the phone: the reply is checked, sizes are converted exactly, items
// the engine cannot compute are listed but never added, and nothing enters the
// estimate until the owner ticks each line and presses Add. The engine is unchanged.
const PHOTO_MAX_EDGE = 1568;   // px, longest side sent to the AI
const PHOTO_QUALITY = 0.85;    // JPEG quality of the copy sent
const PHOTO_UNITS = ["cm","mm","m","in","ft"];
const PHOTO_PER_FT = {cm:30.48, mm:304.8, m:0.3048};   // v8.13: units per foot (1 ft = 30.48 cm exactly)
let photoState = null;   // the reading on screen: {img, unit, items, notes}
let photoToken = 0;      // only the reply to the latest request is used
let photoFile = null, photoTurns = 0;   // the chosen photo and its rotation (quarter turns clockwise)
let PHOTO_TIMEOUT_MS = 90000;   // v8.12: stop waiting for the AI after this long
// v8.15: a sideways photo is turned and read again automatically. v8.23: up to twice for a new photo (the first
// turn can go the wrong way, as in the Nov 17 reading of the Sep 10 sketch), never back to a way already read.
let photoAutoLeft = 0;    // automatic turns still allowed (none after Rotate & read again: the owner chose)
let photoSeen = {};       // the readings already made of this photo, by quarter turns: {turns: {reading, data}}

// A size as written -> feet (the engine's unit), exactly as if it had been typed
// (v8.13: cm sizes are the same as typing them with the unit set to cm).
function photoFeet(v, u){
  const n=+v;
  if(u==="in") return n/12;
  if(u==="ft") return n;
  return n/PHOTO_PER_FT[u];
}

// Rules check of the AI reply. Returns {unit, items, notes} or the reason it cannot be used.
function photoParse(text){
  const s=String(text||""), a=s.indexOf("{"), b=s.lastIndexOf("}");
  if(a<0 || b<a) return "no JSON in the reply";
  let d; try{ d=JSON.parse(s.slice(a,b+1)); }catch(e){ return "the reply is not valid JSON"; }
  if(!d || typeof d!=="object" || !(Array.isArray(d.items) || Array.isArray(d.frames))) return "the reply has no list of items";
  const rawItems=Array.isArray(d.items) ? d.items : [], rawFrames=Array.isArray(d.frames) ? d.frames : [];
  if(rawItems.length>200) return "the reply lists more than 200 items";
  if(rawFrames.length>50) return "the reply lists more than 50 frames";   // v8.16
  const unit=PHOTO_UNITS.includes(d.unit) ? d.unit : "";
  const str=(x,n)=>(typeof x==="string" ? x : "").trim().slice(0,n);
  const r4=(x)=>+(+x).toFixed(4);
  // a size as read: a number above 0, or feet-and-inches {ft, in} when the unit is feet or inches
  // (v8.15; the conversion is done here, never by the AI)
  const size=(x)=>{
    if(typeof x==="number") return (isFinite(x) && x>0) ? x : null;
    if(x && typeof x==="object" && (unit==="in" || unit==="ft")){
      const f=(typeof x.ft==="number" && isFinite(x.ft) && x.ft>=0) ? x.ft : null, n=(x["in"]===undefined || x["in"]===null) ? 0 : x["in"];
      if(f===null || !(typeof n==="number" && isFinite(n) && n>=0) || f+n<=0) return null;
      return r4(unit==="in" ? f*12+n : f+n/12);
    }
    return null;
  };
  const given=(x)=>x!==null && x!==undefined;
  const items=rawItems.map((it,i)=>{
    it=(it && typeof it==="object") ? it : {};
    const w=size(it.width), h=size(it.height);
    const q=(Number.isInteger(it.quantity) && it.quantity>=1) ? it.quantity : null;
    const flags=[];
    if(str(it.unclear,300)) flags.push(str(it.unclear,300));
    if(given(it.width) && w===null) flags.push("width is not a usable number");
    if(given(it.height) && h===null) flags.push("height is not a usable number");
    if(given(it.quantity) && q===null) flags.push("quantity is not a whole number");
    const kind = it.kind==="sliding_2panel" ? "sliding_2panel" : "other";
    return {desc: str(it.description,120) || ("Item "+(i+1)), kind, detail: str(it.detail,200),
      written: str(it.sizes_as_written,300), unclear: flags.join("; "),
      w: w===null ? "" : String(w), h: h===null ? "" : String(h), q: q===null ? "" : String(q),
      // v8.12: never ticked for the owner. A model does not report its own misreadings,
      // so every line is confirmed by the owner against the photo.
      tick: false};
  });
  // v8.16: with several frames each needs a name of its own (its sliding lines are labelled with it),
  // so a name the AI gave to more than one frame gets the frame's number
  const names=rawFrames.map((f,k)=>str(f && typeof f==="object" ? f.description : "",80) || ("Frame "+(k+1)));
  rawFrames.forEach((f,k)=>{ const nm=names.filter(x=>x===names[k]).length>1 ? names[k]+" "+(k+1) : names[k];
    for(const e of photoFrame(f, k, size, str, r4, rawFrames.length>1, nm)) items.push(e); });
  const turn=[90,180,270].includes(d.turn) ? d.turn : (["90","180","270"].includes(d.turn) ? +d.turn : 0);   // v8.16: also when written as text
  // v8.22: worker v6 and later always send "turn" and "frames"; a reply with neither comes from an older endpoint
  return {unit, items, notes: str(d.notes,500), turn, ...(("turn" in d) || ("frames" in d) ? {} : {older:true})};
}

// v8.15: one frame divided into panels. The AI describes the grid (columns left to
// right, rows top to bottom, the type of each panel, and the sizes that are written).
// Everything numeric is worked out here: column widths, row heights, each panel's
// size, and which sliding panels form a 2-panel set. Every assumption is stated.
const PHOTO_PANEL_TYPES = {sliding:"Sliding", awning:"Awning", fixed:"Fixed glass", casement:"Casement", screen:"Screen", other:"Other panel"};
function photoFrame(f, k, size, str, r4, many, label, turned){
  f=(f && typeof f==="object") ? f : {};
  const name=label || str(f.description,80) || ("Frame "+(k+1));
  const fq=(Number.isInteger(f.quantity) && f.quantity>=1) ? f.quantity : 1;
  const written=str(f.sizes_as_written,300);
  const notes=[]; if(str(f.unclear,300)) notes.push(str(f.unclear,300));
  if(turned) notes.push("read sideways (sliding panels one above the other), so turned a quarter turn: widths and heights swapped; top and bottom may be the other way round");   // v8.23
  const rows=(Array.isArray(f.rows) ? f.rows : []).slice(0,31).map(r=>{
    r=(r && typeof r==="object") ? r : {};
    const panels=(Array.isArray(r.panels) ? r.panels : []).slice(0,41).map(p=>{
      p=(typeof p==="string") ? {type:p} : ((p && typeof p==="object") ? p : {});
      // the type by how its name starts, so "Sliding window", "FIXED GLASS" or "awn." are still recognised
      const t=String(p.type||"").trim().toLowerCase();
      const type=/^slid/.test(t) ? "sliding" : /^awn/.test(t) ? "awning" : /^fix/.test(t) ? "fixed" : /^case/.test(t) ? "casement" : /^scr/.test(t) ? "screen" : "other";
      return {type, span: (Number.isInteger(p.columns) && p.columns>=1) ? p.columns : 1};
    });
    return {h:size(r.height), panels};
  });
  const spans=rows.map(r=>r.panels.reduce((t,p)=>t+p.span,0));
  let n=Array.isArray(f.column_widths) ? f.column_widths.length : 0;
  if(!n) n=Math.max(0, ...spans);
  const info=(extra)=>({desc:name, kind:"info", detail: n+(n===1 ? " column" : " columns")+" × "+rows.length+(rows.length===1 ? " row" : " rows")+(fq>1 ? ", "+fq+" frames" : ""),
    written, unclear: extra, w:"", h:"", q:"", tick:false});
  if(!rows.length || rows.length>30 || !n || n>40 || spans.some(x=>x!==n))
    return [{desc:name, kind:"other", detail:"one frame divided into panels", written,
      unclear: notes.concat("the panels could not be matched to the columns, so no sizes were worked out").join("; "), w:"", h:"", q:"", tick:false,
      // v8.16: such a frame may well hold a sliding window, so say what to do instead of "not a 2-panel sliding window"
      notCalc:"Sizes not worked out — try Rotate & read again, or type the size of any 2-panel sliding window in this frame by hand (Width and Height, above). Nothing is added for this item."}];

  // v8.23: the two panels of a 2-panel sliding window sit side by side (its top and bottom rails are cut at half
  // the width), so sliding panels one above the other mean the frame was read sideways. When no row has two
  // sliding panels side by side but a column has two one above the other, the frame is turned a quarter turn
  // (rows become columns, widths become heights) and worked out again, so the sizes do not depend on which way
  // the photo was turned. Only a plain grid (every panel one column wide) can be turned. Which side is the top
  // cannot be told from the frame, so it is turned clockwise and the note says so.
  if(!turned && rows.every(r=>r.panels.every(p=>p.span===1))){
    const S=(p)=>!!p && p.type==="sliding";
    const sideBySide=rows.some(r=>r.panels.some((p,i)=>S(p) && S(r.panels[i+1])));
    const stacked=rows.some((r,ri)=>ri+1<rows.length && r.panels.some((p,ci)=>S(p) && S(rows[ri+1].panels[ci])));
    if(!sideBySide && stacked){
      const cw0=(Array.isArray(f.column_widths) && f.column_widths.length) ? f.column_widths : Array(n).fill(null);
      const t={...f, overall_width:f.overall_height, overall_height:f.overall_width,
        column_widths: f.rows.slice(0,rows.length).map(r=>r.height).reverse(),
        rows: cw0.map((w,c)=>({height:w, panels: rows.map(r=>({type:r.panels[c].type, columns:1})).reverse()}))};
      return photoFrame(t, k, size, str, r4, many, label, true);
    }
  }

  // v8.16: a size or number that is given but cannot be used is said so, instead of counting silently as "not written"
  const given=(x)=>x!==null && x!==undefined, bad=[];
  if(given(f.quantity) && !(Number.isInteger(f.quantity) && f.quantity>=1)) bad.push("number of frames");
  if(given(f.overall_width) && size(f.overall_width)===null) bad.push("overall width");
  if(given(f.overall_height) && size(f.overall_height)===null) bad.push("overall height");
  if(Array.isArray(f.column_widths)) f.column_widths.forEach((x,i)=>{ if(given(x) && size(x)===null) bad.push("column "+(i+1)+" width"); });
  f.rows.slice(0,rows.length).forEach((r,i)=>{ if(r && typeof r==="object" && given(r.height) && size(r.height)===null) bad.push("row "+(i+1)+" height"); });
  if(bad.length) notes.push("not a usable number, so treated as not written: "+bad.join(", "));

  // column widths: as written; otherwise the unmarked columns share what is left of the overall width
  let cw=((Array.isArray(f.column_widths) && f.column_widths.length) ? f.column_widths : Array(n).fill(null)).map(size);
  const blank=cw.map(x=>x===null);   // columns with no written width
  const ow=size(f.overall_width), oh=size(f.overall_height);
  const sumW=cw.reduce((t,x)=>t+(x||0),0), missW=blank.filter(Boolean).length;
  let shared=false;
  if(missW===0){ if(ow!==null && Math.abs(sumW-ow)>0.01*ow) notes.push("the column widths add up to "+r4(sumW)+", but the overall width is written as "+ow); }
  else if(ow!==null && ow-sumW>0){
    const exact=(ow-sumW)/missW, each=r4(exact); cw=cw.map(x=>x===null ? exact : x); shared=true;
    if(missW>1) notes.push(missW===n ? "column widths are not written: assumed "+n+" equal columns of "+each+" ("+ow+" ÷ "+n+")"
                                     : "assumed the "+missW+" unmarked columns share the rest of the width equally ("+each+" each)");
    else if(n>1) notes.push("one column width is not written: taken as the overall width less the other columns ("+each+")");
  }
  // v8.16: a width that cannot be worked out says why
  const cols=(k)=>k===1 ? "1 column" : k+" columns";
  if(missW>0 && !shared) notes.push(n===1 ? "there is no width to work from (shown as ?)"
    : ow===null ? "there is no overall width to work from, so the width of "+cols(missW)+" could not be worked out (shown as ?)"
    : "the written column widths already add up to "+r4(sumW)+", not less than the overall width of "+ow+", so the width of "+cols(missW)+" could not be worked out (shown as ?)");
  // row heights: as written; one missing height can be taken from the overall height
  let rh=rows.map(r=>r.h);
  const sumH=rh.reduce((t,x)=>t+(x||0),0), missH=rh.filter(x=>x===null).length;
  let hTaken=-1;
  if(missH===0){ if(oh!==null && Math.abs(sumH-oh)>0.01*oh) notes.push("the row heights add up to "+r4(sumH)+", but the overall height is written as "+oh); }
  else if(missH===1 && oh!==null && oh-sumH>0){
    const v=r4(oh-sumH); hTaken=rh.indexOf(null); rh=rh.map(x=>x===null ? v : x);
    if(rows.length>1) notes.push("one row height is not written: taken as the overall height less the other rows ("+v+")");
  }
  // v8.16: a height that cannot be worked out says why (row heights are never shared out equally)
  if(missH>0 && hTaken<0) notes.push(rows.length===1 ? "there is no height to work from (shown as ?)"
    : missH>1 ? missH+" row heights are missing, so they could not be worked out (shown as ?)"
    : oh===null ? "one row height is missing and there is no overall height to work from, so it could not be worked out (shown as ?)"
    : "the written row heights already add up to "+r4(sumH)+", not less than the overall height of "+oh+", so the missing row height could not be worked out (shown as ?)");

  const total=rows.reduce((t,r)=>t+r.panels.length,0), show=(x)=>x===null ? "?" : String(r4(x));
  const lines=[], others=new Map(), grid=[];
  // where the row is, in the words a quotation uses: top / middle / bottom
  const rowName=(ri)=>rows.length===1 ? "" : rows.length===2 ? [", top row",", bottom row"][ri] : rows.length===3 ? [", top row",", middle row",", bottom row"][ri] : ", row "+(ri+1);
  rows.forEach((r,ri)=>{
    let c=0;
    const cells=r.panels.map(p=>{ const ws=cw.slice(c,c+p.span), nb=blank.slice(c,c+p.span).filter(Boolean).length; c+=p.span;
      return {type:p.type, span:p.span, nb, w: ws.every(x=>x!==null) ? ws.reduce((t,x)=>t+x,0) : null, h: rh[ri]}; });
    grid.push(cells.map(p=>({t:PHOTO_PANEL_TYPES[p.type], span:p.span, w:show(p.w), h:show(p.h)})));
    // v8.24: one row of exactly two panels side by side, neither marked with a type, may be a 2-panel sliding window.
    // The owner knows the window type, so the app does not decide: it offers one unticked line at the frame's size,
    // the same line two panels marked S give, and the two panels are not listed again as not computed.
    if(rows.length===1 && cells.length===2 && cells.every(p=>p.type==="other" && p.span===1)){
      const a=cells[0], b=cells[1], w=(a.w!==null && b.w!==null) ? a.w+b.w : null;
      lines.push({desc: many ? name+" \u2014 if it is a 2-panel sliding window" : "If this is a 2-panel sliding window", label: many ? name+" \u2014 sliding" : "Sliding",
        kind:"sliding_2panel", detail: many ? "" : "in "+name,
        written:"Worked out from the frame: two panels side by side, not marked, "+show(a.w)+" + "+show(b.w)+" wide, "+show(a.h)+" high",
        unclear:"the panels are not marked as sliding (S): tick only if you know this is a 2-panel sliding window; otherwise nothing is added for this frame",
        w: w===null ? "" : String(r4(w)), h: a.h===null ? "" : String(r4(a.h)), q:String(fq), tick:false});
      return;
    }
    for(let i=0;i<cells.length;i++){
      const p=cells[i], nx=cells[i+1];
      if(p.type==="sliding"){
        const pair = nx && nx.type==="sliding";
        const w = pair ? ((p.w!==null && nx.w!==null) ? p.w+nx.w : null) : p.w;
        const nb = p.nb+(pair ? nx.nb : 0), span = p.span+(pair ? nx.span : 0);
        // what this line's own size rests on (the frame's notes are shown once, on the frame's row)
        const flags=[];
        if(shared && w!==null && nb>0 && span<n) flags.push(nb<missW ? "width rests on the assumed equal columns" : "width is the overall width less the written columns");
        if(hTaken===ri && rows.length>1) flags.push("height is the overall height less the other rows");
        if(!pair) flags.push("drawn as one box marked sliding: taken as a 2-panel sliding window");
        if(total>(pair ? 2 : 1)) flags.push("part of a combined frame: materials are computed as for a stand-alone 2-panel window");
        // v8.16: with several frames in one reading, the frame's name leads the line's name (it becomes the line's label)
        lines.push({desc: many ? name+" — sliding"+rowName(ri) : "Sliding"+rowName(ri), kind:"sliding_2panel", detail: many ? "" : "in "+name,
          written: pair ? "Worked out from the frame: two sliding panels side by side, "+show(p.w)+" + "+show(nx.w)+" wide, "+show(p.h)+" high"
                        : "Worked out from the frame: "+show(p.w)+" wide, "+show(p.h)+" high",
          unclear: flags.join("; "), w: w===null ? "" : String(r4(w)), h: p.h===null ? "" : String(r4(p.h)), q:String(fq), tick:false});
        if(pair) i++;
      } else {
        const key=p.type+"|"+show(p.w)+"|"+show(p.h); others.set(key, (others.get(key)||0)+1);
      }
    }
  });
  const head=info(notes.join("; ")); head.grid=grid;
  const out=[head].concat(lines);
  for(const [key,count] of others){
    const [t,w,h]=key.split("|");
    out.push({desc:PHOTO_PANEL_TYPES[t], kind:"other", detail:((w==="?" && h==="?") ? "size not worked out" : w+" × "+h)+", "+(count*fq)+(count*fq===1 ? " pc" : " pcs")+", in "+name,
      written:"", unclear:"", w:"", h:"", q:"", tick:false});
  }
  return out;
}

// The frame as the app understood it, drawn as a small table so it can be compared with the photo at a glance.
function photoGrid(grid){
  if(!Array.isArray(grid) || !grid.length || grid[0].reduce((t,c)=>t+c.span,0)>8) return "";
  return `<table class="pgrid">`+grid.map(r=>"<tr>"+r.map(c=>`<td colspan="${c.span}"><b>${esc(c.t)}</b><br>${esc(c.w)} × ${esc(c.h)}</td>`).join("")+"</tr>").join("")+"</table>";
}

function renderPhotoReview(){
  const box=document.getElementById("photoReview");
  if(!photoState){ box.hidden=true; document.getElementById("photoTable").tBodies[0].innerHTML=""; document.getElementById("photoAddMsg").textContent=""; return; }
  document.getElementById("photoImg").src=photoState.img;
  document.getElementById("photoUnit").value=photoState.unit;
  const tb=document.getElementById("photoTable").tBodies[0]; tb.innerHTML="";
  const pu=photoState.unit;
  photoState.items.forEach((it,i)=>{
    // v8.15: a size far outside what a window or door can be usually means the wrong unit
    let odd="";
    if(it.kind==="sliding_2panel" && PHOTO_UNITS.includes(pu)){
      const f=[it.w,it.h].filter(x=>String(x).trim()!=="" && isFinite(+x) && +x>0).map(x=>photoFeet(x,pu));
      if(f.some(x=>x<8/12 || x>12)) odd="unusual size for "+pu+" \u2014 check the unit and the numbers";
    }
    const warn=[it.unclear, odd].filter(Boolean).join("; ");
    const read=`<b>${esc(it.desc)}</b>${it.detail ? " — "+esc(it.detail) : ""}`
      +(it.written ? `<div class="tag">${/^Worked out/.test(it.written) ? "" : "Written: "}${esc(it.written)}</div>` : "")
      +(warn ? `<div class="pwarn">⚠ ${esc(warn)}</div>` : "");
    if(it.kind==="info"){ tb.insertRow().innerHTML=`<td colspan="4" class="pread">${read}${photoGrid(it.grid)}</td>`; return; }
    if(it.kind!=="sliding_2panel"){
      tb.insertRow().innerHTML=`<td colspan="4" class="pread">${read}<div class="pwarn">${it.notCalc ? esc(it.notCalc) : "Not computed — the app computes 2-panel sliding windows and doors only. Nothing is added for this item."}</div></td>`;
      return;
    }
    tb.insertRow().innerHTML=`<td colspan="4" class="pread">${read}</td>`;
    tb.insertRow().innerHTML=`<td><input type="checkbox"${it.tick ? " checked" : ""} onchange="photoTick(${i},this.checked)"></td>
      <td><input type="number" class="pnum" value="${esc(it.w)}" oninput="photoEdit(${i},'w',this.value)"></td>
      <td><input type="number" class="pnum" value="${esc(it.h)}" oninput="photoEdit(${i},'h',this.value)"></td>
      <td><input type="number" class="pnum" value="${esc(it.q)}" oninput="photoEdit(${i},'q',this.value)"></td>`;
  });
  const canAdd=photoState.items.some(it=>it.kind==="sliding_2panel");
  document.getElementById("photoTable").className = canAdd ? "" : "noadd";   // v8.15
  // v8.22: no Add button when nothing can be added, and a note above the buttons saying why
  document.getElementById("photoAddBtn").hidden = !canAdd;
  document.getElementById("photoAddMsg").textContent = canAdd ? "" : photoState.older
    ? "Nothing can be added. The AI endpoint looks older than worker v6, so it cannot turn a sideways photo or read one frame divided into panels. Paste the new glasync_worker.js into Cloudflare, then read the photo again. You can also type the size of a 2-panel sliding window above."
    : "Nothing can be added: the app computes 2-panel sliding windows and doors only. If the photo has one, try Rotate & read again, or type its size above.";
  document.getElementById("photoNotes").textContent=(photoState.notes ? "On the photo: "+photoState.notes+"\n" : "")
    +"Check every size against the photo before adding — the AI can misread handwriting.";
  box.hidden=false;
}
function photoUnitChanged(){ if(photoState){ photoState.unit=document.getElementById("photoUnit").value; photoState.edited=true; renderPhotoReview(); } }   // v8.15
function photoEdit(i, field, val){ if(photoState && photoState.items[i]){ photoState.items[i][field]=String(val); photoState.edited=true; } }
function photoTick(i, on){ if(photoState && photoState.items[i]){ photoState.items[i].tick=!!on; photoState.edited=true; } }
// v8.26 (L2): reading again, or reading another photo, replaces the reading on screen. If the owner has
// corrected a size, ticked a line or changed the unit in it, the app asks first; before, it did not.
function photoEditsKept(what){ return !!(photoState && photoState.edited) && !confirm(what+"? The sizes you corrected or ticked in the reading on screen will be lost. Press Cancel to keep them."); }

// Owner confirmation: only ticked 2-panel sliding lines, all checked first, all or nothing.
function addPhotoLines(){
  const st=document.getElementById("photoStatus"), msg=document.getElementById("photoAddMsg");   // v8.22: msg sits just above the buttons
  if(!photoState) return;
  const u=document.getElementById("photoUnit").value;
  if(!PHOTO_UNITS.includes(u)){ msg.textContent="Choose the unit the sizes are written in (cm, mm, m, inches or feet). Nothing was added."; return; }
  const picked=photoState.items.map((it,i)=>({it,n:i+1})).filter(x=>x.it.kind==="sliding_2panel" && x.it.tick);
  if(!picked.length){ msg.textContent="Tick the lines to add. Nothing was added."; return; }
  const lines=[], probs=[];
  for(const {it,n} of picked){
    const w=String(it.w).trim(), h=String(it.h).trim(), q=String(it.q).trim(), miss=[];
    if(!(w!=="" && isFinite(+w) && +w>0)) miss.push("width");
    if(!(h!=="" && isFinite(+h) && +h>0)) miss.push("height");
    if(!(q!=="" && Number.isInteger(+q) && +q>=1 && +q<=10000)) miss.push("quantity (a whole number from 1 to 10,000)");
    if(miss.length){ probs.push("item "+n+": "+miss.join(", ")); continue; }
    const wf=photoFeet(w,u), hf=photoFeet(h,u);
    if(!(wf*12>=0.00005 && hf*12>=0.00005)){ probs.push("item "+n+": a size is too small"); continue; }
    if(exactIn(wf)>STOCK || exactIn(hf)>STOCK){ probs.push("item "+n+": a size is over 21 ft, longer than a stock bar — check the unit"); continue; }
    const label=typeof it.label==="string" ? it.label.slice(0,60) : /^Item \d+$/.test(it.desc) ? "" : String(it.desc).slice(0,60);   // v8.13: the label read from the photo; v8.24: an offered line takes the label a line marked S would have
    lines.push({w:wf, h:hf, q:+q, n, label});
  }
  if(probs.length){ msg.textContent="Nothing was added. Fix "+probs.join("; ")+"."; return; }
  const big=lines.filter(l=>l.w>15 || l.h>15);
  if(big.length && !confirm("Item "+big.map(l=>l.n).join(", ")+" has a size over 15 ft. Check the unit ("+u+"). Press OK to add anyway.")){
    msg.textContent="Nothing was added."; return;
  }
  // v8.13: on an empty estimate the screen switches to the unit the sizes were written in
  // v8.26 (L1): not while sizes are typed in the boxes, which would then be read in another unit
  if(!sets.length && String(inW.value).trim()==="" && String(inH.value).trim()===""){ document.getElementById("unitSel").value = (u==="mm"||u==="m") ? "cm" : u; }
  for(const l of lines) sets.push(l.label ? {w:l.w, h:l.h, q:l.q, label:l.label} : {w:l.w, h:l.h, q:l.q});
  const other=photoState.items.filter(it=>it.kind==="other" && !it.notCalc).length;
  const unfit=photoState.items.filter(it=>it.kind==="other" && it.notCalc).length;   // v8.16: frames whose panels did not fit
  photoLogEnd("added", {unit:u, items: photoState.items.map((it,i)=>({i, kind:it.kind, ticked:!!it.tick, w:it.w, h:it.h, q:it.q})).filter(x=>x.kind==="sliding_2panel")});   // v8.19
  photoState=null; renderPhotoReview();
  render();
  st.textContent="Added "+lines.length+" line"+(lines.length===1 ? "" : "s")+" from the photo."
    +(unit()===u ? "" : " Sizes written in "+u+" are shown in "+({ft:"feet","in":"inches",cm:"cm"})[unit()]+".")
    +(other ? " "+other+" item"+(other===1 ? "" : "s")+" not computed (not a 2-panel sliding window or door)." : "")
    +(unfit ? " "+unfit+" frame"+(unfit===1 ? "" : "s")+" not worked out (the panels did not match the columns)." : "");
}
function discardPhoto(){
  if(photoState) photoLogEnd("discarded");   // v8.19
  photoToken++;   // a reply still on its way is ignored
  photoState=null; renderPhotoReview();
  document.getElementById("photoStatus").textContent="";
}

// Copy of the photo for the AI: longest side at most PHOTO_MAX_EDGE, JPEG,
// turned clockwise by `turns` quarter turns. Drawn from the original file each time.
function shrinkPhoto(file, turns){
  return new Promise((resolve, reject)=>{
    const url=URL.createObjectURL(file), img=new Image();
    img.onload=()=>{
      try{
        const W=img.naturalWidth||img.width, H=img.naturalHeight||img.height;
        if(!(W>0 && H>0)) throw new Error("the photo could not be opened");
        const k=Math.min(1, PHOTO_MAX_EDGE/Math.max(W,H));
        const w=Math.max(1,Math.round(W*k)), h=Math.max(1,Math.round(H*k)), t=((turns||0)%4+4)%4;
        const c=document.createElement("canvas");
        c.width = t%2 ? h : w; c.height = t%2 ? w : h;
        const g=c.getContext("2d");
        if(t===1){ g.translate(h,0); g.rotate(Math.PI/2); }
        else if(t===2){ g.translate(w,h); g.rotate(Math.PI); }
        else if(t===3){ g.translate(0,w); g.rotate(-Math.PI/2); }
        g.drawImage(img,0,0,w,h);
        resolve(c.toDataURL("image/jpeg", PHOTO_QUALITY));
      }catch(e){ reject(e); }
      finally{ URL.revokeObjectURL(url); }
    };
    img.onerror=()=>{ URL.revokeObjectURL(url); reject(new Error("the photo could not be opened")); };
    img.src=url;
  });
}
async function readMeasurementPhoto(file){
  if(!file) return;
  if(photoEditsKept("Read this photo instead")) return;   // v8.26 (L2)
  photoFile=file; photoTurns=0; photoAutoLeft=2; photoSeen={};   // v8.23
  await readPhotoNow();
}
async function rotatePhoto(){   // "Rotate & read again" (the AI reads sideways photos less reliably)
  if(!photoFile) return;
  if(photoEditsKept("Turn the photo and read it again")) return;   // v8.26 (L2)
  photoTurns=(photoTurns+1)%4; photoAutoLeft=0; photoSeen={};   // the owner has chosen which way is up
  await readPhotoNow();
}
async function readPhotoNow(again){
  const st=document.getElementById("photoStatus");
  if(!navigator.onLine){ st.textContent="Offline — reading a photo needs a connection. You can still type the sizes."; return; }
  const urlRow=await db.settings.get("aiUrl");
  const url=(urlRow&&urlRow.value)||"";
  if(!url){ st.textContent="Set the AI endpoint address in the Prices tab → AI connection first."; return; }
  const token=++photoToken;
  if(photoState) photoLogEnd("replaced");   // v8.19
  photoState=null; renderPhotoReview();
  st.textContent=[90,180,270].includes(again) ? (again===180 ? "The photo is upside down" : "The photo is sideways")+" \u2014 reading it again the right way up\u2026" : "Reading the photo…";
  try{
    const data=await shrinkPhoto(photoFile, photoTurns);
    if(token!==photoToken) return;
    const comma=data.indexOf(","), mediaType=data.slice(5, data.indexOf(";"));
    const keyRow=await db.settings.get("aiKey");   // same access key as the owner brief
    const headers={"Content-Type":"application/json"};
    if(keyRow&&keyRow.value) headers["X-Glasync-Key"]=keyRow.value;
    // v8.12: give up after PHOTO_TIMEOUT_MS instead of showing "Reading…" for ever
    const ctl=(typeof AbortController!=="undefined") ? new AbortController() : null;
    const timer=ctl ? setTimeout(()=>ctl.abort(), PHOTO_TIMEOUT_MS) : null;
    let r, j;
    try{
      r=await fetch(url,{method:"POST", headers, signal: ctl ? ctl.signal : undefined,
        body:JSON.stringify({type:"read_photo", image:{media_type:mediaType, data:data.slice(comma+1)}})});
      if(r.status===401) throw new Error("the AI access key is missing or wrong (Prices tab → AI connection).");
      if(r.status===413) throw new Error("the photo is too large for the AI endpoint.");
      j=await aiJson(r);
    }catch(e){
      if(ctl && ctl.signal.aborted) throw new Error("the AI took too long to answer — try again, or type the sizes.");
      throw e;
    }finally{ if(timer) clearTimeout(timer); }
    if(token!==photoToken) return;   // a newer photo, Discard, New/Clear or Open came first
    // an AI endpoint older than worker v4 answers photo requests with its document-only message
    if(j.error) throw new Error(/^need \{type: customer\|owner/.test(j.error) ? "the AI endpoint is an older version that cannot read photos — paste the new glasync_worker.js into Cloudflare." : j.error);
    if(j.stop_reason==="max_tokens"){ st.textContent="The AI reply was cut off. Nothing was added — try again, or type the sizes."; logProblem("photo reading: the AI reply was cut off", "readPhotoNow"); return; }
    const reading=photoParse(j.text);
    if(typeof reading==="string"){ st.textContent="The AI reply could not be used ("+reading+"). Nothing was added — type the sizes instead."; logProblem("photo reading: reply not usable ("+reading+")", "readPhotoNow"); return; }
    // v8.15: the AI says how far the photo must be turned for the writing to be upright.
    // A sideways photo is turned and read again, because sideways writing is misread more often.
    // v8.23: if the AI points to a way already read, that reading is used instead of reading again.
    let use={reading, data};
    if(reading.turn){
      photoSeen[photoTurns]=use;
      const next=(photoTurns+reading.turn/90)%4;
      if(photoSeen[next]){ use=photoSeen[next]; photoTurns=next; }
      else if(photoAutoLeft>0){ photoAutoLeft--; photoTurns=next; return readPhotoNow(reading.turn); }
    }
    const real=use.reading.items.filter(it=>it.kind!=="info");
    if(!real.length){ st.textContent="No windows or doors were read from the photo. Nothing was added."; photoLogStart(use.reading); photoLogEnd("nothing read"); return; }   // v8.19: recorded too
    photoState={img:use.data, unit:use.reading.unit, items:use.reading.items, notes:use.reading.notes, ...(use.reading.older ? {older:true} : {})};
    photoLogStart(use.reading);   // v8.19
    renderPhotoReview();
    const n=real.filter(it=>it.kind==="sliding_2panel").length;
    // v8.22: with nothing that can be added, the note above the buttons says why and what to do
    st.textContent="Read "+real.length+" item"+(real.length===1 ? "" : "s")+": "+(n ? n+" can be added (2-panel sliding), "+(real.length-n)+" cannot. Tick each line after checking it against the photo, then press Add." : "none can be added.")
      +(use.reading.turn ? " The writing still does not look upright to the AI \u2014 use Rotate & read again if the sizes look wrong." : "");
  }catch(e){
    if(token!==photoToken) return;
    st.textContent="Reading failed: "+e.message;
    logProblem("photo reading failed: "+e.message, "readPhotoNow");   // v8.19
  }
}

/* ---------------- shell ---------------- */
function showTab(name){
  for(const t of ["estimate","projects","prices"]){
    document.getElementById("tab-"+t).hidden = (t!==name);
    document.getElementById("nav-"+t).classList.toggle("active", t===name);
  }
  if(name==="projects") renderProjects();   // v8.20: keeps "on screen" current
}

function updateNet(){ document.getElementById("netdot").classList.toggle("off", !navigator.onLine); }
window.addEventListener("online", updateNet);
window.addEventListener("offline", updateNet);

for(const id of ["days","sk","ss","lb","rate","skRate","ssRate","lbRate","glassCost"])
  document.getElementById(id).addEventListener("input", render);
document.getElementById("unitSel").addEventListener("change", unitChanged);   // v8.26 (H2): was render
// v8.18: a unit chosen in the box is remembered for the next time the app is opened.
// (Opening a saved project or reading a photo also sets the box, but is not a choice to remember.)
document.getElementById("unitSel").addEventListener("change", ()=>{ db.settings.put({key:"unit", value:unit()}); });
document.getElementById("offerNum").addEventListener("input", ()=>{ renderMargin(); checkDocFresh(); renderLook(); });   // v8.4 (A), v8.14
document.getElementById("projName").addEventListener("input", checkDocFresh);   // v8.4 (A): name appears in documents
document.getElementById("custName").addEventListener("input", checkDocFresh);   // v8.9: customer name is on the quotation
document.getElementById("useOffer").addEventListener("change", checkDocFresh);  // v8.13: the agreed price is on the quotation
// v8.26 (H4): boxes that do not redraw the estimate are kept as they are typed, too
for(const id of ["inW","inH","inQ","inLabel","projName","custName","offerNum"]) document.getElementById(id).addEventListener("input", saveDraft);
document.getElementById("useOffer").addEventListener("change", saveDraft);

if("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
updateNet();
document.getElementById("appVersion").textContent = "Glasync "+APP_VERSION;   // v8.19
loadAll().then(protectStorage);
