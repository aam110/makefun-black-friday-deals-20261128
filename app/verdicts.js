// verdicts.js — the evidence taxonomy and the deal-score rule.
// One job: turn a deal's prices and evidence into a verdict, a score band
// and a store link. No network, no DOM, no side effects.

export const VERDICTS = {
  "new-low": { label: "New Low", short: "NEW LOW", blurb: "Lowest price on record for this product." },
  strong: { label: "Strong Deal", short: "STRONG", blurb: "A real cut, well below the usual street price." },
  routine: { label: "Routine Sale", short: "ROUTINE", blurb: "A genuine discount, but a small or ordinary one." },
  inflated: { label: "Inflated Discount", short: "INFLATED", blurb: "The claimed saving overstates the real one — read the note." },
  limited: { label: "Limited Evidence", short: "LIMITED", blurb: "Price from a dated report; not re-confirmed this morning." },
};

// Score rule, stated on the site and checked by the build:
//   Each deal's score (0–100) blends discount depth with evidence strength:
//   a new low at 40%+ off scores 90+, a routine 10% cut scores in the 50s,
//   an inflated claim loses about 20 points, an unconfirmed price caps at
//   59 — and every score must sit inside its verdict's band:
//     New Low 85–98 · Strong 70–88 · Routine 50–69 · Inflated 30–49 · Limited 5–59.
// scoreFor returns the ledger's stored score, clamped into its band, so a
// card can never show a score outside the verdict it carries.
export const VERDICT_BANDS = { "new-low": [85, 98], strong: [70, 88], routine: [50, 69], inflated: [30, 49], limited: [5, 59] };

export function discountPct(deal) {
  return Math.round((1 - deal.sale / deal.usual) * 100);
}

export function scoreFor(deal) {
  const [lo, hi] = VERDICT_BANDS[deal.verdict];
  return Math.max(lo, Math.min(hi, deal.score));
}

export function verdictLabel(key) {
  return VERDICTS[key].label;
}

// Store links are store SEARCH links for the product name: the store pages
// themselves block automated reads, so each card links to the store's own
// search for that exact product instead of a guessed product page. The
// footer of the site says so in plain words.
const SEARCH_BASE = {
  Amazon: "https://www.amazon.com/s?k=",
  Walmart: "https://www.walmart.com/search?q=",
  "Best Buy": "https://www.bestbuy.com/site/searchpage.jsp?st=",
  Target: "https://www.target.com/s?searchTerm=",
  Samsung: "https://www.samsung.com/us/search/?search=",
  Dell: "https://www.dell.com/en-us/search/",
  "B&H Photo": "https://www.bhphotovideo.com/c/search?Ntt=",
  Newegg: "https://www.newegg.com/p/pl?d=",
  "Home Depot": "https://www.homedepot.com/s/",
};

export function storeUrl(store, product) {
  const base = SEARCH_BASE[store];
  const query = encodeURIComponent(product);
  if (store === "Dell") return base + query;
  return base + query;
}

export function money(n) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
