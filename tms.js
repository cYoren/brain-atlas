/*! Brain Atlas. Apache-2.0 licence: see LICENSE and NOTICE. */
(() => {
  "use strict";
  const t = (t, e = document) => e.querySelector(t),
    e = (t, e = document) => [...e.querySelectorAll(t)],
    n = (t) => String(t ?? "").replace(/[&<>"']/g, (t) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[t]),
    a = (t, e) => (t.length > e ? t.slice(0, Math.max(1, e - 1)) + "…" : t),
    s = (t) =>
      (t || "")
        .replace(/\s*\([^)]*\)\s*$/, "")
        .split(/\s*·\s*/)
        .filter(Boolean)
        .join(", "),
    i = 10,
    o = { yes: "Benefit", partly: "Partial", no: "No benefit", comparison: "Active comparison only" },
    r = { scalp: "Scalp-based", image: "Imaging-guided" },
    l = { left: [-1, 0, 0], right: [1, 0, 0], lmed: [1, 0, 0], rmed: [-1, 0, 0], top: [0, -0.02, 1], front: [0, 1, 0] },
    d = { spin: "Spin", left: "Left", right: "Right", lmed: "L medial", rmed: "R medial", top: "Top", front: "Front" },
    c =
      '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="10" cy="10" r="7" fill="none" stroke="#111015" stroke-width="4"/><circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    p =
      '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="10" cy="10" r="3.6" fill="currentColor" stroke="#111015" stroke-width="1.6"/></svg>',
    f = !(!window.matchMedia || !matchMedia("(prefers-reduced-motion: reduce)").matches),
    u = "atlas.tms",
    h = {
      dis: "Depression",
      count: "clear",
      site: "",
      conn: !0,
      connN: 600,
      connA: 0.22,
      pfDrive: 1,
      pfKernel: "gaussian",
      pfRadius: 10,
      pfView: "conditions",
      pfAgg: "peak",
      pfSort: "abs",
      pfKind: "all",
      pfHideZero: !1,
      pfHideCats: [],
      pfDelta: !1,
    },
    m = { ...h };
  try {
    const t = JSON.parse(localStorage.getItem(u) || "{}");
    for (const e in h) e in t && (m[e] = t[e]);
  } catch (t) {}
  ((m.conn = !1 !== m.conn),
    (m.connN >= 100 && m.connN <= 1500) || (m.connN = h.connN),
    (m.connA >= 0.05 && m.connA <= 0.6) || (m.connA = h.connA),
    (m.pfDrive = "resection" === m.pfDrive ? "resection" : -1 === m.pfDrive || "-1" === m.pfDrive ? -1 : 1));
  const v = () => "resection" === m.pfDrive;
  (["gaussian", "sphere"].includes(m.pfKernel) || (m.pfKernel = h.pfKernel),
    (m.pfRadius >= 0 && m.pfRadius <= 20) || (m.pfRadius = h.pfRadius),
    ["conditions", "maps", "radar"].includes(m.pfView) || (m.pfView = h.pfView),
    ["peak", "mean"].includes(m.pfAgg) || (m.pfAgg = h.pfAgg),
    ["abs", "signed", "order"].includes(m.pfSort) || (m.pfSort = h.pfSort),
    ["all", "disorder", "behavior"].includes(m.pfKind) || (m.pfKind = h.pfKind),
    (m.pfHideZero = !0 === m.pfHideZero),
    (m.pfHideCats = Array.isArray(m.pfHideCats) ? m.pfHideCats.filter((t) => "string" == typeof t) : []),
    (m.pfDelta = !0 === m.pfDelta));
  const g = () => {
    try {
      localStorage.setItem(u, JSON.stringify(m));
    } catch (t) {}
  };
  let b,
    y,
    w,
    M,
    x,
    $,
    k,
    S,
    T,
    E = null,
    C = null,
    A = [],
    R = !1,
    H = !1,
    L = null,
    N = null,
    j = null,
    B = null,
    D = null,
    P = null,
    z = null,
    O = "",
    I = 0,
    V = !1,
    F = null,
    _ = !0,
    K = 0,
    q = 1,
    U = new Map(),
    G = null;
  const W = {};
  let Z = null,
    J = !1,
    X = "",
    Y = 0,
    Q = 0,
    tt = null,
    et = "",
    nt = "";
  const at = new Map(),
    st = () => (L && L.vol) || (window.Atlas && window.Atlas.vol) || (window.AtlasGL && window.AtlasGL.vol) || null,
    it = (t) => (window.Atlas && window.Atlas.catColor ? window.Atlas.catColor(t) : "#9a92ae"),
    ot = (t, e) => {
      window.Atlas && window.Atlas.openAt && window.Atlas.openAt(t, e).catch(() => {});
    },
    rt = (e, n) => {
      const a = t("#tip");
      if (!a || !n) return;
      ((a.innerHTML = e), (a.hidden = !1));
      const s = a.offsetWidth,
        i = a.offsetHeight;
      let o = n.clientX + 14,
        r = n.clientY + 14;
      (o + s > innerWidth - 8 && (o = n.clientX - s - 14),
        r + i > innerHeight - 8 && (r = n.clientY - i - 14),
        (a.style.left = Math.max(8, o) + "px"),
        (a.style.top = Math.max(8, r) + "px"));
    },
    lt = () => {
      const e = t("#tip");
      e && (e.hidden = !0);
    };
  ((window.AtlasTMS = { show: Qt }),
    Promise.all(
      ["tms/studies.tsv", "tms/sites.tsv"].map((t) =>
        fetch(t).then((e) => {
          if (!e.ok) throw new Error(`${t}: HTTP ${e.status}`);
          return e.text();
        }),
      ),
    )
      .then(([t, e]) => {
        ((E = d3.tsvParse(t).map((t, e) => ({ ...t, i: e, sites: t.sites ? t.sites.split(";") : [] }))),
          (C = new Map(d3.tsvParse(e).map((t) => [t.key, { ...t, mni: [+t.x, +t.y, +t.z] }]))));
        const n = d3.rollup(
          E,
          (t) => t.length,
          (t) => t.disease,
        );
        ((A = [...n.keys()].sort((t, e) => d3.descending(n.get(t), n.get(e)) || d3.ascending(t, e))),
          "all" === m.dis || A.includes(m.dis) || (m.dis = h.dis),
          H && Qt());
      })
      .catch((e) => {
        const a = t("#tms");
        a && (a.innerHTML = `<p class="esub">The TMS data did not load: ${n(e.message)}</p>`);
      }));
  const dt = (t) => "yes" === t.outcome || ("partial" === m.count && "partly" === t.outcome),
    ct = () => E.filter((t) => "all" === m.dis || t.disease === m.dis),
    pt = () => ("all" === m.dis ? "All indications" : m.dis),
    ft = () => {
      const t = st();
      return t && G ? AtlasLib.vox2mm(G, t.A) : [-41, 16, 54];
    },
    ut = () => {
      if (m.site && C && C.has(m.site)) return C.get(m.site).label;
      const t = ft();
      if (C) {
        let e = null,
          n = 6;
        for (const a of C.values()) {
          const s = a.p || a.mni,
            i = Math.hypot(s[0] - t[0], s[1] - t[1], s[2] - t[2]);
          i < n && ((n = i), (e = a.label));
        }
        if (e) return n < 2.5 ? e : `Near ${e}`;
      }
      const e = window.Atlas && window.Atlas.regionAt ? window.Atlas.regionAt(t) : null;
      return e ? `${e} (custom spot)` : "Custom cortical spot";
    };
  function ht(
    t,
    e,
    a,
    s = (t) =>
      (function (t, e) {
        ((m[t] = e), "dis" === t && (m.site = ""));
        (g(), Yt(), "dis" === t && Xt());
      })(e, t),
  ) {
    const i = document.createElement("div");
    return (
      (i.className = "tgroup"),
      e && (i.dataset.key = e),
      (i.innerHTML =
        `<span class="tlabel">${t}</span><div class="seg">` +
        a
          .map(([t, e, a]) => `<button type="button" data-v="${n(t)}" aria-pressed="false"${a ? ` title="${n(a)}"` : ""}>${e}</button>`)
          .join("") +
        "</div>"),
      i.addEventListener("click", (t) => {
        const e = t.target.closest("button");
        e && s(e.dataset.v);
      }),
      i
    );
  }
  function mt() {
    R = !0;
    t("#tms").innerHTML =
      `\n      <div class="ehead">\n        <h2 id="ttitle">TMS targets &amp; linear pushforward</h2>\n      </div>\n      <div class="econtrols" id="tcontrols"></div>\n      <div class="emain tmain">\n        <div class="e3d">\n          <div class="ecap"><b id="tcap"></b><span id="tsub"></span></div>\n          <div class="eview" id="tview"><div class="load">Loading the 3D view…</div></div>\n          <div class="fview eviewbar" id="tviewbar"></div>\n          <div class="elegend tlegend">\n            <canvas id="tlg" width="512" height="12"></canvas>\n            <div class="etk" id="tlgt"></div>\n            <div class="tkey"><span>${c}Scalp-based</span><span>${p}Imaging-guided</span><span class="tdim">${c}No benefit</span><span class="tcoilkey" id="tcoilkey"><i class="tcoilsw"></i><span id="tcoilkeylbl">Stimulation kernel</span></span></div>\n          </div>\n        </div>\n        <div class="tright">\n          <div class="slices" id="tslices"></div>\n          <div class="tspot" id="tspot">\n            <div class="cursorline" id="tcursor"></div>\n            <div class="tspotctl">\n              <span class="tgroup txyz" title="MNI coordinates (mm) of the active TMS stimulation spot">\n                <span class="tlabel">Spot (MNI)</span>\n                <label>x <input type="number" id="tx" step="2" min="-90" max="90"></label>\n                <label>y <input type="number" id="ty" step="2" min="-126" max="90"></label>\n                <label>z <input type="number" id="tz" step="2" min="-72" max="108"></label>\n              </span>\n              <select id="tsitejump" class="eselect" aria-label="Jump to a clinical TMS target"></select>\n              <button type="button" class="tclear" id="tpfpin" title="Pin this spot and its pushforward vector as baseline A to compare against other targets">Pin as A</button>\n            </div>\n            <div class="tpinbar" id="tpfpinned" hidden></div>\n          </div>\n          <section class="tpf" id="tpf" aria-labelledby="tpftitle">\n            <div class="tpfhead">\n              <div>\n                <h3 id="tpftitle">Linear pushforward</h3>\n                <span class="tpfeq mono" id="tpfeq" title="Pushforward of localized actuation kernel w(x₀) through normalized disease and behavior maps C">y(x₀) = +C · w(x₀)</span>\n              </div>\n              <div class="tpfexp">\n                <button type="button" class="tclear" id="tpfcsv" title="Download the full pushforward vector as CSV">CSV</button>\n                <button type="button" class="tclear" id="tpfjson" title="Copy the pushforward vector JSON to clipboard">Copy JSON</button>\n              </div>\n            </div>\n            <p class="fnote tpfcaveat">Forward-maps this TMS spot into a vector across all indexed disease and behavior maps as if linear correlation maps were the full ODE/dynamics (toy linear approximation; real dynamics are nonlinear, state-dependent, and sign conventions differ by study).</p>\n            <div class="tpfctl" id="tpfctl">\n              <div class="tgroup">\n                <span class="tlabel">Drive</span>\n                <div class="seg" id="tpfdrive">\n                  <button type="button" data-v="1" aria-pressed="true" title="Excitatory drive (+1, e.g. high-frequency rTMS / iTBS): positive sign in linear pushforward">Excitatory (+)</button>\n                  <button type="button" data-v="-1" aria-pressed="false" title="Inhibitory drive (−1, e.g. 1 Hz rTMS / cTBS): negates the linear pushforward vector">Inhibitory (−)</button>\n                  <button type="button" data-v="resection" aria-pressed="false" title="Surgical / cancer resection (⊘): uniform ablation cavity — maps directly (+1) onto lesion network maps and as permanent tissue loss (−1) on functional, stimulation, and tract maps">Resection (⊘)</button>\n                </div>\n              </div>\n              <div class="tgroup">\n                <span class="tlabel">Kernel</span>\n                <div class="seg" id="tpfkernel">\n                  <button type="button" data-v="gaussian" aria-pressed="true" title="Gaussian E-field decay (σ = R/2, truncated at 3σ) normalized to sum to 1">Gaussian</button>\n                  <button type="button" data-v="sphere" aria-pressed="false" title="Uniform average over all brain voxels within radius R">Sphere</button>\n                </div>\n              </div>\n              <div class="tgroup">\n                <label class="tlabel" for="tpfrad" title="Spatial extent of the stimulation kernel around the target spot">Radius</label>\n                <input id="tpfrad" type="range" min="0" max="20" step="2" value="${m.pfRadius}">\n                <span id="tpfradv" class="mono">${m.pfRadius} mm</span>\n              </div>\n              <div class="tgroup">\n                <span class="tlabel">View</span>\n                <div class="seg" id="tpfview">\n                  <button type="button" data-v="conditions" aria-pressed="true" title="One row per disease or behavior, with individual map dots overlaid">By condition</button>\n                  <button type="button" data-v="maps" aria-pressed="false" title="Every indexed map as its own component of the pushforward vector">All maps</button>\n                  <button type="button" data-v="radar" aria-pressed="false" title="Signed polar state-space fingerprint across all conditions">Radar</button>\n                </div>\n              </div>\n              <div class="tgroup" id="tpfagggroup">\n                <span class="tlabel">Summary</span>\n                <div class="seg" id="tpfagg">\n                  <button type="button" data-v="peak" aria-pressed="true" title="Bar shows the strongest map for each condition (avoids cancellation across differing sign conventions)">Strongest</button>\n                  <button type="button" data-v="mean" aria-pressed="false" title="Bar shows the signed mean across maps whose support overlaps the coil kernel">Mean</button>\n                </div>\n              </div>\n              <div class="tgroup" id="tpfsortgroup">\n                <span class="tlabel">Sort</span>\n                <div class="seg" id="tpfsort">\n                  <button type="button" data-v="abs" aria-pressed="true">|Effect|</button>\n                  <button type="button" data-v="signed" aria-pressed="false">+ → −</button>\n                  <button type="button" data-v="order" aria-pressed="false">List</button>\n                </div>\n              </div>\n              <div class="tgroup">\n                <span class="tlabel">Scope</span>\n                <div class="seg" id="tpfkind">\n                  <button type="button" data-v="all" aria-pressed="true">All</button>\n                  <button type="button" data-v="disorder" aria-pressed="false">Disorders</button>\n                  <button type="button" data-v="behavior" aria-pressed="false">Behaviors</button>\n                </div>\n                <details class="dropdown" id="tpfcatdrop"><summary>Categories</summary><div class="menu" id="tpfcatmenu"></div></details>\n                <div class="seg"><button type="button" id="tpfhide0" aria-pressed="${m.pfHideZero}" title="Hide maps or conditions whose support has 0% overlap with the stimulation kernel">Hide 0%</button></div>\n              </div>\n            </div>\n            <div class="tpfstats mono" id="tpfstats"></div>\n            <div class="tpfplot" id="tpfplot" tabindex="0"><p class="fnote">Computing pushforward…</p></div>\n            <div class="tpfcatkey" id="tpfcatkey"></div>\n            <div class="tpfdetail" id="tpfdetail" hidden></div>\n          </section>\n        </div>\n      </div>\n      <div class="tstudyhead"><h3>Clinical guideline targets</h3><span class="fnote">Click a target to move the TMS spot and recompute the pushforward</span></div>\n      <div class="tablewrap"><table class="peaks tsites" id="tsites"></table></div>\n      <div class="tstudyhead"><h3 id="tsth"></h3><button type="button" class="tclear" id="tclear" hidden>Show every target</button></div>\n      <div class="tablewrap"><table class="peaks tstudies" id="tstudies"></table></div>\n      <ul class="enotes">\n        <li><b>Linear pushforward (toy ODE approximation):</b> treats each indexed map m<sub>i</sub>(x), scaled by its 99.5th-percentile magnitude s<sub>i</sub>, as a linear sensitivity row C<sub>i</sub> = m<sub>i</sub>/s<sub>i</sub>. Actuating at MNI coordinate x₀ applies a non-negative spatial kernel w(x; x₀, R) normalized to ∑w = 1 (Gaussian with σ = R/2 truncated at 3σ, or uniform sphere/cavity of radius R; single nearest voxel at R = 0). Drive is <b>Excitatory (+)</b> (a = +1), <b>Inhibitory (−)</b> (a = −1), or <b>Resection (⊘)</b> for cancer/surgical ablation (switches to a uniform cavity sphere; focal lesion maps directly with +1 onto lesion network maps / correlomes and as permanent local loss-of-function −1 on functional, stimulation, and tract maps). This is a linear first-order projection of static correlation/meta-analytic maps—not a causal biophysical ODE.</li>\n        <li><b>Map signs &amp; coverage:</b> different papers and methods define positive (+) and negative (−) differently (e.g., lesion risk vs. better therapeutic target vs. cortical thickness vs. activation frequency). Always read a map's sign note on hover or in the expanded breakdown. <em>Coverage</em> is the share of kernel weight landing on non-zero voxels of a map: 0% means the map has no signal at the stimulation footprint (e.g., subcortical DBS sweet spots during cortical TMS), whereas 100% with near-zero value means a dense map genuinely near zero there. A <b>±</b> badge flags conditions where different maps disagree in sign at this spot.</li>\n        <li>Studies: every sham-controlled study in the tables of the guideline: <a href="https://doi.org/10.1016/j.clinph.2019.11.002" target="_blank" rel="noopener">Lefaucheur et al. 2020</a> (Tables 1–19, published 2014–2018) and the tables of <a href="https://doi.org/10.1016/j.clinph.2014.05.021" target="_blank" rel="noopener">Lefaucheur et al. 2014</a> (reprinted as its e-Table 1). The guideline keeps one study per research group and method for each indication, and only studies with at least 10 patients receiving real stimulation over several sessions. Studies it discusses only in the text, and anything after 2018, are not here.</li>\n        <li>Benefit: the guideline's result column reports a significant benefit of real over sham stimulation. Partial: on some measures only (more responders, but not a lower mean score). Comparisons between active protocols, or with a drug, with no sham result, are listed but never counted. Where a study's arms had different targets and different results, each arm is a row.</li>\n        <li>Guidance: imaging-guided where the guideline says the target was placed with MRI, fMRI or PET navigation; scalp-based otherwise (10-20 sites, the 5-cm rule, the motor hotspot, or not stated: the tables name navigation where it was used).</li>\n        <li>Where each target is drawn: the DLPFC sites are published MNI coordinates (<a href="https://doi.org/10.1016/j.biopsych.2012.04.028" target="_blank" rel="noopener">Fox et al. 2012</a>, Table 1: the mean 5-cm site, F3, and the BA9/46 navigated target); the other scalp sites are 10-20/10-5 positions on the MNI head (<a href="https://github.com/fieldtrip/fieldtrip/blob/master/template/electrode/standard_1005.elc" target="_blank" rel="noopener">FieldTrip standard_1005.elc</a>; midpoints where the study names two). Each is drawn at the nearest point of Brain Atlas's fsaverage5 cortex. Imaging-guided targets that differ from patient to patient are drawn at the standard site for that area; the target table marks every approximate position.</li>\n        <li>Where the side follows the patient (M1 contralateral to pain, contralesional or ipsilesional after stroke), the study is drawn on both sides. Epileptic foci differ from patient to patient and are listed but not drawn.</li>\n        <li>The count at a point is the number of studies, not patients; it does not weigh sample size, class of evidence or effect size, and positive studies are more likely to be published.</li>\n      </ul>`;
    const a = t("#tcontrols"),
      s = d3.rollup(
        E,
        (t) => [t.filter((t) => "yes" === t.outcome).length, t.length],
        (t) => t.disease,
      );
    a.append(
      ht("Indication", "dis", [
        ...A.map((t) => [
          t,
          `${n(t)} <small>${s.get(t)[0]}/${s.get(t)[1]}</small>`,
          `${s.get(t)[0]} of ${s.get(t)[1]} studies showed a clear benefit`,
        ]),
        ["all", `All <small>${d3.sum(A, (t) => s.get(t)[0])}/${E.length}</small>`, "Every indication together"],
      ]),
      ht("Count", "count", [
        ["clear", "Benefit", "Studies with a significant benefit over sham"],
        ["partial", "Benefit + partial", "Also studies with a benefit on some measures only"],
      ]),
    );
    const i = t("#tviewbar");
    i.append(ht("View", null, [["spin", "Spin"], ...Object.keys(l).map((t) => [t, d[t]])], Lt));
    const o = document.createElement("div");
    ((o.className = "tgroup"),
      (o.id = "tconngroup"),
      (o.innerHTML =
        `<span class="tlabel">Underlay</span><div class="seg"><button type="button" id="tconnbtn" aria-pressed="${m.conn}">Connectome</button></div><span id="tconnctl" class="connctl"${m.conn ? "" : " hidden"}><label class="tlabel" for="tconnN">Tracts</label><input id="tconnN" type="range" min="100" max="1500" step="50" value="${m.connN}"><span id="tconnNv" class="mono">${m.connN}</span><label class="tlabel" for="tconnA">Opacity</label><input id="tconnA" type="range" min="0.05" max="0.6" step="0.01" value="${m.connA}"><span id="tconnAv" class="mono">${Math.round(100 * m.connA)}%</span><span class="connkey" title="Connectome streamlines are colored by the large-scale brain lobes their endpoints connect">` +
        AtlasLib.CONN_LOBES.map((t) => `<span><i class="cdot" style="--c:${t.hex}"></i>${n(t.key)}</span>`).join("") +
        "</span></span>"),
      i.append(o),
      t("#tconnbtn").addEventListener("click", () => {
        const e = L && ("glass" === L.getMode() || "smooth" === L.getMode());
        !(async function (e, n = !0) {
          ((m.conn = e),
            g(),
            t("#tconnbtn").setAttribute("aria-pressed", String(e)),
            (t("#tconnctl").hidden = !e),
            e && (await kt(), n && L && "glass" !== L.getMode() && "smooth" !== L.getMode() && L.setMode("glass")));
          N && N.setConnState(m.conn, m.connA);
          $t();
        })(!(!m.conn || e) || !m.conn, !0);
      }),
      t("#tconnN").addEventListener("input", (e) => {
        ((m.connN = +e.target.value), (t("#tconnNv").textContent = String(m.connN)), g(), N && N.setConnCount(m.connN));
      }),
      t("#tconnA").addEventListener("input", (e) => {
        ((m.connA = +e.target.value),
          (t("#tconnAv").textContent = Math.round(100 * m.connA) + "%"),
          g(),
          N && N.setConnState(m.conn, m.connA));
      }),
      t("#tclear").addEventListener("click", () => Jt("")),
      t("#tsites").addEventListener("click", (t) => {
        const e = t.target.closest("tr[data-site]");
        e && Jt(e.dataset.site === m.site ? "" : e.dataset.site);
      }),
      (function () {
        (e("#tx, #ty, #tz").forEach((e) =>
          e.addEventListener("change", () => {
            const e = st();
            if (!e) return;
            const n = ["#tx", "#ty", "#tz"].map((e) => +t(e).value);
            n.every(Number.isFinite) &&
              ((m.site = ""), g(), (G = AtlasLib.mm2vox(n, e.A, e.shape)), yt(), Tt(), Dt(), L && L.dirty(), Pt(!0));
          }),
        ),
          t("#tsitejump").addEventListener("change", (t) => {
            t.target.value && Jt(t.target.value);
          }),
          t("#tpfpin").addEventListener("click", () => {
            Z &&
              Z.inside_brain &&
              ((tt = {
                mni: Z.query.mni.slice(),
                label: ut(),
                radius: Z.query.radius,
                kernel: Z.query.kernel,
                drive: m.pfDrive,
                maps: Z.maps,
              }),
              gt(),
              It());
          }),
          t("#tpfpinned").addEventListener("click", (t) => {
            t.target.closest("[data-unpin]")
              ? ((tt = null), (m.pfDelta = !1), g(), gt(), It())
              : t.target.closest("[data-delta]") && ((m.pfDelta = !m.pfDelta), g(), gt(), It());
          }));
        const n = (e, n, a = (t) => t, s = !1) => {
          t(e).addEventListener("click", (t) => {
            const e = t.target.closest("button[data-v]");
            e && ((m[n] = a(e.dataset.v)), g(), vt(), s ? (Dt(), Tt(), L && L.dirty(), Pt(!0)) : It());
          });
        };
        (t("#tpfdrive").addEventListener("click", (t) => {
          const e = t.target.closest("button[data-v]");
          if (!e) return;
          const n = "resection" === e.dataset.v ? "resection" : +e.dataset.v,
            a = "resection" === n && "sphere" !== m.pfKernel;
          ((m.pfDrive = n), a && (m.pfKernel = "sphere"), g(), vt(), Tt(), Dt(), L && L.dirty(), a ? Pt(!0) : It());
        }),
          n("#tpfkernel", "pfKernel", (t) => t, !0),
          n("#tpfview", "pfView", (t) => t, !1),
          n("#tpfagg", "pfAgg", (t) => t, !1),
          n("#tpfsort", "pfSort", (t) => t, !1),
          n("#tpfkind", "pfKind", (t) => t, !1),
          t("#tpfrad").addEventListener("input", (t) => {
            ((m.pfRadius = +t.target.value), g(), vt(), Tt(), Dt(), L && L.dirty(), Pt(!1));
          }),
          t("#tpfhide0").addEventListener("click", () => {
            ((m.pfHideZero = !m.pfHideZero), g(), vt(), It());
          }),
          t("#tpfcatmenu").addEventListener("change", (t) => {
            const e = t.target.closest("input[type=checkbox][data-pfcat]");
            if (!e) return;
            const n = new Set(m.pfHideCats);
            (e.checked ? n.delete(e.value) : n.add(e.value), (m.pfHideCats = [...n]), g(), It());
          }),
          t("#tpfcatmenu").addEventListener("click", (t) => {
            const n = t.target.closest("[data-pfcatall]");
            if (!n) return;
            const a = "1" === n.dataset.pfcatall,
              s = new Set(m.pfHideCats);
            (e("#tpfcatmenu input[data-pfcat]").forEach((t) => {
              ((t.checked = a), a ? s.delete(t.value) : s.add(t.value));
            }),
              (m.pfHideCats = [...s]),
              g(),
              It());
          }),
          t("#tpfcsv").addEventListener("click", () => {
            const t = Ot();
            if (!t || !Z) return;
            const e = AtlasLib.pushforwardCSV(t.maps, {
                label: ut(),
                mni: Z.query.mni.map((t) => Math.round(t)),
                kernel: Z.query.kernel,
                radius: Z.query.radius,
                drive: m.pfDrive,
              }),
              n = new Blob([e], { type: "text/csv;charset=utf-8" }),
              a = Object.assign(document.createElement("a"), {
                href: URL.createObjectURL(n),
                download: `tms_pushforward_${Z.query.mni.map((t) => Math.round(t)).join("_")}.csv`,
              });
            (a.click(), setTimeout(() => URL.revokeObjectURL(a.href), 1e3));
          }),
          t("#tpfjson").addEventListener("click", () => {
            const e = Ot();
            if (!e || !Z) return;
            const n = t("#tpfjson"),
              a = JSON.stringify(
                {
                  spot: { label: ut(), mni: Z.query.mni, region: window.Atlas?.regionAt?.(Z.query.mni) || null },
                  kernel: Z.query.kernel,
                  radius_mm: Z.query.radius,
                  drive: m.pfDrive,
                  pinned: tt ? { label: tt.label, mni: tt.mni, drive: tt.drive, kernel: tt.kernel, radius_mm: tt.radius } : null,
                  stats: {
                    l2_norm: e.stats.l2Norm,
                    n_reached: e.stats.nReached,
                    n_total: e.stats.nTotal,
                    cosine_to_pinned: e.stats.cosine,
                    delta_norm: e.stats.deltaNorm,
                  },
                  vector: e.maps.map((t) => ({
                    id: t.id,
                    condition: t.condition,
                    kind: t.kind,
                    category: t.category,
                    short: t.short,
                    leader: t.leader,
                    strength: t.eff,
                    value: t.effVal,
                    coverage: t.coverage,
                    delta: t.delta,
                    sign: t.sign,
                  })),
                },
                null,
                2,
              ),
              s = () => {
                ((n.textContent = "Copied"),
                  setTimeout(() => {
                    n.textContent = "Copy JSON";
                  }, 1400));
              };
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(a).then(s).catch(s);
            else {
              const t = new Blob([a], { type: "application/json" }),
                e = Object.assign(document.createElement("a"), { href: URL.createObjectURL(t), download: "tms_pushforward.json" });
              (e.click(), setTimeout(() => URL.revokeObjectURL(e.href), 1e3), s());
            }
          }),
          t("#tpfdetail").addEventListener("click", (t) => {
            if (t.target.closest("[data-pfclose]")) return ((et = ""), void Kt(null));
            const e = t.target.closest("[data-pfopen]");
            e && ot(+e.dataset.pfopen, ft());
          }));
        let a = 0;
        "undefined" != typeof ResizeObserver &&
          new ResizeObserver((t) => {
            const e = Math.round(t[0].contentRect.width);
            e && Math.abs(e - a) > 12 && ((a = e), It());
          }).observe(t("#tpfplot"));
        (vt(), gt());
      })(),
      jt());
  }
  function vt() {
    const n = (t, n) => e(`${t} button`).forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.v === String(n))));
    (n("#tpfdrive", m.pfDrive),
      n("#tpfkernel", m.pfKernel),
      n("#tpfview", m.pfView),
      n("#tpfagg", m.pfAgg),
      n("#tpfsort", m.pfSort),
      n("#tpfkind", m.pfKind));
    const a = t("#tpfrad");
    a && (a.value = String(m.pfRadius));
    const s = t("#tpfradv");
    s &&
      (s.textContent =
        0 === m.pfRadius ? "0 mm (point)" : "gaussian" === m.pfKernel ? `${m.pfRadius} mm (σ ${m.pfRadius / 2})` : `${m.pfRadius} mm`);
    const i = t("#tpfhide0");
    i && i.setAttribute("aria-pressed", String(m.pfHideZero));
    const o = t("#tpfagggroup");
    o && (o.hidden = "maps" === m.pfView);
    const r = t("#tpfsortgroup");
    r && (r.hidden = "radar" === m.pfView);
    const l = t("#tpfeq");
    l && (l.textContent = v() ? "y(x₀) = +C_lesion·w − C_func·w" : -1 === m.pfDrive ? "y(x₀) = −C · w(x₀)" : "y(x₀) = +C · w(x₀)");
    const d = t("#tcoilkey"),
      c = t("#tcoilkeylbl");
    (d && d.classList.toggle("resect", v()), c && (c.textContent = v() ? "Resection cavity" : "Stimulation kernel"));
  }
  function gt() {
    const e = t("#tpfpinned");
    if (!e) return;
    if (!tt) return ((e.hidden = !0), void (e.innerHTML = ""));
    e.hidden = !1;
    const a = tt.mni.map((t) => AtlasLib.signed(Math.round(t))).join(", "),
      s = "resection" === tt.drive ? "⊘ resection" : -1 === tt.drive ? "−" : "+";
    e.innerHTML = `<span class="tlabel">Pinned A</span><span class="tpinname">${n(tt.label)}</span><span class="mono">${a} mm · ${s} · ${tt.kernel} ${tt.radius} mm</span><span class="seg"><button type="button" data-delta aria-pressed="${m.pfDelta}" title="Show differential pushforward y(current) − y(pinned A)">Show Δ (B − A)</button><button type="button" data-unpin title="Clear pinned reference spot">×</button></span>`;
  }
  function bt() {
    const e = t("#tsitejump");
    if (!e || !C) return;
    const a = [...U.keys()].sort((t, e) => d3.descending(U.get(t).counted, U.get(e).counted) || d3.descending(U.get(t).n, U.get(e).n)),
      s = new Set(a),
      i = [...C.keys()].filter((t) => !s.has(t)),
      o = (t) => {
        const e = C.get(t),
          a = U.get(t),
          s = a ? ` (${a.counted}/${a.n})` : "";
        return `<option value="${n(t)}"${t === m.site ? " selected" : ""}>${n(e.label)}${s}</option>`;
      };
    ((e.innerHTML =
      `<option value="">${m.site ? "Clinical targets…" : "Custom spot · jump to target…"}</option>` +
      (a.length ? `<optgroup label="${n(pt())}">${a.map(o).join("")}</optgroup>` : "") +
      (i.length ? `<optgroup label="Other guideline targets">${i.map(o).join("")}</optgroup>` : "")),
      (e.value = m.site || ""));
  }
  function yt() {
    (j && Wt(), qt(), Ut(ct()), bt());
  }
  const wt =
      "\n    attribute vec3 aInfl; attribute vec3 aNormal; attribute vec3 aInflN; attribute float aKind; attribute float aShow; attribute float aHas; attribute float aSel;\n    uniform float uScale; uniform float uMorph; uniform float uGlassA; uniform float uHemi; uniform float uRing; uniform float uDot;\n    varying float vKind; varying float vFace; varying float vSize; varying float vHas; varying float vSel;\n    void main() {\n      vec3 p = mix(position, aInfl, uMorph);\n      vec3 nn = normalize(mix(aNormal, aInflN, uMorph));\n      vec4 mv = modelViewMatrix * vec4(p, 1.0);\n      vec3 n = normalize(normalMatrix * nn);\n      float face = smoothstep(-0.05, 0.3, dot(n, normalize(-mv.xyz)));\n      vFace = mix(face, 0.35 + 0.65 * face, uGlassA);\n      vKind = aKind; vHas = aHas; vSel = aSel;\n      bool keep = aShow > 0.5 && (uHemi == 0.0 || sign(p.x) == uHemi);\n      float r = aKind > 0.5 ? uDot : uRing;\n      vSize = keep ? clamp(2.0 * r * uScale / -mv.z, 6.0, 512.0) : 0.0;\n      gl_PointSize = vSize;\n      gl_Position = projectionMatrix * mv;\n    }",
    Mt =
      "\n    varying float vKind; varying float vFace; varying float vSize; varying float vHas; varying float vSel;\n    void main() {\n      if (vSize < 1.0 || vFace < 0.01) discard;\n      vec2 q = gl_PointCoord * 2.0 - 1.0;\n      float r = length(q), px = 2.0 / vSize;\n      vec3 light = vSel > 0.5 ? vec3(0.45, 0.85, 1.0) : vHas > 0.5 ? vec3(0.95, 0.93, 0.88) : vec3(0.58, 0.60, 0.62);\n      float line, halo;\n      if (vKind < 0.5) {\n        float w = (vSel > 0.5 ? 1.6 : 1.0) * px, d = abs(r - (1.0 - 3.5 * px));\n        line = 1.0 - smoothstep(w, w + px, d);\n        halo = 1.0 - smoothstep(w + 1.5 * px, w + 2.5 * px, d);\n      } else {\n        line = 1.0 - smoothstep(1.0 - 3.0 * px, 1.0 - 2.0 * px, r);\n        halo = 1.0 - smoothstep(1.0 - px, 1.0, r);\n      }\n      float a = halo * vFace * (vHas > 0.5 || vSel > 0.5 ? 1.0 : 0.7);\n      if (a < 0.01) discard;\n      gl_FragColor = vec4(mix(vec3(0.03, 0.04, 0.05), light, line / max(halo, 1e-3)), a);\n    }",
    xt = () => !t("#tab-tms").hidden;
  function $t() {
    const e = t("#tconngroup");
    if (!e || !L) return;
    const n = L.getMode(),
      a = "glass" === n || "smooth" === n;
    (e.classList.toggle("dim", !a), a && m.conn && !V && kt(), "smooth" === n && _ && St());
  }
  async function kt() {
    if (!V && L && N) {
      V = !0;
      try {
        const e = await L.loadConnectome();
        N.setConnectome(e);
        const n = t("#tconnN");
        (n &&
          ((n.max = String(e.n)),
          m.connN > e.n && ((m.connN = e.n), (n.value = String(m.connN)), (t("#tconnNv").textContent = String(m.connN)))),
          N.setConnCount(m.connN),
          N.setConnState(m.conn, m.connA));
      } catch (t) {
        V = !1;
      }
    }
  }
  function St() {
    if (!(L && N && N.hasVolume && F)) return;
    _ = !1;
    const t = ++K;
    L.blurVolume(F, L.getFWHM(), 1, (e) => {
      t === K && N && N.setVolumeBytes(e);
    });
  }
  function Tt() {
    if (!(B && L && N && G)) return;
    const t = AtlasLib.vox2mm(G, L.vol.A),
      e = L.U.uMorph.value,
      n = v() ? 16737123 : 7592447;
    if (D) {
      const t = e < 0.05 && m.pfRadius > 0;
      ((D.visible = t), D.material.color.setHex(n), t && D.scale.setScalar(m.pfRadius));
    }
    if ((N.setSpot && N.setSpot(t, e < 0.05 ? m.pfRadius : 0, n), e < 0.01)) return (B.position.set(...t), void (B.visible = !0));
    const a = N.pial,
      s = N.infl,
      i = a.length / 3;
    let o = -1,
      r = 64;
    for (let e = 0; e < i; e++) {
      const n = a[3 * e] - t[0],
        s = a[3 * e + 1] - t[1],
        i = a[3 * e + 2] - t[2],
        l = n * n + s * s + i * i;
      l < r && ((r = l), (o = e));
    }
    if (((B.visible = o >= 0), o >= 0)) {
      const t = 3 * o;
      B.position.set(a[t] + (s[t] - a[t]) * e, a[t + 1] + (s[t + 1] - a[t + 1]) * e, a[t + 2] + (s[t + 2] - a[t + 2]) * e);
    }
  }
  let Et = -1;
  function Ct() {
    if (!z || !N || !L) return;
    const t = L.U.uMorph.value;
    if (Math.abs(t - Et) < 1e-4) return;
    Et = t;
    const e = N.pial,
      n = N.infl;
    for (let a = 0; a < z.length; a++) z[a] = e[a] + (n[a] - e[a]) * t;
    ((P.geometry.attributes.position.needsUpdate = !0), P.geometry.computeBoundingSphere(), P.geometry.computeBoundingBox(), Tt());
  }
  function At(e) {
    const n = t("#tview");
    if (!e || !e.explorerBrain || !e.vol)
      return void (n.innerHTML = '<div class="load">The 3D brain needs WebGL, which is off in this browser. The slices and the pushforward still work.</div>');
    ((L = e),
      (b = new THREE.Scene()),
      (N = L.explorerBrain()),
      b.add(N.group),
      (function () {
        const t = N.pial,
          e = N.pialN,
          n = N.infl,
          a = N.inflN,
          s = t.length / 3,
          o = L.frame.center,
          { A: r, shape: l } = L.vol,
          d = [0, 1, 2].map((t) => Math.abs(r[t][t]));
        for (const c of C.values()) {
          let p = 0,
            f = 1 / 0;
          for (let e = 0; e < s; e++) {
            const n = t[3 * e] - c.mni[0],
              a = t[3 * e + 1] - c.mni[1],
              s = t[3 * e + 2] - c.mni[2],
              i = n * n + a * a + s * s;
            i < f && ((f = i), (p = e));
          }
          ((c.v = p),
            (c.p = [t[3 * p], t[3 * p + 1], t[3 * p + 2]]),
            (c.infl = [n[3 * p], n[3 * p + 1], n[3 * p + 2]]),
            (c.moved = Math.sqrt(f)));
          const u = new THREE.Vector3(e[3 * p], e[3 * p + 1], e[3 * p + 2]).normalize();
          (u.dot(new THREE.Vector3(...c.p).sub(o)) < 0 && u.negate(), (c.n = u));
          const h = new THREE.Vector3(a[3 * p], a[3 * p + 1], a[3 * p + 2]).normalize();
          (h.dot(new THREE.Vector3(...c.infl).sub(o)) < 0 && h.negate(), (c.inflN = h));
          const m = [];
          for (let e = 0; e < s; e++) {
            const n = t[3 * e] - c.p[0],
              a = t[3 * e + 1] - c.p[1],
              s = t[3 * e + 2] - c.p[2];
            n * n + a * a + s * s <= 100 && m.push(e);
          }
          c.vnear = Int32Array.from(m);
          const v = c.p.map((t, e) => (t - r[e][3]) / r[e][e]);
          c.f = v;
          const g = v.map((t, e) => Math.max(0, Math.floor(t - i / d[e]))),
            b = v.map((t, e) => Math.min(l[e] - 1, Math.ceil(t + i / d[e]))),
            y = [];
          for (let t = g[0]; t <= b[0]; t++)
            for (let e = g[1]; e <= b[1]; e++)
              for (let n = g[2]; n <= b[2]; n++) {
                const a = (t - v[0]) * d[0],
                  s = (e - v[1]) * d[1],
                  i = (n - v[2]) * d[2];
                a * a + s * s + i * i <= 100 && y.push(AtlasLib.vidx(t, e, n, l));
              }
          c.xnear = Int32Array.from(y);
        }
        (($ = new Uint16Array(s)), (S = new Int32Array(s)));
        const c = l[0] * l[1] * l[2];
        ((k = new Uint16Array(c)), (T = new Int32Array(c)));
      })(),
      (z = new Float32Array(N.pial)));
    const a = new THREE.BufferGeometry();
    (a.setIndex(new THREE.BufferAttribute(N.faces, 1)),
      a.setAttribute("position", new THREE.BufferAttribute(z, 3)),
      (P = new THREE.Mesh(a, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))),
      (B = new THREE.Group()));
    const s = new THREE.Mesh(
        new THREE.SphereGeometry(1.8, 16, 12),
        new THREE.MeshBasicMaterial({ color: 16777215, depthTest: !1, transparent: !0 }),
      ),
      o = new THREE.Mesh(
        new THREE.SphereGeometry(4.6, 20, 14),
        new THREE.MeshBasicMaterial({ color: 15525594, depthTest: !1, transparent: !0, opacity: 0.22 }),
      );
    ((D = new THREE.Mesh(
      new THREE.SphereGeometry(1, 22, 14),
      new THREE.MeshBasicMaterial({ color: 7592447, transparent: !0, opacity: 0.14, depthWrite: !1, wireframe: !0 }),
    )),
      (D.renderOrder = 9),
      B.add(D, o, s),
      (B.renderOrder = 10),
      (s.renderOrder = 11),
      (o.renderOrder = 10),
      b.add(B));
    const r = [...C.keys()],
      d = r.length,
      c = new THREE.BufferGeometry();
    (c.setAttribute(
      "position",
      new THREE.BufferAttribute(
        Float32Array.from(
          r.flatMap((t) => {
            const e = C.get(t);
            return [0, 1, 2].map((t) => e.p[t] + 1.5 * e.n.getComponent(t));
          }),
        ),
        3,
      ),
    ),
      c.setAttribute(
        "aInfl",
        new THREE.BufferAttribute(
          Float32Array.from(
            r.flatMap((t) => {
              const e = C.get(t);
              return [0, 1, 2].map((t) => e.infl[t] + 1.5 * e.inflN.getComponent(t));
            }),
          ),
          3,
        ),
      ),
      c.setAttribute("aNormal", new THREE.BufferAttribute(Float32Array.from(r.flatMap((t) => C.get(t).n.toArray())), 3)),
      c.setAttribute("aInflN", new THREE.BufferAttribute(Float32Array.from(r.flatMap((t) => C.get(t).inflN.toArray())), 3)),
      c.setAttribute(
        "aKind",
        new THREE.BufferAttribute(
          Float32Array.from(r, (t) => ("image" === C.get(t).method ? 1 : 0)),
          1,
        ),
      ));
    for (const t of ["aShow", "aHas", "aSel"]) c.setAttribute(t, new THREE.BufferAttribute(new Float32Array(d), 1));
    ((j = new THREE.Points(
      c,
      new THREE.ShaderMaterial({
        uniforms: {
          uScale: L.U.uScale,
          uMorph: L.U.uMorph,
          uGlassA: L.U.uGlassA,
          uHemi: L.U.uHemi,
          uRing: { value: i },
          uDot: { value: 2.6 },
        },
        vertexShader: wt,
        fragmentShader: Mt,
        transparent: !0,
        depthTest: !1,
        depthWrite: !1,
      }),
    )),
      (j.frustumCulled = !1),
      (j.renderOrder = 8),
      (j.userData.keys = r),
      b.add(j),
      (x = L.frame.center.clone()));
    const p = 1.35 * L.frame.R;
    ((y = new THREE.PerspectiveCamera(L.frame.FOV, 1, 1, 6e3)),
      y.up.set(0, 0, 1),
      y.position.copy(x).add(new THREE.Vector3(...l.left).normalize().multiplyScalar(p)),
      (w = new THREE.OrbitControls(y, n)),
      w.target.copy(x),
      (w.enableDamping = !0),
      (w.dampingFactor = 0.09),
      (w.minDistance = 0.3 * p),
      (w.maxDistance = 2.5 * p),
      (w.autoRotateSpeed = 1.1),
      w.update(),
      (n.innerHTML = ""),
      (n.style.touchAction = "none"),
      (M = new THREE.Raycaster()),
      (M.params.Points.threshold = 7));
    let f = null;
    (n.addEventListener("pointerdown", (t) => {
      ((f = { x: t.clientX, y: t.clientY }), w.autoRotate && ((w.autoRotate = !1), Ht("")));
    }),
      n.addEventListener("pointermove", (t) => {
        t.buttons || Gt(Rt(t), t);
      }),
      n.addEventListener("pointerleave", () => Gt("", null)),
      n.addEventListener("pointerup", (e) => {
        if (!f || Math.hypot(e.clientX - f.x, e.clientY - f.y) > 5) return void (f = null);
        f = null;
        const n = Rt(e);
        if (n) return void Jt(n === m.site ? "" : n);
        const a = (function (e) {
          if (!P || !L) return -1;
          Ct();
          const n = t("#tview"),
            a = n.getBoundingClientRect();
          M.setFromCamera({ x: ((e.clientX - a.left) / a.width) * 2 - 1, y: -(((e.clientY - a.top) / a.height) * 2 - 1) }, y);
          const s = M.intersectObject(P, !1)[0];
          if (!s) return -1;
          const i = s.face,
            o = s.point;
          let r = i.a,
            l = 1 / 0;
          for (const t of [i.a, i.b, i.c]) {
            const e = (z[3 * t] - o.x) ** 2 + (z[3 * t + 1] - o.y) ** 2 + (z[3 * t + 2] - o.z) ** 2;
            e < l && ((l = e), (r = t));
          }
          return r;
        })(e);
        a >= 0 &&
          ((m.site = ""),
          g(),
          (G = AtlasLib.mm2vox([N.pial[3 * a], N.pial[3 * a + 1], N.pial[3 * a + 2]], L.vol.A, L.vol.shape)),
          yt(),
          Tt(),
          Dt(),
          L.dirty(),
          Pt(!0));
      }));
    (L.addView({
      el: n,
      scene: b,
      cam: y,
      ctl: w,
      active: xt,
      hemi: () => I,
      tick: () => Math.abs(L.U.uMorph.value - Et) >= 1e-4 && (Ct(), !0),
    }),
      Ht("left"),
      $t());
  }
  function Rt(e) {
    if (!j || !L) return "";
    const n = t("#tview").getBoundingClientRect();
    M.setFromCamera({ x: ((e.clientX - n.left) / n.width) * 2 - 1, y: -(((e.clientY - n.top) / n.height) * 2 - 1) }, y);
    const a = j.userData.keys,
      s = j.geometry.attributes.aShow.array,
      i = L.U.uMorph.value,
      o = L.U.uGlassA.value > 0.5;
    let r = "",
      l = 9;
    const d = new THREE.Vector3(),
      c = new THREE.Vector3(),
      p = new THREE.Vector3();
    return (
      a.forEach((t, e) => {
        if (s[e] < 0.5) return;
        const n = C.get(t);
        if (
          (d.set(n.p[0] + (n.infl[0] - n.p[0]) * i, n.p[1] + (n.infl[1] - n.p[1]) * i, n.p[2] + (n.infl[2] - n.p[2]) * i),
          I && Math.sign(d.x) !== I)
        )
          return;
        if ((c.copy(n.n).lerp(n.inflN, i).normalize(), p.copy(y.position).sub(d), !o && c.dot(p) <= 0)) return;
        const a = M.ray.distanceToPoint(d);
        a < l && ((l = a), (r = t));
      }),
      r
    );
  }
  function Ht(t) {
    e("#tviewbar .tgroup:first-child button").forEach((e) => e.setAttribute("aria-pressed", String(e.dataset.v === t)));
  }
  function Lt(t) {
    if (!w) return;
    if ("spin" === t) return ((w.autoRotate = !w.autoRotate && !f), Ht(w.autoRotate ? "spin" : ""), void L.dirty());
    if (((w.autoRotate = !1), (I = ((t) => ("lmed" === t ? -1 : "rmed" === t ? 1 : 0))(t)), N && N.setHemi(I), P)) {
      const t = N.mesh.geometry.index.count / 2;
      P.geometry.setDrawRange(1 === I ? t : 0, I ? t : 1 / 0);
    }
    const e = y.position.distanceTo(w.target);
    (y.position.copy(x).add(new THREE.Vector3(...l[t]).normalize().multiplyScalar(e)), w.target.copy(x), w.update(), Ht(t), L.dirty());
  }
  const Nt = (t) => AtlasLib.mapColor(t / q, 0.5 / q);
  function jt() {
    const e = t("#tslices"),
      n = st();
    if (!n || !e) return void (e && (e.innerHTML = ""));
    const [a, s, i] = n.shape,
      o = [
        { key: "ax", name: "Axial", w: a, h: s, axis: "z", l: "L", r: "R" },
        { key: "co", name: "Coronal", w: a, h: i, axis: "y", l: "L", r: "R" },
        { key: "sa", name: "Sagittal", w: s, h: i, axis: "x", l: "P", r: "A" },
      ];
    e.innerHTML = "";
    for (const a of o) {
      const s = document.createElement("div");
      ((s.className = "slice"),
        (s.innerHTML = `<div class="simg"><canvas width="${a.w}" height="${a.h}" style="aspect-ratio:${a.w}/${a.h}"></canvas>\n        <svg viewBox="0 0 ${a.w} ${a.h}" preserveAspectRatio="none"></svg></div>\n        <span class="cl tl"></span><span class="cl lft">${a.l}</span><span class="cl rgt">${a.r}</span>`),
        e.append(s));
      const i = t("canvas", s),
        o = i.getContext("2d");
      W[a.key] = { ...a, canvas: i, ctx: o, img: o.createImageData(a.w, a.h), svg: t("svg", s), label: t(".tl", s) };
      const r = (t) => {
          const e = i.getBoundingClientRect(),
            s = Math.min(a.w - 1, Math.max(0, Math.floor(((t.clientX - e.left) / e.width) * a.w))),
            o = a.h - 1 - Math.min(a.h - 1, Math.max(0, Math.floor(((t.clientY - e.top) / e.height) * a.h))),
            r = (G || AtlasLib.mm2vox([-41, 16, 54], n.A, n.shape)).slice();
          return (
            "ax" === a.key && ((r[0] = s), (r[1] = o)),
            "co" === a.key && ((r[0] = s), (r[2] = o)),
            "sa" === a.key && ((r[1] = s), (r[2] = o)),
            r
          );
        },
        l = (t, e) => {
          (m.site && ((m.site = ""), g(), yt()), (G = t), Tt(), Dt(), L && L.dirty(), Pt(e));
        };
      let d = !1,
        c = 0,
        p = null;
      (s.addEventListener("pointerdown", (t) => {
        ((d = !0), s.setPointerCapture(t.pointerId), l(r(t), !1));
      }),
        s.addEventListener("pointermove", (t) => {
          d &&
            ((p = r(t)),
            c ||
              (c = requestAnimationFrame(() => {
                ((c = 0), p && l(p, !1));
              })));
        }));
      const f = () => {
        d && ((d = !1), Pt(!0));
      };
      (s.addEventListener("pointerup", f), s.addEventListener("pointercancel", f));
    }
  }
  const Bt = (t, e) => {
    const n = document.createElementNS("http://www.w3.org/2000/svg", t);
    for (const t in e) n.setAttribute(t, e[t]);
    return n;
  };
  function Dt() {
    const e = st();
    if (!e) return;
    if ((W.ax || jt(), !W.ax)) return;
    const { T1: a, A: s, shape: o } = e;
    G || (G = AtlasLib.mm2vox([-41, 16, 54], s, o));
    const [r, l, d] = G,
      c = AtlasLib.vox2mm(G, s),
      p = Math.abs(s[0][0]);
    ["#tx", "#ty", "#tz"].forEach((e, n) => {
      const a = t(e);
      a && document.activeElement !== a && (a.value = Math.round(c[n]));
    });
    const f = [null];
    for (let t = 1; t <= q; t++) f.push(Nt(t));
    for (const t of ["ax", "co", "sa"]) {
      const e = W[t],
        n = e.img.data;
      for (let s = 0; s < e.h; s++) {
        const i = e.h - 1 - s;
        for (let c = 0; c < e.w; c++) {
          const p = "ax" === t ? AtlasLib.vidx(c, i, d, o) : "co" === t ? AtlasLib.vidx(c, l, i, o) : AtlasLib.vidx(r, c, i, o),
            u = a[p],
            h = 4 * (s * e.w + c),
            m = k ? k[p] : 0;
          let v = u,
            g = u,
            b = u;
          if (m > 0 && f[m]) {
            const t = f[m],
              e = 0.9;
            ((v = u * (1 - e) + 255 * t[0] * e), (g = u * (1 - e) + 255 * t[1] * e), (b = u * (1 - e) + 255 * t[2] * e));
          }
          ((n[h] = v), (n[h + 1] = g), (n[h + 2] = b), (n[h + 3] = 255));
        }
      }
      (e.ctx.putImageData(e.img, 0, 0), e.svg.replaceChildren());
      const u = ("sa" === t ? l : r) + 0.5,
        h = e.h - 1 - ("ax" === t ? l : d) + 0.5,
        g = (t, n, a, s) =>
          e.svg.append(
            Bt("line", {
              x1: t,
              y1: n,
              x2: a,
              y2: s,
              stroke: "#f3f0fa",
              "stroke-opacity": 0.55,
              "stroke-width": 1,
              "vector-effect": "non-scaling-stroke",
              "stroke-dasharray": "3 3",
            }),
          );
      if ((g(0, h, e.w, h), g(u, 0, u, e.h), m.pfRadius > 0)) {
        const t = m.pfRadius / p,
          n = v() ? "#ff6363" : "#73d9ff",
          a = v() ? "rgba(255,99,99,0.14)" : "rgba(115,217,255,0.10)";
        "gaussian" === m.pfKernel
          ? (e.svg.append(
              Bt("circle", {
                cx: u,
                cy: h,
                r: 0.5 * t,
                fill: a,
                stroke: n,
                "stroke-opacity": 0.85,
                "stroke-width": 1.2,
                "vector-effect": "non-scaling-stroke",
              }),
            ),
            e.svg.append(
              Bt("circle", {
                cx: u,
                cy: h,
                r: t,
                fill: "none",
                stroke: n,
                "stroke-opacity": 0.55,
                "stroke-width": 1.1,
                "stroke-dasharray": "3 2",
                "vector-effect": "non-scaling-stroke",
              }),
            ))
          : e.svg.append(
              Bt("circle", {
                cx: u,
                cy: h,
                r: t,
                fill: a,
                stroke: n,
                "stroke-opacity": 0.85,
                "stroke-width": 1.3,
                "stroke-dasharray": v() ? "2 2" : "4 2",
                "vector-effect": "non-scaling-stroke",
              }),
            );
      }
      for (const [n, a] of U) {
        const o = C.get(n);
        if (!o || !o.f) continue;
        const r = o.f,
          l = "ax" === t ? 2 : "co" === t ? 1 : 0,
          d = (r[l] - G[l]) * Math.abs(s[l][l]),
          c = ("sa" === t ? r[1] : r[0]) + 0.5,
          f = e.h - 1 - ("ax" === t ? r[1] : r[2]) + 0.5,
          u = n === m.site || n === O ? "#73d9ff" : a.counted ? "#f3f0fa" : "#94999e",
          h = Bt("g", { opacity: a.counted || n === m.site ? 1 : 0.75 });
        if ("image" === o.method) {
          if (Math.abs(d) > 3) continue;
          h.append(
            Bt("circle", { cx: c, cy: f, r: 1.3, fill: u, stroke: "#111015", "stroke-width": 1.2, "vector-effect": "non-scaling-stroke" }),
          );
        } else {
          if (Math.abs(d) >= i) continue;
          const t = Math.sqrt(100 - d * d) / p;
          (h.append(
            Bt("circle", {
              cx: c,
              cy: f,
              r: t,
              fill: "none",
              stroke: "#111015",
              "stroke-width": 3.5,
              "vector-effect": "non-scaling-stroke",
            }),
          ),
            h.append(
              Bt("circle", {
                cx: c,
                cy: f,
                r: t,
                fill: "none",
                stroke: u,
                "stroke-width": n === m.site ? 2 : 1.4,
                "vector-effect": "non-scaling-stroke",
              }),
            ));
        }
        e.svg.append(h);
      }
      const b = "ax" === t ? c[2] : "co" === t ? c[1] : c[0];
      e.label.textContent = `${e.axis} = ${AtlasLib.signed(b)}`;
    }
    const u = k ? k[AtlasLib.vidx(r, l, d, o)] : 0,
      h = [...U.keys()].filter((t) => {
        const e = C.get(t).p;
        return e && Math.hypot(e[0] - c[0], e[1] - c[1], e[2] - c[2]) <= i;
      }),
      g = window.Atlas && window.Atlas.regionAt ? window.Atlas.regionAt(c) : null;
    t("#tcursor").innerHTML =
      `<span class="xyz mono">${c.map((t) => AtlasLib.signed(Math.round(t))).join(", ")} mm</span>` +
      (g ? `<span>Region: <b>${n(g)}</b></span>` : "") +
      `<span>${u} ${1 === u ? "study" : "studies"} with a benefit within 10 mm${h.length ? ": " + h.map((t) => n(C.get(t).label)).join(" · ") : ""}</span>`;
  }
  function Pt(t = !1) {
    if (!R || !xt()) return;
    if (!window.Atlas && !window.ATLAS_STATIC) return;
    clearTimeout(Q);
    const e = async () => {
      const t = ft().map((t) => Math.round(10 * t) / 10),
        e = `${t.join(",")}|${m.pfRadius}|${m.pfKernel}`;
      if (at.has(e)) return ((Z = at.get(e)), (J = !1), (X = ""), zt(), void It());
      const n = ++Y;
      ((J = !0), (X = ""), Z || It());
      const a = "/api/pushforward?" + new URLSearchParams({ x: t[0], y: t[1], z: t[2], radius: m.pfRadius, kernel: m.pfKernel });
      try {
        const t = await ((t) =>
          window.Atlas && window.Atlas.getJSON
            ? window.Atlas.getJSON(t)
            : window.ATLAS_STATIC
              ? window.ATLAS_STATIC.get(t)
              : fetch(t).then((e) => {
                  if (!e.ok) throw new Error(`${t}: HTTP ${e.status}`);
                  return e.json();
                }))(a);
        if (n !== Y) return;
        (at.set(e, t), at.size > 48 && at.delete(at.keys().next().value), (Z = t), (J = !1), zt(), It());
      } catch (t) {
        if (n !== Y) return;
        ((J = !1), (X = t.message), It());
      }
    };
    t ? e() : (Q = setTimeout(e, 65));
  }
  function zt() {
    if (!Z || !Z.maps) return;
    const e = window.Atlas && window.Atlas.orderOf ? window.Atlas.orderOf("cats") : [],
      a = [...new Set(Z.maps.map((t) => t.category))],
      s = [...e.filter((t) => a.includes(t)), ...a.filter((t) => !e.includes(t)).sort()],
      i = s.join("|");
    if (i === nt) return;
    nt = i;
    const o = new Set(m.pfHideCats);
    t("#tpfcatmenu").innerHTML =
      s
        .map(
          (t) =>
            `<label><input type="checkbox" data-pfcat value="${n(t)}"${o.has(t) ? "" : " checked"}><i class="cdot" style="--c:${it(t)}"></i> ${n(t)}</label>`,
        )
        .join("") +
      '<div class="menuall"><button type="button" data-pfcatall="1">All</button><button type="button" data-pfcatall="0">None</button></div>';
  }
  function Ot() {
    if (!Z || !Z.inside_brain) return null;
    const t = (function () {
      if (!Z || !Z.maps) return null;
      const t = new Set(Z.maps.map((t) => t.category)),
        e = new Set(m.pfHideCats);
      return new Set([...t].filter((t) => !e.has(t)));
    })();
    if (t && 0 === t.size)
      return {
        maps: [],
        conditions: [],
        stats: {
          nTotal: 0,
          nReached: 0,
          nConditions: 0,
          nConditionsReached: 0,
          l2Norm: 0,
          maxAbs: 0,
          cosine: null,
          deltaNorm: null,
          topPos: null,
          topNeg: null,
          topShift: null,
        },
      };
    const e = window.Atlas && window.Atlas.orderOf ? window.Atlas.orderOf("dis") : [];
    return AtlasLib.pushforwardSummary(Z.maps, {
      drive: m.pfDrive,
      kind: m.pfKind,
      showProp: !window.Atlas || !window.Atlas.showProp || window.Atlas.showProp(),
      categories: t,
      refMaps: tt ? tt.maps : null,
      refDrive: tt ? tt.drive : 1,
      condOrder: e,
    });
  }
  function It() {
    if (!R) return;
    vt();
    const e = t("#tpfplot"),
      i = t("#tpfstats"),
      o = t("#tpfcatkey");
    if (!e) return;
    if (X)
      return (
        (i.innerHTML = ""),
        (o.innerHTML = ""),
        (e.innerHTML = `<p class="fnote">Pushforward unavailable: ${n(X)}</p>`),
        void Kt(null)
      );
    if (!Z)
      return (
        (i.innerHTML = J ? "Computing pushforward across all maps…" : ""),
        (o.innerHTML = ""),
        (e.innerHTML = `<p class="fnote">${J ? "Computing pushforward…" : "Select a spot on the brain or slices to compute its pushforward."}</p>`),
        void Kt(null)
      );
    if (!Z.inside_brain || !Z.query.voxels)
      return (
        (i.innerHTML = "<span>0 brain voxels in kernel</span>"),
        (o.innerHTML = ""),
        (e.innerHTML =
          '<p class="fnote">This spot sits outside the brain mask (0 voxels in kernel). Increase coil radius or click on the cortex.</p>'),
        void Kt(null)
      );
    const r = Ot(),
      l = r.stats,
      d = !(!tt || !m.pfDelta),
      c = "resection" === (p = m.pfDrive) ? "⊘ resection" : -1 === p ? "−1 (inhib.)" : "+1 (excit.)";
    var p;
    const f = [
      `<span><b>‖y‖₂</b> ${l.l2Norm.toFixed(2)}</span>`,
      `<span><b>${l.nReached}</b>/${l.nTotal} maps reached · <b>${l.nConditionsReached}</b>/${l.nConditions} conditions</span>`,
      `<span>${Z.query.voxels} vox · ${c}</span>`,
    ];
    if (
      (l.topPos && f.push(`<span class="tpfpos">Max +: ${n(l.topPos.condition)} (${AtlasLib.fmt(l.topPos.peak)})</span>`),
      l.topNeg && f.push(`<span class="tpfneg">Max −: ${n(l.topNeg.condition)} (${AtlasLib.fmt(l.topNeg.peak)})</span>`),
      tt &&
        (null != l.cosine && f.push(`<span class="tpfpinm">cos(B,A) ${AtlasLib.fmt(l.cosine)}</span>`),
        null != l.deltaNorm && f.push(`<span class="tpfpinm">‖Δ‖₂ ${l.deltaNorm.toFixed(2)}</span>`),
        l.topShift && f.push(`<span class="tpfpinm">Top Δ: ${n(l.topShift.condition)} (${AtlasLib.fmt(l.topShift.deltaPeak)})</span>`)),
      (i.innerHTML = f.join("")),
      !r.maps.length)
    )
      return ((o.innerHTML = ""), (e.innerHTML = '<p class="fnote">No maps match the active Scope / Category filter.</p>'), void Kt(null));
    const u = [...new Set(r.maps.map((t) => t.category))];
    if (
      ((o.innerHTML = u.map((t) => `<span><i class="cdot" style="--c:${it(t)}"></i>${n(t)}</span>`).join("")),
      "conditions" === m.pfView
        ? (function (t, e, n) {
            const s = (t) => (n ? ("mean" === m.pfAgg ? t.deltaMean : t.deltaPeak) : "mean" === m.pfAgg ? t.mean : t.peak) || 0,
              i = (t) => (!n && tt ? ("mean" === m.pfAgg ? t.refMean : t.refPeak) : null);
            let o = e.conditions.slice();
            m.pfHideZero && (o = o.filter((t) => t.nReached > 0 || (n && Math.abs(s(t)) > 1e-4)));
            "abs" === m.pfSort
              ? o.sort((t, e) => Math.abs(s(e)) - Math.abs(s(t)) || e.nReached - t.nReached)
              : "signed" === m.pfSort && o.sort((t, e) => s(e) - s(t));
            if (((t.innerHTML = ""), !o.length))
              return void (t.innerHTML = '<p class="fnote">No conditions reached at this spot (turn off Hide 0% to view all).</p>');
            const r = Math.max(320, (t.clientWidth || 520) - 26),
              l = 26,
              d = 8,
              c = Math.min(180, Math.max(115, 0.31 * r)),
              p = Math.min(118, Math.max(94, 0.21 * r)),
              f = 38,
              u = n ? 1.5 : 1,
              h = d + o.length * l + f,
              v = d3
                .scaleLinear()
                .domain([-u, u])
                .range([c, r - p])
                .clamp(!0),
              g = d3.select(t).append("svg").attr("width", r).attr("height", h).attr("viewBox", `0 0 ${r} ${h}`),
              b = n ? [-1, -0.5, 0.5, 1] : [-0.5, 0.5];
            (g
              .selectAll("line.guide")
              .data(b)
              .join("line")
              .attr("x1", (t) => v(t))
              .attr("x2", (t) => v(t))
              .attr("y1", d - 2)
              .attr("y2", d + o.length * l)
              .attr("stroke", "#2e2a3a")
              .attr("stroke-dasharray", "2 3"),
              g
                .append("line")
                .attr("x1", v(0))
                .attr("x2", v(0))
                .attr("y1", d - 2)
                .attr("y2", d + o.length * l)
                .attr("stroke", "#9a92ae"));
            const y = g
              .selectAll("g.pfrow")
              .data(o, (t) => t.condition)
              .join("g")
              .attr("class", (t) => `pfrow${t.condition === et ? " sel" : ""}${t.nReached ? "" : " unreached"}`)
              .attr("transform", (t, e) => `translate(0,${d + e * l})`)
              .style("cursor", "pointer");
            (y
              .append("rect")
              .attr("class", "pfhit")
              .attr("x", 0)
              .attr("y", 0)
              .attr("width", r)
              .attr("height", l)
              .attr("fill", "transparent"),
              y
                .append("text")
                .attr("x", c - 10)
                .attr("y", l / 2)
                .attr("dy", "0.35em")
                .attr("text-anchor", "end")
                .style("font", "13.5px var(--sans)")
                .attr("fill", (t) => (t.condition === et ? "#73d9ff" : t.nReached ? "#f3f0fa" : "#9a92ae"))
                .text((t) => {
                  const e = "behavior" === t.kind ? " ·B" : "",
                    n = t.signDisagree ? " ±" : "";
                  return a(t.condition, Math.max(10, Math.floor((c - 32) / 6.8))) + n + e;
                }),
              y
                .append("rect")
                .attr("rx", 2)
                .attr("y", 6)
                .attr("height", l - 12)
                .attr("x", (t) => Math.min(v(0), v(s(t))))
                .attr("width", (t) => {
                  const e = s(t);
                  return Math.abs(e) < 1e-4 ? 0 : Math.max(2, Math.abs(v(e) - v(0)));
                })
                .attr("fill", (t) => Vt(s(t), u))
                .attr("fill-opacity", (t) => (t.nReached || n ? 0.85 : 0.3)),
              y
                .filter((t) => Math.abs(s(t)) > u)
                .append("text")
                .attr("x", (t) => (s(t) > 0 ? v(u) + 2 : v(-u) - 2))
                .attr("y", l / 2)
                .attr("dy", "0.35em")
                .attr("text-anchor", (t) => (s(t) > 0 ? "start" : "end"))
                .style("font", "10px var(--mono)")
                .attr("fill", "#f3f0fa")
                .text((t) => (s(t) > 0 ? "▸" : "◂")),
              y
                .filter((t) => null != i(t))
                .append("path")
                .attr("d", "M0,-5 L4.5,0 L0,5 L-4.5,0 Z")
                .attr("transform", (t) => `translate(${v(i(t))},${l / 2})`)
                .attr("fill", "#111015")
                .attr("stroke", "#73d9ff")
                .attr("stroke-width", 1.4),
              y.each(function (t) {
                const e = d3.select(this),
                  a = t.maps.filter((t) => (n ? (t.reached || t.refReached) && null != t.delta : t.reached));
                a.length &&
                  a.forEach((t, s) => {
                    const i = n ? t.delta : t.eff,
                      o = a.length > 1 ? 2.4 * ((s % 3) - 1) : 0;
                    e.append("circle")
                      .attr("cx", v(i))
                      .attr("cy", l / 2 + o)
                      .attr("r", 3.4)
                      .attr("fill", it(t.category))
                      .attr("stroke", "#111015")
                      .attr("stroke-width", 1)
                      .style("cursor", "pointer")
                      .on("mousemove", (e) => {
                        (e.stopPropagation(), rt(Ft(t, n), e));
                      })
                      .on("mouseleave", lt)
                      .on("click", (e) => {
                        (e.stopPropagation(), ot(t.id, ft()));
                      });
                  });
              }),
              y
                .append("text")
                .attr("x", r - p + 10)
                .attr("y", l / 2)
                .attr("dy", "0.35em")
                .style("font", "12px var(--mono)")
                .attr("fill", (t) => (t.nReached || n ? "#f3f0fa" : "#9a92ae"))
                .text((t) => (t.nReached || n ? AtlasLib.fmt(s(t)) : "—")),
              y
                .append("text")
                .attr("x", r - 4)
                .attr("y", l / 2)
                .attr("dy", "0.35em")
                .attr("text-anchor", "end")
                .style("font", "11px var(--mono)")
                .attr("fill", "#9a92ae")
                .text((t) => `${t.nReached}/${t.nTotal}`),
              y
                .on("mousemove", (t, e) => rt(_t(e, s, n), t))
                .on("mouseleave", lt)
                .on("click", (t, e) => {
                  ((et = et === e.condition ? "" : e.condition), It());
                }));
            const w = g.append("g").attr("transform", `translate(0,${d + o.length * l + 4})`),
              M = n ? [-1.5, -1, -0.5, 0, 0.5, 1, 1.5] : [-1, -0.5, 0, 0.5, 1];
            (w
              .selectAll("text.t")
              .data(M)
              .join("text")
              .attr("x", (t) => v(t))
              .attr("y", 10)
              .attr("text-anchor", "middle")
              .style("font", "10.5px var(--mono)")
              .attr("fill", "#9a92ae")
              .text((t) => (0 === t ? "0" : (t > 0 ? "+" : "−") + Math.abs(t))),
              w
                .append("text")
                .attr("x", (v(-u) + v(u)) / 2)
                .attr("y", 26)
                .attr("text-anchor", "middle")
                .style("font", "11px var(--sans)")
                .attr("fill", "#9a92ae")
                .text(
                  n
                    ? "Δ pushforward vs. pinned spot A (dots = individual maps; ± = sign disagreement)"
                    : `pushforward in 99.5th-pct map units · dots = individual maps (${tt ? "◇ = pinned A · " : ""}·B = behavior · ± = opposing signs)`,
                ));
          })(e, r, d)
        : "maps" === m.pfView
          ? (function (t, e, n) {
              const i = (t) => (n ? (t.delta ?? 0) : t.eff);
              let o = e.maps.slice();
              m.pfHideZero && (o = o.filter((t) => t.reached || (n && t.refReached)));
              "abs" === m.pfSort
                ? o.sort((t, e) => Math.abs(i(e)) - Math.abs(i(t)) || e.coverage - t.coverage)
                : "signed" === m.pfSort && o.sort((t, e) => i(e) - i(t));
              if (((t.innerHTML = ""), !o.length))
                return void (t.innerHTML = '<p class="fnote">No maps reached at this spot (turn off Hide 0% to view all).</p>');
              const r = Math.max(320, (t.clientWidth || 520) - 26),
                l = 22,
                d = 8,
                c = Math.min(230, Math.max(145, 0.42 * r)),
                p = Math.min(106, Math.max(88, 0.19 * r)),
                f = 34,
                u = n ? 1.5 : 1,
                h = d + o.length * l + f,
                v = d3
                  .scaleLinear()
                  .domain([-u, u])
                  .range([c, r - p])
                  .clamp(!0),
                g = d3.select(t).append("svg").attr("width", r).attr("height", h).attr("viewBox", `0 0 ${r} ${h}`),
                b = n ? [-1, -0.5, 0.5, 1] : [-0.5, 0.5];
              (g
                .selectAll("line.guide")
                .data(b)
                .join("line")
                .attr("x1", (t) => v(t))
                .attr("x2", (t) => v(t))
                .attr("y1", d - 2)
                .attr("y2", d + o.length * l)
                .attr("stroke", "#2e2a3a")
                .attr("stroke-dasharray", "2 3"),
                g
                  .append("line")
                  .attr("x1", v(0))
                  .attr("x2", v(0))
                  .attr("y1", d - 2)
                  .attr("y2", d + o.length * l)
                  .attr("stroke", "#9a92ae"));
              const y = g
                .selectAll("g.pfrow")
                .data(o, (t) => t.id)
                .join("g")
                .attr("class", (t) => "pfrow" + (t.reached ? "" : " unreached"))
                .attr("transform", (t, e) => `translate(0,${d + e * l})`)
                .style("cursor", "pointer");
              (y
                .append("rect")
                .attr("class", "pfhit")
                .attr("x", 0)
                .attr("y", 0)
                .attr("width", r)
                .attr("height", l)
                .attr("fill", "transparent"),
                y
                  .append("circle")
                  .attr("cx", 6)
                  .attr("cy", l / 2)
                  .attr("r", 3.4)
                  .attr("fill", (t) => it(t.category)),
                y
                  .append("text")
                  .attr("x", 15)
                  .attr("y", l / 2)
                  .attr("dy", "0.35em")
                  .style("font", "12.5px var(--sans)")
                  .attr("fill", (t) => (t.reached ? "#f3f0fa" : "#9a92ae"))
                  .text((t) => {
                    const e = t.short.toLowerCase(),
                      n = t.condition.toLowerCase(),
                      i = s(t.leader),
                      o = e.startsWith(n) || n.startsWith(e) ? `${t.short}${i ? ` (${i})` : ""}` : `${t.condition}: ${t.short}`;
                    return a(o, Math.max(14, Math.floor((c - 22) / 6.2)));
                  }),
                y
                  .append("rect")
                  .attr("rx", 2)
                  .attr("y", 5)
                  .attr("height", l - 10)
                  .attr("x", (t) => Math.min(v(0), v(i(t))))
                  .attr("width", (t) => {
                    const e = i(t);
                    return Math.abs(e) < 1e-4 ? 0 : Math.max(2, Math.abs(v(e) - v(0)));
                  })
                  .attr("fill", (t) => Vt(i(t), u)),
                !n &&
                  tt &&
                  y
                    .filter((t) => null != t.refEff)
                    .append("path")
                    .attr("d", "M0,-4 L3.5,0 L0,4 L-3.5,0 Z")
                    .attr("transform", (t) => `translate(${v(t.refEff)},${l / 2})`)
                    .attr("fill", "#111015")
                    .attr("stroke", "#73d9ff")
                    .attr("stroke-width", 1.2));
              (y
                .append("text")
                .attr("x", r - p + 8)
                .attr("y", l / 2)
                .attr("dy", "0.35em")
                .style("font", "11.5px var(--mono)")
                .attr("fill", (t) => (t.reached || n ? "#f3f0fa" : "#9a92ae"))
                .text((t) => (t.reached || n ? AtlasLib.fmt(i(t)) : "—")),
                y
                  .append("text")
                  .attr("x", r - 4)
                  .attr("y", l / 2)
                  .attr("dy", "0.35em")
                  .attr("text-anchor", "end")
                  .style("font", "10.5px var(--mono)")
                  .attr("fill", "#9a92ae")
                  .text((t) => `${Math.round(100 * t.coverage)}%`),
                y
                  .on("mousemove", (t, e) => rt(Ft(e, n), t))
                  .on("mouseleave", lt)
                  .on("click", (t, e) => ot(e.id, ft())));
              const w = g.append("g").attr("transform", `translate(0,${d + o.length * l + 4})`),
                M = n ? [-1.5, -1, -0.5, 0, 0.5, 1, 1.5] : [-1, -0.5, 0, 0.5, 1];
              (w
                .selectAll("text.t")
                .data(M)
                .join("text")
                .attr("x", (t) => v(t))
                .attr("y", 10)
                .attr("text-anchor", "middle")
                .style("font", "10.5px var(--mono)")
                .attr("fill", "#9a92ae")
                .text((t) => (0 === t ? "0" : (t > 0 ? "+" : "−") + Math.abs(t))),
                w
                  .append("text")
                  .attr("x", (v(-u) + v(u)) / 2)
                  .attr("y", 24)
                  .attr("text-anchor", "middle")
                  .style("font", "11px var(--sans)")
                  .attr("fill", "#9a92ae")
                  .text(`${o.length} maps · right column = kernel coverage % · click any map to open in Explorer at this spot`));
            })(e, r, d)
          : (function (t, e, n) {
              const s = (t) => (n ? ("mean" === m.pfAgg ? t.deltaMean : t.deltaPeak) : "mean" === m.pfAgg ? t.mean : t.peak) || 0,
                i = (t) => (!n && tt ? ("mean" === m.pfAgg ? t.refMean : t.refPeak) : null);
              let o = e.conditions.slice();
              m.pfHideZero && (o = o.filter((t) => t.nReached > 0 || (n && Math.abs(s(t)) > 1e-4)));
              if (((t.innerHTML = ""), o.length < 3))
                return void (t.innerHTML = '<p class="fnote">Radar requires at least three conditions.</p>');
              const r = Math.max(320, (t.clientWidth || 480) - 26),
                l = Math.min(168, 0.26 * r),
                d = r / 2,
                c = l + 62,
                p = n ? 1.5 : 1,
                f = (t) => Math.max(-p, Math.min(p, t)),
                u = d3
                  .select(t)
                  .append("svg")
                  .attr("width", r)
                  .attr("height", 2 * l + 124),
                h = (t) => (2 * Math.PI * t) / o.length - Math.PI / 2,
                v = (t, e) => [d + e * Math.cos(h(t)), c + e * Math.sin(h(t))],
                g = (t) => (l * (f(t) + p)) / (2 * p);
              for (const [t, e] of [
                [0.5 * -p, "2 3"],
                [0, null],
                [0.5 * p, "2 3"],
                [p, null],
              ])
                u.append("circle")
                  .attr("cx", d)
                  .attr("cy", c)
                  .attr("r", g(t))
                  .attr("fill", "none")
                  .attr("stroke", 0 === t ? "#9a92ae" : "#2c3744")
                  .attr("stroke-dasharray", e);
              (o.forEach((t, e) => {
                const n = h(e),
                  s = Math.cos(n),
                  i = Math.sin(n),
                  [o, p] = v(e, l),
                  f = Math.abs(s) < 0.25 && Math.abs(i) > 0.9 ? 14 : 10,
                  [m, g] = v(e, l + f);
                (u.append("line").attr("x1", d).attr("y1", c).attr("x2", o).attr("y2", p).attr("stroke", "#221f2b"),
                  u
                    .append("text")
                    .attr("x", m)
                    .attr("y", g)
                    .attr("dy", "0.35em")
                    .attr("text-anchor", Math.abs(s) < 0.05 ? "middle" : s > 0 ? "start" : "end")
                    .style("font", "11px var(--sans)")
                    .attr("fill", t.nReached ? "#c0b9d0" : "#59616b")
                    .text(a(t.condition, Math.max(9, Math.floor((r / 2 - l - 18) / 5.8)))));
              }),
                !n &&
                  tt &&
                  u
                    .append("polygon")
                    .attr("points", o.map((t, e) => v(e, g(i(t) || 0)).join(",")).join(" "))
                    .attr("fill", "rgba(115,217,255,0.08)")
                    .attr("stroke", "#73d9ff")
                    .attr("stroke-width", 1.4)
                    .attr("stroke-dasharray", "4 3"));
              (u
                .append("polygon")
                .attr("points", o.map((t, e) => v(e, g(s(t))).join(",")).join(" "))
                .attr("fill", "#f3f0fa")
                .attr("fill-opacity", 0.14)
                .attr("stroke", "#f3f0fa")
                .attr("stroke-width", 1.5),
                u
                  .selectAll("circle.v")
                  .data(o)
                  .join("circle")
                  .attr("class", "v")
                  .attr("r", 4.5)
                  .attr("cx", (t, e) => v(e, g(s(t)))[0])
                  .attr("cy", (t, e) => v(e, g(s(t)))[1])
                  .attr("fill", (t) => Vt(s(t), p))
                  .style("cursor", "pointer")
                  .on("mousemove", (t, e) => rt(_t(e, s, n), t))
                  .on("mouseleave", lt)
                  .on("click", (t, e) => {
                    ((et = et === e.condition ? "" : e.condition), It());
                  }),
                u
                  .append("text")
                  .attr("x", d)
                  .attr("y", 2 * l + 114)
                  .attr("text-anchor", "middle")
                  .style("font", "11px var(--sans)")
                  .attr("fill", "#9a92ae")
                  .text(
                    n
                      ? "inner −1.5 · middle ring 0 · outer +1.5 (Δ vs. pinned A)"
                      : "inner −1 · middle ring 0 · outer +1" + (tt ? " · dashed cyan = pinned A" : ""),
                  ));
            })(e, r, d),
      et)
    ) {
      Kt(r.conditions.find((t) => t.condition === et) || null);
    } else Kt(null);
  }
  const Vt = (t, e = 1) => {
      if (Math.abs(t) < 1e-4) return "#4b4560";
      const n = AtlasLib.mapColor(t / e, 0.12);
      return n ? AtlasLib.css(n) : "#596676";
    },
    Ft = (t, e) => {
      const a = s(t.leader),
        i = `${Math.round(100 * t.coverage)}%`,
        o = null != t.refEff ? `<br><span class="mono">Pinned A: ${AtlasLib.fmt(t.refEff)} · Δ = ${AtlasLib.fmt(t.delta)}</span>` : "",
        r = t.sign ? `<div class="tpfsign">${n(t.sign)}</div>` : "";
      return (
        `<b>${n(t.condition)}</b>${"behavior" === t.kind ? ' <span class="tpfbadge">behavior</span>' : ""}<br>${n(t.short)}${a ? ` <span style="color:var(--ink-3)">(${n(a)})</span>` : ""}<br><span style="color:var(--ink-3)">${n(t.category)}</span><br><span class="mono">${e ? `Δ = ${AtlasLib.fmt(t.delta)} · ` : ""}pushforward ${AtlasLib.fmt(t.eff)} · raw ${AtlasLib.fmt(t.effVal)} · cov ${i}</span>` +
        o +
        r +
        '<div style="color:var(--ink-3);margin-top:3px">Click to open in Explorer at this spot</div>'
      );
    },
    _t = (t, e, a) => {
      const s = t.maps.slice(0, 8);
      return (
        `<b>${n(t.condition)}</b> · ${t.nReached}/${t.nTotal} maps reached` +
        (t.signDisagree ? ' · <span style="color:#e0a458">maps disagree in sign (±)</span>' : "") +
        "<br>" +
        `<span class="mono">${a ? "Δ " : ""}${"mean" === m.pfAgg ? "mean" : "strongest"} ${AtlasLib.fmt(e(t))} · mean ${AtlasLib.fmt(t.mean)} · peak ${AtlasLib.fmt(t.peak)}</span><div class="tpfmlist">` +
        s
          .map((t) => {
            const e = a && null != t.delta ? t.delta : t.eff,
              s = Math.round(100 * t.coverage);
            return `<div><i class="cdot" style="--c:${it(t.category)}"></i> <span class="mono">${s ? AtlasLib.fmt(e) : "0% cov"}</span> ${n(t.short)}</div>`;
          })
          .join("") +
        (t.maps.length > 8 ? `<div style="color:var(--ink-3)">+${t.maps.length - 8} more</div>` : "") +
        '</div><div style="color:var(--ink-3);margin-top:3px">Click row to inspect all maps &amp; sign notes · click a dot to open in Explorer</div>'
      );
    };
  function Kt(e) {
    const a = t("#tpfdetail");
    if (a) {
      if (!e) return ((a.hidden = !0), void (a.innerHTML = ""));
      ((a.hidden = !1),
        (a.innerHTML = `\n      <div class="tpfdethead">\n        <b>${n(e.condition)}</b>\n        <span class="mono">${e.nReached}/${e.nTotal} maps reached · peak ${AtlasLib.fmt(e.peak)} · mean ${AtlasLib.fmt(e.mean)}</span>\n        <button type="button" class="tclear" data-pfclose>Close</button>\n      </div>\n      <div class="tablewrap"><table class="peaks tpfdettbl">\n        <tr><th>Map</th><th>Category</th><th>Pushforward</th><th>Raw</th><th>Cov.</th><th>Sign note</th><th></th></tr>\n        ${e.maps.map((t) => `<tr class="${t.reached ? "" : "tnot"}">\n          <td><i class="cdot" style="--c:${it(t.category)}"></i> ${n(t.short)}<div class="tsm">${n(s(t.leader))}</div></td>\n          <td>${n(t.category)}</td>\n          <td class="mono">${t.reached ? AtlasLib.fmt(t.eff) : "—"}${null != t.delta ? `<div class="tsm">Δ ${AtlasLib.fmt(t.delta)}</div>` : ""}</td>\n          <td class="mono">${t.reached ? AtlasLib.fmt(t.effVal) : "—"}</td>\n          <td class="mono">${Math.round(100 * t.coverage)}%</td>\n          <td class="note">${n(t.sign)}</td>\n          <td><button type="button" class="tclear" data-pfopen="${t.id}">Explorer</button></td>\n        </tr>`).join("")}\n      </table></div>`));
    }
  }
  function qt() {
    const e = [...U].sort((t, e) => d3.descending(t[1].counted, e[1].counted) || d3.descending(t[1].n, e[1].n));
    t("#tsites").innerHTML =
      `<tr><th>Target</th><th>Guidance</th><th title="Studies with this target">Studies</th><th title="${"partial" === m.count ? "Benefit or partial benefit" : "Significant benefit over sham"}">Benefit</th><th>Cortex (MNI)</th></tr>` +
      (e
        .map(([t, e]) => {
          const a = C.get(t),
            s = e.counted ? `<span class="sw" style="background:${AtlasLib.css(Nt(Math.min(q, e.counted)))}"></span>` : "",
            i = /^Approximate/.test(a.note) ? ' <span class="echip" title="' + n(a.note) + '">approx.</span>' : "",
            o = a.p || a.mni;
          return `<tr class="row${t === m.site ? " sel" : ""}" data-site="${n(t)}" title="${n(a.from + (a.note ? ". " + a.note : ""))}"><td><span class="tmk${e.counted ? "" : " tdim"}">${"image" === a.method ? p : c}</span>${n(a.label)}${i}</td><td>${r[a.method]}</td><td class="mono">${e.n}</td><td class="mono">${s}${e.counted}</td><td class="mono">${o ? o.map((t) => Math.round(t)).join(", ") : ""}</td></tr>`;
        })
        .join("") || '<tr><td colspan="5">No study of this indication has a target that can be drawn.</td></tr>');
  }
  function Ut(e) {
    const a = m.site ? e.filter((t) => t.sites.includes(m.site)) : e;
    ((t("#tsth").textContent = m.site
      ? `${a.length} ${1 === a.length ? "study" : "studies"} at ${C.get(m.site).label}`
      : `${pt()}: all ${a.length} studies`),
      (t("#tclear").hidden = !m.site),
      (t("#tstudies").innerHTML =
        "<tr><th>Study</th><th>n</th><th>Target, as the guideline gives it</th><th>Result, as the guideline gives it</th><th>Class</th><th>Outcome</th><th>Guidance</th></tr>" +
        a
          .map(
            (t) =>
              `<tr class="${dt(t) ? "" : "tnot"}"><td>${n(t.article)}${"all" === m.dis ? `<div class="tsm">${n(t.disease)}</div>` : ""}<div class="tsm">${"2020" === t.source ? "Lefaucheur 2020, Table " + t.table.slice(1) : "Lefaucheur 2014, Table " + t.table.slice(1)}</div></td><td class="mono">${n(t.n)}</td><td>${n(t.target)}</td><td>${n(t.result)}</td><td class="mono">${n(t.cls)}</td><td><span class="tout t-${t.outcome}">${o[t.outcome]}</span></td><td>${"image" === t.method ? p : c} ${n("not stated" === t.how ? r[t.method] + " (method not stated)" : t.how)}</td></tr>`,
          )
          .join("")));
  }
  function Gt(t, e) {
    if ((t !== O && ((O = t), j && Wt(), Dt()), !t || !e)) return void lt();
    const a = C.get(t),
      s = U.get(t),
      i = ct().filter((e) => e.sites.includes(t));
    rt(
      `<b>${n(a.label)}</b><br><span class="mono">${r[a.method]} · ${s.counted} of ${s.n} with a benefit</span>` +
        i
          .slice(0, 12)
          .map(
            (t) =>
              `<div class="etr"><span>${"image" === t.method ? p : c}</span><span>${n(t.article)}</span><span>${o[t.outcome]}</span></div>`,
          )
          .join("") +
        (i.length > 12 ? `<div class="tsm">and ${i.length - 12} more</div>` : ""),
      e,
    );
  }
  function Wt() {
    const t = j.userData.keys,
      e = j.geometry.attributes.aSel;
    (t.forEach((t, n) => {
      e.array[n] = t === m.site || t === O ? 1 : 0;
    }),
      (e.needsUpdate = !0),
      L.dirty());
  }
  function Zt(t) {
    const e = st();
    return t && e
      ? t.f
        ? t.f.map((t, n) => Math.min(e.shape[n] - 1, Math.max(0, Math.round(t))))
        : AtlasLib.mm2vox(t.p || t.mni, e.A, e.shape)
      : null;
  }
  function Jt(t) {
    ((m.site = t), g());
    const e = Zt(C.get(t));
    (e && ((G = e), Tt()), Yt(), Pt(!0));
  }
  function Xt() {
    const t = [...U].sort((t, e) => d3.descending(t[1].counted, e[1].counted) || d3.descending(t[1].n, e[1].n))[0],
      e = Zt(t && C.get(t[0]));
    (e && ((G = e), Tt(), Dt(), L && L.dirty()), Pt(!0));
  }
  function Yt() {
    if (!R) return;
    e("#tcontrols .tgroup[data-key]").forEach((t) => {
      const n = t.dataset.key;
      e("button", t).forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.v === String(m[n]))));
    });
    const n = ct();
    (m.site && !n.some((t) => t.sites.includes(m.site)) && (m.site = ""),
      (function (t) {
        U = new Map();
        for (const e of t)
          for (const t of e.sites) {
            const n = U.get(t) || { yes: 0, partly: 0, no: 0, comparison: 0, n: 0, counted: 0 };
            (n[e.outcome]++, n.n++, dt(e) && n.counted++, U.set(t, n));
          }
        if (!L || !$ || !N) return;
        ($.fill(0),
          k.fill(0),
          S.fill(0),
          T.fill(0),
          t.filter(dt).forEach((t, e) => {
            const n = e + 1;
            for (const e of t.sites) {
              const t = C.get(e);
              if (t) {
                for (const e of t.vnear) S[e] !== n && ((S[e] = n), $[e]++);
                for (const e of t.xnear) T[e] !== n && ((T[e] = n), k[e]++);
              }
            }
          }));
        let e = 1;
        for (const t of $) t > e && (e = t);
        for (const t of k) t > e && (e = t);
        ((q = e), N.set(Float32Array.from($, (t) => t / q)), (N.thr.value = 0.5 / q), (N.volThr.value = Math.max(0.08, 0.5 / q)));
        const { A: n, shape: a } = L.vol,
          [s, i, o] = a;
        let r = 0;
        for (let t = 0; t < k.length; t++) k[t] > 0 && r++;
        const l = new Float32Array(3 * r),
          d = new Float32Array(r);
        F = new Int8Array(k.length);
        let c = 0;
        for (let t = 0; t < o; t++)
          for (let e = 0; e < i; e++)
            for (let i = 0; i < s; i++) {
              const s = AtlasLib.vidx(i, e, t, a),
                o = k[s];
              if (!o) continue;
              const r = o / q;
              F[s] = Math.min(127, Math.round(127 * r));
              const p = AtlasLib.vox2mm([i, e, t], n);
              ((l[3 * c] = p[0]), (l[3 * c + 1] = p[1]), (l[3 * c + 2] = p[2]), (d[c++] = r));
            }
        (N.setPoints(l, d), (_ = !0), "smooth" === L.getMode() && St());
        const p = j.userData.keys,
          f = j.geometry.attributes;
        (p.forEach((t, e) => {
          const n = U.get(t);
          ((f.aShow.array[e] = n ? 1 : 0), (f.aHas.array[e] = n && n.counted ? 1 : 0), (f.aSel.array[e] = t === m.site || t === O ? 1 : 0));
        }),
          (f.aShow.needsUpdate = f.aHas.needsUpdate = f.aSel.needsUpdate = !0),
          L.dirty());
      })(n),
      (function () {
        const e = t("#tlg"),
          n = e.getContext("2d");
        n.clearRect(0, 0, e.width, e.height);
        for (let t = 1; t <= q; t++)
          ((n.fillStyle = AtlasLib.css(Nt(t))), n.fillRect(Math.floor(((t - 1) / q) * e.width), 0, Math.ceil(e.width / q) + 1, e.height));
        const a = q <= 6 ? d3.range(1, q + 1) : [1, Math.round(q / 2), q];
        t("#tlgt").innerHTML = a.map((t) => `<span>${t}</span>`).join("") + "<span>studies with a benefit within 10 mm</span>";
      })(),
      (function (e) {
        const n = e.filter(dt).length,
          a = e.filter((t) => "image" === t.method).length;
        ((t("#tcap").textContent = pt()),
          (t("#tsub").textContent =
            `${n} of ${e.length} studies showed a ${"partial" === m.count ? "full or partial " : ""}benefit · ${a} imaging-guided · most at one point: ${q}`));
      })(n),
      qt(),
      bt(),
      Ut(n),
      Tt(),
      Dt(),
      $t());
  }
  function Qt() {
    if (((H = !0), !E)) return;
    const t = !R;
    (R || mt(), L || void 0 === window.AtlasGL || At(window.AtlasGL), Yt(), t ? Xt() : Pt(!0));
  }
  (document.addEventListener("atlas:ready", () => {
    R && (W.ax || jt(), Dt(), Pt(!0));
  }),
    document.addEventListener("atlas:gl", () => {
      R && !L && (At(window.AtlasGL), Yt(), Xt());
    }),
    document.addEventListener("atlas:prop", () => {
      R && It();
    }),
    document.addEventListener("atlas:parc", () => {
      R && Dt();
    }),
    document.addEventListener("atlas:mode", () => {
      R && $t();
    }),
    document.addEventListener("atlas:fwhm", () => {
      R && ((_ = !0), xt() && L && "smooth" === L.getMode() && St());
    }));
})();
