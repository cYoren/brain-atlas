/*! Brain Atlas. Apache-2.0 licence: see LICENSE and NOTICE. */
!(function (e) {
  "use strict";
  const t = e.ATLAS_STATIC_BASE || ("undefined" != typeof document ? new URL(".", document.baseURI).href : "./"),
    n = new Map();
  async function r(e, n) {
    const r = await fetch(new URL("data/" + e, t));
    if (!r.ok) throw new Error(`data/${e}: HTTP ${r.status}`);
    return "bytes" === n ? r.arrayBuffer() : r.json();
  }
  function o(e, t) {
    return (
      n.has(e) ||
        n.set(
          e,
          r(e, t).catch((t) => {
            throw (n.delete(e), t);
          }),
        ),
      n.get(e)
    );
  }
  const a = (e) => JSON.parse(JSON.stringify(e)),
    s = async (e) => {
      const t = new Uint8Array(e, 0, 2);
      return 31 !== t[0] || 139 !== t[1]
        ? e
        : new Response(new Blob([e]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    },
    i = (e) => {
      const t = atob(e),
        n = new Uint8Array(t.length);
      for (let e = 0; e < t.length; e++) n[e] = t.charCodeAt(e);
      return new Float32Array(n.buffer);
    };
  async function l(e) {
    let t = (await o("maps.json")).maps;
    const n = e.get("disorder"),
      r = e.get("behavior"),
      s = (e.get("q") || "").toLowerCase().split(/\s+/).filter(Boolean);
    (n && (t = t.filter((e) => n in (e.disorders || {}))),
      r && (t = t.filter((e) => r in (e.behaviors || {}))),
      s.length &&
        (t = t.filter((e) => {
          const t = ((e) =>
            [
              e.name,
              e.paper_title,
              e.collection,
              e.authors,
              e.journal,
              e.year,
              ...Object.keys(e.disorders || {}),
              ...Object.keys(e.behaviors || {}),
              ...Object.values(e.metadata?.manifest || {}).filter((e) => "string" == typeof e),
            ]
              .join(" ")
              .toLowerCase())(e);
          return s.every((e) => t.includes(e));
        })));
    const i = +(e.get("offset") || 0),
      l = +(e.get("limit") || 100);
    return a({ total: t.length, limit: l, offset: i, maps: t.slice(i, i + l) });
  }
  let c = null;
  function d() {
    return (
      (c ||= (async () => {
        const [e, t] = await Promise.all([r("voxels.json"), r("voxels.bin", "bytes")]),
          n = new Uint8Array(await s(t)),
          [o, a, i] = e.shape,
          l = o * a * i,
          c = new Int32Array(l).fill(-1);
        let d = 0;
        for (let e = 0; e < l; e++) n[e] && (c[e] = d++);
        if (d !== e.n_cols || n.length !== l + e.ids.length * d) throw new Error("data/voxels.bin does not match data/voxels.json");
        return { ...e, col: c, n: d, M: new Int8Array(n.buffer, n.byteOffset + l, e.ids.length * d) };
      })().catch((e) => {
        throw ((c = null), e);
      })),
      c
    );
  }
  function f(e) {
    const [[t, n, r], [o, a, s], [i, l, c]] = e,
      d = t * (a * c - s * l) - n * (o * c - s * i) + r * (o * l - a * i);
    return [
      [(a * c - s * l) / d, (r * l - n * c) / d, (n * s - r * a) / d],
      [(s * i - o * c) / d, (t * c - r * i) / d, (r * o - t * s) / d],
      [(o * l - a * i) / d, (n * i - t * l) / d, (t * a - n * o) / d],
    ];
  }
  function h(e, t, n) {
    const r = e.affine,
      [o, a, s] = e.shape,
      i = f(r.map((e) => e.slice(0, 3))),
      l = [0, 1, 2].map((e) => t[e] - r[e][3]),
      c = i.map((e) => e[0] * l[0] + e[1] * l[1] + e[2] * l[2]),
      d = (t, n, r) => (t < 0 || n < 0 || r < 0 || t >= o || n >= a || r >= s ? -1 : e.col[(t * a + n) * s + r]);
    if (!(n > 0)) {
      const e = d(...c.map(Math.round));
      return e >= 0 ? [e] : [];
    }
    const h = [0, 1, 2].map((e) => Math.ceil(n / Math.hypot(r[0][e], r[1][e], r[2][e])) + 1),
      p = [];
    for (let e = Math.floor(c[0]) - h[0]; e <= Math.ceil(c[0]) + h[0]; e++)
      for (let o = Math.floor(c[1]) - h[1]; o <= Math.ceil(c[1]) + h[1]; o++)
        for (let a = Math.floor(c[2]) - h[2]; a <= Math.ceil(c[2]) + h[2]; a++) {
          const s = d(e, o, a);
          if (s < 0) continue;
          const i = [0, 1, 2].map((n) => r[n][0] * e + r[n][1] * o + r[n][2] * a + r[n][3] - t[n]);
          i[0] * i[0] + i[1] * i[1] + i[2] * i[2] <= n * n && p.push(s);
        }
    return p.sort((e, t) => e - t);
  }
  function p(e, t, n, r = "gaussian") {
    if ("gaussian" !== r && "sphere" !== r) throw new Error(`unknown kernel ${r}`);
    if (!(n > 0)) {
      const n = h(e, t, 0);
      return { cols: n, weights: n.map(() => 1) };
    }
    const o = e.affine,
      [a, s, i] = e.shape,
      l = f(o.map((e) => e.slice(0, 3))),
      c = [0, 1, 2].map((e) => t[e] - o[e][3]),
      d = l.map((e) => e[0] * c[0] + e[1] * c[1] + e[2] * c[2]),
      p = (t, n, r) => (t < 0 || n < 0 || r < 0 || t >= a || n >= s || r >= i ? -1 : e.col[(t * s + n) * i + r]),
      u = "gaussian" === r ? 1.5 * n : n,
      m = u * u,
      g = [0, 1, 2].map((e) => Math.ceil(u / Math.hypot(o[0][e], o[1][e], o[2][e])) + 1),
      w = [];
    for (let e = Math.floor(d[0]) - g[0]; e <= Math.ceil(d[0]) + g[0]; e++)
      for (let n = Math.floor(d[1]) - g[1]; n <= Math.ceil(d[1]) + g[1]; n++)
        for (let r = Math.floor(d[2]) - g[2]; r <= Math.ceil(d[2]) + g[2]; r++) {
          const a = p(e, n, r);
          if (a < 0) continue;
          const s = o[0][0] * e + o[0][1] * n + o[0][2] * r + o[0][3] - t[0],
            i = o[1][0] * e + o[1][1] * n + o[1][2] * r + o[1][3] - t[1],
            l = o[2][0] * e + o[2][1] * n + o[2][2] * r + o[2][3] - t[2],
            c = s * s + i * i + l * l;
          c <= m && w.push([a, c]);
        }
    w.sort((e, t) => e[0] - t[0]);
    const y = w.map((e) => e[0]);
    if (!y.length) return { cols: y, weights: [] };
    if ("sphere" === r) {
      const e = 1 / y.length;
      return { cols: y, weights: y.map(() => e) };
    }
    const b = 0.5 / ((n / 2) * (n / 2)),
      v = w.map((e) => Math.exp(-e[1] * b));
    let M = 0;
    for (const e of v) M += e;
    const j = M > 0 ? v.map((e) => e / M) : y.map(() => 1 / y.length);
    return { cols: y, weights: j };
  }
  const u = {
    get: async function (e) {
      const t = new URL(e, "http://local/"),
        n = t.searchParams,
        c = t.pathname;
      if (
        [
          "/api/viewer",
          "/api/stats",
          "/api/disorders",
          "/api/behaviors",
          "/api/featured",
          "/api/audit",
          "/api/parcellation",
          "/api/connectome",
        ].includes(c)
      )
        return a(await o(c.slice(5) + ".json"));
      if ("/api/maps" === c) return l(n);
      if ("/api/card" === c) {
        if ("map" !== n.get("kind")) throw new Error("This static site has single-map cards only");
        const e = await r(`card/${+n.get("key")}.json`);
        return (e.vol_file && "0" !== n.get("slices") && (e.vol = new Int8Array(await s(await r(e.vol_file, "bytes")))), delete e.vol_file, e);
      }
      if ("/api/correlation" === c)
        return (async function (e) {
          const t = await o("correlation.json"),
            n = new Map(t.ids.map((e, t) => [e, t])),
            r = e.map((e) => {
              const [t, r] = e.split(":"),
                o = "map" === t ? n.get(+r) : void 0;
              if (null == o) throw new Error(`No saved comparison for ${e}`);
              return o;
            });
          return { corr: r.map((e) => r.map((n) => t.corr[e][n])), order: r.map((e, t) => t) };
        })(n.getAll("card"));
      if ("/api/voxel" === c)
        return (async function (e, t, n, r) {
          const s = await d(),
            i = h(s, e, t),
            l = {
              query: { mni: e, radius: t, threshold: n, voxels: i.length },
              inside_brain: i.length > 0,
              n_maps: 0,
              n_hits: 0,
              hits: [],
              disorders: [],
              behaviors: [],
            };
          if (!i.length) return l;
          const c = new Map((await o("maps.json")).maps.map((e) => [e.id, e])),
            f = s.ids.map((e, t) => {
              let n = 0;
              for (const e of i) n += s.M[t * s.n + e];
              const r = c.get(e),
                o = (n / i.length / 127) * s.clip;
              return { ...a(r), strength: o, value: o * r.scale };
            }),
            p = (e) => Math.abs(e.strength) >= n;
          for (const e of ["disorders", "behaviors"]) {
            const t = new Map(),
              n = new Map(),
              r = (e, t, n) => (e.get(t) || e.set(t, new Set()).get(t)).add(n);
            for (const o of f) for (const a of Object.keys(o[e] || {})) {
                // one paper is one study, even where several papers share a collection
                const e = String(o.doi || o.collection_id).toLowerCase();
                (r(t, a, e), p(o) && r(n, a, e));
              }
            l[e] = [...t]
              .map(([e, t]) => ({ label: e, studies_hit: n.get(e)?.size || 0, studies: t.size, fraction: (n.get(e)?.size || 0) / t.size }))
              .sort((e, t) => t.fraction - e.fraction || t.studies - e.studies);
          }
          const u = f.filter(p).sort((e, t) => Math.abs(t.strength) - Math.abs(e.strength));
          return { ...l, n_maps: f.length, n_hits: u.length, hits: u.slice(0, r) };
        })(
          ["x", "y", "z"].map((e) => +n.get(e)),
          +(n.get("radius") || 0),
          +(n.get("threshold") || 0.3),
          +(n.get("limit") || 100),
        );
      if ("/api/pushforward" === c)
        return (async function (e, t = 10, n = "gaussian") {
          const r = await d(),
            { cols: a, weights: s } = p(r, e, t, n),
            i = "gaussian" === n && t > 0 ? t / 2 : 0,
            l = { mni: e.map(Number), radius: +t, kernel: n, sigma: i, voxels: a.length };
          if (!a.length) return { query: l, inside_brain: !1, n_maps: 0, maps: [] };
          const c = new Map((await o("maps.json")).maps.map((e) => [e.id, e])),
            f = r.ids.map((e, t) => {
              const n = c.get(e) || { id: e, name: `Map ${e}`, scale: 1 },
                o = n.metadata?.manifest || null,
                i = Object.keys(n.disorders || {}).sort(),
                l = Object.keys(n.behaviors || {}).sort(),
                d = t * r.n;
              let f = 0,
                h = 0;
              for (let e = 0; e < a.length; e++) {
                const t = r.M[d + a[e]];
                if (0 !== t) {
                  const n = s[e];
                  ((f += t * n), (h += n));
                }
              }
              const p = (f / 127) * r.clip,
                u = +n.scale || 0,
                m = p * u,
                g = o ? o.disorder || o.dimension || i[0] || l[0] || "Unlabeled" : i[0] || l[0] || "Unlabeled",
                w = o ? (o.dimension && !o.disorder ? "behavior" : "disorder") : !i.length && l.length ? "behavior" : "disorder";
              return {
                id: n.id,
                name: n.name,
                short: (o && o.short) || n.name,
                title: (o && o.title) || n.name,
                leader: (o && o.leader) || (o ? "" : n.journal || n.collection || ""),
                category: (o && o.category) || (o ? "Other" : n.method || "NeuroVault"),
                condition: g,
                kind: w,
                disorders: i,
                behaviors: l,
                method: n.method || "",
                map_type: n.map_type || "",
                is_binary: !!n.is_binary,
                scale: u,
                sign: (o && o.sign) || (o ? "No sign note given." : "Sign follows however the uploading study coded its contrast."),
                proprietary: !(!o || !o.proprietary),
                doi: n.doi || "",
                year: n.year ?? null,
                strength: p,
                value: m,
                coverage: h,
              };
            });
          return { query: l, inside_brain: !0, n_maps: f.length, maps: f };
        })(
          ["x", "y", "z"].map((e) => +n.get(e)),
          n.has("radius") ? +n.get("radius") : 10,
          n.get("kernel") || "gaussian",
        );
      if ("/api/order" === c)
        return (async function (e) {
          const t = await o("order.json"),
            n = new Map((await o("maps.json")).maps.map((e) => [e.id, e])),
            r = e.getAll("ids").map(Number),
            a = e.getAll("disorder"),
            s = e.get("mode") || "meaning",
            l = r.map((e, t) => {
              const r = n.get(e);
              if (!r) throw new Error(`no map ${e}`);
              const o = a[t] || Object.keys(r.disorders || {})[0] || "";
              return { id: e, label: o || r.name, disorder: o };
            }),
            c = l.map((e, t) => t),
            d = l.map(() => ""),
            f = (e, t) => (e < t ? -1 : e > t ? 1 : 0);
          if ("alphabetical" === s) return { order: c.sort((e, t) => f(l[e].label.toLowerCase(), l[t].label.toLowerCase())), note: d };
          if ("category" === s) {
            const e = l.map((e) => Object.keys(t.categories).find((n) => t.categories[n].includes(e.disorder)) || "Unlabeled"),
              n = [...Object.keys(t.categories), "Unlabeled"];
            return {
              order: c.sort(
                (t, r) =>
                  n.indexOf(e[t]) - n.indexOf(e[r]) ||
                  f(l[t].disorder, l[r].disorder) ||
                  f(l[t].label.toLowerCase(), l[r].label.toLowerCase()),
              ),
              note: e,
            };
          }
          if ("meaning" === s)
            return { order: c.sort((e, n) => (t.meaning_rank[l[e].id] ?? 1e9) - (t.meaning_rank[l[n].id] ?? 1e9)), note: d };
          if ("axis" === s) {
            ((t.vec ||= i(t.vectors)), (t.wvec ||= i(t.word_vectors)));
            const n = (e) => {
                const n = t.words.indexOf((e || "").trim().toLowerCase());
                if (n < 0) throw new Error(`This static site knows only these axis words: ${t.words.join(", ")}`);
                return t.wvec.subarray(n * t.dim, (n + 1) * t.dim);
              },
              r = n(e.get("from")),
              o = n(e.get("to")),
              a = l.map((e) => {
                const n = t.ids.indexOf(e.id),
                  a = t.vec.subarray(n * t.dim, (n + 1) * t.dim);
                let s = 0;
                for (let e = 0; e < t.dim; e++) s += a[e] * (o[e] - r[e]);
                return s;
              });
            return { order: c.sort((e, t) => a[e] - a[t]), note: a.map((e) => (e >= 0 ? "+" : "") + e.toFixed(3)) };
          }
          throw new Error(`unknown ordering ${s}`);
        })(n);
      throw new Error(`Not on the static site: ${c}`);
    },
    metaHref: (e) => `data/maps/${e}.json`,
    columns: h,
    weightedColumns: p,
    inverse3: f,
  };
  ((e.ATLAS_STATIC = u),
    "undefined" != typeof module && (module.exports = u),
    "undefined" != typeof document &&
      document.addEventListener("DOMContentLoaded", () => {
        (document.querySelectorAll('a[href="/docs"]').forEach((e) => e.remove()),
          o("order.json")
            .then((e) => {
              const t = Object.assign(document.createElement("datalist"), { id: "axiswords" });
              ((t.innerHTML = e.words.map((e) => `<option value="${e}">`).join("")), document.body.append(t));
              for (const e of ["axisfrom", "axisto"]) document.getElementById(e)?.setAttribute("list", "axiswords");
            })
            .catch(() => {}));
      }));
})("undefined" != typeof window ? window : globalThis);
