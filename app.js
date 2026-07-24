/* =====================================================================
   GLASYNC PWA — app.js
   Deterministic estimation engine (validated v2 logic) + offline
   persistence via IndexedDB (Dexie). The engine never requires network.
   ===================================================================== */

const STOCK = 252; // 21 ft, confirmed (family interview #5)
const PARTS = [
  ["HAMBA","Hamba 1¾×4 (frame)",4,"HW"],
  ["DJ","Double Jamb",2,"H"],
  ["DH","Double Head",1,"W"],
  ["DS","Double Seal",1,"W"],
  ["IL","Interlocker",2,"H"],
  ["LS","Lockstile",2,"H"],
  ["TB","Top-Bottom",2,"W"],
];
// Series list + default rates (Interview #6, Baguio Jul 2026). Editable.
const DEFAULT_SERIES = [
  { id:"798", label:"Series 798", rate:350 },
  { id:"premium", label:"Premium series", rate:395 },
];
// Bar prices. PREMIUM/900 seeded from actual supplier receipts
// (Jun 23-24 + Kings order Jul 15, 2026): Hamba 1150, DH 1055,
// DJ 885, LS 912, IL 885. DS and TB remain UNVERIFIED placeholders
// (no receipt line yet) - edit in Prices tab when confirmed.
// 798 sliding-profile prices still pending entirely (placeholders).
const DEFAULT_PRICES_BY_SERIES = {
  "798":     { HAMBA:800,  DJ:700, DH:700,  DS:700, IL:750, LS:750, TB:700 },
  "premium": { HAMBA:1150, DJ:885, DH:1055, DS:1055, IL:885, LS:912, TB:800 },
};

/* ---------------- persistence ---------------- */
const db = new Dexie("glasync");
db.version(1).stores({
  prices: "[series+code]",       // {series, code, price, updated}
  series: "id",                  // {id, label, rate}
  projects: "++id, name, saved", // {id, name, saved, series, rate, unit, sets, labor, offer, snapshot}
  settings: "key",               // {key, value}
});

let sets = [];          // internal storage in feet
let lastEst = null;
let prices = {};        // active series' prices {code: price}
let seriesList = [];

async function loadAll(){
  // seed on first run
  if(await db.series.count() === 0){
    await db.series.bulkPut(DEFAULT_SERIES);
    const now = new Date().toISOString().slice(0,10);
    for(const s of DEFAULT_SERIES)
      for(const [code] of PARTS)
        await db.prices.put({series:s.id, code,
          price:(DEFAULT_PRICES_BY_SERIES[s.id]||{})[code]??0, updated:now});
  }
  seriesList = await db.series.toArray();
  const sSel = document.getElementById("seriesSel");
  const pSel = document.getElementById("priceSeriesSel");
  sSel.innerHTML = pSel.innerHTML = seriesList.map(s=>`<option value="${s.id}">${s.label}</option>`).join("");
  sSel.onchange = seriesChanged;
  pSel.onchange = renderPriceTab;
  const red = await db.settings.get("reduction");
  if(red) document.getElementById("reduction").value = red.value;
  const aiu = await db.settings.get("aiUrl");
  if(aiu) document.getElementById("aiUrl").value = aiu.value || "";
  const lr = await db.settings.get("laborRates");
  if(lr&&lr.value){ skRate.value=lr.value.sk; ssRate.value=lr.value.ss; lbRate.value=lr.value.lb; }
  await seriesChanged();
  renderPriceTab();
  renderProjects();
}

async function activePrices(seriesId){
  const rows = await db.prices.where("series").equals(seriesId).toArray();
  const map = {}; let latest = "";
  for(const r of rows){ map[r.code]=r.price; if(r.updated>latest) latest=r.updated; }
  return {map, latest};
}

async function seriesChanged(){
  const sid = document.getElementById("seriesSel").value;
  const s = seriesList.find(x=>x.id===sid);
  document.getElementById("rate").value = s ? s.rate : 0;
  prices = (await activePrices(sid)).map;
  render();
}

async function persistSettings(){
  await db.settings.put({key:"reduction", value:+document.getElementById("reduction").value||0});
  await db.settings.put({key:"aiUrl", value:document.getElementById("aiUrl").value.trim()});
  await db.settings.put({key:"laborRates", value:{sk:+skRate.value||0, ss:+ssRate.value||0, lb:+lbRate.value||0}});
}

/* ---------------- engine (validated v2 logic) ---------------- */
function barsNeeded(cuts){
  const bars=[];
  cuts.sort((a,b)=>b-a);
  for(const c of cuts){
    let placed=false;
    for(let i=0;i<bars.length;i++){ if(bars[i]>=c){ bars[i]-=c; placed=true; break; } }
    if(!placed){ if(c>STOCK) throw new Error("A required cut ("+(c/12).toFixed(1)+" ft) exceeds the 21-ft stock bar. Check dimensions and the ft/in unit setting."); bars.push(STOCK-c); }
  }
  return bars.length;
}

function compute(){
  const red = Math.max(0, +document.getElementById("reduction").value||0);
  const rate = +document.getElementById("rate").value||0;
  const allCuts={}; let area=0;
  for(const s of sets){
    area += s.w*s.h*s.q;
    const hI=s.h*12, wI=s.w*12;
    for(const [code,,pcs,basis] of PARTS){
      const arr = allCuts[code] ??= [];
      for(let n=0;n<s.q;n++){
        if(basis==="HW"){ arr.push(hI,hI,wI,wI); }
        else { const d=Math.max(0,(basis==="H"?hI:wI)-red); for(let k=0;k<pcs;k++) arr.push(d); }
      }
    }
  }
  let matCost=0; const bom=[];
  for(const [code,name] of PARTS){
    const cuts=allCuts[code]||[];
    const bars=cuts.length? barsNeeded([...cuts]):0;
    const cost=bars*(prices[code]||0);
    matCost+=cost;
    bom.push({code,name,cuts:cuts.length,bars,cost});
  }
  const labor=(+days.value)*((+sk.value)*(+skRate.value||0)+(+ss.value)*(+ssRate.value||0)+(+lb.value)*(+lbRate.value||0));
  return {area, quote:area*rate, bom, matCost, labor, total:matCost+labor};
}

/* ---------------- estimate tab UI ---------------- */
function unit(){ return document.getElementById("unitSel").value; }
function toFeet(v){ return unit()==="in" ? v/12 : v; }
function disp(vFt){ return unit()==="in" ? vFt*12 : vFt; }
function fmt(n){ return "₱"+Math.round(n).toLocaleString(); }

function addSet(){
  const w=toFeet(+inW.value), h=toFeet(+inH.value), q=+inQ.value;
  if(!(w>0&&h>0&&q>0)) return;
  if(unit()==="ft" && (w>15||h>15) &&
     !confirm("That dimension is over 15 ft — did you mean INCHES? Press OK to add it as feet anyway.")){
    return;
  }
  sets.push({w,h,q}); inW.value=inH.value=""; inQ.value=1; render();
}
function delSet(i){ sets.splice(i,1); render(); }

function render(){
  const u=unit();
  document.getElementById("thW").textContent="W ("+u+")";
  document.getElementById("thH").textContent="H ("+u+")";
  const tb=setsTable.tBodies[0]; tb.innerHTML="";
  sets.forEach((s,i)=>{
    tb.insertRow().innerHTML=`<td>${+disp(s.w).toFixed(1)}</td><td>${+disp(s.h).toFixed(1)}</td><td>${s.q}</td>
      <td><button class="del" onclick="delSet(${i})">✕</button></td>`;
  });
  let engineError = null;
  try { lastEst = sets.length? compute():null; }
  catch(e){ lastEst = null; engineError = e.message; }
  const bt=bomTable.tBodies[0]; bt.innerHTML="";
  if(lastEst){
    kArea.textContent=lastEst.area.toLocaleString()+" sqft";
    kQuote.textContent=fmt(lastEst.quote);
    kCost.textContent=fmt(lastEst.total);
    for(const r of lastEst.bom){
      bt.insertRow().innerHTML=`<td>${r.code}</td><td class="r">${r.cuts}</td>
        <td class="r"><b>${r.bars}</b></td><td class="r">${fmt(r.cost)}</td>`;
    }
    const tr=bt.insertRow();
    tr.innerHTML=`<td colspan="3"><b>Materials</b> · Labor ${fmt(lastEst.labor)}</td>
      <td class="r"><b>${fmt(lastEst.matCost)}</b></td>`;
    if(offerNum.value==="") offerNum.value=Math.round(lastEst.quote);
  } else {
    kArea.textContent=kQuote.textContent=kCost.textContent="—";
  }
  renderMargin(engineError);
}

function renderMargin(engineError){
  const box=marginBox;
  if(engineError){ box.className="margin-box unsafe"; box.textContent="⚠ "+engineError; return; }
  if(!lastEst){ box.className="margin-box safe"; box.textContent="Add line items first."; return; }
  const o=+offerNum.value||0, m=o-lastEst.total, pct=o?(m/o*100):0;
  const disc=lastEst.quote-o;
  if(m>0){
    box.className="margin-box safe";
    box.innerHTML=`✔ SAFE — At <b>${fmt(o)}</b> (discount ${fmt(Math.max(disc,0))}), margin <b>${fmt(m)}</b> (${pct.toFixed(1)}%).`;
  } else {
    box.className="margin-box unsafe";
    box.innerHTML=`✘ BELOW BREAK-EVEN — At <b>${fmt(o)}</b> the loss is <b>${fmt(-m)}</b>.`;
  }
}

function clearEstimate(){
  sets=[]; projName.value=""; offerNum.value=""; render();
}

/* ---------------- projects tab ---------------- */
async function saveProject(){
  if(!sets.length){ alert("Add line items first."); return; }
  const name = projName.value.trim() || "Untitled project";
  await db.projects.add({
    name, saved: new Date().toISOString(),
    series: document.getElementById("seriesSel").value,
    rate: +document.getElementById("rate").value||0,
    unit: unit(),
    sets: JSON.parse(JSON.stringify(sets)),
    labor: {days:+days.value, sk:+sk.value, ss:+ss.value, lb:+lb.value,
            rates:{sk:+skRate.value||0, ss:+ssRate.value||0, lb:+lbRate.value||0}},
    offer: +offerNum.value||0,
    snapshot: lastEst ? {quote:lastEst.quote, total:lastEst.total, area:lastEst.area} : null,
  });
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
        <div class="t">${r.name}</div>
        <div class="s">${new Date(r.saved).toLocaleDateString()} · ${r.snapshot? (r.snapshot.area.toLocaleString()+" sqft · "+fmt(r.snapshot.quote)) : ""}</div>
      </div>
      <button class="ghost" onclick="openProject(${r.id})">Open</button>
      <button class="danger" onclick="deleteProject(${r.id})">✕</button>
    </div>`).join("");
}

async function openProject(id){
  const r=await db.projects.get(id);
  if(!r) return;
  projName.value=r.name;
  document.getElementById("seriesSel").value=r.series;
  prices=(await activePrices(r.series)).map;
  document.getElementById("rate").value=r.rate;
  document.getElementById("unitSel").value=r.unit;
  sets=r.sets||[];
  days.value=r.labor.days; sk.value=r.labor.sk; ss.value=r.labor.ss; lb.value=r.labor.lb;
  if(r.labor.rates){ skRate.value=r.labor.rates.sk; ssRate.value=r.labor.rates.ss; lbRate.value=r.labor.rates.lb; }
  offerNum.value=r.offer||"";
  render();
  showTab("estimate");
}

async function deleteProject(id){
  if(confirm("Delete this saved project?")){ await db.projects.delete(id); renderProjects(); }
}

/* ---------------- prices tab ---------------- */
async function renderPriceTab(){
  const sid=document.getElementById("priceSeriesSel").value || (seriesList[0]&&seriesList[0].id);
  if(!sid) return;
  const {map, latest}=await activePrices(sid);
  const pt=priceTable.tBodies[0]; pt.innerHTML="";
  for(const [code,name] of PARTS){
    pt.insertRow().innerHTML=`<td>${name}</td><td class="r">
      <input class="price" type="number" value="${map[code]??0}"
        onchange="updatePrice('${sid}','${code}',this.value)"></td>`;
  }
  document.getElementById("priceUpdated").textContent = latest? ("Last updated: "+latest) : "";
  const rt=rateTable.tBodies[0]; rt.innerHTML="";
  for(const s of seriesList){
    rt.insertRow().innerHTML=`<td>${s.label}</td><td class="r">
      <input class="price" type="number" value="${s.rate}"
        onchange="updateRate('${s.id}',this.value)"></td>`;
  }
}

async function updatePrice(sid, code, val){
  await db.prices.put({series:sid, code, price:+val||0, updated:new Date().toISOString().slice(0,10)});
  if(document.getElementById("seriesSel").value===sid){
    prices=(await activePrices(sid)).map; render();
  }
  renderPriceTab();
}

async function updateRate(sid, val){
  const s=await db.series.get(sid);
  s.rate=+val||0;
  await db.series.put(s);
  seriesList=await db.series.toArray();
  if(document.getElementById("seriesSel").value===sid){
    document.getElementById("rate").value=s.rate; render();
  }
}


/* ---------------- generative layer (neural half) ----------------
   The engine's computed figures are the ONLY numeric source. The LLM
   returns prose; all numeric tables below are rendered locally from
   lastEst, so generated text can never alter a figure. */
function engineJSON(docType){
  const rate=+document.getElementById("rate").value||0;
  const base={
    project: projName.value.trim()||"Untitled project",
    unit: unit(),
    line_items: sets.map(s=>({width_ft:s.w, height_ft:s.h, quantity:s.q})),
    total_sqft: lastEst.area,
    rate_per_sqft: rate,
    quoted_price: Math.round(lastEst.quote),
  };
  if(docType==="owner"){
    base.bill_of_materials = lastEst.bom.map(r=>({profile:r.name, bars:r.bars, cost:Math.round(r.cost)}));
    base.material_cost = Math.round(lastEst.matCost);
    base.labor_cost = Math.round(lastEst.labor);
    base.break_even_total = Math.round(lastEst.total);
    base.current_offer = +offerNum.value||0;
    base.margin_at_offer = Math.round((+offerNum.value||0) - lastEst.total);
  }
  return base;
}

function localQuoteTable(docType){
  const rate=+document.getElementById("rate").value||0;
  let rows = sets.map(s=>{
    const sq=s.w*s.h*s.q;
    return `<tr><td>${s.q} set(s) — ${+(disp(s.w)).toFixed(1)} × ${+(disp(s.h)).toFixed(1)} ${unit()}</td>
      <td class="r">${sq.toLocaleString()} sqft</td><td class="r">${fmt(sq*rate)}</td></tr>`;
  }).join("");
  let extra = "";
  if(docType==="owner"){
    extra = `<tr><td colspan="2">Material cost</td><td class="r">${fmt(lastEst.matCost)}</td></tr>
      <tr><td colspan="2">Labor cost</td><td class="r">${fmt(lastEst.labor)}</td></tr>
      <tr><td colspan="2"><b>Break-even total</b></td><td class="r"><b>${fmt(lastEst.total)}</b></td></tr>`;
  }
  return `<table><thead><tr><th>Item</th><th class="r">Area</th><th class="r">Amount</th></tr></thead>
    <tbody>${rows}
    <tr><td colspan="2"><b>Quoted total @ ${fmt(rate)}/sqft</b></td><td class="r"><b>${fmt(lastEst.quote)}</b></td></tr>
    ${extra}</tbody></table>`;
}

async function generateDoc(docType){
  const status=document.getElementById("genStatus");
  const out=document.getElementById("quoteOut");
  if(!lastEst){ status.textContent="Add line items first."; return; }
  if(!navigator.onLine){ status.textContent="Offline — document generation needs a connection. Estimation still works."; return; }
  const urlRow=await db.settings.get("aiUrl");
  const url=(urlRow&&urlRow.value)||"";
  if(!url){ status.textContent="Set the AI endpoint URL in the Prices tab → Settings first."; return; }
  status.textContent="Generating…";
  out.hidden=true;
  try{
    const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({type:docType, data:engineJSON(docType)})});
    const j=await r.json();
    if(j.error) throw new Error(j.error);
    document.getElementById("quoteProse").textContent=j.text||"";
    document.getElementById("quoteTable").innerHTML=localQuoteTable(docType);
    out.hidden=false;
    status.textContent=(docType==="customer"?"Customer quotation":"Owner brief")+" generated. Figures in the table are engine-computed.";
  }catch(e){
    status.textContent="Generation failed: "+e.message;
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

for(const id of ["days","sk","ss","lb","rate","skRate","ssRate","lbRate"])
  document.getElementById(id).addEventListener("input", render);
document.getElementById("unitSel").addEventListener("change", render);

if("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
updateNet();
loadAll();
