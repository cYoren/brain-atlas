/*! Brain Atlas. Apache-2.0 licence: see LICENSE and NOTICE. */
(() => {
  "use strict";
  const e = (e, t = document) => t.querySelector(e),
    t = (e, t = document) => [...t.querySelectorAll(e)],
    a = (e) => String(e ?? "").replace(/[&<>"']/g, (e) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[e]),
    n = {
      front34: [-0.86, 0.46, 0.24],
      left: [-1, 0, 0.14],
      right: [1, 0, 0.14],
      front: [0, 1, 0.14],
      back: [0, -1, 0.14],
      top: [0, -0.02, 1],
    },
    i = { spin: "Spin", front34: "3/4", left: "Left", right: "Right", front: "Front", back: "Back", top: "Top" },
    s = [
      ["luminous", "Luminous", "Shaded cortex with the map glowing on it"],
      ["toon", "Cel / Toon", "Flat color steps with ink outlines"],
      ["holo", "Hologram", "Glowing outline with scan lines"],
      ["contour", "Contours", "Dark cortex with the map drawn as contour lines"],
      ["thermal", "Thermal", "Heat-camera colors across the whole cortex"],
      ["burn", "Burn", "Cortex without signal is cut away, so the white matter shows through"],
      ["glass", "Glass", "See-through cortex, so deep peaks and pathways show"],
    ],
    l = [
      ["0", "Hot–Cold", "Red to yellow for +, blue to pale blue for −"],
      ["1", "Plasma–Teal", "Magenta to yellow for +, green to pale green for −"],
      ["2", "Magma–Ice", "Violet to cream for +, indigo to ice blue for −"],
    ],
    r = [0.66, 0.55, 1],
    o = 0xa88cff,
    c = 2.9,
    d = !(!window.matchMedia || !matchMedia("(prefers-reduced-motion: reduce)").matches),
    p = "atlas.decimate",
    u = {
      split: 0,
      splitArr: "vertical",
      splitSpan: 220,
      autoFrame: !0,
      guides: !0,
      autoSolid: !0,
      showEEG: !1,
      showBrain: !0,
      showTracts: !1,
      map: "",
      style: "luminous",
      pal: 0,
      morph: 0,
      mthr: 0.2,
      opacity: 0.4,
      glow: 1,
      showPeaks: !0,
      elec: "glow",
      esize: 1,
      tractSrc: "all",
      talpha: 0.7,
      connN: 1500,
    },
    m = { ...u };
  let f = !1,
    v = "";
  try {
    const e = JSON.parse(localStorage.getItem(p) || "{}");
    for (const t in u) t in e && (m[t] = e[t]);
    (e.map && ((f = !0), (v = String(e.map)), (m.map = "")),
      "offset" === m.elec && (m.elec = "beams"),
      m.tractSrc || (m.tractSrc = "all"),
      0.5 === e.talpha && "all" === m.tractSrc && (m.talpha = u.talpha),
      700 === e.connN && "all" === m.tractSrc && (m.connN = u.connN));
  } catch (e) {}
  ((m.split = Math.min(1, Math.max(0, +m.split || 0))),
    ["horizontal", "vertical", "triad"].includes(m.splitArr) || (m.splitArr = u.splitArr),
    (m.splitSpan >= 110 && m.splitSpan <= 280) || (m.splitSpan = u.splitSpan),
    (m.autoFrame = !1 !== m.autoFrame),
    (m.guides = !1 !== m.guides),
    (m.autoSolid = !1 !== m.autoSolid),
    (m.showEEG = !1 !== m.showEEG),
    (m.showBrain = !1 !== m.showBrain),
    (m.showTracts = !1 !== m.showTracts),
    (m.showPeaks = !1 !== m.showPeaks),
    s.some(([e]) => e === m.style) || (m.style = u.style),
    (m.pal = [0, 1, 2].includes(+m.pal) ? +m.pal : 0),
    (m.morph = 1 === m.morph ? 1 : 0),
    (m.mthr >= 0 && m.mthr <= 0.95) || (m.mthr = u.mthr),
    (m.opacity >= 0.25 && m.opacity <= 1) || (m.opacity = u.opacity),
    (m.glow >= 0.2 && m.glow <= 2.2) || (m.glow = u.glow),
    (m.elec = "glow"),
    (m.esize = 1),
    (m.talpha >= 0.05 && m.talpha <= 1) || (m.talpha = u.talpha),
    (m.connN >= 100 && m.connN <= 1500) || (m.connN = u.connN));
  // the style to go back to after "See through the cortex", which lasts for one map
  let solidStyle = "";
  const h = () => {
      try {
        localStorage.setItem(p, JSON.stringify(solidStyle ? { ...m, style: solidStyle } : m));
      } catch (e) {}
    },
    g = { value: m.talpha },
    b = { value: 0.42 },
    y = { value: 1 },
    w =
      "\n    attribute float aW;\n    uniform vec3 uCenter; uniform float uSpan;\n    varying float vW; varying float vFade;\n    void main() {\n      vW = aW;\n      vec4 mv = modelViewMatrix * vec4(position, 1.0);\n      float zc = -(modelViewMatrix * vec4(uCenter, 1.0)).z;\n      vFade = clamp(1.0 - 0.60 * (-mv.z - zc + uSpan) / (2.0 * uSpan), 0.40, 1.0);\n      gl_Position = projectionMatrix * mv;\n    }",
    S =
      "\n    uniform float uAlpha; uniform float uMul; uniform float uMergeDim; uniform float uBoost;\n    varying float vW; varying float vFade;\n    void main() {\n      vec3 c = mix(vec3(0.86, 0.34, 0.16), vec3(1.0, 0.85, 0.44), clamp(vW, 0.0, 1.0));\n      if (uMul < 0.5) c = mix(vec3(0.72, 0.66, 0.55), vec3(1.0, 0.96, 0.86), clamp(vW, 0.0, 1.0));\n      if (uBoost > 1.1) c = mix(c, vec3(1.0, 0.96, 0.78), 0.35);\n      float a = clamp(uAlpha * uMul * uMergeDim * uBoost * (0.55 + 0.45 * vW), 0.015, 0.88);\n      gl_FragColor = vec4(c * (0.48 + 0.52 * vFade), a);\n    }",
    x =
      "\n    uniform float uScale; uniform float uTime; uniform float uSize; uniform float uGrow; uniform float uBack;\n    attribute vec3 aNormal; attribute vec3 aColor; attribute float aMag; attribute float aPhase;\n    varying vec3 vCol; varying float vMag; varying float vFace;\n    void main() {\n      vec4 mv = modelViewMatrix * vec4(position, 1.0);\n      float pulse = 1.0 + 0.14 * smoothstep(0.35, 1.0, aMag) * sin(uTime * (1.4 + 2.2 * aMag) + aPhase);\n      gl_PointSize = max(2.5, uSize * (1.0 + uGrow * aMag) * pulse * uScale / -mv.z);\n      vFace = mix(uBack, 1.0, smoothstep(-0.25, 0.35, normalize(normalMatrix * aNormal).z));\n      vCol = aColor;\n      vMag = aMag;\n      gl_Position = projectionMatrix * mv;\n    }",
    M =
      "\n    uniform float uGain; uniform float uSpot;\n    varying vec3 vCol; varying float vMag; varying float vFace;\n    void main() {\n      vec2 p = gl_PointCoord * 2.0 - 1.0;\n      float r2 = dot(p, p);\n      if (r2 > 1.0) discard;\n      float r = sqrt(r2);\n      float core = smoothstep(0.36, 0.0, r);\n      float halo = (exp(-r2 * 5.0) - exp(-5.0)) / (1.0 - exp(-5.0));\n      float ring = smoothstep(0.085, 0.0, abs(r - 0.70)) * smoothstep(0.35, 1.0, vMag);\n      vec3 hot = mix(vCol, vec3(0.95, 0.97, 1.0), 0.58);\n      vec3 c = mix(vCol, hot, clamp(uSpot * (0.45 * ring + 0.75 * core), 0.0, 1.0));\n      float a = clamp((0.62 * halo + uSpot * 0.55 * ring + uSpot * 0.88 * core) * vFace * (0.55 + 0.45 * vMag) * uGain, 0.0, 0.92);\n      if (a < 0.01) discard;\n      gl_FragColor = vec4(c, a);\n    }";
  let k,
    E,
    $,
    T,
    C = !1,
    P = null,
    R = null,
    H = 420,
    A = null,
    L = null,
    B = null,
    N = null,
    z = null,
    F = null,
    I = null,
    j = null,
    D = null,
    G = null,
    O = null,
    V = null,
    _ = null,
    W = null,
    q = null,
    K = -1,
    U = null,
    Y = [],
    J = null,
    X = null,
    Q = null,
    Z = null,
    ee = null,
    te = null,
    ae = null,
    ne = null,
    ie = null,
    se = null,
    le = null,
    re = null,
    oe = null,
    ce = null,
    de = null,
    pe = null,
    ue = null,
    me = null,
    fe = null,
    ve = null,
    he = null,
    ge = null,
    be = !1,
    ye = !1;
  const we = {},
    Se = {},
    xe = {};
  let Me = m.split,
    ke = m.split,
    Ee = null,
    $e = !1,
    Te = null,
    Ce = 1,
    Pe = null,
    Re = null,
    He = !1,
    Ae = "",
    Le = "",
    Be = "active",
    Ne = null,
    ze = 0,
    Fe = 0;
  const Ie = new Map();
  let je = null,
    De = null;
  const Ge = "HCP842 population-averaged tractogram",
    Oe = "Yeh et al. (2018). Population-averaged atlas of the macroscale human structural connectome and its network topology.",
    Ve = "NeuroImage",
    _e = "10.1016/j.neuroimage.2018.05.027",
    We = "https://doi.org/10.6084/m9.figshare.7375883.v2",
    qe = "CC BY 4.0",
    Ke = () => !e("#tab-decimate").hidden;
  function Ue(e) {
    const t = Math.max(
        0,
        s.findIndex(([t]) => t === e),
      ),
      a = {};
    for (let e = 0; e < s.length; e++) a["uS" + e] = e === t ? 1 : 0;
    return a;
  }
  const Ye = [
      [70.5, 25.8, -31],
      [65.8, 38.1, -12],
      [58, 48.1, 6.1],
      [49.1, 55.6, 23.8],
      [37.4, 54.7, 42.4],
      [23.9, 46.3, 57.8],
      [13.4, 35.3, 70.7],
      [1.7, 20, 78.5],
      [-9.7, 0, 85.2],
      [60.4, 46.2, -26.6],
      [51.8, 58, -8.7],
      [39.9, 66.8, 11.3],
      [27.3, 68.2, 29.8],
      [13.7, 61.5, 47.1],
      [1.6, 50, 60.5],
      [-10.1, 35.2, 70.7],
      [-21, 13, 77.4],
      [41.7, 66.7, -22.6],
      [29.9, 74.5, -6.2],
      [15.5, 77.2, 13.4],
      [1.5, 72.6, 31.9],
      [-10.7, 61.4, 47.1],
      [-20.7, 46.1, 57.8],
      [-31.4, 26.7, 67],
      [15.3, 79.2, -21.3],
      [1.5, 81.3, -5.4],
      [-12.6, 77.1, 13.4],
      [-24.3, 68, 29.8],
      [-34.2, 54.5, 42.4],
      [-42.9, 36.8, 52.1],
      [1.5, 76.7, -35.3],
      [-12.3, 79.1, -21.3],
      [-26.9, 74.3, -6.2],
      [-36.9, 66.5, 11.2],
      [-46, 55.3, 23.8],
      [-48.9, 43.2, 36.4],
      [-38.7, 66.4, -22.6],
      [-48.7, 57.6, -8.8],
      [-54.8, 47.7, 6.1],
      [-59.4, 38.5, 22.1],
      [-57.8, 28.7, 38.8],
      [-51.1, 19.2, 54.4],
      [-44.2, 8.4, 67.4],
      [-33.2, -5.3, 78.5],
      [-17.9, -20.8, 88.4],
      [-57.2, 45.8, -26.6],
      [-62.5, 37.6, -12],
      [-67.3, 28.9, 3.4],
      [-68.6, 19.6, 20.5],
      [-66.2, 11.1, 39.8],
      [-58.7, 0.8, 55.6],
      [-50.8, -11, 69.4],
      [-35, -26.9, 82.1],
      [-67.2, 25.3, -31],
      [-70.7, 17.1, -14.4],
      [-74.1, 8.3, 3.1],
      [-73.7, 0.5, 21.6],
      [-71.1, -7, 40.2],
      [-64.5, -17.8, 57.7],
      [-51.6, -32.8, 71.6],
      [-72.8, 2.1, -31.7],
      [-75.1, -5.8, -13.8],
      [-77, -12.3, 4.6],
      [-78, -18.2, 23.3],
      [-73.4, -25.8, 42.2],
      [-65.5, -37.8, 56.8],
      [-74.3, -12.7, -46.6],
      [-74.8, -17.6, -29],
      [-76.7, -25.6, -13.2],
      [-77.2, -31.7, 5.5],
      [-77.8, -37, 25.2],
      [-72.9, -43.2, 41.2],
      [-72.6, -24.5, -63],
      [-74.9, -44.3, -10.7],
      [-75.1, -50.9, 10.2],
      [-71.9, -56.3, 29.3],
      [-66, -57.1, 48.7],
      [-54, -55.8, 64.7],
      [-38.9, -51.3, 78.5],
      [-20.2, -44.3, 87.4],
      [1.9, -33.6, 91.5],
      [-68.6, -38.1, -75.3],
      [-71, -62, -21.2],
      [-72.4, -62.1, -4.6],
      [-68.7, -69.9, 16.5],
      [-62.2, -72.1, 36.2],
      [-52.7, -72.8, 56.5],
      [-38, -68.9, 71.4],
      [-20.7, -63.9, 83.1],
      [1.9, -51.9, 89.3],
      [-65.6, -53, -87],
      [-64.7, -60.6, -66.8],
      [-65.1, -70.2, -48.5],
      [-67.5, -72.8, -33.6],
      [-67.1, -76.6, -16.7],
      [-64, -81.5, 3.7],
      [-57, -87.1, 23.5],
      [-48.5, -87.2, 42.3],
      [-35.1, -84.6, 59.1],
      [-19.2, -79.1, 73.2],
      [2.1, -87.6, 72.6],
      [-61, -71.7, -80.1],
      [-59.7, -77.7, -62.4],
      [-58.2, -85.4, -43.5],
      [-60.4, -87.8, -29.1],
      [-57.1, -93, -10],
      [-49.7, -99.1, 9.3],
      [-40.3, -102.2, 28.7],
      [-30, -100.6, 46.8],
      [-15, -93.9, 60.7],
      [-53.6, -90.7, -73.4],
      [-51.2, -95.3, -57.2],
      [-48.1, -101.9, -38.1],
      [-50, -101.7, -23.7],
      [-38.8, -110.9, -4.4],
      [-28.8, -114, 14.5],
      [-17.1, -112.9, 32.3],
      [-8.7, -106.4, 46.7],
      [2.1, -98.6, 57.8],
      [-44.4, -104.3, -69.7],
      [-39.4, -108.3, -52.5],
      [-33.7, -114, -33.9],
      [-27.8, -120.1, -12.5],
      [-19.6, -121.2, 0.8],
      [-7.9, -119.5, 16.4],
      [2.2, -112.9, 31.6],
      [12.9, -106.3, 46.7],
      [19.2, -93.7, 60.7],
      [23.3, -78.9, 73.2],
      [24.7, -63.8, 83.1],
      [24, -44.2, 87.4],
      [21.5, -20.7, 88.4],
      [-32, -116.8, -61.3],
      [-24.7, -119.1, -48.4],
      [-17.9, -122.8, -27],
      [-6.9, -122, -14.8],
      [2.2, -120.1, -1.8],
      [12.2, -119.4, 16.4],
      [21.4, -112.8, 32.3],
      [34.2, -100.4, 46.8],
      [39.2, -84.3, 59.1],
      [41.9, -68.6, 71.4],
      [42.7, -51, 78.5],
      [38.7, -26.7, 82.1],
      [-16.4, -123.1, -60.3],
      [-8.3, -124.7, -46.8],
      [2.2, -122.4, -31],
      [11.3, -122, -14.8],
      [24, -121, 0.8],
      [33.2, -113.8, 14.5],
      [44.6, -101.9, 28.7],
      [52.6, -86.8, 42.4],
      [56.7, -72.4, 56.5],
      [57.9, -55.4, 64.7],
      [55.3, -32.4, 71.7],
      [12.7, -124.6, -46.8],
      [22.3, -122.6, -27],
      [32.1, -119.9, -12.5],
      [43.1, -110.6, -4.4],
      [53.9, -98.7, 9.3],
      [61.1, -86.7, 23.6],
      [66.2, -71.6, 36.2],
      [69.9, -56.6, 48.7],
      [69.3, -37.3, 56.9],
      [20.9, -123, -60.3],
      [29.1, -118.9, -48.4],
      [38, -113.7, -33.9],
      [54.3, -101.3, -23.7],
      [61.3, -92.6, -10],
      [68.1, -81, 3.7],
      [72.8, -69.3, 16.5],
      [75.8, -55.8, 29.3],
      [76.7, -42.7, 41.3],
      [36.4, -116.6, -61.3],
      [43.7, -108, -52.5],
      [52.4, -101.5, -38],
      [64.5, -87.4, -29],
      [71.2, -76.1, -16.6],
      [76.4, -61.6, -4.6],
      [79, -50.3, 10.2],
      [81.6, -36.4, 25.3],
      [77.1, -25.2, 42.3],
      [68.1, -17.3, 57.7],
      [54.4, -10.7, 69.4],
      [36.8, -5, 78.6],
      [13.2, 0, 85.2],
      [48.7, -104, -69.7],
      [55.4, -94.9, -57.1],
      [62.4, -85, -43.4],
      [71.6, -72.3, -33.6],
      [75, -61.5, -21.2],
      [78.8, -43.8, -10.7],
      [80.9, -31.1, 5.5],
      [81.6, -17.7, 23.4],
      [74.6, -6.4, 40.2],
      [62.2, 1.2, 55.6],
      [47.6, 8.7, 67.4],
      [24.4, 13.1, 77.4],
      [57.8, -90.3, -73.4],
      [63.8, -77.3, -62.4],
      [69.1, -69.7, -48.5],
      [80.4, -25, -13.2],
      [80.6, -11.7, 4.7],
      [77.2, 1, 21.6],
      [69.6, 11.6, 39.8],
      [54.5, 19.5, 54.5],
      [34.7, 26.9, 67],
      [65, -71.3, -80.1],
      [68.7, -60.1, -66.8],
      [78.4, -17, -29],
      [78.7, -5.3, -13.8],
      [77.5, 8.9, 3.1],
      [71.9, 20.1, 20.5],
      [61.1, 29.1, 38.8],
      [46.1, 37.1, 52.1],
      [69.5, -52.5, -87],
      [72.4, -37.6, -75.3],
      [76.3, -24, -63],
      [77.9, -12.1, -46.6],
      [76.4, 2.6, -31.7],
      [74.1, 17.6, -14.4],
      [70.7, 29.3, 3.4],
      [62.7, 39, 22.1],
      [52.1, 43.5, 36.4],
      [77.2, 2.4, -50.4],
      [73.4, 17.3, -55.7],
      [76.5, -6.7, -68],
      [74.9, -19.9, -82.2],
      [69.8, -36.1, -93.4],
      [68.4, 27.8, -67.5],
      [73.2, 8.6, -75.8],
      [74.1, -2.5, -90.1],
      [72, -19, -101.5],
      [59.9, 39.1, -75.9],
      [67.6, 22.4, -85],
      [68.5, 10.9, -97.4],
      [66.9, -3.3, -109.4],
      [48, 48.7, -79.3],
      [59.2, 28.9, -95.6],
      [61.5, 17.3, -105.9],
      [-44.8, 48.4, -79.3],
      [-55.8, 28.5, -95.7],
      [-58.1, 16.9, -106],
      [-56.6, 38.7, -75.9],
      [-64.2, 21.9, -85.1],
      [-65, 10.4, -97.4],
      [-63.3, -3.7, -109.5],
      [-65, 27.3, -67.5],
      [-69.7, 8, -75.9],
      [-70.6, -3, -90.1],
      [-68.3, -19.5, -101.5],
      [-69.9, 16.8, -55.8],
      [-73.7, 1.9, -50.5],
      [-72.9, -7.2, -68],
      [-71.2, -20.4, -82.3],
      [-66, -36.6, -93.4],
      [1.8, -14.3, 91.6],
    ],
    Je = Ye.map((e, t) => (t < 256 ? `E${t + 1}` : "Cz"));
  // Without WebGL there is no brain to draw, but maps, peaks and papers still load: run the evidence side on data alone.
  function noGL(t) {
    e(".dx-dither")?.remove();
    ((t.innerHTML =
      '<div class="load dx-fail"><img src="brain-still.png" width="300" height="240" alt=""><p><b>The 3D brain can’t run in this browser.</b> WebGL is turned off or not supported here. You can still choose a map and read its peaks, papers and sources.</p></div>'),
      e("#decimate").classList.add("no-gl"),
      document.body.classList.add("dx-details"),
      (P = (window.Atlas && window.Atlas.dataOnly) || null),
      P && (Ze(), lt(), _t(), It(!0)));
  }
  function Xe(t) {
    const i = e("#decview");
    if (!t || !t.makeSurfaceGeometry || !t.surfaceMeta) return void noGL(i);
    ((P = t),
      (k = new THREE.Scene()),
      (A = new THREE.Group()),
      (L = new THREE.Group()),
      (B = new THREE.Group()),
      (N = new THREE.Group()),
      (z = new THREE.Group()),
      L.add(B),
      N.add(z),
      k.add(N, L, A));
    const s = P.surfaceMeta();
    ((j = new Float32Array(s.n)),
      (D = new Float32Array(s.n)),
      (I = P.makeSurfaceGeometry(j)),
      I.setAttribute("aSel", new THREE.BufferAttribute(D, 1)));
    const l = Ue(m.style);
    ((V = {
      uMorph: { value: m.morph },
      uThr: { value: m.mthr },
      uBin: { value: 0 },
      uAlpha: { value: m.opacity },
      uGlow: { value: m.glow },
      uTime: { value: 0 },
      uPal: { value: m.pal },
      uHemi: { value: 0 },
      uStudy: { value: 0 },
      uS0: { value: l.uS0 },
      uS1: { value: l.uS1 },
      uS2: { value: l.uS2 },
      uS3: { value: l.uS3 },
      uS4: { value: l.uS4 },
      uS5: { value: l.uS5 },
      uS6: { value: l.uS6 },
    }),
      (O = new THREE.Mesh(
        I,
        new THREE.ShaderMaterial({
          uniforms: { uMorph: V.uMorph, uHemi: V.uHemi },
          vertexShader:
            "\n    attribute vec3 aInfl;\n    uniform float uMorph; varying float vX;\n    void main() {\n      vec3 p = mix(position, aInfl, uMorph);\n      vX = p.x;\n      vec4 mv = modelViewMatrix * vec4(p, 1.0);\n      gl_Position = projectionMatrix * mv;\n    }",
          fragmentShader: "uniform float uHemi; varying float vX; void main() { if (uHemi * vX < 0.0) discard; gl_FragColor = vec4(0.0); }",
          colorWrite: !1,
          depthWrite: !0,
          // drawn among the see-through things, after the pathways inside; as an opaque pass it would hide them all
          transparent: !0,
          // pushed back a hair so the shaded pass always wins at equal depth, whatever the GPU rounds to
          polygonOffset: !0,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 2,
          side: THREE.FrontSide,
        }),
      )),
      (O.frustumCulled = !1),
      (O.renderOrder = 2),
      (G = new THREE.Mesh(
        I,
        new THREE.ShaderMaterial({
          uniforms: V,
          vertexShader:
            "\n    attribute vec3 aInfl; attribute vec3 aInflN; attribute float aSulc; attribute float aVal; attribute float aSel;\n    uniform float uMorph;\n    varying vec3 vN; varying vec3 vV; varying float vVal; varying float vSulc; varying vec3 vP; varying float vSel;\n    void main() {\n      vec3 p = mix(position, aInfl, uMorph);\n      vec3 n = normalize(mix(normal, aInflN, uMorph));\n      vec4 mv = modelViewMatrix * vec4(p, 1.0);\n      vN = normalize(normalMatrix * n);\n      vV = -mv.xyz;\n      vVal = aVal;\n      vSulc = aSulc;\n      vP = p;\n      vSel = aSel;\n      gl_Position = projectionMatrix * mv;\n    }",
          fragmentShader:
            "\n    uniform float uThr; uniform float uBin; uniform float uAlpha; uniform float uGlow; uniform float uTime; uniform float uPal; uniform float uHemi; uniform float uStudy;\n    uniform float uS0; uniform float uS1; uniform float uS2; uniform float uS3; uniform float uS4; uniform float uS5; uniform float uS6;\n    varying vec3 vN; varying vec3 vV; varying float vVal; varying float vSulc; varying vec3 vP; varying float vSel;\n\n    vec3 ramp3(vec3 a, vec3 b, vec3 c, float t) {\n      t = clamp(t, 0.0, 1.0);\n      return t < 0.5 ? mix(a, b, t * 2.0) : mix(b, c, t * 2.0 - 1.0);\n    }\n    vec3 palPos(float t) {\n      if (uPal < 0.5) return ramp3(vec3(0.58, 0.04, 0.07), vec3(0.99, 0.36, 0.08), vec3(1.00, 0.94, 0.56), t);\n      if (uPal < 1.5) return ramp3(vec3(0.55, 0.05, 0.48), vec3(0.98, 0.30, 0.36), vec3(1.00, 0.92, 0.38), t);\n      return ramp3(vec3(0.32, 0.06, 0.54), vec3(0.96, 0.34, 0.14), vec3(1.00, 0.96, 0.72), t);\n    }\n    vec3 palNeg(float t) {\n      if (uPal < 0.5) return ramp3(vec3(0.05, 0.14, 0.58), vec3(0.14, 0.52, 0.99), vec3(0.64, 0.95, 1.00), t);\n      if (uPal < 1.5) return ramp3(vec3(0.03, 0.32, 0.42), vec3(0.08, 0.78, 0.68), vec3(0.62, 1.00, 0.88), t);\n      return ramp3(vec3(0.08, 0.12, 0.44), vec3(0.18, 0.64, 0.94), vec3(0.80, 0.96, 1.00), t);\n    }\n    float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\n    float noise(vec3 x) {\n      vec3 i = floor(x), f = fract(x);\n      f = f * f * (3.0 - 2.0 * f);\n      return mix(mix(mix(hash(i), hash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(hash(i + vec3(0.0, 1.0, 0.0)), hash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),\n                 mix(mix(hash(i + vec3(0.0, 0.0, 1.0)), hash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(hash(i + vec3(0.0, 1.0, 1.0)), hash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);\n    }\n    vec3 iron(float t) {\n      t = clamp(t, 0.0, 1.0);\n      vec3 c = mix(vec3(0.02, 0.01, 0.08), vec3(0.26, 0.04, 0.52), smoothstep(0.0, 0.25, t));\n      c = mix(c, vec3(0.86, 0.12, 0.46), smoothstep(0.20, 0.46, t));\n      c = mix(c, vec3(1.00, 0.50, 0.06), smoothstep(0.42, 0.72, t));\n      c = mix(c, vec3(1.00, 0.93, 0.30), smoothstep(0.68, 0.92, t));\n      return mix(c, vec3(1.0), smoothstep(0.90, 1.0, t));\n    }\n    float aaline(float x, float width) {\n      float d = abs(fract(x - 0.5) - 0.5) / max(fwidth(x), 1e-5);\n      return 1.0 - clamp(d - 0.5 * width + 0.5, 0.0, 1.0);\n    }\n\n    void main() {\n      if (uHemi * vP.x < 0.0) discard;\n      vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;\n      vec3 V = normalize(vV);\n      vec3 L1 = normalize(vec3(-0.36, 0.56, 0.75));\n      vec3 L2 = normalize(vec3(0.68, -0.32, 0.44));\n      float ndl1 = max(dot(N, L1), 0.0);\n      float ndl2 = max(dot(N, L2), 0.0);\n      float ndv = max(dot(N, V), 0.0);\n      float sky = 0.5 + 0.5 * N.z;\n      float fres = pow(1.0 - ndv, 2.6);\n      float sulcus = smoothstep(-0.30, 0.32, vSulc);\n      float ao = mix(1.0, 0.46, sulcus);\n      float spec = pow(max(dot(N, normalize(L1 + V)), 0.0), 40.0) * (1.0 - 0.65 * sulcus);\n\n      float a = abs(vVal);\n      if (uBin > 0.5) a = clamp((a - 0.5) / max(fwidth(a), 1e-4) + 0.5, 0.0, 1.0);\n      float aw = max(fwidth(a), 1e-4);\n      float on = uThr <= 0.005 ? smoothstep(0.002, 0.025, a) : smoothstep(uThr - aw, uThr + aw, a) * step(1e-4, a);\n      float t = clamp((a - uThr) / max(1.0 - uThr, 1e-3), 0.0, 1.0);\n      float tFull = clamp(a, 0.0, 1.0);\n      vec3 ov = vVal >= 0.0 ? palPos(t) : palNeg(t);\n      vec3 ovSub = vVal >= 0.0 ? palPos(0.15 + 0.55 * tFull) : palNeg(0.15 + 0.55 * tFull);\n      float mapEdge = uThr > 0.005 ? (1.0 - smoothstep(0.0, 1.5 * aw, abs(a - uThr))) * step(1e-4, a) : 0.0;\n      const float pulse = 1.0;\n\n      vec3 outc = vec3(0.0);\n      float alpha = 0.0;\n\n      // 0: Luminous PBR (sculpted dark-ivory studio tissue + vivid emissive disease-map coating & Fresnel glow)\n      if (uS0 > 0.001) {\n        vec3 base = vec3(0.35, 0.335, 0.41) * ao;\n        base = mix(base, ovSub * (0.42 + 0.25 * ao), 0.32 * smoothstep(0.01, max(uThr, 0.08), a));\n        vec3 surfCol = mix(base, ov, on);\n        vec3 lit = surfCol * (0.24 + 0.66 * ndl1 + 0.18 * sky) + vec3(0.34, 0.26, 0.62) * ndl2 * 0.24 * ao;\n        lit += vec3(1.0, 0.97, 0.93) * spec * (0.26 + 0.18 * on);\n        lit += ov * on * uGlow * (0.24 + 0.38 * t) * pulse;\n        lit += mix(vec3(0.46, 0.36, 0.86), ov, 0.72 * on) * fres * (0.44 + 0.30 * uGlow * on);\n        lit += ov * mapEdge * 0.28 * uGlow;\n        float a0 = uAlpha >= 0.985 ? 1.0 : clamp(uAlpha * (0.46 + 0.54 * fres) + on * 0.30 * uAlpha, 0.16, 1.0);\n        outc += lit * uS0;\n        alpha += a0 * uS0;\n      }\n\n      // 1: Cel / Toon (vivid game cel-bands, ink silhouettes, threshold ink outlines)\n      if (uS1 > 0.001) {\n        float lv = clamp(0.78 * ndl1 + 0.22 * sky, 0.0, 1.0);\n        float x = lv * 3.0, fx = fract(x), fw = fwidth(x);\n        float band = (floor(x) + smoothstep(1.0 - fw, 1.0, fx)) / 3.0;\n        float tq = floor(t * 4.0 + 0.5) / 4.0;\n        vec3 ovQ = vVal >= 0.0 ? palPos(0.18 + 0.82 * tq) : palNeg(0.18 + 0.82 * tq);\n        vec3 base = mix(vec3(0.46, 0.49, 0.55) * mix(1.0, 0.64, sulcus), ovSub * 0.55, 0.28 * smoothstep(0.01, max(uThr, 0.08), a));\n        vec3 c = mix(base, ovQ, on) * (0.42 + 0.68 * band);\n        c += ovQ * on * 0.22 * uGlow * tq;\n        float ink = max(1.0 - smoothstep(0.17, 0.31, ndv), 0.88 * mapEdge);\n        c = mix(c, vec3(0.04, 0.04, 0.06), ink);\n        float a1 = uAlpha >= 0.985 ? 1.0 : clamp(uAlpha * (0.55 + 0.45 * fres) + max(ink, on * 0.35) * uAlpha, 0.22, 1.0);\n        outc += c * uS1;\n        alpha += a1 * uS1;\n      }\n\n      // 2: Hologram (tactical Fresnel scanlines + glowing neon disease map)\n      if (uS2 > 0.001) {\n        float scan = 0.68 + 0.32 * sin(vP.z * 1.8 - uTime * 3.2);\n        float sweep = exp(-pow((fract(vP.z * 0.0085 - uTime * 0.13) - 0.5) * 16.0, 2.0));\n        vec3 cyan = vec3(0.28, 0.86, 1.0);\n        vec3 c = cyan * ((0.12 + 0.95 * fres) * scan + 0.52 * sweep) + ov * on * uGlow * (0.78 + 0.68 * t) * pulse;\n        c += ovSub * 0.18 * (1.0 - on) * smoothstep(0.01, max(uThr, 0.1), a);\n        c *= 0.96 + 0.04 * sin(uTime * 37.0);\n        float a2 = clamp((0.18 + 0.72 * fres + 0.58 * on + 0.32 * sweep) * max(0.55, uAlpha), 0.12, 0.96);\n        outc += c * uS2;\n        alpha += a2 * uS2;\n      }\n\n      // 3: Contours (dark sculpted elevation + neon topographic map isolines)\n      if (uS3 > 0.001) {\n        float lines = aaline(a * 12.5, 1.35) * step(max(uThr, 0.02), a);\n        float relief = aaline(vSulc * 5.0, 1.0);\n        vec3 slate = vec3(0.19, 0.18, 0.25) * ao * (0.55 + 0.45 * ndl1 + 0.12 * sky);\n        slate = mix(slate, slate * 1.38, relief * 0.45);\n        vec3 c = mix(slate, mix(slate, ov * (0.65 + 0.35 * ndl1), 0.52), on);\n        c = mix(c, ov * (1.05 + 0.45 * uGlow), lines);\n        c += ov * mapEdge * 0.65 * uGlow + vec3(0.44, 0.34, 0.80) * fres * 0.35;\n        float a3 = uAlpha >= 0.985 ? 1.0 : clamp(uAlpha * (0.48 + 0.52 * fres) + max(lines, on * 0.35) * uAlpha, 0.18, 1.0);\n        outc += c * uS3;\n        alpha += a3 * uS3;\n      }\n\n      // 4: Thermal (FLIR infrared across full surface)\n      if (uS4 > 0.001) {\n        float heat = 0.36 + 0.14 * (1.0 - sulcus) + 0.10 * ndv + 0.52 * clamp(vVal, -1.0, 1.0) * max(on, 0.35);\n        heat += (hash(vec3(gl_FragCoord.xy, floor(uTime * 20.0))) - 0.5) * 0.03;\n        vec3 c = iron(heat) * (0.85 + 0.25 * uGlow * on);\n        float a4 = uAlpha >= 0.985 ? 1.0 : clamp(uAlpha * (0.50 + 0.50 * fres) + on * 0.32 * uAlpha, 0.18, 1.0);\n        outc += c * uS4;\n        alpha += a4 * uS4;\n      }\n\n      // 5: Burn / Dissolve (cortex below map threshold burns away with glowing ember rim, exposing interior tracts)\n      if (uS5 > 0.001) {\n        float n = 0.65 * noise(vP * 0.11) + 0.35 * noise(vP * 0.37);\n        float s = clamp(a / max(uThr, 0.08), 0.0, 1.6) + (n - 0.5) * 0.45;\n        float cut = mix(-0.35, 0.82, uS5);\n        if (uS5 > 0.5 && s < cut) discard;\n        float edge = 1.0 - smoothstep(0.0, 0.10, s - cut);\n        float charred = (1.0 - smoothstep(0.0, 0.30, s - cut)) * (1.0 - on);\n        vec3 base = mix(vec3(0.30, 0.33, 0.38) * ao, ov, on);\n        vec3 c = mix(base * (0.28 + 0.62 * ndl1 + 0.18 * sky) + ov * on * 0.42 * uGlow * t, vec3(0.06, 0.04, 0.03), 0.82 * charred);\n        c += edge * vec3(1.0, 0.42, 0.07) * (1.55 + 0.4 * sin(uTime * 6.5 + n * 24.0)) * uGlow;\n        outc += c * uS5;\n        alpha += 1.0 * uS5;\n      }\n\n      // 6: Glass (translucent Fresnel glass brain shell with glowing surface disease map, exposing interior tracts)\n      if (uS6 > 0.001) {\n        float gRim = pow(1.0 - ndv, 2.5);\n        float gShade = mix(1.0, 0.72, sulcus);\n        vec3 glassCol = vec3(0.68, 0.60, 0.98) * gShade;\n        vec3 mapCol = ov * (0.76 + 0.42 * uGlow * (0.4 + 0.6 * t)) * pulse;\n        vec3 c = mix(glassCol, mapCol, on * 0.88) + ov * mapEdge * 0.35 * uGlow;\n        float a6 = clamp(((0.045 + 0.62 * gRim) * gShade + on * (0.40 + 0.38 * t)) * clamp(uAlpha * 1.15, 0.30, 1.05), 0.02, 0.94);\n        outc += c * uS6;\n        alpha += a6 * uS6;\n      }\n\n      if (vSel > 0.005) {\n        float selEdge = clamp(fwidth(vSel) * 2.2, 0.0, 1.0);\n        vec3 selCol = vec3(0.84, 0.48, 1.0);\n        outc = mix(outc, outc * (0.82 + 0.5 * uStudy) + selCol * (0.34 + 0.46 * fres), clamp(vSel * (0.65 + 0.35 * uStudy), 0.0, 0.75 + 0.25 * uStudy));\n        outc += selCol * selEdge * 0.85;\n        alpha = max(alpha, clamp(0.28 * vSel + 0.55 * selEdge, 0.0, 0.96));\n      }\n\n      outc = outc / (vec3(1.0) + 0.18 * max(outc - vec3(0.85), vec3(0.0)));\n      gl_FragColor = vec4(outc, clamp(alpha, 0.0, 1.0));\n    }",
          transparent: !0,
          depthWrite: !1,
          depthFunc: THREE.LessEqualDepth,
          side: THREE.FrontSide,
          extensions: { derivatives: !0 },
        }),
      )),
      (G.frustumCulled = !1),
      (G.renderOrder = 3),
      L.add(O, G),
      (W = new Float32Array(s.pial)),
      (_ = new THREE.BufferGeometry()),
      _.setIndex(new THREE.BufferAttribute(s.faces, 1)),
      _.setAttribute("position", new THREE.BufferAttribute(W, 3)),
      (q = new THREE.Mesh(_, new THREE.MeshBasicMaterial({ visible: !1, side: THREE.DoubleSide }))),
      (q.frustumCulled = !1),
      L.add(q),
      et(!0),
      (U = new THREE.Group()),
      (U.renderOrder = 6),
      (X = new THREE.SphereGeometry(1.7, 20, 14)),
      (J = new THREE.SphereGeometry(3.5, 20, 14)),
      (Q = new THREE.MeshBasicMaterial({ color: 16758876, depthWrite: !1, transparent: !0, opacity: 0.94 })),
      (Z = new THREE.MeshBasicMaterial({ color: 7133439, depthWrite: !1, transparent: !0, opacity: 0.94 })),
      (ee = new THREE.MeshBasicMaterial({ color: 0x111015, depthWrite: !1, transparent: !0, opacity: 0.6 })),
      (te = new THREE.MeshBasicMaterial({ color: 0x111015, depthWrite: !1, transparent: !0, opacity: 0.6 })),
      [Q, Z, ee, te].forEach(nearer),
      (hidden = [16758876, 7133439].map((e) =>
        nearer(new THREE.SpriteMaterial({ map: ringTexture(), color: e, transparent: !0, opacity: 0.62, depthWrite: !1, depthFunc: THREE.GreaterDepth })),
      )),
      L.add(U),
      (ae = new THREE.Group()));
    const p = new THREE.Mesh(
        new THREE.SphereGeometry(2.1, 16, 12),
        new THREE.MeshBasicMaterial({ color: 16777215, depthTest: !1, transparent: !0, opacity: 0.96 }),
      ),
      u = new THREE.Mesh(
        new THREE.SphereGeometry(5.2, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0xd77bff, wireframe: !0, depthTest: !1, transparent: !0, opacity: 0.72 }),
      );
    ((p.renderOrder = 11), (u.renderOrder = 10), ae.add(u, p), (ae.visible = !1), L.add(ae));
    const f = new THREE.BufferGeometry();
    (f.setAttribute("position", new THREE.BufferAttribute(new Float32Array(0), 3)),
      (ne = new THREE.Line(f, new THREE.LineBasicMaterial({ color: 0xe9b3ff, depthTest: !1, transparent: !0, opacity: 0.95 }))),
      (ne.frustumCulled = !1),
      (ne.renderOrder = 9),
      (ne.visible = !1),
      N.add(ne));
    const v = P.makeSurfaceGeometry(new Float32Array(s.n)),
      h = () => {
        const e = { uGhostA: { value: 0 } },
          t = new THREE.Mesh(
            v,
            new THREE.ShaderMaterial({
              uniforms: e,
              vertexShader:
                "\n    varying vec3 vN; varying vec3 vV; varying float vSulc;\n    attribute float aSulc;\n    void main() {\n      vec4 mv = modelViewMatrix * vec4(position, 1.0);\n      vN = normalize(normalMatrix * normal);\n      vV = -mv.xyz;\n      vSulc = aSulc;\n      gl_Position = projectionMatrix * mv;\n    }",
              fragmentShader:
                "\n    uniform float uGhostA;\n    varying vec3 vN; varying vec3 vV; varying float vSulc;\n    void main() {\n      if (uGhostA < 0.005) discard;\n      vec3 N = normalize(vN), V = normalize(vV);\n      float ndv = clamp(dot(N, V), 0.0, 1.0);\n      float sulcus = smoothstep(-0.25, 0.30, vSulc);\n      float crown = mix(1.0, 0.28, sulcus);\n      float rim = pow(1.0 - ndv, 3.0);\n      float edge = pow(1.0 - ndv, 6.0);\n      vec3 col = mix(vec3(0.66, 0.58, 0.95), vec3(0.80, 0.72, 1.00), edge) * mix(1.0, 0.76, sulcus);\n      float a = (0.003 + 0.13 * rim * crown + 0.17 * edge * crown) * uGhostA;\n      gl_FragColor = vec4(col, a);\n    }",
              side: THREE.FrontSide,
              transparent: !0,
              depthWrite: !1,
            }),
          );
        return ((t.frustumCulled = !1), (t.renderOrder = 4), (t.visible = !1), [t, e]);
      };
    (([ie, se] = h()), N.add(ie), ([le, re] = h()), L.add(le));
    const g = new THREE.BufferGeometry();
    (g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(12), 3)),
      (F = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x8f7bd6, transparent: !0, opacity: 0, depthWrite: !1 }))),
      (F.frustumCulled = !1),
      (F.renderOrder = 1),
      (F.visible = !1),
      k.add(F),
      (R = P.frame.center.clone()),
      (H = 1.48 * P.frame.R),
      (E = new THREE.PerspectiveCamera(P.frame.FOV, 1, 1, 8e3)),
      E.up.set(0, 0, 1),
      E.position.copy(R).add(new THREE.Vector3(...n.front34).normalize().multiplyScalar(H * fitK())),
      // on wide screens the title and legend sit on the left, so the brain's center moves a little to the right
      (function () {
        const e = matchMedia("(min-width: 1000px)"),
          t = () => (E.setViewOffset(1, 1, e.matches ? -0.055 : 0, e.matches ? (m.showEEG ? 0.045 : 0.005) : 0.01, 1, 1), P.dirty());
        ((frame = t), e.addEventListener("change", t), t());
      })(),
      ($ = new THREE.OrbitControls(E, i)),
      $.target.copy(R),
      ($.enableDamping = !0),
      ($.dampingFactor = 0.09),
      ($.minDistance = 0.25 * H),
      ($.maxDistance = 5 * H),
      ($.autoRotateSpeed = 0.95),
      ($.autoRotate = !d),
      $.update(),
      (i.innerHTML = ""),
      (i.style.touchAction = "none"));
    const b = document.createElement("div");
    ((b.className = "decsplitlabels"),
      (b.innerHTML =
        '<div class="decsplitlbl" data-layer="eeg">Scalp sensors</div><div class="decsplitlbl" data-layer="brain"><span class="decpick-txt"></span></div><div class="decsplitlbl" data-layer="tracts"><span class="decpick-txt"></span></div>'),
      e("#dxover").append(b));
    const y = e('[data-layer="brain"]', b),
      w = e('[data-layer="tracts"]', b);
    ((Re = new THREE.Vector3()),
      (Pe = { eeg: e('[data-layer="eeg"]', b), brain: y, brainTxt: e(".decpick-txt", y), tracts: w, tractsTxt: e(".decpick-txt", w) }),
      (T = new THREE.Raycaster()),
      (T.params.Points.threshold = 3.4),
      (T.params.Line.threshold = 3.2));
    let S = null,
      rest = null,
      C = 0;
    (i.addEventListener("wheel", touched, { passive: !0 }),
      i.addEventListener("keydown", stageKey),
      i.addEventListener("pointerdown", (e) => {
      (touched(),
        $.autoRotate && (($.autoRotate = !1), Ht("")),
        (S = e.target && e.target.closest && e.target.closest(".decpick") ? null : { x: e.clientX, y: e.clientY, button: e.button }));
    }),
      i.addEventListener("pointerup", (e) => {
        if (!S || 0 !== S.button || Math.hypot(e.clientX - S.x, e.clientY - S.y) > 5) return void (S = null);
        if (((S = null), e.target && e.target.closest && e.target.closest(".decpick"))) return;
        if (ST) return ((rest = [e.clientX, e.clientY]), xt(), void ST.pick(studyHit(e)));
        const t = Mt(e, !0);
        if (!t) return void (Ne && Ct("item" === Be));
        // the brain can slide under a resting pointer as the panel opens: no hover label until the pointer itself moves
        rest = [e.clientX, e.clientY];
        (cancelAnimationFrame(C), xt(), Rt(t), toDock());
      }),
      i.addEventListener("pointercancel", () => {
        S = null;
      }),
      i.addEventListener("pointermove", (t) => {
        if ("touch" === t.pointerType || (rest && Math.hypot(t.clientX - rest[0], t.clientY - rest[1]) < 4)) return void xt();
        rest = null;
        (S && Math.hypot(t.clientX - S.x, t.clientY - S.y) > 5 && Ht(""), t.buttons) || (t.target && t.target.closest && t.target.closest(".decpick"))
          ? xt()
          : (cancelAnimationFrame(C),
            (C = requestAnimationFrame(() => {
              if (ST) {
                const e = studyHit(t),
                  n = e && ST.label && ST.label(e);
                return n ? St(`<b>${a(n)}</b>`, t) : xt();
              }
              !(function (t, n) {
                if (!t) return void xt();
                if ((e("#decview")?.classList.add("is-pick"), pe)) {
                  const e = "electrode" === t.kind;
                  (pe.visible !== e || e) &&
                    ((pe.visible = e && m.showEEG && "off" !== m.elec), pe.visible && ue && pe.position.set(...ue[t.ch]), P && P.dirty());
                }
                const i = mt(),
                  s = P && P.maps ? P.maps().find((e) => e.id === m.map) : null;
                if ("peak" === t.kind) {
                  const e = t.data,
                    i = e.peak,
                    l = s?.binary ? `Cluster #${e.index + 1}` : e.sign > 0 ? "Positive peak" : "Negative peak",
                    r = s?.binary ? `${i.nvox.toLocaleString()} voxels` : `${AtlasLib.fmt(i.v)}${gt(s)}`;
                  St(
                    `<b>${a(sideWord(s, i.v) || l)}</b>${peakName(s, i) ? ` · ${a(peakName(s, i))}` : ""}<br><span class="mono">MNI ${bt(i.xyz)} · ${a(r)}</span><br><span style="color:var(--ink-3)">Click to see what was found here</span>`,
                    n,
                  );
                } else if ("region" === t.kind) {
                  const e = t.regionId && i ? i.byId.get(t.regionId) : null,
                    l = e ? `${e.hemi} ${e.name}` : "Cortical point",
                    w = s && !s.binary && !s.hasFibers,
                    f = Math.abs(t.val || 0) >= Math.max(m.mthr, 0.05),
                    r = w ? (f ? sideWord(s, t.val) || (t.val < 0 ? "Below 0" : "Above 0") : "Weak or no result") : e ? `${e.lobe} lobe` : `MNI ${bt(t.pialPt)}`,
                    o = w && f ? ` (${AtlasLib.fmt(t.val * (s.scale || 1))}${gt(s)})` : "";
                  St(
                    `<b>${a(l)}</b><br><span style="color:var(--ink-2)">${a(r)}</span><span class="mono">${a(o)}</span><br><span style="color:var(--ink-3)">Click to see what was found here</span>`,
                    n,
                  );
                } else if ("bundle" === t.kind) {
                  const e = P.maps().find((e) => e.k === t.mapK);
                  St(
                    `<b>${a(e ? e.label : "White matter bundle")}</b>${e?.disease ? `<br><span style="color:var(--ink-2)">${a(e.disease)} · ${a(e.cite || e.group || "")}</span>` : ""}<br><span style="color:var(--ink-3)">Click for its paper and the regions it joins</span>`,
                    n,
                  );
                } else
                  "hcp" === t.kind
                    ? St(
                        `<b>White-matter pathway</b> · HCP842<br><span class="mono">MNI ${bt(t.localPt)}</span><br><span style="color:var(--ink-3)">Click to see what it connects</span>`,
                        n,
                      )
                    : "electrode" === t.kind &&
                      St(
                        `<b class="mono">${a(me[t.ch])}</b> · scalp sensor position<br><span style="color:var(--ink-3)">Click for the cortex underneath</span>`,
                        n,
                      );
              })(Mt(t, !1), t);
            })));
      }),
      i.addEventListener("pointerleave", () => {
        (cancelAnimationFrame(C), xt());
      }),
      (function () {
        if (!A || !P) return;
        for (; A.children.length;) {
          const e = A.children.pop();
          (e.geometry && e.geometry.dispose(), e.material && e.material.dispose());
        }
        const e = { pts: Ye, labels: Je },
          t = e.pts,
          a = t.length;
        ((ue = t), (me = e.labels));
        const n = [0, 1, 2].map((e) => d3.min(t, (t) => t[e])),
          i = [0, 1, 2].map((e) => d3.max(t, (t) => t[e])),
          s = new THREE.Vector3(...n.map((e, t) => (e + i[t]) / 2));
        fe = new Float32Array(3 * a);
        const l = new THREE.Vector3();
        t.forEach((e, t) => {
          (l.set(e[0], e[1], e[2]).sub(s).normalize(), fe.set([l.x, l.y, l.z], 3 * t));
        });
        const [d, p, u] = r;
        oe = new THREE.InstancedMesh(new THREE.SphereGeometry(2.3, 14, 10), new THREE.MeshBasicMaterial({ color: 16777215 }), a);
        const m = new THREE.Matrix4(),
          f = new THREE.Color(o);
        (t.forEach((e, t) => {
          (m.makeTranslation(e[0], e[1], e[2]), oe.setMatrixAt(t, m), oe.setColorAt(t, f));
        }),
          (oe.instanceColor.needsUpdate = !0),
          (oe.renderOrder = 4));
        const v = new Float32Array(3 * a),
          h = new Float32Array(a);
        for (let e = 0; e < a; e++) ((v[3 * e] = d), (v[3 * e + 1] = p), (v[3 * e + 2] = u), (h[e] = 0.72));
        const g = new THREE.BufferGeometry();
        (g.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(t.flat()), 3)),
          g.setAttribute("aNormal", new THREE.BufferAttribute(fe, 3)),
          g.setAttribute("aColor", new THREE.BufferAttribute(v, 3)),
          g.setAttribute("aMag", new THREE.BufferAttribute(h, 1)),
          g.setAttribute(
            "aPhase",
            new THREE.BufferAttribute(
              Float32Array.from(t, (e, t) => (2.399963 * t) % 6.2832),
              1,
            ),
          ),
          (ce = new THREE.Points(
            g,
            new THREE.ShaderMaterial({
              uniforms: {
                uScale: P.U.uScale,
                uTime: { value: 0 },
                uSize: { value: c },
                uGrow: { value: 1.6 },
                uBack: { value: 0.28 },
                uGain: { value: 1 },
                uSpot: { value: 1 },
              },
              vertexShader: x,
              fragmentShader: M,
              transparent: !0,
              depthWrite: !1,
              blending: THREE.NormalBlending,
            }),
          )),
          (ce.frustumCulled = !1),
          (ce.renderOrder = 6));
        const b = new Float32Array(6 * a),
          y = new Float32Array(6 * a);
        for (let e = 0; e < a; e++) {
          const a = fe[3 * e],
            n = fe[3 * e + 1],
            i = fe[3 * e + 2],
            s = 6 * e;
          ((b[s] = t[e][0] + 1.5 * a),
            (b[s + 1] = t[e][1] + 1.5 * n),
            (b[s + 2] = t[e][2] + 1.5 * i),
            (b[s + 3] = t[e][0] + 11 * a),
            (b[s + 4] = t[e][1] + 11 * n),
            (b[s + 5] = t[e][2] + 11 * i),
            (y[s] = 0.75 * d),
            (y[s + 1] = 0.75 * p),
            (y[s + 2] = 0.75 * u),
            (y[s + 3] = 0.12 * d),
            (y[s + 4] = 0.12 * p),
            (y[s + 5] = 0.12 * u));
        }
        const w = new THREE.BufferGeometry();
        (w.setAttribute("position", new THREE.BufferAttribute(b, 3)),
          w.setAttribute("color", new THREE.BufferAttribute(y, 3)),
          (de = new THREE.LineSegments(
            w,
            new THREE.LineBasicMaterial({
              vertexColors: !0,
              transparent: !0,
              opacity: 0.45,
              depthWrite: !1,
              blending: THREE.NormalBlending,
            }),
          )),
          (de.frustumCulled = !1),
          (de.renderOrder = 5),
          (pe = new THREE.Mesh(
            new THREE.SphereGeometry(4.4, 16, 12),
            new THREE.MeshBasicMaterial({ color: 15525594, wireframe: !0, depthTest: !1 }),
          )),
          (pe.visible = !1),
          (pe.renderOrder = 7),
          A.add(oe, de, ce, pe),
          Qe());
      })(),
      P.loadParcellation && P.loadParcellation().catch(() => null),
      Ze(),
      at(),
      lt(),
      m.showTracts && ot(),
      dt(!0),
      nt(),
      It(!0));
    (P.addView({
      el: i,
      scene: k,
      cam: E,
      ctl: $,
      active: Ke,
      tick: (e) => {
        let t = camStep(e);
        if (
          ((function (e) {
            if (!Ee) return !1;
            const t = Math.min(1, (e - Ee.t0) / Ee.dur),
              a = AtlasLib.decimateEase(t);
            ((Me = Ee.from + (Ee.to - Ee.from) * a), dt(!1), t >= 1 && ((Me = Ee.to), (Ee = null), dt(!1)));
            return !0;
          })(e) && (t = !0),
          (function (e) {
            if (!Te || !V) return !1;
            const t = Math.min(1, (e - Te.t0) / Te.dur),
              a = AtlasLib.decimateEase(t);
            for (const e of Te.keys) V[e].value = Te.from[e] + (Te.to[e] - Te.from[e]) * a;
            (nt(), tt(), t >= 1 && ((Te = null), et(!0)));
            return !0;
          })(e) && (t = !0),
          !d)
        ) {
          const a = e / 1e3;
          // only Hologram, Thermal and Burn move by themselves; every other style draws on demand
          V && (V.uS2.value > 0.001 || V.uS4.value > 0.001 || V.uS5.value > 0.001) && ((V.uTime.value = a), (t = !0));
        }
        return (pt(), t);
      },
    }),
      Ht($.autoRotate ? "spin" : "front34"),
      // the opening turn shows every side once, then rests
      $.autoRotate &&
        setTimeout(() => {
          $.autoRotate && !e("#dxhint")?.classList.contains("is-gone") && (($.autoRotate = !1), Ht(""), P.dirty());
        }, 30e3));
  }
  function Qe() {
    if (!ce || !ue) return;
    const e = m.esize,
      t = ce.material.uniforms,
      a = Math.max(1, e),
      n = 1.6 / a,
      i = (c * e * (1 + 0.5 * n) * 0.316) / 2;
    ((t.uSize.value = c * e),
      (t.uGrow.value = n),
      (t.uSpot.value = 1 / (1 + Math.max(0, e - 1.5) / 1.5)),
      (t.uBack.value = 0.28 / a),
      (t.uGain.value = 1 / Math.max(1, (2 * Math.PI * i * i * 0.75) / 312)));
    const s = new THREE.Matrix4();
    (ue.forEach((t, a) => {
      (s.makeScale(e, e, e).setPosition(t[0], t[1], t[2]), oe.setMatrixAt(a, s));
    }),
      (oe.instanceMatrix.needsUpdate = !0),
      P && P.dirty());
  }
  // A peak behind the cortex shows as an open ring, so it never reads as part of the surface in front of it.
  let hidden = [];
  // Markers sit on a surface that bulges around them. Compare each one by its center, 14 mm nearer, so only a real layer of brain in front hides it.
  function nearer(e) {
    return (
      (e.onBeforeCompile = (e) => {
        e.vertexShader = e.vertexShader.replace(
          "#include <logdepthbuf_vertex>",
          "#include <logdepthbuf_vertex>\n  vec4 nearPos = projectionMatrix * (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0) + vec4(0.0, 0.0, 14.0, 0.0));\n  gl_Position.z = nearPos.z / nearPos.w * gl_Position.w;",
        );
      }),
      e
    );
  }
  function ringTexture() {
    const e = document.createElement("canvas"),
      t = e.getContext("2d");
    return (
      (e.width = e.height = 64),
      t.arc(32, 32, 22, 0, 7),
      (t.lineWidth = 16),
      (t.strokeStyle = "#000"),
      t.stroke(),
      (t.lineWidth = 7),
      (t.strokeStyle = "#fff"),
      t.stroke(),
      new THREE.CanvasTexture(e)
    );
  }
  // The map the visitor had open last, or the depression circuit on a first visit. Until it has loaded, `v` holds its id.
  let asked = "",
    failed = "",
    drawn = "";
  function firstMap() {
    const e = window.Atlas && window.Atlas.curated && window.Atlas.curated();
    if (!e || !e.map_order) return "";
    const t = e.map_order.find((t) => "Depression" === e.meta[t]?.disorder && "Lesion network maps" === e.meta[t]?.category);
    return `map:${t ?? e.map_order[0]}`;
  }
  function Ze() {
    if (!P || !P.maps) return;
    const e = P.maps();
    if (!f && !v && !m.map) v = firstMap();
    if (v) {
      if (e.some((e) => e.id === v)) ((m.map = v), (v = ""));
      else if (window.Atlas && window.Atlas.loadMap && asked !== v) {
        const t = v;
        ((asked = t),
          failed = "",
          window.Atlas.loadMap(+t.split(":")[1]).catch(() => {
            // keep the map that is on screen, or the first one that did download, and say what happened
            v === t &&
              ((v = asked = ""),
              (failed = t),
              P.maps().some((e) => e.id === m.map) || (m.map = P.maps()[0]?.id || ""),
              at(),
              _t());
          }));
      }
      return;
    }
    !e.some((e) => e.id === m.map) && e.length && (m.map = e[0].id);
  }
  function pickMap(e) {
    met = !0;
    failed = "";
    const t = `map:${e}`;
    if (((f = !0), !P || P.maps().some((e) => e.id === t))) return Gt("map", t);
    ((v = t), Ze(), _t());
  }
  function et(e = !1) {
    if (!(q && _ && W && P && V)) return;
    const t = V.uMorph.value;
    if (!e && Math.abs(t - K) < 0.005) return;
    K = t;
    const a = P.surfaceMeta();
    for (let e = 0; e < W.length; e++) W[e] = a.pial[e] + (a.infl[e] - a.pial[e]) * t;
    ((_.attributes.position.needsUpdate = !0), _.computeBoundingSphere(), _.computeBoundingBox());
  }
  function tt() {
    if (!U || !V) return;
    const e = ye ? 0 : V.uMorph.value;
    for (const t of Y) {
      const a = t.userData;
      a.inflPt
        ? (t.position.set(
            a.pialPt[0] + (a.inflPt[0] - a.pialPt[0]) * e,
            a.pialPt[1] + (a.inflPt[1] - a.pialPt[1]) * e,
            a.pialPt[2] + (a.inflPt[2] - a.pialPt[2]) * e,
          ),
          (t.visible = !0))
        : (t.position.set(a.pialPt[0], a.pialPt[1], a.pialPt[2]), (t.visible = e < 0.35));
    }
    if (((U.visible = m.showBrain && peaksOn() && Y.length > 0), ae && ae.visible && ae.userData?.inflPt && ae.parent === L)) {
      const t = ae.userData.pialPt,
        a = ae.userData.inflPt;
      ae.position.set(t[0] + (a[0] - t[0]) * e, t[1] + (a[1] - t[1]) * e, t[2] + (a[2] - t[2]) * e);
    }
  }
  function at(t = !1) {
    if (!P) return;
    if (!j || !I) return (_t(), void It(!t));
    const a = nowMap(),
      n = a ? P.surfaceVals(a.k) : null;
    drawn = ST ? m.map : a ? a.id : "";
    if ((n ? j.set(n) : j.fill(0), (I.attributes.aVal.needsUpdate = !0), (ye = !(!a || !a.hasFibers)), B)) {
      for (; B.children.length;) B.remove(B.children[B.children.length - 1]);
      if (ye) {
        const e = (function (e) {
          if (xe[e]) return xe[e];
          const t = P && P.fibersOf && P.fibersOf(e);
          if (!t) return null;
          const a = new THREE.BufferGeometry();
          (a.setAttribute("position", new THREE.BufferAttribute(t.pos, 3)),
            a.setAttribute("aW", new THREE.BufferAttribute(t.w, 1)),
            a.setIndex(new THREE.BufferAttribute(t.idx, 1)));
          const n = new THREE.ShaderMaterial({
              uniforms: {
                uAlpha: { value: 0.72 },
                uMul: { value: 1 },
                uMergeDim: { value: 1 },
                uBoost: { value: 1 },
                uCenter: { value: P.frame.center.clone() },
                uSpan: { value: 78 },
              },
              vertexShader: w,
              fragmentShader: S,
              transparent: !0,
              depthWrite: !1,
              blending: THREE.NormalBlending,
            }),
            i = new THREE.LineSegments(a, n);
          return ((i.frustumCulled = !1), (i.renderOrder = 1), (i.userData = { kind: "bundle", mapK: e, layer: "brain" }), (xe[e] = i), i);
        })(a.k);
        e && B.add(e);
      }
      B.visible = m.showBrain && ye;
    }
    (!(function (e) {
      if (!U || !P) return;
      for (; U.children.length;) U.remove(U.children[U.children.length - 1]);
      if (((Y = []), !e || !e.peaks)) return;
      const t = P.surfaceMeta(),
        a = [
          ...(e.peaks.pos || []).map((e, t) => ({ peak: e, sign: 1, index: t })),
          ...(e.peaks.neg || []).map((e, t) => ({ peak: e, sign: -1, index: t })),
        ];
      for (const n of a) {
        const a = n.peak;
        let i = a.xyz.slice(),
          s = null,
          l = -1;
        if (!e.hasFibers && !e.isDeep) {
          const e = AtlasLib.nearestVertexMM(a.xyz, t.pial);
          e && e.distMM <= 12 && ((l = e.vertex), (i = e.pt), (s = [t.infl[3 * l], t.infl[3 * l + 1], t.infl[3 * l + 2]]));
        }
        const r = new THREE.Mesh(J, n.sign > 0 ? ee : te),
          o = new THREE.Mesh(X, n.sign > 0 ? Q : Z);
        ((o.renderOrder = 7),
          (r.renderOrder = 6),
          r.add(o),
          r.add(
            (() => {
              const e = new THREE.Sprite(hidden[n.sign > 0 ? 0 : 1]);
              return (e.scale.setScalar(7), (e.renderOrder = 8), e);
            })(),
          ),
          (r.userData = { kind: "peak", peak: a, sign: n.sign, index: n.index, mapId: e.id, mapK: e.k, vertex: l, pialPt: i, inflPt: s }),
          U.add(r),
          Y.push(r));
      }
      tt();
    })(a),
      e("#decview")?.classList.toggle("prop", !(!a || !a.proprietary)));
    (nt(),
      _t(),
      It(!t),
      P.dirty());
    (a || ST) && unveil();
  }
  // The first map is drawn: the loading brain breaks up in front of it, both turning together, and the map shows through.
  let veiled = !0;
  function unveil() {
    if (!veiled) return;
    veiled = !1;
    const t = e("#dxhint"),
      a = window.BrainDither && window.BrainDither.boot;
    // unless someone already turned the brain or chose a map
    t?.classList.remove("is-gone");
    if (!a?.alive || !E || !$) return void e(".dx-dither")?.remove();
    // a saved view with the layers apart, the cortex inflated or the sensors on is not the shape that was turning: just dissolve
    if (m.split > 0 || m.morph > 0 || m.showEEG) return a.leave(null, 450);
    const n = E.position.clone().sub($.target),
      i = Math.hypot(n.x, n.y);
    if ($.autoRotate && !met && a.running) {
      const t = a.az;
      (E.position.set($.target.x + i * Math.cos(t), $.target.y + i * Math.sin(t), E.position.z), $.update());
    }
    a.leave(() => {
      const e = E.position.clone().sub($.target);
      return { az: Math.atan2(e.y, e.x), el: Math.asin(e.z / e.length()), zoom: e.length() / H };
    });
  }
  const nowMap = () => ST ? null : P?.maps?.().find((e) => e.id === m.map) || null;
  function nt() {
    if (!G || !O || !V) return;
    const e = AtlasLib.decimateSplitLayout(Me, m.splitSpan, m.splitArr),
      // see-through only when there is something inside to see; otherwise the map's colors stay true to the legend
      o = m.showTracts && !ST ? m.opacity : 1,
      t = m.autoSolid ? o + (1 - o) * e.e : o;
    ((V.uAlpha.value = t), (V.uBin.value = nowMap()?.binary ? 1 : 0), (V.uThr.value = V.uBin.value ? 0.5 : m.mthr), (V.uGlow.value = m.glow), (V.uPal.value = m.pal));
    const a = V.uS5.value > 0.05,
      n = V.uS2.value > 0.05,
      i = V.uS6.value > 0.05,
      s = ye || i || (!a && (n || t < 0.985)),
      l = (m.showBrain || !!ST) && !ye;
    if (((O.visible = l && s), (G.visible = l), B && (B.visible = m.showBrain && ye), le && re)) {
      const e = m.showBrain && ye ? 1 : 0;
      ((re.uGhostA.value = e), (le.visible = e > 0.005));
    }
    // through a see-through cortex every peak is in plain view
    ([Q, Z, ee, te].forEach((e) => (e.depthTest = !s)), hidden.forEach((e) => (e.visible = !s)));
    ((G.material.transparent = s),
      (G.material.depthWrite = !s),
      (G.material.depthFunc = s ? THREE.LessEqualDepth : THREE.LessDepth),
      (G.material.side = a ? THREE.DoubleSide : THREE.FrontSide),
      (G.renderOrder = s ? 3 : 2),
      (function (e) {
        if (!z) return;
        z.traverse((t) => {
          // not the group itself: three.js would then draw the whole group after the cortex, hidden behind it
          t !== z && (t.renderOrder = e);
        });
      })(s || !m.showBrain ? 1 : 3),
      tt());
  }
  function it(e, t = !1) {
    const a = t ? Se : we;
    if (a[e]) return a[e];
    const n = P && P.fibersOf && P.fibersOf(e);
    if (!n) return null;
    const i = t ? AtlasLib.subsampleFiberIdx(n.idx, 260) : n.idx,
      s = new THREE.BufferGeometry();
    (s.setAttribute("position", new THREE.BufferAttribute(n.pos, 3)),
      s.setAttribute("aW", new THREE.BufferAttribute(n.w, 1)),
      s.setIndex(new THREE.BufferAttribute(i, 1)));
    const l = new THREE.ShaderMaterial({
        uniforms: {
          uAlpha: g,
          uMul: b,
          uMergeDim: y,
          uBoost: { value: 1 },
          uCenter: { value: P.frame.center.clone() },
          uSpan: { value: 78 },
        },
        vertexShader: w,
        fragmentShader: S,
        transparent: !0,
        depthWrite: !1,
        blending: THREE.NormalBlending,
      }),
      r = new THREE.LineSegments(s, l);
    return ((r.frustumCulled = !1), (r.userData = { kind: "bundle", mapK: e, layer: "tracts" }), (a[e] = r), r);
  }
  async function st() {
    if (ve || be || !P) return ve;
    be = !0;
    try {
      const t = await P.loadConnectome();
      he = t;
      const a = new THREE.BufferGeometry();
      (a.setAttribute("position", new THREE.BufferAttribute(t.pos, 3)),
        a.setAttribute("aColor", new THREE.BufferAttribute(t.colors || new Float32Array(t.pos.length).fill(0.78), 3)),
        a.setIndex(new THREE.BufferAttribute(t.idx, 1)),
        (ge = t.segEnd));
      const n = new THREE.ShaderMaterial({
        uniforms: { uAlpha: g, uMergeDim: y, uCenter: { value: P.frame.center.clone() }, uSpan: { value: 78 } },
        vertexShader:
          "\n    attribute vec3 aColor;\n    uniform vec3 uCenter; uniform float uSpan;\n    varying vec3 vCol; varying float vFade;\n    void main() {\n      vCol = aColor;\n      vec4 mv = modelViewMatrix * vec4(position, 1.0);\n      float zc = -(modelViewMatrix * vec4(uCenter, 1.0)).z;\n      vFade = clamp(1.0 - 0.62 * (-mv.z - zc + uSpan) / (2.0 * uSpan), 0.38, 1.0);\n      gl_Position = projectionMatrix * mv;\n    }",
        fragmentShader:
          "\n    uniform float uAlpha; uniform float uMergeDim;\n    varying vec3 vCol; varying float vFade;\n    void main() {\n      float a = clamp(uAlpha * 0.58 * uMergeDim, 0.02, 0.68);\n      gl_FragColor = vec4(vCol * (0.48 + 0.52 * vFade), a);\n    }",
        transparent: !0,
        depthWrite: !1,
        blending: THREE.NormalBlending,
      });
      ((ve = new THREE.LineSegments(a, n)), (ve.frustumCulled = !1), (ve.userData = { kind: "hcp", layer: "tracts" }));
      const i = e("#decconnn");
      (i && ((i.max = String(t.n)), m.connN > t.n && (m.connN = t.n)), ct(), It(!1));
    } catch (e) {}
    return ((be = !1), ve);
  }
  function lt() {
    const t = [e("#dectractsrc")].filter(Boolean);
    if (!t.length) return;
    const n = P && P.maps ? P.maps().filter((e) => e.hasFibers) : [],
      i = n.map((e) => e.k).join(",");
    if (i !== Le || t.some((e) => !e.options.length)) {
      Le = i;
      const e = n.length,
        s = [
          `<optgroup label="Whole brain"><option value="all">Everything: whole brain${e ? ` + ${e} clinical bundles` : ""}</option><option value="hcp842">Whole brain only (HCP842)</option></optgroup>`,
        ];
      if (e) {
        const e = AtlasLib.decimateMapSections(n).tracts;
        s.push(
          '<optgroup label="One clinical bundle">' +
            e.map((e) => `<option value="map:${e.k}">${a(e.optLabel)}</option>`).join("") +
            "</optgroup>",
        );
      }
      const l = s.join("");
      t.forEach((e) => {
        e.innerHTML = l;
      });
    }
    ([...t[0].querySelectorAll("option")].map((e) => e.value).includes(m.tractSrc) || (m.tractSrc = "all"),
      t.forEach((e) => {
        e.value !== m.tractSrc && (e.value = m.tractSrc);
      }));
  }
  function rt() {
    if (!z || !P || "all" !== m.tractSrc) return;
    ((b.value = 0.42), ve && ve.parent !== z && (ct(), z.add(ve)));
    const e = P.maps ? P.maps().filter((e) => e.hasFibers) : [];
    for (const t of e) {
      const e = it(t.k, !0);
      e && e.parent !== z && z.add(e);
    }
    (wt(), nt(), Et(), P.dirty());
  }
  async function ot() {
    if (!z || !P) return;
    const e = m.tractSrc || "all";
    if (
      ((function () {
        if (z) for (; z.children.length;) z.remove(z.children[z.children.length - 1]);
      })(),
      Vt(),
      "all" === e)
    )
      return ((b.value = 0.42), rt(), await st(), "all" === m.tractSrc && (rt(), Vt()), void It(!0));
    if ("hcp842" === e) {
      if ((await st(), "hcp842" !== m.tractSrc || !ve)) return;
      return (ct(), z.add(ve), wt(), nt(), Et(), It(!0), void P.dirty());
    }
    if (e.startsWith("map:")) {
      b.value = 0.95;
      const t = it(+e.slice(4), !1);
      if (!t) return;
      (z.add(t), wt(), nt(), Et(), It(!0), P.dirty());
    }
  }
  function ct() {
    if (!ve || !ge) return;
    const e = Math.max(0, Math.min(ge.length - 1, Math.round(m.connN)));
    (ve.geometry.setDrawRange(0, ge[e]), P && P.dirty());
  }
  function dt(t = !1, a = !1) {
    if (!A || !L || !N) return;
    const n = AtlasLib.decimateSplitLayout(Me, m.splitSpan, m.splitArr);
    if ((A.position.set(...n.eeg), L.position.set(...n.brain), N.position.set(...n.tracts), ie && se)) {
      const e = AtlasLib.decimateTractShellAlpha(m.showTracts && !ST, m.showBrain, n.e);
      ((se.uGhostA.value = e), (ie.visible = e > 0.005));
    }
    if (F) {
      const e = m.guides && n.e > 0.015;
      if (((F.visible = e), e)) {
        const e = P.frame.center,
          t = F.geometry.attributes.position.array;
        ((t[0] = e.x),
          (t[1] = e.y),
          (t[2] = e.z),
          (t[3] = e.x + n.eeg[0]),
          (t[4] = e.y + n.eeg[1]),
          (t[5] = e.z + n.eeg[2]),
          (t[6] = e.x),
          (t[7] = e.y),
          (t[8] = e.z),
          (t[9] = e.x + n.tracts[0]),
          (t[10] = e.y + n.tracts[1]),
          (t[11] = e.z + n.tracts[2]),
          (F.geometry.attributes.position.needsUpdate = !0),
          (F.material.opacity = 0.34 * n.e));
      }
    }
    const i = e("#decview"),
      s = i && i.clientWidth > 4 && i.clientHeight > 4 ? i.clientWidth / i.clientHeight : E ? E.aspect : 1,
      l = "vertical" === m.splitArr ? (i && i.clientHeight < 480 ? 1.42 : 1.18) : s < 1 ? 1 / Math.max(0.6, s) : 1,
      r = 1 + (n.camScale - 1) * l;
    if (E && $ && m.autoFrame) {
      const e = r / Ce;
      if (!t && Math.abs(e - 1) > 1e-5) {
        const t = E.position.clone().sub($.target).multiplyScalar(e);
        (E.position.copy($.target).add(t), $.update());
      } else if (t && 1 !== r) {
        const e = E.position.clone().sub($.target).multiplyScalar(r);
        (E.position.copy($.target).add(e), $.update());
      }
    }
    ((Ce = r), nt(), ut(a), pt(), P && P.dirty());
  }
  function pt() {
    if (!(Pe && E && P && Re)) return;
    const t = e("#decview");
    if (!t) return;
    const a = t.clientWidth,
      n = t.clientHeight,
      i = AtlasLib.decimateSplitLayout(Me, m.splitSpan, m.splitArr),
      s = Math.max(0, Math.min(1, (i.e - 0.08) / 0.32)),
      l = P.maps ? P.maps().find((e) => e.id === m.map) : null,
      r = AtlasLib.decimateLayerLabels(l);
    if (
      (Pe.eeg.textContent !== r.eeg && (Pe.eeg.textContent = r.eeg),
      Pe.brainTxt.textContent !== r.brain && (Pe.brainTxt.textContent = r.brain),
      Pe.tractsTxt.textContent !== r.tracts && (Pe.tractsTxt.textContent = r.tracts),
      s <= 0.005 || a < 10 || n < 10)
    ) {
      if (He) {
        for (const e of ["eeg", "brain", "tracts"]) ((Pe[e].style.opacity = "0"), (Pe[e].style.visibility = "hidden"));
        He = !1;
      }
      return;
    }
    ((He = !0), Math.abs(E.aspect - a / n) > 1e-4 && ((E.aspect = a / n), E.updateProjectionMatrix()), E.updateMatrixWorld());
    const o = P.frame.center,
      t0 = t,
      c = Math.tan((E.fov * Math.PI) / 360),
      d = [
        ["eeg", i.eeg, m.showEEG && "off" !== m.elec, 1.75],
        ["brain", i.brain, m.showBrain, 1.3],
        ["tracts", i.tracts, m.showTracts, 1.3],
      ];
    for (const [e, t, i, l] of d) {
      const r = Pe[e];
      if (!i) {
        ((r.style.opacity = "0"), (r.style.visibility = "hidden"));
        continue;
      }
      Re.set(o.x + t[0], o.y + t[1], o.z + t[2]);
      const d = (0.5 * n * 74) / (Math.max(10, E.position.distanceTo(Re)) * c);
      Re.project(E);
      // stacked layers carry their name at the side, the others underneath
      const g = "vertical" === m.splitArr,
        p = (0.5 * Re.x + 0.5) * a + (g ? l * d + 0.5 * r.offsetWidth : 0) + t0.offsetLeft,
        u = (0.5 * -Re.y + 0.5) * n + (g ? 0 : l * d) + t0.offsetTop,
        m0 = 0.5 * (r.offsetWidth || 152) + 8,
        f = Math.max(m0, Math.min(t0.offsetLeft + a - m0, p)),
        v = Math.max(18, Math.min(n - 18, u));
      ((r.style.visibility = "visible"),
        (r.style.opacity = s.toFixed(3)),
        (r.style.transform = `translate3d(${f.toFixed(1)}px, ${v.toFixed(1)}px, 0) translate(-50%, -50%)`));
    }
  }
  function ut(t = !1) {
    const a = e("#decsplitbtn"),
      n = e("#decsplit"),
      i = e("#decsplito");
    if (a && !t && !$e) {
      const e = ke > 0.5;
      ((a.textContent = e ? "Put back" : "Pull apart"), a.setAttribute("aria-pressed", String(e)));
    }
    (!n || t || $e || document.activeElement === n || (n.value = String(Math.round(100 * Me))),
      i && (i.textContent = `${Math.round(100 * Me)}%`));
  }
  const mt = () =>
      (P && P.parcellation && P.parcellation()) || (window.Atlas && window.Atlas.parcellation && window.Atlas.parcellation()) || null,
    ft = (e) =>
      window.Atlas && window.Atlas.getJSON
        ? window.Atlas.getJSON(e)
        : window.ATLAS_STATIC
          ? window.ATLAS_STATIC.get(e)
          : fetch(e).then((t) => {
              if (!t.ok) throw new Error(`${e}: HTTP ${t.status}`);
              return t.json();
            }),
    vt = (e) => (window.Atlas && window.Atlas.metaHref ? window.Atlas.metaHref(e) : `/api/maps/${e}`),
    ht = (e) => (window.Atlas && window.Atlas.catColor ? window.Atlas.catColor(e) : "#9a92ae"),
    gt = (e) => (e && !e.binary && e.unit && e.unit[1] ? ` ${e.unit[1]}` : ""),
    bt = (e) => e.map((e) => AtlasLib.signed(Math.round(e))).join(", "),
    yt = (e) => {
      const t = Math.round(100 * (e || 0));
      return 0 === t ? "0%" : `${t > 0 ? "+" : "−"}${Math.abs(t)}%`;
    };
  function wt() {
    P &&
      A &&
      ((A.visible = !ST && m.showEEG && "off" !== m.elec),
      !A.visible && pe && (pe.visible = !1),
      oe && (oe.visible = "plain" === m.elec),
      ce && (ce.visible = "glow" === m.elec || "beams" === m.elec),
      de && (de.visible = "beams" === m.elec),
      z && (z.visible = !ST && m.showTracts),
      U && (U.visible = m.showBrain && peaksOn() && Y.length > 0),
      dt(!1));
  }
  function St(t, a) {
    const n = e("#tip");
    if (!n) return;
    if (!t || !a) return void (n.hidden = !0);
    ((n.innerHTML = t), (n.hidden = !1));
    const i = n.offsetWidth,
      s = n.offsetHeight;
    let l = a.clientX + 14,
      r = a.clientY + 14;
    (l + i > innerWidth - 8 && (l = a.clientX - i - 14),
      r + s > innerHeight - 8 && (r = a.clientY - s - 14),
      (n.style.left = Math.max(8, l) + "px"),
      (n.style.top = Math.max(8, r) + "px"));
  }
  function xt() {
    (pe && pe.visible && ((pe.visible = !1), P && P.dirty()), e("#decview")?.classList.remove("is-pick"), St(null, null));
  }
  function Mt(t, a) {
    const t0 = t;
    if (!P || !E || !T) return null;
    const n = e("#decview");
    if (!n) return null;
    const i = n.getBoundingClientRect();
    if (i.width < 4 || i.height < 4) return null;
    (T.setFromCamera({ x: ((t.clientX - i.left) / i.width) * 2 - 1, y: -(((t.clientY - i.top) / i.height) * 2 - 1) }, E),
      A.updateMatrixWorld(!0),
      L.updateMatrixWorld(!0),
      N.updateMatrixWorld(!0));
    const s = [],
      l = P.surfaceMeta(),
      r = mt();
    if (U && U.visible && Y.length) {
      const e = Y.filter((e) => e.visible);
      if (e.length) {
        const t = T.intersectObjects(e, !1)[0];
        t && s.push({ kind: "peak", score: t.distance - 18, distance: t.distance, data: t.object.userData });
        // Through a see-through brain every dot is visible, so a press near one means that dot, not the cortex in front of it
        if ("glass" === m.style) {
          const a = "touch" === (t0 || {}).pointerType ? 24 : 14;
          let n = null,
            l = a;
          for (const r of e) {
            const e = r.getWorldPosition(new THREE.Vector3()).project(E),
              o = Math.hypot(i.left + ((e.x + 1) / 2) * i.width - t0.clientX, i.top + ((1 - e.y) / 2) * i.height - t0.clientY);
            o < l && ((l = o), (n = r));
          }
          n && s.push({ kind: "peak", score: -1e6, distance: 0, data: n.userData });
        }
      }
    }
    if (A && A.visible && ce && ue) {
      T.params.Points.threshold = 3.2;
      const e = "plain" === m.elec,
        t = T.intersectObject(e ? oe : ce)[0];
      if (t) {
        const a = e ? t.instanceId : t.index;
        a >= 0 && a < ue.length && s.push({ kind: "electrode", score: t.distance - 2, distance: t.distance, ch: a, pt: ue[a].slice() });
      }
    }
    if (m.showBrain && !ye && q) {
      et(!1);
      const e = T.intersectObject(q, !1)[0];
      if (e && e.face) {
        const t = L.worldToLocal(e.point.clone()),
          a = e.face;
        let n = a.a,
          i = 1 / 0;
        for (const e of [a.a, a.b, a.c]) {
          const a = W[3 * e] - t.x,
            s = W[3 * e + 1] - t.y,
            l = W[3 * e + 2] - t.z,
            r = a * a + s * s + l * l;
          r < i && ((i = r), (n = e));
        }
        const o = r && r.labels ? r.labels[n] : 0;
        s.push({
          kind: "region",
          score: e.distance,
          distance: e.distance,
          vertex: n,
          regionId: o,
          pialPt: [l.pial[3 * n], l.pial[3 * n + 1], l.pial[3 * n + 2]],
          inflPt: [l.infl[3 * n], l.infl[3 * n + 1], l.infl[3 * n + 2]],
          val: j ? j[n] : 0,
        });
      }
    }
    if (m.showBrain && ye && B && B.children.length) {
      T.params.Line.threshold = 3.4;
      const e = T.intersectObjects(B.children, !1)[0];
      if (e && "bundle" === e.object.userData?.kind) {
        const t = L.worldToLocal(e.point.clone());
        s.push({
          kind: "bundle",
          score: e.distance - 4,
          distance: e.distance,
          mapK: e.object.userData.mapK,
          layer: "brain",
          localPt: [t.x, t.y, t.z],
        });
      }
    }
    if (m.showTracts && z && z.children.length) {
      const e = z.children.filter((e) => "bundle" === e.userData?.kind);
      if (e.length) {
        T.params.Line.threshold = 3.4;
        const t = T.intersectObjects(e, !1)[0];
        if (t) {
          const e = N.worldToLocal(t.point.clone());
          s.push({
            kind: "bundle",
            score: t.distance - 5,
            distance: t.distance,
            mapK: t.object.userData.mapK,
            layer: "tracts",
            localPt: [e.x, e.y, e.z],
          });
        }
      }
      if ((a || !m.showBrain || ye || Me > 0.15) && ve && ve.parent === z && he && ge) {
        T.params.Line.threshold = 2.6;
        const e = ge[Math.max(0, Math.min(ge.length - 1, Math.round(m.connN)))],
          t = T.intersectObject(ve, !1).find((t) => t.index < e);
        if (t) {
          const e = N.worldToLocal(t.point.clone());
          s.push({ kind: "hcp", score: t.distance, distance: t.distance, hitIndex: t.index, localPt: [e.x, e.y, e.z] });
        }
      }
    }
    return s.length ? (s.sort((e, t) => e.score - t.score), s[0]) : null;
  }
  function kt(e) {
    if (!D || !I) return;
    const t = mt();
    if (e > 0 && t && t.labels) {
      const a = t.labels;
      for (let t = 0; t < D.length; t++) D[t] = a[t] === e ? 1 : 0;
    } else D.fill(0);
    ((I.attributes.aSel.needsUpdate = !0), P && P.dirty());
  }
  function Et() {
    const e = Ne && "bundle" === Ne.kind ? Ne.mapK : null,
      t = (t, a) => {
        if (t)
          for (const n of t.children) {
            const t = n.material?.uniforms?.uBoost;
            t && (t.value = null == e ? 1 : n.userData?.mapK === e ? 1.65 : a ? 0.34 : 1);
          }
      };
    (t(z, !0), t(B, !1));
  }
  function $t(e, t, a = null, n = null) {
    if (!ae || !e || !t) return;
    (ae.parent !== e && e.add(ae), (ae.userData = { pialPt: a || t.slice(), inflPt: n }));
    const i = e === L && !ye && V ? V.uMorph.value : 0;
    (n && e === L
      ? ae.position.set(a[0] + (n[0] - a[0]) * i, a[1] + (n[1] - a[1]) * i, a[2] + (n[2] - a[2]) * i)
      : ae.position.set(t[0], t[1], t[2]),
      (ae.visible = !0));
  }
  function Tt(e) {
    ne &&
      (!e || e.length < 6
        ? (ne.visible = !1)
        : (ne.geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(e), 3)),
          ne.geometry.computeBoundingSphere(),
          (ne.visible = !0)));
  }
  function Ct(e = !1) {
    ((Ne = null), ze++, ae && (ae.visible = !1), Tt(null), kt(0), Et(), e && (Be = "active"), jt(), P && P.dirty());
  }
  function Pt(e, t, a) {
    if (t && t.labels && a) {
      const n = AtlasLib.nearestVertexMM(e, a.pial);
      if (n && n.distMM <= 16) {
        const e = t.labels[n.vertex],
          a = e ? t.byId.get(e) : null;
        if (a) return { region: a, label: `${a.hemi} ${a.name}`, lobe: a.lobe, distMM: n.distMM };
      }
    }
    return { region: null, label: "Deep brain or white matter", lobe: "Subcortical", distMM: null };
  }
  let picked = null; // the last spot asked for
  function Rt(e) {
    if (!P || !e) return;
    picked = e;
    const t = ++ze,
      a = P.surfaceMeta(),
      n = mt(),
      i = P.maps(),
      s = i.filter((e) => e.hasFibers),
      l = i.find((e) => e.id === m.map) || null;
    (Tt(null), kt(0));
    let r = null,
      o = null,
      c = !1;
    if ("peak" === e.kind) {
      const t = e.data,
        a = t.peak,
        d = i.find((e) => e.k === t.mapK) || l,
        p = (t.vertex >= 0 && n?.labels && n.byId.get(n.labels[t.vertex])) || null;
      ((r = {
        kind: "peak",
        peak: a,
        sign: t.sign,
        index: t.index,
        map: d,
        xyz: a.xyz.slice(),
        region: p,
        bundles: AtlasLib.nearestBundles(a.xyz, s, P.fibersOf, 14),
        voxel: null,
        voxelLoading: !0,
        tms: null,
      }),
        $t(L, t.pialPt, t.pialPt, t.inflPt),
        p && kt(p.id),
        (o = a.xyz),
        (c = !d?.isDeep));
    } else if ("region" === e.kind) {
      const t = (e.regionId && n && n.byId.get(e.regionId)) || null,
        a = t && n?.labels ? AtlasLib.regionMapsRank(t.id, n.labels, i, P.surfaceVals, { thr: 0.25, minPeak: 0.15, limit: 25 }) : null;
      ((r = {
        kind: "region",
        region: t,
        vertex: e.vertex,
        xyz: e.pialPt.slice(),
        activeMap: l,
        activeVal: e.val,
        regionRank: a,
        bundles: AtlasLib.nearestBundles(e.pialPt, s, P.fibersOf, 14),
        voxel: null,
        voxelLoading: !0,
        tms: null,
      }),
        $t(L, e.pialPt, e.pialPt, e.inflPt),
        t && kt(t.id),
        (o = e.pialPt),
        (c = !0));
    } else if ("bundle" === e.kind) {
      const t = i.find((t) => t.k === e.mapK) || null,
        s = t ? P.fibersOf(t.k) : null,
        l =
          s && n
            ? AtlasLib.bundleConnectedRegions(
                s.pos,
                AtlasLib.fiberEndpoints(null, s.idx),
                { pial: a.pial, labels: n.labels, byId: n.byId },
                16,
              )
            : null,
        c = e.localPt || t?.peaks?.pos?.[0]?.xyz || (s && s.pos.length >= 3 ? [s.pos[0], s.pos[1], s.pos[2]] : null),
        d = t ? i.filter((e) => e.k !== t.k && e.disease && e.disease === t.disease) : [];
      ((r = {
        kind: "bundle",
        mapK: e.mapK,
        map: t,
        layer: e.layer || "tracts",
        xyz: c ? c.slice() : null,
        connected: l,
        sameDisorder: d,
        voxel: null,
        voxelLoading: !!c,
        tms: null,
      }),
        c && $t("brain" === e.layer ? L : N, c),
        (o = c));
    } else if ("hcp" === e.kind) {
      const t = AtlasLib.hcpStreamlineAt(he, e.hitIndex, e.localPt),
        l = t ? Pt(t.startPt, n, a) : null,
        c = t ? Pt(t.endPt, n, a) : null,
        d = e.localPt || t?.midPt || null,
        p = d ? AtlasLib.nearestBundles(d, s, P.fibersOf, 14) : [],
        u = l?.region && n?.labels ? AtlasLib.regionMapsRank(l.region.id, n.labels, i, P.surfaceVals, { limit: 12 }) : null,
        m =
          !c?.region || (l?.region && c.region.id === l.region.id) || !n?.labels
            ? null
            : AtlasLib.regionMapsRank(c.region.id, n.labels, i, P.surfaceVals, { limit: 12 });
      ((r = {
        kind: "hcp",
        streamline: t,
        endA: l,
        endB: c,
        xyz: d ? d.slice() : null,
        bundles: p,
        endRankA: u,
        endRankB: m,
        voxel: null,
        voxelLoading: !!d,
        tms: null,
      }),
        t && Tt(t.pts),
        d && $t(N, d),
        (o = d));
    } else if ("electrode" === e.kind) {
      const t = e.pt,
        l = AtlasLib.nearestVertexMM(t, a.pial),
        d = (l && n?.labels && n.byId.get(n.labels[l.vertex])) || null,
        p = d && n?.labels ? AtlasLib.regionMapsRank(d.id, n.labels, i, P.surfaceVals, { thr: 0.25, minPeak: 0.15, limit: 20 }) : null;
      ((r = {
        kind: "electrode",
        ch: e.ch,
        label: me ? me[e.ch] : `E${e.ch + 1}`,
        xyz: t.slice(),
        cortexPt: l ? l.pt : null,
        cortexDistMM: l ? l.distMM : null,
        region: d,
        regionRank: p,
        bundles: l ? AtlasLib.nearestBundles(l.pt, s, P.fibersOf, 16) : [],
        voxel: null,
        voxelLoading: !!l,
        tms: null,
      }),
        $t(A, t),
        d && kt(d.id),
        (o = l ? l.pt : null),
        (c = !!l));
    }
    r &&
      ((Ne = r),
      (Be = "item"),
      document.body.classList.add("dx-details"),
      wt(),
      Et(),
      jt(),
      P && P.dirty(),
      o &&
        (async function (e) {
          const t = e.map((e) => 2 * Math.round(e / 2)),
            a = t.join(",");
          if (Ie.has(a)) return Ie.get(a);
          const n = "/api/voxel?" + new URLSearchParams({ x: t[0], y: t[1], z: t[2], radius: 6, threshold: 0.25, limit: 25 }),
            i = await ft(n);
          return (Ie.set(a, i), i);
        })(o)
          .then((e) => {
            t === ze && Ne === r && ((r.voxel = e), (r.voxelLoading = !1), jt());
          })
          .catch((e) => {
            t === ze && Ne === r && ((r.voxelError = e.message), (r.voxelLoading = !1), jt());
          }),
      c &&
        o &&
        (De
          ? Promise.resolve(De)
          : je ||
            ((je = Promise.all(["tms/sites.tsv", "tms/studies.tsv"].map((e) => fetch(e).then((e) => (e.ok ? e.text() : null))))
              .then(([e, t]) => {
                if (!e || !t || "undefined" == typeof d3) return null;
                const a = P ? P.surfaceMeta() : null,
                  n = d3.tsvParse(e).map((e) => {
                    const t = [+e.x, +e.y, +e.z],
                      n = a ? AtlasLib.nearestVertexMM(t, a.pial) : null;
                    return { ...e, mni: t, p: n ? n.pt : t };
                  }),
                  i = d3.tsvParse(t).map((e) => ({ ...e, sites: e.sites ? e.sites.split(";") : [] }));
                return ((De = { sites: n, studies: i }), De);
              })
              .catch(() => null)),
            je)
        ).then((e) => {
          e && t === ze && Ne === r && ((r.tms = AtlasLib.nearbyTmsSites(o, e.sites, e.studies, 22)), jt());
        }));
  }
  function Ht(e) {
    t("#decviewseg button").forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.v === e)));
  }
  // "0 to 0.831" for a map that only has positive values, "−4.65 to +5.00" for one with both
  const ends = ([e, t]) =>
    e < 0 && t > 0 ? `${AtlasLib.fmt(e)} to ${AtlasLib.fmt(t)}` : `${e > 0 && e < 1e-3 * t ? "0" : AtlasLib.fmt(e).replace("+", "")} to ${AtlasLib.fmt(t).replace("+", "")}`;
  function At(e) {
    if (!e) return "";
    const t = [];
    if ((e.method && t.push(e.method), e.binary)) t.push(`${(e.nvox || 0).toLocaleString()} voxels in mask`);
    else if (e.range && 2 === e.range.length) {
      const a = e.unit && "Map value" !== e.unit[0] ? ` (${e.unit[0].replace(/^[A-Z](?=[a-z]+ )/, (e) => e.toLowerCase())})` : "",
        n = e.range[0] < 0 && e.range[1] > 0 ? "±" : "";
      t.push(
        `values from ${ends(e.range)}${a}, full color from ${n || (e.range[1] <= 0 ? "−" : "")}${AtlasLib.fmt(e.scale).replace("+", "")} (99.5th percentile)`,
      );
    }
    const a = P && P.fibersOf && P.fibersOf(e.k);
    return (a && t.push(`${a.n.toLocaleString()} of ${a.total.toLocaleString()} streamlines drawn`), t.length ? t.join("; ") + "." : "");
  }
  function Lt(e, t, n = {}) {
    if (!e) return '<div class="decref-card"><p class="decref-muted">Loading its reference…</p></div>';
    const i = AtlasLib.formatAbstract(e.abstract),
      s = (function (e) {
        const t = (e, t) => (e ? `<a href="${a(e)}" target="_blank" rel="noopener">${a(t)}</a>` : a(t));
        if (e.sources && e.sources.length)
          return `<ul class="decref-srcs">${e.sources.map((n) => `<li>${"streamlines" === n.role ? "Streamlines: " : e.sources.length > 1 ? "Map: " : ""}${t(n.url, n.label)}` + (n.detail ? ` · ${n.collection_url ? t(n.collection_url, n.detail) : `<span class="mono">${a(n.detail)}</span>`}` : "") + (n.licence ? ` · <span class="decref-lic">${a(n.licence)}</span>` : "") + "</li>").join("")}</ul>`;
        const n = [];
        return (
          e.nv_url && n.push(`<li>${t(e.nv_url, `Source record ${e.nv_image || ""}`.trim())}</li>`),
          e.collection_url &&
            e.collection_url !== e.nv_url &&
            n.push(`<li>${t(e.collection_url, `Collection ${e.nv_collection || ""}`.trim())}</li>`),
          n.length ? `<ul class="decref-srcs">${n.join("")}</ul>` : ""
        );
      })(e),
      l =
        null != e.nv_image
          ? `<a class="decref-meta" href="${a(vt(e.nv_image))}" target="_blank" rel="noopener">All of this map’s metadata (JSON)</a>`
          : "",
      r = e.peaks
        ? [...(e.peaks.pos || []).map((e, t) => ({ ...e, s: 1, i: t })), ...(e.peaks.neg || []).map((e, t) => ({ ...e, s: -1, i: t }))]
        : [],
      o =
        n.showPeaks && r.length
          ? `\n      <div class="decref-sec">\n        <div class="decref-sechead"><h3>${e.binary ? "Clusters" : "Strongest points"}${gi("peak", "Peak")}</h3></div>\n        <div class="decref-peaklist">${r
              .map((t) => {
                const i = e.binary ? `#${t.i + 1}` : t.s > 0 ? "+" : "−",
                  s = e.binary ? `${t.nvox.toLocaleString()} voxels` : `${AtlasLib.fmt(t.v)}${gt(e)}`;
                return (
                  `<button type="button" class="dec-peakbtn${"peak" === Ne?.kind && Ne.map?.k === e.k && Ne.sign === t.s && Ne.index === t.i ? " sel" : ""}" data-pick-peak="${t.s}:${t.i}" title="See the studies at MNI ${bt(t.xyz)}"><span class="pkdot${t.s < 0 ? " neg" : ""}"></span><span class="decref-reg">${a(peakName(e, t) || "No label: white matter or cerebellum")}</span><span class="mono decref-val">${e.binary ? `${a(i)}, ` : ""}${a(s)}</span><span class="mono decref-xyz">${bt(t.xyz)}</span>` +
                  "</button>"
                );
              })
              .join("")}</div>\n      </div>`
          : "",
      c =
        n.connected && n.connected.regions.length
          ? `\n      <div class="decref-sec">\n        <div class="decref-sechead"><h3>Cortex it connects${gi("coverage", "Region")}</h3><span class="decref-hint">Share of the lines that end there</span></div>\n        <div class="decref-chips">${n.connected.regions
              .slice(0, 10)
              .map(
                (e) =>
                  `<button type="button" class="dec-rchip" data-pick-region="${e.region.id}" title="See the studies in ${a(`${e.region.hemi} ${e.region.name}`)}"><i class="cdot" style="--c:rgb(${e.region.color.join(",")})"></i>${a(`${e.region.hemi} ${e.region.name}`)} <span class="mono">${Math.round(100 * e.share)}%</span></button>`,
              )
              .join(
                "",
              )}${n.connected.subcorticalCount ? `<span class="dec-rchip static">Subcortical / deep <span class="mono">${Math.round(100 * n.connected.subcorticalShare)}%</span></span>` : ""}</div>\n      </div>`
          : "";
    return `\n      <article class="decref-card${e.proprietary ? " prop" : ""}">\n        ${t ? `<p class="decref-lead">${a(t)}</p>` : ""}\n        <h2 class="decref-title">${a(e.title || e.label)}</h2>\n        <div class="decref-kick">\n          ${e.category ? `<span class="decref-cat"><i class="cdot" style="--c:${ht(e.category)}"></i>${a(catName(e.category))}${KIND_WORD[e.category] ? gi(KIND_WORD[e.category], e.category) : ""}</span>` : ""}\n          ${e.group && !n.kind ? `<span>${a(e.group)}</span>` : ""}\n          ${n.kind ? "" : e.disease ? `<span class="decref-pill">${a(e.disease)}</span>` : ""}\n          ${e.proprietary ? '<span class="decref-pill prop">Proprietary</span>' : ""}\n        </div>\n        \n        <p class="decref-cite">${(function (
      e,
    ) {
      const t = AtlasLib.formatCitationParts(e),
        n = [];
      if (t.who) {
        const e = t.year && !t.who.includes(t.year) ? ` (${a(t.year)})` : "";
        n.push(`${a(t.who)}${e}.`);
      } else t.year && n.push(`(${a(t.year)}).`);
      return (
        t.paperTitle && n.push(`${a(t.paperTitle)}.`),
        t.journal && n.push(`<i>${a(t.journal)}</i>.`),
        t.doi && n.push(`<a href="${a(t.doiUrl)}" target="_blank" rel="noopener">doi:${a(t.doi)}</a>`),
        n.join(" ") || '<span class="decref-muted">No bibliographic citation indexed.</span>'
      );
    })(
      e,
    )}</p>\n        \n        ${o}\n        ${c}\n        ${i ? `<details class="decref-fold"><summary>Abstract</summary><div class="decref-abs">${i}</div></details>` : ""}\n        ${s || e.sign || At(e) ? `<details class="decref-fold"><summary>Values, method and source files</summary>${e.sign ? `<p class="decref-sign"><b>What plus and minus mean.</b> ${a(e.sign)}</p>` : ""}${n.kind && e.group ? `<p class="decref-stats">From the group: ${a(e.group)}</p>` : ""}${At(e) ? `<p class="decref-stats">${a(At(e))}</p>` : ""}${s}${l ? `<p>${l}</p>` : ""}</details>` : ""}\n      </article>`;
  }
  const mapName = (e) => (e.short || e.label || e.name || "").replace(/ \((cortex \+ subcortex|cortex|[A-Z][a-z]+ \d{4})\)$/, "");
  // "Siddiqi et al., 2021"
  const shortCite = (e) => {
    const t = AtlasLib.formatCitationParts(e),
      a = (t.who || "").split(",")[0].replace(/ [A-Z]{1,4}$/, "");
    return a ? `${a}${/,| et al/.test(t.who) && !/ et al/.test(a) ? " et al." : ""}${t.year ? `, ${t.year}` : ""}` : t.year || "";
  };
  // the same place in Study, where that view exists
  const studyBtn = (e) => {
    const t = "region" === e.kind || "electrode" === e.kind ? e.region?.key : "";
    return t && window.AtlasStudy && document.body.classList.contains("decimate-only") ? `<button type="button" data-study="${a(t)}">What this region does</button>` : "";
  };
  // What a value on this map stands for, in the map's own two words
  const sideWord = (e, t) => {
    const a = wordsFor(e);
    return (a && (t < 0 ? a.cool : a.low && t > 0 ? "" : a.warm)) || "";
  };
  const pct = (e) => `${Math.min(100, Math.round(100 * Math.abs(e)))}%`;
  const bar = (e, t = "") =>
    `<span class="dec-bar${e < 0 ? " neg" : ""}" title="${pct(e)} of this map’s full color"><i style="width:${pct(e)}"></i><span class="vh">${pct(e)} of full color</span></span><span class="dec-num mono">${pct(e)}${t}</span>`;
  // One map in a list. t is a share of its full color (drawn as a bar) or a plain word.
  function Bt(e, t, n = {}) {
    const s = a(shortCite(e)),
      l = e.id === m.map,
      r = "number" == typeof t,
      o = r ? sideWord(e, t) : "",
      c = a(mapName(e)),
      p = `<span class="dec-sname">${c}</span>${r ? `<span class="dec-smet">${bar(t, n.after ? ` <span class="decref-muted">(${a(n.after)})</span>` : "")}</span>` : t ? `<span class="dec-smet">${t}</span>` : ""}<span class="dec-scite">${[o && `<b>${a(o)}</b>`, s, l && "showing now"].filter(Boolean).join(" · ")}</span>`;
    return `<div class="dec-srow${e.proprietary ? " prop" : ""}">${e.id ? `<button type="button" class="dec-open" data-load-map="${a(e.id)}"${l ? ' aria-current="true"' : ""} title="Show this map">${p}</button>` : `<div class="dec-open">${p}</div>`}${e.hasFibers && null != e.k ? `<button type="button" class="dec-linkbtn" data-pick-bundle="${e.k}" aria-label="About ${c}">Details</button>` : ""}</div>`;
  }
  // The first few, and the rest one press away
  const few = (e, t, n) => {
    const i = e.map(n);
    return `<div class="dec-slist">${i.slice(0, t).join("")}</div>${i.length > t ? `<details class="decref-fold dec-rest"><summary>${i.length - t} more</summary><div class="dec-slist">${i.slice(t).join("")}</div></details>` : ""}`;
  };
  // A section whose heading becomes the thing to press
  const folded = (e) =>
    e
      ? e.replace(/<h3>([^<]*)(<button.*?<\/button>)?<\/h3>/s, (e, t, a) => `${a ? `<p class="decref-muted dec-what">What is this?${a}</p>` : ""}<!--${t}-->`).replace(/^([\s\S]*?)<!--(.*?)-->([\s\S]*)$/, (e, t, a, n) => `<details class="decref-fold"><summary>${a}</summary>${t}${n}</details>`)
      : "";
  function Nt(e, t) {
    if (e.voxelLoading)
      return '<div class="decref-sec"><h3>Maps with signal here</h3><p class="decref-muted">Checking every indexed map…</p></div>';
    if (e.voxelError)
      return `<div class="decref-sec"><h3>Maps with signal here</h3><p class="decref-muted">The lookup didn’t load (${a(e.voxelError)}). Pick the spot again to retry.</p></div>`;
    const n = e.voxel;
    if (!n) return "";
    const i = !window.Atlas || !window.Atlas.showProp || window.Atlas.showProp(),
      s = (n.hits || [])
        .map((e) => {
          const a = t.get(e.id);
          return a
            ? { ...a, strength: e.strength, value: e.value }
            : {
                id: `map:${e.id}`,
                key: e.id,
                nv_image: e.id,
                label: e.name,
                short: e.name,
                title: e.paper_title || e.name,
                disease: Object.keys(e.disorders || {})[0] || Object.keys(e.behaviors || {})[0] || "",
                authors: e.authors,
                year: e.year,
                journal: e.journal,
                paper_title: e.paper_title,
                doi: e.doi,
                sign: "",
                proprietary: !1,
                strength: e.strength,
                value: e.value,
              };
        })
        .filter((e) => i || !e.proprietary),
      l = [...(n.disorders || []), ...(n.behaviors || [])].filter((e) => e.studies_hit > 0).slice(0, 12);
    return `<div class="decref-sec">
        <div class="decref-sechead"><h3>Maps with signal here</h3><span class="decref-hint">Within 6 mm, strongest first. Bars compare this spot with each map’s own strongest areas.</span></div>${
      s.length
        ? few(s.slice(0, 16), 5, (e) => Bt(e, e.strength, { after: AtlasLib.fmt(e.value) }))
        : '<p class="decref-muted">No map in the atlas is strong here.</p>'
    }${l.length ? `<details class="decref-fold"><summary>Count by condition</summary><div class="decref-chips">${l.map((e) => `<span class="dec-rchip static">${a(e.label)} <span class="mono">${e.studies_hit} of ${e.studies}</span></span>`).join("")}</div><p class="decref-muted">Studies with signal here, out of those in the atlas for each condition.</p></details>` : ""}</div>`;
  }
  function zt(e) {
    return e && e.length
      ? `\n      <div class="decref-sec">\n        <div class="decref-sechead"><h3>Clinical bundles nearby${gi("tract", "a white matter tract")}</h3><span class="decref-hint">Closest first</span></div>\n        <div class="dec-slist">${e
          .slice(0, 8)
          .map((e) => Bt(e.map, `${e.distMM.toFixed(1)} mm`, { polarity: 1 }))
          .join("")}</div>\n      </div>`
      : "";
  }
  function Ft(e) {
    return e && e.studies && e.studies.length
      ? `\n      <div class="decref-sec">\n        <div class="decref-sechead">\n          <h3>Magnetic stimulation trials near here${gi("tms", "TMS")}</h3>\n          <span class="decref-hint">Sham-controlled${gi("sham", "sham")} rTMS trials aimed within 22 mm, from the European guidelines (Lefaucheur et al. <a href="https://doi.org/10.1016/j.clinph.2014.05.021" target="_blank" rel="noopener">2014</a>, <a href="https://doi.org/10.1016/j.clinph.2019.11.002" target="_blank" rel="noopener">2020</a>)</span>\n        </div>\n        <div class="decref-chips">${e.indications
          .slice(0, 10)
          .map((e) => `<span class="dec-rchip static">${a(e.disease)} <span class="mono">${e.benefit} of ${e.total} showed benefit</span></span>`)
          .join(
            "",
          )}</div>\n        <details class="decref-fold"><summary>The ${e.studies.length} trials, at ${e.sites
          .map((e) => e.label)
          .slice(0, 3)
          .join(
            "; ",
          )}${e.sites.length > 3 ? "…" : ""}</summary>\n          <div class="tablewrap"><table class="peaks decref-tmstbl">\n            <tr><th>Indication</th><th>Study</th><th>N</th><th>Target</th><th>Outcome</th><th>Result</th></tr>\n            ${e.studies
          .slice(0, 40)
          .map(
            (e) =>
              `<tr><td>${a(e.disease)}</td><td>${a(e.article)}</td><td class="mono">${a(e.n)}</td><td>${a(e.target)}</td><td><span class="tout t-${a(e.outcome)}">${a(e.outcome)}</span></td><td>${a(e.result)}</td></tr>`,
          )
          .join("")}\n          </table></div>\n        </details>\n      </div>`
      : "";
  }
  function It(e = !1) {
    if (C)
      return e
        ? (clearTimeout(Fe), (Fe = 0), void jt())
        : void (
            Fe ||
            (Fe = setTimeout(() => {
              ((Fe = 0),
                (function () {
                  if (!Ne || !P) return;
                  const e = P.surfaceMeta(),
                    t = mt(),
                    a = P.maps(),
                    n = a.filter((e) => e.hasFibers),
                    i = Ne;
                  if ("region" === i.kind)
                    (!i.region && i.vertex >= 0 && t?.labels && (i.region = t.byId.get(t.labels[i.vertex]) || null),
                      i.region &&
                        t?.labels &&
                        ((i.regionRank = AtlasLib.regionMapsRank(i.region.id, t.labels, a, P.surfaceVals, {
                          thr: 0.25,
                          minPeak: 0.15,
                          limit: 25,
                        })),
                        kt(i.region.id)),
                      (i.bundles = AtlasLib.nearestBundles(i.xyz, n, P.fibersOf, 14)));
                  else if ("peak" === i.kind) i.bundles = AtlasLib.nearestBundles(i.xyz, n, P.fibersOf, 14);
                  else if ("bundle" === i.kind && i.map) {
                    const n = P.fibersOf(i.map.k);
                    (n &&
                      t &&
                      (i.connected = AtlasLib.bundleConnectedRegions(
                        n.pos,
                        AtlasLib.fiberEndpoints(null, n.idx),
                        { pial: e.pial, labels: t.labels, byId: t.byId },
                        16,
                      )),
                      (i.sameDisorder = a.filter((e) => e.k !== i.map.k && e.disease && e.disease === i.map.disease)));
                  } else if ("hcp" === i.kind && i.streamline)
                    ((i.endA = Pt(i.streamline.startPt, t, e)),
                      (i.endB = Pt(i.streamline.endPt, t, e)),
                      i.xyz && (i.bundles = AtlasLib.nearestBundles(i.xyz, n, P.fibersOf, 14)),
                      (i.endRankA =
                        i.endA?.region && t?.labels
                          ? AtlasLib.regionMapsRank(i.endA.region.id, t.labels, a, P.surfaceVals, { limit: 12 })
                          : null),
                      (i.endRankB =
                        !i.endB?.region || (i.endA?.region && i.endB.region.id === i.endA.region.id) || !t?.labels
                          ? null
                          : AtlasLib.regionMapsRank(i.endB.region.id, t.labels, a, P.surfaceVals, { limit: 12 })));
                  else if ("electrode" === i.kind && i.cortexPt) {
                    const s = AtlasLib.nearestVertexMM(i.xyz, e.pial);
                    (!i.region && s && t?.labels && (i.region = t.byId.get(t.labels[s.vertex]) || null),
                      i.region &&
                        t?.labels &&
                        ((i.regionRank = AtlasLib.regionMapsRank(i.region.id, t.labels, a, P.surfaceVals, {
                          thr: 0.25,
                          minPeak: 0.15,
                          limit: 20,
                        })),
                        kt(i.region.id)),
                      (i.bundles = AtlasLib.nearestBundles(i.cortexPt, n, P.fibersOf, 16)));
                  }
                })(),
                jt());
            }, 140))
          );
  }
  // Maps keep arriving while someone reads: only touch the page when the text really changed, and keep open sections open.
  function setHTML(a, n) {
    if (a._html === n) return;
    const i = new Set(t("details[open] > summary", a).map((e) => e.textContent.replace(/\d+/g, "#"))),
      s = a.contains(document.activeElement) && document.activeElement !== a ? document.activeElement : null,
      l = s && [...s.attributes].filter((e) => e.name.startsWith("data-")).map((e) => `[${e.name}="${CSS.escape(e.value)}"]`).join("");
    ((a.innerHTML = a._html = n),
      t("details > summary", a).forEach((e) => {
        i.has(e.textContent.replace(/\d+/g, "#")) && (e.parentElement.open = !0);
      }),
      l && e(l, a)?.focus({ preventScroll: !0 }));
  }
  function jt() {
    if (!e("#decrefs") || !C) return;
    const o = P && P.maps ? P.maps() : [],
      n = o.find((e) => e.id === m.map) || null,
      s = e("#decref-tab-item"),
      l = e("#decref-active"),
      r = e("#decref-item");
    t(".dx-tabs [role=tab]").forEach((e) => {
      const t = e.dataset.reftab === Be;
      (e.setAttribute("aria-selected", String(t)), (e.tabIndex = t ? 0 : -1));
    });
    (pill(), (e("#decpanel").hidden = "look" !== Be), s && s.classList.toggle("has-item", !!Ne));
    (l &&
      ((l.hidden = "active" !== Be),
      "active" === Be &&
        setHTML(l, (function (e, t) {
          const n = Lt(t, "", { showPeaks: !0, kind: !0 });
          let i = "";
          const s = e.filter((e) => e.hasFibers),
            l = P ? P.surfaceMeta() : null,
            r = mt();
          if (!m.showTracts) i = "";
          else if (m.tractSrc.startsWith("map:")) {
            const t = +m.tractSrc.slice(4),
              a = e.find((e) => e.k === t) || null,
              n = a ? P.fibersOf(a.k) : null;
            i = Lt(a, "White matter shown", {
              showPeaks: !1,
              connected:
                n && r && l
                  ? AtlasLib.bundleConnectedRegions(
                      n.pos,
                      AtlasLib.fiberEndpoints(null, n.idx),
                      { pial: l.pial, labels: r.labels, byId: r.byId },
                      16,
                    )
                  : null,
            });
          } else {
            const e = (he && he.name) || Ge,
              t = (he && he.licence) || qe,
              n = (he && he.page) || We,
              l =
                "all" === m.tractSrc && s.length
                  ? `\n        <div class="decref-sec">\n          <div class="decref-sechead"><h3>Clinical bundles included (${s.length})</h3><span class="decref-hint">Pick one for its paper and the regions it joins</span></div>\n          <div class="decref-blist">${AtlasLib.decimateMapSections(
                      s,
                    )
                      .tracts.map((e) => {
                        const t = AtlasLib.formatCitationParts(e);
                        return `<div class="dec-brow">\n              <button type="button" class="dec-bpick" data-pick-bundle="${e.k}">\n                <span class="dec-bname">${a(e.optLabel)}</span>\n                <span class="dec-bcite">${a(t.who || e.group || "")}${t.year && !(t.who || "").includes(t.year) ? ` (${a(t.year)})` : ""}${t.journal ? ` · ${a(t.journal)}` : ""}</span>\n              </button>\n              ${t.doi ? `<a class="dec-bdoi mono" href="${a(t.doiUrl)}" target="_blank" rel="noopener">DOI</a>` : ""}\n            </div>`;
                      })
                      .join("")}</div>\n        </div>`
                  : "";
            i = `\n        <article class="decref-card">\n          <div class="decref-kick">\n            <span class="decref-lead">White matter shown</span>\n            <span class="decref-pill">${"all" === m.tractSrc ? "Whole brain and clinical bundles" : "Whole brain"}</span>\n          </div>\n          <h2 class="decref-title">${a(e)}</h2>\n          <p class="decref-cite">${a(Oe)} <i>${a(Ve)}</i>. <a href="https://doi.org/${_e}" target="_blank" rel="noopener">doi:${_e}</a></p>\n          <p class="decref-stats">${he ? `${Math.min(m.connN, he.n).toLocaleString()} of ${he.total.toLocaleString()} streamlines of 25 mm or longer drawn` : "Population-averaged tractogram (842 HCP subjects)"} · ${a(t)}</p>\n          <div class="decref-sec"><h3>Source</h3><ul class="decref-srcs"><li><a href="${a(n)}" target="_blank" rel="noopener">HCP842 80-bundle MNI tractogram (Figshare / DIPY)</a> · <span class="decref-lic">${a(t)}</span></li></ul></div>\n          ${l}\n        </article>`;
          }
          return `<div class="decref-grid">${n}${i}</div>\n      <details class="decref-fold decref-atlas">\n        <summary>Atlases and surfaces behind every map</summary>\n        <ul class="decref-srcs">\n          <li><b>Cortical parcellation (Desikan-Killiany):</b> Desikan et al. (2006). An automated labeling system for subdividing the human cerebral cortex on MRI scans into gyral based regions of interest. <i>NeuroImage</i>. <a href="https://doi.org/10.1016/j.neuroimage.2006.01.021" target="_blank" rel="noopener">doi:10.1016/j.neuroimage.2006.01.021</a></li>\n          <li><b>Cortical surface (fsaverage5):</b> Fischl (2012). FreeSurfer. <i>NeuroImage</i>. <a href="https://doi.org/10.1016/j.neuroimage.2012.01.021" target="_blank" rel="noopener">doi:10.1016/j.neuroimage.2012.01.021</a></li>\n          <li><b>Standard template (MNI152 2009):</b> Fonov et al. (2011). Unbiased average age-appropriate atlases for pediatric studies. <i>NeuroImage</i>. <a href="https://doi.org/10.1016/j.neuroimage.2010.07.033" target="_blank" rel="noopener">doi:10.1016/j.neuroimage.2010.07.033</a></li>\n          <li><b>Peak labels (Harvard-Oxford):</b> Makris et al. (2006) / Frazier et al. (2005) / Desikan et al. (2006) / Goldstein et al. (2007), distributed via FSL.</li>\n          <li><b>Clinical rTMS evidence guidelines:</b> Lefaucheur et al. (2014) <a href="https://doi.org/10.1016/j.clinph.2014.05.021" target="_blank" rel="noopener">doi:10.1016/j.clinph.2014.05.021</a>; Lefaucheur et al. (2020) <a href="https://doi.org/10.1016/j.clinph.2019.11.002" target="_blank" rel="noopener">doi:10.1016/j.clinph.2019.11.002</a></li>\n          <li><b>Network mapping specificity debate:</b> van den Heuvel et al. (2026) <a href="https://doi.org/10.1038/s41593-025-02196-7" target="_blank" rel="noopener">doi:10.1038/s41593-025-02196-7</a>; Siddiqi et al. (2026) <a href="https://doi.org/10.64898/2026.02.24.707529" target="_blank" rel="noopener">doi:10.64898/2026.02.24.707529</a></li>\n        </ul>\n      </details>`;
        })(o, n))),
      r &&
        ((r.hidden = "item" !== Be),
        "item" === Be &&
          setHTML(r, (function (e, t) {
            if (!e)
              return `<div class="decref-empty">
                <h2>Nothing selected yet</h2>
                <p>Click anywhere on the brain, or pick one of the strongest points in About this map. You’ll see:</p>
                <ul>
                  <li><b>On the cortex:</b> the region’s name and the maps strongest there.</li>
                  <li><b>On a dot:</b> a peak of this map, and every indexed map with signal within 6 mm.</li>
                  <li><b>On a pathway:</b> its paper and the regions it joins.</li>
                  <li><b>On a sensor:</b> the cortex underneath it.</li>
                </ul>
              </div>`;
            const n = new Map(t.map((e) => [e.key, e]));
            let i = "",
              s = "",
              l = "",
              r = "",
              o = "",
              say = "";
            if ("peak" === e.kind) {
              const t = e.map,
                c = e.peak,
                d = t?.binary ? `Cluster ${e.index + 1}` : "One of this map’s strongest points",
                p = t?.binary ? `${c.nvox.toLocaleString()} voxels` : `${AtlasLib.fmt(c.v)}${gt(t)} in ${t?.short || "this map"}`;
              ((i = `<span class="decref-pill peak">${a(d)}</span>`),
                (s = peakName(t, c) || (e.region ? `${e.region.hemi} ${e.region.name}` : `Peak at MNI ${bt(e.xyz)}`)),
                (l = `${p} · MNI ${bt(e.xyz)}`),
                t && !t.binary && sideWord(t, c.v) && (say = `${sideWord(t, c.v)}.`),
                e.region && (r += `<button type="button" data-pick-region="${e.region.id}">See the whole region</button>`),
                (o = `${Nt(e, n)}<div class="dec-folds">${folded(zt(e.bundles))}${folded(Ft(e.tms))}</div>`));
            } else if ("region" === e.kind) {
              const t = e.region;
              ((s = t ? `${"L" === t.hemi ? "Left" : "Right"} ${t.name[0].toLowerCase()}${t.name.slice(1)}` : `Cortical point at MNI ${bt(e.xyz)}`));
              const r = e.activeMap && !e.activeMap.binary && !e.activeMap.hasFibers ? e.activeMap : null,
                f = Math.abs(e.activeVal || 0);
              l = `${t ? `${a(t.lobe)} lobe · ` : ""}${r && f >= 0.01 ? `${a(AtlasLib.fmt(e.activeVal * (r.scale || 1)))}${a(gt(r))}, ${pct(f)} of full color · ` : ""}MNI ${bt(e.xyz)}`;
              if (r) {
                const t = sideWord(r, e.activeVal);
                say = f < Math.max(m.mthr, 0.05) ? "Weak or no result on this map." : `${t || (e.activeVal < 0 ? "Below 0" : "Above 0")}. ${f < 0.5 ? "Faint" : f < 0.85 ? "Medium strength" : "Among the strongest areas"} for this map.`;
              }
              const c = t
                  ? '<details class="decref-fold"><summary>Where the region names come from</summary><p class="decref-cite decref-atlasline">Desikan et al. (2006). An automated labeling system for subdividing the human cerebral cortex on MRI scans into gyral based regions of interest. <i>NeuroImage</i>. <a href="https://doi.org/10.1016/j.neuroimage.2006.01.021" target="_blank" rel="noopener">doi:10.1016/j.neuroimage.2006.01.021</a></p></details>'
                  : "",
                d = e.regionRank;
              o =
                (d
                  ? `<div class="decref-sec">
          <div class="decref-sechead"><h3>Maps that stand out here${gi("coverage", "Region")}</h3><span class="decref-hint">Bars compare this region with each map’s own strongest areas.</span></div>${
                      d.maps.length
                        ? few(d.maps.slice(0, 14), 5, (e) => Bt(e.map, e.mean))
                        : '<p class="decref-muted">No map in the atlas is strong inside this region.</p>'
                    }${
                      d.conditions.length
                        ? `<details class="decref-fold"><summary>Strongest map for each condition</summary><div class="decref-chips">${d.conditions
                            .slice(0, 12)
                            .map((e) => `<span class="dec-rchip static">${a(e.condition)}${e.best.map && sideWord(e.best.map, e.best.mean) ? `: ${a(sideWord(e.best.map, e.best.mean).replace(/^[A-Z](?=[a-z])/, (e) => e.toLowerCase()))}` : ""} <span class="mono dec-num">${pct(e.best.mean)}</span></span>`)
                            .join("")}</div></details>`
                        : ""
                    }</div>`
                  : "") +
                `<div class="dec-folds">${folded(Nt(e, n)).replace("<summary>Maps with signal here", "<summary>Maps with signal at this exact point")}${folded(zt(e.bundles))}${folded(Ft(e.tms))}${c}</div>`;
            } else if ("bundle" === e.kind) {
              const t = e.map;
              ((i = '<span class="decref-pill bundle">White-matter bundle</span>'),
                (s = t ? t.label : "White-matter tract bundle"),
                (l = [t?.disease, t?.method, e.xyz ? `Clicked near MNI (${bt(e.xyz)}) mm` : null].filter(Boolean).join(" · ")),
                t &&
                  ((r += `<button type="button" data-isolate-bundle="${t.k}">Show only this bundle</button>`),
                  (r += `<button type="button" data-load-map="${a(t.id)}">Open as the main map</button>`)));
              const c =
                e.sameDisorder && e.sameDisorder.length
                  ? `\n        <div class="decref-sec">\n          <div class="decref-sechead"><h3>Other maps of ${a(t.disease)} (${e.sameDisorder.length})</h3></div>\n          <div class="dec-slist">${e.sameDisorder
                      .slice(0, 12)
                      .map((e) => Bt(e, a(e.category || "")))
                      .join("")}</div>\n        </div>`
                  : "";
              o = Lt(t, "Where this bundle comes from", { showPeaks: !1, connected: e.connected }) + (e.xyz ? Nt(e, n) : "") + c;
            } else if ("hcp" === e.kind) {
              const t = e.streamline;
              ((i = '<span class="decref-pill bundle">White-matter pathway, HCP842</span>'),
                (s = e.endA && e.endB ? `${e.endA.label} ↔ ${e.endB.label}` : "White-matter pathway"),
                (l = [
                  t ? `Streamline #${t.index + 1} · length ${t.lengthMM.toFixed(0)} mm` : "",
                  e.xyz ? `Clicked MNI (${bt(e.xyz)}) mm` : "",
                ]
                  .filter(Boolean)
                  .join(" · ")),
                e.endA?.region && (r += `<button type="button" data-pick-region="${e.endA.region.id}">See ${a(e.endA.label)}</button>`),
                e.endB?.region &&
                  e.endB.region.id !== e.endA?.region?.id &&
                  (r += `<button type="button" data-pick-region="${e.endB.region.id}">See ${a(e.endB.label)}</button>`));
              const c = (e, t) =>
                e?.region && t?.maps?.length
                  ? `\n        <div class="decref-sec">\n          <div class="decref-sechead"><h3>Maps strongest where it ends: ${a(e.label)}</h3><button type="button" class="dec-linkbtn" data-pick-region="${e.region.id}">Whole region</button></div>\n          <div class="dec-slist">${t.maps
                      .slice(0, 6)
                      .map((e) => Bt(e.map, e.mean))
                      .join("")}</div>\n        </div>`
                  : "";
              o =
                `<article class="decref-card"><div class="decref-kick"><span class="decref-lead">Where this pathway comes from</span><span class="decref-pill">${a(qe)}</span></div><p class="decref-cite">${a(Oe)} <i>${a(Ve)}</i>. <a href="https://doi.org/${_e}" target="_blank" rel="noopener">doi:${_e}</a> · <a href="${a(We)}" target="_blank" rel="noopener">Dataset</a></p></article>` +
                zt(e.bundles) +
                c(e.endA, e.endRankA) +
                c(e.endB, e.endRankB) +
                (e.xyz ? Nt(e, n) : "");
            } else if ("electrode" === e.kind) {
              ((i = '<span class="decref-pill">Scalp sensor, no recording loaded</span>'),
                (s = `Sensor ${e.label}${e.region ? `, over ${e.region.hemi} ${e.region.name}` : ""}`),
                (l = `Scalp MNI (${bt(e.xyz)}) mm${e.cortexPt ? ` · ${e.cortexDistMM.toFixed(0)} mm above cortex (${bt(e.cortexPt)})` : ""}`),
                e.region && (r += `<button type="button" data-pick-region="${e.region.id}">See the region underneath</button>`));
              const t = `<p class="decref-cite decref-atlasline">This is a position on a generic 257-channel scalp cap in MNI space. No EEG is loaded. The findings below are for the cortex directly beneath <b>${a(e.label)}</b>.</p>`,
                c = e.regionRank;
              o =
                t +
                (c && c.maps.length
                  ? `\n        <div class="decref-sec">\n          <div class="decref-sechead"><h3>Maps strongest in the cortex underneath: ${a(`${e.region.hemi} ${e.region.name}`)}</h3></div>\n          <div class="dec-slist">${c.maps
                      .slice(0, 10)
                      .map((e) => Bt(e.map, e.mean))
                      .join("")}</div>\n        </div>`
                  : "") +
                (e.cortexPt ? Nt({ ...e, xyz: e.cortexPt }, n) : "") +
                zt(e.bundles) +
                Ft(e.tms);
            }
            return `\n      <div class="decref-itemwrap">\n        <div class="decref-itemhead">\n          <div class="decref-itemtitle">\n            ${i ? `<div class="decref-kick">${i}</div>` : ""}\n            <h2>${a(s)}</h2>\n            ${say ? `<p class="decref-say">${a(say)}</p>` : ""}\n            <p class="decref-stats">${l}${/MNI/.test(l) ? gi("mni", "MNI coordinates") : ""}</p>\n          </div>\n          <div class="seg decref-itemact">\n            ${r}${studyBtn(e)}\n          </div>\n        </div>\n        ${o}\n        <p class="decref-caveat">Overlap between studies is a description, not a significance test or a causal claim. Papers define + and − differently, so read each study’s sign note.</p>\n      </div>`;
          })(Ne, o))));
  }
  const ICONS = {
      prev: "M10 3.5 5.5 8l4.5 4.5",
      next: "M6 3.5 10.5 8 6 12.5",
    },
    ico = (e) => `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${ICONS[e]}"/></svg>`;
  function segmented(e, t, n, i) {
    const s = document.createElement("div");
    return (
      (s.className = "field"),
      (s.dataset.key = t),
      (s.innerHTML =
        `<span class="flabel" id="l-${t}">${e}</span><div class="seg" role="group" aria-labelledby="l-${t}">` +
        n
          .map(([e, t, n, i]) => `<button type="button" data-v="${a(e)}" aria-pressed="false"${n ? ` title="${a(n)}"` : ""}>${i || ""}${t}</button>`)
          .join("") +
        "</div>"),
      s.addEventListener("click", (e) => {
        const t = e.target.closest("button");
        t && i(t.dataset.v);
      }),
      s
    );
  }
  function slider(e, t, n, i, s = "") {
    const l = document.createElement("div");
    return (
      (l.className = "field frange"),
      (l.innerHTML = `<label class="flabel" for="${t}">${e}</label><output id="${t}o" for="${t}"></output><input id="${t}" type="range" min="${n[0]}" max="${n[1]}" step="${n[2]}">${s ? `<p class="fhelp">${s}</p>` : ""}`),
      l.querySelector("input").addEventListener("input", (e) => i(e.target.value)),
      l
    );
  }
  function toggle(e, t, n = "") {
    const i = document.createElement("div");
    return (
      (i.className = "field fswitch"),
      (i.innerHTML = `<button type="button" role="switch" data-switch="${t}" aria-checked="false"><span>${e}</span><i aria-hidden="true"></i></button>${n ? `<p class="fhelp">${n}</p>` : ""}`),
      i.firstElementChild.addEventListener("click", () => Gt(t, !m[t])),
      i
    );
  }
  function group(e, ...t) {
    const n = document.createElement("details");
    return ((n.className = "decsec decref-fold"), (n.innerHTML = `<summary>${e}</summary>`), n.append(...t), n);
  }
  const layerBtn = (e, t, a, n = "") => `<button type="button" data-layer="${e}" aria-pressed="false" title="${n}"><i class="lay lay-${a}" aria-hidden="true"></i>${t}</button>`;
  const PANEL_TOP = () => `
            <section class="decsec decnow">
            <h2>Show</h2>
            <div class="seg" id="declayers">
              ${layerBtn("showBrain", "Map", "map", "The chosen map on the cortex")}${layerBtn("showTracts", "White matter", "tract", "White-matter pathways")}${layerBtn("showEEG", "Sensors", "eeg", "Positions of 257 scalp EEG sensors. No recording is loaded.")}
            </div>
            <div class="seg"><button type="button" id="decsplitbtn" aria-pressed="false" title="Separate the layers so you can see each one">Pull apart</button></div>
            </section>
            <section class="decsec decnow">
            <h2>Turn the brain</h2>
            <div class="seg" id="decviewseg">
              ${[...Object.keys(n).map((e) => [e, i[e]]), ["spin", "Spin"]].map(([e, t]) => `<button type="button" data-v="${e}" aria-pressed="false">${t}</button>`).join("")}
            </div>
            </section>`;
  function buildPanel() {
    const t = e("#decpanel"),
      n = document.createElement("div"),
      i = document.createElement("div"),
      c = document.createElement("p"),
      u = document.createElement("div");
    ((n.className = "field"),
      (n.innerHTML = '<label class="flabel" for="dectractsrc">Pathways shown</label><select id="dectractsrc" class="eselect"></select>'),
      n.querySelector("select").addEventListener("change", (e) => Gt("tractSrc", e.target.value)),
      (i.className = "connkey dechcp"),
      (i.innerHTML =
        '<p class="fhelp">Each pathway is colored by the lobes its ends reach:</p>' +
        KEY),
      (c.className = "fhelp"),
      (c.textContent =
        "257 scalp positions in MNI space, for orientation. No EEG recording is loaded yet, so the sensors carry no signal. Click one to see the cortex under it."),
      (u.className = "field frange"),
      (u.innerHTML = `<label class="flabel" for="decsplit">Distance</label><output id="decsplito" for="decsplit"></output><input id="decsplit" type="range" min="0" max="100" step="1" value="${Math.round(100 * m.split)}">`));
    const p = slider("Pathways drawn", "decconnn", [100, 1500, 50], (e) => Gt("connN", e));
    const top = document.createElement("div");
    ((top.className = "dectop"), (top.innerHTML = PANEL_TOP()));
    (p.classList.add("dechcp"),
      t.replaceChildren(
        top,
        group(
          "Colors and style",
          segmented("Style", "style", s, (e) => Gt("style", e)),
          segmented(
            "Color scale",
            "pal",
            l.map(([e, t, a]) => [e, t, a, `<i class="palsw" style="background:${palCss(+e)}" aria-hidden="true"></i>`]),
            (e) => Gt("pal", e),
          ),
          segmented(
            "Cortex shape",
            "morph",
            [
              ["0", "Folded", "The pial surface, as the cortex sits in the head"],
              ["1", "Inflated", "Folds smoothed out, so the inside of each fold shows"],
            ],
            (e) => Gt("morph", e),
          ),
          slider("Cortex opacity", "decop", [0.25, 1, 0.01], (e) => Gt("opacity", e), "Lower it to see the white matter inside."),
          slider("Map glow", "decglow", [0.2, 2.2, 0.05], (e) => Gt("glow", e)),
          toggle("Peak markers", "showPeaks"),
        ),
        group("White matter settings", n, slider("Brightness", "dectalpha", [0.05, 1, 0.05], (e) => Gt("talpha", e)), p, i),
        group(
          "Pull apart settings",
          u,
          segmented(
            "Direction",
            "splitArr",
            [
              ["vertical", "Stacked"],
              ["horizontal", "Side by side"],
              ["triad", "Diagonal"],
            ],
            (e) => Gt("splitArr", e),
          ),
          slider("Widest gap", "decspan", [110, 280, 5], (e) => Gt("splitSpan", e)),
          toggle("Zoom out to fit", "autoFrame"),
          toggle("Guide lines between layers", "guides"),
          toggle("Make the cortex solid when apart", "autoSolid"),
        ),
        group("About the sensors", c),
      ),
      (Le = ""),
      lt());
  }
  // Pulling apart needs layers to pull: bring in the hidden ones, and put them away again afterwards.
  const LAYERS = ["showBrain", "showTracts", "showEEG"];
  let hiddenBefore = [];
  function peel() {
    "vertical" !== m.splitArr && turnTo("front");
    ((hiddenBefore = LAYERS.filter((e) => !m[e])), hiddenBefore.forEach((e) => (m[e] = !0)), h(), hiddenBefore.includes("showTracts") && ot(), Wt());
  }
  function unpeel() {
    (hiddenBefore.forEach((e) => (m[e] = !1)), (hiddenBefore = []), h(), setTimeout(Wt, d ? 0 : 950));
  }
  function hookPicker() {
    window.Atlas.mapPicker &&
      window.Atlas.mapPicker(
        e("#dxpick"),
        () => +String(v || m.map).split(":")[1],
        (e) => pickMap(e),
      );
  }
  // A selected peak belongs to the map it came from. A region belongs to the brain, so it stays and shows the new map's value.
  let keepSpot = !1;
  function followMap() {
    if (!Ne) return;
    if ("region" === Ne.kind) {
      const e = nowMap();
      ((Ne.activeMap = e), (Ne.activeVal = e && Ne.vertex >= 0 ? P.surfaceVals(e.k)?.[Ne.vertex] || 0 : 0), jt());
    } else "peak" === Ne.kind && !keepSpot && Ct("item" === Be);
    keepSpot = !1;
  }
  function stepMap(e) {
    const t = window.Atlas && window.Atlas.browseOrder ? window.Atlas.browseOrder() : [],
      a = t.indexOf(+String(v || m.map).split(":")[1]);
    t.length && pickMap(t[(a + e + t.length) % t.length]);
  }
  // Bring the evidence panel's top into view after a choice, unless it is already there.
  function toDock(t = !1) {
    const a = e("#decrefs");
    if (!a) return;
    const n = matchMedia("(max-width: 999px)").matches,
      i = n ? e(".dx-stage").offsetHeight : 0,
      s = a.getBoundingClientRect().top - i;
    ((n ? s < -4 || a.getBoundingClientRect().top > innerHeight - 140 : s < 0) &&
      window.scrollTo({ top: scrollY + s - (n ? 0 : 72), behavior: d ? "auto" : "smooth" }),
      t && headFocus());
  }
  // The details stay out of the way until someone asks; whoever leaves them open finds them open next time.
  const isDocked = () => document.body.classList.contains("dx-details");
  // Peaks are marked once the details that explain them are open. On maps with little to see on the cortex they are the map, so they always show.
  const peaksOn = () => m.showPeaks && (isDocked() || deepNow || sparseNow);
  const keep = (e, t) => {
    try {
      t ? localStorage.setItem(e, "1") : localStorage.removeItem(e);
    } catch (e) {}
  };
  function openDock(a, n = !0) {
    a && (Be = a);
    const i = !isDocked();
    (document.body.classList.add("dx-details"), jt(), pill(!1), i && P && (wt(), P.dirty()));
    if (!n) return;
    keep("atlas.details", !0);
    const s = e('.dx-tabs [aria-selected="true"]');
    (s?.focus({ preventScroll: !0 }), toDock());
  }
  function shutDock() {
    const a = "look" === Be ? "look" : "active";
    (Ne && Ct(), (Be = "look" === Be ? "look" : "active"));
    (document.body.classList.remove("dx-details"), keep("atlas.details", !1), P && (wt(), P.dirty()), scrollTo({ top: 0 }));
    e(`.dx-open [data-open="${a}"]`)?.focus({ preventScroll: !0 });
  }
  function numbers(t) {
    const a = e("#dxnumsbtn");
    ((e("#dxnums").hidden = !t), a.setAttribute("aria-expanded", String(t)), (a.textContent = t ? "Hide numbers" : "Show numbers"), keep("atlas.numbers", t));
    document.body.classList.toggle("dx-numbers", t);
    P && (wt(), P.dirty());
  }
  // One plain sentence and two color words for each map
  let plain = null;
  fetch("data/plain.json")
    .then((e) => (e.ok ? e.json() : Promise.reject(new Error("plain.json: HTTP " + e.status))))
    .then((e) => ((plain = e.maps), C && _t()))
    .catch((e) => console.warn(e));
  const wordsFor = (e) => (plain && e && plain[String(e.id).split(":")[1]]) || null;
  const gi = (e, t) => (window.Glossary ? window.Glossary.button(e, t) : "");
  const UNIT_WORD = {
    "t-statistic": "t",
    "z-score": "z",
    "ALE z-score": "ale",
    "ALE statistic": "ale",
    "Correlation with outcome, R": "r",
    "Partial correlation, r": "r",
    "Effect size, Cohen’s d": "d",
    "Pattern weight": "weight",
    Probability: "prob",
    "Component score": "pc",
    "Streamline density": "density",
    "Map value": "value",
    Bundles: "tract",
    "Inside the mask": "mask",
    "Streamline weight": "streamline",
    "Streamline density rank": "density",
  };
  const KIND_WORD = {
    "Lesion network maps": "lnm",
    "Sweet spots": "sweetspot",
    "Stimulation targets": "target",
    "Tracts / dysfunctomes": "dysfunctome",
    "Meta-analyses": "meta",
    "Brain signatures": "signature",
  };
  const catName = (e) => ({ "Tracts / dysfunctomes": "White matter pathways", "Meta-analyses": "Combined studies" })[e] || e;
  const KIND_NAME = { lnm: "Lesion network map", target: "Stimulation target", sweetspot: "Sweet spot", tract: "White matter pathway", dysfunctome: "White matter pathway", meta: "Combined studies", enigma: "Patients compared with others", signature: "Brain signature", neurosynth: "Neurosynth map" };
  // The peak names come from an atlas that has no subthalamic nucleus, which is where these maps were made (DBS sweet spots and Parkinson's electrodes)
  const STN_MAPS = /^map:(9000009|9000010|9000011|9000012|9000074)$/;
  const peakName = (e, t) => (STN_MAPS.test(e?.id || "") && Math.hypot(Math.abs(t.xyz[0]) - 11.5, t.xyz[1] + 13.5, t.xyz[2] + 7.5) < 7 ? `${t.xyz[0] < 0 ? "Left" : "Right"}, near the subthalamic nucleus` : t.label);

  function headFocus() {
    const t = e(`#decref-${"item" === Be ? "item" : "active"} h2`);
    t && ((t.tabIndex = -1), t.focus({ preventScroll: !0 }));
  }
  function pill(t = !0) {
    const a = e(".t-tabs-pill"),
      n = e('.dx-tabs [aria-selected="true"]');
    a &&
      n &&
      (t || (a.style.transition = "none"),
      (a.style.transform = `translateX(${n.offsetLeft}px)`),
      (a.style.width = `${n.offsetWidth}px`),
      t || (a.offsetWidth, (a.style.transition = "")));
  }

  // ---------- color legend: the same ramps as the cortex shader, on the map's own numbers
  const RAMP = [
      [
        [[0.58, 0.04, 0.07], [0.99, 0.36, 0.08], [1, 0.94, 0.56]],
        [[0.05, 0.14, 0.58], [0.14, 0.52, 0.99], [0.64, 0.95, 1]],
      ],
      [
        [[0.55, 0.05, 0.48], [0.98, 0.3, 0.36], [1, 0.92, 0.38]],
        [[0.03, 0.32, 0.42], [0.08, 0.78, 0.68], [0.62, 1, 0.88]],
      ],
      [
        [[0.32, 0.06, 0.54], [0.96, 0.34, 0.14], [1, 0.96, 0.72]],
        [[0.08, 0.12, 0.44], [0.18, 0.64, 0.94], [0.8, 0.96, 1]],
      ],
    ],
    mix = (e, t, a) => e.map((e, n) => e + (t[n] - e) * a),
    ramp3 = (e, t) => ((t = Math.min(1, Math.max(0, t))), t < 0.5 ? mix(e[0], e[1], 2 * t) : mix(e[1], e[2], 2 * t - 1)),
    rgb = (e) => `rgb(${e.map((e) => Math.round(255 * Math.min(1, Math.max(0, e)))).join(" ")})`,
    palCss = (e) => {
      const [t, a] = RAMP[e];
      return `linear-gradient(90deg, ${[...a].reverse().map(rgb).join(", ")}, ${t.map(rgb).join(", ")})`;
    };
  function ironAt(e) {
    // the Thermal style's camera palette, for a point on flat, half-lit cortex
    const t = (e, t, a) => ((e = Math.min(1, Math.max(0, (e - t) / (a - t)))), e * e * (3 - 2 * e));
    let a = mix([0.02, 0.01, 0.08], [0.26, 0.04, 0.52], t(e, 0, 0.25));
    return (
      (a = mix(a, [0.86, 0.12, 0.46], t(e, 0.2, 0.46))),
      (a = mix(a, [1, 0.5, 0.06], t(e, 0.42, 0.72))),
      (a = mix(a, [1, 0.93, 0.3], t(e, 0.68, 0.92))),
      mix(a, [1, 1, 1], t(e, 0.9, 1))
    );
  }
  function legend(t) {
    const n = e("#dxlegend");
    if (!n) return;
    const i = t && t.range ? t : null,
      s = e("#dxlg"),
      l = s.getContext("2d"),
      r = s.width,
      o = s.height,
      c = (e) => {
        for (let t = 0; t < r; t++) ((l.fillStyle = rgb(e((t + 0.5) / r))), l.fillRect(t, 0, 1, o));
      },
      p = (t, n, i, l = !0) => {
        ((e("#dxlgname").textContent = t),
          (e("#dxlgi").innerHTML = UNIT_WORD[t] ? gi(UNIT_WORD[t], t) : ""),
          (e("#dxlgticks").innerHTML = n.map((e) => `<span>${a(e)}</span>`).join("")),
          s.setAttribute("aria-label", i),
          (e("#dxcut").hidden = !l),
          e("#dxlegend").classList.toggle("no-nums", !l),
          setHTML(e("#dxscalei"), l ? gi("scale", "Color scale") : gi(UNIT_WORD[t] || "scale", t)));
      };
    if (((n.hidden = !i || !m.showBrain), !i)) return;
    const W = wordsFor(t),
      ends = (t, n, i = "") => {
        e("#dxlgwords").innerHTML = [t, i, n].map((e) => `<span>${a(e)}</span>`).join("");
      };
    // one reconstruction uses the color for which bundle a streamline belongs to, not for a weight
    const parts = t.hasFibers && /Colors separate the parts/.test(t.sign) ? [...t.sign.matchAll(/(?:Parts: |; )([^:;(]+?)(?: \([^)]*\))?: \d+ streamlines/g)].map((e) => e[1]) : [];
    n.classList.toggle("is-parts", parts.length > 1);
    if (parts.length > 1) {
      const t = parts.map((e, t) => [e, rgb(mix([0.86, 0.34, 0.16], [1, 0.85, 0.44], t / (parts.length - 1)))]);
      p("Bundles", [], `Colors separate the bundles: ${parts.join(", ")}`, !1);
      e("#dxlgwords").innerHTML = t.map(([e, t]) => `<span><i class="cdot" style="--c:${t}"></i>${a(e)}</span>`).join("");
      return;
    }
    if (t.hasFibers) {
      c((e) => mix([0.86, 0.34, 0.16], [1, 0.85, 0.44], e));
      const e = /no weight per streamline/.test(t.sign) ? "density rank" : "weight";
      ends(W?.low || "Weaker", W?.warm || "Stronger");
      return void p(`Streamline ${e}`, ["Lower", "Higher"], `Streamlines run from dark orange, lower ${e}, to pale gold, higher ${e}`, !1);
    }
    if (t.binary) {
      c(() => ramp3(RAMP[m.pal][0], 1));
      ends(W?.warm || "Inside the marked area", "");
      return void p("Inside the mask", ["This map has no strength values"], "One color marks cortex inside the mask", !1);
    }
    ends(t.range[0] < 0 ? W?.cool || "Below 0" : "Weak or no data", t.range[1] > 0 ? W?.warm || "Above 0" : "Weak or no data", t.range[0] < 0 && t.range[1] > 0 ? "Weak or no data" : "");
    const u = AtlasLib.fmt(t.scale).replace("+", ""),
      f = gt(t),
      v = t.range[0] < 0,
      h = t.range[1] > 0,
      lo = t.range[0] < -1.005 * t.scale ? "≤ " : "",
      hi = t.range[1] > 1.005 * t.scale ? "≥ " : "",
      g = (e) => (v && h ? 2 * e - 1 : v ? e - 1 : e),
      b = "thermal" === m.style;
    (c((e) => {
      const t = g(e),
        a = Math.abs(t);
      if (b) return ironAt(0.48 + 0.52 * t * (a >= m.mthr ? 1 : 0.35));
      if (a < m.mthr) return [0.22, 0.205, 0.27];
      const n = (a - m.mthr) / Math.max(1 - m.mthr, 0.001);
      return ramp3(RAMP[m.pal][t < 0 ? 1 : 0], "toon" === m.style ? 0.18 + 0.82 * (Math.floor(4 * n + 0.5) / 4) : n);
    }),
      p(
        t.unit ? t.unit[0] : "Map value",
        // values past the end of the scale keep its last color, so say so there
        v && h ? [`${lo}−${u}`, "0", `${hi}+${u}`] : v ? [`${lo}−${u}`, "0"] : ["0", `${hi}${u}`],
        `${W ? `Cool colors: ${W.cool || "none"}. Warm colors: ${W.warm || "none"}. ` : ""}Color scale from ${v ? `minus ${u}` : "0"} to ${h ? `plus ${u}` : "0"}${f}. Values weaker than ${Math.round(100 * m.mthr)} percent of that are not colored.`,
      ),
      (e("#dxthro").textContent = m.mthr < 0.005 ? "nothing hidden" : `${v && h ? "±" : v ? "−" : ""}${AtlasLib.fmt(m.mthr * t.scale).replace("+", "")}`));
  }
  const KEY =
    AtlasLib.CONN_LOBES.map((e) => `<span><i class="cdot" style="--c:${e.hex}"></i>${a(e.key)}</span>`).join("") +
    '<span class="kb"><i class="cdot" style="--c:#f3ead2"></i>Clinical bundles</span>';
  function key() {
    t(".dx-key").forEach((e) => {
      const t = m.tractSrc.startsWith("map:");
      ((e.hidden = !m.showTracts),
        setHTML(e, t ? "White matter: one bundle, colored as on its own map" : `<b>Lines are colored by where they end, not by what this map found</b>${KEY}`),
        e.classList.toggle("no-kb", "hcp842" === m.tractSrc));
    });
  }
  // "12 of 84" between the arrows
  function place() {
    const t = window.Atlas?.browseOrder?.() || [],
      a = t.indexOf(+String(v || m.map).split(":")[1]),
      n = e("#dxplace");
    n && ((n.hidden = a < 0), (n.textContent = `${a + 1} of ${t.length}`));
  }
  // Deep maps leave the cortex blank; say so instead of showing an empty brain. The same box reports a map that did not download.
  let glassFor = "";
  let deepNow = !1,
    sparseNow = !1;
  const HINT = "Drag to turn. Tap a spot to see what was found there.";
  function notice(t) {
    const a = e("#dxnotice");
    if (!a) return;
    const n = e("p", a),
      i = e("#dxglass"),
      hint = (t) => {
        const a = e("#dxhint");
        a.textContent !== t && (a.textContent = t);
      },
      s = (e, t) => {
        (n.textContent !== e && (n.textContent = e), (i.hidden = !t), t && (i.textContent = t), (a.hidden = !1));
      };
    deepNow = sparseNow = !1;
    if (failed) {
      const e = window.Atlas.curated?.()?.meta?.[+failed.split(":")[1]];
      return s(`${e?.short || "That map"} didn’t load. Check your connection.`, "Try again");
    }
    if (!m.showBrain && !m.showTracts && !m.showEEG) return s("Every layer is off. Turn on Map, White matter or Sensors.", "");
    const l = t && !t.hasFibers && P && P.surfaceVals && P.surfaceVals(t.k),
      r = l ? l.reduce((e, a) => e + (Math.abs(a) >= (t.binary ? 0.5 : Math.max(m.mthr, 0.01))), 0) : 0;
    if (!l || !m.showBrain || r >= 0.004 * l.length || !G) {
      const e = l && m.showBrain && !t.binary && Y.length > 0 && l.reduce((e, t) => e + (Math.abs(t) >= u.mthr), 0) < 0.03 * l.length;
      return ((sparseNow = !!e), hint(e ? "Only a few small areas stand out. Rings mark the strongest points." : HINT), void (a.hidden = !0));
    }
    if (!r && m.mthr > u.mthr + 0.005 && l.some((e) => Math.abs(e) > 0.05)) return s("Nothing on the cortex is stronger than the cutoff. Lower it to see fainter values.", "");
    deepNow = !0;
    const o = "glass" === m.style || m.showTracts;
    // Open the cortex up at once. Whoever closes it again is left alone until the next map.
    if (!o && glassFor !== m.map) {
      glassFor = m.map;
      return void setTimeout(() => m.map === glassFor && !solidStyle && "glass" !== m.style && ((solidStyle = m.style), Gt("style", "glass", !0)));
    }
    glassFor = m.map;
    if (!o) return s(`This signal sits deep, under the cortex.${Y.length ? " The rings mark its strongest points." : ""}`, "See through");
    a.hidden = !0;
    hint(`These spots lie deep, so the surface is see-through.${Y.length ? " Dots mark the strongest ones." : ""}`);
  }

  // The sensor cap is wider than the brain, so the camera stands closer when the cap is hidden.
  const fitK = () => (m.showEEG ? 1.36 : 0.9);
  let camMove = null,
    frame = null;
  // Turn (and dolly) the camera along the sphere around the brain instead of cutting to the new view.
  function flyTo(e, t = 620) {
    if (!E || !$) return;
    const a = E.position.clone().sub($.target),
      n = (e) => ({ r: e.length(), th: Math.atan2(e.y, e.x), ph: Math.acos(Math.max(-1, Math.min(1, e.z / e.length()))) }),
      i = n(a),
      s = { ...i, ...e };
    ((s.th = i.th + (((s.th - i.th + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI),
      (camMove = { from: i, to: s, tg0: $.target.clone(), tg1: e.recentre ? R.clone() : $.target.clone(), t0: performance.now(), dur: d ? 1 : t }),
      P && P.dirty());
  }
  function camStep(e) {
    if (!camMove) return !1;
    const t = Math.min(1, Math.max(0, (e - camMove.t0) / camMove.dur)),
      a = AtlasLib.decimateEase(t),
      { from: n, to: i } = camMove,
      s = (e) => n[e] + (i[e] - n[e]) * a,
      l = s("r"),
      r = Math.min(Math.PI - 0.01, Math.max(0.01, s("ph"))),
      o = s("th");
    return (
      $.target.copy(camMove.tg0).lerp(camMove.tg1, a),
      E.position.set(l * Math.sin(r) * Math.cos(o), l * Math.sin(r) * Math.sin(o), l * Math.cos(r)).add($.target),
      t >= 1 && (camMove = null),
      !0
    );
  }
  function turnTo(e) {
    if (!$) return;
    if ("spin" === e) return ((camMove = null), ($.autoRotate = !$.autoRotate && !d), Ht($.autoRotate ? "spin" : ""), void P.dirty());
    $.autoRotate = !1;
    const [t, a, i] = n[e],
      s = Math.hypot(t, a, i);
    (flyTo({ th: Math.atan2(a, t), ph: Math.acos(i / s), recentre: !0 }), Ht(e));
  }
  function stageKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || !$) return;
    const t = E.position.clone().sub($.target),
      a = t.length(),
      n = Math.atan2(t.y, t.x),
      i = Math.acos(t.z / a),
      s = {
        ArrowLeft: { th: n - 0.35 },
        ArrowRight: { th: n + 0.35 },
        ArrowUp: { ph: Math.max(0.02, i - 0.3) },
        ArrowDown: { ph: Math.min(Math.PI - 0.02, i + 0.3) },
        "+": { r: Math.max($.minDistance, a * 0.85) },
        "=": { r: Math.max($.minDistance, a * 0.85) },
        "-": { r: Math.min($.maxDistance, a / 0.85) },
      }[e.key];
    s && (e.preventDefault(), touched(), ($.autoRotate = !1), Ht(""), flyTo(s, 220));
  }
  let met = !1;
  function touched() {
    met = !0;
    e("#dxhint")?.classList.add("is-gone");
  }
  // Fade the cortex to another style, and between folded and inflated
  function restyle(style, morph) {
          if (!V) return;
          const e = { ...Ue(style), uMorph: morph },
            t = Object.keys(e).filter((t) => Math.abs(V[t].value - e[t]) > 1e-4);
          if (t.length) {
            if (d)
              return (
                t.forEach((t) => {
                  V[t].value = e[t];
                }),
                (Te = null),
                nt(),
                et(!0),
                tt(),
                void (P && P.dirty())
              );
            ((Te = { keys: t, from: Object.fromEntries(t.map((e) => [e, V[e].value])), to: e, t0: performance.now(), dur: 650 }),
              P && P.dirty());
          } else nt();
  }
  function Gt(e, t, n = !1) {
    "style" !== e || n || (solidStyle = "");
    if ("map" === e && solidStyle) {
      const e = solidStyle;
      ((solidStyle = ""), Gt("style", e));
    }
    if ("pal" === e || "morph" === e) m[e] = +t;
    else if ("mthr" === e || "opacity" === e || "glow" === e || "splitSpan" === e || "connN" === e) m[e] = +t;
    else {
      if ("talpha" === e) return ((m.talpha = +t), (g.value = m.talpha), h(), Vt(), void (P && P.dirty()));
      if ("esize" === e) return ((m.esize = +(2 ** +t).toFixed(3)), h(), Vt(), void Qe());
      ["showEEG", "showBrain", "showTracts", "showPeaks", "autoFrame", "guides", "autoSolid"].includes(e) ? (m[e] = !!t) : (m[e] = t);
    }
    ("map" === e && ((f = !0), (v = "")),
      h(),
      "map" === e && (at(), followMap()),
      ("style" !== e && "morph" !== e) ||
restyle(m.style, m.morph),
      ("mthr" !== e && "opacity" !== e && "glow" !== e && "pal" !== e && "autoSolid" !== e) || nt(),
      "tractSrc" === e && ot(),
      "connN" === e && (ct(), It(!1)),
      ("splitArr" !== e && "splitSpan" !== e && "guides" !== e) || dt(!1),
      "splitArr" === e && ke > 0.5 && turnTo("vertical" === t ? "front34" : "front"),
      ["showEEG", "showBrain", "showTracts", "showPeaks", "elec"].includes(e) && wt(),
      "showTracts" === e && (t && ot(), It(!0)),
      "showEEG" === e && frame && frame(),
      "showEEG" === e && E && flyTo({ r: E.position.distanceTo($.target) * (t ? 1.36 / 0.9 : 0.9 / 1.36) }, 480),
      Wt());
  }
  function Ot() {
    C = !0;
    const n0 = e(".dx-dither"); // the brain that turns while the maps load moves over with its picture intact
    ((e("#decimate").innerHTML = `
      <div class="dx-main">
        <header class="dx-head" id="dxhead">
          <h1 id="dxtitle">Loading the map…</h1>
          <p class="dx-sub" id="dxsub"></p>
          <p class="dx-who" id="dxwho"></p>
          <div class="dx-pickrow">
            <button type="button" class="iconbtn" id="dxprev" aria-label="Previous map" title="Previous map">${ico("prev")}</button>
            <details class="dropdown mappick dx-pick" id="dxpick"><summary>Change map</summary>
              <div class="menu pickmenu">
                <div class="pickbar">
                  <div class="pickrow"><input type="search" class="pickq" placeholder="Search maps: condition, group, method…" autocomplete="off" aria-label="Search maps"><button type="button" class="iconbtn pickclose" aria-label="Close the map list"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg></button></div>
                  <div class="pickcats" role="group" aria-label="Kind of map"></div>
                </div>
                <div class="picklist"></div>
              </div>
            </details>
            <button type="button" class="iconbtn" id="dxnext" aria-label="Next map" title="Next map">${ico("next")}</button>
          </div>
        </header>
        <div class="dx-over" id="dxover">
          <div class="dx-legend">
          <div id="dxlegend" hidden>
            <canvas id="dxlg" width="520" height="14" role="img"></canvas>
            <span id="dxscalei">${gi("scale", "Color scale")}</span>
            <div class="dx-lgwords" id="dxlgwords"></div>
            <div class="dx-lgmore"><button type="button" id="dxnumsbtn" aria-expanded="false" aria-controls="dxnums">Show numbers</button></div>
            <div class="dx-nums" id="dxnums" hidden>
              <div class="dx-lghead"><span id="dxlgname"></span><span id="dxlgi"></span></div>
              <div class="dx-lgticks" id="dxlgticks"></div>
              <div class="dx-cut" id="dxcut">
                <span><label for="dxthr">Hide weaker than</label>${gi("cutoff", "Cutoff")}</span>
                <output id="dxthro" for="dxthr"></output>
                <input id="dxthr" type="range" min="0" max="0.95" step="0.01">
              </div>
            </div>
          </div>
          </div>
          <p class="dx-key" hidden></p>
          <div class="dx-notice" id="dxnotice" role="status" hidden><p></p><button type="button" id="dxglass">See through the cortex</button></div>
          <p class="dx-hint is-gone" id="dxhint">${HINT}</p>
        </div>
        <div class="dx-stage">
          <div class="decview" id="decview" tabindex="0" role="application" aria-label="3D brain. Arrow keys turn it, plus and minus zoom. The same findings are listed in About this map.">
            
          </div>
        </div>
        <div class="dx-bar">
          <p class="dx-key" hidden></p>
          <div class="dx-open">
            <button type="button" data-open="active" aria-controls="decrefs">About this map</button>
            <button type="button" data-open="look" aria-controls="decrefs">View options</button>
          </div>
        </div>
      </div>
      <section class="dx-dock" id="decrefs" aria-label="Details">
        <div class="dx-dockhead"><div class="t-tabs dx-tabs" role="tablist" aria-label="About this map, the selected spot and view options">
          <span class="t-tabs-pill" aria-hidden="true"></span>
          <button type="button" class="t-tab" role="tab" id="decref-tab-active" data-reftab="active" aria-controls="decref-active" aria-selected="true">About this map</button>
          <button type="button" class="t-tab" role="tab" id="decref-tab-item" data-reftab="item" aria-controls="decref-item" aria-selected="false">Selected spot</button>
          <button type="button" class="t-tab" role="tab" id="decref-tab-look" data-reftab="look" aria-controls="decpanel" aria-selected="false">View options</button>
        </div>
          <button type="button" class="iconbtn dx-shut" id="dxshut" aria-label="Close this panel" title="Close this panel"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg></button>
        </div>
        <p class="dx-loading" id="dxloading" hidden><span></span><progress max="1" value="0"></progress></p>
        <div id="decref-active" role="tabpanel" aria-labelledby="decref-tab-active" tabindex="0"></div>
        <div id="decref-item" role="tabpanel" aria-labelledby="decref-tab-item" tabindex="0" hidden></div>
        <div id="decpanel" class="decpanel" role="tabpanel" aria-labelledby="decref-tab-look" hidden></div>
      </section>`),
      n0 && e("#dxover").prepend(n0),
      buildPanel(),
      e("#dxthr").addEventListener("input", (e) => Gt("mthr", e.target.value)),
      e("#dxglass").addEventListener("click", () => {
        if (failed) return pickMap(+failed.split(":")[1]);
        const t = solidStyle || "glass";
        ((solidStyle = solidStyle ? "" : m.style), Gt("style", t, !0));
      }),
      e("#dxprev").addEventListener("click", () => stepMap(-1)),
      e("#dxnext").addEventListener("click", () => stepMap(1)),
      window.Atlas && window.Atlas.mapPicker
        ? hookPicker()
        : document.addEventListener("atlas:ready", hookPicker, { once: !0 }),
      e(".dx-tabs").addEventListener("keydown", (a) => {
        const n = { ArrowRight: 1, ArrowLeft: -1 }[a.key];
        if (!n) return;
        a.preventDefault();
        const i = [...e(".dx-tabs").querySelectorAll("[role=tab]")],
          s = i[(i.findIndex((e) => e.dataset.reftab === Be) + n + i.length) % i.length];
        ((Be = s.dataset.reftab), jt(), s.focus());
      }),
      new ResizeObserver(() => pill(!1)).observe(e(".dx-tabs")),
      (() => {
        try {
          localStorage.getItem("atlas.numbers") && numbers(!0);
        } catch (e) {}
      })(),
      e(".dx-open").addEventListener("click", (e) => e.target.closest("[data-open]") && openDock(e.target.closest("[data-open]").dataset.open)),
      e("#dxwho").addEventListener("click", (e) => e.target.closest("[data-open]") && openDock("active")),
      e("#decrefs").addEventListener("keydown", (e) => "Escape" === e.key && !e.defaultPrevented && matchMedia("(min-width: 1000px)").matches && shutDock()),
      e("#dxshut").addEventListener("click", () => shutDock()),
      e("#dxnumsbtn").addEventListener("click", () => numbers(e("#dxnums").hidden)),
      e("#decsplitbtn").addEventListener("click", () => {
        (($e = !1),
          ke > 0.5 ? unpeel() : peel(),
          (function (e) {
            if (((ke = Math.min(1, Math.max(0, e))), (m.split = ke), h(), ut(!1), d)) return ((Me = ke), (Ee = null), void dt(!1));
            ((Ee = { from: Me, to: ke, t0: performance.now(), dur: 1050 }), P && P.dirty());
          })(ke > 0.5 ? 0 : 1));
      }));
    const t = e("#decsplit"),
      r = () => {
        $e && (($e = !1), h(), ut(!1));
      };
    (t.addEventListener("pointerdown", () => {
      $e = !0;
    }),
      t.addEventListener("pointerup", r),
      t.addEventListener("pointercancel", r),
      t.addEventListener("blur", r),
      t.addEventListener("input", (e) => {
        ((Ee = null), (Me = ke = +e.target.value / 100), (m.split = Me), dt(!1, !0));
      }),
      t.addEventListener("change", () => {
        (($e = !1), h(), ut(!1));
      }),
      e("#declayers").addEventListener("click", (e) => {
        const t = e.target.closest("button[data-layer]");
        t && Gt(t.dataset.layer, !m[t.dataset.layer]);
      }),
      e("#decviewseg").addEventListener("click", (e) => {
        const t = e.target.closest("button[data-v]");
        t && (touched(), turnTo(t.dataset.v));
      }),
      e("#decrefs").addEventListener("click", (e) => {
        const t = e.target.closest("[data-reftab]");
        if (t) return ((Be = t.dataset.reftab), void jt());
        // everything below was pressed in a list: keep the list's own scroll position honest and bring the answer to the top
        const c = e.target.closest("[data-pick-peak], [data-pick-bundle], [data-pick-region], [data-load-map]");
        c && setTimeout(() => toDock(!0));
        const a = e.target.closest("[data-pick-peak]");
        if (a) {
          const [e, t] = a.dataset.pickPeak.split(":").map(Number);
          return void (function (e, t) {
            const a = Y.find((a) => a.userData.sign === e && a.userData.index === t);
            if (a) return void Rt({ kind: "peak", data: a.userData });
            const n = P && P.maps ? P.maps().find((e) => e.id === m.map) : null,
              i = n?.peaks?.[e > 0 ? "pos" : "neg"]?.[t];
            if (!n || !i) return;
            const s = P.surfaceMeta(),
              l = n.hasFibers || n.isDeep ? null : AtlasLib.nearestVertexMM(i.xyz, s.pial);
            Rt({
              kind: "peak",
              data: {
                peak: i,
                sign: e,
                index: t,
                mapId: n.id,
                mapK: n.k,
                vertex: l && l.distMM <= 12 ? l.vertex : -1,
                pialPt: l && l.distMM <= 12 ? l.pt : i.xyz.slice(),
                inflPt: l && l.distMM <= 12 ? [s.infl[3 * l.vertex], s.infl[3 * l.vertex + 1], s.infl[3 * l.vertex + 2]] : null,
              },
            });
          })(e, t);
        }
        const n = e.target.closest("[data-pick-bundle]");
        if (n)
          return void Rt({
            kind: "bundle",
            mapK: (i = +n.dataset.pickBundle),
            layer: ye && P?.maps().find((e) => e.id === m.map)?.k === i ? "brain" : "tracts",
            localPt: null,
          });
        var i;
        const s = e.target.closest("[data-pick-region]");
        if (s)
          return void (function (e) {
            const t = mt();
            if (!(P && t && t.labels && e)) return;
            const a = P.surfaceMeta(),
              n = [];
            for (let a = 0; a < t.labels.length; a++) t.labels[a] === e && n.push(a);
            if (!n.length) return;
            let i = 0,
              s = 0,
              l = 0;
            for (const e of n) ((i += a.pial[3 * e]), (s += a.pial[3 * e + 1]), (l += a.pial[3 * e + 2]));
            ((i /= n.length), (s /= n.length), (l /= n.length));
            let r = n[0],
              o = 1 / 0;
            for (const e of n) {
              const t = a.pial[3 * e] - i,
                n = a.pial[3 * e + 1] - s,
                c = a.pial[3 * e + 2] - l,
                d = t * t + n * n + c * c;
              d < o && ((o = d), (r = e));
            }
            Rt({
              kind: "region",
              vertex: r,
              regionId: e,
              pialPt: [a.pial[3 * r], a.pial[3 * r + 1], a.pial[3 * r + 2]],
              inflPt: [a.infl[3 * r], a.infl[3 * r + 1], a.infl[3 * r + 2]],
              val: j ? j[r] : 0,
            });
          })(+s.dataset.pickRegion);
        const l = e.target.closest("[data-load-map]");
        if (l) return ((Be = "active"), (keepSpot = !0), (failed = ""), void Gt("map", l.dataset.loadMap));
        const r = e.target.closest("[data-isolate-bundle]");
        r && Gt("tractSrc", `map:${r.dataset.isolateBundle}`);
      }),
      jt());
  }
  function Vt() {
    (t("#decimate .field[data-key]").forEach((e) => {
      const a = e.dataset.key,
        n = String(m[a]);
      t("button", e).forEach((e) => e.setAttribute("aria-pressed", String(e.dataset.v === n)));
    }),
      t("#decimate [data-switch]").forEach((e) => e.setAttribute("aria-checked", String(!!m[e.dataset.switch]))),
      t("#declayers button[data-layer]").forEach((e) => e.setAttribute("aria-pressed", String(!!m[e.dataset.layer]))));
    const a = (t, a, n) => {
      const i = e(t);
      i && (i.value = String(a));
      const s = e(t + "o");
      s && (s.textContent = n);
    };
    (e("#dxthr") && document.activeElement !== e("#dxthr") && (e("#dxthr").value = String(m.mthr)),
      a("#decop", m.opacity, `${Math.round(100 * m.opacity)}%`),
      a("#decglow", m.glow, `${Math.round(100 * m.glow)}%`),
      a("#dectalpha", m.talpha, `${Math.round(100 * m.talpha)}%`),
      a("#decconnn", m.connN, String(m.connN)),
      a("#decspan", m.splitSpan, `${m.splitSpan} mm`));
    // settings that can't change the picture right now are off, and say why
    const i = e("#decop"),
      s = e('.field[data-key="pal"]');
    (i && ((i.disabled = !m.showTracts), (i.parentElement.querySelector(".fhelp").textContent = m.showTracts ? "Lower it to see the white matter inside." : "Works when White matter is on.")),
      s && (t("button", s).forEach((e) => (e.disabled = "thermal" === m.style)), (s.title = "thermal" === m.style ? "Thermal has its own colors" : "")));
    const n = "all" === m.tractSrc || "hcp842" === m.tractSrc;
    t("#decpanel .dechcp").forEach((e) => {
      e.hidden = !n;
    });
    ([e("#dectractsrc")].filter(Boolean).forEach((e) => {
      e.value !== m.tractSrc && (e.value = m.tractSrc);
    }),
      ut(!1),
      _t());
  }
  // Title, legend and notices: everything on the stage that says what is being shown.
  function _t() {
    const t = P && P.maps ? P.maps() : [],
      n = t.find((e) => e.id === m.map) || null,
      i = window.Atlas && window.Atlas.curated ? window.Atlas.curated() : null,
      s = v ? i?.meta?.[+v.split(":")[1]] : null,
      l = e("#dxtitle"),
      r = e("#dxsub"),
      e0 = e("#dxwho");
    if (!l || ST) return;
    const o = (e, t) => (e && "Unlabeled" !== e ? e : t || "Untitled map");
    if (s) ((l.textContent = o(s.disorder || s.dimension, s.short)), setHTML(r, "Loading this map…"), setHTML(e0, ""));
    else if (n) {
      const e = wordsFor(n),
        t = e?.terms[0];
      l.textContent = o(n.disease, n.short);
      setHTML(r, a(e ? e.says : n.title || n.label));
      const c = shortCite(n);
      // the name it has in the map list, or what kind of map it is; then whose it is
      setHTML(e0, `<span>${a(mapName(n) !== l.textContent ? mapName(n) : KIND_NAME[t] || n.category || "")}${t ? gi(t, KIND_NAME[t] || t) : ""}</span>${c ? `<button type="button" data-open="active">${a(c)}</button>` : ""}`);
    }
    const c = window.Atlas && window.Atlas.browseOrder ? window.Atlas.browseOrder().length : 0,
      d = e("#dxloading"),
      p = c > 0 && t.length < c && !(window.Atlas.mapsDone && window.Atlas.mapsDone());
    (d &&
      ((d.hidden = !p || "item" !== Be),
      p && ((e("span", d).textContent = `Loading the other maps: ${t.length} of ${c}`), (e("progress", d).value = t.length / c))),
      place(),
      legend(n),
      key(),
      notice(n),
      U && (U.visible = m.showBrain && peaksOn() && Y.length > 0),
      pt());
  }
  // ---------- Study: the same brain without a map, one part lit at a time (study.js holds the words and the steps)
  let ST = null,
    deepG = null,
    deepM = {};
  const studyTint = [0x8f7bd6, 0x6f8fd8, 0x5aa6b8, 0x7ba36f, 0xb99a5b, 0xb8776a, 0xa86f9c, 0x5f5a72];
  // what is under the pointer: a deep part, or a region of the cortex
  function studyHit(t) {
    const a = e("#decview")?.getBoundingClientRect();
    if (!a || !T || !E) return null;
    (T.setFromCamera({ x: ((t.clientX - a.left) / a.width) * 2 - 1, y: -(((t.clientY - a.top) / a.height) * 2 - 1) }, E), L.updateMatrixWorld(!0));
    if ("deep" === ST.view) {
      const e = deepG ? T.intersectObjects(deepG.children, !1)[0] : null;
      return e ? { deep: e.object.name } : null;
    }
    et(!1);
    const n = T.intersectObject(q, !1).find((e) => V.uHemi.value >= 0 || L.worldToLocal(e.point.clone()).x <= 0),
      i = mt();
    if (!n?.face || !i?.labels) return null;
    const s = L.worldToLocal(n.point.clone());
    let l = n.face.a,
      r = 1 / 0;
    for (const e of [n.face.a, n.face.b, n.face.c]) {
      const t = (W[3 * e] - s.x) ** 2 + (W[3 * e + 1] - s.y) ** 2 + (W[3 * e + 2] - s.z) ** 2;
      t < r && ((r = t), (l = e));
    }
    return { region: i.byId.get(i.labels[l]) || null };
  }
  // where a region of the left cortex faces, and whether its folds hide it
  const facing = {};
  function faceOf(e) {
    if (facing[e]) return facing[e];
    if (!I || !mt()?.labels) return null;
    const t = mt(),
      a = P.surfaceMeta(),
      n = I.attributes.normal.array,
      i = [0, 0, 0];
    let s = 0;
    for (let l = 0; l < t.labels.length; l++) t.labels[l] === e && ((i[0] += n[3 * l]), (i[1] += n[3 * l + 1]), (i[2] += n[3 * l + 2]), s++);
    const l = i.map((e) => e / Math.max(1, s));
    let r = 0;
    for (let n = 0; a.sulc && n < t.labels.length; n++) t.labels[n] === e && (r += a.sulc[n]);
    // most of it lies at the bottom of a fold, where the outside view can't reach
    return (facing[e] = { dir: l, n: s, hidden: r / Math.max(1, s) > 0.18 });
  }
  async function deepParts() {
    if (deepG) return;
    const e = await fetch("data/deep.json").then((e) => (e.ok ? e.json() : Promise.reject(new Error("deep.json: HTTP " + e.status)))),
      t = (e, t) => new t(Uint8Array.from(atob(e), (e) => e.charCodeAt(0)).buffer);
    if (deepG) return;
    deepG = new THREE.Group();
    Object.entries(e.shapes).forEach(([e, a]) => {
      const n = new THREE.BufferGeometry(),
        i = e.split(".")[0];
      (n.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(t(a.v, Int16Array), (e) => e / 10), 3)), n.setIndex(new THREE.BufferAttribute(t(a.f, Uint16Array), 1)), n.computeVertexNormals());
      const s = new THREE.ShaderMaterial({
          uniforms: { uCol: { value: new THREE.Color(studyTint[Object.keys((deepM[i] ||= []) && deepM).indexOf(i) % studyTint.length]) }, uA: { value: 1 }, uOn: { value: 0 } },
          vertexShader: "varying vec3 vN; varying vec3 vV; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }",
          fragmentShader:
            "uniform vec3 uCol; uniform float uA; uniform float uOn; varying vec3 vN; varying vec3 vV; void main() { vec3 N = normalize(vN), V = normalize(vV); if (dot(N, V) < 0.0) N = -N; float d = max(dot(N, normalize(vec3(-0.36, 0.56, 0.75))), 0.0); float f = pow(1.0 - max(dot(N, V), 0.0), 2.4); vec3 c = mix(uCol * 0.62, vec3(0.84, 0.48, 1.0), uOn); gl_FragColor = vec4(c * (0.42 + 0.62 * d) + mix(uCol, vec3(1.0, 0.8, 1.0), uOn) * f * 0.5, uA); }",
          transparent: !0,
        }),
        l = new THREE.Mesh(n, s);
      ((l.name = i), (l.renderOrder = 1), deepG.add(l), (deepM[i] ||= []).push(s));
    });
    L.add(deepG);
  }
  const studyMarks = [];
  const study = {
    // on(hooks): pick(hit) after a press, label(hit) for the hover name
    on(e) {
      if (ST || !V || !$) return;
      // what the reader left open in Maps, given back by off()
      const was = { spot: Ne ? picked : null, split: m.split };
      m.split = Me = ke = 0;
      ST = { view: "outer", ...e, was };
      (Ct(), touched(), ($.autoRotate = !1), xt());
      ((V.uStudy.value = 1), Lbefore());
      $.addEventListener("change", sayWhere);
    },
    off(restore = !0) {
      if (!ST) return;
      const { spot: t, split: a } = ST.was;
      $.removeEventListener("change", sayWhere);
      ((ST = null), (V.uStudy.value = V.uHemi.value = 0), kt(0), deepG && (deepG.visible = !1), marks([]), restyle(m.style, m.morph), at(!0), wt(), turnTo("front34"), Wt());
      a > 0 && ((m.split = Me = ke = a), dt(!1, !0));
      restore && t && Rt(t);
    },
    ready: () => !!(P && V && mt()?.labels),
    face: (e) => faceOf(e),
    // show({view, ids, deep, faint, marks, buried}): light up a part and turn it to the viewer
    async show({ view: t = "outer", ids: a = [], deep: n = null, faint: i = null, marks: s = [], buried: l = !1, dim = !1, turn: r = !0 }) {
      if (!ST) return;
      const turnNo = (ST.asked = (ST.asked || 0) + 1);
      if ("deep" === t) {
        await deepParts();
        if (!ST || ST.asked !== turnNo) return;
      }
      ((ST.view = t), (ST.buried = l));
      deepG && (deepG.visible = "deep" === t);
      Object.entries(deepM).forEach(([e, t]) => t.forEach((t) => ((t.uniforms.uOn.value = e === n ? 1 : e === i ? 0.4 : 0), (t.uniforms.uA.value = n || i || s.length || dim ? (e === n ? 1 : e === i ? (s.length ? 0.4 : 0.85) : 0.14) : 1), (t.depthWrite = t.uniforms.uA.value > 0.5))));
      V.uHemi.value = "inner" === t || l ? -1 : 0;
      restyle("deep" === t ? "glass" : "luminous", l ? 1 : 0);
      if (D) {
        const e = new Set(a),
          t = mt()?.labels;
        for (let a = 0; a < D.length; a++) D[a] = t && e.has(t[a]) ? 1 : 0;
        I.attributes.aSel.needsUpdate = !0;
      }
      marks(s);
      if (r) {
        let e = "deep" === t ? [-0.72, 0.62, 0.3] : "inner" === t ? [1, 0, 0.12] : [-0.9, 0.36, 0.3];
        if (a.length && "deep" !== t && "own" !== r) {
          // the way the region faces, pulled toward the usual view when its folds point every way
          const n = faceOf(a[0]).dir;
          e = "inner" === t ? [1, 0.7 * n[1], 0.7 * n[2] + 0.08] : [Math.min(n[0], 0) - 0.36, n[1] + 0.1, n[2] + 0.12];
        }
        l && (e = [-1, 0, 0.12]); // an inflated surface is read from the side
        const n = Math.hypot(...e);
        flyTo({ th: Math.atan2(e[1], e[0]), ph: Math.acos(Math.max(-0.96, Math.min(0.96, e[2] / n))), r: H * (l ? 1.04 : 0.9), recentre: !0 }, 700);
        Ht("");
      }
      P.dirty();
      sayWhere();
    },
    redraw: () => P?.dirty(),
    // the color of each deep part, for its name in the list
    tints: () => Object.fromEntries(Object.entries(deepM).map(([e, t]) => [e, "#" + t[0].uniforms.uCol.value.getHexString()])),
  };
  // which way the brain is seen, from the camera itself, so it stays true while the brain is turned
  function sayWhere() {
    if (!ST?.turned || !E) return;
    E.updateMatrixWorld();
    const e = E.matrixWorld.elements,
      t = e[1], // how far the front points to the right of the screen
      a = e[5], // and to the top
      [n, i, s] = [e[8], e[9], e[10]], // from the brain to the camera
      l = t < -0.5 ? "front on the left" : t > 0.5 ? "front on the right" : i > 0.6 ? "seen from the front" : i < -0.6 ? "seen from the back" : a > 0 ? "front at the top" : "front at the bottom",
      r = "deep" === ST.view ? "Both halves" : "inner" === ST.view ? "Left half, " + (n > 0 ? "inner side" : "outer side") : ST.buried ? "Left half, inflated" : s > 0.75 ? "From above" : s < -0.45 ? "From below" : n < -0.5 ? "Left side" : n > 0.5 ? "Right side" : "Both halves";
    ST.turned(`${r}, ${l}`);
  }
  function Lbefore() {
    (at(!0), wt());
  }
  // dots for places that have no surface of their own
  function marks(e) {
    for (; studyMarks.length;) L.remove(studyMarks.pop());
    e.forEach((e) => {
      const t = new THREE.Mesh(new THREE.SphereGeometry(2.6, 20, 14), new THREE.MeshBasicMaterial({ color: 0xe9b3ff, depthTest: !1, transparent: !0 }));
      (t.position.set(...e), (t.renderOrder = 9), L.add(t), studyMarks.push(t));
    });
  }
  function Wt() {
    C && (Vt(), P && (wt(), P.dirty()));
  }
  ((window.AtlasDecimate = {
    study,
    currentMap: () => m.map,
    openMap: (e) => pickMap(+e),
    show: function () {
      (C || Ot(), P || void 0 === window.AtlasGL || Xe(window.AtlasGL), Wt());
    },
    getScene: () => k,
    getCamera: () => E,
    getControls: () => $,
    getViewEl: () => e("#decview"),
    getMap: () => nowMap(),
    getState: () => ({
      style: m.style,
      pal: m.pal,
      morph: m.morph,
      mthr: m.mthr,
      glow: m.glow,
      opacity: m.opacity,
      autoRotate: !!($ && $.autoRotate),
    }),
    setSpin: (on) => {
      if (!$) return;
      camMove = null;
      $.autoRotate = !!on;
      Ht($.autoRotate ? "spin" : "");
      P && P.dirty();
    },
  }),
    document.addEventListener("atlas:gl", () => {
      C && !P && (Xe(window.AtlasGL), Wt());
    }),
    document.addEventListener("atlas:map", () => {
      if (!P || !C) return;
      // 84 maps arrive one by one: redraw the cortex only when the one being shown is among them
      const e = m.map,
        t = drawn;
      (Ze(), (m.map !== e || t !== m.map) && at(!0), lt(), "all" === m.tractSrc && m.showTracts && rt(), _t(), It(!1));
    }),
    document.addEventListener("atlas:prop", () => {
      if (P && C) {
        if ((Ze(), at(), lt(), "all" === m.tractSrc && ot(), _t(), Ne)) {
          const e = Ne.map;
          e && e.proprietary && window.Atlas && !window.Atlas.showProp() && Ct(!0);
        }
        It(!0);
      }
    }),
    document.addEventListener("atlas:parc", () => {
      P && C && It(!1);
    }));
  // on a slow connection the data can be ready before this file is
  const late = () => !C && window.AtlasGL && "decimate" === document.body.dataset.tab && window.AtlasDecimate.show();
  (late(), document.addEventListener("atlas:gl", late));
})();
