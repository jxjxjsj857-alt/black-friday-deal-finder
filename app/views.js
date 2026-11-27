// HTML for every page, built from the deal data. Values are escaped before
// they reach the page. Routes:
//   #/            the board: search, filters, sort, every deal
//   #/deal/<id>   one deal, with its evidence and cross-store comparison

import { deals, VERDICTS } from "./data.js";
import { checkedAt, escape, percentOff, saved, usd } from "./format.js";

export function verdictBadge(d) {
  const v = VERDICTS[d.verdict];
  return `<span class="verdict verdict-${escape(d.verdict)}" title="${escape(v.hint)}">${escape(v.label)}</span>`;
}

export function dealCard(d) {
  return `<article class="card">
  <a class="card-title" href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a>
  <p class="card-meta"><span class="store">${escape(d.store)}</span> · <span class="category">${escape(d.category)}</span></p>
  <p class="card-price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="off">${percentOff(d)}% off</span></p>
  <p class="card-save">You save ${usd(saved(d))}</p>
  <p>${verdictBadge(d)}</p>
  <p class="card-checked">Checked ${checkedAt(d.checked)}</p>
  <p><a class="store-link" href="${escape(d.url)}" target="_blank" rel="noopener">View at ${escape(d.store)} ↗</a></p>
</article>`;
}

export function applyFilters(list, state) {
  const q = state.q.trim().toLowerCase();
  let out = list.filter(
    (d) =>
      (state.category === "all" || d.category === state.category) &&
      (state.store === "all" || d.store === state.store) &&
      percentOff(d) >= state.minOff &&
      (state.verdict === "all" || d.verdict === state.verdict) &&
      (q === "" ||
        `${d.title} ${d.store} ${d.category} ${d.source}`.toLowerCase().includes(q)),
  );
  if (state.sort === "discount") out = [...out].sort((a, b) => percentOff(b) - percentOff(a));
  else if (state.sort === "price-asc") out = [...out].sort((a, b) => a.price - b.price);
  else if (state.sort === "price-desc") out = [...out].sort((a, b) => b.price - a.price);
  else if (state.sort === "savings") out = [...out].sort((a, b) => saved(b) - saved(a));
  return out;
}

export function board(state, shown, total) {
  const newLows = deals.filter((d) => d.verdict === "new-low").length;
  const medianOff =
    [...deals].map(percentOff).sort((a, b) => a - b)[Math.floor(deals.length / 2)];
  return `<section class="hero">
  <h1>Black Friday Deal Scout</h1>
  <p class="tagline">Real Black Friday and Cyber Monday deals, each price read at its store on Friday, Nov 27, 2026 — with an honest verdict on whether it is really a deal.</p>
  <p class="stats"><strong>${deals.length} deals</strong> · <strong>${newLows} new lows</strong> · median discount <strong>${medianOff}%</strong> · ${escape(String(new Set(deals.map((d) => d.store)).size))} stores</p>
</section>
<section class="controls" aria-label="Search and filter deals">
  <label class="search">Search <input id="q" type="search" placeholder="Try “AirPods”, “Dyson”, “TV”…" value="${escape(state.q)}"></label>
  <label>Category
    <select id="category">
      <option value="all">All categories</option>
      ${state.categories.map((c) => `<option value="${escape(c)}" ${c === state.category ? "selected" : ""}>${escape(c)}</option>`).join("")}
    </select>
  </label>
  <label>Store
    <select id="store">
      <option value="all">All stores</option>
      ${state.stores.map((s) => `<option value="${escape(s)}" ${s === state.store ? "selected" : ""}>${escape(s)}</option>`).join("")}
    </select>
  </label>
  <label>At least
    <select id="minOff">
      ${[0, 30, 40, 50, 60].map((n) => `<option value="${n}" ${n === state.minOff ? "selected" : ""}>${n === 0 ? "Any discount" : n + "% off"}</option>`).join("")}
    </select>
  </label>
  <label>Verdict
    <select id="verdict">
      <option value="all">Any verdict</option>
      ${Object.entries(VERDICTS).map(([k, v]) => `<option value="${escape(k)}" ${k === state.verdict ? "selected" : ""}>${escape(v.label)}</option>`).join("")}
    </select>
  </label>
  <label>Sort by
    <select id="sort">
      <option value="discount" ${state.sort === "discount" ? "selected" : ""}>Biggest discount</option>
      <option value="savings" ${state.sort === "savings" ? "selected" : ""}>Most dollars saved</option>
      <option value="price-asc" ${state.sort === "price-asc" ? "selected" : ""}>Lowest price</option>
      <option value="price-desc" ${state.sort === "price-desc" ? "selected" : ""}>Highest price</option>
    </select>
  </label>
</section>
<p class="count" role="status">Showing ${shown.length} of ${total} deals</p>
${shown.length === 0 ? '<p class="empty">No deal matches those filters. Loosen the discount or clear the search.</p>' : `<div class="grid">${shown.map(dealCard).join("")}</div>`}
<section class="method">
  <h2>How to read this board</h2>
  <p>Every price was read on Black Friday itself, Nov 27, 2026, from a deals roundup or release that names the store — the source is on each deal's page. <strong>New low</strong> means the lowest price tracked this season. <strong>Strong deal</strong> is a deep cut at or near the seasonal low. <strong>Routine sale</strong> is a price that recurs at this level. <strong>Check the list price</strong> means the retailer raised the list price this year, so the headline discount flatters it. Prices change fast; always confirm at the store before you buy.</p>
</section>`;
}

export function dealPage(d) {
  const v = VERDICTS[d.verdict];
  const compare = d.alsoAt
    ? `<section class="compare"><h2>Same product, other stores</h2>
  <table><thead><tr><th>Store</th><th>Price</th><th>Against this deal</th></tr></thead><tbody>
  <tr><td>${escape(d.store)}</td><td><strong>${usd(d.price)}</strong></td><td>Best price found</td></tr>
  ${d.alsoAt.map((a) => `<tr><td>${escape(a.store)}</td><td>${usd(a.price)}</td><td>${a.price > d.price ? "+" + usd(a.price - d.price) + " more" : a.price < d.price ? usd(d.price - a.price) + " cheaper — check it first" : "Same price"}</td></tr>`).join("")}
  </tbody></table></section>`
    : "";
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <h1>${escape(d.title)}</h1>
  <p class="card-meta"><span class="store">${escape(d.store)}</span> · <span class="category">${escape(d.category)}</span></p>
  <p class="detail-price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="off">${percentOff(d)}% off</span></p>
  <p class="detail-save">You save ${usd(saved(d))} off the usual price of ${usd(d.was)}.</p>
  <section class="verdict-box verdict-${escape(d.verdict)}">
    <h2>${escape(v.label)} — ${escape(v.hint)}</h2>
    <p>${escape(d.note)}</p>
  </section>
  <dl class="facts">
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Sale price</dt><dd>${usd(d.price)}</dd>
    <dt>Usual price</dt><dd>${usd(d.was)}</dd>
    <dt>Discount</dt><dd>${percentOff(d)}% off, saving ${usd(saved(d))}</dd>
    <dt>Price checked</dt><dd>${checkedAt(d.checked)}</dd>
    <dt>Read in</dt><dd>${escape(d.source)}</dd>
  </dl>
  <p><a class="store-link big" href="${escape(d.url)}" target="_blank" rel="noopener">Buy it at ${escape(d.store)} ↗</a></p>
  ${compare}
</article>`;
}

export function missingPage() {
  return `<h1>Deal not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
