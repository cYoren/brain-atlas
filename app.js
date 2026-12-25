/*! Brain Atlas. MIT licence: see LICENSE. */
(() => {
  "use strict";
  const e = (e, t = document) => t.querySelector(e),
    t = (e, t = document) => [...t.querySelectorAll(e)],
    a = (e) => String(e ?? "").replace(/[&<>"']/g, (e) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[e]),
    n = (e) =>
      (e || "")
        .replace(/\s*\([^)]*\)\s*$/, "")
        .split(/\s*·\s*/)
        .filter(Boolean)
        .join(", ");
  function o(e, t) {
    const a = n(t),
      o = String(e || "").match(/^(.*?)\s*\(([^)]*)\)$/);
    return a && e !== a ? (o ? [o[1], `(${a}; ${o[2]})`] : [e, `(${a})`]) : [e, ""];
  }
  // Dark or light text, whichever reads better on a data-coloured cell.
  const inkOn = (bg) => {
    const m = (bg.match(/^#/) ? bg.match(/[0-9a-f]{2}/gi).map((h) => parseInt(h, 16)) : bg.match(/[\d.]+/g).map(Number)).map((c) =>
      (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4,
    );
    return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2] > 0.18 ? "#08070b" : "#ffffff";
  };
  const r = (e, t) => o(e, t).filter(Boolean).join(" "),
    s = (e, t) => {
      const [n, r] = o(e, t);
      return a(n) + (r ? ` <span class="grp">${a(r)}</span>` : "");
    },
    i = Math.min(window.devicePixelRatio || 1, 2),
    l = !(!window.matchMedia || !matchMedia("(prefers-reduced-motion: reduce)").matches),
    c = "1" === document.body.dataset.staging || new URLSearchParams(location.search).has("staging");
  if (!c) {
    document.body.classList.add("decimate-only");
    const t = e('#tabs [data-tab="decimate"]');
    t && ((t.textContent = "Explore"), (t.title = "Explore disease maps, white matter tracts, and oscillatory state"));
    const a = e("#decinfoh");
    a && (a.textContent = "Explore");
  }
  const d = {
      get(e, t) {
        try {
          const a = localStorage.getItem("atlas.look." + e);
          return null == a ? t : JSON.parse(a);
        } catch (e) {
          return t;
        }
      },
      set(e, t) {
        try {
          localStorage.setItem("atlas.look." + e, JSON.stringify(t));
        } catch (e) {}
      },
    },
    u = {
      mode: d.get("mode", "surface"),
      thr: +d.get("thr", 0.35),
      view: l ? "left" : "spin",
      hemi: 0,
      fview: "free",
      fhemi: 0,
      yview: "free",
      yhemi: 0,
      focus: 0,
      cursor: [45, 54, 45],
    };
  ((u.fwhm = +d.get("fwhm", 6)), ["surface", "inflated", "glass", "smooth"].includes(u.mode) || (u.mode = "surface"));
  const p = {
      surface: { uSurfA: 1, uGlassA: 0, uPtsA: 0, uDeepA: 1, uVolA: 0, uMorph: 0 },
      inflated: { uSurfA: 1, uGlassA: 0, uPtsA: 0, uDeepA: 1, uVolA: 0, uMorph: 1 },
      glass: { uSurfA: 0, uGlassA: 1, uPtsA: 1, uDeepA: 1, uVolA: 0, uMorph: 0 },
      smooth: { uSurfA: 0, uGlassA: 1, uPtsA: 0, uDeepA: 1, uVolA: 1, uMorph: 0 },
    },
    m = { toon: "uToon", contour: "uContour", thermal: "uThermal", holo: "uHolo", burn: "uBurn" };
  ((u.style = d.get("style", "standard")),
    u.style in m || (u.style = "standard"),
    (u.parc = !0 === d.get("parc", !1)),
    (u.hi = (d.get("parcHi", []) || []).filter(Number.isInteger)),
    (u.parcLevel = "regions" === d.get("parcLevel", "lobes") ? "regions" : "lobes"),
    (u.parcFill = !1 !== d.get("parcFill", !0)));
  let f = null;
  ((u.conn = !0 === d.get("conn", !1)),
    (u.connN = +d.get("connN", 600)),
    (u.connN >= 100 && u.connN <= 1500) || (u.connN = 600),
    (u.connA = +d.get("connA", 0.22)),
    (u.connA >= 0.05 && u.connA <= 0.6) || (u.connA = 0.22));
  let h = null;
  const v = { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight", in: "q", out: "a" },
    g = [
      ["up", "Up"],
      ["down", "Down"],
      ["left", "Left"],
      ["right", "Right"],
      ["in", "Into"],
      ["out", "Out"],
    ],
    y = { up: [0, 1, 0], down: [0, -1, 0], left: [-1, 0, 0], right: [1, 0, 0], in: [0, 0, 1], out: [0, 0, -1] },
    b = (e) => (e && 1 === e.length ? e.toLowerCase() : e);
  ((u.navKeys = (() => {
    const e = d.get("navKeys", null),
      t = { ...v };
    if (e && "object" == typeof e) for (const a in v) "string" == typeof e[a] && e[a] && (t[a] = b(e[a]));
    return t;
  })()),
    (u.cursorMM = null));
  const w = () => ({
    ...(p[u.mode] || p.surface),
    ...Object.fromEntries(Object.entries(m).map(([e, t]) => [t, u.style === e ? 1 : 0])),
    uParc: u.parc && f ? 1 : 0,
    uHiAny: u.parc && f && u.hi.length ? 1 : 0,
    uRegionInk: "regions" === u.parcLevel ? 1 : 0.3,
    uParcFill: u.parcFill ? 1 : 0,
    uConn: u.conn && h ? 1 : 0,
  });
  ((u.fwhm >= 0 && u.fwhm <= 12) || (u.fwhm = 6), (u.thr >= 0.05 && u.thr <= 0.95) || (u.thr = 0.35));
  const x = { maps: [] };
  let E,
    k,
    M = null,
    $ = [],
    S = null,
    T = null;
  const A = [],
    C = [],
    L = [];
  let H = [];
  const R = new Map(),
    P = new Map();
  let O = { disorder: [], behavior: [] };
  ((u.ownSet = d.get("ownSet", []).filter(Number.isInteger)),
    (u.setMode = "own" === d.get("setMode", "grid") ? "own" : "grid"),
    (u.plot = ["bars", "radar", "hilbert"].includes(d.get("plot", "bars")) ? d.get("plot", "bars") : "bars"),
    (u.order = d.get("order", "meaning")));
  const z = AtlasCore,
    j = (e) => ("map" === e.kind ? +e.key : e.map),
    _ = (e) => `${"map" === e.kind ? "map" : e.key}:${j(e)}`,
    B = (e) => R.get(_(e)),
    V = () => H.map(B).filter(Boolean);
  u.showProp = !1 !== d.get("showProp", !0);
  const D = (e) => !!ze?.prop?.has(+e),
    F = (e) => u.showProp || !D(e);
  function N() {
    ze?.allOrder && (ze.map_order = ze.allOrder.filter(F));
  }
  function I() {
    const t = e("#propbtn"),
      a = ze?.prop?.size || 0;
    ((t.hidden = !a),
      t.setAttribute("aria-pressed", String(u.showProp)),
      (t.textContent = "Proprietary: " + (u.showProp ? "shown" : "hidden")),
      (t.title = `${a} proprietary maps (not public; dotted borders). Click to ${u.showProp ? "hide them everywhere, e.g. before showing Brain Atlas to others" : "show them again"}.`));
  }
  function W() {
    const t = ze,
      a = t.leaders.filter((e) => !e.proprietary || u.showProp),
      n = a.filter((e) => e.maps.some(F)).length;
    e("#stats").innerHTML =
      `<b>${t.map_order.length}</b> maps · <b>${n}</b> of ${a.length} leading groups have a usable map${t.maps_failed ? ` · <b>${t.maps_failed}</b> failed to load` : ""} · fsaverage5 surface · MNI152 2 mm`;
  }
  const q = (e) => t("#grid .card").find((t) => t.dataset.id === z.panelId(e));
  let G = null;
  const U = e("#tip");
  function K(e, t) {
    ((U.innerHTML = e), (U.hidden = !1));
    const a = U.getBoundingClientRect();
    let n = t.clientX + 14,
      o = t.clientY + 14;
    (n + a.width > innerWidth - 8 && (n = t.clientX - a.width - 14),
      o + a.height > innerHeight - 8 && (o = t.clientY - a.height - 14),
      (U.style.left = Math.max(8, n) + "px"),
      (U.style.top = Math.max(8, o) + "px"));
  }
  const Y = () => {
    U.hidden = !0;
  };
  function X(t) {
    const a = e("#status");
    ((a.textContent = t), (a.hidden = !t));
  }
  // the limits are read when someone opens them
  e("#limits").addEventListener("toggle", async () => {
    const t = e("#sources");
    if (t.childElementCount) return;
    try {
      t.innerHTML = (await Q("/api/audit")).limits.map((e) => `<li>${a(e)}</li>`).join("");
    } catch {
      t.innerHTML = "<li>The list of limits didn’t load. Close this section and open it again to retry.</li>";
    }
  });
  const J = window.ATLAS_STATIC || null,
    Z = (e) => (J ? J.metaHref(e) : `/api/maps/${e}`);
  async function Q(e) {
    if (J) return J.get(e);
    const t = await fetch(e);
    if (!t.ok) throw new Error(`${e}: HTTP ${t.status}`);
    return t.json();
  }
  const ee = (e) => AtlasLib.b64(e),
    te = (e) => {
      const t = ee(e);
      return new Int8Array(t.buffer, t.byteOffset, t.byteLength);
    },
    ae = (e) => (e.binary ? "" : "T map" === e.map_type ? "t" : "v"),
    ne = (e, t) => AtlasLib.fmt(t),
    oe = (e) => (e.binary ? "binary mask" : `|${ae(e)}| ≥ ${AtlasLib.fmt(u.thr * e.scale).replace("+", "")}`),
    re = (e, t) => {
      const a = L[e];
      return a ? (a[AtlasLib.vidx(t[0], t[1], t[2], k)] / 127) * x.maps[e].qscale : null;
    },
    se = (e) => "https://doi.org/" + e;
  // ---------- what the index leaves out or words for its own makers, put right for readers
  // Papers whose record carries no authors or journal. First authors and titles from the publisher and the Brigham press office.
  const PAPERS = {
    889224: {
      authors: "Makhlouf AT, et al.",
      year: 2024,
      journal: "Nature Mental Health",
      paper_title: "Heterogeneous patterns of brain atrophy in schizophrenia localize to a common brain network",
    },
    9000005: {
      authors: "Stubbs JL, Taylor JJ, Siddiqi SH, et al.",
      year: 2023,
      journal: "Nature Mental Health",
      paper_title: "Heterogeneous neuroimaging findings across substance use disorders localize to a common brain network",
    },
    9000076: { journal: "medRxiv (preprint)" },
  };
  const RANKED =
    "The source gives no weight per streamline, so color shows rank: streamlines are ordered by how dense the whole set is along their path. The core of the bundle is pale, strays are dark.";
  function noteOf(id, note) {
    if (9000076 === id)
      return `Of 10,000 streamlines in the HCP 10k group template, the 177 that run more than 7.5 mm inside the group mask for on-target stimulation, all drawn. ${RANKED}`;
    return String(note || "")
      .replace(/In Glass and Smooth glass the streamlines themselves are drawn, colored by weight\./, "The streamlines themselves are drawn, colored by weight.")
      .replace(/Colors are a display choice, since the source gives no per-streamline weight:.*?the threshold hides the lowest ranks\./, RANKED)
      .replace(/([:,;(] |values )-(?= ?[a-z0-9])/g, "$1\u2212");
  }
  // The quantity a map holds, read from its own note first: the uploaded map type alone mislabels ALE maps and leaves most unnamed.
  function unitOf(m, note, category) {
    const t = String(note || "");
    if (/^R-map/.test(t)) return ["Correlation with outcome, R", "R"];
    if (/^Cohen's d/.test(t)) return ["Effect size, Cohen’s d", "d"];
    if (/^ALE/i.test(t)) return /^ALE z/i.test(t) ? ["ALE z-score", "z"] : ["ALE value", ""];
    if (/^z, FDR/.test(t) || "Z map" === m.map_type) return ["z-score", "z"];
    if (/^Probability|posterior probability/.test(t)) return ["Probability", ""];
    if (/^Pattern weights/.test(t)) return ["Pattern weight", ""];
    if (/^First principal component/.test(t)) return ["Component score", ""];
    // a t map whose largest value is about 0.2 cannot hold t values, whatever its label says
    if ("T map" === m.map_type) return Math.max(Math.abs(m.vmin), Math.abs(m.vmax)) >= 1 ? ["t-statistic", "t"] : ["Map value", ""];
    if ("Tracts / dysfunctomes" === category) return ["Streamline density", ""];
    return ["Map value", ""];
  }

  function ie(e, t) {
    const a = { ...t.map, ...PAPERS[t.map.id] },
      n = (a.authors || "").split(",")[0].trim(),
      o = a.metadata?.paper?.abstract || "",
      s = a.metadata.image.manifest;
    if (s) {
      const e = s.disorder || s.dimension || "";
      return {
        label: r(s.short, s.leader),
        short: s.short,
        title: s.title,
        group: s.leader,
        method: /^DBS electrodes/.test(s.short) ? "DBS electrode locations from published studies" : a.metadata.image.approach || a.method,
        display: s.display,
        category: s.category || "Other",
        disease: e || "Unlabeled",
        cite: `${n ? n + " et al." : s.leader} ${a.year || ""}`.trim(),
        journal: a.journal || "",
        map_type: a.map_type,
        doi: a.doi,
        nv_url: a.url,
        nv_image: a.id,
        nv_collection: a.collection_id,
        collection_url: a.url,
        sign: noteOf(a.id, s.sign) || "No sign note given.",
        unit: unitOf(a, s.sign, s.category),
        description: "",
        listed: !0,
        proprietary: !!s.proprietary,
        authors: a.authors,
        year: a.year,
        paper_title: a.paper_title,
        abstract: o,
        sources: (a.metadata.image.data_sources || []).map((e) =>
          "PhD work dashboard (Engaged tracts panel)" === e.label ? { ...e, label: "Tiruvadi et al. 2022, medRxiv", detail: "engaged streamlines, prepared for this atlas" } : e,
        ),
      };
    }
    const i = "disorder" === e.kind ? e.key : null;
    return {
      disease: i,
      short: i || a.name,
      title: a.name,
      group: i || Object.keys(a.disorders)[0] || "Single map",
      method: a.method,
      cite: `${n ? n + " et al." : "Unknown authors"} ${a.year || ""}`.trim(),
      journal: a.journal || a.collection,
      map_type: a.map_type,
      doi: a.doi,
      nv_url: a.url,
      nv_image: a.id,
      nv_collection: a.collection_id,
      collection_url: `https://neurovault.org/collections/${a.collection_id}/`,
      sign: "Sign follows however the uploading study coded its contrast.",
      unit: unitOf(a, "", ""),
      description: a.metadata.image.description || "",
      authors: a.authors,
      year: a.year,
      paper_title: a.paper_title,
      abstract: o,
    };
  }
  function le(e) {
    const t = _(e);
    if (R.has(t)) return Promise.resolve(R.get(t));
    if (!P.has(t)) {
      const a = Q("/api/card?" + new URLSearchParams({ kind: "map", key: j(e), ...(c ? {} : { slices: 0 }) })).then((a) => {
        const n = x.maps.length,
          o = {
            ...ie(e, a),
            k: n,
            id: t,
            kind: "map",
            key: j(e),
            binary: a.binary,
            scale: a.scale,
            qscale: a.qscale,
            range: a.range,
            nvox: a.nvox,
            peaks: a.peaks,
          };
        a.vol && (L[n] = a.vol instanceof Int8Array ? a.vol : te(a.vol));
        const r = a.qscale / a.scale / 127;
        return (
          M && (M.vals[n] = Float32Array.from(te(a.surf), (e) => e * r)),
          (C[n] = "deep" === o.display || "glass" === o.display ? o.display : ""),
          ($[n] = AtlasLib.decodePoints(ee(a.points), [{ offset: 0, count: a.npts }], E, [a.qscale / a.scale])[0]),
          a.fibers &&
            (A[n] = { ...AtlasLib.decodeFibers(ee(a.fibers), a.fibers_layout), wmin: a.fibers_layout.wmin, wmax: a.fibers_layout.wmax }),
          x.maps.push(o),
          R.set(t, o),
          T && c && (T.addScene(n), "smooth" === u.mode && Tt(n), T.applyMode()),
          document.dispatchEvent(new CustomEvent("atlas:map")),
          o
        );
      });
      (a.finally(() => P.delete(t)).catch(() => {}), P.set(t, a));
    }
    return P.get(t);
  }
  function ce(t) {
    const a = document.createElement("article");
    return (
      (a.className = "card"),
      (a.dataset.id = z.panelId(t)),
      (a.tabIndex = 0),
      a.setAttribute("role", "button"),
      (a.innerHTML = `\n      <div class="tools"><button type="button" data-act="back" title="Move earlier">←</button><button type="button" data-act="fwd" title="Move later">→</button>${ze ? "" : '<button type="button" data-act="remove" title="Remove">×</button>'}</div>\n      <div class="grab" draggable="true" title="Drag to move"><h3></h3></div>\n      <div class="view"><div class="load">Loading cortex…</div></div>`),
      "map" === t.kind && D(t.key) && a.classList.add("prop"),
      "map" === t.kind && ze?.names[t.key]
        ? (e("h3", a).innerHTML = s(ze.names[t.key], ze.leaderOf[t.key]))
        : (e("h3", a).textContent = "map" === t.kind ? "Loading…" : t.key),
      a.addEventListener("keydown", (e) => {
        const n = B(t);
        !n || e.target !== a || ("Enter" !== e.key && " " !== e.key) || (e.preventDefault(), Ve(n.k));
      }),
      a
    );
  }
  function de(t, a) {
    ((t.dataset.k = a.k),
      t.classList.toggle("prop", !!a.proprietary),
      a.listed ? (e("h3", t).innerHTML = s(a.short, a.group)) : (e("h3", t).textContent = a.short),
      (e(".grab", t).title = `${a.disease ? a.disease + "\n" : ""}${a.group}\n${a.short}\n${a.cite} · ${a.journal}\n${a.method}`),
      e(".load", t)?.remove(),
      t.classList.toggle("is-focus", a.k === u.focus));
  }
  let ue = 0,
    allIn = !1;
  async function pe() {
    const a = ++ue;
    if (!c) {
      const e = (e) => {
          const t = ze?.meta?.[+e.key];
          return t
            ? "Tracts / dysfunctomes" === t.category || ("Depression" === (t.disorder || "") && "Lesion network maps" === t.category)
              ? 0
              : 1
            : 2;
        },
        t = H.slice().sort((t, a) => e(t) - e(a));
      // whatever Explore asked for goes alone, so the first brain is up before the other maps start downloading
      await Promise.allSettled([...P.values()]);
      for (let e = 0; e < t.length; e += 6) {
        if (a !== ue) return;
        await Promise.allSettled(t.slice(e, e + 6).map(le));
      }
      ((allIn = !0), document.dispatchEvent(new CustomEvent("atlas:map")));
      return;
    }
    const n = e("#grid");
    (d.set(Be(), H),
      t(".card", n).forEach((e) => {
        H.some((t) => z.panelId(t) === e.dataset.id) || e.remove();
      }),
      ze
        ? (H.forEach((e) => {
            q(e) || ve().append(ce(e));
          }),
          He())
        : H.forEach((e, t) => {
            const a = q(e) || ce(e);
            n.children[t] !== a && n.insertBefore(a, n.children[t] || null);
          }),
      n.classList.toggle("empty", !H.length),
      t("[data-pick]").forEach((e) =>
        e.setAttribute("aria-pressed", String(H.some((t) => z.panelId(t) === `${e.dataset.kind}:${e.dataset.key}`))),
      ),
      Nt());
    for (const t of H.slice())
      try {
        const e = await le(t);
        if (a !== ue) return;
        (de(q(t), e), ze && He(), u.opened || ((u.opened = !0), await It(e.k, !1)), Ne(), Nt());
      } catch (n) {
        if (a !== ue) return;
        e(".load", q(t)).textContent = n.message;
      }
    (T && (T.applyMode(), At()), aa());
  }
  function me(e) {
    ((H = e), pe());
  }
  const fe = { cats: new Set(d.get("hideCats", [])), dis: new Set(d.get("hideDis", [])) },
    he = d.get("slotPick", {}) || {},
    ve = () =>
      e("#grid .holder") || e("#grid").appendChild(Object.assign(document.createElement("div"), { className: "holder", hidden: !0 })),
    ge = (e) => ze?.meta[e] || {},
    ye = (e) => ge(e).category || "Other",
    be = (e) => ge(e).disorder || ge(e).dimension || "Unlabeled",
    we = (e) => (Number.isFinite(ge(e).rank) ? ge(e).rank : 1e6),
    xe = (e) => (ze?.map_order.some((t) => ge(t).dimension === e) ? "behavior" : "disorder");
  function Ee(e) {
    const t = (ze?.layout || {})["cats" === e ? "categories" : "diseases"] || [],
      a = [...new Set(ze.map_order.map("cats" === e ? ye : be))];
    return [...t.filter((e) => a.includes(e)), ...a.filter((e) => !t.includes(e)).sort()];
  }
  let ke = d.get("layer", null);
  const Me = () => Ee("cats").filter((e) => !fe.cats.has(e));
  function $e(e) {
    e && e !== ke && ((ke = e), d.set("layer", e), He());
  }
  function Se(e) {
    const t = Me(),
      a = Math.max(0, t.indexOf(ke));
    $e(t[Math.max(0, Math.min(t.length - 1, a + e))]);
  }
  let Te = (d.get("favs", []) || []).map(Number);
  const Ae = () => {
    (d.set("favs", Te), Le(), He());
  };
  function Ce(e) {
    Te.includes(e) || ((Te = [...Te, e]), H.some((t) => +t.key === e) || me(z.place(H, { kind: "map", key: e })), Ae());
  }
  function Le() {
    ze &&
      (e("#favmenu").innerHTML =
        Ee("cats")
          .map(
            (e) =>
              `<div class="fcat">${a(e)}</div>` +
              ze.map_order
                .filter((t) => ye(t) === e)
                .map(
                  (e) =>
                    `<label><input type="checkbox" data-fav="${e}"${Te.includes(e) ? " checked" : ""}> ${a(r(ge(e).short, ge(e).leader))}</label>`,
                )
                .join(""),
          )
          .join("") + '<div class="menuall"><button type="button" data-favclear>Clear all</button></div>');
  }
  function He() {
    if (!ze) return;
    if ("favorites" === u.tab)
      return (function () {
        const n = e("#grid"),
          o = ve();
        (t(".card[data-id]", n).forEach((e) => o.append(e)),
          t(".msec", n).forEach((e) => e.remove()),
          (e("#layers").hidden = !0),
          (Te = Te.filter((e) => (ze.allOrder || ze.map_order).includes(e))));
        const s = Te.filter(F),
          i = document.createElement("section");
        ((i.className = "msec fav"),
          (i.innerHTML = `<h3 class="msec-title">Favorites <span class="msec-n">${s.length}</span></h3><div class="mgrid"></div>`));
        const l = e(".mgrid", i);
        s.forEach((e, t) => {
          const n = document.createElement("div");
          ((n.className = "slot"), (n.dataset.fav = e));
          const o = q({ kind: "map", key: e });
          o
            ? n.append(o)
            : (n.innerHTML = `<div class="card placeholder addfav" data-restore="${e}"><h3>${a(r(ge(e).short, ge(e).leader))}</h3><div class="view"><span class="none">Removed from the Grid: click to put it back</span></div></div>`);
          const i = document.createElement("div");
          ((i.className = "slotnav mono"),
            (i.innerHTML = `<button type="button" data-favmove="-1" aria-label="Move earlier"${t ? "" : " disabled"}>‹</button><span>${t + 1}</span><button type="button" data-favmove="1" aria-label="Move later"${t < s.length - 1 ? "" : " disabled"}>›</button><button type="button" data-favremove aria-label="Remove from favorites">×</button>`),
            n.append(i),
            l.append(n));
        });
        const c = document.createElement("div");
        ((c.className = "slot"),
          (c.innerHTML =
            '<div class="card placeholder addfav"><h3>Add cards</h3><div class="view"><span class="none">Choose any card from the Grid</span></div></div>'),
          l.append(c),
          n.insertBefore(i, o),
          Nt());
      })();
    const n = e("#grid"),
      o = ve();
    (t(".card[data-id]", n).forEach((e) => o.append(e)), t(".msec", n).forEach((e) => e.remove()));
    const s = Me(),
      i = Ee("dis").filter((e) => !fe.dis.has(e));
    (s.includes(ke) || (ke = s[0] ?? null),
      (function (t) {
        const n = e("#layers");
        n.hidden = !t.length;
        const o = new Set(Ee("dis").filter((e) => !fe.dis.has(e))),
          r = (e) => H.filter((t) => ye(+t.key) === e && o.has(be(+t.key))).length;
        n.innerHTML = t
          .map(
            (e, n) =>
              `<button type="button" role="tab" data-layer="${a(e)}" aria-selected="${e === ke}" tabindex="${e === ke ? 0 : -1}" title="${a(e)} (${n + 1} of ${t.length})"><span>${a(e)}</span><span class="n">${r(e)} map${1 === r(e) ? "" : "s"}</span></button>`,
          )
          .join("");
      })(s));
    const l = H.map((e) => +e.key);
    for (const t of s.filter((e) => e === ke)) {
      const r = document.createElement("section");
      r.className = "msec";
      const c = [
        ["disorder", "Disorders"],
        ["behavior", "Behaviors and dimensions"],
      ].filter(([e]) => i.some((t) => xe(t) === e));
      r.innerHTML =
        `<h3 class="msec-title">${a(t)} <span class="msec-n">${s.indexOf(t) + 1} / ${s.length}</span></h3>` +
        c.map(([e, t]) => `<h4 class="msub">${t}</h4><div class="mgrid" data-kind="${e}"></div>`).join("");
      for (const n of i) {
        const o = e(`.mgrid[data-kind="${xe(n)}"]`, r),
          s = l.filter((e) => ye(e) === t && be(e) === n).sort((e, t) => we(e) - we(t) || l.indexOf(e) - l.indexOf(t)),
          i = document.createElement("div");
        if (((i.className = "slot"), (i.dataset.slot = `${t}|${n}`), s.length)) {
          const e = Math.min(he[i.dataset.slot] || 0, s.length - 1),
            t = q({ kind: "map", key: s[e] });
          if ((t && i.append(t), s.length > 1)) {
            const t = document.createElement("div");
            ((t.className = "slotnav mono"),
              (t.innerHTML = `<button type="button" data-step="-1" aria-label="Previous map">‹</button><span>${e + 1} / ${s.length}</span><button type="button" data-step="1" aria-label="Next map">›</button>`),
              i.append(t));
          }
        } else i.innerHTML = `<div class="card placeholder"><h3>${a(n)}</h3><div class="view"><span class="none">No map</span></div></div>`;
        o.append(i);
      }
      n.insertBefore(r, o);
    }
    Nt();
  }
  function Re() {
    const a = e("#grid"),
      n = e("#drawer");
    let o = null;
    (a.addEventListener(
      "pointerdown",
      (e) => {
        ((e) => e.target.closest(".grab, .tools, .slotnav, .placeholder"))(e) && e.stopImmediatePropagation();
      },
      !0,
    ),
      a.addEventListener("pointerdown", (e) => {
        o = { x: e.clientX, y: e.clientY, t: performance.now(), card: e.target.closest(".card"), dragged: !1 };
      }),
      a.addEventListener("pointermove", (e) => {
        if (!o || o.dragged) return;
        const t = e.clientX - o.x,
          a = e.clientY - o.y;
        Math.hypot(t, a) < 6 || ((o.dragged = !0), ("touch" === e.pointerType && Math.abs(a) > Math.abs(t)) || (T && T.stopSpin()));
      }),
      a.addEventListener("pointercancel", () => {
        o = null;
      }),
      a.addEventListener("pointerup", (e) => {
        if (!o || !o.card || o.dragged) return void (o = null);
        (Math.hypot(e.clientX - o.x, e.clientY - o.y) < 6 &&
          performance.now() - o.t < 600 &&
          null != o.card.dataset.k &&
          Ve(+o.card.dataset.k),
          (o = null));
      }),
      a.addEventListener("click", (e) => {
        const t = e.target.closest("[data-act]")?.dataset.act;
        if (t) {
          const a = e.target.closest(".card").dataset.id;
          me("remove" === t ? z.remove(H, a) : z.shift(H, a, "back" === t ? -1 : 1));
        } else if (e.target.closest(".grab")) {
          const t = e.target.closest(".card").dataset.k;
          null != t && Ve(+t);
        }
      }));
    let r = null;
    const s = () => {
      (t(".card.before").forEach((e) => e.classList.remove("before")), n.classList.remove("over"));
    };
    (document.addEventListener("dragstart", (e) => {
      const t = e.target.closest?.("[data-pick]"),
        a = e.target.closest?.(".grab");
      if (t) r = { panel: je(t) };
      else {
        if (!a) return;
        {
          const t = a.closest(".card").dataset.id;
          ((r = { panel: H.find((e) => z.panelId(e) === t), from: t }), e.dataTransfer.setDragImage(a.closest(".card"), 20, 20));
        }
      }
      ((e.dataTransfer.effectAllowed = "move"), e.dataTransfer.setData("text/plain", z.panelId(r.panel)));
    }),
      document.addEventListener("dragend", () => {
        ((r = null), s());
      }),
      a.addEventListener("dragover", (e) => {
        r && (e.preventDefault(), s(), e.target.closest(".card")?.classList.add("before"));
      }),
      a.addEventListener("drop", (e) => {
        if (!r) return;
        if ((e.preventDefault(), "favorites" === u.tab)) {
          const t = r.from && +r.panel?.key,
            a = e.target.closest(".slot[data-fav]")?.dataset.fav;
          if ((s(), t && Te.includes(t))) {
            const e = Te,
              n = null == a ? null : +a;
            !(function (e, t) {
              const a = Te.filter((t) => t !== e),
                n = null == t ? a.length : a.indexOf(t);
              ((Te = [...a.slice(0, n < 0 ? a.length : n), e, ...a.slice(n < 0 ? a.length : n)]), Ae());
            })(t, null != n && e.indexOf(t) < e.indexOf(n) ? (e[e.indexOf(n) + 1] ?? null) : n);
          }
          return;
        }
        let t = e.target.closest(".card")?.dataset.id || null;
        if (t && r.from) {
          const e = H.map(z.panelId);
          e.indexOf(r.from) < e.indexOf(t) && (t = e[e.indexOf(t) + 1] || null);
        }
        (s(), me(z.place(H, r.panel, t)));
      }),
      n.addEventListener("dragover", (e) => {
        r?.from && (e.preventDefault(), n.classList.add("over"));
      }),
      n.addEventListener("drop", (e) => {
        r?.from && (e.preventDefault(), s(), me(z.remove(H, r.from)));
      }),
      n.addEventListener("click", (e) => {
        const t = e.target.closest("[data-pick]");
        if (!t) return;
        const a = je(t),
          n = z.panelId(a);
        me(H.some((e) => z.panelId(e) === n) ? z.remove(H, n) : z.place(H, a));
      }));
  }
  let Pe = [];
  const Oe = (e) => ({ kind: "disorder", key: e, map: Pe.find((t) => t.disorder === e)?.id });
  let ze = null;
  const je = (e) => ("map" === e.dataset.kind ? { kind: "map", key: +e.dataset.key } : Oe(e.dataset.key)),
    _e = () => z.clean(ze ? ze.map_order.map((e) => ({ kind: "map", key: e })) : Pe.slice(0, 12).map((e) => Oe(e.disorder))),
    Be = () => (ze ? "curatedCards3" : "diseaseCards");
  function Ve(e) {
    (It(e, !1), ja("explorer"));
  }
  async function De(e) {
    Ve((await le({ kind: "map", key: e })).k);
  }
  async function Fe(e, t) {
    const a = await le({ kind: "map", key: e });
    (t && E && k && ((u.cursor = AtlasLib.mm2vox(t, E, k)), (u.cursorMM = t.slice())), await It(a.k, !!t), ja("explorer"));
  }
  function Ne() {
    (V().forEach((a) => {
      const n = t("#grid .card").find((e) => e.dataset.k === String(a.k)),
        o = n && e(".thr", n);
      o && (o.textContent = oe(a));
    }),
      Ie());
  }
  function Ie() {
    M &&
      t(".card[data-k]").forEach((t) => {
        const a = M.vals[+t.dataset.k];
        if (!a) return;
        let n = 0;
        for (let e = 0; e < a.length; e++) Math.abs(a[e]) >= u.thr && 0 !== a[e] && n++;
        const o = "glass" === u.mode || "smooth" === u.mode,
          r = e(".hint", t);
        r && (r.hidden = o || n / a.length >= 0.01);
      });
  }
  function We(e, a, n) {
    t(`${e} button`).forEach((e) => e.setAttribute("aria-pressed", String(e.dataset[a] === n)));
  }
  function qe() {
    (!(function () {
      const t = [];
      for (let e = 0; e <= 10; e++) t.push(AtlasLib.css(AtlasLib.ramp(AtlasLib.COLD, 1 - e / 10)));
      t.push("#59595a", "#59595a");
      for (let e = 0; e <= 10; e++) t.push(AtlasLib.css(AtlasLib.ramp(AtlasLib.HOT, e / 10)));
      e("#legendbar").style.background = `linear-gradient(90deg, ${t.join(",")})`;
    })(),
      ze
        ? (e("#cardsbtn").hidden = !0)
        : (e("#pick-disorder").innerHTML = O.disorder
            .filter((e) => Pe.some((t) => t.disorder === e.label))
            .map((e) => {
              return (
                (t = "disorder"),
                (n = e.label),
                (o = `${a(e.label)} <span class="mono">${e.studies}</span>`),
                (r = `${e.maps} maps from ${e.studies} studies`),
                `<button type="button" draggable="true" data-pick data-kind="${t}" data-key="${a(n)}" title="${a(r)}" aria-pressed="false">${o}</button>`
              );
              var t, n, o, r;
            })
            .join("")),
      e("#cardsbtn").addEventListener("click", () => {
        const t = e("#drawer");
        ((t.hidden = !t.hidden), e("#cardsbtn").setAttribute("aria-pressed", String(!t.hidden)), Nt());
      }),
      e("#reset").addEventListener("click", () => me(_e())),
      We("#mode", "mode", u.mode),
      We("#preset", "view", u.view),
      e("#mode").addEventListener("click", (e) => {
        const t = e.target.closest("button");
        t && Ge(t.dataset.mode);
      }),
      We("#style", "style", u.style),
      Ue(),
      e("#style").addEventListener("click", (e) => {
        const t = e.target.closest("button");
        t &&
          (function (e) {
            if (
              ((u.style = e in m ? e : "standard"),
              d.set("style", u.style),
              We("#style", "style", u.style),
              "glass" === u.mode || "smooth" === u.mode)
            )
              return Ge("surface");
            T && T.applyMode();
          })(t.dataset.style);
      }),
      e("#preset").addEventListener("click", (e) => {
        const t = e.target.closest("button");
        var a;
        t && ((a = t.dataset.view), (u.view = a), We("#preset", "view", a), T && T.applyView());
      }),
      We("#fpreset", "view", u.fview),
      e("#fpreset").addEventListener("click", (e) => {
        const t = e.target.closest("button");
        var a;
        t && ((a = t.dataset.view), (u.fview = a), We("#fpreset", "view", a), T && T.applyFocusView());
      }));
    const t = e("#fwhm");
    ((t.value = u.fwhm), (e("#fwhmv").textContent = u.fwhm + " mm"));
    let n = 0;
    t.addEventListener("input", () => {
      ((u.fwhm = +t.value),
        (e("#fwhmv").textContent = u.fwhm + " mm"),
        d.set("fwhm", u.fwhm),
        "smooth" !== u.mode && Ge("smooth"),
        clearTimeout(n),
        (n = setTimeout(() => {
          (At(), document.dispatchEvent(new CustomEvent("atlas:fwhm")));
        }, 120)));
    });
    const o = e("#thr");
    ((o.value = u.thr), (e("#thrv").textContent = Math.round(100 * u.thr) + "%"));
    let r = 0;
    o.addEventListener("input", () => {
      ((u.thr = +o.value),
        (e("#thrv").textContent = Math.round(100 * u.thr) + "%"),
        T && (T.U.uThr.value = u.thr),
        (G = null),
        Nt(),
        cancelAnimationFrame(r),
        (r = requestAnimationFrame(() => {
          (Ne(), Ut(), na());
        })),
        d.set("thr", u.thr));
    });
  }
  function Ge(e) {
    ((u.mode = e),
      d.set("mode", e),
      We("#mode", "mode", e),
      Ie(),
      Ue(),
      T && T.applyMode(),
      document.dispatchEvent(new CustomEvent("atlas:mode")));
  }
  function Ue() {
    const t = (e) => !(null == e || !x.maps[e] || (!A[e] && !C[e])),
      a = "explorer" === u.tab ? t(u.focus) : "yoked" === u.tab && ya.k.every(t),
      n = "glass" === u.mode || "smooth" === u.mode,
      o = [
        ["#style", "styles", "Styles shade the Surface and Inflated views; picking one in a glass view switches to Surface"],
        [
          "#parcgroup",
          "the parcellation",
          "The parcellation colors the Surface and Inflated views; turning it on in a glass view switches to Surface",
        ],
      ];
    for (const [t, r, s] of o) {
      const o = e(t)?.closest(".tgroup");
      o &&
        (o.classList.toggle("dim", n || a),
        (o.title = a
          ? `${"yoked" === u.tab ? "Both maps are" : "This map is"} always drawn as a glass brain with its streamlines or deep points, so ${r} cannot change it`
          : s));
    }
    const r = e("#conngroup");
    if (r) {
      const e = n || t(u.focus);
      (r.classList.toggle("dim", !e),
        (r.title = e
          ? "Inner-lay a low-streamline-count normative connectome (HCP842) inside the glass brain"
          : "Connectome underlay shows in Glass and Smooth glass views; turning it on switches to Glass"));
    }
  }
  let Ke = null;
  async function Ye() {
    if (f) return f;
    if (Ke) return Ke;
    Ke = (async () => {
      const e = await Q("/api/parcellation");
      f = { ...e, labels: AtlasLib.b64(e.labels), byId: new Map(e.regions.map((e) => [e.id, e])) };
      const t = (t) => e.lobes.indexOf(t) + 1;
      return (
        T &&
          (T.setParcellation(f.labels, Object.fromEntries(e.regions.map((e) => [e.id, t(e.lobe)])), {
            regionColor: Object.fromEntries(e.regions.map((e) => [e.id, e.color])),
            lobeColor: Object.fromEntries(e.lobes.map((a) => [t(a), e.lobe_colors[a]])),
          }),
          T.setHighlight(u.hi)),
        c && at(),
        document.dispatchEvent(new CustomEvent("atlas:parc")),
        f
      );
    })();
    try {
      return await Ke;
    } finally {
      Ke = null;
    }
  }
  const Xe = (e, t) => f.regions.filter((a) => a.lobe === e && a.hemi === t).map((e) => e.id);
  function Je(e) {
    ((u.hi = e), d.set("parcHi", e), T && (T.setHighlight(e), T.applyMode()), nt());
  }
  function Ze(e, t) {
    const a = Xe(e, t);
    Je(a.every((e) => u.hi.includes(e)) ? u.hi.filter((e) => !a.includes(e)) : [...new Set([...u.hi, ...a])]);
  }
  async function Qe(t) {
    if (((u.parc = t), d.set("parc", t), e("#parcbtn").setAttribute("aria-pressed", String(t)), t)) {
      try {
        await Ye();
      } catch (t) {
        return (
          (u.parc = !1),
          d.set("parc", !1),
          e("#parcbtn").setAttribute("aria-pressed", "false"),
          void X(`Parcellation unavailable: ${t.message}`)
        );
      }
      if ("glass" === u.mode || "smooth" === u.mode) return (Ge("surface"), void qt());
    } else Y();
    (T && T.applyMode(), qt());
  }
  const et = (e) => `${e.hemi} ${e.name}`;
  function tt(e) {
    Je(u.hi.includes(e) ? u.hi.filter((t) => t !== e) : [...u.hi, e]);
  }
  function at() {
    const t = new Map();
    f.regions.forEach((e) => {
      (t.has(e.key) || t.set(e.key, { ...e, ids: {} }), (t.get(e.key).ids[e.hemi] = e.id));
    });
    const n = (e, t, n) =>
      ["L", "R"]
        .map(
          (o) => `<button type="button" ${e}="${t(o)}" aria-pressed="false" title="${"L" === o ? "Left" : "Right"} ${a(n)}">${o}</button>`,
        )
        .join("");
    ((e("#parclist").innerHTML =
      `<div class="seg parclevel" role="group" aria-label="Level">${["lobes", "regions"].map((e) => `<button type="button" data-level="${e}" aria-pressed="${u.parcLevel === e}">${"lobes" === e ? "Lobes" : "Regions"}</button>`).join("")}</div><p class="parcnote">${a(f.name)}: ${f.lobes.length} lobes, ${f.n_regions} regions. Shift-click the Explorer brain to highlight the ${"regions" === u.parcLevel ? "region" : "lobe"} under the pointer.</p>` +
      f.lobes
        .map(
          (e) =>
            `<div class="prow plobe" data-hay="${a(e.toLowerCase())}"><i class="cdot" style="--c:rgb(${f.lobe_colors[e].join(",")})"></i><span class="pname">${a(e)}</span>` +
            n("data-lobe", (t) => `${e}|${t}`, `${e} lobe`) +
            "</div>" +
            [...t.values()]
              .filter((t) => t.lobe === e && "Insula" !== e)
              .sort((e, t) => e.name.localeCompare(t.name))
              .map(
                (t) =>
                  `<div class="prow preg" data-hay="${a(`${t.name} ${t.key} ${e}`.toLowerCase())}"><i class="cdot" style="--c:rgb(${t.color.join(",")})"></i><span class="pname">${a(t.name)}</span>${n("data-hi", (e) => t.ids[e], t.name)}</div>`,
              )
              .join(""),
        )
        .join("")),
      nt(),
      ot());
  }
  function nt() {
    (t("#parclist [data-hi]").forEach((e) => e.setAttribute("aria-pressed", String(u.hi.includes(+e.dataset.hi)))),
      t("#parclist [data-lobe]").forEach((e) => {
        const [t, a] = e.dataset.lobe.split("|");
        e.setAttribute("aria-pressed", String(Xe(t, a).every((e) => u.hi.includes(e))));
      }));
  }
  function ot() {
    const a = e("#parcq").value.toLowerCase().split(/\s+/).filter(Boolean),
      n = "regions" === u.parcLevel;
    (t("#parclist .preg").forEach((e) => {
      e.hidden = !(a.length ? a.every((t) => e.dataset.hay.includes(t)) : n);
    }),
      t("#parclist .plobe").forEach((e) => {
        let t = !1;
        for (let a = e.nextElementSibling; a && a.classList.contains("preg"); a = a.nextElementSibling) t ||= !a.hidden;
        e.hidden = a.length > 0 && !t && !a.every((t) => e.dataset.hay.includes(t));
      }));
  }
  function rt() {
    (e("#parcbtn").setAttribute("aria-pressed", String(u.parc)),
      e("#parcbtn").addEventListener("click", () => Qe(!u.parc)),
      e("#parcfill").setAttribute("aria-pressed", String(u.parcFill)),
      e("#parcfill").addEventListener("click", () =>
        (function (t) {
          if (((u.parcFill = t), d.set("parcFill", t), e("#parcfill").setAttribute("aria-pressed", String(t)), !u.parc)) return Qe(!0);
          T && T.applyMode();
        })(!u.parcFill),
      ),
      e("#parcdrop").addEventListener("toggle", () => {
        e("#parcdrop").open && !u.parc && Qe(!0);
      }),
      e("#parclist").addEventListener("click", (e) => {
        const t = e.target.closest("[data-level]"),
          a = e.target.closest("[data-lobe]"),
          n = e.target.closest("[data-hi]");
        var o;
        t
          ? ((o = t.dataset.level), (u.parcLevel = o), d.set("parcLevel", o), T && (T.setParcLevel(o), T.applyMode()), f && at())
          : a
            ? Ze(...a.dataset.lobe.split("|"))
            : n && tt(+n.dataset.hi);
      }),
      e("#parcclear").addEventListener("click", () => Je([])),
      e("#parcq").addEventListener("input", ot),
      u.parc && Qe(!0));
  }
  let st = null;
  async function it() {
    if (h) return h;
    if (st) return st;
    st = (async () => {
      const [t, a] = await Promise.all([Q("/api/connectome"), Ye().catch(() => null)]),
        n = AtlasLib.decodeConnectome(t),
        o =
          a && M
            ? {
                pial: M.pial,
                labels: a.labels,
                regionLobe: Object.fromEntries(a.regions.map((e) => [e.id, e.lobe])),
                lobeColors: a.lobe_colors,
              }
            : null,
        r = AtlasLib.colorConnectome(n, o);
      ((n.colors = r.colors), (n.lobes = r.lobes), (h = n), T && (T.setConnectome(h), T.setConnCount(Math.min(u.connN, h.n))));
      const s = e("#connN");
      return (
        s &&
          ((s.max = String(h.n)),
          u.connN > h.n && ((u.connN = h.n), (s.value = String(u.connN)), (e("#connNv").textContent = String(u.connN)))),
        h
      );
    })();
    try {
      return await st;
    } finally {
      st = null;
    }
  }
  async function lt(t, a = !0) {
    if (((u.conn = t), d.set("conn", t), e("#connbtn").setAttribute("aria-pressed", String(t)), (e("#connctl").hidden = !t), t)) {
      try {
        await it();
      } catch (t) {
        return (
          (u.conn = !1),
          d.set("conn", !1),
          e("#connbtn").setAttribute("aria-pressed", "false"),
          (e("#connctl").hidden = !0),
          void X(`Connectome unavailable: ${t.message}`)
        );
      }
      const t = !(null == u.focus || !x.maps[u.focus] || (!A[u.focus] && !C[u.focus]));
      if (a && !t && "glass" !== u.mode && "smooth" !== u.mode) return void Ge("glass");
    }
    (Ue(), T && T.applyMode());
  }
  const ct = new Map();
  let dt = 0,
    ut = 0,
    pt = !1,
    mt = null;
  function ft() {
    (ct.clear(), dt && (cancelAnimationFrame(dt), (dt = 0)));
  }
  function ht() {
    const t = e("#navgrid"),
      n = u.navKeys;
    t &&
      (t.innerHTML = g
        .map(
          ([e, t]) =>
            `<span>${a(t)}</span><button type="button" data-nav="${e}" aria-pressed="${mt === e}">${mt === e ? "Press key…" : a(((e) => ({ ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→", " ": "Space" })[e] || (e && 1 === e.length ? e.toUpperCase() : e || "—"))(n[e]))}</button>`,
        )
        .join(""));
  }
  function vt(e, t, a, n) {
    if (!T || !E || !k) return;
    const o = Math.hypot(e, t, a);
    if (!o) return;
    const { right: r, up: s, into: i } = T.cursorBasis(),
      l = u.cursorMM ? u.cursorMM.slice() : AtlasLib.vox2mm(u.cursor, E),
      c = n / o;
    !(function (e) {
      const t = [0, 1, 2].map((t) => {
        const a = E[t][3],
          n = E[t][3] + E[t][t] * (k[t] - 1);
        return Math.max(Math.min(a, n), Math.min(Math.max(a, n), e[t]));
      });
      u.cursorMM = t;
      const a = AtlasLib.mm2vox(t, E, k);
      a[0] !== u.cursor[0] || a[1] !== u.cursor[1] || a[2] !== u.cursor[2] ? ((u.cursor = a), qt()) : T && (T.placeMarker(), Nt());
    })([l[0] + (r.x * e + s.x * t + i.x * a) * c, l[1] + (r.y * e + s.y * t + i.y * a) * c, l[2] + (r.z * e + s.z * t + i.z * a) * c]);
  }
  function gt(e) {
    if (((dt = 0), !ct.size || "explorer" !== u.tab)) return void ct.clear();
    const t = ut ? Math.min(0.05, (e - ut) / 1e3) : 0;
    ut = e;
    let a = 0,
      n = 0,
      o = 0;
    for (const [t, r] of ct) {
      if (e - r < 150) continue;
      const s = y[t];
      ((a += s[0]), (n += s[1]), (o += s[2]));
    }
    ((a || n || o) && t > 0 && vt(a, n, o, (pt ? 90 : 42) * t), (dt = requestAnimationFrame(gt)));
  }
  const yt =
    "\n    self.onmessage = (e) => {\n      const { gen, k, q, nx, ny, nz, sigma, gain } = e.data;\n      const n = nx * ny * nz, g = gain / 127;\n      let a = new Float32Array(n);\n      for (let i = 0; i < n; i++) a[i] = q[i] * g;\n      if (sigma > 0.05) {\n        const r = Math.max(1, Math.ceil(sigma * 2.5)), w = new Float32Array(2 * r + 1);\n        let sw = 0;\n        for (let i = -r; i <= r; i++) { w[i + r] = Math.exp(-0.5 * (i / sigma) * (i / sigma)); sw += w[i + r]; }\n        for (let i = 0; i < w.length; i++) w[i] /= sw;\n        let b = new Float32Array(n);\n        const sxy = nx * ny;\n        for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) {\n          const base = (z * ny + y) * nx;\n          for (let x = 0; x < nx; x++) {\n            let acc = 0;\n            for (let i = -r; i <= r; i++) { const xx = x + i; if (xx >= 0 && xx < nx) acc += a[base + xx] * w[i + r]; }\n            b[base + x] = acc;\n          }\n        }\n        for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) for (let y = 0; y < ny; y++) {\n          let acc = 0;\n          for (let i = -r; i <= r; i++) { const yy = y + i; if (yy >= 0 && yy < ny) acc += b[(z * ny + yy) * nx + x] * w[i + r]; }\n          a[(z * ny + y) * nx + x] = acc;\n        }\n        for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) for (let z = 0; z < nz; z++) {\n          let acc = 0;\n          for (let i = -r; i <= r; i++) { const zz = z + i; if (zz >= 0 && zz < nz) acc += a[zz * sxy + y * nx + x] * w[i + r]; }\n          b[z * sxy + y * nx + x] = acc;\n        }\n        a = b;\n      }\n      const out = new Uint8Array(n);\n      for (let i = 0; i < n; i++) { const v = Math.max(-2, Math.min(2, a[i])); out[i] = Math.round(128 + v * 63.5); }\n      self.postMessage({ gen, k, out }, [out.buffer]);\n    };";
  let bt = null,
    wt = 0,
    xt = 0;
  const Et = [],
    kt = [],
    Mt = new Map();
  function $t() {
    if (!bt) {
      try {
        bt = new Worker(URL.createObjectURL(new Blob([yt], { type: "text/javascript" })));
      } catch (e) {
        return (X("Smooth glass is unavailable here: background workers are blocked."), null);
      }
      bt.onmessage = (e) => {
        const { gen: t, k: a, out: n } = e.data;
        if ("cb" === t) {
          const e = Mt.get(a);
          return (Mt.delete(a), void (e && e(n)));
        }
        t === wt && T && (T.setVolume(a, n), (Et[a] = !0));
      };
    }
    return bt;
  }
  function St(e, t, a, n) {
    const o = $t();
    if (!o) return;
    const r = ++xt,
      s = e.slice();
    (Mt.set(r, n),
      o.postMessage({ gen: "cb", k: r, q: s, nx: k[0], ny: k[1], nz: k[2], sigma: t / 2.3548 / Math.abs(E[0][0]), gain: a }, [s.buffer]));
  }
  function Tt(e) {
    if (!L[e] || !T || !T.hasVolume || kt[e] === wt) return;
    kt[e] = wt;
    const t = $t();
    if (!t) return;
    const a = x.maps[e],
      n = L[e].slice();
    t.postMessage(
      { gen: wt, k: e, q: n, nx: k[0], ny: k[1], nz: k[2], sigma: u.fwhm / 2.3548 / Math.abs(E[0][0]), gain: a.qscale / a.scale },
      [n.buffer],
    );
  }
  function At() {
    wt++;
    [u.focus, ...ya.k.filter((e) => null != e), ...V().map((e) => e.k)].forEach(Tt);
  }
  const Ct = `\n    vec3 ramp3(vec3 a, vec3 b, vec3 c, float t) { t = clamp(t, 0.0, 1.0); return t < 0.5 ? mix(a, b, t * 2.0) : mix(b, c, t * 2.0 - 1.0); }\n    vec3 hot(float t) { return ramp3(vec3(${AtlasLib.HOT.map((e) => e.map((e) => e.toFixed(3)).join(",")).join("), vec3(")}), t); }\n    vec3 cold(float t) { return ramp3(vec3(${AtlasLib.COLD.map((e) => e.map((e) => e.toFixed(3)).join(",")).join("), vec3(")}), t); }\n  `,
    Lt =
      "\n    attribute vec3 aInfl; attribute vec3 aInflN; attribute float aSulc; attribute float aVal;\n    attribute vec3 aParcCol; attribute float aParcDist; attribute float aLobeDist; attribute float aParcHi;\n    uniform float uMorph;\n    varying vec3 vN; varying vec3 vV; varying float vVal; varying float vSulc; varying vec3 vP;\n    varying vec3 vParcCol; varying float vParcDist; varying float vLobeDist; varying float vParcHi;\n    void main() {\n      vec3 p = mix(position, aInfl, uMorph);\n      vec3 n = normalize(mix(normal, aInflN, uMorph));\n      vec4 mv = modelViewMatrix * vec4(p, 1.0);\n      vN = normalize(normalMatrix * n); vV = -mv.xyz; vVal = aVal; vSulc = aSulc; vP = p;\n      vParcCol = aParcCol; vParcDist = aParcDist; vLobeDist = aLobeDist; vParcHi = aParcHi;\n      gl_Position = projectionMatrix * mv;\n    }",
    Ht = `\n    uniform float uThr; uniform float uSurfA; uniform float uTime;\n    uniform float uSpotOn; uniform vec3 uSpot; uniform float uSpotR; uniform vec3 uSpotCol;\n    uniform float uToon; uniform float uContour; uniform float uThermal; uniform float uHolo; uniform float uBurn;\n    uniform float uParc; uniform float uHiAny; uniform float uRegionInk; uniform float uParcFill;\n    varying vec3 vN; varying vec3 vV; varying float vVal; varying float vSulc; varying vec3 vP;\n    varying vec3 vParcCol; varying float vParcDist; varying float vLobeDist; varying float vParcHi;\n    ${Ct}\n    float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\n    float noise(vec3 x) {   // value noise\n      vec3 i = floor(x), f = fract(x);\n      f = f * f * (3.0 - 2.0 * f);\n      return mix(mix(mix(hash(i), hash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(hash(i + vec3(0.0, 1.0, 0.0)), hash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),\n                 mix(mix(hash(i + vec3(0.0, 0.0, 1.0)), hash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(hash(i + vec3(0.0, 1.0, 1.0)), hash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);\n    }\n    vec3 iron(float t) {   // thermal-camera palette: black, indigo, magenta, orange, yellow, white\n      t = clamp(t, 0.0, 1.0);\n      vec3 c = mix(vec3(0.0, 0.0, 0.03), vec3(0.22, 0.03, 0.48), smoothstep(0.0, 0.25, t));\n      c = mix(c, vec3(0.82, 0.10, 0.45), smoothstep(0.2, 0.45, t));\n      c = mix(c, vec3(1.0, 0.48, 0.06), smoothstep(0.4, 0.7, t));\n      c = mix(c, vec3(1.0, 0.92, 0.28), smoothstep(0.65, 0.9, t));\n      return mix(c, vec3(1.0), smoothstep(0.9, 1.0, t));\n    }\n    float aaline(float x, float width) {   // 1 on lines at whole numbers of x, about width pixels wide\n      float d = abs(fract(x - 0.5) - 0.5) / max(fwidth(x), 1e-5);\n      return 1.0 - clamp(d - 0.5 * width + 0.5, 0.0, 1.0);\n    }\n    void main() {\n      vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;\n      vec3 V = normalize(vV);\n      vec3 L = normalize(vec3(-0.35, 0.55, 0.75));\n      float ndl = max(dot(N, L), 0.0);\n      float sky = 0.5 + 0.5 * N.y;\n      float ndv = max(dot(N, V), 0.0);\n      float rim = pow(1.0 - ndv, 3.0);\n      float sulcus = smoothstep(-0.25, 0.25, vSulc);\n      float a = abs(vVal);\n      float aw = max(fwidth(a), 1e-4);\n      float on = smoothstep(uThr - aw, uThr + aw, a) * step(1e-4, a);\n      float t = clamp((a - uThr) / max(1.0 - uThr, 1e-3), 0.0, 1.0);\n      vec3 ov = vVal > 0.0 ? hot(t) : cold(t);\n      float mapEdge = (1.0 - smoothstep(0.0, 1.5 * aw, abs(a - uThr))) * step(1e-4, a);\n      float lines = aaline(a * 10.0, 1.2) * step(uThr, a);\n      float relief = aaline(vSulc * 5.0, 1.0);\n      float lv = clamp(0.8 * ndl + 0.2 * sky, 0.0, 1.0);\n\n      // Standard: shaded cortex, map colors over the threshold\n      vec3 col = mix(vec3(mix(0.70, 0.40, sulcus)) * vec3(1.0, 0.975, 0.94), ov, on);\n      vec3 outc = col * (0.28 + 0.58 * ndl + 0.20 * sky) + pow(max(dot(reflect(-L, N), V), 0.0), 28.0) * 0.10\n        + rim * vec3(0.26, 0.30, 0.38) + on * ov * 0.25 * t;\n      float alpha = 1.0;\n      outc *= max(0.0, 1.0 - uToon - uContour - uThermal - uHolo - uBurn);\n\n      if (uToon > 0.001) {   // cel shading: 3 light bands, 4 color bands, ink silhouette and map outline\n        float x = lv * 3.0, fx = fract(x), fw = fwidth(x);\n        float band = (floor(x) + smoothstep(1.0 - fw, 1.0, fx)) / 3.0;\n        float tq = floor(t * 4.0 + 0.5) / 4.0;\n        vec3 c = mix(vec3(mix(0.80, 0.58, sulcus)), vVal > 0.0 ? hot(0.2 + 0.8 * tq) : cold(0.2 + 0.8 * tq), on);\n        c *= 0.38 + 0.72 * band;\n        float ink = 1.0 - smoothstep(0.16, 0.30, ndv);\n        c = mix(c, vec3(0.05, 0.04, 0.07), max(ink, 0.9 * mapEdge));\n        outc += c * uToon;\n      }\n      if (uContour > 0.001) {   // topographic map: a line every 10% of the map, faint sulcal relief lines\n        vec3 paper = vec3(mix(0.88, 0.74, sulcus)) * (0.62 + 0.38 * ndl + 0.08 * sky);\n        paper = mix(paper, paper * 0.78, relief * 0.5);\n        vec3 c = mix(paper, mix(paper, ov, 0.28), on);\n        c = mix(c, ov * 0.95, lines);\n        c = mix(c, vec3(0.12), 0.8 * mapEdge);\n        outc += c * uContour;\n      }\n      if (uThermal > 0.001) {   // thermal camera: warm gyri, the map adds heat (+) or cold (-), sensor grain\n        float heat = 0.40 + 0.12 * (1.0 - sulcus) + 0.10 * ndv + 0.48 * clamp(vVal, -1.0, 1.0) * on;\n        heat += (hash(vec3(gl_FragCoord.xy, floor(uTime * 24.0))) - 0.5) * 0.035;\n        outc += iron(heat) * uThermal;\n      }\n      if (uHolo > 0.001) {   // hologram: Fresnel glow, scanlines, a bright band sweeping up, slight flicker\n        float fres = pow(1.0 - ndv, 2.0);\n        float scan = 0.65 + 0.35 * sin(vP.z * 1.7 - uTime * 3.0);\n        float sweep = exp(-pow((fract(vP.z * 0.008 - uTime * 0.12) - 0.5) * 16.0, 2.0));\n        vec3 cyan = vec3(0.30, 0.85, 1.0);\n        vec3 c = cyan * ((0.10 + 0.95 * fres) * scan + 0.55 * sweep) + ov * on * (0.7 + 0.6 * t);\n        c *= 0.95 + 0.05 * sin(uTime * 41.0);\n        outc += c * uHolo;\n        alpha = mix(alpha, clamp(0.16 + 0.75 * fres + 0.55 * on + 0.35 * sweep, 0.0, 1.0), uHolo);\n      }\n      if (uBurn > 0.001) {   // dissolve: cortex below the threshold burns away with glowing edges; the map stays\n        float n = 0.65 * noise(vP * 0.11) + 0.35 * noise(vP * 0.37);\n        float s = clamp(a / max(uThr, 1e-3), 0.0, 1.5) + (n - 0.5) * 0.45;\n        float cut = mix(-0.35, 0.85, uBurn);\n        if (s < cut) discard;\n        float edge = 1.0 - smoothstep(0.0, 0.09, s - cut);\n        float charred = (1.0 - smoothstep(0.0, 0.3, s - cut)) * (1.0 - on);\n        vec3 c = mix(col * (0.28 + 0.58 * ndl + 0.20 * sky) + on * ov * 0.25 * t, vec3(0.07, 0.04, 0.03), 0.8 * charred);\n        c += edge * vec3(1.0, 0.42, 0.07) * (1.6 + 0.4 * sin(uTime * 7.0 + n * 25.0));\n        outc += c * uBurn;\n      }\n      if (uParc > 0.001) {   // parcellation, in its own toon look (only here): flat lobe or region colors in\n        // three cel bands; ink outlines a constant number of pixels wide (vParcDist and vLobeDist are each\n        // vertex's distance, in mesh edges, to a border), thick between lobes, thinner between regions;\n        // an ink silhouette. Highlighted regions (if any) keep their color and glow; the rest go grey.\n        // The map shows over the threshold at half strength, in banded colors with an ink outline.\n        // With Colors off (uParcFill 0) only the lobe and region borders are drawn, over the current\n        // style, so the surface color is the map alone; with highlights, other borders go faint.\n        float x = lv * 3.0, fx = fract(x), fw = fwidth(x);\n        float band = (floor(x) + smoothstep(1.0 - fw, 1.0, fx)) / 3.0;\n        float hi = clamp(vParcHi, 0.0, 1.0);\n        vec3 base = mix(vParcCol, vec3(dot(vParcCol, vec3(0.30, 0.59, 0.11)) * 0.55 + 0.18), uHiAny * (1.0 - hi));\n        vec3 c = base * (0.45 + 0.70 * band);\n        float tq = floor(t * 4.0 + 0.5) / 4.0;\n        vec3 ovq = vVal > 0.0 ? hot(0.2 + 0.8 * tq) : cold(0.2 + 0.8 * tq);\n        c = mix(c, ovq * (0.45 + 0.70 * band), 0.5 * on);\n        float wr = max(fwidth(vParcDist), 1e-4), wl = max(fwidth(vLobeDist), 1e-4);\n        float inkR = (1.0 - smoothstep(0.7 * wr, 1.5 * wr, vParcDist)) * uRegionInk;\n        float inkL = 1.0 - smoothstep(1.5 * wl, 2.8 * wl, vLobeDist);\n        float sil = 1.0 - smoothstep(0.16, 0.30, ndv);\n        float ink = max(max(inkR, inkL), max(sil, 0.8 * mapEdge));\n        c = mix(c, vec3(0.04, 0.035, 0.06), ink);\n        c += uHiAny * hi * base * rim * 0.7;\n        float border = max(inkR, inkL) * mix(1.0, 0.3 + 0.7 * hi, uHiAny);\n        vec3 lines = mix(outc, vec3(0.04, 0.035, 0.06), border);\n        outc = mix(outc, mix(lines, c, uParcFill), uParc);\n      }\n      float inSpot = 0.0;\n      if (uSpotOn > 0.001 && uSpotR > 0.5) {\n        float sd = length(vP - uSpot);\n        float sdw = max(fwidth(sd), 0.35);\n        inSpot = (1.0 - smoothstep(uSpotR - sdw, uSpotR + sdw, sd)) * uSpotOn;\n        float rimCut = (1.0 - smoothstep(0.0, 2.2 * sdw, abs(sd - uSpotR))) * uSpotOn * (1.0 - uSurfA);\n        outc += uSpotCol * rimCut * 0.28;\n      }\n      float effSurfA = max(uSurfA, inSpot);\n      if (effSurfA < 0.01 || (uSurfA < 0.01 && inSpot < 0.5)) discard;\n      gl_FragColor = vec4(outc, alpha * effSurfA);\n    }`,
    Rt =
      "\n    uniform float uGlassA; uniform float uSpotOn; uniform vec3 uSpot; uniform float uSpotR;\n    varying vec3 vN; varying vec3 vV; varying float vVal; varying float vSulc; varying vec3 vP;\n    void main() {\n      if (uSpotOn > 0.001 && uSpotR > 0.5 && length(vP - uSpot) < uSpotR) discard;\n      vec3 N = normalize(vN); vec3 V = normalize(vV);\n      float f = pow(1.0 - abs(dot(N, V)), 2.4);\n      float g = mix(1.0, 0.72, smoothstep(-0.25, 0.25, vSulc));\n      gl_FragColor = vec4(vec3(0.70, 0.77, 0.88) * g, (0.02 + 0.34 * f) * uGlassA);\n    }",
    Pt =
      "\n    attribute float aVal;\n    uniform float uThr; uniform float uScale; uniform float uPt; uniform float uHemi; uniform float uSizeMul;\n    varying float vVal; varying float vT;\n    void main() {\n      vVal = aVal;\n      float a = abs(aVal);\n      vT = clamp((a - uThr) / max(1.0 - uThr, 1e-3), 0.0, 1.0);\n      vec4 mv = modelViewMatrix * vec4(position, 1.0);\n      bool keep = a >= uThr && (uHemi == 0.0 || sign(position.x) == uHemi);\n      gl_PointSize = keep ? uPt * uSizeMul * (0.7 + 0.6 * vT) * uScale / -mv.z : 0.0;\n      gl_Position = projectionMatrix * mv;\n    }",
    Ot = `\n    uniform float uThr; uniform float uPtsA;\n    varying float vVal; varying float vT;\n    ${Ct}\n    void main() {\n      vec2 c = gl_PointCoord - 0.5;\n      float d = dot(c, c), r = 2.0 * sqrt(d), aa = max(fwidth(r), 1e-3);\n      float edge = 1.0 - smoothstep(1.0 - aa, 1.0, r);\n      if (abs(vVal) < uThr || edge <= 0.0) discard;\n      float f = exp(-d * 11.0);\n      vec3 col = vVal > 0.0 ? hot(vT) : cold(vT);\n      gl_FragColor = vec4(col * f * (0.45 + 0.4 * vT) * edge * uPtsA, 1.0);\n    }`,
    zt = `\n    uniform float uThr; uniform float uPtsA;\n    varying float vVal; varying float vT;\n    ${Ct}\n    void main() {\n      vec2 c = gl_PointCoord - 0.5;\n      float d = dot(c, c), r = 2.0 * sqrt(d), aa = max(fwidth(r), 1e-3);\n      float edge = 1.0 - smoothstep(1.0 - aa, 1.0, r);\n      if (abs(vVal) < uThr || edge <= 0.0) discard;\n      float halo = exp(-d * 6.5);\n      float core = smoothstep(0.55, 0.0, r);\n      vec3 col = vVal > 0.0 ? hot(0.35 + 0.65 * vT) : cold(0.35 + 0.65 * vT);\n      float alpha = clamp((0.35 * halo + 0.55 * core) * edge * uPtsA, 0.0, 0.95);\n      gl_FragColor = vec4(col, alpha);\n    }`,
    jt = `\n    precision highp sampler3D;\n    uniform sampler3D uVol;\n    uniform vec3 uBoxMin; uniform vec3 uBoxSize;\n    uniform float uThr; uniform float uStep; uniform float uDensity; uniform float uHemi; uniform float uVolA;\n    varying vec3 vWorld;\n    ${Ct}\n    void main() {\n      vec3 o = cameraPosition;\n      vec3 d = normalize(vWorld - o);\n      vec3 inv = 1.0 / d;\n      vec3 t0 = (uBoxMin - o) * inv, t1 = (uBoxMin + uBoxSize - o) * inv;\n      vec3 tn = min(t0, t1), tf = max(t0, t1);\n      float ta = max(max(max(tn.x, tn.y), tn.z), 0.0);\n      float tb = min(min(tf.x, tf.y), tf.z);\n      if (ta >= tb) discard;\n      float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);\n      vec4 acc = vec4(0.0);\n      for (int i = 0; i < 600; i++) {\n        float t = ta + (float(i) + jitter) * uStep;\n        if (t > tb || acc.a > 0.97) break;\n        vec3 p = o + d * t;\n        if (uHemi != 0.0 && sign(p.x) != uHemi) continue;\n        float v = (texture(uVol, (p - uBoxMin) / uBoxSize).r * 255.0 - 128.0) / 63.5;\n        float a = abs(v);\n        if (a < uThr) continue;\n        float tt = clamp((a - uThr) / max(1.0 - uThr, 1e-3), 0.0, 1.0);\n        vec3 c = v > 0.0 ? hot(tt) : cold(tt);\n        float al = 1.0 - exp(-uDensity * uStep * (0.25 + 0.75 * tt));\n        acc.rgb += (1.0 - acc.a) * al * c * (0.85 + 0.5 * tt);\n        acc.a += (1.0 - acc.a) * al;\n      }\n      acc *= uVolA;   // premultiplied: fades the volume in and out\n      if (acc.a < 0.002) discard;\n      gl_FragColor = acc;\n    }`,
    _t = `\n    uniform float uThr;\n    varying float vW; varying float vKeep;\n    ${Ct}\n    void main() {\n      if (vKeep < 0.5) discard;\n      float t = clamp((vW - uThr) / max(1.0 - uThr, 1e-3), 0.0, 1.0);\n      gl_FragColor = vec4(hot(0.3 + 0.7 * t) * (0.30 + 0.45 * t), 1.0);\n    }`,
    Bt =
      "\n    attribute vec3 aColor;\n    uniform vec3 uCenter;\n    varying float vX; varying float vFace; varying vec3 vCol;\n    void main() {\n      vX = position.x;\n      vCol = aColor;\n      vec3 d = position - uCenter, c = cameraPosition - uCenter;\n      vFace = dot(d, c) / max(length(d) * length(c), 1e-4);\n      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n    }",
    Vt =
      "\n    uniform float uHemi; uniform float uConnAlpha;\n    varying float vX; varying float vFace; varying vec3 vCol;\n    void main() {\n      if (uHemi != 0.0 && vX * uHemi < 0.0) discard;\n      float shade = 0.35 + 0.65 * smoothstep(-0.85, 0.85, vFace);\n      gl_FragColor = vec4(vCol * shade * 1.15, uConnAlpha * shade);\n    }";
  function Dt() {
    let n;
    try {
      n = new THREE.WebGLRenderer({ canvas: e("#gl"), antialias: !0, alpha: !0, powerPreference: "high-performance" });
    } catch (e) {
      return null;
    }
    const o = !!n.getContext().getContextAttributes()?.antialias ? Math.min(2, Math.max(i, 1.5)) : 2;
    (n.setPixelRatio(o), (n.autoClear = !1));
    const r = n.domElement,
      s = () => {
        (n.setSize(r.clientWidth, r.clientHeight, !1), Nt());
      };
    (s(), window.addEventListener("resize", s), window.addEventListener("scroll", Nt, { passive: !0 }));
    const c = w(),
      d = {
        ...Object.fromEntries(Object.entries(c).map(([e, t]) => [e, { value: t }])),
        uTime: { value: 0 },
        uThr: { value: u.thr },
        uScale: { value: 500 },
        uPt: { value: 3.4 },
        uHemi: { value: 0 },
        uStep: { value: 1.6 },
        uDensity: { value: 0.07 },
        uSpotOn: { value: 0 },
        uSpot: { value: new THREE.Vector3() },
        uSpotR: { value: 0 },
        uSpotCol: { value: new THREE.Color(7592447) },
        uBoxMin: { value: new THREE.Vector3(E[0][3] - E[0][0] / 2, E[1][3] - E[1][1] / 2, E[2][3] - E[2][2] / 2) },
        uBoxSize: { value: new THREE.Vector3(k[0] * E[0][0], k[1] * E[1][1], k[2] * E[2][2]) },
      },
      p = n.capabilities.isWebGL2,
      h = M.n,
      v = new THREE.BufferAttribute(M.faces, 1),
      g = new THREE.BufferAttribute(M.pial, 3),
      y = new THREE.BufferAttribute(M.infl, 3),
      b = (e) => {
        const t = new THREE.BufferGeometry();
        return (t.setAttribute("position", e), t.setIndex(v), t.computeVertexNormals(), t.getAttribute("normal"));
      },
      S = b(g),
      T = b(y),
      L = new THREE.BufferAttribute(M.sulc, 1),
      R = new THREE.BufferAttribute(new Float32Array(3 * h), 3),
      P = new THREE.BufferAttribute(new Float32Array(h).fill(3), 1),
      O = new THREE.BufferAttribute(new Float32Array(h).fill(3), 1),
      z = new THREE.BufferAttribute(new Float32Array(h), 1);
    let j = null;
    const _ = (e) => {
        const t = new THREE.BufferGeometry();
        return (
          t.setIndex(v),
          t.setAttribute("position", g),
          t.setAttribute("normal", S),
          t.setAttribute("aInfl", y),
          t.setAttribute("aInflN", T),
          t.setAttribute("aSulc", L),
          t.setAttribute("aParcCol", R),
          t.setAttribute("aParcDist", P),
          t.setAttribute("aLobeDist", O),
          t.setAttribute("aParcHi", z),
          t.setAttribute("aVal", new THREE.BufferAttribute(e, 1)),
          t
        );
      },
      D = { derivatives: !0 },
      F = new THREE.ShaderMaterial({ uniforms: d, vertexShader: Lt, fragmentShader: Ht, side: THREE.DoubleSide, extensions: D }),
      N = new THREE.ShaderMaterial({
        uniforms: d,
        vertexShader: Lt,
        fragmentShader: Rt,
        side: THREE.DoubleSide,
        transparent: !0,
        depthWrite: !1,
      }),
      I = new THREE.ShaderMaterial({
        uniforms: { ...d, uSizeMul: { value: 3.4 }, uPtsA: d.uDeepA },
        vertexShader:
          "\n    attribute float aVal;\n    uniform float uThr; uniform float uScale; uniform float uPt; uniform float uHemi; uniform float uSizeMul;\n    varying float vVal; varying float vT;\n    void main() {\n      vVal = aVal;\n      float a = abs(aVal);\n      vT = clamp((a - uThr) / max(1.0 - uThr, 1e-3), 0.0, 1.0);\n      vec4 mv = modelViewMatrix * vec4(position, 1.0);\n      bool keep = a >= uThr && (uHemi == 0.0 || sign(position.x) == uHemi);\n      float sz = uPt * uSizeMul * (0.75 + 0.50 * vT) * uScale / -mv.z;\n      gl_PointSize = keep ? max(sz, 10.0) : 0.0;\n      gl_Position = projectionMatrix * mv;\n    }",
        fragmentShader: zt,
        transparent: !0,
        depthWrite: !1,
        extensions: D,
      }),
      W = (e) => {
        const t = new THREE.BufferGeometry();
        (t.setAttribute("position", new THREE.BufferAttribute($[e].pos, 3)),
          t.setAttribute("aVal", new THREE.BufferAttribute($[e].val, 1)));
        const a = "deep" === C[e],
          n = new THREE.Points(
            t,
            a
              ? I
              : ((o = $[e].count < 500 ? 1.9 : 1),
                new THREE.ShaderMaterial({
                  uniforms: { ...d, uSizeMul: { value: o } },
                  vertexShader: Pt,
                  fragmentShader: Ot,
                  transparent: !0,
                  depthWrite: !1,
                  blending: THREE.AdditiveBlending,
                  extensions: D,
                })),
          );
        var o;
        return ((n.frustumCulled = !1), (n.renderOrder = a ? 3 : 1), n);
      },
      G = (e) => {
        const t = [1e9, 1e9, 1e9],
          a = [-1e9, -1e9, -1e9];
        for (let n = 0; n < e.length; n += 3)
          for (let o = 0; o < 3; o++) ((t[o] = Math.min(t[o], e[n + o])), (a[o] = Math.max(a[o], e[n + o])));
        return { lo: t, hi: a };
      },
      U = G(M.pial),
      X = G(M.infl),
      J = new THREE.Vector3(...[0, 1, 2].map((e) => (U.lo[e] + U.hi[e]) / 2)),
      Z = (0.8 * Math.max(...[0, 1, 2].map((e) => Math.max(U.hi[e] - U.lo[e], X.hi[e] - X.lo[e]) / 2))) / Math.tan((26 * Math.PI) / 360),
      Q = new THREE.PerspectiveCamera(26, 4 / 3, 1, 4e3);
    (Q.up.set(0, 0, 1), Q.position.copy(J).add(new THREE.Vector3(-Z, 0, 0)));
    const ee = new THREE.OrbitControls(Q, e("#grid"));
    (ee.target.copy(J),
      (ee.enableZoom = !1),
      (ee.enablePan = !1),
      (ee.enableDamping = !0),
      (ee.dampingFactor = 0.09),
      (ee.rotateSpeed = 0.8),
      (ee.autoRotateSpeed = 1.1));
    (new ResizeObserver(() => {
      const a = t("#grid .card .view").find((e) => e.clientHeight),
        n = e("#grid").clientHeight;
      a && n && (ee.rotateSpeed = (0.5 * n) / (2 * Math.PI * a.clientHeight));
    }).observe(e("#grid")),
      (e("#grid").style.touchAction = "pan-y"),
      ee.update());
    const te = new THREE.PerspectiveCamera(26, 1, 1, 4e3);
    (te.up.set(0, 0, 1), te.position.copy(J).add(new THREE.Vector3(-0.82, 0.42, 0.3).normalize().multiplyScalar(1.35 * Z)));
    const ae = new THREE.OrbitControls(te, e("#focus3d"));
    (ae.target.copy(J),
      (ae.enableDamping = !0),
      (ae.dampingFactor = 0.09),
      (ae.minDistance = 0.25 * Z),
      (ae.maxDistance = 2.5 * Z),
      ae.update());
    const ne = te.clone(),
      oe = e("#yokepair"),
      re = new THREE.OrbitControls(ne, oe);
    (re.target.copy(J),
      (re.enableDamping = !0),
      (re.dampingFactor = 0.09),
      (re.minDistance = 0.25 * Z),
      (re.maxDistance = 2.5 * Z),
      re.update());
    const se = t(".yview", oe),
      ie = new THREE.BoxGeometry(d.uBoxSize.value.x, d.uBoxSize.value.y, d.uBoxSize.value.z),
      le = d.uBoxMin.value.clone().addScaledVector(d.uBoxSize.value, 0.5),
      ce = [],
      de = () => {
        const e = new THREE.Mesh(
          ie,
          new THREE.ShaderMaterial({
            uniforms: { ...d, uVol: { value: null } },
            vertexShader:
              "\n    varying vec3 vWorld;\n    void main() {\n      vec4 w = modelMatrix * vec4(position, 1.0);\n      vWorld = w.xyz;\n      gl_Position = projectionMatrix * viewMatrix * w;\n    }",
            fragmentShader: jt,
            side: THREE.BackSide,
            transparent: !0,
            depthWrite: !1,
            premultipliedAlpha: !0,
          }),
        );
        return (e.position.copy(le), (e.frustumCulled = !1), (e.renderOrder = 1), (e.visible = !1), e);
      },
      ue = new THREE.ShaderMaterial({
        uniforms: d,
        vertexShader:
          "\n    attribute float aW;\n    uniform float uThr; uniform float uHemi;\n    varying float vW; varying float vKeep;\n    void main() {\n      vW = aW;\n      vKeep = (aW >= uThr && (uHemi == 0.0 || sign(position.x) == uHemi)) ? 1.0 : 0.0;\n      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n    }",
        fragmentShader: _t,
        transparent: !0,
        depthWrite: !1,
        blending: THREE.AdditiveBlending,
      }),
      pe = new THREE.ShaderMaterial({
        uniforms: { ...d, uMorph: { value: 0 }, uGlassA: { value: 1 } },
        vertexShader: Lt,
        fragmentShader: Rt,
        side: THREE.DoubleSide,
        transparent: !0,
        depthWrite: !1,
      }),
      me = {
        ...d,
        uMorph: { value: 0 },
        uSurfA: { value: 1 },
        uParc: { value: 0 },
        uHiAny: { value: 0 },
        ...Object.fromEntries(Object.values(m).map((e) => [e, { value: 0 }])),
      },
      fe = {},
      he = (e) => {
        if (!A[e]) return null;
        if (!fe[e]) {
          const t = A[e],
            a = new THREE.BufferGeometry();
          (a.setAttribute("position", new THREE.BufferAttribute(t.pos, 3)),
            a.setAttribute("aW", new THREE.BufferAttribute(t.w, 1)),
            a.setIndex(new THREE.BufferAttribute(t.idx, 1)),
            (fe[e] = a));
        }
        const t = new THREE.LineSegments(fe[e], ue);
        return ((t.frustumCulled = !1), (t.renderOrder = 3), t);
      },
      ve = [];
    function ge(e) {
      const t = new THREE.Scene(),
        a = new THREE.Mesh(_(M.vals[e]), F);
      ((a.frustumCulled = !1), (a.renderOrder = 2));
      const n = new THREE.Mesh(a.geometry, N);
      ((n.frustumCulled = !1), (n.renderOrder = 2));
      const o = W(e),
        r = de();
      t.add(a, n, o, r);
      const s = he(e);
      (s && t.add(s),
        (ve[e] = { scene: t, mesh: a, glass: n, points: o, vol: r, fib: s }),
        u.hemi &&
          a.geometry.setDrawRange(-1 === u.hemi ? 0 : 3 * M.nfacesLeft, -1 === u.hemi ? 3 * M.nfacesLeft : 3 * (M.nfaces - M.nfacesLeft)),
        (ce[e] = null));
    }
    x.maps.forEach((e) => ge(e.k));
    const ye = new Float32Array(M.n),
      be = new THREE.Mesh(_(ye), F);
    ((be.frustumCulled = !1), (be.renderOrder = 2));
    const we = new THREE.Mesh(be.geometry, N);
    ((we.frustumCulled = !1), (we.renderOrder = 2));
    const xe = new THREE.Scene(),
      Ee = de();
    xe.add(be, we, Ee);
    const ke = new THREE.ShaderMaterial({
      uniforms: { uHemi: d.uHemi, uCenter: { value: J.clone() }, uConnAlpha: { value: 0 } },
      vertexShader: Bt,
      fragmentShader: Vt,
      transparent: !0,
      depthWrite: !1,
      blending: THREE.AdditiveBlending,
    });
    let Me = null,
      $e = null;
    function Se(e) {
      if (!Me || !$e) return;
      const t = Math.max(0, Math.min($e.length - 1, Math.round(e)));
      (Me.geometry.setDrawRange(0, $e[t]), Nt());
    }
    let Te = 0,
      Ae = null,
      Ce = null;
    const Le = new THREE.Group(),
      He = new THREE.Mesh(
        new THREE.SphereGeometry(1.8, 16, 12),
        new THREE.MeshBasicMaterial({ color: 16777215, depthTest: !1, transparent: !0 }),
      ),
      Re = new THREE.Mesh(
        new THREE.SphereGeometry(4.6, 20, 14),
        new THREE.MeshBasicMaterial({ color: 15525594, depthTest: !1, transparent: !0, opacity: 0.22 }),
      );
    (Le.add(Re, He), (Le.renderOrder = 10), (He.renderOrder = 11), (Re.renderOrder = 10), xe.add(Le));
    const Pe = new Float32Array(M.pial),
      Oe = new THREE.BufferGeometry();
    (Oe.setIndex(v), Oe.setAttribute("position", new THREE.BufferAttribute(Pe, 3)));
    const ze = new THREE.Mesh(Oe, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })),
      je = () => {
        const e = d.uMorph.value;
        for (let t = 0; t < Pe.length; t++) Pe[t] = M.pial[t] + (M.infl[t] - M.pial[t]) * e;
        ((Oe.attributes.position.needsUpdate = !0), Oe.computeBoundingSphere(), Oe.computeBoundingBox());
      };
    function _e() {
      const e = u.cursorMM || AtlasLib.vox2mm(u.cursor, E),
        t = d.uMorph.value;
      if (t < 0.01) return (Le.position.set(...e), void (Le.visible = !0));
      let a = -1,
        n = 64;
      for (let t = 0; t < h; t++) {
        const o = M.pial[3 * t] - e[0],
          r = M.pial[3 * t + 1] - e[1],
          s = M.pial[3 * t + 2] - e[2],
          i = o * o + r * r + s * s;
        i < n && ((n = i), (a = t));
      }
      if (((Le.visible = a >= 0), a >= 0)) {
        const e = M.pial,
          n = M.infl,
          o = 3 * a;
        Le.position.set(e[o] + (n[o] - e[o]) * t, e[o + 1] + (n[o + 1] - e[o + 1]) * t, e[o + 2] + (n[o + 2] - e[o + 2]) * t);
      }
    }
    je();
    const Be = new THREE.Raycaster();
    let Ve = null;
    const De = e("#focus3d");
    function Fe(e) {
      const t = De.getBoundingClientRect();
      Be.setFromCamera(new THREE.Vector2(((e.clientX - t.left) / t.width) * 2 - 1, (-(e.clientY - t.top) / t.height) * 2 + 1), te);
      const a = Be.intersectObject(ze, !1)[0];
      if (!a) return -1;
      const n = a.face,
        o = a.point;
      let r = n.a,
        s = 1 / 0;
      for (const e of [n.a, n.b, n.c]) {
        const t = (Pe[3 * e] - o.x) ** 2 + (Pe[3 * e + 1] - o.y) ** 2 + (Pe[3 * e + 2] - o.z) ** 2;
        t < s && ((s = t), (r = e));
      }
      return r;
    }
    (De.addEventListener("pointerdown", (e) => {
      (document.activeElement?.matches?.("input, select") && document.activeElement.blur(), (Ve = { x: e.clientX, y: e.clientY }));
    }),
      De.addEventListener("pointerup", (e) => {
        if (!Ve || Math.hypot(e.clientX - Ve.x, e.clientY - Ve.y) > 5) return void (Ve = null);
        Ve = null;
        const t = Fe(e);
        t < 0 ||
          (e.shiftKey && u.parc && j
            ? j[t] &&
              (function (e) {
                const t = f?.byId.get(e);
                t && ("regions" === u.parcLevel ? tt(e) : Ze(t.lobe, t.hemi));
              })(j[t])
            : Wt(AtlasLib.mm2vox([M.pial[3 * t], M.pial[3 * t + 1], M.pial[3 * t + 2]], E, k)));
      }));
    let Ne = 0;
    (De.addEventListener("pointermove", (e) => {
      !e.buttons &&
        u.parc &&
        j &&
        (cancelAnimationFrame(Ne),
        (Ne = requestAnimationFrame(() => {
          const t = Fe(e);
          t >= 0 && j[t]
            ? (function (e, t) {
                const n = f?.byId.get(e);
                if (!n) return Y();
                const o = "regions" !== u.parcLevel,
                  r = o ? Xe(n.lobe, n.hemi).every((e) => u.hi.includes(e)) : u.hi.includes(e);
                K(
                  `<b>${a(o ? `${n.hemi} ${n.lobe}` : et(n))}</b><br><span style="color:var(--ink-3)">${a(o ? n.name : n.lobe)} · ${a(f.name)}<br>Shift-click to ${r ? "remove the highlight" : "highlight this " + (o ? "lobe" : "region")}</span>`,
                  t,
                );
              })(j[t], e)
            : Y();
        })));
    }),
      De.addEventListener("pointerleave", () => {
        (cancelAnimationFrame(Ne), u.parc && Y());
      }));
    let Ie = null;
    function qe(e) {
      if (!Ie) return;
      const t = R.array,
        a = "regions" !== e;
      for (let e = 0; e < h; e++) {
        const n = (a ? Ie.lobeColor[Ie.lobes[e]] : Ie.regionColor[Ie.labels[e]]) || [150, 150, 150];
        ((t[3 * e] = n[0] / 255), (t[3 * e + 1] = n[1] / 255), (t[3 * e + 2] = n[2] / 255));
      }
      ((R.needsUpdate = !0), Nt());
    }
    let Ge = null;
    function Ue() {
      (Qe(), je(), _e(), Nt());
    }
    const Ke = (e) => e > 0.002;
    function Ye(e, t, a, n, o, r) {
      const s = !!o || !!C[r];
      ((e.material = s ? pe : F),
        (e.visible = s || Ke(d.uSurfA.value)),
        (t.visible = !s && Ke(d.uGlassA.value)),
        a && (a.visible = C[r] ? Ke(d.uDeepA.value) : !o && Ke(d.uPtsA.value)),
        o && (o.visible = !0),
        (n.visible = !C[r] && Ke(d.uVolA.value) && !!ce[r]));
    }
    const Je = [];
    function Qe() {
      if (
        ((F.transparent = d.uSurfA.value < 0.998 || Ke(d.uHolo.value)),
        ve.forEach((e, t) => {
          e && Ye(e.mesh, e.glass, e.points, e.vol, e.fib, t);
        }),
        Ye(be, we, Ce, Ee, Ae, Te),
        Me)
      ) {
        const e = !!Ae || !!C[Te],
          t = d.uConn.value * (e ? 1 : d.uGlassA.value) * u.connA;
        ((ke.uniforms.uConnAlpha.value = t), (Me.visible = Ke(t)));
      }
      Je.forEach((e) => e());
    }
    function at() {
      (!(function (e) {
        const t = Object.keys(e).filter((t) => Math.abs(d[t].value - e[t]) > 1e-4);
        if (t.length)
          l
            ? (t.forEach((t) => {
                d[t].value = e[t];
              }),
              Ue())
            : (Ge && Object.keys(e).every((t) => Ge.to[t] === e[t])) ||
              (Ge = { keys: t, from: Object.fromEntries(t.map((e) => [e, d[e].value])), to: e, t0: performance.now(), dur: 900 });
      })(w()),
        Qe(),
        Nt());
    }
    const nt = {
        spin: [-1, 0, 0],
        left: [-1, 0, 0],
        right: [1, 0, 0],
        lmed: [1, 0, 0],
        rmed: [-1, 0, 0],
        top: [0, -0.02, 1],
        front: [0, 1, 0],
      },
      ot = (e) => ("lmed" === e ? -1 : "rmed" === e ? 1 : 0);
    function rt(e, t) {
      const a = 3 * M.nfacesLeft,
        n = 3 * M.nfaces;
      -1 === t ? e.setDrawRange(0, a) : 1 === t ? e.setDrawRange(a, n - a) : e.setDrawRange(0, 1 / 0);
    }
    function st() {
      const e = u.view,
        t = nt[e];
      ((ee.autoRotate = "spin" === e),
        (u.hemi = ot(e)),
        t && (Q.position.copy(J).add(new THREE.Vector3(...t).normalize().multiplyScalar("top" === e ? 1.3 * Z : Z)), ee.update()));
      for (const e of ve.filter(Boolean)) rt(e.mesh.geometry, u.hemi);
      Nt();
    }
    function it(e, t, a, r, s, i, l = 1.6) {
      const c = e.getBoundingClientRect();
      if (c.bottom < 0 || c.top > s || c.right < 0 || c.left > i || c.width < 4 || c.height < 4) return;
      const u = c.left,
        p = s - c.bottom;
      (n.setViewport(u, p, c.width, c.height),
        n.setScissor(u, p, c.width, c.height),
        n.setClearColor(0x111015, 1),
        n.clear(!0, !0, !1),
        (a.aspect = c.width / c.height),
        a.updateProjectionMatrix(),
        (d.uScale.value = (c.height * o * 0.5) / Math.tan((a.fov * Math.PI) / 360)),
        (d.uHemi.value = r),
        (d.uStep.value = l),
        n.render(t, a));
    }
    ae.autoRotateSpeed = re.autoRotateSpeed = ee.autoRotateSpeed;
    const lt = [],
      ct = e("#focus3d .load");
    ct && ct.remove();
    De.addEventListener("pointermove", (e) => {
      Ve &&
        !Ve.dragged &&
        Math.hypot(e.clientX - Ve.x, e.clientY - Ve.y) > 5 &&
        ((Ve.dragged = !0), (ae.autoRotate = !1), (u.fview = "free"), We("#fpreset", "view", ""));
    });
    let dt = null;
    if (
      (oe.addEventListener("pointerdown", (e) => {
        dt = { x: e.clientX, y: e.clientY };
      }),
      oe.addEventListener("pointermove", (e) => {
        !dt ||
          dt.dragged ||
          Math.hypot(e.clientX - dt.x, e.clientY - dt.y) <= 5 ||
          ((dt.dragged = !0), (re.autoRotate = !1), (u.yview = "free"), We("#ypreset", "view", ""));
      }),
      oe.addEventListener("pointerup", () => {
        dt = null;
      }),
      !p)
    ) {
      const t = e('#mode button[data-mode="smooth"]');
      ((t.disabled = !0),
        (t.title = "Needs WebGL 2, which this browser does not offer"),
        "smooth" === u.mode && ((u.mode = "glass"), We("#mode", "mode", "glass")));
    }
    const ut = {
      U: d,
      applyMode: at,
      applyView: st,
      applyFocusView: function () {
        const e = u.fview,
          t = nt[e];
        if (((ae.autoRotate = "spin" === e), (u.fhemi = ot(e)), t)) {
          const e = te.position.distanceTo(ae.target);
          (ae.target.copy(J), te.position.copy(J).add(new THREE.Vector3(...t).normalize().multiplyScalar(e)), ae.update());
        }
        (rt(be.geometry, u.fhemi), rt(Oe, u.fhemi), Nt());
      },
      applyYokeView: function () {
        const e = u.yview,
          t = nt[e];
        if (((re.autoRotate = "spin" === e), (u.yhemi = ot(e)), t)) {
          const e = ne.position.distanceTo(re.target);
          (re.target.copy(J), ne.position.copy(J).add(new THREE.Vector3(...t).normalize().multiplyScalar(e)), re.update());
        }
        Nt();
      },
      setFocusMap: function (e) {
        ((Te = e),
          Ae && xe.remove(Ae),
          (Ae = he(e)),
          Ae && xe.add(Ae),
          (Ee.material.uniforms.uVol.value = ce[e]),
          ye.set(M.vals[e]),
          (be.geometry.attributes.aVal.needsUpdate = !0),
          Ce && (xe.remove(Ce), Ce.geometry.dispose(), Ce.material !== I && Ce.material.dispose()),
          (Ce = W(e)),
          xe.add(Ce),
          at(),
          Nt());
      },
      placeMarker: _e,
      stopSpin: () => {
        ((ee.autoRotate = !1), (u.view = "free"), We("#preset", "view", ""));
      },
      setVolume: function (e, t) {
        if (!p) return;
        let a = ce[e];
        (a
          ? (a.image.data = t)
          : ((a = new THREE.Data3DTexture(t, k[0], k[1], k[2])),
            (a.format = THREE.RedFormat),
            (a.type = THREE.UnsignedByteType),
            (a.minFilter = a.magFilter = THREE.LinearFilter),
            (a.wrapS = a.wrapT = a.wrapR = THREE.ClampToEdgeWrapping),
            (a.unpackAlignment = 1),
            (ce[e] = a),
            (ve[e].vol.material.uniforms.uVol.value = a)),
          (a.needsUpdate = !0),
          e === Te && (Ee.material.uniforms.uVol.value = a),
          at());
      },
      hasVolume: p,
      addScene: ge,
      setParcellation: function (e, t, a) {
        ((j = e), (Ie = { labels: e, lobes: Uint8Array.from(e, (e) => t[e] || 0), ...a }));
        const n = M.faces,
          o = new Uint32Array(h + 1);
        for (let e = 0; e < n.length; e += 3)
          for (const [t, a] of [
            [n[e], n[e + 1]],
            [n[e + 1], n[e + 2]],
            [n[e + 2], n[e]],
          ])
            (o[t + 1]++, o[a + 1]++);
        for (let e = 0; e < h; e++) o[e + 1] += o[e];
        const r = new Uint32Array(o[h]),
          s = o.slice(0, h);
        for (let e = 0; e < n.length; e += 3)
          for (const [t, a] of [
            [n[e], n[e + 1]],
            [n[e + 1], n[e + 2]],
            [n[e + 2], n[e]],
          ])
            ((r[s[t]++] = a), (r[s[a]++] = t));
        const i = (e, t) => {
          t.fill(3);
          let a = [];
          for (let n = 0; n < h; n++)
            for (let s = o[n]; s < o[n + 1]; s++)
              if (e[r[s]] < e[n]) {
                ((t[n] = 0), a.push(n));
                break;
              }
          for (let e = 1; e < 3 && a.length; e++) {
            const n = [];
            for (const s of a)
              for (let a = o[s]; a < o[s + 1]; a++) {
                const o = r[a];
                t[o] > e && ((t[o] = e), n.push(o));
              }
            a = n;
          }
        };
        (i(e, P.array), i(Ie.lobes, O.array), (P.needsUpdate = O.needsUpdate = !0), qe(u.parcLevel));
      },
      setParcLevel: qe,
      setHighlight: function (e) {
        const t = z.array,
          a = new Set(e);
        for (let e = 0; e < h; e++) t[e] = j && a.has(j[e]) ? 1 : 0;
        ((z.needsUpdate = !0), Nt());
      },
      regionAt: function (e) {
        if (!j) return 0;
        let t = -1,
          a = 25;
        for (let n = 0; n < h; n++) {
          const o = M.pial[3 * n] - e[0],
            r = M.pial[3 * n + 1] - e[1],
            s = M.pial[3 * n + 2] - e[2],
            i = o * o + r * r + s * s;
          i < a && ((a = i), (t = n));
        }
        return t >= 0 ? j[t] : 0;
      },
      setConnectome: function (e) {
        Me && (xe.remove(Me), Me.geometry.dispose());
        const t = new THREE.BufferGeometry();
        (t.setAttribute("position", new THREE.BufferAttribute(e.pos, 3)),
          t.setAttribute("aColor", new THREE.BufferAttribute(e.colors || new Float32Array(e.pos.length).fill(0.78), 3)),
          t.setIndex(new THREE.BufferAttribute(e.idx, 1)),
          ($e = e.segEnd),
          (Me = new THREE.LineSegments(t, ke)),
          (Me.frustumCulled = !1),
          (Me.renderOrder = 0),
          (Me.visible = !1),
          xe.add(Me),
          Se(u.connN),
          Qe(),
          Nt());
      },
      setConnCount: Se,
      setConnAlpha: function () {
        (Qe(), Nt());
      },
      cursorBasis: () => (
        te.updateMatrixWorld(),
        {
          right: new THREE.Vector3().setFromMatrixColumn(te.matrixWorld, 0).normalize(),
          up: new THREE.Vector3().setFromMatrixColumn(te.matrixWorld, 1).normalize(),
          into: new THREE.Vector3().setFromMatrixColumn(te.matrixWorld, 2).normalize().negate(),
        }
      ),
      addView: (e) => {
        (lt.push(e), Nt());
      },
      glassBrain: () => {
        const e = new THREE.Mesh(_(new Float32Array(M.n)), pe);
        return ((e.frustumCulled = !1), (e.renderOrder = 2), e);
      },
      mapSurface: () => {
        const e = new Float32Array(M.n),
          t = new THREE.Mesh(
            _(e),
            new THREE.ShaderMaterial({
              uniforms: { ...me, uThr: { value: u.thr } },
              vertexShader: Lt,
              fragmentShader: Ht,
              side: THREE.DoubleSide,
              extensions: D,
            }),
          );
        ((t.frustumCulled = !1), (t.renderOrder = 2));
        const a = () => {
          ((t.geometry.attributes.aVal.needsUpdate = !0), Nt());
        };
        return {
          mesh: t,
          show: (t) => {
            (null != t && M.vals[t] ? e.set(M.vals[t]) : e.fill(0), a());
          },
          set: (t) => {
            (e.set(t), a());
          },
          thr: t.material.uniforms.uThr,
        };
      },
      explorerBrain: () => {
        const e = new Float32Array(M.n),
          t = { value: 0.05 },
          a = { value: 0.08 },
          n = { value: 0 },
          o = { value: new THREE.Vector3() },
          r = { value: 0 },
          s = { value: new THREE.Color(7592447) },
          i = new THREE.ShaderMaterial({
            uniforms: { ...d, uThr: t, uSpotOn: n, uSpot: o, uSpotR: r, uSpotCol: s },
            vertexShader: Lt,
            fragmentShader: Ht,
            side: THREE.DoubleSide,
            extensions: D,
          }),
          l = new THREE.ShaderMaterial({
            uniforms: { ...d, uSpotOn: n, uSpot: o, uSpotR: r },
            vertexShader: Lt,
            fragmentShader: Rt,
            side: THREE.DoubleSide,
            transparent: !0,
            depthWrite: !1,
          }),
          c = _(e),
          u = new THREE.Mesh(c, i);
        ((u.frustumCulled = !1), (u.renderOrder = 2));
        const m = new THREE.Mesh(c, l);
        ((m.frustumCulled = !1), (m.renderOrder = 2));
        const f = new THREE.ShaderMaterial({
            uniforms: { ...d, uThr: t, uSizeMul: { value: 1.6 } },
            vertexShader: Pt,
            fragmentShader: Ot,
            transparent: !0,
            depthWrite: !1,
            blending: THREE.AdditiveBlending,
            extensions: D,
          }),
          h = new THREE.BufferGeometry();
        (h.setAttribute("position", new THREE.BufferAttribute(new Float32Array(0), 3)),
          h.setAttribute("aVal", new THREE.BufferAttribute(new Float32Array(0), 1)));
        const v = new THREE.Points(h, f);
        ((v.frustumCulled = !1), (v.renderOrder = 1));
        const g = de();
        g.material.uniforms.uThr = a;
        let y = null;
        const b = new THREE.ShaderMaterial({
          uniforms: { uHemi: d.uHemi, uCenter: { value: J.clone() }, uConnAlpha: { value: 0 } },
          vertexShader: Bt,
          fragmentShader: Vt,
          transparent: !0,
          depthWrite: !1,
          blending: THREE.AdditiveBlending,
        });
        let w = null,
          x = null,
          E = !1,
          $ = 0.22,
          A = 600;
        const C = new THREE.Group();
        C.add(u, m, v, g);
        const L = () => {
          const e = r.value > 0.5 && Ke(d.uVolA.value);
          n.value = e ? d.uVolA.value : 0;
          const t = !Ke(d.uSurfA.value) && e && !Ke(d.uHolo.value);
          if (
            ((i.transparent = !t && (d.uSurfA.value < 0.998 || Ke(d.uHolo.value))),
            (i.depthWrite = !i.transparent),
            (u.visible = Ke(d.uSurfA.value) || e),
            (u.renderOrder = t ? 0 : 2),
            (m.visible = Ke(d.uGlassA.value)),
            (m.renderOrder = t ? 3 : 2),
            (v.visible = Ke(d.uPtsA.value) && h.attributes.position.count > 0),
            (g.visible = p && Ke(d.uVolA.value) && !!y),
            (g.renderOrder = t ? 2 : 1),
            w)
          ) {
            const e = (E ? 1 : 0) * d.uGlassA.value * $;
            ((b.uniforms.uConnAlpha.value = e), (w.visible = Ke(e)), (w.renderOrder = t ? 1 : 0));
          }
        };
        Je.push(L);
        const H = (e) => {
          ((A = e), w && x && (w.geometry.setDrawRange(0, x[Math.max(0, Math.min(x.length - 1, Math.round(e)))]), Nt()));
        };
        return (
          L(),
          {
            group: C,
            mesh: u,
            set: (t) => {
              (e.set(t), (c.attributes.aVal.needsUpdate = !0), Nt());
            },
            setSpot: (e, t, a) => {
              (e && o.value.set(e[0], e[1], e[2]), (r.value = t > 0 ? t : 0), null != a && s.value.setHex(a), L(), Nt());
            },
            thr: t,
            volThr: a,
            setPoints: (e, t) => {
              (h.setAttribute("position", new THREE.BufferAttribute(e, 3)),
                h.setAttribute("aVal", new THREE.BufferAttribute(t, 1)),
                L(),
                Nt());
            },
            setVolumeBytes: (e) => {
              p &&
                (y
                  ? (y.image.data = e)
                  : ((y = new THREE.Data3DTexture(e, k[0], k[1], k[2])),
                    (y.format = THREE.RedFormat),
                    (y.type = THREE.UnsignedByteType),
                    (y.minFilter = y.magFilter = THREE.LinearFilter),
                    (y.wrapS = y.wrapT = y.wrapR = THREE.ClampToEdgeWrapping),
                    (y.unpackAlignment = 1),
                    (g.material.uniforms.uVol.value = y)),
                (y.needsUpdate = !0),
                L(),
                Nt());
            },
            setConnectome: (e) => {
              w && (C.remove(w), w.geometry.dispose());
              const t = new THREE.BufferGeometry();
              (t.setAttribute("position", new THREE.BufferAttribute(e.pos, 3)),
                t.setAttribute("aColor", new THREE.BufferAttribute(e.colors || new Float32Array(e.pos.length).fill(0.78), 3)),
                t.setIndex(new THREE.BufferAttribute(e.idx, 1)),
                (x = e.segEnd),
                (w = new THREE.LineSegments(t, b)),
                (w.frustumCulled = !1),
                (w.renderOrder = 0),
                (w.visible = !1),
                C.add(w),
                H(A),
                L(),
                Nt());
            },
            setConnCount: H,
            setConnState: (e, t) => {
              ((E = e), null != t && ($ = t), L(), Nt());
            },
            setHemi: (e) => {
              (rt(c, e), Nt());
            },
            hasVolume: p,
            pial: M.pial,
            infl: M.infl,
            pialN: S.array,
            inflN: T.array,
            faces: M.faces,
          }
        );
      },
      makeSurfaceGeometry: (e) => _(e),
      surfaceVals: (e) => (null != e && M.vals[e] ? M.vals[e] : null),
      surfaceMeta: () => ({ n: M.n, pial: M.pial, infl: M.infl, pialN: S.array, inflN: T.array, faces: M.faces, sulc: M.sulc }),
      fibersOf: (e) => A[e] || null,
      frame: { center: J.clone(), R: Z, FOV: 26 },
    };
    return (
      at(),
      st(),
      requestAnimationFrame(function t(a) {
        requestAnimationFrame(t);
        const o = (function (e) {
            if (!Ge) return !1;
            const t = Math.min(1, (e - Ge.t0) / Ge.dur),
              a = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
            for (const e of Ge.keys) d[e].value = Ge.from[e] + (Ge.to[e] - Ge.from[e]) * a;
            return (Qe(), t >= 1 && ((Ge = null), Ue()), !0);
          })(a),
          s = ("maps" === u.tab || "favorites" === u.tab) && ee.update(),
          i = "explorer" === u.tab && ae.update(),
          c = "yoked" === u.tab && re.update(),
          p = lt
            .filter((e) => e.active())
            .map((e) => e.ctl.update() | !(!e.tick || !e.tick(a)))
            .some(Boolean),
          m = !l && (Ke(d.uHolo.value) || Ke(d.uThermal.value) || Ke(d.uBurn.value));
        if ((m && (d.uTime.value = a / 1e3), !(s || i || c || p || o || m || Ft))) return;
        ((Ft = !1), o && _e());
        const f = r.clientHeight;
        (n.setScissorTest(!1), n.setClearColor(0, 0), n.clear(!0, !0, !1), n.setScissorTest(!0));
        const h = r.clientWidth;
        (V().forEach((t) => {
          const a = ((t) => {
            const a = H.find((e) => B(e)?.k === t);
            return a ? e(".view", q(a)) : null;
          })(t.k);
          a && ve[t.k] && it(a, ve[t.k].scene, Q, u.hemi, f, h);
        }),
          it(De, xe, te, u.fhemi, f, h, 0.9),
          "yoked" === u.tab &&
            se.forEach((e, t) => {
              const a = ve[ya.k[t]];
              a && (rt(a.mesh.geometry, u.yhemi), it(e, a.scene, ne, u.yhemi, f, h, 0.9), rt(a.mesh.geometry, u.hemi));
            }),
          lt.forEach((e) => {
            e.active() && it(e.el, e.scene, e.cam, e.hemi ? e.hemi() : 0, f, h, 0.9);
          }));
      }),
      ut
    );
  }
  const mapList = () =>
    x.maps
              .filter((e) => F(e.key))
              .map((e) => ({
                k: e.k,
                id: e.id,
                key: e.key,
                nv_image: e.nv_image,
                label: e.listed ? r(e.short, e.group) : e.short,
                short: e.short,
                title: e.title,
                group: e.group,
                disease: e.disease,
                category: e.category || "",
                method: e.method || "",
                cite: e.cite || "",
                authors: e.authors || "",
                year: e.year || null,
                journal: e.journal || "",
                paper_title: e.paper_title || "",
                doi: e.doi || "",
                abstract: e.abstract || "",
                sign: e.sign || "",
                description: e.description || "",
                sources: e.sources || [],
                nv_url: e.nv_url || "",
                collection_url: e.collection_url || "",
                nv_collection: e.nv_collection || null,
                listed: !!e.listed,
                binary: !!e.binary,
                map_type: e.map_type || "",
                unit: e.unit || ["Map value", ""],
                scale: e.scale,
                qscale: e.qscale,
                range: e.range,
                nvox: e.nvox,
                peaks: e.peaks,
                proprietary: !!e.proprietary,
                hasFibers: !!A[e.k],
                isDeep: !!C[e.k],
              }));
  let Ft = !0;
  function Nt() {
    Ft = !0;
  }
  async function It(n, o) {
    if (
      ((u.focus = n),
      e("#focus3d").classList.toggle("prop", !!x.maps[n]?.proprietary),
      Ue(),
      t(".card").forEach((e) => e.classList.toggle("is-focus", +e.dataset.k === n)),
      (function (t) {
        const n = x.maps[t];
        ((e("#fgroup").textContent = `${n.group} · open map`),
          n.disease && ((e("#swapd").value = n.disease), fa(n.disease, n.nv_image).catch(() => {})),
          (e("#ftitle").textContent = n.title));
        const o = n.binary
            ? `${n.nvox.toLocaleString()} voxels in mask`
            : `range ${ne(n, n.range[0])} to ${ne(n, n.range[1])}${"t" === ae(n) ? " (t)" : ""} · color saturates at ±${ne(n, n.scale).replace("+", "")}`,
          r = `${n.doi ? `<a href="${se(a(n.doi))}" target="_blank" rel="noopener">Paper</a>` : ""}\n      <a href="${a(n.nv_url)}" target="_blank" rel="noopener">NeuroVault image ${n.nv_image}</a>\n      <a href="${a(n.collection_url)}" target="_blank" rel="noopener">Collection ${n.nv_collection}</a>\n      <a href="${Z(n.nv_image)}" target="_blank" rel="noopener">All metadata</a>`;
        if (n.listed) {
          const t = (n.authors || "")
              .split(",")
              .map((e) => e.trim())
              .filter(Boolean),
            r = t.length > 6 ? t.slice(0, 6).join(", ") + ", et al." : t.join(", ");
          ((e("#fmeta").innerHTML =
            `<span>${a(n.method)}</span><span class="mono" style="font-size:12.5px">${a(o)}</span>\n        <a href="${Z(n.nv_image)}" target="_blank" rel="noopener">All metadata (JSON)</a>`),
            (e("#fcite").innerHTML =
              `${r ? a(r) + " " : ""}${n.year ? `(${n.year}). ` : ""}${n.paper_title ? a(n.paper_title.replace(/\.$/, "")) + ". " : ""}${n.journal ? `<i>${a(n.journal)}</i>. ` : ""}` +
              (n.doi ? `<a href="${se(a(n.doi))}" target="_blank" rel="noopener">doi:${a(n.doi)}</a>` : "No DOI.")));
          const s = (e, t) => (e ? `<a href="${a(e)}" target="_blank" rel="noopener">${a(t)}</a>` : a(t));
          ((e("#fdata").innerHTML = n.sources.length
            ? `<span class="tlabel">Data</span><ul>${n.sources.map((e) => `<li>${"streamlines" === e.role ? "Streamlines: " : n.sources.length > 1 ? "Map: " : ""}${s(e.url, e.label)}` + (e.detail ? ` · ${e.collection_url ? s(e.collection_url, e.detail) : `<span class="mono">${a(e.detail)}</span>`}` : "") + (e.licence ? ` · licence: ${a(e.licence)}` : "") + "</li>").join("")}</ul>`
            : ""),
            (e("#fdatawrap").hidden = !n.sources.length));
        } else {
          const t = (n.authors || "")
              .split(",")
              .map((e) => e.trim())
              .filter(Boolean),
            s = t.length > 6 ? t.slice(0, 6).join(", ") + ", et al." : t.join(", ");
          ((e("#fcite").innerHTML =
            `${s ? a(s) + " " : a(n.cite) + " "}${s && n.year ? `(${n.year}). ` : ""}${n.paper_title ? a(n.paper_title.replace(/\.$/, "")) + ". " : ""}${n.journal ? `<i>${a(n.journal)}</i>. ` : ""}` +
            (n.doi ? `<a href="${se(a(n.doi))}" target="_blank" rel="noopener">doi:${a(n.doi)}</a>` : "")),
            (e("#fdata").innerHTML = `<span class="tlabel">Data</span><ul><li>${r}</li></ul>`),
            (e("#fdatawrap").hidden = !1),
            (e("#fmeta").innerHTML =
              `\n      <span>${a(n.cite)} · <i>${a(n.journal)}</i></span>\n      <span>${a(n.method)}</span>\n      <span class="mono" style="font-size:12.5px">${a(o)}</span>\n      ${r}`));
        }
        const s = AtlasLib.formatAbstract(n.abstract);
        ((e("#fabstract").innerHTML = s || '<p class="abs-none">No abstract indexed for this paper.</p>'),
          (e("#fpapersum").title = [n.cite, n.journal].filter(Boolean).join(" · ")));
        const i = A[t];
        ((e("#fsign").textContent =
          (n.sign || "") +
          (i
            ? ` Showing ${i.n.toLocaleString()} of ${i.total.toLocaleString()} streamlines` +
              (i.n < i.total ? " (random subset)" : "") +
              "; the threshold hides the weakest share of their weight range."
            : "")),
          (e("#fdesc").textContent = (n.description || "").replace(/\s+/g, " ").trim()));
      })(n),
      (function (n) {
        const o = x.maps[n],
          r = [...o.peaks.pos.map((e) => ({ ...e, s: 1 })), ...o.peaks.neg.map((e) => ({ ...e, s: -1 }))],
          s = e("#peakssum");
        s && (s.textContent = `${o.binary ? "Clusters" : "Peaks"} (${r.length})`);
        const i = o.binary
          ? "<tr><th>Cluster</th><th>MNI x, y, z (mm)</th><th>Voxels</th><th>Region (Harvard-Oxford)</th></tr>"
          : `<tr><th>Peak</th><th>MNI x, y, z (mm)</th><th>${"T map" === o.map_type ? "t" : "Value"}</th><th>Region (Harvard-Oxford)</th></tr>`;
        ((e("#peaks").innerHTML =
          i +
          r
            .map(
              (e, t) =>
                `<tr class="row" data-i="${t}" tabindex="0">\n        <td><span class="sw" style="background:${AtlasLib.css(AtlasLib.mapColor(e.s * Math.max(1, Math.abs(e.v) / o.scale), 0) || [0.5, 0.5, 0.5])}"></span>${o.binary ? `#${t + 1}` : e.s > 0 ? "Positive" : "Negative"}</td>\n        <td class="mono">${e.xyz.map(AtlasLib.signed).join(", ")}</td>\n        <td class="mono">${o.binary ? e.nvox : ne(o, e.v)}</td>\n        <td>${a(e.label || "—")}</td></tr>`,
            )
            .join("")),
          t("#peaks tr.row").forEach((e) => {
            const t = () => Wt(r[+e.dataset.i].ijk.slice());
            (e.addEventListener("click", t),
              e.addEventListener("keydown", (e) => {
                "Enter" === e.key && t();
              }));
          }));
      })(n),
      T && T.setFocusMap(n),
      !o)
    ) {
      const e = x.maps[n],
        t = e.peaks.pos[0] || e.peaks.neg[0];
      (t && (u.cursor = t.ijk.slice()), (u.cursorMM = AtlasLib.vox2mm(u.cursor, E)));
    }
    ((G = null), qt());
  }
  function Wt(e) {
    ((u.cursor = e), (u.cursorMM = AtlasLib.vox2mm(e, E)), qt());
  }
  function qt() {
    if ((T && (T.placeMarker(), Nt()), !x.maps[u.focus])) return;
    (clearTimeout(Ma),
      (Ma = setTimeout(async () => {
        const [t, n, o] = AtlasLib.vox2mm(u.cursor, E),
          r = ++$a,
          s = "/api/voxel?" + new URLSearchParams({ x: t, y: n, z: o, radius: 4, threshold: 0.3, limit: 12 });
        try {
          const t = await Q(s);
          if (r !== $a) return;
          e("#voxel").innerHTML =
            `<tr><th>Map</th><th>Disease labels</th><th>Strength</th><th>${J ? "" : `<a href="${a(s)}" target="_blank" rel="noopener">JSON</a>`}</th></tr>` +
            (t.hits
              .map(
                (e) =>
                  `<tr><td>${a(ma(e))}<br><span style="color:var(--ink-3)">${a(e.paper_title || e.collection)}</span></td><td>${a([...Object.keys(e.disorders || {}), ...Object.keys(e.behaviors || {})].join(", "))}</td><td class="mono">${AtlasLib.fmt(e.strength)}</td><td><span class="seg"><button type="button" data-swap="${e.id}">Open</button><button type="button" data-add="${e.id}" title="Add it to the Explorer's comparison set (My own set)">Add to my set</button></span></td></tr>`,
              )
              .join("") || '<tr><td colspan="4">No map is strong here.</td></tr>');
        } catch (t) {
          e("#voxel").textContent = t.message;
        }
      }, 250)));
    const t = AtlasLib.vox2mm(u.cursor, E);
    ["#ix", "#iy", "#iz"].forEach((a, n) => {
      document.activeElement !== e(a) && (e(a).value = Math.round(t[n]));
    });
    const n = x.maps[u.focus],
      o = re(u.focus, u.cursor);
    var r;
    ((e("#cursorline").innerHTML =
      `\n      <span class="tlabel">Cursor</span>\n      <span class="xyz mono">x ${AtlasLib.signed(t[0])} · y ${AtlasLib.signed(t[1])} · z ${AtlasLib.signed(t[2])} mm</span>\n      <span>${a(n.short)}: <span class="mono">${null == o ? "…" : n.binary ? (o > 0 ? "in mask" : "outside mask") : ne(n, o) + ("t" === ae(n) ? " t" : "")}</span></span>` +
      (u.parc && f && T ? `<span>Region: <b>${a(((r = f.byId.get(T.regionAt(t))), r ? et(r) : "none within 5 mm"))}</b></span>` : "")),
      Ut(),
      na());
  }
  const Gt = {};
  function Ut() {
    if (!S || !Gt.ax) return;
    const e = u.focus,
      t = x.maps[e],
      a = L[e];
    if (!t) return;
    G || (G = AtlasLib.lut(u.thr, t.qscale / t.scale));
    const n = G,
      [o, r, s] = u.cursor,
      i = AtlasLib.vox2mm(u.cursor, E);
    for (const e of ["ax", "co", "sa"]) {
      const t = Gt[e],
        l = t.img.data;
      for (let i = 0; i < t.h; i++) {
        const c = t.h - 1 - i;
        for (let d = 0; d < t.w; d++) {
          let u;
          u = "ax" === e ? AtlasLib.vidx(d, c, s, k) : "co" === e ? AtlasLib.vidx(d, r, c, k) : AtlasLib.vidx(o, d, c, k);
          const p = S[u],
            m = 4 * (i * t.w + d);
          let f = p,
            h = p,
            v = p;
          if (a) {
            const e = a[u];
            if (0 !== e) {
              const t = 4 * (e + 127),
                a = n[t + 3] / 255;
              a > 0 && ((f = p * (1 - a) + n[t] * a), (h = p * (1 - a) + n[t + 1] * a), (v = p * (1 - a) + n[t + 2] * a));
            }
          }
          ((l[m] = f), (l[m + 1] = h), (l[m + 2] = v), (l[m + 3] = 255));
        }
      }
      t.ctx.putImageData(t.img, 0, 0);
      const c = "ax" === e ? r : s,
        d = ("sa" === e ? r : o) + 0.5,
        u = t.h - 1 - c + 0.5;
      (t.lines[0].attr("x1", 0).attr("x2", t.w).attr("y1", u).attr("y2", u),
        t.lines[1].attr("x1", d).attr("x2", d).attr("y1", 0).attr("y2", t.h));
      const p = "ax" === e ? i[2] : "co" === e ? i[1] : i[0];
      t.label.textContent = `${t.axis} = ${AtlasLib.signed(p)}`;
    }
  }
  const Kt = [
      ["Depression", ["Depression"]],
      ["Anxiety", ["Anxiety disorders"]],
      ["PTSD", ["Post-traumatic stress"]],
      ["OCD", ["Obsessive-compulsive disorder"]],
      ["Psychosis and schizophrenia", ["Schizophrenia and psychosis"]],
      ["Bipolar disorder", ["Bipolar disorder"]],
      ["Addiction", ["Substance use and addiction"]],
      ["ADHD", ["ADHD"]],
      ["Autism", ["Autism"]],
      ["Eating disorders", ["Eating disorders"]],
      ["Transdiagnostic", ["Transdiagnostic (psychiatric)"]],
      ["Parkinson's", ["Parkinson's disease"]],
      ["Tremor", ["Essential tremor"]],
      ["Dystonia", ["Dystonia"]],
      ["Tourette and tics", ["Tourette and tic disorders"]],
      ["Alzheimer's and dementia", ["Alzheimer's disease and dementia"]],
      ["Epilepsy", ["Epilepsy"]],
      ["Pain", ["Pain", "Chronic pain and headache"]],
      ["Negative affect", ["Negative affect"]],
      ["Memory", ["Memory"]],
      ["Antisocial and criminal behavior", ["Antisocial behavior", "Criminal behavior"]],
    ],
    Yt = new Map(Kt.flatMap(([e, t]) => t.map((t) => [t, e])));
  function Xt(e) {
    const t = new Map(),
      a = new Set();
    for (const n of e) {
      const e = Yt.get(n.disease);
      if (!e) {
        a.add(n.disease || n.short);
        continue;
      }
      const o = re(n.k, u.cursor);
      (t.has(e) || t.set(e, []), t.get(e).push({ m: n, v: o, d: null == o ? null : o / n.scale }));
    }
    return {
      rows: Kt.filter(([e]) => t.has(e)).map(([e]) => {
        const a = t.get(e).sort((e, t) => Math.abs(t.d ?? 0) - Math.abs(e.d ?? 0)),
          n = a.find((e) => null != e.d) || null;
        return { name: e, maps: a, best: n, d: n ? n.d : null, m: n?.m, v: n?.v, label: e };
      }),
      left: [...a].sort(),
    };
  }
  const Jt = (e, t) => (null == t ? "…" : e.binary ? (t > 0 ? "in mask" : "outside") : ne(e, t)),
    Zt = (e) =>
      `<b>${a(e.name)}</b>: strongest of ${e.maps.length} map${1 === e.maps.length ? "" : "s"}<br>` +
      e.maps
        .map(
          (t) =>
            `<span class="mono">${a(Jt(t.m, t.v))}</span> ${t === e.best ? "<b>" : ""}${a(t.m.label || t.m.short)}${t === e.best ? "</b>" : ""}`,
        )
        .join("<br>") +
      '<br><span style="color:var(--ink-3)">Click to open the strongest</span>';
  const Qt = () => u.ownSet.map((e) => R.get(`map:${e}`)).filter(Boolean),
    ea = () => ("own" === u.setMode ? Qt() : V()),
    ta = (e, t) =>
      e.label || (e.disease ? (t.filter((t) => t.disease === e.disease).length > 1 ? `${e.disease}: ${e.title}` : e.disease) : e.short);
  function aa() {
    (We("#setmode", "set", u.setMode),
      (e("#setlist").innerHTML =
        "own" !== u.setMode
          ? ""
          : Qt()
              .map((e) => `<button type="button" data-drop="${e.nv_image}" title="Remove from my set">${a(e.short)} ×</button>`)
              .join("") || '<span class="tlabel">Empty. Open a map, then add it.</span>'),
      na());
  }
  function na() {
    for (const t of ["bars", "radar", "hilbert"]) e("#" + t).hidden = u.plot !== t;
    (We("#plot", "plot", u.plot),
      (e("#ordering").hidden = "hilbert" !== u.plot),
      "bars" === u.plot
        ? (function () {
            const t = e("#bars");
            if (!x || !t) return;
            const a = Math.max(300, t.clientWidth || 400),
              n = 25,
              o = Math.min(190, 0.32 * a),
              r = Math.min(230, 0.34 * a),
              s = ea(),
              { rows: i, left: l } = Xt(s);
            e("#barstitle").textContent =
              `${i.length} conditions at this point · each bar is the strongest of its maps (${s.length} compared)`;
            const c = i.length,
              d = 6 + c * n + 46,
              p = d3
                .scaleLinear()
                .domain([-1, 1])
                .range([o, a - r])
                .clamp(!0),
              m = d3.select(t).selectAll("svg").data([0]).join("svg").attr("width", a).attr("height", d).attr("viewBox", `0 0 ${a} ${d}`),
              f = u.thr;
            (m
              .selectAll("line.guide")
              .data([-f, f])
              .join("line")
              .attr("class", "guide")
              .attr("x1", (e) => p(e))
              .attr("x2", (e) => p(e))
              .attr("y1", 4)
              .attr("y2", 6 + c * n)
              .attr("stroke", "#4b4560")
              .attr("stroke-dasharray", "2 3"),
              m
                .selectAll("line.zero")
                .data([0])
                .join("line")
                .attr("class", "zero")
                .attr("x1", p(0))
                .attr("x2", p(0))
                .attr("y1", 4)
                .attr("y2", 6 + c * n)
                .attr("stroke", "#9a92ae"));
            const h = m
              .selectAll("g.row")
              .data(i, (e) => e.name)
              .join((e) => {
                const t = e.append("g").attr("class", "row").style("cursor", "pointer");
                return (
                  t.append("rect").attr("class", "hit").attr("fill", "transparent"),
                  t.append("text").attr("class", "name").attr("dy", "0.35em").attr("text-anchor", "end").style("font", "14px var(--sans)"),
                  t.append("rect").attr("class", "bar").attr("rx", 2),
                  t.append("text").attr("class", "val").attr("dy", "0.35em").style("font", "12px var(--mono)").attr("fill", "#f3f0fa"),
                  t.append("text").attr("class", "src").attr("dy", "0.35em").style("font", "12px var(--sans)").attr("fill", "#9a92ae"),
                  t
                );
              });
            (h.attr("transform", (e, t) => `translate(0,${6 + t * n})`),
              h.select("rect.hit").attr("x", 0).attr("y", 0).attr("width", a).attr("height", n));
            const v = (e) => e.maps.some((e) => e.m.k === u.focus);
            (h
              .select("text.name")
              .attr("x", o - 10)
              .attr("y", 12.5)
              .attr("fill", (e) => (v(e) ? "#f3f0fa" : "#c0b9d0"))
              .style("font-weight", (e) => (v(e) ? 600 : 400))
              .text((e) => ia(e.name, Math.floor((o - 14) / 7))),
              h
                .select("rect.bar")
                .attr("x", (e) => (null == e.d ? p(0) : Math.min(p(0), p(e.d))))
                .attr("width", (e) => (null == e.d ? 0 : Math.max(0 === e.d ? 0 : 2, Math.abs(p(e.d) - p(0)))))
                .attr("y", 5)
                .attr("height", 15)
                .attr("fill", (e) => {
                  if (null == e.d || 0 === e.d) return "#4b4560";
                  const t = AtlasLib.mapColor(e.d, f);
                  return t ? AtlasLib.css(t) : "#4a5563";
                }),
              h
                .select("text.val")
                .attr("x", a - r + 10)
                .attr("y", 12.5)
                .text((e) => (e.best ? Jt(e.m, e.v) : "…")),
              h
                .select("text.src")
                .attr("x", a - r + 72)
                .attr("y", 12.5)
                .text((e) => (e.best && e.d ? ia(e.m.short, Math.floor((r - 76) / 6.2)) : "")),
              h
                .on("mousemove", (e, t) => K(Zt(t), e))
                .on("mouseleave", Y)
                .on("click", (e, t) => {
                  t.best && It(t.m.k, !0);
                }));
            const g = m
                .selectAll("g.axis")
                .data([0])
                .join("g")
                .attr("class", "axis")
                .attr("transform", `translate(0,${6 + c * n + 4})`),
              y = [-1, -f, 0, f, 1];
            (g
              .selectAll("text.t")
              .data(y)
              .join("text")
              .attr("class", "t")
              .attr("x", (e) => p(e))
              .attr("y", 10)
              .attr("text-anchor", "middle")
              .style("font", "11px var(--mono)")
              .attr("fill", "#9a92ae")
              .text((e) =>
                0 === e ? "0" : 1 === Math.abs(e) ? (e < 0 ? "−1" : "+1") : (e < 0 ? "−" : "+") + Math.round(100 * Math.abs(e)) + "%",
              ),
              g
                .selectAll("text.cap")
                .data([0])
                .join("text")
                .attr("class", "cap")
                .attr("x", (p(-1) + p(1)) / 2)
                .attr("y", 24)
                .attr("text-anchor", "middle")
                .style("font", "11px var(--sans)")
                .attr("fill", "#9a92ae")
                .text("share of the map's 99.5th-percentile |value| (bars clip at ±1)"),
              g
                .selectAll("text.left")
                .data([0])
                .join("text")
                .attr("class", "left")
                .attr("x", 0)
                .attr("y", 40)
                .style("font", "11px var(--sans)")
                .attr("fill", "#9a92ae")
                .text(l.length ? ia(`Not in a row: ${l.join(", ")}`, Math.floor(a / 5.6)) : ""));
          })()
        : "radar" === u.plot
          ? (function () {
              const t = ea(),
                a = e("#radar");
              a.innerHTML = "";
              const n = Xt(t)
                .rows.filter((e) => e.best)
                .map((e) => ({ ...e, d: e.d ?? 0 }));
              if (
                ((e("#barstitle").textContent =
                  `${n.length} conditions at this point, each the strongest of its maps · inner −, middle ring 0, outer +`),
                n.length < 3)
              )
                return void (a.textContent = "A radar needs at least three conditions.");
              const o = Math.max(320, a.clientWidth || 480),
                r = 0.28 * o,
                s = o / 2,
                i = r + 70,
                l = d3
                  .select(a)
                  .append("svg")
                  .attr("width", o)
                  .attr("height", 2 * r + 140),
                c = (e) => (2 * Math.PI * e) / n.length - Math.PI / 2,
                d = (e, t) => [s + t * Math.cos(c(e)), i + t * Math.sin(c(e))],
                u = (e) => (r * (sa(e) + 1)) / 2;
              for (const [e, t] of [
                [-0.5, "2 3"],
                [0, null],
                [0.5, "2 3"],
                [1, null],
              ])
                l.append("circle")
                  .attr("cx", s)
                  .attr("cy", i)
                  .attr("r", u(e))
                  .attr("fill", "none")
                  .attr("stroke", 0 === e ? "#9a92ae" : "#4b4560")
                  .attr("stroke-dasharray", t);
              (n.forEach((e, t) => {
                const [a, n] = d(t, r),
                  [u, p] = d(t, r + 10),
                  m = Math.cos(c(t));
                (l.append("line").attr("x1", s).attr("y1", i).attr("x2", a).attr("y2", n).attr("stroke", "#2e2a3a"),
                  l
                    .append("text")
                    .attr("x", u)
                    .attr("y", p)
                    .attr("dy", "0.35em")
                    .attr("text-anchor", Math.abs(m) < 0.2 ? "middle" : m > 0 ? "start" : "end")
                    .style("font", "12px var(--sans)")
                    .attr("fill", "#c0b9d0")
                    .text(ia(e.label, Math.max(10, Math.floor((o / 2 - r - 14) / 6)))));
              }),
                l
                  .append("polygon")
                  .attr("points", n.map((e, t) => d(t, u(e.d)).join(",")).join(" "))
                  .attr("fill", "#f3f0fa")
                  .attr("fill-opacity", 0.12)
                  .attr("stroke", "#f3f0fa")
                  .attr("stroke-width", 1.5),
                la(
                  l
                    .selectAll("circle.v")
                    .data(n)
                    .join("circle")
                    .attr("class", "v")
                    .attr("r", 5)
                    .attr("cx", (e, t) => d(t, u(e.d))[0])
                    .attr("cy", (e, t) => d(t, u(e.d))[1])
                    .attr("fill", (e) => ra(e.d)),
                ));
            })()
          : (async function () {
              const t = ea(),
                a = e("#hilbert"),
                n = ++da;
              if (
                ((e("#axisends").hidden = "axis" !== u.order),
                (e("#barstitle").textContent = `${t.length} compared maps at this point, as a profile over ordered labels`),
                !t.length)
              )
                return void (a.innerHTML = "");
              const o = new URLSearchParams({ mode: u.order, from: e("#axisfrom").value, to: e("#axisto").value });
              t.forEach((e) => {
                (o.append("ids", e.nv_image), o.append("disorder", e.disease || ""));
              });
              let r = ca.get(o.toString());
              if (!r) {
                e("#ordernote").textContent = "Ordering…";
                try {
                  r = await Q("/api/order?" + o);
                } catch (t) {
                  return void (n === da && (e("#ordernote").textContent = t.message));
                }
                ca.set(o.toString(), r);
              }
              if (n !== da || "hilbert" !== u.plot) return;
              e("#ordernote").textContent = "axis" === u.order ? `${e("#axisfrom").value} → ${e("#axisto").value}` : "";
              const s = oa(t),
                i = r.order.map((e) => ({ ...s[e], note: r.note[e] })),
                l = Math.max(26, Math.floor(((a.clientWidth || 480) - 70) / i.length)),
                c = 70 + l * i.length,
                d = 250,
                p = (e) => 46 + l * (e + 0.5),
                m = d3
                  .scaleLinear()
                  .domain([-1, 1])
                  .range([d - 10, 10]);
              a.innerHTML = "";
              const f = d3
                .select(a)
                .append("svg")
                .attr("width", c)
                .attr("height", d + 190);
              for (const e of [-1, -u.thr, 0, u.thr, 1])
                (f
                  .append("line")
                  .attr("x1", 40)
                  .attr("x2", c - 8)
                  .attr("y1", m(e))
                  .attr("y2", m(e))
                  .attr("stroke", 0 === e ? "#9a92ae" : "#4b4560")
                  .attr("stroke-dasharray", 0 === e ? null : "2 3"),
                  f
                    .append("text")
                    .attr("x", 36)
                    .attr("y", m(e))
                    .attr("dy", "0.35em")
                    .attr("text-anchor", "end")
                    .style("font", "11px var(--mono)")
                    .attr("fill", "#9a92ae")
                    .text(`${Math.round(100 * e)}%`));
              (f
                .append("path")
                .attr("fill", "none")
                .attr("stroke", "#f3f0fa")
                .attr("stroke-width", 1.5)
                .attr(
                  "d",
                  d3
                    .line()
                    .x((e, t) => p(t))
                    .y((e) => m(sa(e.d)))
                    .curve(d3.curveMonotoneX)(i),
                ),
                i.forEach((e, t) =>
                  f
                    .append("line")
                    .attr("x1", p(t))
                    .attr("x2", p(t))
                    .attr("y1", m(0))
                    .attr("y2", m(sa(e.d)))
                    .attr("stroke", ra(e.d))
                    .attr("stroke-width", 3),
                ),
                la(
                  f
                    .selectAll("circle.v")
                    .data(i)
                    .join("circle")
                    .attr("class", "v")
                    .attr("r", 4.5)
                    .attr("cx", (e, t) => p(t))
                    .attr("cy", (e) => m(sa(e.d)))
                    .attr("fill", (e) => ra(e.d)),
                ),
                f
                  .selectAll("text.l")
                  .data(i)
                  .join("text")
                  .attr("class", "l")
                  .attr("transform", (e, t) => `translate(${p(t)},${d + 4}) rotate(55)`)
                  .style("font", "12px var(--sans)")
                  .attr("fill", "#c0b9d0")
                  .text((e) => ia(e.label + ("category" === u.order ? ` · ${e.note}` : ""), 34)));
            })());
  }
  const oa = (e) =>
      e.map((t) => {
        const a = re(t.k, u.cursor);
        return { m: t, v: a, d: null == a ? 0 : a / t.scale, label: ta(t, e) };
      }),
    ra = (e) => {
      const t = AtlasLib.mapColor(e, u.thr);
      return t ? AtlasLib.css(t) : "#9a92ae";
    },
    sa = (e) => Math.max(-1, Math.min(1, e)),
    ia = (e, t) => (e.length > t ? e.slice(0, t - 1) + "…" : e),
    la = (e) =>
      e
        .style("cursor", "pointer")
        .on("mousemove", (e, t) =>
          K(
            `<b>${a(t.label)}</b><br>${a(t.m.title)}<br><span class="mono">${a(ne(t.m, t.v))} · ${Math.round(100 * t.d)}% of its 99.5th pct</span>`,
            e,
          ),
        )
        .on("mouseleave", Y)
        .on("click", (e, t) => It(t.m.k, !0));
  const ca = new Map();
  let da = 0;
  async function ua(e, t) {
    const a = x.maps[u.focus],
      n = H.findIndex((e) => "disorder" === e.kind && e.key === t);
    if (n >= 0 && a?.disease === t) {
      H = H.map((t, a) => (a === n ? { ...t, map: e } : t));
      const t = await le(H[n]);
      return (await pe(), It(t.k, !1));
    }
    return It((await le({ kind: "map", key: e })).k, !1);
  }
  async function pa(e) {
    (u.ownSet.includes(e) || u.ownSet.push(e), d.set("ownSet", u.ownSet), await le({ kind: "map", key: e }), aa());
  }
  const ma = (e) => {
    const t = ze?.meta[e.id];
    return t?.short ? r(t.short, t.leader) : e.name || "";
  };
  async function fa(t, n) {
    const o = (O.behavior || []).some((e) => e.label === t) && !(O.disorder || []).some((e) => e.label === t) ? "behavior" : "disorder",
      r = await Q("/api/maps?" + new URLSearchParams({ [o]: t, limit: 1e3 }));
    ((r.maps = r.maps.filter((e) => F(e.id))),
      (r.total = Math.min(r.total, r.maps.length) || r.maps.length),
      (e("#swapm").innerHTML =
        `<option value="">${r.total} maps${r.total > 1e3 ? " (first 1000)" : ""}…</option>` +
        r.maps
          .map(
            (e) =>
              `<option value="${e.id}"${e.id === n ? " selected" : ""}>${e.year || ""} · ${a(ia(ma(e), 60))} · ${a(ia(e.paper_title || e.collection || "", 60))}</option>`,
          )
          .join("")));
  }
  const ha = ["#ff7d92", "#5fd394", "#ff9a63", "#6fb0ff", "#b79dff", "#e28bff"],
    va = (e) => (ze ? ha[Ee("cats").indexOf(e)] : null) || "#9a92ae";
  function ga(o, r, i) {
    if (((o.hidden = !ze), !ze)) return;
    const l = e(".pickq", o),
      c = e(".pickcats", o),
      d = e(".picklist", o),
      u = (function () {
        const e = ze.map_order,
          t = Ee("cats"),
          o = Ee("dis"),
          r =
            `<button type="button" data-cat="" aria-pressed="true">All <span class="n">${e.length}</span></button>` +
            t
              .map(
                (t) =>
                  `<button type="button" data-cat="${a(t)}" aria-pressed="false"><i class="cdot" style="--c:${va(t)}"></i>${a(t)} <span class="n">${e.filter((e) => ye(e) === t).length}</span></button>`,
              )
              .join(""),
          i = (o) => {
            const r = e
              .filter((e) => be(e) === o)
              .sort((a, n) => t.indexOf(ye(a)) - t.indexOf(ye(n)) || we(a) - we(n) || e.indexOf(a) - e.indexOf(n));
            return (
              `<div class="pickblock"><h3>${a(o)}</h3>` +
              r
                .map((e) => {
                  const t = ge(e),
                    r = [t.short, t.title, t.leader, n(t.leader || ""), o, ye(e)].join(" ").toLowerCase();
                  return `<button type="button" class="pick" data-id="${e}" data-cat="${a(ye(e))}" data-hay="${a(r)}" title="${a(`${t.title || t.short} · ${ye(e)}`)}"><i class="cdot" style="--c:${va(ye(e))}"></i><span>${s(t.short, t.leader)}</span></button>`;
                })
                .join("") +
              "</div>"
            );
          },
          l = (e, t) => {
            const a = o.filter((e) => xe(e) === t);
            return a.length ? `<h2 class="picksec">${e}</h2><div class="pickcols">${a.map(i).join("")}</div>` : "";
          };
        return {
          cats: r,
          list: l("Disorders", "disorder") + l("Behaviors and symptoms", "behavior") + '<p class="picknone" hidden>No map matches. <button type="button" class="tclear" data-pickreset>Show all maps</button></p>',
        };
      })();
    let p = null;
    ((l.placeholder = `Search ${ze.map_order.length} maps: condition, group, method…`), (c.innerHTML = u.cats), (d.innerHTML = u.list));
    const m = () => {
        const a = l.value.toLowerCase().split(/\s+/).filter(Boolean);
        let n = !1;
        (t(".pickblock", d).forEach((e) => {
          let o = 0;
          (t(".pick", e).forEach((e) => {
            const t = (!p || e.dataset.cat === p) && a.every((t) => e.dataset.hay.includes(t));
            ((e.hidden = !t), (o += t));
          }),
            (e.hidden = !o),
            (n ||= o > 0));
        }),
          t(".picksec", d).forEach((e) => {
            e.hidden = e.nextElementSibling.hidden = !t(".pickblock:not([hidden])", e.nextElementSibling).length;
          }),
          (e(".picknone", d).hidden = n),
          d.classList.toggle("is-few", t(".pickblock:not([hidden])", d).length < 4),
          t("[data-cat]", c).forEach((e) => {
            const n = e.dataset.cat;
            e.querySelector(".n").textContent = t(".pick", d).filter((e) => (!n || e.dataset.cat === n) && a.every((t) => e.dataset.hay.includes(t))).length;
          }));
      },
      f = (e) => {
        ((o.open = !1), o.querySelector("summary").focus({ preventScroll: !0 }), i(e));
      };
    // On a phone the list is a full-screen sheet. It has to leave the page's stacking order, or the pinned brain and tabs cover it.
    const sheet = e(".pickmenu", o);
    (o.addEventListener("toggle", () => {
      if (sheet && sheet.showPopover) {
        if (o.open && matchMedia("(max-width: 999px)").matches) ((sheet.popover = "manual"), sheet.showPopover());
        else if (sheet.popover) (sheet.matches(":popover-open") && sheet.hidePopover(), sheet.removeAttribute("popover"));
        document.documentElement.classList.toggle("has-sheet", !!document.querySelector(".pickmenu:popover-open"));
      }
      if (!o.open) return;
      const a = r();
      (t(".pick", d).forEach((e) => e.setAttribute("aria-current", String(+e.dataset.id === a))),
        (l.value = ""),
        m(),
        l.focus({ preventScroll: !0 }));
      const n = e('.pick[aria-current="true"]', d);
      d.scrollTop = n ? n.offsetTop - d.clientHeight / 2 : 0;
    }),
      l.addEventListener("input", m),
      c.addEventListener("click", (e) => {
        const a = e.target.closest("[data-cat]");
        a && ((p = a.dataset.cat || null), t("button", c).forEach((e) => e.setAttribute("aria-pressed", String(e === a))), m());
      }),
      e(".pickclose", o)?.addEventListener("click", () => ((o.open = !1), o.querySelector("summary").focus())),
      d.addEventListener("click", (e) => {
        if (e.target.closest("[data-pickreset]")) return ((l.value = ""), c.firstElementChild.click(), l.focus());
        const t = e.target.closest(".pick");
        t && f(+t.dataset.id);
      }),
      o.addEventListener("keydown", (a) => {
        if (!o.open) return;
        if ("Escape" === a.key) return ((o.open = !1), void e("summary", o).focus());
        const n = t(".pick", d).filter((e) => !e.closest("[hidden]")),
          r = n.indexOf(document.activeElement);
        if ("Enter" === a.key && a.target === l) (a.preventDefault(), n[0] && f(+n[0].dataset.id));
        else if ("ArrowDown" === a.key || "ArrowUp" === a.key) {
          a.preventDefault();
          const e = "ArrowDown" === a.key ? Math.min(n.length - 1, r + 1) : r - 1;
          ((e < 0 ? l : n[e])?.focus({ preventScroll: !0 }), e >= 0 && n[e].scrollIntoView({ block: "nearest" }));
        }
      }));
  }
  const ya = { ids: [], k: [null, null] };
  function ba() {
    const e = ze.map_order,
      t = Ee("cats");
    for (const a of Ee("dis")) {
      const n = e
          .filter((e) => be(e) === a)
          .sort((a, n) => t.indexOf(ye(a)) - t.indexOf(ye(n)) || we(a) - we(n) || e.indexOf(a) - e.indexOf(n)),
        o = n.find((e) => ge(e).leader !== ge(n[0]).leader);
      if (o) return [n[0], o];
    }
    return e.slice(0, 2);
  }
  function wa(t) {
    const n = ya.ids[t],
      o = ya.k[t],
      r = null == o ? null : x.maps[o],
      i = ge(n),
      l = e(`.yhead[data-side="${t}"]`),
      c = e(`.yview[data-side="${t}"] .load`);
    (e(`.yview[data-side="${t}"]`).classList.toggle("prop", D(n)),
      (e(".ykick", l).textContent = `${t ? "Right" : "Left"} · ${be(n)} · ${ye(n)}`),
      (e(".ytitle", l).innerHTML = s(i.short || `Map ${n}`, i.leader)),
      (e(".ytitle", l).title = i.title || ""),
      (e(".ycite", l).innerHTML = r
        ? `${a(r.cite)}${r.journal ? ` · ${a(r.journal)}` : ""}` +
          (r.doi ? ` · <a href="${se(a(r.doi))}" target="_blank" rel="noopener">Paper</a>` : "") +
          ` · <a href="#" data-explore="${n}">Open in Map detail</a>` +
          (C[o] ? "<br>The signal sits deep in the brain. Choose Glass above to see it." : "")
        : ""),
      (c.textContent = T ? "Loading map…" : "The 3D brain needs WebGL, which is off in this browser."),
      (c.hidden = !(!r || !T)));
  }
  function xa(t, a) {
    return (
      (ya.ids[t] = a),
      (ya.k[t] = null),
      d.set("yoke", ya.ids),
      wa(t),
      Nt(),
      le({ kind: "map", key: a })
        .then((e) => {
          ya.ids[t] === a && ((ya.k[t] = e.k), wa(t), Tt(e.k), Ue(), Nt());
        })
        .catch((n) => {
          ya.ids[t] === a && (e(`.yview[data-side="${t}"] .load`).textContent = n.message);
        })
    );
  }
  function Ea(e, t) {
    ((ya.ids = [e, t]), (ya.k = [null, null]), ja("yoked"));
  }
  function ka() {
    ([0, 1].forEach((t) =>
      ga(
        e(`.yhead[data-side="${t}"] .ypick`),
        () => ya.ids[t],
        (e) => xa(t, e),
      ),
    ),
      e("#yswap").addEventListener("click", () => {
        (ya.ids.reverse(), ya.k.reverse(), d.set("yoke", ya.ids), wa(0), wa(1), Nt());
      }),
      e(".yheads").addEventListener("click", (e) => {
        const t = e.target.closest("[data-explore]");
        t && (e.preventDefault(), De(+t.dataset.explore).catch((e) => X(e.message)));
      }),
      We("#ypreset", "view", u.yview),
      e("#ypreset").addEventListener("click", (e) => {
        const t = e.target.closest("button");
        var a;
        t && ((a = t.dataset.view), (u.yview = a), We("#ypreset", "view", a), T && T.applyYokeView());
      }));
  }
  let Ma = 0,
    $a = 0;
  function Sa(e, t, a, { max: n, tip: o, click: r, pick: s, blocks: i }) {
    e.innerHTML = "";
    const l = t.length;
    if (!l) return;
    // room for the row and column names; a phone gets short ones, so the matrix itself keeps most of the width
    const small = e.clientWidth < 620,
      c = small ? 104 : 250,
      d = small ? 84 : 170,
      u = Math.max(240, e.clientWidth - c - 16),
      p = Math.min(u, Math.max(240, 0.8 * innerHeight - d, 10.5 * l), 30 * l),
      m = p / l,
      f = d3
        .scaleLinear()
        .domain([0, n / 2, n])
        .range(["#2b2736", "#8a3b2a", "#ffd27a"])
        .clamp(!0),
      h = d3
        .select(e)
        .append("svg")
        .attr("width", c + p + 16)
        .attr("height", d + p + 30),
      v = "hm" + Math.random().toString(36).slice(2, 8),
      g = h.append("defs"),
      y = (e, t, a, n, o) =>
        g
          .append("clipPath")
          .attr("id", v + e)
          .append("rect")
          .attr("x", t)
          .attr("y", a)
          .attr("width", n)
          .attr("height", o);
    (y("c", c, d, p, p), y("r", 0, d, c, p), y("t", c - 4, 0, p + 20, d));
    const b = h.append("g").attr("clip-path", `url(#${v}c)`).append("g"),
      w = [];
    for (let e = 0; e < l; e++) for (let t = 0; t < l; t++) w.push({ i: e, k: t, v: a[e][t] });
    b.selectAll("rect.c")
      .data(w)
      .join("rect")
      .attr("class", "c")
      .attr("x", (e) => e.k + 0.05)
      .attr("y", (e) => e.i + 0.05)
      .attr("width", 0.9)
      .attr("height", 0.9)
      .attr("rx", 0.12)
      .attr("fill", (e) => (null == e.v ? "none" : f(e.v)))
      .attr("stroke", (e) => (null == e.v ? "#2e2a3a" : "none"))
      .attr("vector-effect", "non-scaling-stroke");
    const x = b.append("g").style("display", "none");
    if (
      (x
        .selectAll("text")
        .data(w.filter((e) => null != e.v))
        .join("text")
        .attr("x", (e) => e.k + 0.5)
        .attr("y", (e) => e.i + 0.5)
        .attr("dy", "0.35em")
        .attr("text-anchor", "middle")
        .style("font", "0.3px var(--mono)")
        .attr("fill", (e) => inkOn(f(e.v)))
        .text((e) => e.v.toFixed(2).replace(/^0/, "")),
      i)
    )
      for (let e = 1; e < l; e++)
        i[e] !== i[e - 1] &&
          (b
            .append("line")
            .attr("x1", 0)
            .attr("x2", l)
            .attr("y1", e)
            .attr("y2", e)
            .attr("stroke", "#f3f0fa")
            .attr("stroke-width", 1.2)
            .attr("vector-effect", "non-scaling-stroke"),
          b
            .append("line")
            .attr("y1", 0)
            .attr("y2", l)
            .attr("x1", e)
            .attr("x2", e)
            .attr("stroke", "#f3f0fa")
            .attr("stroke-width", 1.2)
            .attr("vector-effect", "non-scaling-stroke"));
    const E = b
        .append("rect")
        .attr("x", 0)
        .attr("width", l)
        .attr("height", 1)
        .attr("fill", "none")
        .attr("stroke", "#f3f0fa")
        .attr("vector-effect", "non-scaling-stroke")
        .style("display", "none"),
      k = b
        .append("rect")
        .attr("y", 0)
        .attr("width", 1)
        .attr("height", l)
        .attr("fill", "none")
        .attr("stroke", "#f3f0fa")
        .attr("vector-effect", "non-scaling-stroke")
        .style("display", "none"),
      M = h
        .append("g")
        .attr("clip-path", `url(#${v}r)`)
        .selectAll("text")
        .data(t)
        .join("text")
        .attr("class", "hlabel")
        .attr("x", c - 8)
        .attr("dy", "0.35em")
        .attr("text-anchor", "end")
        .text((e) => ia(e, small ? 15 : 38)),
      $ = h
        .append("g")
        .attr("clip-path", `url(#${v}t)`)
        .selectAll("text")
        .data(t)
        .join("text")
        .attr("class", "hlabel")
        .text((e) => ia(e, small ? 13 : 32));
    (s &&
      (M.style("cursor", "pointer").on("click", (e, a) => s(t.indexOf(a))),
      $.style("cursor", "pointer").on("click", (e, a) => s(t.indexOf(a)))),
      M.append("title").text((e) => e),
      $.append("title").text((e) => e));
    let S = d3.zoomIdentity;
    const T = (e) => {
        S = e;
        const t = m * e.k,
          a = `${Math.min(12, Math.max(9, 0.75 * t))}px`;
        (b.attr("transform", `translate(${c + e.x},${d + e.y}) scale(${t})`),
          x.style("display", t >= 26 ? null : "none"),
          M.attr("y", (a, n) => d + e.y + (n + 0.5) * t)
            .style("display", t >= 8 ? null : "none")
            .style("font-size", a),
          $.attr("transform", (a, n) => `translate(${c + e.x + (n + 0.5) * t},${d - 8}) rotate(-50)`)
            .style("display", t >= 8 ? null : "none")
            .style("font-size", a));
      },
      A = h
        .append("g")
        .attr("transform", `translate(${c},${d})`)
        .append("rect")
        .attr("width", p)
        .attr("height", p)
        .attr("fill", "transparent")
        .style("cursor", "crosshair"),
      C = (e) => {
        const [t, a] = d3.pointer(e, A.node()),
          n = m * S.k,
          o = Math.floor((a - S.y) / n),
          r = Math.floor((t - S.x) / n);
        return o >= 0 && o < l && r >= 0 && r < l ? { i: o, k: r } : null;
      },
      L = () => {
        (E.style("display", "none"), k.style("display", "none"), M.classed("on", !1), $.classed("on", !1), Y());
      },
      H = d3
        .zoom()
        .scaleExtent([1, Math.max(1, 48 / m)])
        .extent([
          [0, 0],
          [p, p],
        ])
        .translateExtent([
          [0, 0],
          [p, p],
        ])
        .clickDistance(4)
        .on("zoom", (e) => {
          (T(e.transform), L());
        });
    (A.call(H)
      .on("dblclick.zoom", null)
      .on("dblclick", () => A.transition().duration(250).call(H.transform, d3.zoomIdentity))
      .on("mousemove", (e) => {
        const t = C(e);
        if (!t) return L();
        (E.attr("y", t.i).style("display", null),
          k.attr("x", t.k).style("display", null),
          M.classed("on", (e, a) => a === t.i),
          $.classed("on", (e, a) => a === t.k),
          K(o(t.i, t.k, a[t.i][t.k]), e));
      })
      .on("mouseleave", L)
      .on("click", (e) => {
        const t = C(e);
        t && r && r(t.i, t.k);
      }),
      T(d3.zoomIdentity),
      h
        .append("text")
        .attr("x", c)
        .attr("y", d + p + 20)
        .style("font", "11px var(--mono)")
        .attr("fill", "#9a92ae")
        .text(
          `|r|: dark 0 → bright ≥ ${n.toFixed(2)} · empty = no pairs · scroll to zoom, drag to pan, double-click to reset${r ? ", click a cell" : ""}`,
        ));
  }
  const Ta = (e) => {
      if (!e.length) return null;
      const t = [...e].sort((e, t) => e - t),
        a = t.length >> 1;
      return t.length % 2 ? t[a] : (t[a - 1] + t[a]) / 2;
    },
    Aa = (e) => (null == e ? "—" : e.toFixed(2)),
    Ca = (e) => `${e} pair${1 === e ? "" : "s"}`;
  let La = !1;
  async function Ha() {
    if (La || !ze) return;
    ((La = !0),
      (e("#mheat").textContent = "Loading the map comparisons…"),
      (async function () {
        const t = await Q("/api/audit");
        ((e("#disputes").innerHTML = t.disputes
          .map(
            (e) =>
              `<p><b>${a(e.title)}.</b> ${a(e.summary)}</p>${e.claims.map((e) => `<p><b>${a(e.side)}.</b> ${a(e.text)} ${a(e.cite)} <a href="${se(a(e.doi))}" target="_blank" rel="noopener">doi:${a(e.doi)}</a></p>`).join("")}<p>${a(e.not_tested_here)}</p>`,
          )
          .join("")));
      })().catch((t) => {
        e("#disputes").textContent = t.message;
      }));
    const t = ze.leaders.flatMap((e) => e.maps).filter(F),
      o = t.map((e) => ({ id: e, ...ze.meta[e] })),
      i = new URLSearchParams();
    t.forEach((e) => i.append("card", `map:${e}`));
    const l = (await Q("/api/correlation?" + i)).corr,
      c = l.map((e) => e.map((e) => (null == e ? null : Math.abs(e)))),
      u = (e) => e.disorder || e.dimension || "",
      p = (e) => r(e.short, e.leader),
      m = c.flatMap((e, t) => e.filter((e, a) => null != e && t !== a)),
      f = Math.max(0.2, m.sort((e, t) => e - t)[Math.floor(0.95 * m.length)] || 0.2),
      h = new Set(d.get("msHide", [])),
      v = () => {
        const t = o.map((e, t) => (h.has(e.leader) ? -1 : t)).filter((e) => e >= 0);
        Sa(
          e("#mheat"),
          t.map((e) => p(o[e])),
          t.map((e) => t.map((t) => (e === t ? null : c[e][t]))),
          {
            max: f,
            blocks: t.map((e) => o[e].leader),
            tip: (e, n) => {
              const r = t[e],
                s = t[n];
              return r === s
                ? a(p(o[r]))
                : `<b>${a(p(o[r]))}</b><br>× <b>${a(p(o[s]))}</b><br><span class="mono">r = ${null == l[r][s] ? "n/a: too little overlap" : AtlasLib.fmt(l[r][s])}</span>`;
            },
            click: (n, r) =>
              ((t, n) => {
                const r = o[t],
                  s = o[n],
                  i = l[t][n];
                e("#mpick").innerHTML =
                  `<span class="tlabel">Selected pair</span><p><b>${a(p(r))}</b><br>× <b>${a(p(s))}</b></p><p class="mono">${t === n ? "same map" : `r = ${null == i ? "n/a: too little overlap" : AtlasLib.fmt(i)}`}</p><div class="seg">${t === n ? "" : `<button type="button" data-yoke="${r.id},${s.id}">Compare in Yoked</button>`}<button type="button" data-open="${r.id}">Open first</button><button type="button" data-open="${s.id}">Open second</button><button type="button" data-fav2="${r.id},${s.id}">Add both to Favorites</button></div>`;
              })(t[n], t[r]),
            pick: (e) => De(o[t[e]].id).catch((e) => X(e.message)),
          },
        );
      },
      g = [...new Set(o.map((e) => e.leader))];
    ((e("#mgroups").innerHTML = g
      .map((e) => `<button type="button" data-g="${a(e)}" aria-pressed="${!h.has(e)}">${a(n(e))}</button>`)
      .join("")),
      (e("#mgroups").onclick = (e) => {
        const t = e.target.closest("[data-g]");
        if (!t) return;
        const a = t.dataset.g;
        (h.has(a) ? h.delete(a) : h.add(a), t.setAttribute("aria-pressed", String(!h.has(a))), d.set("msHide", [...h]), v());
      }),
      (e("#mpick").onclick = (e) => {
        const t = e.target.closest("[data-open]"),
          a = e.target.closest("[data-fav2]"),
          n = e.target.closest("[data-yoke]");
        (n && Ea(...n.dataset.yoke.split(",").map(Number)),
          t && De(+t.dataset.open).catch((e) => X(e.message)),
          a && (a.dataset.fav2.split(",").forEach((e) => Ce(+e)), (a.textContent = "Added to Favorites")));
      }),
      v());
    let y = e("#mheat").clientWidth;
    new ResizeObserver(() => {
      const t = e("#mheat").clientWidth;
      Math.abs(t - y) > 30 && ((y = t), v());
    }).observe(e("#mheat"));
    const b = ze.leaders.filter((e) => e.maps.length).map((e) => e.name),
      w = (e) => o.map((t, a) => (t.leader === e ? a : -1)).filter((e) => e >= 0),
      x = [],
      E = b.map((e) => {
        const t = w(e),
          a = [],
          n = [];
        return (
          t.forEach((r, s) => {
            (t.slice(s + 1).forEach((e) => {
              null != c[r][e] && u(o[r]) !== u(o[e]) && a.push(c[r][e]);
            }),
              o.forEach((t, a) => {
                t.leader !== e && null != c[r][a] && n.push(c[r][a]);
              }));
          }),
          { g: e, n: t.length, labels: new Set(t.map((e) => u(o[e]))).size, cross: a, others: n }
        );
      });
    (o.forEach((e, t) =>
      o.forEach((a, n) => {
        n > t && e.leader !== a.leader && null != c[t][n] && x.push(c[t][n]);
      }),
    ),
      (e("#within").innerHTML =
        "<tr><th>Group</th><th>Maps</th><th>Diseases</th><th>Own maps, different diseases: median |r|</th><th>To other groups' maps: median |r|</th><th>Difference</th></tr>" +
        E.map((e) => {
          const t = Ta(e.cross),
            n = Ta(e.others),
            o = null == t || null == n ? null : t - n;
          return `<tr><td>${a(e.g)}</td><td class="mono">${e.n}</td><td class="mono">${e.labels}</td>\n          <td class="mono">${null == t ? "— (needs two diseases)" : `${Aa(t)} (${Ca(e.cross.length)})`}</td>\n          <td class="mono">${Aa(n)} (${Ca(e.others.length)})</td>\n          <td class="mono">${null == o ? "—" : (o > 0 ? "+" : "−") + Math.abs(o).toFixed(2)}</td></tr>`;
        }).join("")));
    const k = d3
        .scaleLinear()
        .domain([0, f / 2, f])
        .range(["#2b2736", "#8a3b2a", "#ffd27a"])
        .clamp(!0),
      M = new Map();
    o.forEach((e, t) => {
      const a = u(e);
      a && (M.has(a) || M.set(a, []), M.get(a).push(t));
    });
    const $ = [...Ee("dis").filter((e) => M.has(e)), ...[...M.keys()].filter((e) => !Ee("dis").includes(e))].filter(
      (e) => new Set(M.get(e).map((e) => o[e].leader)).size > 1,
    );
    ((e("#competing").innerHTML =
      $.map((e) => {
        const t = M.get(e),
          n = t.length,
          r = new Set(t.map((e) => o[e].leader)).size,
          i = (e) => e > 0 && o[t[e]].leader !== o[t[e - 1]].leader;
        let c =
          `<div class="cpanel"><h3>${a(e)} <span class="n">${n} maps · ${r} groups</span></h3><div class="cmwrap"><div class="cm" style="--n:${n}"><span class="cmc"></span>` +
          t.map((e, t) => `<span class="cmc cmh${i(t) ? " gs" : ""}" title="${a(p(o[e]))}">${t + 1}</span>`).join("");
        return (
          t.forEach((e, n) => {
            ((c += `<button type="button" class="cmname${i(n) ? " gt" : ""}" data-open="${o[e].id}" title="${a(p(o[e]))}: open in the Explorer"><span class="num">${n + 1}</span><span class="nm">${s(o[e].short, o[e].leader)}</span></button>`),
              t.forEach((t, a) => {
                const o = `cmc${i(n) ? " gt" : ""}${i(a) ? " gs" : ""}`;
                if (e === t) return void (c += `<span class="${o} self"></span>`);
                const r = l[e][t];
                c +=
                  null == r
                    ? `<span class="${o} na" data-i="${e}" data-k="${t}">n/a</span>`
                    : `<button type="button" class="${o} cell" data-i="${e}" data-k="${t}" style="background:${k(Math.abs(r))};color:${inkOn(k(Math.abs(r)))}">${((e) => (null == e ? "" : (e > 0 ? "+" : e < 0 ? "−" : "") + Math.abs(e).toFixed(2).replace(/^0/, "")))(r)}</button>`;
              }));
          }),
          c + "</div></div></div>"
        );
      }).join("") || '<p class="fnote">No two groups mapped the same disease yet.</p>'),
      (e("#cnote").innerHTML =
        `Each grid is one disease or dimension that two or more groups mapped; lines split the groups, so the cells off the diagonal blocks are competing groups. A cell is r for that pair, colored by |r| (dark 0 → bright ≥ ${f.toFixed(2)}); n/a means too little overlap. Click a cell to see both maps side by side in Yoked, a name to open it in the Explorer. All different-group pairs, any disease: median |r| <span class="mono">${Aa(Ta(x))}</span> (${Ca(x.length)}).`));
    const S = e("#competing");
    ((S.onclick = (e) => {
      const t = e.target.closest(".cell"),
        a = e.target.closest("[data-open]");
      t ? Ea(o[+t.dataset.i].id, o[+t.dataset.k].id) : a && De(+a.dataset.open).catch((e) => X(e.message));
    }),
      (S.onmouseover = (e) => {
        const t = e.target.closest(".cell, .na");
        if (!t) return Y();
        const n = +t.dataset.i,
          r = +t.dataset.k,
          s = l[n][r];
        K(
          `<b>${a(p(o[n]))}</b><br>× <b>${a(p(o[r]))}</b><br><span class="mono">${null == s ? "n/a: too little overlap" : `r = ${AtlasLib.fmt(s)}`}</span>` +
            (o[n].leader === o[r].leader ? '<br><span style="color:var(--ink-3)">Same group</span>' : "") +
            (null == s ? "" : '<br><span style="color:var(--ink-3)">Click to compare them in Yoked</span>'),
          e,
        );
      }),
      (S.onmouseleave = Y));
    const T = ze.leaders.map((e) => e.name),
      A = T.map((e) =>
        T.map((t) => {
          const a = [];
          return (
            w(e).forEach((n) =>
              w(t).forEach((o) => {
                n !== o && (e !== t || o > n) && null != c[n][o] && a.push(c[n][o]);
              }),
            ),
            Ta(a)
          );
        }),
      );
    Sa(e("#gheat"), T, A, {
      max: f,
      tip: (e, t, n) =>
        `<b>${a(T[e])}</b> × <b>${a(T[t])}</b><br><span class="mono">${null == n ? "no pairs" : `median |r| ${Aa(n)}`}</span>`,
    });
    const C = ze.leaders.filter((e) => !e.maps.length);
    e("#gmissing").innerHTML =
      "<tr><th>Group</th><th>Approach</th><th>Why no map</th></tr>" +
      (C.map((e) => `<tr><td>${a(e.name)}</td><td>${a(e.approach || "")}</td><td>${a(e.gap || "Its map failed to build.")}</td></tr>`).join(
        "",
      ) || '<tr><td colspan="3">Every listed group has a map here.</td></tr>');
  }
  const Ra = ["maps", "explorer", "yoked", "favorites", "index", "metascience", "tms", "decimate", "ephys"],
    Pa = (e) => ("favorites" === e ? "maps" : e);
  let Oa = !1;
  const za = () => !!window.AtlasEphys?.ready;
  function ja(a) {
    (c || (a = "decimate"),
      "ephys" !== a || za() ? (Oa = !1) : ((Oa = !0), (a = "maps")),
      (Ra.includes(a) && ("yoked" !== a || ze)) || (a = c ? "maps" : "decimate"),
      "explorer" !== a && ft(),
      (u.tab = a),
      c && !Oa && d.set("tab", a),
      Ue(),
      t('#tabs [role="tab"]').forEach((e) => {
        const t = e.dataset.tab === a;
        (e.setAttribute("aria-selected", String(t)), (e.tabIndex = t ? 0 : -1), t && c && e.scrollIntoView({ block: "nearest", inline: "center" }));
      }),
      (document.body.dataset.tab = a),
      "decimate" === a
        ? (e(".brand .name").removeAttribute("role"), e(".brand .name").removeAttribute("aria-level"))
        : (e(".brand .name").setAttribute("role", "heading"), e(".brand .name").setAttribute("aria-level", "1")),
      (e("#toolsbtn").hidden = "metascience" === a || "index" === a || "ephys" === a || "decimate" === a),
      ["maps", "explorer", "yoked", "index", "metascience", "tms", "decimate", "ephys"].forEach((t) => {
        e("#tab-" + t).hidden = t !== Pa(a);
      }),
      (e(".hud .toolbar").hidden = "metascience" === a || "index" === a || "ephys" === a || "decimate" === a));
    const n = "favorites" === a;
    ((e("#who").closest(".tgroup").hidden = !(n || "maps" === a)),
      (e("#preset").closest(".tgroup").hidden = "explorer" === a || "yoked" === a || "tms" === a),
      (e("#thr").closest(".tgroup").hidden = "tms" === a),
      (e(".hud .toolbar .legend").hidden = "tms" === a),
      (e("#favdrop").hidden = !n || !ze),
      [e("#catmenu").closest("details"), e("#dismenu").closest("details"), e("#behmenu").closest("details")].forEach((e) => {
        e.hidden = n;
      }),
      (e("#cardsbtn").hidden = n || !!ze),
      n && ((e("#drawer").hidden = !0), e("#cardsbtn").setAttribute("aria-pressed", "false")),
      (n || "maps" === a) && He(),
      "metascience" === a &&
        Ha().catch((e) => {
          ((La = !1), X(e.message));
        }),
      "explorer" === a && (Ut(), na()),
      "yoked" === a &&
        (function () {
          if (ze) {
            if (ya.ids.length < 2) {
              const e = (e) => ze.map_order.includes(e),
                t = (d.get("yoke", []) || []).filter(e),
                a = ba();
              ya.ids = [t[0] ?? a[0], t[1] ?? (a[1] === t[0] ? a[0] : a[1])];
            }
            ya.ids.forEach((e, t) => {
              null == ya.k[t] && xa(t, e);
            });
          }
        })(),
      "ephys" === a && window.AtlasEphys.show(),
      "decimate" === a && window.AtlasDecimate && window.AtlasDecimate.show(),
      "tms" === a && window.AtlasTMS && window.AtlasTMS.show(),
      window.scrollTo(0, 0),
      Nt());
  }
  (document.addEventListener("atlas:ephys", () => {
    ((e('#tabs [data-tab="ephys"]').hidden = !1), Oa && ja("ephys"));
  }),
    (async function () {
      c && X("Loading brain data…");
      try {
        const [t, n, o, r, s] = await Promise.all(
          ["/api/viewer", "/api/stats", "/api/disorders", "/api/behaviors", "/api/featured"].map(Q),
        );
        if (
          ((Pe = s),
          (O = { disorder: o, behavior: r }),
          (E = t.grid.affine),
          (k = t.grid.shape),
          (M = AtlasLib.decodeSurface(
            ee(t.surf),
            { ...t.surface, layout: { ...t.surface.layout, vals: { offset: 0, bytes: 0, dtype: "int8", shape: [0, t.surface.nverts] } } },
            [],
          )),
          (S = ee(t.t1)),
          (u.cursor = AtlasLib.mm2vox([-4, 36, 20], E, k)),
          (u.cursorMM = AtlasLib.vox2mm(u.cursor, E)),
          n.curated)
        ) {
          ((ze = n),
            (ze.names = {}),
            (ze.leaderOf = {}),
            n.leaders.forEach((e) =>
              e.maps.forEach((t) => {
                ze.leaderOf[t] = e.name;
              }),
            ));
          const e = await Q("/api/maps?limit=1000");
          ((ze.meta = {}),
            e.maps.forEach((e) => {
              ((ze.names[e.id] = e.metadata?.manifest?.short || e.name),
                (ze.meta[e.id] = e.metadata?.manifest || { short: e.name, leader: "" }));
            }),
            (ze.allOrder = n.map_order.slice()),
            (ze.prop = new Set(e.maps.filter((e) => e.metadata?.manifest?.proprietary).map((e) => e.id))),
            N(),
            W());
        } else
          e("#stats").innerHTML =
            `<b>${n.maps_indexed.toLocaleString()}</b> maps · <b>${n.collections_indexed}</b> studies · built ${a(n.built)} · fsaverage5 surface · MNI152 2 mm`;
      } catch (err) {
        return void (X("The brain data didn’t load. Check your connection and try again."),
          e("#status").classList.add("is-error"),
          e("#status").append(Object.assign(document.createElement("button"), { type: "button", textContent: "Reload", onclick: () => location.reload() })),
          document.body.classList.add("no-data"),
          e(".brand .name").setAttribute("role", "heading"),
          e(".brand .name").setAttribute("aria-level", "1"),
          console.error(err));
      }
      (X(""),
        c &&
          (qe(),
          Re(),
          (function () {
            const [t, a, n] = k,
              o = [
                { key: "ax", name: "Axial", w: t, h: a, axis: "z", l: "L", r: "R" },
                { key: "co", name: "Coronal", w: t, h: n, axis: "y", l: "L", r: "R" },
                { key: "sa", name: "Sagittal", w: a, h: n, axis: "x", l: "P", r: "A" },
              ],
              r = e("#slices");
            r.innerHTML = "";
            for (const t of o) {
              const a = document.createElement("div");
              ((a.className = "slice"),
                (a.innerHTML = `<div class="simg"><canvas width="${t.w}" height="${t.h}" style="aspect-ratio:${t.w}/${t.h}"></canvas>\n        <svg viewBox="0 0 ${t.w} ${t.h}" preserveAspectRatio="none"></svg></div>\n        <span class="cl tl"></span><span class="cl lft">${t.l}</span><span class="cl rgt">${t.r}</span>`),
                r.append(a));
              const n = e("canvas", a),
                o = d3.select(e("svg", a)),
                s = ["h", "v"].map(() =>
                  o
                    .append("line")
                    .attr("stroke", "#f3f0fa")
                    .attr("stroke-opacity", 0.75)
                    .attr("stroke-width", 1)
                    .attr("vector-effect", "non-scaling-stroke")
                    .attr("stroke-dasharray", "3 3"),
                ),
                i = n.getContext("2d");
              Gt[t.key] = { ...t, box: a, canvas: n, ctx: i, img: i.createImageData(t.w, t.h), lines: s, label: e(".tl", a) };
              const l = (e) => {
                const a = n.getBoundingClientRect(),
                  o = Math.floor(((e.clientX - a.left) / a.width) * t.w),
                  r = Math.floor(((e.clientY - a.top) / a.height) * t.h),
                  s = Math.min(t.w - 1, Math.max(0, o)),
                  i = t.h - 1 - Math.min(t.h - 1, Math.max(0, r)),
                  l = u.cursor.slice();
                return (
                  "ax" === t.key && ((l[0] = s), (l[1] = i)),
                  "co" === t.key && ((l[0] = s), (l[2] = i)),
                  "sa" === t.key && ((l[1] = s), (l[2] = i)),
                  l
                );
              };
              let c = !1,
                d = 0,
                p = null;
              (a.addEventListener("pointerdown", (e) => {
                ((c = !0), a.setPointerCapture(e.pointerId), Wt(l(e)));
              }),
                a.addEventListener("pointermove", (e) => {
                  c &&
                    ((p = l(e)),
                    d ||
                      (d = requestAnimationFrame(() => {
                        ((d = 0), p && Wt(p));
                      })));
                }));
              const m = () => {
                c = !1;
              };
              (a.addEventListener("pointerup", m), a.addEventListener("pointercancel", m));
            }
          })()),
        (T = Dt()),
        T || (c && X("The 3D brains need WebGL, which is turned off or not supported in this browser. Search, slices and tables still work.")),
        (window.Atlas = {
          staging: c,
          mapPicker: ga,
          loadMap: (e) => le({ kind: "map", key: e }),
          mapsDone: () => allIn,
          browseOrder: () => (ze ? Ee("dis").flatMap((e) => ze.map_order.filter((t) => be(t) === e).sort((e, t) => Ee("cats").indexOf(ye(e)) - Ee("cats").indexOf(ye(t)) || we(e) - we(t))) : []),
          dataOnly: {
            maps: mapList,
            fibersOf: (e) => A[e] || null,
            surfaceVals: (e) => (null != e && M.vals[e]) || null,
            surfaceMeta: () => ({ n: M.n, pial: M.pial, infl: M.infl, faces: M.faces, sulc: M.sulc }),
            loadParcellation: Ye,
            parcellation: () => f,
            loadConnectome: it,
            dirty: () => {},
          },
          getJSON: Q,
          metaHref: Z,
          openAt: Fe,
          shownId: F,
          isProp: D,
          catColor: va,
          loadParcellation: Ye,
          parcellation: () => f,
          connectome: () => h,
          showProp: () => u.showProp,
          orderOf: (e) => (ze ? Ee(e) : []),
          curated: () => ze,
          regionAt: (e) => {
            if (!f || !T) return null;
            const t = f.byId.get(T.regionAt(e));
            return t ? et(t) : null;
          },
          vol: { T1: S, A: E, shape: k },
        }),
        document.dispatchEvent(new CustomEvent("atlas:ready")),
        (window.AtlasGL = T && {
          addView: T.addView,
          glassBrain: T.glassBrain,
          mapSurface: T.mapSurface,
          explorerBrain: T.explorerBrain,
          makeSurfaceGeometry: T.makeSurfaceGeometry,
          surfaceVals: T.surfaceVals,
          surfaceMeta: T.surfaceMeta,
          fibersOf: T.fibersOf,
          loadConnectome: it,
          loadParcellation: Ye,
          parcellation: () => f,
          connectome: () => h,
          blurVolume: St,
          setMode: Ge,
          getMode: () => u.mode,
          getFWHM: () => u.fwhm,
          maps: mapList,
          frame: T.frame,
          U: T.U,
          dirty: Nt,
          vol: { T1: S, A: E, shape: k },
        }),
        document.dispatchEvent(new CustomEvent("atlas:gl")));
      let n = 0;
      (new ResizeObserver((e) => {
        const t = Math.round(e[0].contentRect.width);
        (t !== n && ((n = t), na()), Nt());
      }).observe(e(".fright")),
        new ResizeObserver(() => Nt()).observe(e("#grid")),
        e("#tabs").addEventListener("keydown", (a) => {
          const n = { ArrowRight: 1, ArrowLeft: -1 }[a.key],
            o = t('#tabs [role="tab"]:not([hidden])');
          if (!n || !c) return;
          a.preventDefault();
          const r = o[(o.indexOf(document.activeElement) + n + o.length) % o.length];
          (r.focus(), ja(r.dataset.tab));
        }),
        e("#toolsbtn").addEventListener("click", () => {
          const t = e(".hud").classList.toggle("tools-open");
          e("#toolsbtn").setAttribute("aria-expanded", String(t));
        }),
        e("#tabs").addEventListener("click", (e) => {
          const t = e.target.closest('[role="tab"]');
          t && ja(t.dataset.tab);
        }));
      const o = e("#info"),
        s = e("#infobtn"),
        i = (t) => {
          if (o.hidden === !t) return;
          ((o.hidden = !t), s.setAttribute("aria-expanded", String(t)), t ? e("#infoclose").focus() : o.contains(document.activeElement) && s.focus());
        };
      (e("#infoclose").addEventListener("click", () => {
        (i(!1), s.focus());
      }),
        s.addEventListener("click", (e) => {
        (e.stopPropagation(), i(o.hidden));
      }),
        document.addEventListener("click", (e) => {
          o.hidden || o.contains(e.target) || i(!1);
        }),
        document.addEventListener("click", (e) => {
          t(".dropdown[open]").forEach((t) => {
            t.contains(e.target) || (t.open = !1);
          });
        }),
        document.addEventListener("keydown", (a) => {
          "Escape" === a.key &&
            (i(!1),
            t(".dropdown[open]").forEach((t) => {
              const n = t.contains(a.target);
              ((t.open = !1), n && e("summary", t)?.focus());
            }));
        }),
        I(),
        e("#propbtn").addEventListener("click", () =>
          (function (e) {
            if (((u.showProp = e), d.set("showProp", e), N(), I(), ze && W(), ze)) {
              if (
                ((H = _e()),
                c && Le(),
                pe().then(() => {
                  if (c && !F(x.maps[u.focus]?.key)) {
                    const e = V()[0];
                    e && It(e.k);
                  }
                }),
                c && ya.ids.some((e) => !F(e)))
              ) {
                const e = ba();
                ya.ids.forEach((t, a) => {
                  F(t) || xa(a, e[a]);
                });
              }
              ((La = !1),
                "metascience" === u.tab &&
                  Ha().catch((e) => {
                    ((La = !1), X(e.message));
                  }),
                document.dispatchEvent(new CustomEvent("atlas:map")),
                document.dispatchEvent(new CustomEvent("atlas:prop")),
                Nt());
            }
          })(!u.showProp),
        ),
        ja(c ? d.get("tab", "maps") : "decimate"),
        (H = ze ? _e() : (z.clean(d.get(Be(), null)) ?? _e()).filter((e) => "disorder" === e.kind && e.map).map(({ size: e, ...t }) => t)),
        c &&
          (ze &&
            (!(function () {
              const n = (t, n, o) => {
                e(t).innerHTML =
                  o
                    .map(
                      (e) =>
                        `<label><input type="checkbox" data-kind="${n}" value="${a(e)}"${fe[n].has(e) ? "" : " checked"}> ${a(e)}</label>`,
                    )
                    .join("") +
                  `<div class="menuall"><button type="button" data-all="${n}" data-on="1">All</button><button type="button" data-all="${n}" data-on="0">None</button></div>`;
              };
              (n("#catmenu", "cats", Ee("cats")),
                n(
                  "#dismenu",
                  "dis",
                  Ee("dis").filter((e) => "disorder" === xe(e)),
                ),
                n(
                  "#behmenu",
                  "dis",
                  Ee("dis").filter((e) => "behavior" === xe(e)),
                ));
              const o = () => {
                (d.set("hideCats", [...fe.cats]), d.set("hideDis", [...fe.dis]), He());
              };
              (t(".dropdown .menu").forEach((e) =>
                e.addEventListener("change", (e) => {
                  const t = e.target.closest("input[type=checkbox][data-kind]");
                  t && fe[t.dataset.kind] && (t.checked ? fe[t.dataset.kind].delete(t.value) : fe[t.dataset.kind].add(t.value), o());
                }),
              ),
                t(".dropdown .menu").forEach((e) =>
                  e.addEventListener("click", (a) => {
                    const n = a.target.closest("[data-all]");
                    if (!n) return;
                    const r = n.dataset.all;
                    (t(`input[data-kind="${r}"]`, e).forEach((e) => {
                      ((e.checked = "1" === n.dataset.on), e.checked ? fe[r].delete(e.value) : fe[r].add(e.value));
                    }),
                      o());
                  }),
                ),
                e("#grid").addEventListener(
                  "click",
                  (e) => {
                    const t = e.target.closest(".slotnav [data-step]");
                    if (!t) return;
                    e.stopPropagation();
                    const a = t.closest(".slot").dataset.slot,
                      [n, o] = a.split("|"),
                      r = H.filter((e) => ye(+e.key) === n && be(+e.key) === o).length;
                    ((he[a] = ((he[a] || 0) + +t.dataset.step + r) % r), d.set("slotPick", he), He());
                  },
                  !0,
                ));
            })(),
            (function () {
              const t = e("#layers"),
                a = e(".hud");
              new ResizeObserver(() => document.documentElement.style.setProperty("--hud-h", `${a.offsetHeight + 12}px`)).observe(a);
              let n = !1,
                o = 0,
                r = 0;
              const s = (e) => {
                const a = t.getBoundingClientRect();
                return document
                  .elementFromPoint(a.left + a.width / 2, Math.max(a.top + 4, Math.min(a.bottom - 4, e.clientY)))
                  ?.closest("[data-layer]");
              };
              (t.addEventListener("pointerdown", (e) => {
                ((n = !0), t.setPointerCapture(e.pointerId), $e(s(e)?.dataset.layer));
              }),
                t.addEventListener("pointermove", (e) => {
                  n && $e(s(e)?.dataset.layer);
                }),
                t.addEventListener("pointerup", () => {
                  ((n = !1), e('[aria-selected="true"]', t)?.focus({ preventScroll: !0 }));
                }),
                t.addEventListener(
                  "wheel",
                  (e) => {
                    (e.preventDefault(), (o += e.deltaY));
                    const t = performance.now();
                    Math.abs(o) >= 40 && t - r > 160 && (Se(Math.sign(o)), (o = 0), (r = t));
                  },
                  { passive: !1 },
                ),
                t.addEventListener("keydown", (a) => {
                  const n = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[a.key],
                    o = { Home: 0, End: -1 }[a.key];
                  (null == n && null == o) ||
                    (a.preventDefault(), null != n ? Se(n) : $e(Me().at(o)), e('[aria-selected="true"]', t)?.focus({ preventScroll: !0 }));
                }));
            })(),
            Le(),
            e("#favmenu").addEventListener("change", (e) => {
              const t = e.target.closest("input[data-fav]");
              t && (t.checked ? Ce(+t.dataset.fav) : ((Te = Te.filter((e) => e !== +t.dataset.fav)), Ae()));
            }),
            e("#favmenu").addEventListener("click", (e) => {
              e.target.closest("[data-favclear]") && ((Te = []), Ae());
            }),
            e("#grid").addEventListener(
              "click",
              (t) => {
                if ("favorites" !== u.tab) return;
                const a = t.target.closest("[data-restore]");
                if (a) return (t.stopPropagation(), void me(z.place(H, { kind: "map", key: +a.dataset.restore })));
                if (t.target.closest(".addfav")) return (t.stopPropagation(), void (e("#favdrop").open = !0));
                const n = t.target.closest("[data-favmove], [data-favremove]");
                if (!n) return;
                t.stopPropagation();
                const o = +n.closest(".slot").dataset.fav,
                  r = Te.indexOf(o);
                if (null != n.dataset.favremove) return ((Te = Te.filter((e) => e !== o)), void Ae());
                const s = r + +n.dataset.favmove;
                s < 0 || s >= Te.length || ((Te = Te.slice()), ([Te[r], Te[s]] = [Te[s], Te[r]]), Ae());
              },
              !0,
            ),
            ka()),
          (e('#tabs [data-tab="yoked"]').hidden = !ze),
          (e("#favdrop").hidden = "favorites" !== u.tab || !ze),
          "number" == typeof stats.maps_indexed &&
            (e("#swapq").placeholder = `Search ${stats.maps_indexed.toLocaleString()} maps: disease, task, title, author`),
          (function () {
            ga(
              e("#mappick"),
              () => x?.maps[u.focus]?.nv_image,
              (e) => ua(e).catch((e) => X(e.message)),
            );
            const n = (e) => e.map((e) => `<option>${a(e.label)}</option>`).join("");
            ((e("#swapd").innerHTML =
              `<option value="">Choose…</option><optgroup label="Disorders">${n(O.disorder || [])}</optgroup>` +
              ((O.behavior || []).length ? `<optgroup label="Behaviors and symptoms">${n(O.behavior)}</optgroup>` : "")),
              e("#swapd").addEventListener("change", (e) => {
                e.target.value && fa(e.target.value).catch((e) => X(e.message));
              }));
            const o = (e, t) =>
              ua(e, t)
                .then(() => ja("explorer"))
                .catch((e) => X(e.message));
            (e("#swapm").addEventListener("change", (t) => {
              t.target.value && o(+t.target.value, e("#swapd").value);
            }),
              t(".ixpoint input").forEach((t) =>
                t.addEventListener("change", () => {
                  const t = ["#ix", "#iy", "#iz"].map((t) => +e(t).value);
                  t.every(Number.isFinite) && Wt(AtlasLib.mm2vox(t, E, k));
                }),
              ));
            let r = 0;
            (e("#swapq").addEventListener("input", (t) => {
              (clearTimeout(r),
                (r = setTimeout(async () => {
                  const n = t.target.value.trim(),
                    o = n ? (await Q("/api/maps?" + new URLSearchParams({ q: n, limit: 30 }))).maps.filter((e) => F(e.id)) : [];
                  e("#swapresults").innerHTML =
                    o
                      .map(
                        (e) =>
                          `<button type="button" data-swap="${e.id}">${a(ma(e))} — ${a(e.paper_title || e.collection)} (${e.year || "?"})</button>`,
                      )
                      .join("") || (n ? '<span class="tlabel">No match</span>' : "");
                }, 300)));
            }),
              e("#swapresults").addEventListener("click", (t) => {
                const a = t.target.closest("[data-swap]");
                a && ((e("#swapresults").innerHTML = ""), o(+a.dataset.swap));
              }),
              e("#voxel").addEventListener("click", (e) => {
                const t = e.target.closest("[data-swap], [data-add]");
                t &&
                  (t.dataset.add
                    ? pa(+t.dataset.add)
                        .then(() => {
                          ((u.setMode = "own"), aa());
                        })
                        .catch((e) => X(e.message))
                    : o(+t.dataset.swap));
              }),
              e("#setmode").addEventListener("click", (e) => {
                const t = e.target.closest("button");
                t &&
                  ("own" !== t.dataset.set ||
                    u.ownSet.length ||
                    ((u.ownSet = V().map((e) => e.nv_image)),
                    d.set("ownSet", u.ownSet),
                    Promise.all(u.ownSet.map((e) => le({ kind: "map", key: e }))).then(aa)),
                  (u.setMode = t.dataset.set),
                  d.set("setMode", u.setMode),
                  aa());
              }),
              e("#addopen").addEventListener("click", () => {
                const e = x.maps[u.focus];
                e && ((u.setMode = "own"), d.set("setMode", "own"), pa(e.nv_image).catch((e) => X(e.message)));
              }),
              e("#setlist").addEventListener("click", (e) => {
                const t = e.target.closest("[data-drop]");
                t && ((u.ownSet = u.ownSet.filter((e) => e !== +t.dataset.drop)), d.set("ownSet", u.ownSet), aa());
              }),
              e("#plot").addEventListener("click", (e) => {
                const t = e.target.closest("button");
                t && ((u.plot = t.dataset.plot), d.set("plot", u.plot), na());
              }),
              (e("#ordermode").value = u.order),
              e("#ordermode").addEventListener("change", (e) => {
                ((u.order = e.target.value), d.set("order", u.order), na());
              }),
              e("#axisends").addEventListener("change", na),
              Promise.all(u.ownSet.map((e) => le({ kind: "map", key: e }).catch(() => null))).then(aa));
          })(),
          rt(),
          (function () {
            const t = e("#connbtn"),
              n = e("#connN"),
              o = e("#connA");
            if (!t) return;
            (t.setAttribute("aria-pressed", String(u.conn)),
              (e("#connctl").hidden = !u.conn),
              (n.value = String(u.connN)),
              (e("#connNv").textContent = String(u.connN)),
              (o.value = String(u.connA)),
              (e("#connAv").textContent = Math.round(100 * u.connA) + "%"));
            const r = e("#connkey");
            (r &&
              (r.innerHTML = AtlasLib.CONN_LOBES.map((e) => `<span><i class="cdot" style="--c:${e.hex}"></i>${a(e.key)}</span>`).join("")),
              t.addEventListener("click", () => {
                const e =
                  !(null == u.focus || !x.maps[u.focus] || (!A[u.focus] && !C[u.focus])) || "glass" === u.mode || "smooth" === u.mode;
                lt(!(!u.conn || e) || !u.conn, !0);
              }),
              n.addEventListener("input", () => {
                ((u.connN = +n.value), (e("#connNv").textContent = String(u.connN)), d.set("connN", u.connN), T && T.setConnCount(u.connN));
              }),
              o.addEventListener("input", () => {
                ((u.connA = +o.value),
                  (e("#connAv").textContent = Math.round(100 * u.connA) + "%"),
                  d.set("connA", u.connA),
                  T && T.setConnAlpha(u.connA));
              }),
              u.conn && lt(!0, !1));
          })(),
          (function () {
            ht();
            const t = e("#navkeys"),
              a = e("#navgrid"),
              n = e("#navreset");
            (a &&
              a.addEventListener("click", (e) => {
                const t = e.target.closest("[data-nav]");
                t && (e.stopPropagation(), (mt = mt === t.dataset.nav ? null : t.dataset.nav), ht());
              }),
              n &&
                n.addEventListener("click", (e) => {
                  (e.stopPropagation(), (u.navKeys = { ...v }), (mt = null), d.set("navKeys", u.navKeys), ht());
                }),
              t &&
                t.addEventListener("toggle", () => {
                  !t.open && mt && ((mt = null), ht());
                }),
              document.addEventListener(
                "keydown",
                (e) => {
                  if (mt && !["Shift", "Control", "Alt", "Meta"].includes(e.key)) {
                    if ((e.preventDefault(), e.stopPropagation(), "Escape" !== e.key)) {
                      const t = b(e.key),
                        a = u.navKeys[mt],
                        n = Object.keys(u.navKeys).find((e) => e !== mt && u.navKeys[e] === t);
                      (n && (u.navKeys[n] = a), (u.navKeys[mt] = t), d.set("navKeys", u.navKeys));
                    }
                    ((mt = null), ht());
                  }
                },
                !0,
              ));
            const o = (e) => Object.keys(u.navKeys).find((t) => u.navKeys[t] === e) || null;
            (document.addEventListener("keydown", (t) => {
              if (
                mt ||
                "explorer" !== u.tab ||
                t.ctrlKey ||
                t.metaKey ||
                t.altKey ||
                ((a = t.target) && (a.matches?.("input, textarea, select") || a.isContentEditable))
              )
                return;
              var a;
              if (e("#mappick")?.open || e("#navkeys")?.open) return;
              const n = o(b(t.key));
              if (n && (t.preventDefault(), (pt = t.shiftKey), !ct.has(n))) {
                ct.set(n, performance.now());
                const e = y[n];
                (vt(e[0], e[1], e[2], t.shiftKey ? 6 : 2), dt || ((ut = performance.now()), (dt = requestAnimationFrame(gt))));
              }
            }),
              document.addEventListener("keyup", (e) => {
                pt = e.shiftKey;
                const t = o(b(e.key));
                t && ct.delete(t);
              }),
              window.addEventListener("blur", ft));
          })()),
        await pe());
    })());
})();
