/*! Brain Atlas. Apache-2.0 licence: see LICENSE and NOTICE. */
!(function (t) {
  "use strict";
  const e = [
      [0.5, 0.03, 0.05],
      [0.97, 0.33, 0.08],
      [1, 0.92, 0.52],
    ],
    n = [
      [0.05, 0.12, 0.52],
      [0.12, 0.47, 0.98],
      [0.62, 0.93, 1],
    ];
  function o(t, e) {
    const n = (e = Math.min(1, Math.max(0, e))) < 0.5 ? 0 : 1,
      o = e < 0.5 ? 2 * e : 2 * e - 1,
      r = t[n],
      a = t[n + 1];
    return [r[0] + (a[0] - r[0]) * o, r[1] + (a[1] - r[1]) * o, r[2] + (a[2] - r[2]) * o];
  }
  function r(t, r) {
    const a = Math.abs(t);
    if (0 === a || a < r) return null;
    const s = (a - r) / Math.max(1 - r, 0.001);
    return o(t > 0 ? e : n, s);
  }
  function a(t) {
    if ("function" != typeof atob) return new Uint8Array(Buffer.from(t, "base64"));
    const e = atob(t.trim()),
      n = new Uint8Array(e.length);
    for (let t = 0; t < e.length; t++) n[t] = e.charCodeAt(t);
    return n;
  }
  const s = { int16: Int16Array, uint16: Uint16Array, int8: Int8Array, uint8: Uint8Array, float32: Float32Array };
  function i(t, e) {
    const n = s[e.dtype];
    return new n(t.buffer, t.byteOffset + e.offset, e.bytes / n.BYTES_PER_ELEMENT);
  }
  const l = [
    { key: "Frontal", rgb: [84 / 255, 140 / 255, 230 / 255], hex: "#548ce6" },
    { key: "Parietal", rgb: [240 / 255, 178 / 255, 60 / 255], hex: "#f0b23c" },
    { key: "Temporal", rgb: [96 / 255, 188 / 255, 110 / 255], hex: "#60bc6e" },
    { key: "Occipital", rgb: [222 / 255, 88 / 255, 92 / 255], hex: "#de585c" },
    { key: "Cingulate", rgb: [176 / 255, 118 / 255, 214 / 255], hex: "#b076d6" },
    { key: "Insula", rgb: [58 / 255, 196 / 255, 196 / 255], hex: "#3ac4c4" },
    { key: "Subcortical", rgb: [200 / 255, 212 / 255, 232 / 255], hex: "#c8d4e8" },
  ];
  function f(t, e, n) {
    const o = Math.abs(t);
    return n < -26 || (Math.hypot(t, e) < 26 && n < 16)
      ? "Subcortical"
      : o >= 26 && o <= 44 && e >= -24 && e <= 24 && n >= -14 && n <= 22
        ? "Insula"
        : o <= 18 && e >= -54 && e <= 46 && n >= -4 && n <= 48
          ? "Cingulate"
          : e < -64
            ? "Occipital"
            : e > 10 && n > -24
              ? "Frontal"
              : n < 12 && o > 32
                ? "Temporal"
                : e <= 10 && n >= 12
                  ? "Parietal"
                  : "Subcortical";
  }
  function c(t, e) {
    return [0, 1, 2].map((n) => e[n][0] * t[0] + e[n][1] * t[1] + e[n][2] * t[2] + e[n][3]);
  }
  function u(t, e) {
    return "resection" === t ? (/lesion|correlome/i.test(String(e?.category || "")) ? 1 : -1) : -1 === t || "-1" === t ? -1 : 1;
  }
  function h(t) {
    const e = Math.min(1, Math.max(0, +t || 0));
    return e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2;
  }
  const p = {
    HOT: e,
    COLD: n,
    CONN_LOBES: l,
    ramp: o,
    mapColor: r,
    css: function (t) {
      return `rgb(${t.map((t) => Math.round(255 * t)).join(",")})`;
    },
    lut: function (t, e) {
      const n = new Uint8ClampedArray(1020);
      for (let o = -127; o <= 127; o++) {
        const a = r((o / 127) * e, t);
        if (!a) continue;
        const s = 4 * (o + 127);
        ((n[s] = 255 * a[0]), (n[s + 1] = 255 * a[1]), (n[s + 2] = 255 * a[2]), (n[s + 3] = 235));
      }
      return n;
    },
    b64: a,
    gunzip: async function (t) {
      if (31 !== t[0] || 139 !== t[1]) return t;
      if ("undefined" == typeof DecompressionStream) {
        if ("function" == typeof require) return new Uint8Array(require("zlib").gunzipSync(t));
        throw new Error("This browser cannot unpack the map data (no DecompressionStream).");
      }
      const e = new Blob([t]).stream().pipeThrough(new DecompressionStream("gzip"));
      return new Uint8Array(await new Response(e).arrayBuffer());
    },
    block: i,
    decodeSurface: function (t, e, n) {
      const o = e.layout,
        r = (t) => Float32Array.from(t, (t) => t / 100),
        a = i(t, o.sulc),
        s = i(t, o.vals),
        l = e.nverts,
        f = [];
      for (let t = 0; t < o.vals.shape[0]; t++) {
        const e = n[t] / 127;
        f.push(Float32Array.from(s.subarray(t * l, (t + 1) * l), (t) => t * e));
      }
      return {
        n: l,
        nleft: e.nleft,
        nfacesLeft: e.nfaces_left,
        nfaces: e.nfaces,
        pial: r(i(t, o.pial)),
        infl: r(i(t, o.infl)),
        faces: new Uint16Array(i(t, o.faces)),
        sulc: Float32Array.from(a, (t) => t / 127),
        vals: f,
      };
    },
    decodePoints: function (t, e, n, o) {
      return e.map(({ offset: e, count: r }, a) => {
        const s = o[a] / 127,
          i = new Float32Array(3 * r),
          l = new Float32Array(r);
        for (let o = 0; o < r; o++) {
          const r = e + 4 * o,
            a = c([t[r], t[r + 1], t[r + 2]], n);
          ((i[3 * o] = a[0]), (i[3 * o + 1] = a[1]), (i[3 * o + 2] = a[2]));
          const f = t[r + 3];
          l[o] = (f > 127 ? f - 256 : f) * s;
        }
        return { pos: i, val: l, count: r };
      });
    },
    decodeFibers: function (t, e) {
      const n = new Uint16Array(t.buffer, t.byteOffset + e.counts, e.n),
        o = new Int16Array(t.buffer, t.byteOffset + e.pts, 3 * e.npts),
        r = new Uint8Array(t.buffer, t.byteOffset + e.w, e.n),
        a = Float32Array.from(o, (t) => t / e.scale),
        s = new Float32Array(e.npts),
        i = new Uint32Array(2 * (e.npts - e.n));
      let l = 0,
        f = 0;
      for (let t = 0; t < e.n; t++) {
        const e = n[t],
          o = r[t] / 255;
        for (let t = 0; t < e; t++) ((s[l + t] = o), t < e - 1 && ((i[f++] = l + t), (i[f++] = l + t + 1)));
        l += e;
      }
      return { pos: a, w: s, idx: i, n: e.n, total: e.total };
    },
    subsampleFiberIdx: function (t, e) {
      if (!t || t.length < 2 || !(e > 0)) return t;
      const n = [0],
        o = t.length >>> 1;
      for (let e = 1; e < o; e++) t[2 * e] !== t[2 * e - 1] && n.push(e);
      const r = n.length;
      if (r <= e) return t;
      const a = [];
      let s = 0;
      for (let t = 0; t < e; t++) {
        const i = Math.floor((t * r) / e),
          l = n[i],
          f = i + 1 < r ? n[i + 1] : o;
        (a.push([l, f]), (s += f - l));
      }
      const i = new Uint32Array(2 * s);
      let l = 0;
      for (let e = 0; e < a.length; e++) {
        const [n, o] = a[e];
        (i.set(t.subarray(2 * n, 2 * o), l), (l += 2 * (o - n)));
      }
      return i;
    },
    decodeConnectome: function (t) {
      const e = a(t.counts),
        n = a(t.pts),
        o = t.scale || 10,
        r = new Uint16Array(e.buffer, e.byteOffset, t.n),
        s = new Int16Array(n.buffer, n.byteOffset, 3 * t.npts),
        i = Float32Array.from(s, (t) => t / o);
      let l = 0;
      for (let e = 0; e < t.n; e++) r[e] > 1 && (l += r[e] - 1);
      const f = new Uint32Array(2 * l),
        c = new Uint32Array(t.n + 1);
      let u = 0,
        h = 0;
      for (let e = 0; e < t.n; e++) {
        const t = r[e];
        for (let e = 0; e < t - 1; e++) ((f[h++] = u + e), (f[h++] = u + e + 1));
        ((u += t), (c[e + 1] = h));
      }
      return {
        pos: i,
        idx: f,
        segEnd: c,
        counts: r,
        n: t.n,
        total: t.total,
        name: t.name || "",
        licence: t.licence || "",
        page: t.page || "",
      };
    },
    colorConnectome: function (t, e = null) {
      const n = t.pos,
        o = t.counts,
        r = t.n || 0,
        a = Math.floor(n.length / 3),
        s = new Float32Array(3 * a),
        i = Object.fromEntries(l.map((t) => [t.key, t.rgb]));
      if (e && e.lobeColors)
        for (const [t, n] of Object.entries(e.lobeColors))
          Array.isArray(n) &&
            n.length >= 3 &&
            (i[t] = n[0] > 1 || n[1] > 1 || n[2] > 1 ? [n[0] / 255, n[1] / 255, n[2] / 255] : [n[0], n[1], n[2]]);
      let c = f;
      if (e && e.pial && e.labels && e.regionLobe) {
        const t = e.pial,
          n = e.labels,
          o = e.regionLobe,
          r = Math.min(Math.floor(t.length / 3), n.length),
          a = 12,
          s = new Map(),
          i = (t, e, n) => `${t},${e},${n}`;
        for (let e = 0; e < r; e++) {
          const r = n[e];
          if (!r || !o[r]) continue;
          const l = i(Math.floor(t[3 * e] / a), Math.floor(t[3 * e + 1] / a), Math.floor(t[3 * e + 2] / a));
          let f = s.get(l);
          (f || ((f = []), s.set(l, f)), f.push(e));
        }
        if (s.size > 0) {
          const e = 256;
          c = (r, l, f) => {
            const c = Math.floor(r / a),
              u = Math.floor(l / a),
              h = Math.floor(f / a);
            let p = -1,
              d = e;
            for (let e = -1; e <= 1; e++)
              for (let n = -1; n <= 1; n++)
                for (let o = -1; o <= 1; o++) {
                  const a = s.get(i(c + e, u + n, h + o));
                  if (a)
                    for (let e = 0; e < a.length; e++) {
                      const n = a[e],
                        o = t[3 * n] - r,
                        s = t[3 * n + 1] - l,
                        i = t[3 * n + 2] - f,
                        c = o * o + s * s + i * i;
                      c < d && ((d = c), (p = n));
                    }
                }
            return p >= 0 ? o[n[p]] : "Subcortical";
          };
        }
      }
      const u = i.Subcortical;
      let h = 0;
      for (let t = 0; t < r; t++) {
        const e = o ? o[t] : 0;
        if (e <= 0 || h + e > a) break;
        const r = 3 * h,
          l = 3 * (h + e - 1),
          f = i[c(n[r], n[r + 1], n[r + 2])] || u,
          p = i[c(n[l], n[l + 1], n[l + 2])] || u,
          d = Math.max(1, e - 1);
        for (let t = 0; t < e; t++) {
          const e = t / d,
            n = e * e * (3 - 2 * e),
            o = 3 * (h + t);
          ((s[o] = f[0] + (p[0] - f[0]) * n), (s[o + 1] = f[1] + (p[1] - f[1]) * n), (s[o + 2] = f[2] + (p[2] - f[2]) * n));
        }
        h += e;
      }
      return { colors: s, lobes: l };
    },
    formatAbstract: function (t) {
      const e = String(t || "").trim();
      if (!e) return "";
      const n = (t) => t.replace(/[&<>"']/g, (t) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[t]),
        o = new Set(["sup", "sub", "i", "em", "b", "strong"]),
        r = [];
      let a = "",
        s = !1,
        i = "",
        l = [];
      const f = () => {
          (() => {
            for (; l.length;) a += `</${l.pop()}>`;
          })();
          const t = a.trim();
          (t && r.push(t), (a = ""));
        },
        c = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g;
      let u,
        h = 0;
      const p = (t) => {
        if (s) return void (i += t);
        t.split(/\n\s*\n/).forEach((t, e) => {
          (e > 0 && f(), (a += n(t)));
        });
      };
      for (; (u = c.exec(e));) {
        (p(e.slice(h, u.index)), (h = c.lastIndex));
        const t = "/" === u[1],
          r = u[2].toLowerCase();
        if (/^h[1-6]$/.test(r))
          if (t) {
            if (s) {
              s = !1;
              const t = i.trim();
              (t && (a += `<b class="abs-h">${n(t)}</b> `), (i = ""));
            }
          } else (f(), (s = !0), (i = ""));
        else
          "p" === r
            ? f()
            : "br" !== r || t
              ? o.has(r) && !s && (t ? l.length && l[l.length - 1] === r && (l.pop(), (a += `</${r}>`)) : (l.push(r), (a += `<${r}>`)))
              : s || (a += "<br>");
      }
      return (p(e.slice(h)), s && i.trim() && (a += `<b class="abs-h">${n(i.trim())}</b>`), f(), r.map((t) => `<p>${t}</p>`).join(""));
    },
    vox2mm: c,
    mm2vox: function (t, e, n) {
      return [0, 1, 2].map((o) => Math.min(n[o] - 1, Math.max(0, Math.round((t[o] - e[o][3]) / e[o][o]))));
    },
    vidx: function (t, e, n, o) {
      return (n * o[1] + e) * o[0] + t;
    },
    fmt: function (t) {
      if (null == t || !isFinite(t)) return "—";
      const e = Math.abs(t),
        n = t < 0 ? "−" : t > 0 ? "+" : "";
      if (e < 1e-9) return "0";
      // three figures, so the peaks of maps with very small values still rank
      if (e < 0.01) {
        const [t, o] = e.toExponential(2).split("e-");
        return `${n}${t}×10⁻${[...o].map((t) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[t]).join("")}`;
      }
      return n + (e >= 10 ? e.toFixed(1) : e >= 1 ? e.toFixed(2) : e.toFixed(3));
    },
    signed: function (t) {
      return t < 0 ? `−${Math.abs(t)}` : `${t}`;
    },
    pushforwardDriveGain: u,
    pushforwardSummary: function (t, e = {}) {
      const n = "resection" === e.drive ? "resection" : -1 === e.drive || "-1" === e.drive ? -1 : 1,
        o = e.kind || "all",
        r = !1 !== e.showProp,
        a = e.categories && e.categories.size ? e.categories : null,
        s = "resection" === e.refDrive ? "resection" : -1 === e.refDrive || "-1" === e.refDrive ? -1 : 1,
        i = e.refMaps ? new Map(e.refMaps.map((t) => [t.id, t])) : null,
        l = e.condOrder || [],
        f = [];
      for (const e of t || []) {
        if (!r && e.proprietary) continue;
        if ("all" !== o && e.kind !== o) continue;
        if (a && !a.has(e.category)) continue;
        const t = u(n, e),
          l = (e.strength || 0) * t,
          c = (e.value || 0) * t,
          h = (e.coverage || 0) > 1e-4,
          p = i ? i.get(e.id) : null,
          d = p ? u(s, p) : 1,
          g = p ? (p.strength || 0) * d : null,
          m = !!p && (p.coverage || 0) > 1e-4,
          b = null != g ? l - g : null;
        f.push({ ...e, eff: l, effVal: c, reached: h, refEff: g, refReached: m, delta: b });
      }
      const c = new Map();
      for (const t of f) {
        const e = t.condition || "Unlabeled";
        (c.has(e) || c.set(e, []), c.get(e).push(t));
      }
      const h = (t) => {
          const e = l.indexOf(t);
          return e >= 0 ? e : 1e6;
        },
        p = [...c.entries()]
          .map(([t, e]) => {
            e.sort((t, e) => Math.abs(e.eff) - Math.abs(t.eff) || e.coverage - t.coverage);
            const n = e.filter((t) => t.reached),
              o = n[0] || e[0] || null,
              r = n.length ? o.eff : 0;
            let a = 0,
              s = 0,
              l = 1 / 0,
              f = -1 / 0,
              c = !1,
              u = !1;
            for (const t of n)
              ((a += t.eff),
                (s += t.eff * t.eff),
                t.eff < l && (l = t.eff),
                t.eff > f && (f = t.eff),
                t.eff >= 0.15 && (c = !0),
                t.eff <= -0.15 && (u = !0));
            const h = n.length ? a / n.length : 0,
              p = n.length ? Math.sqrt(s / n.length) : 0;
            let d = null,
              g = null,
              m = null,
              b = null;
            if (i) {
              const t = e.filter((t) => t.refReached && null != t.refEff);
              if (t.length) {
                let e = t[0].refEff,
                  n = 0;
                for (const o of t) (Math.abs(o.refEff) > Math.abs(e) && (e = o.refEff), (n += o.refEff));
                ((d = e), (g = n / t.length));
              } else ((d = 0), (g = 0));
              ((m = r - d), (b = h - g));
            }
            return {
              condition: t,
              kind: e.some((t) => "disorder" === t.kind) ? "disorder" : "behavior",
              maps: e,
              nTotal: e.length,
              nReached: n.length,
              peak: r,
              peakMap: o,
              mean: h,
              rms: p,
              min: n.length ? l : 0,
              max: n.length ? f : 0,
              signDisagree: c && u,
              refPeak: d,
              refMean: g,
              deltaPeak: m,
              deltaMean: b,
            };
          })
          .sort((t, e) => h(t.condition) - h(e.condition) || t.condition.localeCompare(e.condition));
      let d = 0,
        g = 0,
        m = 0,
        b = 0,
        M = 0,
        y = 0;
      for (const t of f)
        if ((t.reached && y++, (d += t.eff * t.eff), Math.abs(t.eff) > M && (M = Math.abs(t.eff)), null != t.refEff)) {
          ((g += t.refEff * t.refEff), (m += t.eff * t.refEff));
          const e = t.eff - t.refEff;
          b += e * e;
        }
      const w = Math.sqrt(d),
        S = Math.sqrt(g),
        x = i && w > 1e-9 && S > 1e-9 ? m / (w * S) : null,
        k = i ? Math.sqrt(b) : null;
      let A = null,
        v = null,
        E = null;
      for (const t of p) t.nReached && (t.peak > 0 && (!A || t.peak > A.peak) && (A = t), t.peak < 0 && (!v || t.peak < v.peak) && (v = t));
      if (i) for (const t of p) null != t.deltaPeak && (!E || Math.abs(t.deltaPeak) > Math.abs(E.deltaPeak)) && (E = t);
      return {
        maps: f,
        conditions: p,
        stats: {
          nTotal: f.length,
          nReached: y,
          nConditions: p.length,
          nConditionsReached: p.filter((t) => t.nReached > 0).length,
          l2Norm: w,
          maxAbs: M,
          cosine: x,
          deltaNorm: k,
          topPos: A,
          topNeg: v,
          topShift: E,
        },
      };
    },
    pushforwardCSV: function (t, e = {}) {
      const n = (t) => {
          const e = String(t ?? "");
          return /[",\n\r]/.test(e) ? `"${e.replace(/"/g, '""')}"` : e;
        },
        o = e.mni || ["", "", ""],
        r = [
          [
            "spot_label",
            "x_mm",
            "y_mm",
            "z_mm",
            "kernel",
            "radius_mm",
            "drive",
            "map_id",
            "condition",
            "kind",
            "category",
            "map_short",
            "leader",
            "pushforward_norm",
            "raw_value",
            "coverage",
            "ref_norm",
            "delta_norm",
            "sign_note",
          ].join(","),
        ];
      for (const a of t || [])
        r.push(
          [
            e.label || "",
            o[0],
            o[1],
            o[2],
            e.kernel || "",
            e.radius ?? "",
            e.drive ?? 1,
            a.id,
            a.condition,
            a.kind,
            a.category,
            a.short,
            a.leader,
            Number.isFinite(a.eff) ? a.eff.toFixed(5) : "",
            Number.isFinite(a.effVal) ? a.effVal.toFixed(5) : "",
            Number.isFinite(a.coverage) ? a.coverage.toFixed(4) : "",
            null != a.refEff && Number.isFinite(a.refEff) ? a.refEff.toFixed(5) : "",
            null != a.delta && Number.isFinite(a.delta) ? a.delta.toFixed(5) : "",
            a.sign || "",
          ]
            .map(n)
            .join(","),
        );
      return r.join("\n") + "\n";
    },
    decimateEase: h,
    decimateSplitLayout: function (t, e = 195, n = "horizontal") {
      const o = h(t),
        r = Math.max(0, +e || 0) * o,
        a = r / 195;
      return "vertical" === n
        ? { e: o, eeg: [0, 0, 1.05 * r], brain: [0, 0, 0], tracts: [0, 0, 0.82 * -r], camScale: 1 + 1.55 * a }
        : "triad" === n
          ? { e: o, eeg: [0.72 * -r, 0, 0.56 * r], brain: [0, 0, 0], tracts: [0.72 * r, 0, 0.44 * -r], camScale: 1 + 1.1 * a }
          : { e: o, eeg: [-r, 0, 0], brain: [0, 0, 0], tracts: [r, 0, 0], camScale: 1 + 1.42 * a };
    },
    decimateLayerLabels: function (t) {
      const e = String((t && (t.disease || t.label)) || "").trim();
      return { eeg: "Scalp sensors", brain: e ? `${e} map` : "Map", tracts: "White matter" };
    },
    decimateMapSections: function (t) {
      const e = [],
        n = [],
        o = (t) => {
          const e = String(t.disease || "").trim(),
            n = String(t.label || "").trim(),
            o = e && n && !n.toLowerCase().startsWith(e.toLowerCase()) ? `${e} · ${n}` : n || e;
          return { ...t, optLabel: o + (t.proprietary ? " · proprietary" : "") };
        },
        r = (t, e) =>
          String(t.disease || "").localeCompare(String(e.disease || "")) || String(t.label || "").localeCompare(String(e.label || ""));
      for (const r of t || []) r.hasFibers ? n.push(o(r)) : e.push(o(r));
      return (e.sort(r), n.sort(r), { cortex: e, tracts: n });
    },
    decimateTractShellAlpha: function (t, e, n) {
      return t ? (e ? Math.min(1, Math.max(0, 2.2 * (+n || 0))) : 1) : 0;
    },
    formatCitationParts: function (t) {
      if (!t) return { authorsShort: "", year: "", paperTitle: "", journal: "", doi: "", doiUrl: "", text: "" };
      const e = String(t.authors || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        n = e.length > 6 ? e.slice(0, 6).join(", ") + ", et al." : e.join(", "),
        o = n || String(t.cite || t.group || "").trim(),
        r = null != t.year && "" !== t.year ? String(t.year) : "",
        a = String(t.paper_title || "")
          .trim()
          .replace(/\.$/, ""),
        s = String(t.journal || "").trim(),
        i = String(t.doi || "").trim(),
        l = i ? `https://doi.org/${i}` : "",
        f = [];
      return (
        o ? f.push((r && n) || (r && !o.includes(r)) ? `${o} (${r}).` : `${o}.`) : r && f.push(`(${r}).`),
        a && f.push(`${a}.`),
        s && f.push(`${s}.`),
        i && f.push(`doi:${i}`),
        { authorsShort: n, who: o, year: r, paperTitle: a, journal: s, doi: i, doiUrl: l, text: f.join(" ") }
      );
    },
    nearestVertexMM: function (t, e) {
      if (!t || !e || e.length < 3) return null;
      const n = t[0],
        o = t[1],
        r = t[2],
        a = Math.floor(e.length / 3);
      let s = -1,
        i = 1 / 0;
      for (let t = 0; t < a; t++) {
        const a = e[3 * t] - n,
          l = e[3 * t + 1] - o,
          f = e[3 * t + 2] - r,
          c = a * a + l * l + f * f;
        c < i && ((i = c), (s = t));
      }
      return s < 0 ? null : { vertex: s, distMM: Math.sqrt(i), pt: [e[3 * s], e[3 * s + 1], e[3 * s + 2]] };
    },
    regionMapsRank: function (t, e, n, o, r = {}) {
      const a = r.thr ?? 0.25,
        s = r.minPeak ?? 0.15,
        i = r.limit ?? 30,
        l = [];
      if (e && t > 0) for (let n = 0; n < e.length; n++) e[n] === t && l.push(n);
      const f = l.length;
      if (!f) return { nVertices: 0, totalMaps: 0, maps: [], conditions: [] };
      const c = [];
      for (const t of n || []) {
        const n = o ? o(t.k) : null;
        if (!n || n.length < e.length) continue;
        let r = 0,
          i = 0,
          u = 0,
          h = 0,
          p = l[0],
          d = 0;
        for (let t = 0; t < f; t++) {
          const e = l[t],
            o = n[e] || 0,
            s = Math.abs(o);
          ((r += o), (i += s), s > h && ((h = s), (u = o), (p = e)), s >= a && d++);
        }
        const g = r / f,
          m = i / f,
          b = d / f;
        if (h < s && 0 === d) continue;
        const M = Math.abs(g);
        c.push({ map: t, mean: g, absMean: m, peak: u, absPeak: h, peakVertex: p, coverage: b, score: M });
      }
      c.sort((t, e) => e.score - t.score || e.absPeak - t.absPeak || e.coverage - t.coverage);
      const u = new Map();
      for (const t of c) {
        const e = t.map.disease || t.map.short || "Unlabeled";
        (u.has(e) || u.set(e, { condition: e, best: t, count: 0 }), u.get(e).count++);
      }
      return { nVertices: f, totalMaps: c.length, maps: c.slice(0, i), conditions: [...u.values()] };
    },
    nearestBundles: function (t, e, n, o = 12) {
      if (!(t && e && e.length && n)) return [];
      const r = t[0],
        a = t[1],
        s = t[2],
        i = o * o,
        l = [];
      for (const t of e) {
        const e = n(t.k);
        if (!e || !e.pos || e.pos.length < 3) continue;
        const o = e.pos,
          f = Math.floor(o.length / 3);
        let c = 1 / 0,
          u = -1;
        for (let t = 0; t < f; t++) {
          const e = o[3 * t] - r,
            n = o[3 * t + 1] - a,
            i = o[3 * t + 2] - s,
            l = e * e + n * n + i * i;
          l < c && ((c = l), (u = t));
        }
        u >= 0 && c <= i && l.push({ map: t, distMM: Math.sqrt(c), nearPt: [o[3 * u], o[3 * u + 1], o[3 * u + 2]] });
      }
      return (l.sort((t, e) => t.distMM - e.distMM), l);
    },
    fiberEndpoints: function (t, e = null) {
      const n = [];
      if (t && t.length) {
        let e = 0;
        for (let o = 0; o < t.length; o++) {
          const r = t[o];
          (r >= 2 && n.push(e, e + r - 1), (e += r));
        }
        return n;
      }
      if (e && e.length >= 2) {
        const t = e.length >>> 1;
        let o = e[0];
        for (let r = 1; r < t; r++) e[2 * r] !== e[2 * r - 1] && (n.push(o, e[2 * r - 1]), (o = e[2 * r]));
        n.push(o, e[e.length - 1]);
      }
      return n;
    },
    bundleConnectedRegions: function (t, e, n, o = 16) {
      if (!t || !e || !e.length) return { regions: [], subcorticalCount: 0, subcorticalShare: 0, totalEndpoints: 0 };
      const r = Math.floor(t.length / 3),
        a = e.length;
      if (!(n && n.pial && n.labels && n.byId)) return { regions: [], subcorticalCount: a, subcorticalShare: 1, totalEndpoints: a };
      const s = n.pial,
        i = n.labels,
        l = n.byId,
        f = Math.min(Math.floor(s.length / 3), i.length),
        c = 12,
        u = new Map(),
        h = (t, e, n) => `${t},${e},${n}`;
      for (let t = 0; t < f; t++) {
        const e = i[t];
        if (!e || !l.has(e)) continue;
        const n = h(Math.floor(s[3 * t] / c), Math.floor(s[3 * t + 1] / c), Math.floor(s[3 * t + 2] / c));
        let o = u.get(n);
        (o || ((o = []), u.set(n, o)), o.push(t));
      }
      const p = o * o,
        d = new Map();
      let g = 0;
      for (let n = 0; n < a; n++) {
        const o = e[n];
        if (o < 0 || o >= r) {
          g++;
          continue;
        }
        const a = t[3 * o],
          l = t[3 * o + 1],
          f = t[3 * o + 2],
          m = Math.floor(a / c),
          b = Math.floor(l / c),
          M = Math.floor(f / c);
        let y = -1,
          w = p;
        for (let t = -1; t <= 1; t++)
          for (let e = -1; e <= 1; e++)
            for (let n = -1; n <= 1; n++) {
              const o = u.get(h(m + t, b + e, M + n));
              if (o)
                for (let t = 0; t < o.length; t++) {
                  const e = o[t],
                    n = s[3 * e] - a,
                    r = s[3 * e + 1] - l,
                    i = s[3 * e + 2] - f,
                    c = n * n + r * r + i * i;
                  c < w && ((w = c), (y = e));
                }
            }
        if (y >= 0) {
          const t = i[y];
          d.set(t, (d.get(t) || 0) + 1);
        } else g++;
      }
      return {
        regions: [...d.entries()]
          .map(([t, e]) => ({ region: l.get(t), count: e, share: e / a }))
          .filter((t) => t.region)
          .sort((t, e) => e.count - t.count || t.region.name.localeCompare(e.region.name)),
        subcorticalCount: g,
        subcorticalShare: g / a,
        totalEndpoints: a,
      };
    },
    hcpStreamlineAt: function (t, e, n = null) {
      if (!(t && t.segEnd && t.counts && t.pos && t.n)) return null;
      let o = -1;
      const r = t.segEnd[t.n];
      if (Number.isInteger(e) && e >= 0 && e < r) {
        let n = 0,
          r = t.n - 1;
        for (; n <= r;) {
          const a = (n + r) >>> 1;
          if (e < t.segEnd[a]) r = a - 1;
          else {
            if (!(e >= t.segEnd[a + 1])) {
              o = a;
              break;
            }
            n = a + 1;
          }
        }
      }
      if (o < 0 && n) {
        const e = n[0],
          r = n[1],
          a = n[2];
        let s = 0,
          i = 1 / 0;
        for (let n = 0; n < t.n; n++) {
          const l = t.counts[n];
          for (let f = 0; f < l; f++) {
            const l = 3 * (s + f),
              c = t.pos[l] - e,
              u = t.pos[l + 1] - r,
              h = t.pos[l + 2] - a,
              p = c * c + u * u + h * h;
            p < i && ((i = p), (o = n));
          }
          s += l;
        }
      }
      if (o < 0) return null;
      let a = 0;
      for (let e = 0; e < o; e++) a += t.counts[e];
      const s = t.counts[o];
      if (s < 2) return null;
      const i = t.pos.subarray(3 * a, 3 * (a + s));
      let l = 0;
      for (let t = 1; t < s; t++) {
        const e = 3 * (t - 1),
          n = 3 * t;
        l += Math.hypot(i[n] - i[e], i[n + 1] - i[e + 1], i[n + 2] - i[e + 2]);
      }
      const f = 3 * (s - 1),
        c = 3 * (s >>> 1);
      return {
        index: o,
        pStart: a,
        count: s,
        pts: i,
        startPt: [i[0], i[1], i[2]],
        endPt: [i[f], i[f + 1], i[f + 2]],
        midPt: [i[c], i[c + 1], i[c + 2]],
        lengthMM: l,
      };
    },
    nearbyTmsSites: function (t, e, n, o = 22) {
      if (!t || !e || !e.length) return { sites: [], studies: [], indications: [] };
      const r = t[0],
        a = t[1],
        s = t[2],
        i = [];
      for (const t of e) {
        const e = t.p || t.mni;
        if (!e) continue;
        const n = Math.hypot(e[0] - r, e[1] - a, e[2] - s);
        n <= o && i.push({ ...t, distMM: n });
      }
      i.sort((t, e) => t.distMM - e.distMM);
      const l = new Set(i.map((t) => t.key)),
        f = (n || []).filter((t) => (t.sites || []).some((t) => l.has(t))),
        c = new Map();
      for (const t of f) {
        const e = t.disease || "Other";
        c.has(e) || c.set(e, { disease: e, benefit: 0, partial: 0, total: 0 });
        const n = c.get(e);
        (n.total++, "yes" === t.outcome ? n.benefit++ : "partly" === t.outcome && n.partial++);
      }
      return {
        sites: i,
        studies: f,
        indications: [...c.values()].sort((t, e) => e.benefit - t.benefit || e.total - t.total || t.disease.localeCompare(e.disease)),
      };
    },
  };
  ((t.AtlasLib = p), "undefined" != typeof module && module.exports && (module.exports = p));
})("undefined" != typeof window ? window : globalThis);
