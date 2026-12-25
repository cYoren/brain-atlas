/*! Brain Atlas. MIT licence: see LICENSE. */
(() => {
  "use strict";
  window.AtlasFlow = {
    mount: function (e) {
      if (e.dataset.built) return;
      ((e.dataset.built = "1"),
        (e.innerHTML = '<p class="fnote">Loading the flow modes…</p>'),
        fetch("ephys/flow.json")
          .then((e) => (e.ok ? e.json() : null))
          .then((t) => {
            t
              ? (function (e, t) {
                  e.innerHTML =
                    '\n      <div class="ehead">\n        <p class="kicker">Flow · from the SCC DBS Gradient Modes artifact</p>\n        <h2>Scalp flow modes shared by all four patients</h2>\n        <p class="esub">Every patient has DBS at their own SCCwm convergence spot, so this panel looks for the scalp flow they have in common. One DMD of the scalp gradient field is fitted to the on-target stimulation blocks of all four patients pooled, giving one set of modes with one frequency each. Every patient, session and block is then read against those same modes, so switching patient changes how strongly each mode is expressed, never which modes or frequencies are shown.</p>\n      </div>\n      <div class="econtrols" id="fl-controls"></div>\n      <div class="fmain">\n        <div class="fcol">\n          <section class="fpanel">\n            <div class="phead"><div><div class="ptitle" id="fl-stitle"></div><div class="psub" id="fl-ssub"></div></div></div>\n            <svg id="fl-spec" viewBox="0 0 720 320" role="img" aria-label="Flow-mode spectrum: frequency against power"></svg>\n            <div class="key" id="fl-key"></div>\n          </section>\n          <section class="fpanel">\n            <div class="phead"><div><div class="ptitle" id="fl-gtitle"></div><div class="psub" id="fl-gsub"></div></div></div>\n            <div class="pgrid" id="fl-pgrid"></div>\n          </section>\n          <section class="fpanel">\n            <div class="phead"><div class="ptitle">Same flow pattern at other frequencies</div><div class="psub" id="fl-simsub"></div></div>\n            <div class="simwrap">\n              <svg id="fl-sim" viewBox="0 0 300 300" role="img" aria-label="Pattern similarity between every pair of modes, ordered by frequency"></svg>\n              <div class="like" id="fl-like"></div>\n            </div>\n          </section>\n          <section class="fpanel">\n            <div class="phead"><div class="ptitle">Common flow modes in this block</div><div class="psub">the same modes for every patient · sorted by frequency · click a row to show it</div></div>\n            <div class="tw"><table class="ftbl"><thead><tr><th>Band</th><th>Frequency</th><th>Power</th><th>Against rest</th><th>Fades in</th><th>Cycles</th><th>Found in patients</th><th>Each patient\'s own fit</th><th>Electrodes ≥ half peak</th><th>Best match in another band</th></tr></thead><tbody id="fl-tbody"></tbody></table></div>\n          </section>\n          <section class="fpanel">\n            <div class="phead"><div class="ptitle" id="fl-btitle"></div></div>\n            <div class="bands" id="fl-bands"></div>\n          </section>\n        </div>\n        <section class="fpanel fsticky">\n          <div class="phead">\n            <div><div class="ptitle" id="fl-mtitle"></div><div class="psub" id="fl-msub"></div></div>\n            <div class="views" id="fl-views"></div>\n          </div>\n          <div class="player">\n            <button type="button" id="fl-play">Pause</button>\n            <label for="fl-phase">Phase</label>\n            <input type="range" id="fl-phase" min="0" max="359" step="1" value="0">\n            <output id="fl-phaseo" for="fl-phase">0°</output>\n          </div>\n          <div class="heads">\n            <div class="fstage" id="fl-stage"><div class="empty3d" id="fl-empty3d" hidden></div><div class="orient" id="fl-orient"></div></div>\n            <div class="flat"><canvas id="fl-flat"></canvas></div>\n          </div>\n          <div class="legend">\n            <canvas id="fl-lg" width="512" height="12"></canvas>\n            <div class="tk"><span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></div>\n            <div class="cap">Colour: how steep the gradient gets at each electrode over a cycle, as a share of the steepest electrode. Arrow: direction of rising potential at the shown phase. Small grey rings are edge electrodes left out of the fit.</div>\n          </div>\n        </section>\n      </div>\n      <ul class="enotes" id="fl-notes"></ul>';
                  const n = (e) => document.getElementById("fl-" + e),
                    { labels: s, pos3: a, pos2: o, bands: i, sessions: r, params: l, common: d } = t,
                    c = ["905", "906", "907", "908"],
                    p = t.ext,
                    h = s.length,
                    f = t.keep,
                    m = f.length,
                    u = 2 * Math.PI,
                    b = new Int16Array(h).fill(-1);
                  f.forEach((e, t) => {
                    b[e] = t;
                  });
                  const v = { pre: "Rest before stim", L: "Left stim", R: "Right stim", B: "Bilateral stim" },
                    g = { B04: "B04 · depressed", C24: "C24 · well" },
                    y = { on: "On-target", off: "Off-target" },
                    w = ["#00007f", "#0000ff", "#007fff", "#00ffff", "#7fff7f", "#ffff00", "#ff7f00", "#ff0000", "#7f0000"],
                    x = o.map((e) => Math.atan2(e[1], e[0])),
                    $ = a.map((e) => Math.acos(Math.max(-1, Math.min(1, e[2])))),
                    k = a.map((e, t) => [Math.cos($[t]) * Math.cos(x[t]), Math.cos($[t]) * Math.sin(x[t]), -Math.sin($[t])]),
                    E = x.map((e) => [-Math.sin(e), Math.cos(e), 0]),
                    M = {
                      patient: "905",
                      tp: "B04",
                      tg: "on",
                      blk: "B",
                      pre: "raw",
                      cmap: "rainbow",
                      base: "prev",
                      robust: "all",
                      sel: 0,
                      phase: 0,
                      play: !matchMedia("(prefers-reduced-motion: reduce)").matches,
                      hover: -1,
                    };
                  try {
                    const e = JSON.parse(localStorage.getItem("atlas.flow") || "{}");
                    for (const t of ["patient", "tp", "tg", "blk", "pre", "cmap", "base", "robust"]) t in e && (M[t] = e[t]);
                  } catch (e) {}
                  const T = () => {
                      try {
                        localStorage.setItem("atlas.flow", JSON.stringify(M));
                      } catch (e) {}
                    },
                    H = (e, t, n, s) => {
                      const a = r[`${e}|${t}|${n}`],
                        o = a && a.v[M.pre].blocks[s];
                      if (!o) return null;
                      const i = d[M.pre];
                      return (
                        o.modes ||
                          ((o.modes = i.modes.map((e, t) => Object.assign(Object.create(e), { p: o.p[t] }))),
                          (o.nwin = c.length),
                          (o.nmodes = i.nmodes),
                          (o.nb = i.nb),
                          (o.sim = i.sim)),
                        o
                      );
                    },
                    C = () => r[`${M.patient}|${M.tp}|${M.tg}`],
                    R = () => H(M.patient, M.tp, M.tg, M.blk),
                    A = () => ("pre" === M.blk ? null : H(M.patient, M.tp, M.tg, j())),
                    L = (e) => {
                      for (let t = 0; t < i.length; t++) if (e >= i[t][2] && e < i[t][3]) return t;
                      return e < i[0][2] ? -1 : -2;
                    },
                    S = (e) => (-1 === e ? "Slow" : -2 === e ? "Above 50" : i[e][0]),
                    B = (e) => (e < 0 ? "var(--bs)" : `var(--b${e})`),
                    F = { pre: "First rest (Off_pre)", off2: "Rest just before (Off_2)", off3: "Rest just before (Off_3)" },
                    j = () => ("prev" === M.base ? { pre: "pre", L: "pre", R: "off2", B: "off3" }[M.blk] : "pre"),
                    P = (e) => -1e3 / e.g,
                    q = (e) => e.f / -e.g,
                    z = (e) => e.hit === c.length,
                    O = (e) => "all" === M.robust || z(e),
                    D = (e, t = 2) => {
                      const n = Math.abs(e).toFixed(t);
                      return (0 == +n ? "" : e > 0 ? "+" : "−") + n;
                    };
                  function I(e) {
                    if (e.d) return e;
                    const t = atob(e.v),
                      n = new Int8Array(t.length);
                    for (let e = 0; e < t.length; e++) n[e] = t.charCodeAt(e);
                    ((e.d = n), (e.env = new Float32Array(m)));
                    for (let t = 0; t < m; t++) e.env[t] = Math.min(1, Math.hypot(n[t], n[m + t], n[2 * m + t], n[3 * m + t]) / 100);
                    return e;
                  }
                  function V(e) {
                    if (!e.S) {
                      const t = atob(e.sim),
                        n = new Uint8Array(t.length);
                      for (let e = 0; e < t.length; e++) n[e] = t.charCodeAt(e);
                      e.S = n;
                    }
                    return e.S;
                  }
                  const W = (e, t, n) => V(e)[t * e.modes.length + n] / 100;
                  for (const e in d)
                    d[e].modes.forEach((e) => {
                      (I(e), (e.rec = e.hit / c.length));
                    });
                  function G(e, t) {
                    const n = L(e.modes[t].f);
                    let s = -1;
                    return (
                      e.modes.forEach((a, o) => {
                        o !== t && L(a.f) !== n && (s < 0 || W(e, t, o) > W(e, t, s)) && (s = o);
                      }),
                      s
                    );
                  }
                  function N() {
                    const e = R().modes;
                    let t = -1;
                    (e.forEach((n, s) => {
                      z(n) && (t < 0 || n.p > e[t].p) && (t = s);
                    }),
                      t < 0 &&
                        e.forEach((n, s) => {
                          (t < 0 || n.p > e[t].p) && (t = s);
                        }),
                      (M.sel = t));
                  }
                  const U = () => {
                      const e = R().modes[M.sel];
                      return e ? I(e) : null;
                    },
                    _ = (e, t, n, s) => (e.d[t] * n - e.d[m + t] * s) / 100,
                    J = (e, t, n, s) => (e.d[2 * m + t] * n - e.d[3 * m + t] * s) / 100,
                    X = n("controls");
                  function Y(e, t, n, s) {
                    const a = document.createElement("div");
                    ((a.className = "tgroup"),
                      (a.dataset.key = e),
                      (a.innerHTML =
                        `<span class="tlabel">${t}</span><div class="seg">` +
                        n.map((e) => `<button type="button" data-v="${e[0]}" aria-pressed="false">${e[1]}</button>`).join("") +
                        "</div>"),
                      a.addEventListener("click", (e) => {
                        const t = e.target.closest("button");
                        t && (s(t.dataset.v), T(), lt());
                      }),
                      X.append(a));
                  }
                  const Q = () =>
                    X.querySelectorAll(".tgroup[data-key]").forEach((e) =>
                      e
                        .querySelectorAll("button")
                        .forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.v === String(M[e.dataset.key])))),
                    );
                  (Y(
                    "patient",
                    "Patient",
                    c.map((e) => [e, "DBS" + e]),
                    (e) => {
                      M.patient = e;
                    },
                  ),
                    Y("tp", "Timepoint", Object.entries(g), (e) => {
                      M.tp = e;
                    }),
                    Y("tg", "Target", Object.entries(y), (e) => {
                      M.tg = e;
                    }),
                    Y("blk", "Block", Object.entries(v), (e) => {
                      M.blk = e;
                    }),
                    Y(
                      "pre",
                      "Before the gradient",
                      [
                        ["raw", "Nothing"],
                        ["jm", "Jittered median"],
                      ],
                      (e) => {
                        ((M.pre = e), N());
                      },
                    ),
                    Y(
                      "robust",
                      "Show",
                      [
                        ["all", "All common modes"],
                        ["rob", "Found in all four patients"],
                      ],
                      (e) => {
                        ((M.robust = e), U() && !O(U()) && N());
                      },
                    ),
                    Y(
                      "base",
                      "Compare with",
                      [
                        ["prev", "Rest just before"],
                        ["first", "First rest (Off_pre)"],
                      ],
                      (e) => {
                        M.base = e;
                      },
                    ),
                    Y(
                      "cmap",
                      "Colours",
                      [
                        ["rainbow", "Rainbow"],
                        ["single", "Single hue"],
                      ],
                      (e) => {
                        M.cmap = e;
                      },
                    ));
                  let Z = {};
                  const K = new Uint8Array(768);
                  function ee() {
                    const t = getComputedStyle(e),
                      s = (e) => t.getPropertyValue(e).trim();
                    Z = {
                      ink: s("--ink"),
                      ink2: s("--ink-2"),
                      ink3: s("--ink-3"),
                      line: s("--line"),
                      surface: s("--surface"),
                      body: s("--body3d"),
                      neg2: s("--neg2"),
                      neg1: s("--neg1"),
                      pos1: s("--pos1"),
                      mono: s("--mono"),
                      sans: s("--sans"),
                    };
                    const a = "rainbow" === M.cmap ? w : [Z.line, Z.neg1, Z.neg2],
                      o = d3
                        .scaleLinear()
                        .domain(a.map((e, t) => t / (a.length - 1)))
                        .range(a)
                        .interpolate("rainbow" === M.cmap ? d3.interpolateRgb : d3.interpolateLab);
                    for (let e = 0; e < 256; e++) {
                      const t = d3.rgb(o(e / 255));
                      ((K[3 * e] = t.r), (K[3 * e + 1] = t.g), (K[3 * e + 2] = t.b));
                    }
                    const i = n("lg"),
                      r = i.getContext("2d"),
                      l = r.createImageData(i.width, i.height);
                    for (let e = 0; e < i.width; e++) {
                      const t = 3 * (((e / (i.width - 1)) * 255 + 0.5) | 0);
                      for (let n = 0; n < i.height; n++) {
                        const s = 4 * (n * i.width + e);
                        ((l.data[s] = K[t]), (l.data[s + 1] = K[t + 1]), (l.data[s + 2] = K[t + 2]), (l.data[s + 3] = 255));
                      }
                    }
                    r.putImageData(l, 0, 0);
                  }
                  const te = (e) => 3 * ((255 * e + 0.5) | 0),
                    ne = (e) => {
                      const t = te(e);
                      return `rgb(${K[t]},${K[t + 1]},${K[t + 2]})`;
                    },
                    se = document.getElementById("tip");
                  function ae(e, t) {
                    ((se.innerHTML = e), (se.hidden = !1));
                    const n = se.offsetWidth,
                      s = se.offsetHeight;
                    let a = t.clientX + 14,
                      o = t.clientY + 14;
                    (a + n > innerWidth - 8 && (a = t.clientX - n - 14),
                      o + s > innerHeight - 8 && (o = t.clientY - s - 14),
                      (se.style.left = Math.max(8, a) + "px"),
                      (se.style.top = Math.max(8, o) + "px"));
                  }
                  const oe = (e) => c.map((t, n) => `${t} ${e.ps[n] >= l.simmin ? e.pf[n].toFixed(1) : "—"}`).join(" · "),
                    ie = (e, t, n) =>
                      `<b>${e.f.toFixed(2)} Hz · ${S(L(e.f))}</b><div>${t}</div><div>found in ${e.hit} of ${n.nwin} patients' own fits (Hz): ${oe(e)}</div><div>power ${e.p.toFixed(1)} dB · fades in ${P(e).toFixed(0)} ms (${q(e).toFixed(1)} cycles)</div>`;
                  function re(e, t) {
                    const n = U();
                    if (((M.hover = n ? e : -1), M.hover < 0)) se.hidden = !0;
                    else {
                      const a = b[e];
                      ae(
                        `<b>${s[e]}</b><div>${a < 0 ? "edge electrode, left out of the fit" : `gradient steepness ${(100 * n.env[a]).toFixed(0)}% of the steepest electrode`}</div>`,
                        t,
                      );
                    }
                    M.play || st();
                  }
                  const le = (e) => {
                      ((M.sel = e), lt());
                    },
                    de = d3.select("#fl-spec"),
                    ce = 720,
                    pe = 320,
                    he = { t: 30, r: 18, b: 42, l: 54 };
                  function fe() {
                    const e = R(),
                      t = A(),
                      s = e.modes.concat(t ? t.modes : []),
                      a = d3
                        .scaleLog()
                        .domain([0.5, 50])
                        .range([he.l, ce - he.r]),
                      o = d3.extent(s, (e) => e.p),
                      r = 0.08 * (o[1] - o[0]) || 1,
                      l = d3
                        .scaleLinear()
                        .domain([o[0] - r, o[1] + r])
                        .nice()
                        .range([pe - he.b, he.t]);
                    (de.selectAll("*").remove(),
                      [[-1, 0.5, 1]].concat(i.map((e, t) => [t, e[2], e[3]])).forEach(([e, t, n], s) => {
                        (s % 2 == 0 &&
                          de
                            .append("rect")
                            .attr("x", a(t))
                            .attr("y", he.t)
                            .attr("width", a(n) - a(t))
                            .attr("height", pe - he.b - he.t)
                            .style("fill", "var(--surface-2)")
                            .style("opacity", 0.7),
                          de
                            .append("text")
                            .attr("class", "bl")
                            .attr("x", (a(t) + a(n)) / 2)
                            .attr("y", he.t - 9)
                            .attr("text-anchor", "middle")
                            .text(S(e)));
                      }),
                      l.ticks(5).forEach((e) => {
                        (de
                          .append("line")
                          .attr("x1", he.l)
                          .attr("x2", ce - he.r)
                          .attr("y1", l(e))
                          .attr("y2", l(e))
                          .style("stroke", "var(--line)"),
                          de
                            .append("text")
                            .attr("x", he.l - 8)
                            .attr("y", l(e) + 4)
                            .attr("text-anchor", "end")
                            .text(e));
                      }),
                      [0.5, 1, 2, 4, 8, 13, 20, 30, 50].forEach((e) =>
                        de
                          .append("text")
                          .attr("x", a(e))
                          .attr("y", pe - he.b + 16)
                          .attr("text-anchor", "middle")
                          .text(e),
                      ),
                      de
                        .append("text")
                        .attr("x", (he.l + ce - he.r) / 2)
                        .attr("y", pe - 6)
                        .attr("text-anchor", "middle")
                        .text("mode frequency (Hz, log scale)"),
                      de
                        .append("text")
                        .attr("transform", `translate(14,${(he.t + pe - he.b) / 2}) rotate(-90)`)
                        .attr("text-anchor", "middle")
                        .text("mode power (dB re 1 (µV/mm)²)"));
                    const d = e.modes[M.sel];
                    (d &&
                      e.modes.forEach((t, n) => {
                        const s = W(e, M.sel, n);
                        n !== M.sel &&
                          s >= 0.7 &&
                          O(t) &&
                          de
                            .append("line")
                            .attr("x1", a(d.f))
                            .attr("y1", l(d.p))
                            .attr("x2", a(t.f))
                            .attr("y2", l(t.p))
                            .style("stroke", "var(--ink-2)")
                            .style("stroke-width", 1 + (3 * (s - 0.7)) / 0.3)
                            .style("opacity", 0.55)
                            .style("pointer-events", "none");
                      }),
                      t &&
                        de
                          .append("g")
                          .selectAll("circle")
                          .data(t.modes)
                          .join("circle")
                          .attr("cx", (e) => a(e.f))
                          .attr("cy", (e) => l(e.p))
                          .attr("r", 5)
                          .style("fill", "none")
                          .style("stroke", "var(--ink-3)")
                          .style("stroke-width", 1.5)
                          .style("opacity", (e) => (O(e) ? 0.3 + 0.7 * e.rec : 0.1))
                          .on("pointermove", (e, n) => ae(ie(n, F[j()], t), e))
                          .on("pointerleave", () => {
                            se.hidden = !0;
                          }),
                      de
                        .append("g")
                        .selectAll("line")
                        .data(e.modes.filter(O))
                        .join("line")
                        .attr("x1", (e) => a(Math.max(0.5, e.f1)))
                        .attr("x2", (e) => a(Math.min(50, e.f3)))
                        .attr("y1", (e) => l(e.p))
                        .attr("y2", (e) => l(e.p))
                        .style("stroke", (e) => B(L(e.f)))
                        .style("stroke-width", 3)
                        .style("opacity", 0.45)
                        .style("stroke-linecap", "round"),
                      de
                        .append("g")
                        .selectAll("circle")
                        .data(e.modes)
                        .join("circle")
                        .attr("class", "m")
                        .attr("cx", (e) => a(e.f))
                        .attr("cy", (e) => l(e.p))
                        .attr("r", 6.5)
                        .style("fill", (e) => B(L(e.f)))
                        .style("stroke", "var(--surface)")
                        .style("stroke-width", 2)
                        .style("opacity", (e) => (O(e) ? 0.3 + 0.7 * e.rec : 0.1))
                        .attr("tabindex", 0)
                        .attr("role", "button")
                        .attr("aria-label", (e) => `${e.f.toFixed(2)} hertz mode, power ${e.p.toFixed(1)} dB`)
                        .on("pointermove", (t, n) => ae(ie(n, v[M.blk], e), t))
                        .on("pointerleave", () => {
                          se.hidden = !0;
                        })
                        .on("click", (t, n) => le(e.modes.indexOf(n)))
                        .on("keydown", (t, n) => {
                          ("Enter" !== t.key && " " !== t.key) || (t.preventDefault(), le(e.modes.indexOf(n)));
                        }),
                      d &&
                        de
                          .append("circle")
                          .attr("cx", a(d.f))
                          .attr("cy", l(d.p))
                          .attr("r", 11)
                          .style("fill", "none")
                          .style("stroke", "var(--ink)")
                          .style("stroke-width", 2)
                          .style("pointer-events", "none"));
                    const c = C();
                    ((n("stitle").innerHTML =
                      `Flow-mode spectrum · DBS${M.patient} · ${M.tp} ${y[M.tg].toLowerCase()} · ${v[M.blk].toLowerCase()}` +
                      ("lib" === c.tier ? '<span class="chip">liberal epochs</span>' : "")),
                      (n("ssub").textContent =
                        `${e.n} epochs · the same ${e.modes.length} common modes in every patient and block · ${e.modes.filter(z).length} found in all four patients' own fits`),
                      (n("key").innerHTML =
                        `<span><i style="background:var(--ink-2)"></i>${v[M.blk]}, coloured by band; fainter = found in fewer patients' own fits; bar = spread of the patients' own frequencies</span>` +
                        (t
                          ? `<span><i style="border:1.5px solid var(--ink-3);box-sizing:border-box"></i>${F[j()]}, same session, same modes</span>`
                          : "") +
                        '<span><i style="width:18px;height:2px;border-radius:0;background:var(--ink-2);vertical-align:3px"></i>Similarity 0.7 or more to the selected mode</span>'));
                  }
                  const me = [
                    ["B04", "on"],
                    ["B04", "off"],
                    ["C24", "on"],
                    ["C24", "off"],
                  ];
                  function ue() {
                    const e = R().modes[M.sel],
                      t = n("pgrid");
                    if (!e) return void (t.innerHTML = "");
                    const s = "pre" === M.blk,
                      a = [],
                      o = (e, t, n) => {
                        const a = H(e, t, n, M.blk);
                        if (!a) return null;
                        const o = s ? null : H(e, t, n, j());
                        return s ? a.p[M.sel] : o ? a.p[M.sel] - o.p[M.sel] : null;
                      };
                    c.forEach((e) =>
                      me.forEach(([t, n]) => {
                        const s = o(e, t, n);
                        null != s && a.push(s);
                      }),
                    );
                    const i = s ? null : Math.max(1, d3.max(a, Math.abs) || 1),
                      r = s ? d3.extent(a) : null,
                      d = (e) => {
                        if (null == e) return "transparent";
                        if (s) {
                          const t = (e - r[0]) / (r[1] - r[0] || 1);
                          return d3.interpolateRgb(Z.surface, Z.neg1)(0.15 + 0.75 * t);
                        }
                        const t = Math.min(1, Math.abs(e) / i);
                        return d3.interpolateRgb(Z.surface, e >= 0 ? Z.pos1 : Z.neg1)(0.9 * t);
                      };
                    ((t.innerHTML =
                      '<span class="h l"></span>' +
                      me.map(([e, t]) => `<span class="h">${e} · ${t}</span>`).join("") +
                      c
                        .map(
                          (t) =>
                            `<span class="h l">DBS${t}${e.ps[c.indexOf(t)] >= l.simmin ? "" : ' <span class="chip">not in own fit</span>'}</span>` +
                            me
                              .map(([e, n]) => {
                                const a = o(t, e, n),
                                  i = t === M.patient && e === M.tp && n === M.tg;
                                return `<button type="button" data-p="${t}" data-tp="${e}" data-tg="${n}" aria-pressed="${i}" style="background:${d(a)}">${null == a ? "—" : s ? a.toFixed(1) + " dB" : D(a, 1) + " dB"}</button>`;
                              })
                              .join(""),
                        )
                        .join("")),
                      t.querySelectorAll("button").forEach((e) =>
                        e.addEventListener("click", () => {
                          ((M.patient = e.dataset.p), (M.tp = e.dataset.tp), (M.tg = e.dataset.tg), T(), lt());
                        }),
                      ),
                      (n("gtitle").textContent = `The ${e.f.toFixed(2)} Hz mode in every patient · ${v[M.blk].toLowerCase()}`),
                      (n("gsub").textContent = s
                        ? "power of this one common mode in the rest block (dB) · click a cell to open that session"
                        : `power change of this one common mode against ${F[j()].toLowerCase()} (dB, red = stronger in stimulation) · click a cell to open that session`));
                  }
                  function be() {
                    const e = R(),
                      t = e.modes.length,
                      s = d3.select("#fl-sim");
                    s.selectAll("*").remove();
                    const a = 16,
                      o = (300 - a - 2) / Math.max(t, 1);
                    e.modes.forEach((e, t) => {
                      const n = B(L(e.f));
                      (s
                        .append("rect")
                        .attr("x", 2)
                        .attr("y", a + t * o + 0.5)
                        .attr("width", 9)
                        .attr("height", o - 1)
                        .style("fill", n),
                        s
                          .append("rect")
                          .attr("x", a + t * o + 0.5)
                          .attr("y", 2)
                          .attr("width", o - 1)
                          .attr("height", 9)
                          .style("fill", n));
                    });
                    for (let n = 0; n < t; n++)
                      for (let i = 0; i < t; i++) {
                        const t = W(e, n, i);
                        s.append("rect")
                          .attr("class", "c")
                          .attr("x", a + i * o)
                          .attr("y", a + n * o)
                          .attr("width", o - 0.6)
                          .attr("height", o - 0.6)
                          .style("fill", "var(--accent)")
                          .style("fill-opacity", Math.max(0.03, t * t))
                          .on("pointermove", (s) =>
                            ae(
                              `<b>${e.modes[n].f.toFixed(2)} Hz ↔ ${e.modes[i].f.toFixed(2)} Hz</b><div>${S(L(e.modes[n].f))} and ${S(L(e.modes[i].f))}</div><div>pattern similarity ${t.toFixed(2)}</div>`,
                              s,
                            ),
                          )
                          .on("pointerleave", () => {
                            se.hidden = !0;
                          })
                          .on("click", () => le(n));
                      }
                    M.sel >= 0 &&
                      t &&
                      s
                        .append("rect")
                        .attr("x", a - 0.5)
                        .attr("y", a + M.sel * o - 0.5)
                        .attr("width", t * o)
                        .attr("height", o)
                        .style("fill", "none")
                        .style("stroke", "var(--ink)")
                        .style("stroke-width", 1.5)
                        .style("pointer-events", "none");
                    let i = 0,
                      r = 0;
                    for (let n = 0; n < t; n++)
                      for (let s = n + 1; s < t; s++)
                        z(e.modes[n]) && z(e.modes[s]) && W(e, n, s) >= 0.7 && (i++, L(e.modes[n].f) !== L(e.modes[s].f) && r++);
                    n("simsub").textContent =
                      `among modes found in all four patients: ${i} pair${1 === i ? "" : "s"} at 0.7 or more, ${r} across bands`;
                    const l = n("like"),
                      d = e.modes[M.sel];
                    if (!d) return void (l.innerHTML = "");
                    const c = L(d.f),
                      p = d3
                        .range(t)
                        .filter((t) => t !== M.sel && O(e.modes[t]))
                        .sort((t, n) => W(e, M.sel, n) - W(e, M.sel, t))
                        .slice(0, 7);
                    ((l.innerHTML =
                      `<div class="lh">Modes whose flow pattern is closest to the selected ${d.f.toFixed(2)} Hz mode (1 = identical pattern, any phase)</div>` +
                      p
                        .map((t) => {
                          const n = e.modes[t],
                            s = W(e, M.sel, t),
                            a = L(n.f);
                          return `<button type="button" data-j="${t}"><span class="sw" style="background:${B(a)}"></span><span class="f">${n.f.toFixed(2)} Hz</span><span class="bar"><span style="width:${100 * s}%"></span></span><span class="s">${s.toFixed(2)}</span><span class="tag">${a !== c ? "other band · " + S(a) : "same band"} · ${n.hit}/${e.nwin} patients</span></button>`;
                        })
                        .join("")),
                      l.querySelectorAll("button").forEach((e) => e.addEventListener("click", () => le(+e.dataset.j))));
                  }
                  function ve() {
                    const e = R(),
                      t = A(),
                      s = n("tbody");
                    ((s.innerHTML = e.modes
                      .map((n, s) => {
                        const a = L(n.f),
                          o = G(e, s);
                        return `<tr data-i="${s}" tabindex="0" aria-selected="${s === M.sel}" class="${O(n) ? "" : "dim"}"><td><span class="sw" style="background:${B(a)};margin-right:6px"></span>${S(a)}</td><td>${n.f.toFixed(2)} Hz</td><td>${n.p.toFixed(1)} dB</td><td>${t ? D(n.p - t.modes[s].p, 1) + " dB" : ""}</td><td>${P(n).toFixed(0)} ms</td><td>${q(n).toFixed(1)}</td><td>${n.hit} of ${e.nwin}</td><td>${oe(n)}</td><td>${n.n50}${n.n50 <= 2 ? '<span class="chip">⚠ one or two electrodes</span>' : ""}</td><td>${o < 0 ? "none" : `${e.modes[o].f.toFixed(2)} Hz · ${W(e, s, o).toFixed(2)}`}</td></tr>`;
                      })
                      .join("")),
                      s.querySelectorAll("tr[data-i]").forEach((e) => {
                        const t = () => le(+e.dataset.i);
                        (e.addEventListener("click", t),
                          e.addEventListener("keydown", (e) => {
                            "Enter" === e.key && t();
                          }));
                      }),
                      (n("btitle").textContent = t ? "Summed flow-mode power by band, against rest" : "Summed flow-mode power by band"),
                      (n("bands").innerHTML = i
                        .map((n, s) => {
                          const a = t ? e.band[s] - t.band[s] : null,
                            o = t ? Math.min(50, (Math.abs(a) / 6) * 50) : 0;
                          return `<div class="row"><span class="bn"><span class="sw" style="background:var(--b${s})"></span>${n[0]} <span style="color:var(--ink-3)">${n[1]}</span></span><span class="bar">${t ? `<span style="background:var(--${a >= 0 ? "pos1" : "neg1"});${a >= 0 ? "left:50%" : "right:50%"};width:${o}%"></span>` : ""}</span><span class="bv">${t ? D(a) + " dB" : e.band[s].toFixed(1) + " dB"}</span><span class="bc">${e.nb[s]} mode${1 === e.nb[s] ? "" : "s"}</span></div>`;
                        })
                        .join("")));
                  }
                  const ge = n("flat"),
                    ye = d3.Delaunay.from(o);
                  let we = d3.range(m);
                  function xe() {
                    const e = window.devicePixelRatio || 1,
                      t = Math.max(80, Math.round(ge.clientWidth * e));
                    ge.width !== t && (ge.width = ge.height = t);
                    const n = ge.getContext("2d"),
                      a = U(),
                      i = (e) => ((e + p) / (2 * p)) * t,
                      r = (e) => ((p - e) / (2 * p)) * t,
                      l = t / 300,
                      d = i(1) - i(0);
                    (n.clearRect(0, 0, t, t),
                      (n.globalAlpha = 1),
                      (n.strokeStyle = Z.line),
                      (n.lineWidth = l),
                      (n.lineJoin = "round"),
                      (n.lineCap = "round"),
                      n.beginPath(),
                      n.arc(i(0), r(0), d, 0, u),
                      n.stroke(),
                      n.beginPath(),
                      n.moveTo(i(-0.1), r(0.995)),
                      n.lineTo(i(0), r(1.13)),
                      n.lineTo(i(0.1), r(0.995)),
                      n.stroke(),
                      (n.fillStyle = Z.ink2),
                      (n.font = `500 ${12 * l}px ${Z.sans}`),
                      (n.textAlign = "left"),
                      n.fillText("L", 4 * l, t - 6 * l),
                      (n.textAlign = "right"),
                      n.fillText("R", t - 4 * l, t - 6 * l),
                      (n.textAlign = "left"),
                      (n.strokeStyle = Z.ink3),
                      (n.lineWidth = 0.8 * l),
                      (n.globalAlpha = 0.55));
                    for (let e = 0; e < h; e++) b[e] < 0 && (n.beginPath(), n.arc(i(o[e][0]), r(o[e][1]), 1.6 * l, 0, u), n.stroke());
                    if (!a) return void (n.globalAlpha = 1);
                    const c = Math.cos(M.phase),
                      m = Math.sin(M.phase),
                      v = 24 * l;
                    for (const e of we) {
                      const t = f[e],
                        s = i(o[t][0]),
                        d = r(o[t][1]),
                        p = _(a, e, c, m),
                        h = J(a, e, c, m),
                        b = Math.cos(x[t]),
                        g = Math.sin(x[t]),
                        y = (p * b - h * g) * v,
                        w = -(p * g + h * b) * v,
                        $ = Math.hypot(y, w),
                        k = ne(a.env[e]);
                      if (
                        ((n.globalAlpha = 0.35 + 0.65 * a.env[e]),
                        (n.fillStyle = k),
                        (n.strokeStyle = k),
                        n.beginPath(),
                        n.arc(s, d, 1.5 * l, 0, u),
                        n.fill(),
                        $ > 1.2 * l)
                      ) {
                        ((n.lineWidth = 1.5 * l), n.beginPath(), n.moveTo(s, d), n.lineTo(s + y, d + w), n.stroke());
                        const e = y / $,
                          t = w / $,
                          a = Math.min(4.2 * l, 0.55 * $);
                        (n.beginPath(),
                          n.moveTo(s + y, d + w),
                          n.lineTo(s + y - e * a - t * a * 0.55, d + w - t * a + e * a * 0.55),
                          n.lineTo(s + y - e * a + t * a * 0.55, d + w - t * a - e * a * 0.55),
                          n.closePath(),
                          n.fill());
                      }
                    }
                    ((n.globalAlpha = 1), (n.fillStyle = Z.ink), (n.font = `${7 * l}px ${Z.mono}`), (n.textBaseline = "middle"));
                    for (const e of we.slice(-6)) {
                      const t = f[e];
                      n.fillText(s[t], i(o[t][0]) + 3 * l, r(o[t][1]) + 5 * l);
                    }
                    if (((n.textBaseline = "alphabetic"), M.hover >= 0)) {
                      const e = o[M.hover];
                      (n.beginPath(), n.arc(i(e[0]), r(e[1]), 6 * l, 0, u), (n.lineWidth = 1.4 * l), (n.strokeStyle = Z.ink), n.stroke());
                    }
                  }
                  (ge.addEventListener("pointermove", (e) => {
                    const t = ge.getBoundingClientRect(),
                      n = ((e.clientX - t.left) / t.width) * 2 * p - p,
                      s = p - ((e.clientY - t.top) / t.height) * 2 * p,
                      a = ye.find(n, s),
                      i = o[a][0] - n,
                      r = o[a][1] - s;
                    re(i * i + r * r < 0.03 ? a : -1, e);
                  }),
                    ge.addEventListener("pointerleave", () => re(-1)));
                  const $e = n("stage"),
                    ke = n("empty3d");
                  let Ee,
                    Me,
                    Te,
                    He,
                    Ce,
                    Re,
                    Ae,
                    Le,
                    Se,
                    Be = !1;
                  const Fe = (e, t, n) => [e, n, -t],
                    je = t.head;
                  let Pe = a.map((e) => [e[0], e[2], -e[1]]);
                  function qe(e, t) {
                    const n = atob(e),
                      s = new Uint8Array(n.length);
                    for (let e = 0; e < n.length; e++) s[e] = n.charCodeAt(e);
                    return new t(s.buffer);
                  }
                  function ze(e) {
                    const t = qe(je.pos, Int16Array),
                      n = new Float32Array(t.length);
                    for (let e = 0; e < t.length; e++) n[e] = t[e] * je.scale;
                    const s = new THREE.BufferGeometry();
                    return (
                      s.setAttribute("position", new THREE.BufferAttribute(n, 3)),
                      s.setIndex(new THREE.BufferAttribute(qe(je.idx, je.n > 65535 ? Uint32Array : Uint16Array), 1)),
                      s.computeVertexNormals(),
                      new THREE.Mesh(s, e)
                    );
                  }
                  function Oe(e) {
                    const t = new THREE.Raycaster(),
                      n = new THREE.Vector3(),
                      s = new THREE.Vector3(),
                      o = e.material.side;
                    ((e.material.side = THREE.DoubleSide), e.updateMatrixWorld());
                    const i = a.map((a) => {
                      (s.set(a[0], a[2], -a[1]).normalize(), t.set(n, s));
                      let o = 0;
                      for (const n of t.intersectObject(e)) n.distance < 1.4 && n.distance > o && (o = n.distance);
                      return ((o = (o || 0.97) + 0.035), [s.x * o, s.y * o, s.z * o]);
                    });
                    return ((e.material.side = o), i);
                  }
                  function De() {
                    try {
                      Ee = new THREE.WebGLRenderer({ antialias: !0, alpha: !0 });
                    } catch (e) {
                      return (
                        (ke.hidden = !1),
                        void (ke.textContent =
                          "The 3D head needs WebGL, which this browser has turned off. The flat map shows the same data.")
                      );
                    }
                    (Ee.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)),
                      $e.appendChild(Ee.domElement),
                      (Me = new THREE.Scene()),
                      (Te = new THREE.PerspectiveCamera(32, 1, 0.1, 30)),
                      Me.add(new THREE.AmbientLight(16777215, 0.6)));
                    const e = new THREE.DirectionalLight(16777215, 0.55);
                    (e.position.set(-1.6, 2.6, -2.4), Me.add(e));
                    const t = new THREE.DirectionalLight(16777215, 0.2);
                    (Te.add(t), Me.add(Te), (Ae = ze(new THREE.MeshLambertMaterial({ color: 14540253 }))), Me.add(Ae), (Pe = Oe(Ae)));
                    const n = new THREE.ConeGeometry(0.028, 1, 10);
                    (n.translate(0, 0.5, 0),
                      (Ce = new THREE.InstancedMesh(n, new THREE.MeshLambertMaterial({ color: 16777215 }), m)),
                      (Re = new THREE.InstancedMesh(
                        new THREE.SphereGeometry(0.018, 10, 8),
                        new THREE.MeshLambertMaterial({ color: 16777215 }),
                        h,
                      )));
                    const s = new THREE.Color(1, 1, 1),
                      o = new THREE.Matrix4();
                    a.forEach((e, t) => {
                      (o.makeTranslation(...Pe[t]), Re.setMatrixAt(t, o), Re.setColorAt(t, s));
                    });
                    for (let e = 0; e < m; e++) Ce.setColorAt(e, s);
                    (Me.add(Ce),
                      Me.add(Re),
                      (Le = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), new THREE.MeshBasicMaterial({ wireframe: !0 }))),
                      (Le.visible = !1),
                      Me.add(Le),
                      (He = new THREE.OrbitControls(Te, Ee.domElement)),
                      (He.enableZoom = !1),
                      (He.enablePan = !1),
                      (He.rotateSpeed = 0.8),
                      He.addEventListener("change", () => {
                        M.play || Ze();
                      }),
                      (Se = new THREE.Raycaster()),
                      Ee.domElement.addEventListener("pointermove", (e) => {
                        if (e.buttons) return;
                        const t = Ee.domElement.getBoundingClientRect();
                        Se.setFromCamera(
                          { x: ((e.clientX - t.left) / t.width) * 2 - 1, y: -(((e.clientY - t.top) / t.height) * 2 - 1) },
                          Te,
                        );
                        const n = Se.intersectObject(Ae)[0];
                        if (!n) return re(-1);
                        const s = n.point,
                          o = s.length(),
                          i = s.x / o,
                          r = -s.z / o,
                          l = s.y / o;
                        let d = -1,
                          c = 0.985;
                        for (let e = 0; e < h; e++) {
                          const t = a[e][0] * i + a[e][1] * r + a[e][2] * l;
                          t > c && ((c = t), (d = e));
                        }
                        re(d, e);
                      }),
                      Ee.domElement.addEventListener("pointerleave", () => re(-1)),
                      new ResizeObserver(Ne).observe($e),
                      (Be = !0),
                      Ve("Above"));
                  }
                  const Ie = {
                    Above: [0, 4.9, 0.02],
                    Back: [0, 2.2, 4.3],
                    Left: [-4.6, 1.4, 0],
                    Right: [4.6, 1.4, 0],
                    Front: [0, 1.6, -4.5],
                  };
                  function Ve(e) {
                    Be && (Te.position.set(...Ie[e]), Te.up.set(0, 1, 0), He.target.set(0, -0.2, 0), He.update(), Ze());
                  }
                  const We = n("views");
                  for (const e in Ie) {
                    const t = document.createElement("button");
                    ((t.type = "button"), (t.textContent = e), t.addEventListener("click", () => Ve(e)), We.appendChild(t));
                  }
                  function Ge() {
                    const e = n("orient");
                    if (!e || !Be) return;
                    const t = Te.position.clone().sub(He.target).normalize(),
                      s = [];
                    (t.y > 0.9
                      ? s.push("directly above")
                      : (t.z > 0.35 ? s.push("behind") : t.z < -0.35 && s.push("the front"),
                        t.x > 0.35 ? s.push("the right side") : t.x < -0.35 && s.push("the left side"),
                        t.y > 0.3 ? s.push("above") : t.y < -0.3 && s.push("below")),
                      (e.textContent = "Viewing from " + s.join(", ")));
                  }
                  function Ne() {
                    if (!Be) return;
                    const e = $e.clientWidth,
                      t = $e.clientHeight;
                    e && t && (Ee.setSize(e, t, !1), (Te.aspect = e / t), Te.updateProjectionMatrix(), Ze());
                  }
                  const Ue = new THREE.Matrix4(),
                    _e = new THREE.Quaternion(),
                    Je = new THREE.Vector3(),
                    Xe = new THREE.Vector3(),
                    Ye = new THREE.Vector3(),
                    Qe = new THREE.Vector3(0, 1, 0);
                  function Ze() {
                    if (!Be) return;
                    Ge();
                    const e = U();
                    if (((Ce.visible = !!e), e)) {
                      const t = Math.cos(M.phase),
                        n = Math.sin(M.phase);
                      for (let s = 0; s < m; s++) {
                        const a = f[s],
                          o = _(e, s, t, n),
                          i = J(e, s, t, n),
                          r = k[a],
                          l = E[a];
                        Ye.set(...Fe(o * r[0] + i * l[0], o * r[1] + i * l[1], o * r[2] + i * l[2]));
                        const d = Ye.length();
                        (d > 1e-4 ? _e.setFromUnitVectors(Qe, Ye.multiplyScalar(1 / d)) : _e.identity(),
                          Je.set(...Pe[a]),
                          Xe.set(1, Math.max(0.4 * d, 0.001), 1),
                          Ue.compose(Je, _e, Xe),
                          Ce.setMatrixAt(s, Ue));
                      }
                      Ce.instanceMatrix.needsUpdate = !0;
                    }
                    (M.hover >= 0 ? (Le.position.set(...Pe[M.hover]), (Le.visible = !0)) : (Le.visible = !1), Ee.render(Me, Te));
                  }
                  function Ke() {
                    if (!Be) return;
                    const e = U(),
                      t = new THREE.Color(),
                      n = new THREE.Color(Z.ink3);
                    for (let s = 0; s < h; s++) {
                      const a = b[s];
                      if (a < 0 || !e) {
                        (Re.setColorAt(s, n), a >= 0 && Ce.setColorAt(a, n));
                        continue;
                      }
                      const o = te(e.env[a]);
                      (t.setRGB(K[o] / 255, K[o + 1] / 255, K[o + 2] / 255), Ce.setColorAt(a, t), Re.setColorAt(s, t));
                    }
                    ((Ce.instanceColor.needsUpdate = !0),
                      (Re.instanceColor.needsUpdate = !0),
                      Ae.material.color.set(Z.body),
                      Le.material.color.set(Z.ink));
                  }
                  const et = n("play"),
                    tt = n("phase"),
                    nt = n("phaseo");
                  function st() {
                    (xe(), Ze());
                    const e = Math.round((M.phase / u) * 360) % 360;
                    ((tt.value = e), (nt.textContent = e + "°"));
                  }
                  (et.addEventListener("click", () => {
                    ((M.play = !M.play), (et.textContent = M.play ? "Pause" : "Play"));
                  }),
                    tt.addEventListener("input", () => {
                      ((M.play = !1), (et.textContent = "Play"), (M.phase = (+tt.value / 360) * u), st());
                    }));
                  let at,
                    ot = !1,
                    it = performance.now();
                  function rt(e) {
                    const t = Math.min(100, e - it);
                    ((it = e),
                      M.play &&
                        ot &&
                        !document.getElementById("tab-ephys").hidden &&
                        U() &&
                        ((M.phase = (M.phase + (t / 1e3) * u * 0.4) % u), st()),
                      requestAnimationFrame(rt));
                  }
                  function lt() {
                    ((M.sel >= 0 && M.sel < R().modes.length) || N(), Q(), ee(), fe(), ue(), be(), ve());
                    const e = U();
                    ((we = e ? d3.range(m).sort((t, n) => e.env[t] - e.env[n]) : d3.range(m)),
                      (n("mtitle").textContent = e ? `${e.f.toFixed(2)} Hz flow mode · ${S(L(e.f))}` : "No mode in this block"),
                      (n("msub").textContent = e
                        ? `power ${e.p.toFixed(1)} dB · fades in ${P(e).toFixed(0)} ms (${q(e).toFixed(1)} cycles) · found in ${e.hit} of ${R().nwin} patients' own fits · ${e.n50} electrode${1 === e.n50 ? "" : "s"} at half peak or more`
                        : ""),
                      Ke(),
                      st());
                  }
                  (new IntersectionObserver((e) => {
                    ot = e[0].isIntersecting;
                  }).observe(e),
                    (n("notes").innerHTML = [
                      `Why one fit for everyone: each patient is stimulated at their own SCCwm convergence spot, so the question is which scalp flow the four of them share. Fitting each patient separately gave each one a different set of frequencies, which cannot be compared. Here the modes are fitted once, on the ${l.fit.map((e) => v[e].toLowerCase()).join(", ")} blocks of every on-target session (B04 and C24) pooled over all four patients, and that one set is used everywhere.`,
                      `Weighting: each patient contributes equally to the fit, however many epochs they have, and each patient's data is divided by their own gradient variance so a patient with a larger signal does not set the modes. Epochs in the fit: ${c.map((e) => `DBS${e} ${d[M.pre].nfit[e]}`).join(", ")}.`,
                      `Found in patients: the same DMD is fitted to each patient's own on-target stimulation data. A common mode counts as found in that patient when the patient's own fit has a mode within 1 Hz or 20% of its frequency with pattern similarity of ${l.simmin} or more. The table lists the frequency where each patient's own fit puts it; a dash means no match. A mode found in all four is the best candidate for a shared DBS response.`,
                      "Power in a block: every block of every session, including off-target sessions and rest blocks that were not part of the fit, is projected onto the common modes. The power shown is that mode's share of the block, in dB re 1 (µV/mm)² without the per-patient scaling, so values can be compared between blocks of one session and, more loosely, between patients.",
                      "Off-target sessions are not used to fit the modes, so they act as a control: a mode that rises with on-target stimulation but not off-target is specific to the target.",
                      `Method: each 2 s epoch is downsampled to ${l.fs} Hz. No band-pass filter is applied, so one fit covers every frequency. The ${2 * m} gradient components are projected onto ${l.q} components shared by all patients, stacked with ${l.h} time lags, and a rank-${l.rank} DMD is fitted. The strongest ${l.keep} modes between 0.5 and 50 Hz are kept.`,
                      `Edge electrodes: the ${h - m} sensors on the cheeks, neck and lowest ring of the net (drawn as grey rings) are left out, and gradients use only the ${m} that remain.`,
                      `Gradient: at every remaining electrode a plane is fitted by least squares to the potential at that electrode and its ${l.knb} nearest remaining sensors, giving the slope in µV/mm along two scalp directions. The arrow points toward rising potential. Nothing is interpolated between electrodes.`,
                      "Similarity compares two modes' whole arrow patterns, ignoring their frequency and phase offset: 1 means the same flow pattern, 0 means unrelated. Lines in the spectrum join the selected mode to every mode at 0.7 or more.",
                      `"Before the gradient": the jittered median option replaces each sample with the weighted median over the sensors that could sit at that site under ${l.jit} mm placement jitter. It has its own common fit, so its modes differ from the unfiltered ones.`,
                      "The gradient ignores anything shared by all electrodes, so it does not depend on the reference, and it favours sources near the scalp over deep ones.",
                      "Playback runs every mode at the same display speed so its motion is visible; it is not real time.",
                      `${je.credit} Electrodes are placed on its surface along their direction from the head centre, so their position on the model is approximate; this is not the patient's head.`,
                      `Source: the <a href="${t.source?.url || "#"}" target="_blank" rel="noopener">SCC DBS Gradient Modes</a> artifact, data copied as it is (imported ${t.source?.imported || ""}).`,
                    ]
                      .map((e) => `<li>${e}</li>`)
                      .join("")),
                    (et.textContent = M.play ? "Pause" : "Play"),
                    N(),
                    De(),
                    lt(),
                    Ne(),
                    requestAnimationFrame(rt),
                    new ResizeObserver(() => {
                      (clearTimeout(at), (at = setTimeout(st, 80)));
                    }).observe(ge.parentElement));
                })(e, t)
              : (e.innerHTML = '<p class="fnote">No flow data here.</p>');
          })
          .catch((t) => {
            e.innerHTML = `<p class="fnote">The flow modes did not load: ${t.message}</p>`;
          }));
    },
  };
})();
