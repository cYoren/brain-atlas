/*! Brain Atlas. Apache-2.0 licence: see LICENSE and NOTICE. */
// Study: the same brain without a map. Pick a part, read it one step at a time, then test yourself.
// Every sentence comes from data/regions.json, where each one lists its sources; this file adds no facts of its own.
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s),
    $$ = (s, el = document) => [...el.querySelectorAll(s)],
    esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]),
    narrow = matchMedia("(max-width: 999px)"),
    calm = matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- what the model can show of a part that is not a region of its surface
  const SHAPES = ["thalamus", "caudate", "putamen", "pallidum", "hippocampus", "amygdala", "accumbens"],
    // published electrode positions for a target: its map in this atlas gives the dots
    DOTS = { subthalamicnucleus: 9000074, ventralintermediate: 9000070, centromedian: 9000075, internalcapsule: 9000072, fornix: 9000068, subcallosal: 9000071 },
    INSIDE = { ventralintermediate: "thalamus", centromedian: "thalamus", subthalamicnucleus: "thalamus" },
    // what the model leaves out, said where it would mislead
    MISSING = {
      caudate: "The thin tail is too fine for this model.",
      internalcapsule: "Not drawn as a shape. The dots mark the front limb only, where electrodes for obsessive-compulsive disorder most likely sat. The motor fibers run farther back.",
      corpuscallosum: "Not drawn. It arches just under the cingulate gyrus, along the upper edge of the smooth area.",
      midbrain: "The midbrain is the top part of the lit shape.",
      pons: "The pons is the bulge in the middle of the lit shape.",
      medulla: "The medulla is the lowest part of the lit shape.",
    },
    // names people search for that are not in a part's own title
    ALSO = {
      parsopercularis: "broca's area broca ba44 ifg", parstriangularis: "broca's area broca ba45 ifg", superiortemporal: "wernicke's area wernicke auditory cortex stg tpj", transversetemporal: "primary auditory cortex a1",
      pericalcarine: "v1 primary visual cortex striate calcarine", cuneus: "visual cortex v2", lingual: "visual cortex v2", lateraloccipital: "visual cortex", precentral: "m1 primary motor cortex", postcentral: "s1 primary somatosensory sensory cortex",
      superiorfrontal: "sma supplementary motor area sfg", rostralmiddlefrontal: "dlpfc dorsolateral prefrontal cortex mfg", caudalmiddlefrontal: "frontal eye field fef premotor mfg", lateralorbitofrontal: "ofc", medialorbitofrontal: "ofc vmpfc ventromedial prefrontal cortex",
      rostralanteriorcingulate: "acc cingulate gyrus", caudalanteriorcingulate: "acc cingulate gyrus", posteriorcingulate: "pcc cingulate gyrus", subcallosal: "scc sgacc", inferiorparietal: "angular gyrus ipl tpj", entorhinal: "uncus", fusiform: "face area ffa occipitotemporal",
      caudate: "basal ganglia striatum", putamen: "basal ganglia striatum lentiform nucleus", pallidum: "basal ganglia lentiform nucleus gpi gpe", accumbens: "basal ganglia ventral striatum nac", subthalamicnucleus: "basal ganglia stn", substantianigra: "basal ganglia sn snc snr", ventraltegmental: "vta", centromedian: "cm pf", periaqueductalgray: "pag", parsorbitalis: "ifg", middletemporal: "mtg", inferiortemporal: "itg", supramarginal: "smg ipl tpj", superiorparietal: "spl", bankssts: "sts", locuscoeruleus: "lc", isthmuscingulate: "rsc retrosplenial cortex", insula: "insular insula cortex", midbrain: "brain stem mesencephalon", pons: "brain stem", medulla: "brain stem",
    };
  const STEPS = [
    ["short", "In short"],
    ["location", "Where it is"],
    ["function", "What it does"],
    ["connections", "Connections"],
    ["blood", "Blood supply"],
    ["lesion", "If it is damaged"],
    ["diseases", "Diseases"],
    ["disagreements", "Where sources disagree"],
    ["quiz", "Quiz"],
  ];
  const SIDE = {
    left: "Damage on the left",
    right: "Damage on the right",
    bilateral: "Damage on both sides",
    dominant: "Damage on the language-dominant side",
    nondominant: "Damage on the side not dominant for language",
    contralateral: "Opposite side to the damage",
    ipsilateral: "Same side as the damage",
  };
  const EVIDENCE = { imaging: "Brain scans", animal: "Animal studies" };

  // steps opened on this device
  const read = new Set();
  try {
    JSON.parse(localStorage.getItem("atlas.read") || "[]").forEach((e) => read.add(e));
  } catch (e) {}
  const mark = (k) => {
    read.add(k);
    try {
      localStorage.setItem("atlas.read", JSON.stringify([...read]));
    } catch (e) {}
  };
  const visited = (r) => [...read].some((e) => e.startsWith(r.id + "/"));
  let on = false,
    book = null, // regions.json once loaded: { list, byId, text, refs }
    part = null, // the open entry
    step = "", // "" is the contents page
    quiz = null,
    last = null, // where the reader was before going to a map
    names = false, // whether the list of deep parts is open
    want = null, // the part the brain was last asked to light
    docked = false; // whether the maps' own panel was open before
  const TITLE = document.title;
  const brain = () => window.AtlasDecimate && window.AtlasDecimate.study;
  const word = (id, key) => book.text[id]?.[key];

  async function load() {
    if (book) return;
    const r = await fetch("data/regions.json");
    if (!r.ok) throw new Error("regions.json: HTTP " + r.status);
    const d = await r.json();
    book = { list: d.regions, byId: new Map(d.regions.map((e) => [e.id, e])), text: d.text.en, refs: d.refs };
  }

  // ---------- the page
  const head = document.createElement("div");
  head.className = "st-head";
  head.hidden = true;
  head.innerHTML = `<h1 id="sttitle" tabindex="-1"></h1>
    <p class="dx-sub" id="stsum"></p>
    <p class="st-note" id="stnote" hidden></p>
    <p class="st-live" id="stlive" aria-live="polite"></p>
    <div class="dx-pickrow"><button type="button" class="iconbtn" id="stprev" aria-label="Previous part" title="Previous part"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.500 8l4.500 4.500"/></svg></button><button type="button" class="st-choose" id="stchoose" aria-haspopup="dialog">Choose a part</button><button type="button" class="iconbtn" id="stnext" aria-label="Next part" title="Next part"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.500 10.500 8 6 12.500"/></svg></button><button type="button" class="st-quiz" data-st="setup">Quiz me</button></div>`;
  const dock = document.createElement("section");
  dock.className = "dx-dock st-dock";
  dock.id = "stdock";
  dock.hidden = true;
  dock.setAttribute("aria-label", "Study notes");
  const sides = document.createElement("div");
  sides.className = "st-sides";
  sides.hidden = true;
  sides.setAttribute("role", "group");
  sides.setAttribute("aria-label", "Part of the brain in view");
  sides.innerHTML = [
    ["outer", "Outer side"],
    ["inner", "Inner side"],
    ["deep", "Deep parts"],
  ]
    .map(([v, t]) => `<button type="button" data-side="${v}" aria-pressed="false">${t}</button>`)
    .join("");
  const where = document.createElement("p"); // which side is in view and where the front is
  where.className = "st-where";
  const back = document.createElement("button"); // on a map opened from Study
  back.type = "button";
  back.className = "st-link st-return";
  back.id = "streturn";
  back.hidden = true;
  const picker = document.createElement("dialog");
  picker.className = "st-picker";
  picker.setAttribute("aria-label", "Choose a part of the brain");

  function place() {
    if (head.isConnected) return true;
    const h = $(".dx-main .dx-head"),
      o = $("#dxover"),
      d = $("#decrefs");
    if (!h || !o || !d) return false;
    h.append(head);
    h.prepend(back);
    o.append(where, sides);
    d.after(dock);
    document.body.append(picker);
    return true;
  }

  // ---------- in and out
  // one thing at a time waits for the page or for the browser's history
  let timer = 0,
    leaving = false;
  function later(go, when = () => $("#decrefs") && $("#dxover")) {
    clearInterval(timer);
    let n = 0;
    $("#modestudy")?.setAttribute("aria-busy", "true");
    timer = setInterval(() => {
      if (!when() && n++ < 600) return;
      calmDown();
      when() && go();
    }, 100);
  }
  function calmDown() {
    clearInterval(timer);
    timer = 0;
    $("#modestudy")?.removeAttribute("aria-busy");
  }
  const ready = (yes) => $$(".dx-pickrow button", head).forEach((b) => (b.disabled = !yes));
  const swap = [
    ["#decview", (e, yes) => e.setAttribute("aria-label", yes ? "3D brain. Arrow keys turn it, plus and minus zoom. Use Choose a part to open the notes." : e.dataset.said), (e) => (e.dataset.said ||= e.getAttribute("aria-label"))],
    [".dx-fail p", (e, yes) => (yes ? (e.textContent = "The 3D brain can’t run in this browser. You can still read every part and take the quiz.") : (e.innerHTML = e.dataset.said)), (e) => (e.dataset.said ||= e.innerHTML)],
  ];
  const reword = (yes) =>
    swap.forEach(([q, set, keep]) => {
      const e = $(q);
      e && (keep(e), set(e, yes));
    });
  async function open(id = "", focus = true, to = "", push = true) {
    if (!place()) return void later(() => open(id, focus, to, push));
    if (!on) {
      on = true;
      docked = document.body.classList.contains("dx-details");
      document.body.classList.add("dx-study");
      document.body.classList.remove("dx-details");
      head.hidden = sides.hidden = false;
      back.hidden = true;
      mode();
      reword(true);
      brain()?.on?.({ pick: tapped, label: nameOf, turned: (t) => (where.textContent = t) });
      side("outer");
      $("#sttitle").textContent = "Study the brain";
      $("#stsum").textContent = "Loading the notes…";
      ready(!!book);
      try {
        await load();
      } catch (e) {
        console.warn(e);
        $("#stsum").innerHTML = 'The notes didn’t load. Check your connection. <button type="button" class="st-link" data-st="retry">Try again</button>';
        return;
      }
      if (!on) return;
      ready(true);
    }
    if (!book) return;
    if (!id || !book.byId.has(id)) return home(focus, push);
    const sub = !push && !!history.state?.sub;
    show(id, focus, push);
    if (to && stepsOf(part).some(([k]) => k === to)) {
      page(to, true);
      history.replaceState({ step: to, sub }, "", location.href);
    }
  }
  // push: a press on Maps, as against the browser's own Back
  // spot: give back the place that was selected in Maps
  function close(push, spot = true) {
    calmDown();
    if (!on) return;
    last = part ? { id: part.id, step } : null;
    on = names = false;
    part = quiz = want = null;
    step = "";
    document.body.classList.remove("dx-study", "st-open", "st-testing");
    document.body.classList.toggle("dx-details", docked);
    head.hidden = dock.hidden = sides.hidden = true;
    brain()?.off?.(spot);
    reword(false);
    mode();
    remember(push);
    scrollTo({ top: 0 });
  }
  function mode() {
    $("#modemaps")?.setAttribute("aria-pressed", String(!on));
    $("#modestudy")?.setAttribute("aria-pressed", String(on));
  }
  // one entry in the browser's history for each part and each step opened from its list
  function remember(push, sub = false) {
    document.title = on ? `${part ? word(part.id, "name") : "Study"} | Brain Atlas` : TITLE;
    history[push ? "pushState" : "replaceState"]({ step: part ? step : "", sub }, "", on ? `#study${part ? "/" + part.id : ""}` : location.pathname + location.search);
  }
  function panel(yes) {
    dock.hidden = !yes;
    document.body.classList.toggle("dx-details", yes);
    document.body.classList.toggle("st-open", yes);
    brain()?.redraw?.();
  }

  // ---------- the brain
  const cortexIds = (r) => (r.parcellation ? [r.parcellation.L, r.parcellation.R] : []);
  const cards = {};
  async function dots(map) {
    cards[map] ||= fetch(`data/card/${map}.json`)
      .then((r) => (r.ok ? r.json() : { peaks: {} }))
      .then((c) => {
        // a target near the midline: its twin on the other side was merged into one peak
        const d = (c.peaks.pos || []).slice(0, 2).map((p) => p.xyz);
        return 1 === d.length && Math.abs(d[0][0]) >= 3 ? [d[0], [-d[0][0], d[0][1], d[0][2]]] : d;
      })
      .catch(() => []);
    return cards[map];
  }
  let lit = {}; // what is lit now, so another side can be looked at without closing the notes
  async function light(r, quiet = false) {
    const b = brain();
    let note = "";
    const o = { ids: [], view: "deep" };
    want = r;
    if (r.parcellation) {
      o.ids = cortexIds(r);
      o.view = sideOf(r);
      // folds hide it: open the surface up
      o.buried = !!b?.face?.(r.parcellation.L)?.hidden;
      note = o.buried ? "It lies inside a fold, so the surface is inflated to show it." : "inner" === o.view ? CUT : "";
    } else if (SHAPES.includes(r.id)) {
      o.deep = r.id;
      note = MISSING[r.id] || "";
    } else if (DOTS[r.id]) {
      o.marks = await dots(DOTS[r.id]);
      o.faint = INSIDE[r.id];
      note = MISSING[r.id] || "Not drawn as a shape. The dots show where electrodes aimed at it most likely sat in published studies.";
    } else if ("corpuscallosum" === r.id) {
      o.view = "inner";
      note = MISSING[r.id];
    } else if ("brainstem" === r.kind) {
      o.faint = "brainstem";
      note = MISSING[r.id] || "Not marked by itself on this model. The whole brainstem is shown.";
    } else if ("cerebellum" === r.kind) {
      o.faint = "brainstem";
      note = "This model has no cerebellum. It sits under the back of the brain, behind the brainstem, which is lit here.";
    } else note = "Not drawn on this model.";
    o.dim = !o.deep && !o.faint && !o.marks?.length && "deep" === o.view;
    if (want !== r) return "";
    side(o.view);
    quiet || say(b?.ready?.() ? note : "");
    lit = { ids: o.ids, deep: o.deep, faint: o.faint, marks: o.marks, buried: o.buried };
    const ok = await draw(o);
    return ok ? note : "";
  }
  // the deep shapes are a file of their own and can fail to arrive
  let drawn = 0,
    noDeep = false;
  async function draw(o) {
    const n = ++drawn;
    const wait = "deep" === o.view && setTimeout(() => on && n === drawn && say("Loading the deep parts…"), 400),
      before = $("#stnote").textContent;
    try {
      await brain()?.show?.(o);
      clearTimeout(wait);
      if (n !== drawn) return false;
      "Loading the deep parts…" === $("#stnote").textContent && say(before);
      return true;
    } catch (e) {
      clearTimeout(wait);
      console.warn(e);
      noDeep = true;
      if (!on || n !== drawn) return false;
      if (quiz?.find && !quiz.done) {
        // nothing to point at: ask something else in its place
        quiz.list.splice(quiz.at, 1);
        return (quiz.at < quiz.list.length ? question() : score(), false);
      }
      say("The deep parts didn’t load. The notes still work.");
      side("outer");
      brain()?.show?.({ view: "outer" });
      return false;
    }
  }
  const sideOf = (r) => ((brain()?.face?.(r.parcellation.L)?.dir[0] ?? -1) > 0.2 ? "inner" : "outer");
  const CUT = "The smooth middle and its two holes are where the model is cut. In a real brain the corpus callosum, thalamus and brainstem join here.";
  function say(note) {
    const n = $("#stnote");
    n.textContent = note;
    n.hidden = !note;
  }
  function side(v) {
    $$("button", sides).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.side === v)));
  }
  const idOf = (hit) => (hit?.deep ? hit.deep : hit?.region?.key) || "";
  function nameOf(hit) {
    if (!book || (quiz?.find && !quiz.done)) return "";
    const id = idOf(hit);
    return "brainstem" === id ? "Brainstem" : (id && word(id, "name")) || "";
  }
  function tapped(hit) {
    if (!book) return;
    const id = idOf(hit);
    if (quiz?.find && !quiz.done) return void (id && !quiz.listed && found(id));
    // a touch on the brain never ends a quiz
    if (quiz && !quiz.over) return;
    if ("brainstem" === id) return choose("Brainstem");
    if (id && book.byId.has(id)) {
      show(id, false, true);
      $("#stlive").textContent = word(id, "name");
    }
  }

  // ---------- pages
  function home(focus, push = false) {
    if (!book) return;
    part = quiz = want = null;
    lit = {};
    step = "";
    names = false;
    document.body.classList.remove("st-testing");
    panel(false);
    $("#sttitle").textContent = "Study the brain";
    $("#stsum").textContent = `${brain()?.ready?.() ? "Tap any part" : "Choose a part"} to learn what it does, what it connects to and what happens when it is damaged. Then test yourself.`;
    say("");
    draw({ view: "outer" });
    side("outer");
    remember(push);
    focus && $("#sttitle").focus({ preventScroll: true });
  }
  function show(id, focus = true, push = false) {
    part = book.byId.get(id);
    quiz = null;
    step = "";
    names = false;
    document.body.classList.remove("st-testing");
    $("#sttitle").textContent = word(id, "name");
    $("#stsum").textContent = word(id, "summary");
    panel(true);
    contents();
    light(part);
    remember(push);
    narrow.matches && scrollY > 0 && scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
    focus && $("#sttitle").focus({ preventScroll: true });
  }
  // the colored shapes, by name
  function deepNames() {
    names = true;
    const c = brain()?.tints?.() || {};
    dock.innerHTML = `<div class="st-top"><h2 class="st-count">Deep parts of this model</h2>${shut()}</div><ul class="st-list">${[...SHAPES, "brainstem"]
      .map((id) => `<li><button type="button" ${"brainstem" === id ? 'data-find="Brainstem"' : `data-part="${id}"`}><span><i class="st-dot" style="background:${c[id] || "none"}"></i>${"brainstem" === id ? "Brainstem" : esc(word(id, "name"))}</span></button></li>`)
      .join("")}</ul>`;
    panel(true);
  }
  const own = (r) => r.quiz.map((q, i) => ({ r, i })).filter(({ i }) => !r.quiz[i].names_self);
  const stepsOf = (r) => STEPS.filter(([k]) => "short" === k || ("quiz" === k ? own(r).length : r[k]?.length));
  // named syndromes before the loose findings
  const damage = (r) => r.lesion.map((o, i) => ({ o, i, t: word(r.id, `lesion.${i + 1}.syndrome`) })).sort((a, b) => !a.t - !b.t);
  function contents() {
    dock.innerHTML = `<div class="st-top"><h2 class="st-count">Step by step</h2>${shut()}</div><ol class="st-list">${stepsOf(part)
      .map(([k, t]) => {
        const n = "quiz" === k ? own(part).length : 0;
        return `<li><button type="button" data-step="${k}"><span>${t}</span>${n ? `<small>${n} question${n > 1 ? "s" : ""}</small>` : read.has(`${part.id}/${k}`) ? "<small>Read</small>" : ""}</button></li>`;
      })
      .join("")}</ol><p class="st-foot">For learning, not for clinical decisions.</p>`;
  }
  const shut = () => `<button type="button" class="iconbtn dx-shut" data-st="shut" aria-label="Close these notes" title="Close these notes"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg></button>`;

  // "Patel et al., 2023", or the name of the book or site when no author is given
  function cite(key) {
    const s = book.refs[key];
    if (!s) return "";
    const w = (s.authors || "").split(",").map((e) => e.trim()),
      who = w[0] ? w[0].replace(/ \(editors?\)$/, "").replace(/ [A-Z]{1,4}$/, "") + (w.length > 1 ? " et al." : "") : s.source;
    return `<a href="${esc(s.url)}" target="_blank" rel="noopener" title="${esc(`${s.title}. ${s.source}`)}">${esc(who)}, ${esc(s.year)}</a>`;
  }
  const refs = (list, tag = "") => `<p class="st-src">${tag ? `<span class="st-tag">${tag}</span>` : ""}${(list || []).map(cite).filter(Boolean).join("")}</p>`;
  const fact = (id, key, o, title = "", tag = "") => `<li>${title ? `<h3>${esc(title)}</h3>` : ""}<p>${esc(word(id, key))}</p>${refs(o.refs, tag)}</li>`;

  const pearl = (r) => `<div class="st-pearl"><h3>Remember this</h3><p>${esc(word(r.id, "pearl"))}</p>${refs(r.pearl.refs)}</div>`;
  function onward(r) {
    const nx = book.list[(book.list.indexOf(r) + 1) % book.list.length];
    return `<button type="button" class="st-next" data-part="${nx.id}"><small>Next part</small>${esc(word(nx.id, "name"))}</button>`;
  }
  // push: opened from the list of steps; asIs: the browser's history already points here
  function page(k, asIs = false, push = false) {
    const r = part,
      id = r.id,
      all = stepsOf(r),
      at = all.findIndex(([e]) => e === k),
      next = all[at + 1];
    step = k;
    mark(`${id}/${k}`);
    asIs || remember(push, push || !!history.state?.sub);
    if ("quiz" === k) return ask(shuffle(own(r)), false);
    quiz = null;
    let h = "";
    if ("short" === k) {
      const d = damage(r)[0];
      h = `${r.blood?.length ? fact(id, "blood.1", r.blood[0], "Blood supply") : ""}${d ? fact(id, `lesion.${d.i + 1}`, d.o, d.t ? `If it is damaged: ${lower(d.t)}` : "If it is damaged", SIDE[d.o.side]) : ""}<li><h3>Remember this</h3><p>${esc(word(id, "pearl"))}</p>${refs(r.pearl.refs)}</li>`;
    } else if ("location" === k) {
      h = r.location.map((o, i) => fact(id, `location.${i + 1}`, o)).join("");
      if (r.brodmann)
        h += r.brodmann.map((o, i) => `<li><h3>Brodmann area ${esc(o.area)}</h3>${word(id, `brodmann.${i + 1}`) ? `<p>${esc(word(id, `brodmann.${i + 1}`))}</p>` : ""}${refs(o.refs)}</li>`).join("");
    } else if ("function" === k) {
      h = r.function.map((o, i) => fact(id, `function.${i + 1}`, o, "", EVIDENCE[o.evidence])).join("");
      if (r.laterality) h += r.laterality.map((o, i) => fact(id, `laterality.${i + 1}`, o, i ? "" : "Left and right")).join("");
      const e = new Set(r.function.map((o) => o.evidence));
      if (e.has("imaging") || e.has("animal"))
        h += `<li class="st-key">${e.has("imaging") ? "<p><b>Brain scans:</b> rests mostly on correlation in brain imaging.</p>" : ""}${e.has("animal") ? "<p><b>Animal studies:</b> not confirmed directly in people.</p>" : ""}<p>Everything else was shown by lesions, stimulation or recordings in people, or is textbook knowledge.</p></li>`;
    } else if ("connections" === k) h = r.connections.map((o, i) => fact(id, `connections.${i + 1}`, o, word(id, `connections.${i + 1}.tract`))).join("");
    else if ("lesion" === k) h = damage(r).map(({ o, i, t }) => fact(id, `lesion.${i + 1}`, o, t, SIDE[o.side])).join("");
    else if ("diseases" === k)
      h =
        r.diseases.map((o, i) => fact(id, `diseases.${i + 1}`, o, word(id, `diseases.${i + 1}.name`)).replace(/<\/li>$/, maps("Maps about this condition", mapsFor(o.disorder)) + "</li>")).join("") +
        ([r.maps.focus, r.maps.peak].some((e) => e?.length)
          ? `<li><h3>In this atlas</h3>${maps("Maps aimed at this part", r.maps.focus)}${maps("Maps with a peak here", r.maps.peak)}<p class="st-small">A peak shows signal, not cause.</p></li>`
          : "");
    else h = r[k].map((o, i) => fact(id, `${k}.${i + 1}`, o)).join("");
    dock.innerHTML = `${top(all, at)}<ul class="st-facts">${h}</ul>${next ? `<button type="button" class="st-next" data-step="${next[0]}"><small>Next</small>${next[1]}</button>` : pearl(r) + onward(r)}`;
    settle();
  }
  const top = (all, at) =>
    `<div class="st-top"><button type="button" class="st-back" data-st="contents"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.500 5.500 8l4.500 4.500"/></svg>All steps</button><span class="st-here">${esc(word(part.id, "name"))}</span>${shut()}</div>
     <p class="st-bar" role="img" aria-label="Step ${at + 1} of ${all.length}">${all.map((e, i) => `<i${i <= at ? ' class="on"' : ""}></i>`).join("")}</p><h2 tabindex="-1">${all[at][1]}</h2>`;
  // bring the top of the notes into view and tell a screen reader where it is
  function settle() {
    const h = $("h2[tabindex]", dock);
    h?.focus({ preventScroll: true });
    if (!narrow.matches) return void scrollTo({ top: 0 });
    const s = $(".dx-stage"),
      over = s && "sticky" === getComputedStyle(s).position ? s.offsetHeight : 0;
    // beside the brain on a phone held sideways, a tap on the brain needs the brain in view
    if (quiz?.find && !quiz.done && !over) return void scrollTo({ top: 0 });
    const y = dock.getBoundingClientRect().top + scrollY - over;
    scrollTo({ top: Math.max(0, y), behavior: calm.matches ? "auto" : "smooth" });
  }

  // ---------- maps of the atlas
  const meta = () => window.Atlas?.curated?.()?.meta || {};
  const mapsFor = (d) => (d ? Object.keys(meta()).filter((id) => d === (meta()[id].disorder || meta()[id].dimension)) : []);
  function maps(title, ids) {
    const m = meta(),
      list = (ids || []).filter((id) => m[id]);
    return list.length
      ? `<details class="decref-fold"><summary>${title} (${list.length})</summary><div class="st-maps">${list.map((id) => `<button type="button" data-map="${id}">${esc(m[id].short.replace(/ \((cortex \+ subcortex|cortex)\)$/, ""))}</button>`).join("")}</div></details>`
      : "";
  }

  // ---------- quiz
  const shuffle = (a) => {
    const b = [...a];
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  };
  const POOLS = [
    ["all", "All parts", () => true],
    ["read", "Parts you have read", visited],
    ["cortex", "Cortex", (r) => !!r.parcellation || !GROUP[r.kind]],
    ["deep", "Deep parts and white matter", (r) => "subcortical" === r.kind || "white_matter" === r.kind],
    ["stem", "Brainstem and cerebellum", (r) => "brainstem" === r.kind || "cerebellum" === r.kind],
  ];
  // one page to say what the questions should cover
  function setup() {
    part = quiz = want = null;
    step = "quiz";
    lit = {};
    names = false;
    document.body.classList.remove("st-testing");
    remember(true);
    $("#sttitle").textContent = "Quiz me";
    $("#stsum").textContent = `Up to ten questions${brain()?.ready?.() ? ", some answered by tapping the brain" : ""}.`;
    say("");
    side("outer");
    draw({ view: "outer" });
    dock.innerHTML = `<div class="st-top"><h2 class="st-count" tabindex="-1">What should it cover?</h2>${shut()}</div><ul class="st-list">${POOLS.map(([k, t, f]) => {
      const n = book.list.filter(f).length;
      return n ? `<li><button type="button" data-pool="${k}"><span>${t}</span><small>${n} part${n > 1 ? "s" : ""}</small></button></li>` : "";
    }).join("")}</ul>`;
    panel(true);
    settle();
  }
  // parts a reader can fairly be asked to point at: large, in view from one side, with a border that can be seen
  const UNFAIR = ["rostralmiddlefrontal", "caudalmiddlefrontal"];
  function spot(r) {
    if (SHAPES.includes(r.id)) return noDeep ? "" : "deep";
    const f = r.parcellation && brain()?.face?.(r.parcellation.L);
    if (!f || f.hidden || f.n < 100 || UNFAIR.includes(r.id)) return "";
    return f.dir[0] < -0.15 ? "outer" : f.dir[0] > 0.2 ? "inner" : "";
  }
  let pool = "all";
  function mixed(k = pool) {
    pool = k;
    const from = book.list.filter(POOLS.find(([e]) => e === k)[2]),
      find = [];
    if (brain()?.ready?.()) {
      // with few parts to ask about, at most a third of them are asked on the model
      const by = shuffle(from.filter(spot)),
        most = Math.min(3, Math.floor(from.length / 3)),
        kinds = new Set();
      find.push(...by.filter((r) => !kinds.has(spot(r)) && kinds.add(spot(r))));
      find.push(...by.filter((r) => !find.includes(r)));
      find.length = Math.min(most, find.length);
    }
    // a part to be found is never the subject of another question, which would name or light it
    const all = shuffle(from.filter((r) => !find.includes(r)).flatMap((r) => r.quiz.map((q, i) => ({ r, i })))),
      seen = new Set(),
      // a different part each time, then second questions if there are too few parts
      first = all.filter(({ r }) => !seen.has(r.id) && seen.add(r.id));
    const ten = [...first, ...all.filter((e) => !first.includes(e))].slice(0, 10 - find.length);
    find.forEach((r, i) => ten.splice(1 + 3 * i, 0, { r, find: spot(r) }));
    part = null;
    step = "quiz";
    remember(false);
    document.body.classList.add("st-testing");
    panel(true);
    $("#stsum").textContent = "";
    ask(ten, true);
  }
  function ask(list, all) {
    quiz = { list, all, at: 0, right: 0, missed: [] };
    list.length ? question() : contents();
  }
  function question() {
    const q = quiz.list[quiz.at],
      id = q.r.id,
      n = `Question ${quiz.at + 1} of ${quiz.list.length}`,
      steps = quiz.all ? null : stepsOf(part);
    quiz.done = false;
    quiz.find = !!q.find;
    quiz.listed = false;
    quiz.since = performance.now();
    const headline = quiz.all
      ? `<div class="st-top"><p class="st-count">${n}</p>${shut()}</div><p class="st-bar" aria-hidden="true">${quiz.list.map((e, i) => `<i${i <= quiz.at ? ' class="on"' : ""}></i>`).join("")}</p>`
      : top(steps, steps.length - 1).replace(/<h2.*<\/h2>/, `<p class="st-count">${n}</p>`);
    if (quiz.all) {
      lit = {};
      want = null;
      say("");
      $("#sttitle").textContent = q.find ? `Find the ${lower(word(id, "name"))}` : "Quiz";
      draw({ view: q.find || "outer" });
      side(q.find || "outer");
    }
    if (q.find) {
      dock.innerHTML = `${headline}<h2 tabindex="-1">Find the ${esc(lower(word(id, "name")))}</h2><p class="st-ask">Tap it on the brain. You can turn the brain first.</p><div class="st-acts"><button type="button" class="st-plain" data-st="list">Choose from a list</button><button type="button" class="st-plain" data-st="reveal">Show me</button></div><div class="st-why" aria-live="polite"></div>`;
      return settle();
    }
    const k = `quiz.${q.i + 1}`;
    const said = quiz.all ? word(id, `${k}.q`).replace(/\bThis region is\b/, `The ${lower(word(id, "name"))} is`) : word(id, `${k}.q`);
    dock.innerHTML = `${headline}<h2 class="st-q" tabindex="-1">${esc(said)}</h2><div class="st-options">${shuffle([0, 1, 2, 3].slice(0, q.r.quiz[q.i].options))
      .map((m) => `<button type="button" data-opt="${m}">${esc(word(id, `${k}.option.${m}`))}</button>`)
      .join("")}</div><div class="st-why" aria-live="polite"></div>`;
    settle();
  }
  // the same question without a pointer
  function listed() {
    const q = quiz.list[quiz.at],
      close = (r) => shuffle(book.list.filter((e) => e !== r && spot(e) === q.find)).sort((a, b) => (group(b) === group(r)) - (group(a) === group(r)));
    // the first name is already on the page, so ask about a neighbor of it
    const r = (q.r = close(q.r)[0]),
      near = close(r);
    $(".st-acts", dock).outerHTML = `<div class="st-options">${shuffle([r, ...near.slice(0, 3)])
      .map((e) => `<button type="button" data-named="${e.id}">${esc(word(e.id, "name"))}</button>`)
      .join("")}</div>`;
    // the list asks for a name, so the part has to be lit
    $("h2", dock).textContent = "Which part is lit?";
    $("#sttitle").textContent = "Which part is lit?";
    $(".st-ask", dock).remove();
    quiz.listed = true;
    want = r;
    show3d(r, false);
    $(".st-options button", dock).focus({ preventScroll: true });
  }
  function show3d(r, turn) {
    const v = quiz.list[quiz.at].find;
    lit = { ids: cortexIds(r), deep: SHAPES.includes(r.id) ? r.id : null };
    side(v);
    return draw({ ...lit, view: v, turn });
  }
  const lower = (s) => (/^(Broca|Wernicke|Gerstmann|Dejerine|Papez|Heschl|Balint|Alzheimer|Parkinson|Huntington|Wallenberg|Weber|Benedikt|Claude|Parinaud|Foville|Millard|Kl[uü]ver|Korsakoff|Horner|Marchiafava|Anton|Charles|Percheron)/.test(s) ? s : s.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()));
  function verdict(ok, text, sources, lead = ok ? "Right." : "Not quite.") {
    const q = quiz.list[quiz.at];
    quiz.done = true;
    ok ? quiz.right++ : quiz.missed.push(q.r.id);
    const last = quiz.at === quiz.list.length - 1;
    $(".st-acts", dock)?.remove();
    $(".st-why", dock).innerHTML = `<p><b class="${ok ? "ok" : "no"}">${lead}</b> ${text}</p>${sources ? refs(sources) : ""}<p class="st-small" id="stlit" hidden></p><button type="button" class="st-next" data-st="${last ? "score" : "nextq"}">${last ? "See your score" : "Next question"}</button>`;
    $(".st-why .st-next", dock).focus({ preventScroll: true });
    $(".st-why", dock).scrollIntoView({ block: "nearest", behavior: calm.matches ? "auto" : "smooth" });
  }
  function called(id) {
    const key = quiz.list[quiz.at].r.id;
    if (quiz.done) return;
    $$(".st-options button", dock).forEach((b) => {
      const o = b.dataset.named;
      b.disabled = true;
      o === key ? b.classList.add("ok") : o === id && b.classList.add("no");
      if (o === key || o === id) b.insertAdjacentHTML("beforeend", `<small>${o === key ? "Right answer" : "Your answer"}</small>`);
    });
    found(id, true);
  }
  function answer(m) {
    const q = quiz.list[quiz.at],
      key = q.r.quiz[q.i].answer;
    if (quiz.done) return;
    $$(".st-options button", dock).forEach((b) => {
      const o = +b.dataset.opt;
      b.disabled = true;
      o === key ? b.classList.add("ok") : o === m && b.classList.add("no");
      if (o === key || o === m) b.insertAdjacentHTML("beforeend", `<small>${o === key ? "Right answer" : "Your answer"}</small>`);
    });
    if (quiz.all) lightQuiet(q.r);
    verdict(m === key, esc(word(q.r.id, `quiz.${q.i + 1}.why`)), q.r.quiz[q.i].refs);
  }
  // name what the answer lights, or say why nothing is
  function lightQuiet(r) {
    light(r, true).then((note) => {
      const p = $("#stlit", dock);
      if (!p || want !== r) return;
      const drawn = r.parcellation || SHAPES.includes(r.id) || DOTS[r.id];
      p.textContent = drawn ? `Lit now: ${word(r.id, "name")}.` : `About: ${word(r.id, "name")}. ${note}`;
      p.hidden = !brain()?.ready?.();
      $(".st-why .st-next", dock).scrollIntoView({ block: "nearest", behavior: calm.matches ? "auto" : "smooth" });
    });
  }
  function found(id, named = false) {
    const q = quiz.list[quiz.at],
      ok = id === q.r.id,
      right = `The ${esc(lower(word(q.r.id, "name")))}`;
    if (quiz.done) return;
    show3d(q.r, !ok || named);
    if (!id) return verdict(false, `${right} is lit now. This one counts as missed.`, null, "Here it is.");
    verdict(ok, ok ? esc(word(id, "summary")) : named ? `${right} is lit.` : `That is the ${esc(lower(word(id, "name") || "brainstem"))}. ${right} is lit now.`, null);
  }
  function score() {
    const n = quiz.list.length,
      again = [...new Set(quiz.missed)];
    document.body.classList.remove("st-testing");
    let h = `<h2 tabindex="-1">${quiz.right} of ${n} right</h2>`;
    if (!quiz.all) {
      h += pearl(part) + onward(part);
    } else
      h += `${again.length ? `<h3>Read these again</h3><div class="st-maps">${again.map((id) => `<button type="button" data-part="${id}">${esc(word(id, "name"))}</button>`).join("")}</div>` : "<p>Nothing to read again.</p>"}<button type="button" class="st-next" data-st="more">${n < 10 ? "Again" : "Ten more"}</button><button type="button" class="st-plain" data-st="setup">Change what it covers</button>`;
    dock.innerHTML = `<div class="st-top">${quiz.all ? "<span></span>" : '<button type="button" class="st-back" data-st="contents"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.500 5.500 8l4.500 4.500"/></svg>All steps</button>'}${shut()}</div>${h}`;
    quiz = { ...quiz, done: true, find: false, over: true };
    quiz.all && ($("#sttitle").textContent = "Quiz");
    settle();
  }

  // ---------- the list of all parts
  const GROUP = { subcortical: "Deep parts", white_matter: "White matter", brainstem: "Brainstem", cerebellum: "Cerebellum" },
    group = (r) => (r.lobe ? ("Insula" === r.lobe ? "Insula" : "Cingulate" === r.lobe ? "Cingulate cortex" : `${r.lobe} lobe`) : GROUP[r.kind] || "Other cortex");
  function choose(filter = "") {
    if (!book) return;
    if (!picker.firstChild) {
      const g = new Map();
      book.list.forEach((r) => g.set(group(r), [...(g.get(group(r)) || []), r]));
      picker.innerHTML = `<div class="st-pickbar"><input type="search" placeholder="Search ${book.list.length} parts" aria-label="Search parts of the brain" autocomplete="off"><button type="button" class="iconbtn" data-st="closepick" aria-label="Close the list"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg></button></div><div class="st-groups"><div class="st-cols">${[...g]
        .map(([t, l]) => `<section><h2>${esc(t)}</h2>${l.map((r) => `<button type="button" data-part="${r.id}">${esc(word(r.id, "name"))}</button>`).join("")}</section>`)
        .join("")}</div><div class="st-found" hidden></div><p class="st-none" hidden>No match. Try another name, such as precentral gyrus or area 4.</p></div>`;
      $("input", picker).addEventListener("input", sift);
      $("input", picker).addEventListener("keydown", (e) => "Enter" === e.key && $(".st-found:not([hidden]) button", picker)?.click());
    }
    const i = $("input", picker);
    i.value = filter;
    sift();
    $$("[data-part]", picker).forEach((b) => (b.dataset.part === part?.id ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current")));
    picker.showModal();
    narrow.matches || filter ? $(filter ? ".st-found button" : "section button", picker)?.focus() : i.focus();
  }
  const words = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’]/g, "").split(/[^a-z0-9]+/).filter(Boolean);
  // one letter wrong, missing, extra or swapped
  function near(a, b) {
    if (a.length < 5 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    let p = a.length,
      q = b.length;
    while (p > i && q > i && a[p - 1] === b[q - 1]) (p--, q--);
    return (p - i <= 1 && q - i <= 1) || (2 === p - i && 2 === q - i && a[i] === b[i + 1] && a[i + 1] === b[i]);
  }
  let index = null;
  function look(query) {
    index ||= book.list.map((r) => ({
      r,
      name: words(word(r.id, "name")),
      also: words(`${ALSO[r.id] || ""} ${group(r)} ${(r.brodmann || []).map((b) => `brodmann area ba${b.area} ${b.area}`).join(" ")}`),
      text: words(Object.entries(book.text[r.id]).filter(([k]) => !k.startsWith("quiz")).map(([, v]) => v).join(" ")),
    }));
    const w = words(query);
    if (!w.length) return { named: [], told: [] };
    const area = /^(ba)?\d+[a-c]?$/,
      // a number is a Brodmann area and has to match whole
      has = (list, e) => list.some((x) => (area.test(e) ? x === e || (/\d$/.test(e) && area.test(x) && x.replace(/[a-c]$/, "") === e) : x.startsWith(e))),
      every = (f) => index.filter(f).map((e) => e.r),
      seen = new Set(),
      add = (l) => l.filter((r) => !seen.has(r) && seen.add(r)),
      named = [...add(every((e) => w.every((x) => e.name.includes(x) || e.also.includes(x)))), ...add(every((e) => w.every((x) => has(e.name, x)))), ...add(every((e) => w.every((x) => has(e.name, x) || has(e.also, x))))];
    if (!named.length) named.push(...add(every((e) => w.every((x) => has(e.name, x) || has(e.also, x) || e.name.some((y) => near(x, y)) || e.also.some((y) => near(x, y))))));
    return { named, told: named.length ? [] : add(every((e) => w.every((x) => x.length > 2 && has(e.text, x)))).slice(0, 12) };
  }
  function sift() {
    const q = $("input", picker).value.trim(),
      out = $(".st-found", picker),
      { named, told } = q ? look(q) : { named: [], told: [] },
      list = (l) => l.map((r) => `<button type="button" data-part="${r.id}">${esc(word(r.id, "name"))}</button>`).join("");
    $(".st-cols", picker).hidden = !!q;
    out.hidden = !named.length && !told.length;
    out.innerHTML = named.length ? list(named) : told.length ? `<h2>Mentioned in the notes on</h2>${list(told)}` : "";
    $(".st-none", picker).hidden = !q || !out.hidden;
  }

  // ---------- presses
  const step1 = (d) => {
    const i = part ? book.list.indexOf(part) : d > 0 ? -1 : 0;
    show(book.list[(i + d + book.list.length) % book.list.length].id, false, !part);
    $("#stlive").textContent = word(part.id, "name");
  };
  function steps() {
    step = "";
    quiz = null;
    contents();
    remember(false);
    $(".st-list button", dock)?.focus({ preventScroll: true });
  }
  const ACTS = {
    retry: () => ((on = false), open((wanted()?.[1] || "").toLowerCase(), true, history.state?.step, false)),
    shut: () => home(true, true),
    contents: () => (history.state?.sub ? ((leaving = true), history.back()) : steps()),
    reveal: () => found(""),
    list: listed,
    setup,
    more: () => mixed(),
    nextq: () => (quiz.at++, question()),
    score,
    closepick: () => picker.close(),
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("button");
    if (e.target === picker) return picker.close();
    if (!b) return;
    if ("modestudy" === b.id || "streturn" === b.id) return on ? home(true, true) : void open(last?.id, true, last?.step);
    if ("modemaps" === b.id) return close(true);
    if (b.dataset.study) return void open(b.dataset.study);
    if (!on) return;
    // the second half of a double press must not act on what the first one brought up
    if (leaving || (dock.contains(b) && (e.detail > 1 || (quiz && !quiz.done && performance.now() - quiz.since < 350)))) return;
    if ("stchoose" === b.id) return choose();
    if ("stprev" === b.id) return book && step1(-1);
    if ("stnext" === b.id) return book && step1(1);
    if (b.dataset.st) return ACTS[b.dataset.st]();
    if (b.dataset.side) {
      side(b.dataset.side);
      say("inner" === b.dataset.side ? CUT : "");
      if (!book) return;
      const v = b.dataset.side,
        folded = "outer" === v && lit.buried;
      folded && say("It lies inside a fold, so the surface is inflated to show it.");
      draw({ ...lit, view: v, buried: folded, turn: folded || "own" }).then((ok) => ok && names && brain()?.tints && deepNames());
      if (!part && !quiz) "deep" === v ? deepNames() : names && ((names = false), panel(false));
      return;
    }
    if (dock.contains(b) || picker.contains(b)) {
      if (b.dataset.step) return page(b.dataset.step, false, !step);
      if (b.dataset.pool) return mixed(b.dataset.pool);
      if (b.dataset.named) return called(b.dataset.named);
      if (b.dataset.find) return choose(b.dataset.find);
      if (b.dataset.opt) return answer(+b.dataset.opt);
      if (b.dataset.map) {
        back.textContent = `Back to ${lower(word(part.id, "name"))}`;
        close(true, false);
        back.hidden = false;
        return window.AtlasDecimate.openMap(b.dataset.map);
      }
      if (b.dataset.part) return (picker.open && picker.close(), show(b.dataset.part, true, true));
    }
  });
  dock.addEventListener("keydown", (e) => "Escape" === e.key && !e.defaultPrevented && !leaving && !(quiz?.all && !quiz.over) && (part && step ? ACTS.contents() : home(true, true)));

  // ---------- links such as #study/insula open here
  const wanted = () => /^#study(?:\/([a-z]+))?$/i.exec(location.hash);
  function arrive() {
    calmDown();
    if (!wanted()) return on && close(false);
    later(
      () => {
        const w = wanted();
        w && open((w[1] || "").toLowerCase(), false, history.state?.step, false);
      },
      () => $("#decrefs") && (brain()?.ready?.() || $(".no-gl")),
    );
  }
  addEventListener("popstate", () => {
    leaving = false;
    // a jump inside the page, such as the skip link, is not a way out
    if (on && location.hash && !wanted()) return;
    const w = wanted(),
      to = history.state?.step;
    picker.open && picker.close();
    if (!w || !on || !book) return arrive();
    if (!w[1]) return home(true);
    if (part?.id !== w[1].toLowerCase()) return open(w[1].toLowerCase(), true, to, false);
    // the same part: only the step changed
    to ? page(to, true) : steps();
  });
  arrive();
  window.AtlasStudy = { open, close };
})();
