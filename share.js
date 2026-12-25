/*! Brain Atlas. Apache-2.0 licence: see LICENSE and NOTICE. */
/* Share, cite and embed: URL state for the current map, a Share dialog,
   and an embed mode that shows only the map. */
(function () {
  "use strict";
  const params = new URLSearchParams(location.search);
  const EMBED = params.has("embed") && params.get("embed") !== "0";
  const SITE = "https://cyoren.github.io/brain-atlas/";
  const GITHUB = "https://github.com/cYoren/brain-atlas";
  const ATLAS_CITE =
    "Marcelino, G. C. S. B. (2026). Brain Atlas (Version 1.0.0) [Computer software]. " + GITHUB;

  if (EMBED) document.documentElement.classList.add("atlas-embed");

  const digits = (value) => {
    const m = /(\d{2,})/.exec(String(value == null ? "" : value));
    return m ? m[1] : "";
  };

  let lastId = "";
  let metaCache = {};
  let metaLoading = "";
  let dialog = null;
  const wanted = digits(params.get("map"));
  let applied = !wanted;
  let loadAsked = false;

  function shelfHas(id) {
    const d = window.Atlas && window.Atlas.dataOnly;
    const list = d && typeof d.maps === "function" ? d.maps() : [];
    return list.some((e) => String(e.key) === id || e.id === "map:" + id);
  }

  // Make sure the map named in ?map= is the one on screen before the URL is written back.
  function applyWanted() {
    if (applied) return true;
    if (currentId() === wanted) {
      applied = true;
      lastId = wanted;
      return true;
    }
    if (shelfHas(wanted) && window.AtlasDecimate && typeof window.AtlasDecimate.openMap === "function") {
      try { window.AtlasDecimate.openMap(+wanted); } catch (e) {}
      return false;
    }
    if (!loadAsked && window.Atlas && typeof window.Atlas.loadMap === "function") {
      loadAsked = true;
      try { window.Atlas.loadMap(+wanted); } catch (e) {}
    }
    const done = window.Atlas && typeof window.Atlas.mapsDone === "function" && window.Atlas.mapsDone();
    if (done) {
      // not a shelf map: fall back to the map that is shown
      applied = true;
      lastId = currentId();
      syncUrl();
    }
    return false;
  }

  function currentId() {
    const d = window.AtlasDecimate;
    try {
      if (d && typeof d.currentMap === "function") return digits(d.currentMap());
    } catch (e) {}
    try {
      const saved = JSON.parse(localStorage.getItem("atlas.decimate") || "{}");
      return digits(saved.map);
    } catch (e) {
      return "";
    }
  }

  function shareUrl(id) {
    const u = new URL(location.href);
    u.hash = "";
    u.search = "";
    if (id) u.searchParams.set("map", id);
    return u.toString();
  }

  function embedUrl(id) {
    return SITE + "?embed=1" + (id ? "&map=" + id : "");
  }

  function embedCode(id, title) {
    const safe = String(title || "Brain Atlas").replace(/[&"<>]/g, (c) => ({ "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" })[c]);
    return (
      '<iframe src="' +
      embedUrl(id).replace(/&/g, "&amp;") +
      '" title="Brain Atlas: ' +
      safe +
      '" width="720" height="520" style="border:0;max-width:100%" loading="lazy"></iframe>'
    );
  }

  function mapCitation(m) {
    if (!m) return "";
    const authors = String(m.authors || "").trim();
    const year = m.year ? "(" + m.year + ")" : "";
    const title = String(m.paper_title || m.title || m.name || "").trim();
    const journal = String(m.journal || "").trim();
    let s = "";
    if (authors) s += (/[.]$/.test(authors) ? authors : authors + ".") + " ";
    if (year) s += year + ".";
    if (title) s += (s ? " " : "") + (/[.!?]$/.test(title) ? title : title + ".");
    if (journal) s += " " + journal + ".";
    if (m.doi) s += " https://doi.org/" + String(m.doi).replace(/^https?:\/\/(dx\.)?doi\.org\//, "");
    return s.trim();
  }

  function fullCitation(m, id) {
    const lines = [ATLAS_CITE];
    if (m) {
      const mapTitle = m.paper_title || m.title || m.name || "";
      lines.push("Map: " + (m.title || m.name || ("Map " + id)));
      const paper = mapCitation(m);
      if (paper) lines.push(paper);
      if (m.url && !/^https?:\/\/(dx\.)?doi\.org\//.test(m.url)) lines.push("Source: " + m.url);
    }
    lines.push("Accessed " + new Date().toISOString().slice(0, 10) + ". " + shareUrl(id));
    return lines.join("\n");
  }

  function findLoaded(id) {
    const d = window.Atlas && window.Atlas.dataOnly;
    const list = d && typeof d.maps === "function" ? d.maps() : [];
    return list.find((e) => e.id === "map:" + id || String(e.key) === id) || null;
  }

  async function loadMeta(id) {
    if (!id) return null;
    if (metaCache[id]) return metaCache[id];
    const loaded = findLoaded(id);
    if (loaded && loaded.paper_title) {
      metaCache[id] = loaded;
      return loaded;
    }
    if (!metaLoading) metaLoading = id;
    try {
      const r = await fetch(new URL("data/maps/" + id + ".json", document.baseURI));
      if (r.ok) {
        const m = await r.json();
        metaCache[id] = m;
        return m;
      }
    } catch (e) {}
    if (loaded) metaCache[id] = loaded;
    return loaded || null;
  }

  function setStatus(text) {
    const el = dialog && dialog.querySelector("#shareStatus");
    if (!el) return;
    el.textContent = text;
    clearTimeout(setStatus._t);
    if (text) setStatus._t = setTimeout(() => { if (el.textContent === text) el.textContent = ""; }, 2600);
  }

  async function copyText(text, okMessage) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        setStatus(okMessage);
        return;
      }
    } catch (e) {}
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    (dialog || document.body).appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    ta.remove();
    setStatus(ok ? okMessage : "Select the text above and copy it.");
  }

  async function refreshDialog() {
    if (!dialog || !dialog.open) return;
    const id = currentId();
    if (!id) return;
    const link = dialog.querySelector("#shareLink");
    const embed = dialog.querySelector("#shareEmbed");
    const cite = dialog.querySelector("#shareCite");
    const m = await loadMeta(id);
    const title = m ? m.title || m.name || m.label || "" : "";
    link.value = shareUrl(id);
    embed.value = embedCode(id, title || "map " + id);
    cite.value = fullCitation(m, id);
    if (id === metaLoading) metaLoading = "";
  }

  function openDialog() {
    if (!dialog) return;
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    refreshDialog();
  }

  function buildDialog() {
    const d = document.createElement("dialog");
    d.className = "share-dialog";
    d.id = "shareDialog";
    d.setAttribute("aria-labelledby", "shareTitle");
    d.innerHTML =
      '<div class="share-head"><h2 id="shareTitle">Share this map</h2>' +
      '<button type="button" class="iconbtn share-close" aria-label="Close" title="Close">' +
      '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"></path></svg></button></div>' +
      '<div class="share-body">' +
      '<div class="share-block"><label class="share-lab" for="shareLink">Link to this map</label>' +
      '<div class="share-row"><input id="shareLink" type="text" readonly spellcheck="false"><button type="button" class="share-copy" id="shareCopyLink">Copy link</button></div></div>' +
      '<div class="share-block"><label class="share-lab" for="shareEmbed">Embed on a site</label>' +
      '<div class="share-row"><textarea id="shareEmbed" rows="3" readonly spellcheck="false"></textarea><button type="button" class="share-copy" id="shareCopyEmbed">Copy embed code</button></div></div>' +
      '<div class="share-block"><div class="share-cite-head"><label class="share-lab" for="shareCite">Citation</label>' +
      '<button type="button" class="share-copy" id="shareCopyCite">Copy citation</button></div>' +
      '<textarea id="shareCite" class="share-cite" rows="6" readonly spellcheck="false"></textarea></div>' +
      '<p class="share-fine">Brain Atlas code is Apache-2.0; each map keeps the licence of its source (see Licences in the footer). ' +
      '<a href="' + GITHUB + '/blob/main/CITATION.cff" target="_blank" rel="noopener">CITATION.cff</a></p>' +
      '<p class="share-status" id="shareStatus" role="status" aria-live="polite"></p>' +
      "</div>";
    document.body.appendChild(d);
    dialog = d;

    d.querySelector(".share-close").addEventListener("click", () => d.close());
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
    d.querySelector("#shareCopyLink").addEventListener("click", () => copyText(d.querySelector("#shareLink").value, "Link copied."));
    d.querySelector("#shareCopyEmbed").addEventListener("click", () => copyText(d.querySelector("#shareEmbed").value, "Embed code copied."));
    d.querySelector("#shareCopyCite").addEventListener("click", () => copyText(d.querySelector("#shareCite").value, "Citation copied."));
    // select the whole field on focus so a manual copy is one key press
    d.querySelectorAll("input[readonly], textarea[readonly]").forEach((el) =>
      el.addEventListener("focus", () => el.select())
    );
  }

  function syncUrl() {
    if (EMBED) return;
    const id = currentId();
    if (!id) return;
    const u = new URL(location.href);
    if (u.searchParams.get("map") !== id) {
      u.searchParams.set("map", id);
      try { history.replaceState(history.state, "", u); } catch (e) {}
    }
    if (JSON.stringify(lastUrl) !== location.href) {
      lastUrl = location.href;
      refreshDialog();
    }
  }
  let lastUrl = "";

  function watchMap() {
    if (!applyWanted()) return;
    const id = currentId();
    if (id && id !== lastId) {
      lastId = id;
      syncUrl();
    }
  }

  function mountButton() {
    if (EMBED || document.getElementById("shareBtn")) return;
    const open = document.querySelector("#decimate .dx-open");
    if (!open) return;
    const b = document.createElement("button");
    b.type = "button";
    b.id = "shareBtn";
    b.textContent = "Share";
    b.setAttribute("aria-haspopup", "dialog");
    b.setAttribute("aria-controls", "shareDialog");
    b.addEventListener("click", openDialog);
    open.insertBefore(b, open.firstChild);
  }

  function start() {
    if (!EMBED) {
      buildDialog();
      mountButton();
    }
    applyWanted();
    watchMap();
    let polls = 0;
    const timer = setInterval(() => {
      if (!EMBED) mountButton();
      watchMap();
      if (++polls > 600) clearInterval(timer);
    }, 300);
    document.addEventListener("atlas:gl", () => {
      if (!EMBED) mountButton();
      watchMap();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
