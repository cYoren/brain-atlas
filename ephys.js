/*! Brain Atlas. MIT licence: see LICENSE. */
(() => {
  "use strict";
  const e = (e, t = document) => t.querySelector(e),
    t = (e, t = document) => [...t.querySelectorAll(e)],
    a = (e) => String(e ?? "").replace(/[&<>"']/g, (e) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[e]),
    n = { med: "Median", mean: "Mean", var: "Variance", mad: "MAD", iqr: "IQR" },
    o = { prev: "Rest just before", first: "First rest", all: "All rest" },
    s = { L: "Left", R: "Right", B: "Bilateral" },
    i = { con: "Conservative", lib: "Liberal" },
    r = { B04: "first stimulation session · depressed", C24: "after 24 weeks of stimulation · well" },
    l = { on: "On-target", off: "Off-target" },
    c = [
      ["B04", "on"],
      ["B04", "off"],
      ["C24", "on"],
      ["C24", "off"],
    ],
    d = ["905", "906", "907", "908"],
    f = { left: [-1, 0, 0.15], right: [1, 0, 0.15], front: [0, 1, 0.15], back: [0, -1, 0.15], top: [0, -0.02, 1] },
    p = ["#00007f", "#0000ff", "#007fff", "#00ffff", "#7fff7f", "#ffff00", "#ff7f00", "#ff0000", "#7f0000"],
    u = ["#a8cfff", "#3987e5", "#383835", "#e0524a", "#ffb9ae"],
    h = 8354416,
    m = { value: 0.5 },
    v = {},
    g = !(!window.matchMedia || !matchMedia("(prefers-reduced-motion: reduce)").matches),
    b = "atlas.ephys",
    w = {
      patients: ["906", "907", "908"],
      band: 2,
      stim: "B",
      tier: "con",
      lim: 1,
      cmap: "rainbow",
      estat: "med",
      base: "prev",
      focus: "B04|on",
      conn: "hcp",
      tracts: "both",
      elec: "glow",
      brain: "glass",
      map: "",
      mthr: 0.35,
      talpha: 0.5,
      talphaV: 2,
      esize: 1,
    },
    E = { ...w };
  try {
    const e = JSON.parse(localStorage.getItem(b) || "{}");
    for (const t in w) t in e && (E[t] = e[t]);
    e.talphaV !== w.talphaV && (E.talpha = w.talpha);
  } catch (e) {}
  !0 === E.elec ? (E.elec = "glow") : !1 === E.elec && (E.elec = "off");
  const y = () => {
    try {
      localStorage.setItem(b, JSON.stringify(E));
    } catch (e) {}
  };
  let M = null,
    T = 0,
    x = 0,
    $ = !1,
    S = null,
    C = -1;
  const R = {},
    H = new Map(),
    A = {};
  function B(e) {
    e in R ||
      H.has(e) ||
      H.set(
        e,
        fetch(`ephys/segs/${e}`)
          .then((e) => (e.ok ? e.arrayBuffer() : null))
          .catch(() => null)
          .then((t) => {
            ((R[e] = t ? new Int16Array(t) : null), H.delete(e), H.size || De());
          }),
      );
  }
  ("1" === document.body.dataset.staging || new URLSearchParams(location.search).has("staging")) &&
    fetch("ephys/index.json")
      .then((e) => (e.ok ? e.json() : null))
      .then((e) => {
        e &&
          e.segidx &&
          ((M = e),
          (T = e.labels.length),
          (x = e.bands.length),
          e.connectomes[E.conn] || (E.conn = Object.keys(e.connectomes)[0]),
          (E.patients = d.filter((e) => E.patients.includes(e))),
          E.patients.length || (E.patients = w.patients.slice()),
          c.some(([e, t]) => E.focus === `${e}|${t}`) || (E.focus = w.focus),
          (E.band >= 0 && E.band < x) || (E.band = w.band),
          ["glow", "beams", "offset", "plain", "off"].includes(E.elec) || (E.elec = w.elec),
          ["glass", "map"].includes(E.brain) || (E.brain = w.brain),
          (E.mthr >= 0.05 && E.mthr <= 0.95) || (E.mthr = w.mthr),
          (E.talpha >= 0.05 && E.talpha <= 1) || (E.talpha = w.talpha),
          (E.esize >= se && E.esize <= ie) || (E.esize = w.esize),
          (m.value = E.talpha),
          (S = d3.Delaunay.from(e.pos2)),
          (window.AtlasEphys = { ready: !0, show: qe }),
          document.dispatchEvent(new CustomEvent("atlas:ephys")));
      })
      .catch(() => {});
  const L = () => E.patients.length > 1,
    k = () => ("prev" === E.base ? { L: "pre", R: "off2", B: "off3" }[E.stim] : "pre"),
    z = () => ("all" === E.base ? ["pre", "off2", "off3", "post"] : [k()]),
    O = () =>
      "all" === E.base ? "all rest blocks (Off_pre, Off_2, Off_3, Off_post)" : { pre: "Off_pre", off2: "Off_2", off3: "Off_3" }[k()],
    F = {
      med: (e) => d3.median(e),
      mean: (e) => d3.mean(e),
      var: (e) => d3.variance(e),
      mad: (e) => {
        const t = d3.median(e);
        return d3.median(e, (e) => Math.abs(e - t));
      },
      iqr: (e) => {
        const t = Float64Array.from(e).sort();
        return d3.quantile(t, 0.75) - d3.quantile(t, 0.25);
      },
    };
  function G(e, t) {
    const a = E.stim,
      n = E.band,
      o = [];
    let s = !1;
    for (const n of E.patients) {
      const i = M.segidx[`${n}|${e}|${t}|${E.tier}`];
      if (!i || !i[a]) continue;
      const r = z().filter((e) => i[e]);
      if (!r.length) continue;
      const l = [i[a].file, ...r.map((e) => i[e].file)];
      (l.forEach(B),
        l.some((e) => void 0 === R[e])
          ? (s = !0)
          : l.some((e) => null === R[e]) || o.push([n, R[i[a].file], i[a].n, r.map((e) => [R[i[e].file], i[e].n])]));
    }
    if (s) return { loading: !0 };
    if (!o.length) return null;
    const i = new Float32Array(T),
      r = F[E.estat];
    for (let e = 0; e < T; e++) {
      const t = [];
      for (const [, a, s, i] of o) {
        const o = [];
        for (const [t, a] of i) for (let s = 0; s < a; s++) o.push(t[(s * T + e) * x + n] / 100);
        const r = d3.median(o);
        for (let o = 0; o < s; o++) t.push(a[(o * T + e) * x + n] / 100 - r);
      }
      i[e] = r(t);
    }
    return { v: i, used: o.map((e) => e[0]), ns: d3.sum(o, (e) => e[2]), np: d3.sum(o, (e) => d3.sum(e[3], (e) => e[1])) };
  }
  function _(e) {
    const t = E.patients[0],
      a = (a) => M.segidx[`${t}|${e.tp}|${e.tg}|${a}`];
    return "con" === E.tier && a("lib")
      ? "No conservative file: every epoch was rejected in curation. The liberal set has data."
      : "lib" === E.tier && a("con")
        ? "No liberal file for this session. The conservative set has data."
        : "No file for this session.";
  }
  let P = {};
  const j = new Uint8Array(768),
    N = () => "med" !== E.estat && "mean" !== E.estat,
    V = (e) => (e > 0 ? "+" : e < 0 ? "−" : "") + Math.abs(e).toFixed(2);
  const D = (e) => {
      let t = (e / E.lim + 1) / 2;
      return ((t = t < 0 ? 0 : t > 1 ? 1 : t), 3 * ((255 * t + 0.5) | 0));
    },
    q = (e) => {
      const t = D(e);
      return `rgb(${j[t]},${j[t + 1]},${j[t + 2]})`;
    };
  function I(e, t, n, o = (e) => U(t, e)) {
    const s = document.createElement("div");
    return (
      (s.className = "tgroup"),
      t && (s.dataset.key = t),
      (s.innerHTML =
        `<span class="tlabel">${e}</span><div class="seg">` +
        n
          .map(([e, t, n]) => `<button type="button" data-v="${e}" aria-pressed="false"${n ? ` title="${a(n)}"` : ""}>${t}</button>`)
          .join("") +
        "</div>"),
      s.addEventListener("click", (e) => {
        const t = e.target.closest("button");
        t && o(t.dataset.v);
      }),
      s
    );
  }
  function U(e, t) {
    if ("patients" === e) {
      const e = new Set(E.patients);
      if ((e.has(t) ? e.delete(t) : e.add(t), !e.size)) return;
      E.patients = d.filter((t) => e.has(t));
    } else if ("band" === e) E.band = +t;
    else if ("lim" === e) E.lim = +t;
    else if ("mthr" === e) E.mthr = +t;
    else {
      if ("talpha" === e) return ((E.talpha = +t), (m.value = E.talpha), y(), X(), void (Me && Me.dirty()));
      if ("esize" === e) return ((E.esize = +(2 ** +t).toFixed(3)), y(), X(), void de());
      E[e] = t;
    }
    (y(),
      "conn" === e && _e(),
      ("map" !== e && "mthr" !== e) || ke(),
      ("tracts" !== e && "elec" !== e && "conn" !== e && "brain" !== e) || Pe(),
      De());
  }
  function X() {
    (t("#econtrols .tgroup[data-key], #eviewbar .tgroup[data-key]").forEach((e) => {
      const a = e.dataset.key,
        n = String(E[a]);
      t("button", e).forEach((e) =>
        e.setAttribute("aria-pressed", String("patients" === a ? E.patients.includes(e.dataset.v) : e.dataset.v === n)),
      );
    }),
      (e("#elim").value = E.lim),
      (e("#elimo").textContent = `±${E.lim} dB`),
      (e("#econn").value = E.conn),
      (e("#etalpha").value = E.talpha),
      (e("#etalphao").textContent = E.talpha.toFixed(2)),
      (e("#esize").value = Math.log2(E.esize)),
      (e("#esizeo").textContent = `×${E.esize < 1 ? E.esize.toFixed(2) : E.esize.toFixed(1)}`),
      (e("#eviewbar .esizeg").hidden = "off" === E.elec),
      (e("#emthr").value = E.mthr),
      (e("#emthro").textContent = `${Math.round(100 * E.mthr)}%`));
    const a = "glass" === E.brain;
    (t('#eviewbar .tgroup[data-key="tracts"], #eviewbar .econn, #eviewbar .etalpha').forEach((e) => {
      e.hidden = !a;
    }),
      t("#eviewbar .emapg").forEach((e) => {
        e.hidden = a;
      }));
  }
  function Y() {
    $ = !0;
    e("#ephys").innerHTML =
      `\n      <div class="ehead">\n        <p class="kicker">Ephys · prototype · staging only · SCCwm-DBS, 257-channel dEEG</p>\n        <h2 id="etitle">Scalp response to SCC white-matter stimulation, with the engaged tracts</h2>\n        <p class="esub">Change in band power during stimulation, relative to rest in the same session, at every electrode of the net.\n          B04 is the first stimulation session (depressed), C24 the session after 24 weeks of stimulation (well); on-target against off-target.\n          Click a flat map to put it on the head.</p>\n      </div>\n      <div class="econtrols" id="econtrols"></div>\n      <div class="emain">\n        <div class="e3d">\n          <div class="ecap"><b id="efocus"></b><span id="efsub"></span></div>\n          <div class="eview" id="eview"><div class="load">Loading the 3D view…</div></div>\n          <div class="fview eviewbar" id="eviewbar"></div>\n          <div class="elegend">\n            <canvas id="elg" width="512" height="12"></canvas>\n            <div class="etk" id="elgt"></div>\n            <div class="ecaps"><span id="ecapl"></span><span id="ecapr"></span></div>\n          </div>\n          <p class="fnote" id="einfo"></p>\n        </div>\n        <div class="emaps" id="emaps"></div>\n      </div>\n      <ul class="enotes">\n        <li>Each map: every stimulation epoch's band power (dB) minus that patient's median over the baseline rest epochs, pooled over the ticked patients, then the chosen statistic across the pooled epochs (the preprint's computation; dbspace b466064 features).</li>\n        <li>Baseline: "Rest just before" uses the rest block before each stimulation (Off_pre for left, Off_2 for right, Off_3 for bilateral); "First rest" uses Off_pre for all three. Off_2 and Off_3 are short: check the epoch counts under each map.</li>\n        <li>Median and mean describe the level of power; variance, MAD (median absolute deviation) and IQR describe how much it varies from epoch to epoch.</li>\n        <li>Every disc and every sphere is one electrode, coloured by its own value; nothing is interpolated between electrodes. The strongest electrodes in each flat map are labelled. Flat maps are seen from above, nose up.</li>\n        <li>3D: electrodes at their MNI positions from the dashboard, on Brain Atlas's fsaverage glass brain. Glow: each electrode is one point of light in its colour, bigger and brighter with |value| (against the colour range); strong ones pulse slowly; the far side of the net is dimmed. Beams point out of the scalp for positive values and into the head for negative ones, as long as |value|. Glow + beams + offset moves each glow instead: out from the scalp for positive values (up to 3 cm at the top of the colour range), in toward the brain for negative ones, stopping 4 mm short of the cortex; a beam joins it to its place on the scalp. Size scales every electrode's circle, from small dots (×0.25) to circles 55 mm across (×12) that overlap over the whole head (the electrodes are about 2 cm apart), so the scalp reads as one surface; big glows dim by how much they overlap, so overlaps stay a colour rather than white. Double-click the slider for ×1. Tracts: streamlines with more than 7.5 mm inside each target's group preferential-tractography mask (rseeg's filter), up to 1,500 drawn per target. Each streamline adds its colour at the tract alpha, so dense bundles glow; the far side of the brain is dimmed.</li>\n        <li>Brain → Map surface swaps the glass brain and tracts for the solid cortex coloured by one of Brain Atlas's maps (the Grid's colours: warm for positive, cool for negative values, above the threshold), with the electrodes over it, so EEG hotspots can be read against disease hotspots. The electrodes sit on the scalp, about 1–2 cm above the cortex: line them up by looking straight down on the area.</li>\n        <li>B04 and C24 went through different filter chains, and on-target sessions were recorded before off-target ones. C24 files are labelled C25 on disk.</li>\n        <li>Source: the <a href="${a(M.source?.url || "#")}" target="_blank" rel="noopener">PhD work dashboard</a> (imported ${a(M.source?.imported || "")}). Patient data: this tab exists only on the staging site.</li>\n      </ul>\n      <section class="flow" id="eflow" aria-label="Flow: scalp flow modes"></section>`;
    const t = e("#econtrols");
    t.append(
      I(
        "Patients",
        "patients",
        d.map((e) => [e, `DBS${e}`, "Tick several to pool their epochs"]),
      ),
      I("Stimulation", "stim", Object.entries(s)),
      I(
        "Band",
        "band",
        M.bands.map((e, t) => [t, `${a(e[0])} <small>${a(e[1])}</small>`]),
      ),
      I("Baseline", "base", Object.entries(o)),
      I("Statistic", "estat", Object.entries(n)),
      I(
        "Epochs",
        "tier",
        Object.entries(i).map(([e, t]) => [e, t, "Epoch curation"]),
      ),
      I("Colours", "cmap", [
        ["rainbow", "Rainbow"],
        ["bluered", "Blue–red"],
      ]),
    );
    const c = document.createElement("div");
    ((c.className = "tgroup"),
      (c.innerHTML =
        '<label class="tlabel" for="elim">Range</label><input type="range" id="elim" min="0.5" max="6" step="0.5"><output id="elimo" for="elim" class="mono"></output>'),
      c.querySelector("input").addEventListener("input", (e) => U("lim", e.target.value)),
      t.append(c));
    const p = e("#eviewbar"),
      u = I("View", null, [["spin", "Spin"], ...Object.keys(f).map((e) => [e, e[0].toUpperCase() + e.slice(1)])], Oe),
      h = document.createElement("div");
    ((h.className = "tgroup econn"),
      (h.innerHTML = `<label class="tlabel" for="econn">Connectome</label><select id="econn" class="eselect">${Object.entries(M.connectomes)
        .map(([e, t]) => `<option value="${a(e)}">${a(t.label)}</option>`)
        .join("")}</select>`),
      h.querySelector("select").addEventListener("change", (e) => U("conn", e.target.value)));
    const m = document.createElement("div");
    ((m.className = "tgroup emapg"),
      (m.innerHTML =
        '<label class="tlabel" for="emap">Map</label><select id="emap" class="eselect"><option value="">Loading maps…</option></select>'),
      m.querySelector("select").addEventListener("change", (e) => U("map", e.target.value)));
    const v = document.createElement("div");
    ((v.className = "tgroup emapg"),
      (v.innerHTML =
        '<label class="tlabel" for="emthr" title="Share of the map\'s 99.5th-percentile |value|, as in the Grid">Threshold</label><input type="range" id="emthr" min="0.05" max="0.95" step="0.01"><output id="emthro" for="emthr" class="mono"></output>'),
      v.querySelector("input").addEventListener("input", (e) => U("mthr", e.target.value)));
    const g = document.createElement("div");
    ((g.className = "tgroup etalpha"),
      (g.innerHTML =
        '<label class="tlabel" for="etalpha" title="How much each streamline adds: they add up, so dense bundles glow">Tract alpha</label><input type="range" id="etalpha" min="0.05" max="1" step="0.05"><output id="etalphao" for="etalpha" class="mono"></output>'),
      g.querySelector("input").addEventListener("input", (e) => U("talpha", e.target.value)));
    const b = document.createElement("div");
    ((b.className = "tgroup esizeg"),
      (b.innerHTML = `<label class="tlabel" for="esize" title="How big each electrode's circle is: from small dots to circles that overlap over the whole head (×1 is the usual size)">Size</label><input type="range" id="esize" min="${Math.log2(se)}" max="${Math.log2(ie)}" step="any"><output id="esizeo" for="esize" class="mono"></output>`),
      b.querySelector("input").addEventListener("input", (e) => U("esize", e.target.value)),
      b.querySelector("input").addEventListener("dblclick", () => U("esize", 0)),
      p.append(
        u,
        I("Brain", "brain", [
          ["glass", "Glass + tracts", "The see-through cortex with the engaged tracts"],
          [
            "map",
            "Map surface",
            "The solid cortex coloured by one of Brain Atlas's maps, with only the electrodes over it: where EEG hotspots sit against disease hotspots",
          ],
        ]),
        I("Tracts", "tracts", [
          ["both", "Both"],
          ["on", '<i class="esw" style="background:#2e9e6b"></i>On-target'],
          ["off", '<i class="esw" style="background:#d0453b"></i>Off-target'],
        ]),
        I("Electrodes", "elec", [
          ["glow", "Glow", "A point of light per electrode: colour is the value; size and brightness grow with |value|"],
          ["beams", "Glow + beams", "Beams out of the scalp for positive values, into the head for negative ones, as long as |value|"],
          [
            "offset",
            "Glow + beams + offset",
            "Each electrode moves out from the scalp for positive values and in toward the brain for negative ones, by |value| (it stops short of the cortex); a beam ties it to its place on the scalp",
          ],
          ["plain", "Spheres", "The dashboard's spheres"],
          ["off", "Hidden"],
        ]),
        b,
        g,
        h,
        m,
        v,
      ),
      (function () {
        const t = e("#emaps");
        for (const a of ["B04", "C24"]) {
          const n = document.createElement("div");
          ((n.className = "egrp"), (n.innerHTML = `<div class="egh"><b>${a}</b><span>${r[a]}</span></div><div class="epair"></div>`));
          for (const t of ["on", "off"]) {
            const o = document.createElement("button");
            ((o.type = "button"),
              (o.className = "emap"),
              (o.innerHTML = `<span class="emt">${l[t]}</span><span class="ecv"><canvas></canvas><span class="enone" hidden></span></span><span class="est mono"></span><span class="eep"></span>`),
              e(".epair", n).append(o));
            const s = (A[`${a}|${t}`] = {
              tp: a,
              tg: t,
              btn: o,
              cv: e("canvas", o),
              none: e(".enone", o),
              st: e(".est", o),
              ep: e(".eep", o),
              base: document.createElement("canvas"),
              v: null,
            });
            (o.addEventListener("click", () => {
              ((E.focus = `${a}|${t}`), y(), De());
            }),
              s.cv.addEventListener("pointermove", (e) => Q(s, e)),
              s.cv.addEventListener("pointerleave", () => K(-1, null)));
          }
          t.append(n);
        }
        new ResizeObserver(() => {
          (clearTimeout(W),
            (W = setTimeout(() => {
              for (const e in A) (Z(A[e]), J(A[e]));
            }, 80)));
        }).observe(t);
      })());
  }
  let W = 0;
  function Z(e) {
    const t = Math.max(60, Math.round(e.cv.clientWidth * (window.devicePixelRatio || 1)));
    e.cv.width = e.cv.height = e.base.width = e.base.height = t;
    const a = e.base.getContext("2d");
    if ((a.clearRect(0, 0, t, t), !e.v)) return;
    const n = M.ext,
      o = M.pos2,
      s = 2 * Math.PI,
      i = (e) => ((e + n) / (2 * n)) * t,
      r = (e) => ((n - e) / (2 * n)) * t,
      l = t / 220,
      c = i(1) - i(0);
    ((a.strokeStyle = P.line),
      (a.lineWidth = 1 * l),
      (a.lineJoin = "round"),
      a.beginPath(),
      a.arc(i(0), r(0), c, 0, s),
      a.stroke(),
      a.beginPath(),
      a.moveTo(i(-0.1), r(0.995)),
      a.lineTo(i(0), r(1.13)),
      a.lineTo(i(0.1), r(0.995)),
      a.stroke());
    const d = d3.range(T).sort((t, a) => Math.abs(e.v[t]) - Math.abs(e.v[a]));
    a.globalAlpha = 0.6;
    for (const t of d) ((a.fillStyle = q(e.v[t])), a.beginPath(), a.arc(i(o[t][0]), r(o[t][1]), 5.4 * l, 0, s), a.fill());
    ((a.globalAlpha = 0.92), (a.fillStyle = P.bg));
    for (const e of d) (a.beginPath(), a.arc(i(o[e][0]), r(o[e][1]), 1.5 * l, 0, s), a.fill());
    ((a.globalAlpha = 1), (a.fillStyle = P.ink), (a.font = `${6.2 * l}px ${P.mono}`), (a.textBaseline = "middle"));
    for (const t of d.slice(-12)) Math.abs(e.v[t]) >= 0.5 * E.lim && a.fillText(M.labels[t], i(o[t][0]) + 2.6 * l, r(o[t][1]) - 3.2 * l);
    ((a.fillStyle = P.ink2),
      (a.font = `500 ${11 * l}px ${P.sans}`),
      (a.textBaseline = "alphabetic"),
      (a.textAlign = "left"),
      a.fillText("L", 4 * l, t - 6 * l),
      (a.textAlign = "right"),
      a.fillText("R", t - 4 * l, t - 6 * l),
      (a.textAlign = "left"));
  }
  function J(e) {
    const t = e.cv.getContext("2d"),
      a = e.cv.width;
    if ((t.clearRect(0, 0, a, a), !e.v)) return;
    if ((t.drawImage(e.base, 0, 0), C < 0)) return;
    const n = M.ext,
      o = M.pos2[C],
      s = a / 220,
      i = ((o[0] + n) / (2 * n)) * a,
      r = ((n - o[1]) / (2 * n)) * a;
    (t.beginPath(),
      t.arc(i, r, 4.5 * s, 0, 6.2832),
      (t.fillStyle = q(e.v[C])),
      t.fill(),
      (t.lineWidth = 2 * s),
      (t.strokeStyle = P.bg),
      t.stroke(),
      t.beginPath(),
      t.arc(i, r, 6 * s, 0, 6.2832),
      (t.lineWidth = 1.4 * s),
      (t.strokeStyle = P.ink),
      t.stroke());
  }
  function Q(e, t) {
    if (!e.v) return K(-1, null);
    const a = M.ext,
      n = e.cv.getBoundingClientRect(),
      o = ((t.clientX - n.left) / n.width) * 2 * a - a,
      s = a - ((t.clientY - n.top) / n.height) * 2 * a,
      i = S.find(o, s),
      r = M.pos2[i][0] - o,
      l = M.pos2[i][1] - s;
    K(r * r + l * l < 0.03 ? i : -1, `${e.tp}|${e.tg}`, t);
  }
  function K(t, n, o) {
    const i = e("#tip"),
      r = t !== C;
    if (((C = t), t < 0)) i.hidden = !0;
    else {
      const e = M.bands[E.band][0];
      if (
        ((i.innerHTML =
          `<b class="mono">${a(M.labels[t])}</b> · ${a(e)} · ${s[E.stim].toLowerCase()} stim` +
          c
            .map(([e, a]) => {
              const o = `${e}|${a}`,
                s = A[o].v;
              return `<div class="etr${(n || E.focus) === o ? " on" : ""}"><i class="esw" style="background:${s ? q(s[t]) : "transparent"}"></i><span>${e} ${l[a].toLowerCase()}</span><span class="mono">${s ? V(s[t]) + " dB" : "no data"}</span></div>`;
            })
            .join("")),
        (i.hidden = !1),
        o)
      ) {
        const e = i.offsetWidth,
          t = i.offsetHeight;
        let a = o.clientX + 14,
          n = o.clientY + 14;
        (a + e > innerWidth - 8 && (a = o.clientX - e - 14),
          n + t > innerHeight - 8 && (n = o.clientY - t - 14),
          (i.style.left = Math.max(8, a) + "px"),
          (i.style.top = Math.max(8, n) + "px"));
      }
    }
    if (r) {
      for (const e in A) J(A[e]);
      Ve();
    }
  }
  const ee =
      "\n    uniform float uScale; uniform float uTime; uniform float uSize; uniform float uGrow; uniform float uBack;\n    attribute vec3 aNormal; attribute vec3 aColor; attribute float aMag; attribute float aPhase;\n    varying vec3 vCol; varying float vMag; varying float vFace;\n    void main() {\n      vec4 mv = modelViewMatrix * vec4(position, 1.0);\n      float pulse = 1.0 + 0.16 * smoothstep(0.35, 1.0, aMag) * sin(uTime * (1.4 + 3.2 * aMag) + aPhase);\n      gl_PointSize = max(2.0, uSize * (1.0 + uGrow * aMag) * pulse * uScale / -mv.z);\n      vFace = mix(uBack, 1.0, smoothstep(-0.25, 0.35, normalize(normalMatrix * aNormal).z));\n      vCol = aColor;\n      vMag = aMag;\n      gl_Position = projectionMatrix * mv;\n    }",
    te =
      "\n    uniform float uGain; uniform float uSpot;\n    varying vec3 vCol; varying float vMag; varying float vFace;\n    void main() {\n      vec2 p = gl_PointCoord * 2.0 - 1.0;\n      float r2 = dot(p, p);\n      if (r2 > 1.0) discard;\n      float r = sqrt(r2);\n      float core = smoothstep(0.34, 0.0, r);\n      float halo = (exp(-r2 * 5.0) - exp(-5.0)) / (1.0 - exp(-5.0));\n      float ring = smoothstep(0.08, 0.0, abs(r - 0.7)) * smoothstep(0.4, 1.0, vMag);\n      vec3 hot = mix(vCol, vec3(1.0), 0.6);\n      vec3 c = vCol * (0.75 * halo + uSpot * 0.9 * ring) + hot * uSpot * core * core;\n      gl_FragColor = vec4(c * vFace * (0.4 + 0.6 * vMag) * uGain, 1.0);\n    }",
    ae = 30,
    ne = 30,
    oe = 4,
    se = 0.25,
    ie = 12,
    re = 4.6,
    le = 2.3,
    ce = 312;
  function de() {
    if (!me) return;
    const e = E.esize,
      t = me.material.uniforms,
      a = Math.max(1, e),
      n = 2.2 / a,
      o = (re * e * (1 + 0.5 * n) * 0.316) / 2;
    ((t.uSize.value = re * e),
      (t.uGrow.value = n),
      (t.uSpot.value = 1 / (1 + Math.max(0, e - 1.5) / 1.5)),
      (t.uBack.value = 0.25 / a),
      (t.uGain.value = 1 / Math.max(1, (2 * Math.PI * o * o * 0.75) / ce)));
    const s = new THREE.Matrix4();
    (M.elec_mni.forEach((t, a) => {
      (s.makeScale(e, e, e).setPosition(t[0], t[1], t[2]), he.setMatrixAt(a, s));
    }),
      (he.instanceMatrix.needsUpdate = !0),
      Me.dirty());
  }
  let fe,
    pe,
    ue,
    he,
    me,
    ve,
    ge,
    be,
    we = null,
    Ee = null,
    ye = null,
    Me = null,
    Te = 400,
    xe = null,
    $e = null,
    Se = null,
    Ce = null,
    Re = null;
  const He = {},
    Ae = () => !e("#tab-ephys").hidden;
  function Be(t) {
    const a = e("#eview");
    if (!t)
      return void (a.innerHTML =
        '<div class="load">The 3D view needs WebGL, which this browser has turned off. The flat maps show the same data.</div>');
    ((Me = t), (fe = new THREE.Scene()), (Ce = Me.glassBrain()), fe.add(Ce), Me.mapSurface && ((Re = Me.mapSurface()), fe.add(Re.mesh)));
    const n = M.elec_mni,
      o = n.length,
      s = [0, 1, 2].map((e) => d3.min(n, (t) => t[e])),
      i = [0, 1, 2].map((e) => d3.max(n, (t) => t[e]));
    xe = new THREE.Vector3(...s.map((e, t) => (e + i[t]) / 2));
    const r = Math.max(...s.map((e, t) => (i[t] - e) / 2));
    ((Te = (1.18 * r) / Math.tan((Me.frame.FOV * Math.PI) / 360)), (Se = new Float32Array(3 * o)));
    const l = new THREE.Vector3();
    (n.forEach((e, t) => {
      (l.set(e[0], e[1], e[2]).sub(xe).normalize(), Se.set([l.x, l.y, l.z], 3 * t));
    }),
      (he = new THREE.InstancedMesh(new THREE.SphereGeometry(le, 14, 10), new THREE.MeshBasicMaterial({ color: 16777215 }), o)));
    const c = new THREE.Matrix4(),
      d = new THREE.Color(h);
    (n.forEach((e, t) => {
      (c.makeTranslation(e[0], e[1], e[2]), he.setMatrixAt(t, c), he.setColorAt(t, d));
    }),
      (he.renderOrder = 4));
    const f = new THREE.BufferGeometry();
    (f.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(n.flat()), 3)),
      f.setAttribute("aNormal", new THREE.BufferAttribute(Se, 3)),
      f.setAttribute("aColor", new THREE.BufferAttribute(new Float32Array(3 * o), 3)),
      f.setAttribute("aMag", new THREE.BufferAttribute(new Float32Array(o), 1)),
      f.setAttribute(
        "aPhase",
        new THREE.BufferAttribute(
          Float32Array.from(n, (e, t) => (2.399963 * t) % 6.2832),
          1,
        ),
      ),
      (me = new THREE.Points(
        f,
        new THREE.ShaderMaterial({
          uniforms: {
            uScale: Me.U.uScale,
            uTime: { value: 0 },
            uSize: { value: re },
            uGrow: { value: 2.2 },
            uBack: { value: 0.25 },
            uGain: { value: 1 },
            uSpot: { value: 1 },
          },
          vertexShader: ee,
          fragmentShader: te,
          transparent: !0,
          depthWrite: !1,
          blending: THREE.AdditiveBlending,
        }),
      )),
      (me.frustumCulled = !1),
      (me.renderOrder = 6),
      (we = new Float32Array(o)));
    const p = new THREE.Raycaster(),
      u = new THREE.Vector3(),
      m = new THREE.Vector3();
    (Ce.updateMatrixWorld(!0),
      n.forEach((e, t) => {
        (u.set(e[0], e[1], e[2]), m.set(-Se[3 * t], -Se[3 * t + 1], -Se[3 * t + 2]), p.set(u, m));
        const a = p.intersectObject(Ce, !1)[0];
        we[t] = Math.max(0, (a ? a.distance : 20) - oe);
      }),
      (Ee = Float32Array.from(n.flat())),
      (ye = Float32Array.from(n.flat())));
    const v = new THREE.BufferGeometry();
    (v.setAttribute("position", new THREE.BufferAttribute(new Float32Array(6 * o), 3)),
      v.setAttribute("color", new THREE.BufferAttribute(new Float32Array(6 * o), 3)),
      (ve = new THREE.LineSegments(
        v,
        new THREE.LineBasicMaterial({ vertexColors: !0, transparent: !0, depthWrite: !1, blending: THREE.AdditiveBlending }),
      )),
      (ve.frustumCulled = !1),
      (ve.renderOrder = 5),
      (ge = new THREE.Mesh(
        new THREE.SphereGeometry(4.4, 16, 12),
        new THREE.MeshBasicMaterial({ color: 15525594, wireframe: !0, depthTest: !1 }),
      )),
      (ge.visible = !1),
      (ge.renderOrder = 7),
      fe.add(he, ve, me, ge),
      de(),
      (pe = new THREE.PerspectiveCamera(Me.frame.FOV, 1, 1, 6e3)),
      pe.up.set(0, 0, 1),
      pe.position.copy(xe).add(new THREE.Vector3(-0.82, -0.42, 0.38).normalize().multiplyScalar(Te)),
      (ue = new THREE.OrbitControls(pe, a)),
      ue.target.copy(xe),
      (ue.enableDamping = !0),
      (ue.dampingFactor = 0.09),
      (ue.minDistance = 0.3 * Te),
      (ue.maxDistance = 2.5 * Te),
      (ue.autoRotateSpeed = 1.1),
      (ue.autoRotate = !g),
      ue.update(),
      (a.innerHTML = ""),
      (a.style.touchAction = "none"),
      (be = new THREE.Raycaster()),
      (be.params.Points.threshold = 3.5),
      a.addEventListener("pointerdown", () => {
        ue.autoRotate && ((ue.autoRotate = !1), ze(""));
      }),
      a.addEventListener("pointermove", (e) => {
        if (e.buttons || "off" === E.elec) return;
        const t = a.getBoundingClientRect();
        be.setFromCamera({ x: ((e.clientX - t.left) / t.width) * 2 - 1, y: -(((e.clientY - t.top) / t.height) * 2 - 1) }, pe);
        const n = "plain" === E.elec,
          o = be.intersectObject(n ? he : me)[0];
        K(o ? (n ? o.instanceId : o.index) : -1, null, e);
      }),
      a.addEventListener("pointerleave", () => K(-1, null)));
    (Me.addView({
      el: a,
      scene: fe,
      cam: pe,
      ctl: ue,
      active: Ae,
      tick: (e) => {
        const t = Ne();
        return g || !me.visible ? t : ((me.material.uniforms.uTime.value = e / 1e3), !0);
      },
    }),
      ze(ue.autoRotate ? "spin" : ""),
      Le(),
      ke(),
      _e());
  }
  function Le() {
    const t = e("#emap");
    if (!t || !Me || !Me.maps) return;
    const n = Me.maps();
    if (!n.length) return;
    const o = d3.group(n, (e) => e.disease || "Other");
    ((t.innerHTML = [...o]
      .map(
        ([e, t]) =>
          `<optgroup label="${a(e)}">${t.map((e) => `<option value="${a(e.id)}">${a(e.label)}${e.proprietary ? " · proprietary" : ""}</option>`).join("")}</optgroup>`,
      )
      .join("")),
      n.some((e) => e.id === E.map) || (E.map = n[0].id),
      (t.value = E.map));
  }
  function ke() {
    if (!Re) return;
    const e = Me.maps().find((e) => e.id === E.map);
    (Re.show(e ? e.k : null), (Re.thr.value = E.mthr), "map" === E.brain && Pe(), Me.dirty());
  }
  function ze(e) {
    t("#eviewbar .tgroup:first-child button").forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.v === e)));
  }
  function Oe(e) {
    if (ue) {
      if ("spin" === e) return ((ue.autoRotate = !ue.autoRotate), ze(ue.autoRotate ? "spin" : ""), void Me.dirty());
      ((ue.autoRotate = !1),
        pe.position.copy(xe).add(new THREE.Vector3(...f[e]).normalize().multiplyScalar(pe.position.distanceTo(ue.target))),
        ue.target.copy(xe),
        ue.update(),
        ze(e),
        Me.dirty());
    }
  }
  document.addEventListener("atlas:map", () => {
    Me && (Le(), ke());
  });
  const Fe = (e, t) => {
    const a = atob(e || ""),
      n = new Uint8Array(a.length);
    for (let e = 0; e < a.length; e++) n[e] = a.charCodeAt(e);
    return new t(n.buffer);
  };
  function Ge(e, t) {
    if (!e || !e.pts) return new THREE.Group();
    const a = Fe(e.pts, Int16Array),
      n = Fe(e.lens, Uint16Array);
    let o = 0;
    for (const e of n) o += Math.max(0, e - 1);
    const s = new Float32Array(6 * o);
    let i = 0,
      r = 0;
    for (const e of n) {
      for (let t = 0; t < e - 1; t++) {
        const e = 3 * (i + t);
        for (let t = 0; t < 6; t++) s[r++] = a[e + t] / 10;
      }
      i += e;
    }
    const l = new THREE.BufferGeometry();
    l.setAttribute("position", new THREE.BufferAttribute(s, 3));
    const c = new THREE.LineSegments(
      l,
      ((e) =>
        v[e] ||
        (v[e] = new THREE.ShaderMaterial({
          uniforms: {
            uColor: { value: new THREE.Color(e) },
            uAlpha: m,
            uCenter: { value: Me ? Me.frame.center.clone() : new THREE.Vector3() },
            uSpan: { value: 75 },
          },
          vertexShader:
            "\n    uniform vec3 uCenter; uniform float uSpan; varying float vFade;\n    void main() {\n      vec4 mv = modelViewMatrix * vec4(position, 1.0);\n      float zc = -(viewMatrix * vec4(uCenter, 1.0)).z;\n      vFade = clamp(1.0 - 0.7 * (-mv.z - zc + uSpan) / (2.0 * uSpan), 0.3, 1.0);\n      gl_Position = projectionMatrix * mv;\n    }",
          fragmentShader:
            "\n    uniform vec3 uColor; uniform float uAlpha; varying float vFade;\n    void main() { gl_FragColor = vec4(uColor * vFade, uAlpha); }",
          transparent: !0,
          depthWrite: !1,
          blending: THREE.AdditiveBlending,
        })))(t),
    );
    return ((c.frustumCulled = !1), (c.renderOrder = 3), c);
  }
  function _e() {
    if (!fe) return;
    const t = E.conn;
    $e && (fe.remove($e.on, $e.off), ($e = null));
    const a = (e) => {
      E.conn === t && (($e = e), fe.add(e.on, e.off), Pe());
    };
    if (He[t]) return a(He[t]);
    ((e("#einfo").textContent = "Loading streamlines…"),
      fetch(`ephys/tracts/${t}.json`)
        .then((e) => e.json())
        .then((e) => {
          ((He[t] = { on: Ge(e.on, 3055211), off: Ge(e.off, 13649211) }), a(He[t]));
        })
        .catch((t) => {
          e("#einfo").textContent = `Streamlines did not load: ${t.message}`;
        }));
  }
  function Pe() {
    if (!Me) return;
    const t = "glass" === E.brain || !Re,
      a = !t && Me.maps().find((e) => e.id === E.map);
    if (
      (e("#eview").classList.toggle("prop", !(!a || !a.proprietary)),
      (Ce.visible = t),
      Re && (Re.mesh.visible = !t),
      $e && (($e.on.visible = t && "off" !== E.tracts), ($e.off.visible = t && "on" !== E.tracts)),
      (he.visible = "plain" === E.elec),
      (me.visible = "glow" === E.elec || "beams" === E.elec || "offset" === E.elec),
      (ve.visible = "beams" === E.elec || "offset" === E.elec),
      je(),
      Ve(),
      !t)
    ) {
      const t = Me.maps().find((e) => e.id === E.map);
      return (
        (e("#einfo").textContent = t
          ? `Cortex: ${t.label}, shown where |value| is at least ${Math.round(100 * E.mthr)}% of its 99.5th percentile (as in the Grid). ${t.sign}`
          : "Brain Atlas's maps are still loading."),
        void Me.dirty()
      );
    }
    const n = M.connectomes[E.conn],
      o = (e) => (e ?? 0).toLocaleString("en-US"),
      s = (e) => (e.n_shown < e.n_total ? ` (${o(e.n_shown)} drawn)` : "");
    ((e("#einfo").textContent =
      `${n.note} ` +
      ("off" !== E.tracts ? `On-target: ${o(n.on.n_total)} streamlines${s(n.on)}` : "") +
      ("both" === E.tracts ? " · " : "") +
      ("on" !== E.tracts ? `Off-target: ${o(n.off.n_total)} streamlines${s(n.off)}` : "") +
      ` of ${o(n.n_all)}.`),
      Me.dirty());
  }
  function je() {
    if (!he || !A[E.focus]) return;
    const e = A[E.focus],
      t = new THREE.Color(),
      a = M.elec_mni,
      { aColor: n, aMag: o } = me.geometry.attributes,
      { position: s, color: i } = ve.geometry.attributes;
    for (let r = 0; r < T; r++) {
      const l = e.v ? e.v[r] : 0,
        c = e.v ? Math.min(1, Math.abs(l) / E.lim) : 0;
      if (e.v) {
        const e = D(l);
        t.setRGB(j[e] / 255, j[e + 1] / 255, j[e + 2] / 255);
      } else t.setHex(h);
      (he.setColorAt(r, t), n.setXYZ(r, t.r, t.g, t.b), o.setX(r, c));
      const d = (e) => Se[3 * r + e],
        f = "offset" === E.elec && e.v ? (l >= 0 ? ae * c : -Math.min(ne * c, we[r])) : 0;
      for (let e = 0; e < 3; e++) ye[3 * r + e] = a[r][e] + f * d(e);
      if ("offset" === E.elec) {
        (i.setXYZ(2 * r, 0.25 * t.r, 0.25 * t.g, 0.25 * t.b),
          i.setXYZ(2 * r + 1, t.r * (0.35 + 0.65 * c), t.g * (0.35 + 0.65 * c), t.b * (0.35 + 0.65 * c)));
        continue;
      }
      const p = l >= 0 ? 1 : -1,
        u = 1.5 * p,
        m = p * (1.5 + (e.v ? 4 + 26 * c : 0));
      (s.setXYZ(2 * r, a[r][0] + u * d(0), a[r][1] + u * d(1), a[r][2] + u * d(2)),
        s.setXYZ(2 * r + 1, a[r][0] + m * d(0), a[r][1] + m * d(1), a[r][2] + m * d(2)),
        i.setXYZ(2 * r, t.r * (0.35 + 0.65 * c), t.g * (0.35 + 0.65 * c), t.b * (0.35 + 0.65 * c)),
        i.setXYZ(2 * r + 1, 0, 0, 0));
    }
    ((he.instanceColor.needsUpdate = !0),
      (n.needsUpdate = o.needsUpdate = s.needsUpdate = i.needsUpdate = !0),
      g && Ee.set(ye),
      Ne(),
      Me.dirty());
  }
  function Ne() {
    if (!Ee) return !1;
    const e = me.geometry.attributes.position,
      t = ve.geometry.attributes.position,
      a = M.elec_mni;
    let n = 0;
    for (let e = 0; e < Ee.length; e++) {
      const t = ye[e] - Ee[e];
      ((Ee[e] = Math.abs(t) < 0.02 ? ye[e] : Ee[e] + 0.12 * t), (n = Math.max(n, Math.abs(ye[e] - Ee[e]))));
    }
    if ((e.array.set(Ee), (e.needsUpdate = !0), "offset" === E.elec)) {
      for (let e = 0; e < T; e++)
        (t.setXYZ(2 * e, a[e][0], a[e][1], a[e][2]), t.setXYZ(2 * e + 1, Ee[3 * e], Ee[3 * e + 1], Ee[3 * e + 2]));
      t.needsUpdate = !0;
    }
    return (Me.dirty(), n > 0);
  }
  function Ve() {
    ge &&
      ((ge.visible = C >= 0 && "off" !== E.elec),
      ge.visible && ge.position.set(...(Ee && "plain" !== E.elec ? Ee.subarray(3 * C, 3 * C + 3) : M.elec_mni[C])),
      Me.dirty());
  }
  function De() {
    if ($) {
      (!(function () {
        const e = getComputedStyle(document.documentElement),
          t = (t) => e.getPropertyValue(t).trim();
        P = {
          ink: t("--ink"),
          ink2: t("--ink-2"),
          ink3: t("--ink-3"),
          line: t("--line-2"),
          bg: t("--bg-2"),
          mono: t("--mono"),
          sans: t("--sans"),
        };
        const a = "rainbow" === E.cmap,
          n = a ? p : u,
          o = d3
            .scaleLinear()
            .domain(n.map((e, t) => (t / (n.length - 1)) * 2 - 1))
            .range(n)
            .interpolate(a ? d3.interpolateRgb : d3.interpolateLab);
        for (let e = 0; e < 256; e++) {
          const t = d3.rgb(o((e / 255) * 2 - 1));
          ((j[3 * e] = t.r), (j[3 * e + 1] = t.g), (j[3 * e + 2] = t.b));
        }
      })(),
        (function () {
          const t = e("#elg"),
            a = t.getContext("2d"),
            n = a.createImageData(t.width, t.height);
          for (let e = 0; e < t.width; e++) {
            const a = 3 * (((e / (t.width - 1)) * 255 + 0.5) | 0);
            for (let o = 0; o < t.height; o++) {
              const s = 4 * (o * t.width + e);
              ((n.data[s] = j[a]), (n.data[s + 1] = j[a + 1]), (n.data[s + 2] = j[a + 2]), (n.data[s + 3] = 255));
            }
          }
          a.putImageData(n, 0, 0);
          const o = E.lim;
          ((e("#elgt").innerHTML = [-o, -o / 2, 0, o / 2, o]
            .map((e, t) => `<span>${0 === t ? "≤ " : 4 === t ? "≥ " : ""}${0 === e ? "0" : V(e).replace(/0$/, "")} dB</span>`)
            .join("")),
            (e("#ecapl").textContent = N() ? "steadier across epochs during stim" : "power falls during stim"),
            (e("#ecapr").textContent = N() ? "more variable during stim" : "power rises"));
        })(),
        X());
      for (const e in A) {
        const t = A[e],
          a = G(t.tp, t.tg);
        ((t.v = a && !a.loading ? a.v : null),
          (t.used = a && a.used),
          t.btn.setAttribute("aria-pressed", String(E.focus === e)),
          (t.none.hidden = !!t.v),
          t.v
            ? ((t.st.textContent = `median ${V(d3.median(t.v))} dB`),
              (t.ep.innerHTML =
                (L() ? `${a.used.length} patients · ` : "") +
                `${a.ns} stim · ${a.np} rest epochs` +
                (Math.min(a.ns, a.np) < 15 ? '<span class="echip">few epochs</span>' : "")))
            : ((t.none.textContent = a && a.loading ? "Loading segments…" : L() ? "No file for these patients." : _(t)),
              (t.st.textContent = ""),
              (t.ep.textContent = "")),
          Z(t),
          J(t));
      }
      (!(function () {
        const t = A[E.focus];
        ((e("#efocus").textContent =
          `${L() ? "Pooled " + (t.used || E.patients).map((e) => "DBS" + e).join(" + ") : "DBS" + E.patients[0]} · ${t.tp} ${l[t.tg].toLowerCase()}`),
          (e("#efsub").textContent =
            `${n[E.estat]} ${M.bands[E.band][0].toLowerCase()} change (${M.bands[E.band][1]}) vs ${O()} · ${s[E.stim].toLowerCase()} stimulation · ${i[E.tier].toLowerCase()} epochs`));
      })(),
        je(),
        C >= 0 && K(C, null));
    }
  }
  function qe() {
    ($ || (Y(), window.AtlasFlow && window.AtlasFlow.mount(e("#eflow"))), Me || void 0 === window.AtlasGL || Be(window.AtlasGL), De());
  }
  document.addEventListener("atlas:gl", () => {
    $ && !Me && (Be(window.AtlasGL), De());
  });
})();
