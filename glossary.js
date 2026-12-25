/*! Brain Atlas. Apache-2.0 licence: see LICENSE and NOTICE. */
// The (i) buttons: one small box that says what a term means and how to read it here. The words live in data/glossary.json.
(() => {
  "use strict";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]),
    phone = matchMedia("(max-width: 700px)");
  let words = null,
    box = null,
    from = null, // the button that opened the box, and enough to find it again after its panel was redrawn
    key = "",
    turn = 0;
  const load = () =>
    (words ||= fetch("data/glossary.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("glossary.json: HTTP " + r.status))))
      .then((d) => d.terms)
      .catch((e) => ((words = null), Promise.reject(e))));

  /** Markup for one (i) button. `name` is the word it explains, for people who can't see what it stands next to. */
  const button = (id, name) =>
    `<button type="button" class="gi" data-g="${esc(id)}" aria-label="Explain: ${esc(name)}" aria-haspopup="dialog" title="Explain: ${esc(name)}"><i aria-hidden="true">i</i></button>`;

  function make() {
    box = document.createElement("div");
    box.id = "gloss";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-labelledby", "glosst");
    "popover" in box ? (box.popover = "auto") : (box.hidden = true);
    document.body.append(box);
    box.addEventListener("click", (e) => {
      if (e.target.closest(".glossx")) return close(true);
      const s = e.target.closest("[data-see]");
      s && show(s.dataset.see);
    });
    box.addEventListener("toggle", (e) => {
      if ("closed" === e.newState) (from?.classList.remove("on"), (from = null));
    });
    // the box sits at the end of the page, so Tab past either end goes back to the button instead of out of the document
    box.addEventListener("keydown", (e) => {
      if ("Tab" !== e.key) return;
      const f = [...box.querySelectorAll("button, a")],
        at = f.indexOf(document.activeElement);
      if (e.shiftKey ? at <= 0 : at === f.length - 1) (e.preventDefault(), close(true));
    });
    box.addEventListener("keydown", (e) => "Escape" === e.key && (e.preventDefault(), e.stopPropagation(), close(true)));
    // it is tied to its button, so it goes when the page scrolls away under it
    addEventListener("scroll", () => isOpen() && !phone.matches && from && place(), { passive: true });
    addEventListener("resize", () => isOpen() && place());
  }
  const isOpen = () => !!box && (box.popover ? box.matches(":popover-open") : !box.hidden);
  function close(back) {
    if (!isOpen()) return;
    const b = from?.isConnected ? from : document.querySelector(key);
    box.popover ? box.hidePopover() : (box.hidden = true);
    back && b?.focus();
  }
  // beside its button on wide screens, along the bottom edge on phones so the brain stays in view
  function place() {
    box.style.cssText = "";
    if (phone.matches || !from?.isConnected) return;
    const b = from.getBoundingClientRect(),
      w = box.offsetWidth,
      h = box.offsetHeight,
      low = b.bottom + 8 + h < innerHeight - 8 || b.top - 8 - h < 8;
    if (b.bottom < 0 || b.top > innerHeight) return close(false);
    // a phone on its side: over the words, not the brain
    if (innerHeight <= 520 && innerWidth < 1000) {
      box.style.left = "12px";
      box.style.top = `${Math.max(8, innerHeight - h - 8)}px`;
      return;
    }
    // on the stage, use the empty column between the title and the color bar instead of covering either
    const lg = from.closest(".dx-legend")?.getBoundingClientRect(),
      hd = from.closest(".dx-head")?.lastElementChild.getBoundingClientRect(),
      zone = lg ? lg.top - 12 - h : hd ? hd.bottom + 12 : null;
    if (null != zone && zone > 8 && zone + h < innerHeight - 8) {
      box.style.left = "28px";
      box.style.top = `${zone}px`;
      return;
    }
    box.style.left = `${Math.max(12, Math.min(innerWidth - w - 12, b.left - 14))}px`;
    box.style.top = `${Math.max(8, Math.min(innerHeight - h - 8, low ? b.bottom + 8 : b.top - 8 - h))}px`;
  }
  async function show(id) {
    const my = ++turn;
    let t = null;
    try {
      const all = await load();
      t = all[id] && { ...all[id], more: (all[id].see || []).filter((k) => all[k]).map((k) => [k, all[k].term]) };
    } catch (e) {
      console.warn(e);
    }
    if (my !== turn) return;
    box.innerHTML = t
      ? `<h2 id="glosst" tabindex="-1">${esc(t.term)}</h2>
        <button type="button" class="iconbtn glossx" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg></button>
        <p class="glosss">${esc(t.short)}</p>
        <p><b>Reading it here</b>${esc(t.read)}</p>
        <div class="glossf">${t.more.length ? `<span>${t.more.map(([k, n]) => `<button type="button" data-see="${esc(k)}">${esc(n)}</button>`).join("")}</span>` : ""}<a href="${esc(t.source.url)}" target="_blank" rel="noopener" title="${esc(t.source.title)}">Source</a></div>`
      : `<h2 id="glosst" tabindex="-1">That explanation didn’t load</h2><button type="button" class="iconbtn glossx" aria-label="Close"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg></button><p>Check your connection, then press the (i) again.</p>`;
    if (!isOpen()) box.popover ? box.showPopover() : (box.hidden = false);
    from?.classList.add("on");
    place();
    box.querySelector("h2").focus({ preventScroll: true });
  }
  // a press on the open box's own button closes it: the browser has already closed it by the time the click arrives
  let wasOn = null;
  document.addEventListener("pointerdown", (e) => (wasOn = isOpen() ? from : null), true);
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-g]");
    if (!b) return;
    e.preventDefault();
    const same = b === wasOn || (isOpen() && b === from);
    wasOn = null;
    if (same) return close(true);
    box || make();
    from?.classList.remove("on");
    from = b;
    key = `[data-g="${CSS.escape(b.dataset.g)}"]`;
    show(b.dataset.g);
  });
  // fetch the words as someone reaches for the first button
  document.addEventListener("pointerover", (e) => e.target.closest?.("[data-g]") && load().catch(() => {}), { passive: true });

  // every term in one place, in About
  document.getElementById("wordsfold")?.addEventListener("toggle", async (e) => {
    const list = document.getElementById("wordlist");
    if (!e.target.open || list.childElementCount) return;
    try {
      const all = await load();
      list.innerHTML = Object.keys(all)
        .sort((a, b) => all[a].term.localeCompare(all[b].term, "en", { sensitivity: "base" }))
        .map((k) => `<button type="button" data-g="${esc(k)}">${esc(all[k].term)}</button>`)
        .join("");
    } catch (e) {
      list.textContent = "The list didn’t load. Close and open it to try again.";
    }
  });

  window.Glossary = { button, load, close };
})();
