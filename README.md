[![make.fun](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/aam110/makefun-black-friday-deals-20261128/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/aam110/makefun-black-friday-deals-20261128/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01)

# The Tally Ledger — Black Friday deal finder

A static deal-finder site for the [Black Friday deal finder bounty](https://make.fun/bounty/black-friday-deal-finder-01): **88 real Black Friday deals across 9 stores** (Amazon, Walmart, Best Buy, Target, Samsung, Dell, B&H Photo, Newegg, Home Depot), every price re-checked **28 Nov 2026** against a named source.

Each deal carries its product, store, store link, sale price, usual price, computed discount, a verdict with a numeric deal score (0–100, rule stated on the page), a dated price trail, the check time, and the named source. The evidence ledger is honest by design: 27 New Lows, 45 Strong Deals, 11 Routine Sales, 3 Inflated Discounts and 2 Limited Evidence stamps — the weak deals are shown, not hidden. Nine products are priced at two or more stores side by side in the "Same product, every store" section.

Search, category, store, minimum-discount, verdict and sort (by deal score, discount, saving or price) all work, and every filter is shareable through the URL. The design is an ink-and-paper ledger: ruled lines, stamps, and a price trail on every card — no sale-poster hero.

## Run it

```bash
node main.ts            # writes out/ when MAKEFUN_OUTPUT_DIR is set
```

Serve `app/` with any static server (`python3 -m http.server` inside `app/`) and open `index.html`. No build step, no network requests at run time; store links are plain `<a href>` links to each store's own search for the product.

## Files

- `app/index.html` — page shell
- `app/style.css` — ink-and-paper ledger styling
- `app/deals.js` — the 88-deal ledger + 9 cross-store matchups
- `app/finder.js` — rendering, filters, sorting, URL state
- `app/verdicts.js` — evidence taxonomy, score rule, store links
- `main.ts` — hands `app/` + `screenshots/` to `/output` with a dossier
- `vendor/makefun-frontend.ts` — kit library, unchanged
