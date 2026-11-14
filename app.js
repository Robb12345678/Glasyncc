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
   v7: input sanitization, guarded formatting, fast exact-FFD bar
   packing, quantity caps — hardening against invalid/extreme inputs.
   ===================================================================== */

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

/* ---------------- persistence ---------------- */
const db = new Dexie("glasync");
db.version(1).stores({
  prices: "[series+code]",
  series: "id",
  projects: "++id, name, saved",
  settings: "key",
});

let sets = [];          // internal storage in feet
let glassPerSqft = null;   // v8.13: optional glass & accessories allowance, pesos per billable sq ft (null = none)
let currentProject = null; // v8.13: {id, name} of the saved project on screen, or null
let lastEst = null;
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
  const ga = await db.settings.get("glassRate");   // v8.13
  if(ga && typeof ga.value==="number" && isFinite(ga.value) && ga.value>=0){ glassPerSqft=ga.value; document.getElementById("glassRate").value=ga.value; }
  const lr = await db.settings.get("laborRates");
  if(lr&&lr.value){ skRate.value=lr.value.sk; ssRate.value=lr.value.ss; lbRate.value=lr.value.lb; }
  await seriesChanged();
  renderPriceTab();
  renderProjects();
}

async function activePrices(seriesId){
  const rows = await db.prices.where("series").equals(seriesId).toArray();
  const map = {}; let latest = ""; const unv = [];
  for(const r of rows){ map[r.code]=r.price; if(r.updated>latest) latest=r.updated; if(!r.verified) unv.push(r.code); }
  map.__unverified = unv;
  return {map, latest, unverified: unv};
}

async function seriesChanged(){
  const sid = document.getElementById("seriesSel").value;
  const s = seriesList.find(x=>x.id===sid);
  document.getElementById("rate").value = s ? s.rate : 0;
  prices = (await activePrices(sid)).map;
  render();
}

async function persistSettings(){
  await db.settings.put({key:"aiUrl", value:document.getElementById("aiUrl").value.trim()});
  await db.settings.put({key:"aiKey", value:document.getElementById("aiKey").value.trim()});   // v8.7 (#8)
  await db.settings.put({key:"laborRates", value:{sk:+skRate.value||0, ss:+ssRate.value||0, lb:+lbRate.value||0}});
  for(const k of BIZ_KEYS){   // v8.9: quotation details
    const v=document.getElementById(k).value;
    await db.settings.put({key:k, value: k==="downPct" ? Math.min(100, num(v,100)) : String(v).trim()});
  }
  {   // v8.13: glass & accessories allowance (blank = none)
    const g=String(document.getElementById("glassRate").value).trim();
    glassPerSqft = (g!=="" && isFinite(+g) && +g>=0) ? Math.min(+g, 1e6) : null;
    await db.settings.put({key:"glassRate", value:glassPerSqft});
  }
  checkDocFresh();   // v8.9: a quotation on screen must show the current details
}

/* ---------------- quotation details (v8.9) ---------------- */
// Shown on every customer quotation; set once in Prices -> Quotation Details.
const BIZ_KEYS = ["bizName","bizLine","bizContact","signName","signTitle","downPct"];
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
function ceilFt(inches){ return Math.ceil((inches - 1e-6)/12); }  // billing rule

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
  const rate = num(document.getElementById("rate").value, 1e7);
  // v8.2 (#3): every line must be a whole number of sets. addSet() already
  // refuses fractions; this guards projects saved before that check existed.
  sets.forEach((s,i)=>{
    if(!(Number.isInteger(s.q) && s.q>=1))
      throw new Error("Line "+(i+1)+" has a quantity of "+s.q+". Quantities must be whole numbers of sets \u2014 delete that line and add it again.");
  });
  const allCuts={}; let area=0;
  for(const s of sets){
    const hI=s.h*12, wI=s.w*12;
    // BILLING uses ceiled feet (42in bills as 4ft); CUTS use raw inches.
    area += ceilFt(wI)*ceilFt(hI)*s.q;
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
    const cost=bars*num(prices[code], 1e8);
    matCost+=cost;
    bom.push({code,name,cuts:cuts.length,bars,cost});
  }
  const labor=num(days.value,10000)*(num(sk.value,1000)*num(skRate.value,1e6)+num(ss.value,1000)*num(ssRate.value,1e6)+num(lb.value,1000)*num(lbRate.value,1e6));
  // v8.13: a typed glass cost always wins; left blank, the owner's allowance per
  // billable sq ft (if one is set in Prices) supplies it; with neither it is missing.
  const typed=glassEntered(), auto=!typed && glassPerSqft!==null;
  const glass = auto ? Math.round(glassPerSqft*area*100)/100 : num((document.getElementById("glassCost")||{}).value, 1e9);
  return {area, quote:area*rate, bom, matCost, labor, glass, total:matCost+labor+glass,
          unverified:[...(prices.__unverified||[])].filter(c=>(allCuts[c]||[]).length),
          glassMissing: !typed && !auto,   // v8.3 (#4)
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
  const w=toFeet(+inW.value), h=toFeet(+inH.value), q=+inQ.value;
  if(!(w>0&&h>0)) return;
  // v8.2 (#3): a set is one whole window or door; a fraction cannot be cut.
  // Nothing is rounded: the line is refused and the typed values are kept.
  if(!(Number.isInteger(q) && q>=1)){ alert("Quantity must be a whole number of sets (1, 2, 3 \u2026)."); return; }
  if(q>10000){ alert("Maximum 10,000 sets per line item — split larger orders into multiple lines."); return; }
  if(unit()==="ft" && (w>15||h>15) &&
     !confirm("That dimension is over 15 ft — did you mean INCHES? Press OK to add it as feet anyway.")){
    return;
  }
  const label=String(inLabel.value).trim().slice(0,60);   // v8.13: optional label, printed on the quotation
  sets.push(label ? {w,h,q,label} : {w,h,q}); inW.value=inH.value=""; inQ.value=1; inLabel.value=""; render();
}
function delSet(i){ sets.splice(i,1); render(); }
// v8.13: edit = take the line back into the boxes (in the unit on screen); + Add puts it back
function editSet(i){
  const s=sets[i]; if(!s) return;
  inW.value=dimNum(s.w); inH.value=dimNum(s.h); inQ.value=s.q; inLabel.value=s.label||"";
  sets.splice(i,1); render();
}

function render(){
  const u=unit();
  document.getElementById("thW").textContent="W ("+u+")";
  document.getElementById("thH").textContent="H ("+u+")";
  const tb=setsTable.tBodies[0]; tb.innerHTML="";
  sets.forEach((s,i)=>{
    // v8.14: every line is headed by its label (or its number) and its billed area
    tb.insertRow().innerHTML=`<td colspan="4" class="pread"><b>${s.label ? esc(s.label) : "Item "+(i+1)}</b><span class="billed">billed as ${(ceilFt(s.w*12)*ceilFt(s.h*12)*s.q).toLocaleString()} sq ft</span></td>`;
    tb.insertRow().innerHTML=`<td>${dimNum(s.w)}</td><td>${dimNum(s.h)}</td><td>${s.q}</td>
      <td><button class="edit" onclick="editSet(${i})">✎</button><button class="del" onclick="delSet(${i})">✕</button></td>`;
  });
  let engineError = null;
  try { lastEst = sets.length? compute():null; }
  catch(e){ lastEst = null; engineError = e.message; }
  const bt=bomTable.tBodies[0]; bt.innerHTML="";
  if(lastEst){
    kArea.textContent=lastEst.area.toLocaleString()+" sqft";
    kQuote.textContent=fmt(lastEst.quote);
    kCost.textContent=fmt(lastEst.total);
    document.getElementById("kCostLabel").textContent = lastEst.glassMissing ? "Cost before glass" : "Total Cost";   // v8.12
    const sidNow = document.getElementById("seriesSel").value;
    for(const r of lastEst.bom){
      bt.insertRow().innerHTML=`<td>${partName(r.code, r.name, sidNow)}</td><td class="r">${r.cuts}</td>
        <td class="r"><b>${r.bars}</b></td><td class="r">${fmt(r.cost)}</td>`;
    }
    const tr=bt.insertRow();
    tr.innerHTML=`<td colspan="3"><b>Materials</b> · Labor ${fmt(lastEst.labor)} · Glass/acc. ${lastEst.glassMissing ? "not entered" : fmt(lastEst.glass)+(lastEst.glassAuto!==undefined ? " (allowance)" : "")}</td>
      <td class="r"><b>${fmt(lastEst.matCost)}</b></td>`;
    if(lastEst.unverified.length){
      const wr=bt.insertRow();
      wr.innerHTML=`<td colspan="4" style="color:var(--bad); font-size:12px;">⚠ Placeholder prices (unverified): ${lastEst.unverified.map(fullName).join(", ")} — edit in Prices tab when real figures arrive.</td>`;
    }
  } else {
    kArea.textContent=kQuote.textContent=kCost.textContent="—";
    document.getElementById("kCostLabel").textContent="Total Cost";
  }
  // v8.13: say where an automatic glass figure comes from; any change ends the "when saved" note
  document.getElementById("glassNote").textContent = (lastEst && lastEst.glassAuto!==undefined)
    ? "Using your allowance: "+fmt(lastEst.glassAuto)+" \u00d7 "+lastEst.area.toLocaleString()+" sq ft = "+fmt(lastEst.glass)+". Type a cost above to override it for this job." : "";
  document.getElementById("projNote").textContent="";
  renderMargin(engineError);
  checkDocFresh();   // v8.4 (A)
  renderLook();      // v8.14
}

/* ---------------- look (v8.14): presentation only, no figures of its own ---------------- */
// A headline over the check, one-line summaries for the folded cards, and a bar
// showing where the cost goes. Everything is read from the estimate already computed.
function renderLook(){
  const e=lastEst, cls=marginBox.className.replace("margin-box","").trim();
  let state="safe", head="Safe to accept";
  if(!sets.length){ state="idle"; head="Add a window or door to start"; }
  else if(!e){ state="unsafe"; head="Check the sizes"; }
  else if(cls==="warn"){ state="warn"; head="Add the glass cost to finish the check"; }
  else if(cls==="unsafe"){ state="unsafe"; head="Below break-even"; }
  // One short line under the headline, from the same figures the full check uses
  // (the offer in force and the total cost). The full sentence stays in #marginBox
  // and is shown instead whenever there is no estimate to summarise.
  let detail="";
  if(e){
    const o=currentOffer(), m=o-e.total, pct=o ? (m/o*100) : 0, disc=Math.max(e.quote-o,0);
    const at = offerTyped() ? "At "+fmt(o)+(disc>0 ? " ("+fmt(disc)+" off)" : "") : "At the quoted price "+fmt(o);
    detail = m>0 ? at+" you keep "+fmt(m)+" ("+pct.toFixed(1)+"%)"+(e.glassMissing ? " before glass & accessories." : ".")
                 : at+" you lose "+(e.glassMissing ? "at least " : "")+fmt(-m)+".";
  }
  document.getElementById("verdict").className="verdict "+state+(detail ? " has-detail" : "");
  document.getElementById("verdictHead").textContent=head;
  document.getElementById("verdictDetail").textContent=detail;
  document.getElementById("noLines").hidden = sets.length>0;
  document.getElementById("costWrap").hidden = !e;
  if(e){
    const g = e.glassMissing ? 0 : e.glass;
    const seg=(id,v)=> v>0 ? `<div id="${id}" style="flex:${v}"></div>` : "";
    document.getElementById("costBar").innerHTML = seg("barMat",e.matCost)+seg("barLab",e.labor)+seg("barGls",g);
    document.getElementById("costLegend").textContent = "Aluminum "+fmt(e.matCost)+" \u00b7 Labor "+fmt(e.labor)+" \u00b7 Glass & accessories "+(e.glassMissing ? "not entered" : fmt(e.glass));
    const workers=num(sk.value,1000)+num(ss.value,1000)+num(lb.value,1000), d=num(days.value,10000);
    document.getElementById("laborSum").textContent = fmt(e.labor)+" \u00b7 "+d+(d===1 ? " day" : " days")+" \u00b7 "+workers+(workers===1 ? " worker" : " workers");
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
function currentOffer(){ return offerTyped() ? num(offerNum.value,1e12) : Math.round(lastEst.quote); }
// v8.3 (#4): glass & accessories count as entered only when the owner types a
// cost (0 is a valid answer). Blank, or anything that is not a number of 0 or
// more, means "not entered yet".
// v8.13: the price to print on the customer quotation when the owner has ticked
// "print this offer as the agreed price" and typed an offer above 0; otherwise null.
function agreedPrice(){
  const c=document.getElementById("useOffer");
  if(!(c && c.checked && offerTyped())) return null;
  const o=Math.round(num(offerNum.value,1e12)*100)/100;
  return o>0 ? o : null;
}
function glassEntered(){ const v=String(document.getElementById("glassCost").value).trim(); return v!=="" && isFinite(+v) && +v>=0; }

function renderMargin(engineError){
  const box=marginBox;
  if(engineError){ box.className="margin-box unsafe"; box.textContent="⚠ "+engineError; return; }
  if(!lastEst){ box.className="margin-box safe"; box.textContent="Add line items first."; return; }
  const typed=offerTyped(), o=currentOffer(), m=o-lastEst.total, pct=o?(m/o*100):0;
  const disc=lastEst.quote-o;
  const at = typed ? `At <b>${fmt(o)}</b> (discount ${fmt(Math.max(disc,0))})`
                   : `At the quoted price <b>${fmt(o)}</b> (no discount)`;
  // v8.3 (#4): without a glass & accessories cost the verdict is incomplete, so
  // it is never shown as SAFE. A loss stays a loss (glass can only add cost).
  if(lastEst.glassMissing){
    if(m>0){
      box.className="margin-box warn";
      box.innerHTML=`⚠ GLASS &amp; ACCESSORIES NOT ENTERED — ${at}, the margin before glass &amp; accessories is <b>${fmt(m)}</b> (${pct.toFixed(1)}%). Enter their cost above to complete the check.`;
    } else {
      box.className="margin-box unsafe";
      box.innerHTML=`✘ BELOW BREAK-EVEN — ${at}, the loss is at least <b>${fmt(-m)}</b> (glass &amp; accessories not entered yet).`;
    }
    return;
  }
  if(m>0){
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
}

/* ---------------- projects tab ---------------- */
async function saveProject(){
  if(!sets.length){ alert("Add line items first."); return; }
  const name = projName.value.trim() || "Untitled project";
  // v8.13: saving a project that was opened (or just saved) updates it, after asking;
  // Cancel keeps the old one and saves this as a separate project.
  const update = currentProject!==null && (await db.projects.get(currentProject.id)) &&
    confirm("Update the saved project \u201c"+currentProject.name+"\u201d? Press Cancel to keep it and save this as a separate project.");
  const rec = {
    name, saved: new Date().toISOString(),
    customer: custName.value.trim(),   // v8.9: shown after "To:" on the quotation
    series: document.getElementById("seriesSel").value,
    rate: +document.getElementById("rate").value||0,
    unit: unit(),
    sets: JSON.parse(JSON.stringify(sets)),
    labor: {days:+days.value, sk:+sk.value, ss:+ss.value, lb:+lb.value,
            rates:{sk:+skRate.value||0, ss:+ssRate.value||0, lb:+lbRate.value||0}},
    offer: offerTyped() ? num(offerNum.value,1e12) : null,   // null = no offer typed
    glass: glassEntered() ? num((document.getElementById("glassCost")||{}).value, 1e9) : null,   // v8.3: null = not entered
    glassEntered: glassEntered(),
    agreed: agreedPrice()!==null,   // v8.13: the offer is the price printed on the quotation
    snapshot: lastEst ? {quote:lastEst.quote, total:lastEst.total, area:lastEst.area} : null,
  };
  let id;
  if(update){ id=currentProject.id; await db.projects.put({...rec, id}); }
  else id=await db.projects.add(rec);
  currentProject={id, name};
  renderProjects();
  showTab("projects");
}

async function renderProjects(){
  const list=document.getElementById("projList");
  const rows=await db.projects.orderBy("saved").reverse().toArray();
  if(!rows.length){ list.innerHTML=`<div class="empty">No saved projects yet.</div>`; return; }
  list.innerHTML=rows.map(r=>`
    <div class="listrow">
      <div class="meta">
        <div class="t">${esc(r.name)}</div>
        <div class="s">${new Date(r.saved).toLocaleDateString()} · ${r.snapshot? (r.snapshot.area.toLocaleString()+" sqft · "+fmt(r.snapshot.quote)) : ""}</div>
      </div>
      <button class="ghost" onclick="openProject(${r.id})">Open</button>
      <button class="danger" onclick="deleteProject(${r.id})">✕</button>
    </div>`).join("");
}

async function openProject(id){
  const r=await db.projects.get(id);
  if(!r) return;
  resetDocument();   // v8 (#2): never leave another project's document on screen
  discardPhoto();    // v8.11: nor a photo reading meant for another estimate
  projName.value=r.name;
  custName.value=r.customer||"";   // v8.9
  document.getElementById("seriesSel").value=r.series;
  prices=(await activePrices(r.series)).map;
  document.getElementById("rate").value=r.rate;
  document.getElementById("unitSel").value=r.unit;
  sets=r.sets||[];
  days.value=r.labor.days; sk.value=r.labor.sk; ss.value=r.labor.ss; lb.value=r.labor.lb;
  if(r.labor.rates){ skRate.value=r.labor.rates.sk; ssRate.value=r.labor.rates.ss; lbRate.value=r.labor.rates.lb; }
  offerNum.value=r.offer||"";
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
  showTab("estimate");
}

async function deleteProject(id){
  if(confirm("Delete this saved project?")){ await db.projects.delete(id); if(currentProject && currentProject.id===id) currentProject=null; renderProjects(); }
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

async function updatePrice(sid, code, val){
  await db.prices.put({series:sid, code, price:num(val,1e8), updated:new Date().toISOString().slice(0,10), verified:true});
  if(document.getElementById("seriesSel").value===sid){
    prices=(await activePrices(sid)).map; render();
  }
  renderPriceTab();
}

async function updateRate(sid, val){
  const s=await db.series.get(sid);
  s.rate=num(val,1e7);
  await db.series.put(s);
  seriesList=await db.series.toArray();
  if(document.getElementById("seriesSel").value===sid){
    document.getElementById("rate").value=s.rate; render();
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
    const settings=(await db.settings.toArray()).filter(r=>r.key!=="aiKey");
    const data={app:"glasync", format:BACKUP_FORMAT, exported:new Date().toISOString(),
      series:await db.series.toArray(), prices:await db.prices.toArray(),
      projects:await db.projects.toArray(), settings};
    const blob=new Blob([JSON.stringify(data,null,1)],{type:"application/json"});
    const a=document.createElement("a");
    a.href=URL.createObjectURL(blob);
    a.download="glasync-backup-"+data.exported.slice(0,10)+".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href), 10000);
    st.textContent="Backup saved: "+data.projects.length+" project(s), "+data.prices.length+" prices. Keep the file somewhere safe.";
  }catch(e){ st.textContent="Backup failed: "+e.message; }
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
    if(!p || !ids.has(p.series) || !codes.has(p.code) || !isNum(p.price) || typeof p.verified!=="boolean" || typeof p.updated!=="string") return "a price entry is damaged";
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
  if(!confirm("Replace ALL prices, rates, projects and settings on this device with the backup from "+when+" ("+d.projects.length+" project(s))? This cannot be undone.")){
    st.textContent="Import cancelled. Nothing was changed."; return;
  }
  try{
    const key=await db.settings.get("aiKey");   // keep this device's AI key
    await db.transaction("rw", db.series, db.prices, db.projects, db.settings, async ()=>{
      await db.series.clear(); await db.prices.clear(); await db.projects.clear(); await db.settings.clear();
      await db.series.bulkPut(d.series); await db.prices.bulkPut(d.prices); await db.projects.bulkPut(d.projects);
      await db.settings.bulkPut(d.settings.filter(r=>r.key!=="aiKey"));
      if(key) await db.settings.put(key);
    });
  }catch(e){ st.textContent="Import failed: "+e.message+". Nothing was changed."; return; }
  location.reload();   // start again from the restored data
}

/* ---------------- generative layer (neural half) ---------------- */
function engineJSON(docType){
  // v8.10: used for the owner brief only (the customer quotation has no AI text)
  const rate=+document.getElementById("rate").value||0;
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
    base.material_cost = Math.round(lastEst.matCost);
    base.labor_cost = Math.round(lastEst.labor);
    base.glass_and_accessories_cost = lastEst.glassMissing ? null : Math.round(lastEst.glass);   // v8.3
    base.break_even_total = Math.round(lastEst.total);
    base.current_offer = currentOffer();
    base.margin_at_offer = Math.round(currentOffer() - lastEst.total);
    if(lastEst.glassMissing) base.note = "Glass and accessories cost has not been entered yet; break_even_total and margin_at_offer exclude it.";   // v8.3
  }
  return base;
}

function localQuoteTable(docType){
  // Jul 27 rule: customer documents NEVER show the per-sqft rate, areas,
  // or per-line amounts.
  const sidNow = document.getElementById("seriesSel").value;
  if(docType==="customer") return customerQuotation();
  const rate=+document.getElementById("rate").value||0;
  let rows = sets.map(s=>{
    // v8.12: billed area (each dimension rounded up to the next whole foot), the same rule as the quoted total
    const sq=ceilFt(s.w*12)*ceilFt(s.h*12)*s.q;
    return `<tr><td>${s.q} set(s) — ${dimNum(s.w)} × ${dimNum(s.h)} ${unit()}</td>
      <td class="r">${sq.toLocaleString()} sqft</td><td class="r">${fmt(sq*rate)}</td></tr>`;
  }).join("");
  const extra = `<tr><td colspan="2">Material cost</td><td class="r">${fmt(lastEst.matCost)}</td></tr>
      <tr><td colspan="2">Labor cost</td><td class="r">${fmt(lastEst.labor)}</td></tr>
      <tr><td colspan="2">Glass &amp; accessories</td><td class="r">${lastEst.glassMissing ? "not entered" : fmt(lastEst.glass)+(lastEst.glassAuto!==undefined ? " (allowance)" : "")}</td></tr>
      <tr><td colspan="2"><b>Break-even total${lastEst.glassMissing ? " (excl. glass &amp; accessories)" : ""}</b></td><td class="r"><b>${fmt(lastEst.total)}</b></td></tr>`;
  return `<table><thead><tr><th>Item</th><th class="r">Billed area</th><th class="r">Amount</th></tr></thead>
    <tbody>${rows}
    <tr><td colspan="2"><b>Quoted total @ ${fmt(rate)}/sqft</b></td><td class="r"><b>${fmt(lastEst.quote)}</b></td></tr>
    ${extra}</tbody></table>`;
}

// v8.9: the customer quotation, laid out like a shop's own printed quotation.
// v8.10: opening and closing are the owner's own words, the same on every quotation.
const QUOTE_OPENING = "We are pleased to submit our quotation for the supply and installation of the following aluminum works:";
const QUOTE_CLOSING = "We hope for your favorable approval of this quotation.";
function customerQuotation(){
  const opening=QUOTE_OPENING, closing=QUOTE_CLOSING;
  const v=(id)=>String(document.getElementById(id).value).trim();
  const series=(seriesList.find(x=>x.id===document.getElementById("seriesSel").value)||{}).label||"";
  const agreed=agreedPrice();   // v8.13
  const total = agreed!==null ? agreed : Math.round(lastEst.quote*100)/100;
  const pct=Math.min(100, num(v("downPct"),100));
  const down=Math.round(total*pct)/100, bal=Math.round((total-down)*100)/100;
  const terms = pct>=100 ? `Full payment (${pesos(total)}) upon acceptance of this quotation.`
              : pct<=0   ? `Full payment (${pesos(total)}) upon completion.`
              : `${pct}% down payment (${pesos(down)}) upon acceptance of this quotation, and ${+(100-pct).toFixed(2)}% balance (${pesos(bal)}) upon completion.`;
  const head=[v("bizName") && `<div class="q-name">${esc(v("bizName"))}</div>`,
              v("bizLine") && `<div class="q-line1">${esc(v("bizLine"))}</div>`,
              v("bizContact") && `<div class="q-contact">Contact No. ${esc(v("bizContact"))}</div>`].filter(Boolean).join("");
  const rows=sets.map((s,i)=>`<tr><td class="c">${i+1}</td><td>${s.label ? esc(s.label)+" \u2014 " : ""}${esc(series)} aluminum sliding window / door (2 panels)</td>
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
  if(!j || typeof j!=="object") throw new Error("the AI endpoint did not send a proper answer \u2014 check its address in the Prices tab \u2192 Settings.");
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
  if(!lastEst){ status.textContent = sets.length ? "Fix the problem shown under Negotiation Check first." : "Add line items first."; return; }
  // v8.10: the customer quotation is built entirely on the phone — no AI, no connection
  if(docType==="customer"){
    document.getElementById("quoteProse").textContent="";
    document.getElementById("quoteTable").innerHTML=customerQuotation();
    out.hidden=false;
    docState={type:"customer", sig:docSig("customer")};
    { const a=agreedPrice();   // v8.13
      status.textContent="Customer quotation ready"+(a!==null ? " at the agreed price "+fmt(a)+(a<=lastEst.total ? " \u2014 \u26a0 this is below break-even" : "") : "")+". Figures in the table are engine-computed."; }
    return;
  }
  if(!navigator.onLine){ status.textContent="Offline — document generation needs a connection. Estimation still works."; return; }
  const urlRow=await db.settings.get("aiUrl");
  const url=(urlRow&&urlRow.value)||"";
  if(!url){ status.textContent="Set the AI endpoint URL in the Prices tab → Settings first."; return; }
  status.textContent="Generating…";
  out.hidden=true; docState=null;   // v8.4 (A)
  const reqSig=docSig(docType);     // v8.4 (A): the data this document is made from
  // v8.7 (#8): the access key, if one is set, goes in a header (never in the URL)
  const keyRow=await db.settings.get("aiKey");
  const headers={"Content-Type":"application/json"};
  if(keyRow&&keyRow.value) headers["X-Glasync-Key"]=keyRow.value;
  try{
    const r=await fetch(url,{method:"POST",headers,
      body:JSON.stringify({type:docType, data:engineJSON(docType)})});
    if(r.status===401) throw new Error("the AI access key is missing or wrong (Prices tab \u2192 Settings).");   // v8.7 (#8)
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
  if(!d || typeof d!=="object" || !Array.isArray(d.items)) return "the reply has no list of items";
  if(d.items.length>200) return "the reply lists more than 200 items";
  const str=(x,n)=>(typeof x==="string" ? x : "").trim().slice(0,n);
  const size=(x)=>(typeof x==="number" && isFinite(x) && x>0) ? x : null;
  const given=(x)=>x!==null && x!==undefined;
  const items=d.items.map((it,i)=>{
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
  return {unit: PHOTO_UNITS.includes(d.unit) ? d.unit : "", items, notes: str(d.notes,500)};
}

function renderPhotoReview(){
  const box=document.getElementById("photoReview");
  if(!photoState){ box.hidden=true; document.getElementById("photoTable").tBodies[0].innerHTML=""; return; }
  document.getElementById("photoImg").src=photoState.img;
  document.getElementById("photoUnit").value=photoState.unit;
  const tb=document.getElementById("photoTable").tBodies[0]; tb.innerHTML="";
  photoState.items.forEach((it,i)=>{
    const read=`<b>${esc(it.desc)}</b>${it.detail ? " — "+esc(it.detail) : ""}`
      +(it.written ? `<div class="tag">Written: ${esc(it.written)}</div>` : "")
      +(it.unclear ? `<div class="pwarn">⚠ ${esc(it.unclear)}</div>` : "");
    if(it.kind!=="sliding_2panel"){
      tb.insertRow().innerHTML=`<td colspan="4" class="pread">${read}<div class="pwarn">Not computed — the app computes 2-panel sliding windows and doors only. Nothing is added for this item.</div></td>`;
      return;
    }
    tb.insertRow().innerHTML=`<td colspan="4" class="pread">${read}</td>`;
    tb.insertRow().innerHTML=`<td><input type="checkbox"${it.tick ? " checked" : ""} onchange="photoTick(${i},this.checked)"></td>
      <td><input type="number" class="pnum" value="${esc(it.w)}" oninput="photoEdit(${i},'w',this.value)"></td>
      <td><input type="number" class="pnum" value="${esc(it.h)}" oninput="photoEdit(${i},'h',this.value)"></td>
      <td><input type="number" class="pnum" value="${esc(it.q)}" oninput="photoEdit(${i},'q',this.value)"></td>`;
  });
  document.getElementById("photoNotes").textContent=(photoState.notes ? "On the photo: "+photoState.notes+"\n" : "")
    +"Check every size against the photo before adding — the AI can misread handwriting.";
  box.hidden=false;
}
function photoEdit(i, field, val){ if(photoState && photoState.items[i]) photoState.items[i][field]=String(val); }
function photoTick(i, on){ if(photoState && photoState.items[i]) photoState.items[i].tick=!!on; }

// Owner confirmation: only ticked 2-panel sliding lines, all checked first, all or nothing.
function addPhotoLines(){
  const st=document.getElementById("photoStatus");
  if(!photoState) return;
  const u=document.getElementById("photoUnit").value;
  if(!PHOTO_UNITS.includes(u)){ st.textContent="Choose the unit the sizes are written in (cm, mm, m, inches or feet). Nothing was added."; return; }
  const picked=photoState.items.map((it,i)=>({it,n:i+1})).filter(x=>x.it.kind==="sliding_2panel" && x.it.tick);
  if(!picked.length){ st.textContent="Tick the lines to add. Nothing was added."; return; }
  const lines=[], probs=[];
  for(const {it,n} of picked){
    const w=String(it.w).trim(), h=String(it.h).trim(), q=String(it.q).trim(), miss=[];
    if(!(w!=="" && isFinite(+w) && +w>0)) miss.push("width");
    if(!(h!=="" && isFinite(+h) && +h>0)) miss.push("height");
    if(!(q!=="" && Number.isInteger(+q) && +q>=1 && +q<=10000)) miss.push("quantity (a whole number from 1 to 10,000)");
    if(miss.length){ probs.push("item "+n+": "+miss.join(", ")); continue; }
    const wf=photoFeet(w,u), hf=photoFeet(h,u);
    if(!(wf*12>=0.00005 && hf*12>=0.00005)){ probs.push("item "+n+": a size is too small"); continue; }
    if(wf>21 || hf>21){ probs.push("item "+n+": a size is over 21 ft, longer than a stock bar — check the unit"); continue; }
    const label=/^Item \d+$/.test(it.desc) ? "" : String(it.desc).slice(0,60);   // v8.13: the label read from the photo
    lines.push({w:wf, h:hf, q:+q, n, label});
  }
  if(probs.length){ st.textContent="Nothing was added. Fix "+probs.join("; ")+"."; return; }
  const big=lines.filter(l=>l.w>15 || l.h>15);
  if(big.length && !confirm("Item "+big.map(l=>l.n).join(", ")+" has a size over 15 ft. Check the unit ("+u+"). Press OK to add anyway.")){
    st.textContent="Nothing was added."; return;
  }
  // v8.13: on an empty estimate the screen switches to the unit the sizes were written in
  if(!sets.length){ document.getElementById("unitSel").value = (u==="mm"||u==="m") ? "cm" : u; }
  for(const l of lines) sets.push(l.label ? {w:l.w, h:l.h, q:l.q, label:l.label} : {w:l.w, h:l.h, q:l.q});
  const other=photoState.items.filter(it=>it.kind!=="sliding_2panel").length;
  photoState=null; renderPhotoReview();
  render();
  st.textContent="Added "+lines.length+" line"+(lines.length===1 ? "" : "s")+" from the photo."
    +(unit()===u ? "" : " Sizes written in "+u+" are shown in "+({ft:"feet","in":"inches",cm:"cm"})[unit()]+".")
    +(other ? " "+other+" item"+(other===1 ? "" : "s")+" not computed (not a 2-panel sliding window or door)." : "");
}
function discardPhoto(){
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
  photoFile=file; photoTurns=0;
  await readPhotoNow();
}
async function rotatePhoto(){   // "Rotate & read again" (the AI reads sideways photos less reliably)
  if(!photoFile) return;
  photoTurns=(photoTurns+1)%4;
  await readPhotoNow();
}
async function readPhotoNow(){
  const st=document.getElementById("photoStatus");
  if(!navigator.onLine){ st.textContent="Offline — reading a photo needs a connection. You can still type the sizes."; return; }
  const urlRow=await db.settings.get("aiUrl");
  const url=(urlRow&&urlRow.value)||"";
  if(!url){ st.textContent="Set the AI endpoint URL in the Prices tab → Settings first."; return; }
  const token=++photoToken;
  photoState=null; renderPhotoReview();
  st.textContent="Reading the photo…";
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
      if(r.status===401) throw new Error("the AI access key is missing or wrong (Prices tab → Settings).");
      if(r.status===413) throw new Error("the photo is too large for the AI endpoint.");
      j=await aiJson(r);
    }catch(e){
      if(ctl && ctl.signal.aborted) throw new Error("the AI took too long to answer — try again, or type the sizes.");
      throw e;
    }finally{ if(timer) clearTimeout(timer); }
    if(token!==photoToken) return;   // a newer photo, Discard, New/Clear or Open came first
    // an AI endpoint older than worker v4 answers photo requests with its document-only message
    if(j.error) throw new Error(/^need \{type: customer\|owner/.test(j.error) ? "the AI endpoint is an older version that cannot read photos — paste the new glasync_worker.js into Cloudflare." : j.error);
    if(j.stop_reason==="max_tokens"){ st.textContent="The AI reply was cut off. Nothing was added — try again, or type the sizes."; return; }
    const reading=photoParse(j.text);
    if(typeof reading==="string"){ st.textContent="The AI reply could not be used ("+reading+"). Nothing was added — type the sizes instead."; return; }
    if(!reading.items.length){ st.textContent="No windows or doors were read from the photo. Nothing was added."; return; }
    photoState={img:data, ...reading};
    renderPhotoReview();
    const n=reading.items.filter(it=>it.kind==="sliding_2panel").length;
    st.textContent="Read "+reading.items.length+" item"+(reading.items.length===1 ? "" : "s")+": "+n+" can be added (2-panel sliding), "+(reading.items.length-n)+" cannot. Tick each line after checking it against the photo, then press Add.";
  }catch(e){
    if(token!==photoToken) return;
    st.textContent="Reading failed: "+e.message;
  }
}

/* ---------------- shell ---------------- */
function showTab(name){
  for(const t of ["estimate","projects","prices"]){
    document.getElementById("tab-"+t).hidden = (t!==name);
    document.getElementById("nav-"+t).classList.toggle("active", t===name);
  }
}

function updateNet(){ document.getElementById("netdot").classList.toggle("off", !navigator.onLine); }
window.addEventListener("online", updateNet);
window.addEventListener("offline", updateNet);

for(const id of ["days","sk","ss","lb","rate","skRate","ssRate","lbRate","glassCost"])
  document.getElementById(id).addEventListener("input", render);
document.getElementById("unitSel").addEventListener("change", render);
document.getElementById("offerNum").addEventListener("input", ()=>{ renderMargin(); checkDocFresh(); renderLook(); });   // v8.4 (A), v8.14
document.getElementById("projName").addEventListener("input", checkDocFresh);   // v8.4 (A): name appears in documents
document.getElementById("custName").addEventListener("input", checkDocFresh);   // v8.9: customer name is on the quotation
document.getElementById("useOffer").addEventListener("change", checkDocFresh);  // v8.13: the agreed price is on the quotation

if("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
updateNet();
loadAll();
