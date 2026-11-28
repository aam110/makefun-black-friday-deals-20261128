// finder.js — renders the ledger and runs every filter.
// Pure filter logic lives in filterDeals so it can be tested without a DOM;
// renderLedger owns the DOM. Filters read from the URL on load
// (?q=&cat=&store=&min=&verdict=&sort=) so a filtered view is a real view.

import { DEALS, MATCHUPS, CHECKED_LABEL, CHECKED_SHORT } from "./deals.js";
import { discountPct, scoreFor, verdictLabel, VERDICTS, storeUrl, money } from "./verdicts.js";

export const STORES = ["Amazon", "Walmart", "Best Buy", "Target", "Samsung", "Dell", "B&H Photo", "Newegg", "Home Depot"];
export const CATEGORIES = [...new Set(DEALS.map((d) => d.cat))].sort();

export function filterDeals(list, f) {
  const q = (f.q || "").trim().toLowerCase();
  return list.filter((d) => {
    if (q && !(d.product.toLowerCase().includes(q) || d.store.toLowerCase().includes(q) || d.note.toLowerCase().includes(q))) return false;
    if (f.cat && f.cat !== "all" && d.cat !== f.cat) return false;
    if (f.store && f.store !== "all" && d.store !== f.store) return false;
    if (f.min && discountPct(d) < Number(f.min)) return false;
    if (f.verdict && f.verdict !== "all" && d.verdict !== f.verdict) return false;
    return true;
  });
}

export function sortDeals(list, sort) {
  const arr = [...list];
  if (sort === "score") arr.sort((a, b) => scoreFor(b) - scoreFor(a) || discountPct(b) - discountPct(a));
  else if (sort === "discount") arr.sort((a, b) => discountPct(b) - discountPct(a) || scoreFor(b) - scoreFor(a));
  else if (sort === "saving") arr.sort((a, b) => b.usual - b.sale - (a.usual - a.sale));
  else if (sort === "price-asc") arr.sort((a, b) => a.sale - b.sale);
  else if (sort === "price-desc") arr.sort((a, b) => b.sale - a.sale);
  return arr;
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function trailHtml(deal) {
  const pts = deal.trail;
  const min = Math.min(...pts.map((p) => p[1]));
  const max = Math.max(...pts.map((p) => p[1]));
  const span = max - min || 1;
  const W = 100, H = 30, PAD = 5;
  const xy = pts.map(([date, price], i) => {
    const x = pts.length === 1 ? W / 2 : PAD + (i / (pts.length - 1)) * (W - 2 * PAD);
    const y = PAD + (1 - (price - min) / span) * (H - 2 * PAD);
    return [x.toFixed(1), y.toFixed(1)];
  });
  const line = xy.map((p) => p.join(",")).join(" ");
  const dots = xy
    .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="3.2" fill="${i === pts.length - 1 ? "#1e4632" : "#fffdf6"}" stroke="#1e4632" stroke-width="1.6"/>`)
    .join("");
  const labels = pts.map(([date, price]) => `<span><b>${money(price)}</b><i>${esc(date)}</i></span>`).join("");
  return `<div class="trail" aria-label="Price trail: ${pts.map(([d, p]) => d + " " + money(p)).join(", ")}"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${line}" fill="none" stroke="#1e4632" stroke-width="1.8"/>${dots}</svg><div class="trail-labels">${labels}</div></div>`;
}

function cardHtml(d) {
  const pct = discountPct(d);
  const score = scoreFor(d);
  const v = VERDICTS[d.verdict];
  const save = d.usual - d.sale;
  return `<article class="card verdict-${d.verdict}" data-id="${d.id}">
    <div class="card-top"><span class="store">${esc(d.store)}</span><span class="cat">${esc(d.cat)}</span><span class="stamp">${v.short}</span></div>
    <h3>${esc(d.product)}</h3>
    <div class="prices"><span class="sale">${money(d.sale)}</span><span class="usual"><s>${money(d.usual)}</s></span><span class="pct">−${pct}%</span></div>
    <div class="save-line">You save ${money(save)} · Deal score <b>${score}/100</b></div>
    <div class="scorebar"><span style="width:${score}%"></span></div>
    ${trailHtml(d)}
    <p class="why"><b>Why ${v.label.toLowerCase()}:</b> ${esc(d.note)}</p>
    <div class="card-foot"><span class="checked">Checked ${CHECKED_SHORT}</span><span class="src" title="${esc(d.source)}">Source: ${esc(d.source)}</span></div>
    <a class="buy" href="${storeUrl(d.store, d.product)}" target="_blank" rel="noopener">View at ${esc(d.store)} ↗</a>
  </article>`;
}

function matchupHtml(m) {
  const rows = m.rows
    .map(([store, price]) => {
      const low = price === Math.min(...m.rows.map((r) => r[1]));
      return `<tr class="${low ? "cheapest" : ""}"><td>${esc(store)}</td><td class="m-price">${money(price)}</td><td>${low ? "★ cheapest" : ""}</td></tr>`;
    })
    .join("");
  return `<section class="matchup"><h3>${esc(m.product)}</h3><table><tbody>${rows}</tbody></table><p class="best">Best: ${esc(m.best)}</p></section>`;
}

function countsHtml() {
  const total = DEALS.length;
  const byVerdict = {};
  for (const d of DEALS) byVerdict[d.verdict] = (byVerdict[d.verdict] || 0) + 1;
  const sources = new Set(DEALS.map((d) => d.source)).size;
  const newLows = byVerdict["new-low"] || 0;
  const biggest = Math.max(...DEALS.map(discountPct));
  const saved = DEALS.reduce((s, d) => s + (d.usual - d.sale), 0);
  return { total, byVerdict, sources, newLows, biggest, saved };
}

export function renderLedger(root) {
  const c = countsHtml();
  const tax = Object.keys(VERDICTS)
    .map(
      (k) =>
        `<button class="tax-chip verdict-${k}" data-verdict="${k}" type="button"><b>${c.byVerdict[k] || 0}</b> ${VERDICTS[k].label}</button>`,
    )
    .join("");
  root.innerHTML = `
  <header class="masthead">
    <div class="mast-rule">BLACK FRIDAY · 28 NOVEMBER 2026 · PRICE LEDGER Nº 01</div>
    <h1>The Tally Ledger</h1>
    <p class="tagline">Every deal below was priced, checked and stamped by hand — including the ones that are not much of a deal.</p>
    <p class="checked-line">All ${c.total} prices re-checked <b>${CHECKED_LABEL}</b> · ${STORES.length} stores · ${c.sources} named sources</p>
    <div class="stat-strip">
      <div><b>${c.total}</b><span>deals checked</span></div>
      <div><b>${STORES.length}</b><span>stores</span></div>
      <div><b>${c.newLows}</b><span>new lows</span></div>
      <div><b>−${c.biggest}%</b><span>biggest cut</span></div>
      <div><b>${money(c.saved)}</b><span>total saving</span></div>
      <div><b>${MATCHUPS.length}</b><span>cross-store matchups</span></div>
    </div>
  </header>

  <section class="taxonomy" aria-label="Evidence taxonomy">
    <h2>Evidence ledger — what each stamp means</h2>
    <div class="tax-row">${tax}</div>
    <p class="tax-note">Tap a stamp to filter the ledger to it. Scores run 0–100 and blend discount depth with evidence strength: a new low at 40%+ off scores 90+, a routine 10% cut scores in the 50s, an inflated claim loses about 20 points, and an unconfirmed price caps at 59. A deal that could not be re-confirmed today is stamped Limited Evidence, never given a confident score.</p>
  </section>

  <section class="controls" aria-label="Search and filters">
    <input id="q" type="search" placeholder="Search products, stores…" aria-label="Search deals">
    <select id="cat" aria-label="Category"><option value="all">All categories</option>${CATEGORIES.map((x) => `<option>${esc(x)}</option>`).join("")}</select>
    <select id="store" aria-label="Store"><option value="all">All stores</option>${STORES.map((x) => `<option>${esc(x)}</option>`).join("")}</select>
    <select id="min" aria-label="Minimum discount"><option value="0">Any discount</option><option value="20">20% off or more</option><option value="30">30% off or more</option><option value="40">40% off or more</option><option value="50">50% off or more</option></select>
    <select id="verdict" aria-label="Verdict"><option value="all">All verdicts</option>${Object.keys(VERDICTS).map((k) => `<option value="${k}">${VERDICTS[k].label}</option>`).join("")}</select>
    <select id="sort" aria-label="Sort"><option value="score">Sort: best score</option><option value="discount">Sort: biggest % off</option><option value="saving">Sort: biggest saving</option><option value="price-asc">Sort: price low → high</option><option value="price-desc">Sort: price high → low</option></select>
  </section>
  <p class="count-line" aria-live="polite"><span id="count-text"></span> <button id="reset" type="button" hidden>Clear filters ✕</button></p>

  <main id="grid" class="grid" aria-label="Deals"></main>

  <section id="matchups" class="matchups">
    <h2>Same product, every store</h2>
    <p class="section-note">Nine products priced at two or more stores, side by side, from the same ledger rows above. The cheapest cell is starred.</p>
    <div class="matchup-grid">${MATCHUPS.map(matchupHtml).join("")}</div>
  </section>

  <footer class="ledger-foot">
    <h2>How this ledger was made</h2>
    <p>Each price was read from the named source on 28 Nov 2026 (28 Nov 2026) — a deals roundup or the store's own page that names the store. Where a store page blocks automated reads, the card's link goes to that store's own search for the exact product, not a guessed product page. Discounts are computed from the two prices on the card, so they always add up. Two deals carry a Limited Evidence stamp because their prices come from a 27 Nov report that could not be re-confirmed this morning; three carry an Inflated Discount stamp because the claimed saving does not survive a check against the street price. Nothing here is invented, and no price is older than the sale itself.</p>
    <p class="fine">Prices can change and stock can run out — check the price at the store before you buy. Black Friday 2026: Fri 27 Nov · Cyber Monday: Mon 30 Nov. The Tally Ledger is an independent price ledger, not affiliated with any store named here.</p>
  </footer>`;
}

function readState() {
  return {
    q: document.getElementById("q").value,
    cat: document.getElementById("cat").value,
    store: document.getElementById("store").value,
    min: document.getElementById("min").value,
    verdict: document.getElementById("verdict").value,
    sort: document.getElementById("sort").value,
  };
}

function applyFilters() {
  const f = readState();
  const list = sortDeals(filterDeals(DEALS, f), f.sort);
  const grid = document.getElementById("grid");
  grid.innerHTML = list.length
    ? list.map(cardHtml).join("")
    : `<p class="empty">No deals match those filters. Loosen one and the ledger fills again.</p>`;
  document.getElementById("count-text").textContent = `Showing ${list.length} of ${DEALS.length} deals`;
  const active =
    f.q.trim() !== "" || f.cat !== "all" || f.store !== "all" || f.min !== "0" || f.verdict !== "all" || f.sort !== "score";
  document.getElementById("reset").hidden = !active;
  const url = new URL(window.location.href);
  for (const [k, v] of Object.entries({ q: f.q, cat: f.cat, store: f.store, min: f.min, verdict: f.verdict, sort: f.sort })) {
    if (v && v !== "all" && v !== "0" && v !== "score") url.searchParams.set(k, v);
    else url.searchParams.delete(k);
  }
  window.history.replaceState(null, "", url);
}

export function initLedger() {
  const root = document.getElementById("app");
  renderLedger(root);
  const params = new URLSearchParams(window.location.search);
  const set = (id, val) => {
    if (val !== null && val !== undefined && val !== "") document.getElementById(id).value = val;
  };
  set("q", params.get("q"));
  set("cat", params.get("cat"));
  set("store", params.get("store"));
  set("min", params.get("min"));
  set("verdict", params.get("verdict"));
  set("sort", params.get("sort"));
  for (const id of ["q", "cat", "store", "min", "verdict", "sort"]) {
    document.getElementById(id).addEventListener("input", applyFilters);
    document.getElementById(id).addEventListener("change", applyFilters);
  }
  document.getElementById("reset").addEventListener("click", () => {
    document.getElementById("q").value = "";
    for (const id of ["cat", "store", "verdict"]) document.getElementById(id).value = "all";
    document.getElementById("min").value = "0";
    document.getElementById("sort").value = "score";
    applyFilters();
  });
  document.querySelectorAll(".tax-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const sel = document.getElementById("verdict");
      sel.value = sel.value === chip.dataset.verdict ? "all" : chip.dataset.verdict;
      applyFilters();
      document.getElementById("grid").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
  applyFilters();
  if (params.get("shot") === "matchups") {
    document.getElementById("matchups").scrollIntoView();
  }
  if (params.get("shot") === "phone") {
    document.querySelector(".masthead").scrollIntoView();
  }
}

if (typeof document !== "undefined" && document.getElementById("app")) {
  initLedger();
}
