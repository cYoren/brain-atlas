/*! Brain Atlas. Apache-2.0 licence: see LICENSE and NOTICE. */
!(function (e) {
  "use strict";
  const n = [1, 2, 3],
    t = ["disorder", "behavior", "map", "readout"],
    i = (e) => ("readout" === e.kind ? "readout" : `${e.kind}:${e.key}`);
  const r = (e, n, t) => [0, 1, 2].map((i) => Math.min(t[i] - 1, Math.max(0, Math.round((e[i] - n[i][3]) / n[i][i])))),
    o = (e, n, t, i) => (t * i[1] + n) * i[0] + e,
    s = [
      [128, 8, 13],
      [247, 84, 20],
      [255, 235, 133],
    ],
    a = [
      [13, 31, 133],
      [31, 120, 250],
      [158, 237, 255],
    ];
  function u(e, n) {
    const t = (n = Math.min(1, Math.max(0, n))) < 0.5 ? 0 : 1,
      i = 2 * n - t;
    return e[t].map((n, r) => Math.round(n + (e[t + 1][r] - n) * i));
  }
  const d = {
    SIZES: n,
    panelId: i,
    place: function (e, n, t = null) {
      const r = i(n);
      if (t === r) return e.slice();
      const o = e.find((e) => i(e) === r),
        s = e.filter((e) => i(e) !== r),
        a = s.findIndex((e) => i(e) === t);
      return (s.splice(a < 0 ? s.length : a, 0, o || { size: 1, ...n }), s);
    },
    remove: (e, n) => e.filter((e) => i(e) !== n),
    shift: function (e, n, t) {
      const r = e.findIndex((e) => i(e) === n),
        o = Math.min(e.length - 1, Math.max(0, r + t));
      if (r < 0 || r === o) return e.slice();
      const s = e.slice();
      return (s.splice(o, 0, s.splice(r, 1)[0]), s);
    },
    resize: (e, t) => e.map((e) => (i(e) === t ? { ...e, size: n[(n.indexOf(e.size) + 1) % n.length] } : e)),
    clean: function (e) {
      if (!Array.isArray(e)) return null;
      let r = [];
      for (const o of e)
        o &&
          t.includes(o.kind) &&
          ("readout" === o.kind || "string" == typeof o.key || "number" == typeof o.key) &&
          (r.some((e) => i(e) === i(o)) ||
            r.push({
              kind: o.kind,
              key: o.key,
              size: n.includes(o.size) ? o.size : 1,
              ...(Number.isInteger(o.map) ? { map: o.map } : {}),
            }));
      return r;
    },
    apply: (e, n) => [0, 1, 2].map((t) => e[t][0] * n[0] + e[t][1] * n[1] + e[t][2] * n[2] + e[t][3]),
    mm2vox: r,
    vidx: o,
    sample: (e, n, t, i) => {
      const [s, a, u] = r(n, t, i);
      return e[o(s, a, u, i)] / 127;
    },
    ramp: u,
    color: function (e, n, t = 1) {
      const i = Math.abs(e);
      return 0 === i || i < n ? null : u(e > 0 ? s : a, (i - n) / Math.max(t - n, 0.001));
    },
    HOT: s,
    COLD: a,
  };
  ((e.AtlasCore = d), "undefined" != typeof module && module.exports && (module.exports = d));
})("undefined" != typeof window ? window : globalThis);
