// The deal finder in the browser: hash routes, live search and filters.
// The board re-renders on every keystroke or filter change; the detail page
// renders from the same data. window.__shotReady tells a screenshot script
// the page has finished rendering.

import { CATEGORIES, STORES, deals } from "./data.js";
import { applyFilters, board, dealPage, missingPage } from "./views.js";

const app = document.getElementById("app");

const state = {
  q: "",
  category: "all",
  store: "all",
  minOff: 0,
  verdict: "all",
  sort: "discount",
  categories: CATEGORIES,
  stores: STORES,
};

function renderBoard() {
  // Keep the keyboard on the control the shopper just used: re-rendering
  // replaces the controls, so remember the focused control and restore it.
  const activeId = document.activeElement ? document.activeElement.id : "";
  const shown = applyFilters(deals, state);
  app.innerHTML = board(state, shown, deals.length);
  const q = app.querySelector("#q");
  q.addEventListener("input", () => {
    state.q = q.value;
    renderBoard();
    const again = app.querySelector("#q");
    again.focus();
    again.setSelectionRange(again.value.length, again.value.length);
  });
  for (const [id, key] of [
    ["category", "category"],
    ["store", "store"],
    ["verdict", "verdict"],
    ["sort", "sort"],
  ]) {
    app.querySelector(`#${id}`).addEventListener("change", (e) => {
      state[key] = e.target.value;
      renderBoard();
      const again = app.querySelector(`#${id}`);
      if (again) again.focus();
    });
  }
  app.querySelector("#minOff").addEventListener("change", (e) => {
    state.minOff = Number(e.target.value);
    renderBoard();
    const again = app.querySelector("#minOff");
    if (again) again.focus();
  });
  if (activeId && activeId !== "q") {
    const again = app.querySelector(`#${activeId}`);
    if (again) again.focus();
  }
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : "Not found"} | Black Friday Deal Scout`;
    app.innerHTML = found ? dealPage(found) : missingPage();
  } else {
    document.title = "Black Friday Deal Scout — real deals, honestly judged";
    renderBoard();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener("hashchange", render);
render();
