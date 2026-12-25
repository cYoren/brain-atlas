/*! Brain Atlas. Apache-2.0 licence: see LICENSE and NOTICE. */
(function (global) {
  "use strict";

  const NV_API = "https://neurovault.org/api";
  const DEFAULT_THR = 0.2;

  const state = {
    dialog: null,
    trigger: null,
    activeTab: "upload",
    gl: null,
    glFailed: false,
    raf: 0,
    resizeObs: null,
    current: null,
    thr: DEFAULT_THR,
    collectionCache: new Map(),
    searchAbort: null,
    loadAbort: null,
    deepLinkHandled: false,
  };

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === "className") node.className = v;
        else if (k === "textContent") node.textContent = v;
        else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? "" : String(v));
      }
    }
    if (children != null) {
      for (const child of Array.isArray(children) ? children : [children]) {
        if (child == null) continue;
        node.append(typeof child === "string" ? document.createTextNode(child) : child);
      }
    }
    return node;
  }

  function toHttps(url) {
    if (!url || typeof url !== "string") return "";
    return url.replace(/^http:\/\//i, "https://");
  }

  function fmtNum(v) {
    if (!Number.isFinite(v)) return "0";
    const a = Math.abs(v);
    if (a === 0) return "0";
    if (a >= 100) return v.toFixed(0);
    if (a >= 10) return v.toFixed(1);
    if (a >= 0.1) return v.toFixed(2);
    return v.toExponential(1);
  }

  function fmtSigned(v) {
    if (!Number.isFinite(v) || Math.abs(v) < 1e-12) return "0";
    return (v > 0 ? "+" : "") + fmtNum(v);
  }

  function getSurfaceMeta() {
    if (global.AtlasGL && typeof global.AtlasGL.surfaceMeta === "function") {
      return global.AtlasGL.surfaceMeta();
    }
    if (global.Atlas && global.Atlas.dataOnly && typeof global.Atlas.dataOnly.surfaceMeta === "function") {
      return global.Atlas.dataOnly.surfaceMeta();
    }
    return null;
  }

  function waitForSurfaceMeta(timeoutMs) {
    const existing = getSurfaceMeta();
    if (existing && existing.pial) return Promise.resolve(existing);
    return new Promise((resolve, reject) => {
      let done = false;
      const finish = () => {
        if (done) return;
        const meta = getSurfaceMeta();
        if (meta && meta.pial) {
          done = true;
          clearTimeout(timer);
          document.removeEventListener("atlas:gl", finish);
          document.removeEventListener("atlas:ready", finish);
          resolve(meta);
        }
      };
      const timer = setTimeout(() => {
        if (done) return;
        done = true;
        document.removeEventListener("atlas:gl", finish);
        document.removeEventListener("atlas:ready", finish);
        const meta = getSurfaceMeta();
        if (meta && meta.pial) resolve(meta);
        else reject(new Error("Cortex surface data is not ready yet. Please try again in a moment."));
      }, timeoutMs || 15000);
      document.addEventListener("atlas:gl", finish);
      document.addEventListener("atlas:ready", finish);
      finish();
    });
  }

  /* ---------- NIfTI-1 parser ---------- */

  async function maybeGunzip(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    if (bytes.length >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b) {
      if (typeof DecompressionStream !== "function") {
        throw new Error(
          "This browser cannot unpack .nii.gz files. Unpack the file to .nii first, or try a newer browser.",
        );
      }
      try {
        const stream = new Blob([arrayBuffer]).stream().pipeThrough(new DecompressionStream("gzip"));
        return await new Response(stream).arrayBuffer();
      } catch (err) {
        throw new Error("Could not unpack this .nii.gz file. Check that it is a valid gzip-compressed NIfTI file.");
      }
    }
    return arrayBuffer;
  }

  function invert3x3(m) {
    const [a, b, c] = m[0];
    const [d, e, f] = m[1];
    const [g, h, i] = m[2];
    const det = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
    if (!Number.isFinite(det) || Math.abs(det) < 1e-12) {
      throw new Error("This NIfTI header has a singular coordinate transform and cannot be placed on the cortex.");
    }
    return [
      [(e * i - f * h) / det, (c * h - b * i) / det, (b * f - c * e) / det],
      [(f * g - d * i) / det, (a * i - c * g) / det, (c * d - a * f) / det],
      [(d * h - e * g) / det, (b * g - a * h) / det, (a * e - b * d) / det],
    ];
  }

  function qformToAffine(view, le, pixdim) {
    const qb = view.getFloat32(256, le);
    const qc = view.getFloat32(260, le);
    const qd = view.getFloat32(264, le);
    const qx = view.getFloat32(268, le);
    const qy = view.getFloat32(272, le);
    const qz = view.getFloat32(276, le);
    const qa = Math.sqrt(Math.max(0, 1 - (qb * qb + qc * qc + qd * qd)));
    const qfac = pixdim[0] < 0 ? -1 : 1;
    const dx = pixdim[1] || 1;
    const dy = pixdim[2] || 1;
    const dz = (pixdim[3] || 1) * qfac;

    const r00 = qa * qa + qb * qb - qc * qc - qd * qd;
    const r01 = 2 * (qb * qc - qa * qd);
    const r02 = 2 * (qb * qd + qa * qc);
    const r10 = 2 * (qb * qc + qa * qd);
    const r11 = qa * qa + qc * qc - qb * qb - qd * qd;
    const r12 = 2 * (qc * qd - qa * qb);
    const r20 = 2 * (qb * qd - qa * qc);
    const r21 = 2 * (qc * qd + qa * qb);
    const r22 = qa * qa + qd * qd - qb * qb - qc * qc;

    return [
      [r00 * dx, r01 * dy, r02 * dz, qx],
      [r10 * dx, r11 * dy, r12 * dz, qy],
      [r20 * dx, r21 * dy, r22 * dz, qz],
    ];
  }

  async function parseNifti(arrayBuffer) {
    const raw = await maybeGunzip(arrayBuffer);
    if (raw.byteLength < 348) {
      throw new Error("This file is too small to be a NIfTI-1 brain map.");
    }
    const view = new DataView(raw);
    const hdrLE = view.getInt32(0, true);
    const hdrBE = view.getInt32(0, false);
    let le;
    if (hdrLE === 348) le = true;
    else if (hdrBE === 348) le = false;
    else {
      throw new Error("This file is not a NIfTI-1 volume (.nii or .nii.gz).");
    }

    const magic = String.fromCharCode(
      view.getUint8(344),
      view.getUint8(345),
      view.getUint8(346),
      view.getUint8(347),
    );
    if (magic.startsWith("ni1")) {
      throw new Error("This is a two-file NIfTI header (.hdr). Please use a single-file .nii or .nii.gz map.");
    }
    if (!magic.startsWith("n+1") && magic !== "\0\0\0\0") {
      throw new Error("This file is not a valid NIfTI-1 volume.");
    }

    const dims = [];
    for (let i = 0; i < 8; i++) dims.push(view.getInt16(40 + i * 2, le));
    const ndim = dims[0];
    const nx = dims[1];
    const ny = dims[2];
    const nz = dims[3];
    const nt = ndim >= 4 && dims[4] > 1 ? dims[4] : 1;

    if (ndim < 3 || ndim > 7 || nx <= 0 || ny <= 0 || nz <= 0) {
      throw new Error("This NIfTI file does not contain a 3D brain volume.");
    }

    const datatype = view.getInt16(70, le);
    const pixdim = [];
    for (let i = 0; i < 8; i++) pixdim.push(view.getFloat32(76 + i * 4, le));

    const voxOffsetRaw = view.getFloat32(108, le);
    const voxOffset = Number.isFinite(voxOffsetRaw) && voxOffsetRaw >= 348 ? Math.floor(voxOffsetRaw) : 352;
    const rawSlope = view.getFloat32(112, le);
    const rawInter = view.getFloat32(116, le);
    const useScale = Number.isFinite(rawSlope) && rawSlope !== 0;
    const slope = useScale ? rawSlope : 1;
    const inter = useScale && Number.isFinite(rawInter) ? rawInter : 0;

    const qformCode = view.getInt16(252, le);
    const sformCode = view.getInt16(254, le);

    let affine;
    let affineSource;
    if (sformCode > 0) {
      affine = [
        [view.getFloat32(280, le), view.getFloat32(284, le), view.getFloat32(288, le), view.getFloat32(292, le)],
        [view.getFloat32(296, le), view.getFloat32(300, le), view.getFloat32(304, le), view.getFloat32(308, le)],
        [view.getFloat32(312, le), view.getFloat32(316, le), view.getFloat32(320, le), view.getFloat32(324, le)],
      ];
      affineSource = "sform";
    } else if (qformCode > 0) {
      affine = qformToAffine(view, le, pixdim);
      affineSource = "qform";
    } else {
      const dx = pixdim[1] || 1;
      const dy = pixdim[2] || 1;
      const dz = pixdim[3] || 1;
      affine = [
        [dx, 0, 0, -0.5 * nx * dx],
        [0, dy, 0, -0.5 * ny * dy],
        [0, 0, dz, -0.5 * nz * dz],
      ];
      affineSource = "pixdim";
    }

    const invLinear = invert3x3([affine[0].slice(0, 3), affine[1].slice(0, 3), affine[2].slice(0, 3)]);

    const bytesPerVoxel = { 2: 1, 256: 1, 4: 2, 512: 2, 8: 4, 768: 4, 16: 4, 64: 8 }[datatype];
    if (!bytesPerVoxel) {
      throw new Error(`Unsupported NIfTI data type (code ${datatype}). Supported types: uint8, int8, int16, uint16, int32, uint32, float32, float64.`);
    }

    const nVox = nx * ny * nz;
    if (voxOffset + nVox * bytesPerVoxel > raw.byteLength) {
      throw new Error("This NIfTI file appears truncated: there are fewer voxel bytes than its header expects.");
    }

    const data = new Float32Array(nVox);
    const hostLE = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
    const aligned = le === hostLE && voxOffset % bytesPerVoxel === 0;

    if (aligned && datatype === 16) {
      const src = new Float32Array(raw, voxOffset, nVox);
      if (slope === 1 && inter === 0) data.set(src);
      else for (let i = 0; i < nVox; i++) data[i] = src[i] * slope + inter;
    } else if (aligned && datatype === 64) {
      const src = new Float64Array(raw, voxOffset, nVox);
      for (let i = 0; i < nVox; i++) data[i] = src[i] * slope + inter;
    } else if (aligned && datatype === 4) {
      const src = new Int16Array(raw, voxOffset, nVox);
      for (let i = 0; i < nVox; i++) data[i] = src[i] * slope + inter;
    } else if (aligned && datatype === 512) {
      const src = new Uint16Array(raw, voxOffset, nVox);
      for (let i = 0; i < nVox; i++) data[i] = src[i] * slope + inter;
    } else if (aligned && datatype === 8) {
      const src = new Int32Array(raw, voxOffset, nVox);
      for (let i = 0; i < nVox; i++) data[i] = src[i] * slope + inter;
    } else if (aligned && datatype === 768) {
      const src = new Uint32Array(raw, voxOffset, nVox);
      for (let i = 0; i < nVox; i++) data[i] = src[i] * slope + inter;
    } else if (datatype === 2) {
      const src = new Uint8Array(raw, voxOffset, nVox);
      for (let i = 0; i < nVox; i++) data[i] = src[i] * slope + inter;
    } else if (datatype === 256) {
      const src = new Int8Array(raw, voxOffset, nVox);
      for (let i = 0; i < nVox; i++) data[i] = src[i] * slope + inter;
    } else {
      for (let i = 0; i < nVox; i++) {
        const off = voxOffset + i * bytesPerVoxel;
        let v;
        if (datatype === 4) v = view.getInt16(off, le);
        else if (datatype === 512) v = view.getUint16(off, le);
        else if (datatype === 8) v = view.getInt32(off, le);
        else if (datatype === 768) v = view.getUint32(off, le);
        else if (datatype === 16) v = view.getFloat32(off, le);
        else v = view.getFloat64(off, le);
        data[i] = v * slope + inter;
      }
    }

    return {
      shape: [nx, ny, nz],
      nt,
      ndim,
      datatype,
      affine,
      invLinear,
      affineSource,
      data,
    };
  }

  /* ---------- Surface sampling ---------- */

  function sampleVolume(vol, meta) {
    const [nx, ny, nz] = vol.shape;
    const { data, affine, invLinear } = vol;
    const t0 = affine[0][3];
    const t1 = affine[1][3];
    const t2 = affine[2][3];
    const m00 = invLinear[0][0], m01 = invLinear[0][1], m02 = invLinear[0][2];
    const m10 = invLinear[1][0], m11 = invLinear[1][1], m12 = invLinear[1][2];
    const m20 = invLinear[2][0], m21 = invLinear[2][1], m22 = invLinear[2][2];

    const pial = meta.pial;
    const n = meta.n;
    const rawVals = new Float32Array(n);
    const nxy = nx * ny;

    function getVox(ix, iy, iz) {
      if (ix < 0 || iy < 0 || iz < 0 || ix >= nx || iy >= ny || iz >= nz) return 0;
      const v = data[ix + nx * iy + nxy * iz];
      return Number.isFinite(v) ? v : 0;
    }

    let vmin = Infinity;
    let vmax = -Infinity;
    const absNonZero = [];

    for (let i = 0; i < n; i++) {
      const dx = pial[3 * i] - t0;
      const dy = pial[3 * i + 1] - t1;
      const dz = pial[3 * i + 2] - t2;
      const fi = m00 * dx + m01 * dy + m02 * dz;
      const fj = m10 * dx + m11 * dy + m12 * dz;
      const fk = m20 * dx + m21 * dy + m22 * dz;

      const i0 = Math.floor(fi);
      const j0 = Math.floor(fj);
      const k0 = Math.floor(fk);
      let val = 0;

      if (i0 >= -1 && j0 >= -1 && k0 >= -1 && i0 < nx && j0 < ny && k0 < nz) {
        const tx = fi - i0;
        const ty = fj - j0;
        const tz = fk - k0;
        const c000 = getVox(i0, j0, k0);
        const c100 = getVox(i0 + 1, j0, k0);
        const c010 = getVox(i0, j0 + 1, k0);
        const c110 = getVox(i0 + 1, j0 + 1, k0);
        const c001 = getVox(i0, j0, k0 + 1);
        const c101 = getVox(i0 + 1, j0, k0 + 1);
        const c011 = getVox(i0, j0 + 1, k0 + 1);
        const c111 = getVox(i0 + 1, j0 + 1, k0 + 1);
        const c00 = c000 * (1 - tx) + c100 * tx;
        const c10 = c010 * (1 - tx) + c110 * tx;
        const c01 = c001 * (1 - tx) + c101 * tx;
        const c11 = c011 * (1 - tx) + c111 * tx;
        const c0 = c00 * (1 - ty) + c10 * ty;
        const c1 = c01 * (1 - ty) + c11 * ty;
        val = c0 * (1 - tz) + c1 * tz;
      }

      rawVals[i] = val;
      if (val < vmin) vmin = val;
      if (val > vmax) vmax = val;
      const a = Math.abs(val);
      if (a > 1e-8) absNonZero.push(a);
    }

    if (!Number.isFinite(vmin)) vmin = 0;
    if (!Number.isFinite(vmax)) vmax = 0;

    let scale = 0;
    if (absNonZero.length > 0) {
      absNonZero.sort((a, b) => a - b);
      const idx = Math.min(absNonZero.length - 1, Math.floor(0.995 * (absNonZero.length - 1)));
      scale = absNonZero[idx] || absNonZero[absNonZero.length - 1];
    }

    const normVals = new Float32Array(n);
    if (scale > 0) {
      for (let i = 0; i < n; i++) {
        normVals[i] = Math.max(-1, Math.min(1, rawVals[i] / scale));
      }
    }

    return {
      rawVals,
      normVals,
      vmin,
      vmax,
      scale,
      nonZeroCount: absNonZero.length,
    };
  }

  /* ---------- 3D WebGL viewer ---------- */

  const VERT_SHADER = `
    attribute float aSulc;
    attribute float aVal;
    varying vec3 vN;
    varying vec3 vV;
    varying float vVal;
    varying float vSulc;
    void main() {
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vN = normalize(normalMatrix * normal);
      vV = -mv.xyz;
      vVal = aVal;
      vSulc = aSulc;
      gl_Position = projectionMatrix * mv;
    }
  `;

  const FRAG_SHADER = `
    uniform float uThr;
    varying vec3 vN;
    varying vec3 vV;
    varying float vVal;
    varying float vSulc;

    vec3 ramp3(vec3 a, vec3 b, vec3 c, float t) {
      t = clamp(t, 0.0, 1.0);
      return t < 0.5 ? mix(a, b, t * 2.0) : mix(b, c, t * 2.0 - 1.0);
    }
    vec3 palPos(float t) {
      return ramp3(vec3(0.58, 0.04, 0.07), vec3(0.99, 0.36, 0.08), vec3(1.00, 0.94, 0.56), t);
    }
    vec3 palNeg(float t) {
      return ramp3(vec3(0.05, 0.14, 0.58), vec3(0.14, 0.52, 0.99), vec3(0.64, 0.95, 1.00), t);
    }

    void main() {
      vec3 N = normalize(vN);
      if (!gl_FrontFacing) N = -N;
      vec3 V = normalize(vV);
      vec3 L1 = normalize(vec3(-0.36, 0.56, 0.75));
      vec3 L2 = normalize(vec3(0.68, -0.32, 0.44));
      float ndl1 = max(dot(N, L1), 0.0);
      float ndl2 = max(dot(N, L2), 0.0);
      float ndv = max(dot(N, V), 0.0);
      float sky = 0.5 + 0.5 * N.z;
      float fres = pow(1.0 - ndv, 2.6);
      float sulcus = smoothstep(-0.30, 0.32, vSulc);
      float ao = mix(1.0, 0.46, sulcus);
      float spec = pow(max(dot(N, normalize(L1 + V)), 0.0), 40.0) * (1.0 - 0.65 * sulcus);

      float a = abs(vVal);
      float aw = max(fwidth(a), 1e-4);
      float on = uThr <= 0.005 ? smoothstep(0.002, 0.025, a) : smoothstep(uThr - aw, uThr + aw, a) * step(1e-4, a);
      float t = clamp((a - uThr) / max(1.0 - uThr, 1e-3), 0.0, 1.0);
      float tFull = clamp(a, 0.0, 1.0);
      vec3 ov = vVal >= 0.0 ? palPos(t) : palNeg(t);
      vec3 ovSub = vVal >= 0.0 ? palPos(0.15 + 0.55 * tFull) : palNeg(0.15 + 0.55 * tFull);
      float mapEdge = uThr > 0.005 ? (1.0 - smoothstep(0.0, 1.5 * aw, abs(a - uThr))) * step(1e-4, a) : 0.0;

      vec3 base = vec3(0.35, 0.335, 0.41) * ao;
      base = mix(base, ovSub * (0.42 + 0.25 * ao), 0.32 * smoothstep(0.01, max(uThr, 0.08), a));
      vec3 surfCol = mix(base, ov, on);
      vec3 lit = surfCol * (0.24 + 0.66 * ndl1 + 0.18 * sky) + vec3(0.34, 0.26, 0.62) * ndl2 * 0.24 * ao;
      lit += vec3(1.0, 0.97, 0.93) * spec * (0.26 + 0.18 * on);
      lit += ov * on * 0.65 * (0.24 + 0.38 * t);
      lit += mix(vec3(0.46, 0.36, 0.86), ov, 0.72 * on) * fres * (0.44 + 0.22 * on);
      lit += ov * mapEdge * 0.22;
      lit = lit / (vec3(1.0) + 0.18 * max(lit - vec3(0.85), vec3(0.0)));
      gl_FragColor = vec4(lit, 1.0);
    }
  `;

  function initViewer(meta) {
    if (state.gl || state.glFailed) return state.gl;
    const stage = state.dialog.querySelector(".own-stage");
    const canvas = state.dialog.querySelector(".own-canvas");
    if (!global.THREE || !global.THREE.WebGLRenderer || !canvas) {
      showWebGLFallback(stage);
      return null;
    }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" });
    } catch (err) {
      showWebGLFallback(stage);
      return null;
    }
    renderer.setClearColor(0x111015, 1);
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(new Float32Array(meta.pial), 3));
    if (meta.pialN && meta.pialN.length === meta.pial.length) {
      geom.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(meta.pialN), 3));
    }
    geom.setAttribute("aSulc", new THREE.BufferAttribute(new Float32Array(meta.sulc), 1));
    const vals = new Float32Array(meta.n);
    geom.setAttribute("aVal", new THREE.BufferAttribute(vals, 1));
    geom.setIndex(new THREE.BufferAttribute(new Uint32Array(meta.faces), 1));
    if (!meta.pialN || meta.pialN.length !== meta.pial.length) {
      geom.computeVertexNormals();
    }
    geom.computeBoundingSphere();

    const uniforms = { uThr: { value: state.thr } };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERT_SHADER,
      fragmentShader: FRAG_SHADER,
      side: THREE.FrontSide,
      extensions: { derivatives: true },
    });

    const mesh = new THREE.Mesh(geom, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);

    const frame = global.AtlasGL && global.AtlasGL.frame;
    const center = frame ? frame.center.clone() : geom.boundingSphere.center.clone();
    const fov = frame ? frame.FOV : 26;
    const dist = frame ? frame.R * 1.12 : (geom.boundingSphere.radius || 95) * 4.6;

    const cam = new THREE.PerspectiveCamera(fov, 1, 1, 8000);
    cam.up.set(0, 0, 1);
    const defaultDir = new THREE.Vector3(-0.78, 0.45, 0.34).normalize();
    cam.position.copy(center).addScaledVector(defaultDir, dist);

    const ctl = new THREE.OrbitControls(cam, canvas);
    ctl.target.copy(center);
    ctl.enableDamping = true;
    ctl.dampingFactor = 0.09;
    ctl.minDistance = dist * 0.35;
    ctl.maxDistance = dist * 3.5;
    ctl.autoRotate = false;
    ctl.update();

    const glState = {
      renderer,
      scene,
      cam,
      ctl,
      geom,
      vals,
      uniforms,
      center,
      defaultDir,
      dist,
      needsRender: true,
    };

    ctl.addEventListener("change", () => {
      glState.needsRender = true;
    });

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      glState.needsRender = true;
    };

    state.resizeObs = new ResizeObserver(resize);
    state.resizeObs.observe(stage);
    state.gl = glState;
    resize();
    startRenderLoop();
    return glState;
  }

  function showWebGLFallback(stage) {
    state.glFailed = true;
    if (!stage) return;
    const canvas = stage.querySelector(".own-canvas");
    if (canvas) canvas.hidden = true;
    let fb = stage.querySelector(".own-fallback");
    if (!fb) {
      fb = el("div", { className: "own-fallback", role: "status" }, [
        el("p", { textContent: "The 3D brain viewer needs WebGL, which is unavailable or turned off in this browser." }),
        el("p", { className: "own-muted", textContent: "You can still inspect the map's value range above." }),
      ]);
      stage.append(fb);
    }
    fb.hidden = false;
  }

  function resetCamera() {
    const gl = state.gl;
    if (!gl) return;
    gl.ctl.target.copy(gl.center);
    gl.cam.position.copy(gl.center).addScaledVector(gl.defaultDir, gl.dist);
    gl.ctl.update();
    gl.needsRender = true;
  }

  function startRenderLoop() {
    if (state.raf) return;
    const tick = () => {
      if (!state.dialog || !state.dialog.open || !state.gl) {
        state.raf = 0;
        return;
      }
      state.raf = requestAnimationFrame(tick);
      const changed = state.gl.ctl.update();
      if (changed || state.gl.needsRender) {
        state.gl.renderer.render(state.gl.scene, state.gl.cam);
        state.gl.needsRender = false;
      }
    };
    state.raf = requestAnimationFrame(tick);
  }

  function stopRenderLoop() {
    if (state.raf) {
      cancelAnimationFrame(state.raf);
      state.raf = 0;
    }
  }

  /* ---------- Colour bar ---------- */

  function drawColorbar(canvas, hasNeg, hasPos) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const grad = ctx.createLinearGradient(0, 0, w, 0);
    if (hasNeg && hasPos) {
      grad.addColorStop(0.0, "#a3f2ff");
      grad.addColorStop(0.22, "#2485fc");
      grad.addColorStop(0.44, "#0d2494");
      grad.addColorStop(0.5, "#2b2736");
      grad.addColorStop(0.56, "#940a12");
      grad.addColorStop(0.78, "#fc5c14");
      grad.addColorStop(1.0, "#fff08f");
    } else if (hasNeg) {
      grad.addColorStop(0.0, "#a3f2ff");
      grad.addColorStop(0.48, "#2485fc");
      grad.addColorStop(0.92, "#0d2494");
      grad.addColorStop(1.0, "#2b2736");
    } else {
      grad.addColorStop(0.0, "#2b2736");
      grad.addColorStop(0.08, "#940a12");
      grad.addColorStop(0.52, "#fc5c14");
      grad.addColorStop(1.0, "#fff08f");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  function updateLegend() {
    const dlg = state.dialog;
    if (!dlg) return;
    const cur = state.current;
    const bar = dlg.querySelector(".own-barcanvas");
    const leftLbl = dlg.querySelector(".own-lbl-neg");
    const midLbl = dlg.querySelector(".own-lbl-mid");
    const rightLbl = dlg.querySelector(".own-lbl-pos");
    const thrOut = dlg.querySelector(".own-thro");

    if (!cur) {
      drawColorbar(bar, true, true);
      leftLbl.textContent = "Negative";
      midLbl.textContent = "0";
      rightLbl.textContent = "Positive";
      thrOut.textContent = `${Math.round(state.thr * 100)}%`;
      return;
    }

    const hasNeg = cur.vmin < -1e-6;
    const hasPos = cur.vmax > 1e-6;
    drawColorbar(bar, hasNeg, hasPos);

    if (hasNeg && hasPos) {
      leftLbl.textContent = `Negative (${fmtSigned(cur.vmin)})`;
      midLbl.textContent = "0";
      rightLbl.textContent = `Positive (${fmtSigned(cur.vmax)})`;
    } else if (hasNeg) {
      leftLbl.textContent = `Negative (${fmtSigned(cur.vmin)})`;
      midLbl.textContent = "";
      rightLbl.textContent = "0";
    } else {
      leftLbl.textContent = "0";
      midLbl.textContent = "";
      rightLbl.textContent = `Positive (${fmtSigned(cur.vmax)})`;
    }

    const cutVal = state.thr * cur.scale;
    thrOut.textContent = cur.scale > 0
      ? `${Math.round(state.thr * 100)}% (|v| < ${fmtNum(cutVal)})`
      : `${Math.round(state.thr * 100)}%`;
  }

  /* ---------- Rendering a loaded map ---------- */

  function setStatus(msg, isError) {
    const node = state.dialog && state.dialog.querySelector(".own-status");
    if (!node) return;
    node.textContent = msg || "";
    node.hidden = !msg;
    node.classList.toggle("is-error", !!isError);
  }

  async function displayBuffer(arrayBuffer, info) {
    setStatus("Reading NIfTI volume and sampling onto the cortex...", false);
    const [vol, meta] = await Promise.all([parseNifti(arrayBuffer), waitForSurfaceMeta()]);
    const sampled = sampleVolume(vol, meta);

    state.current = {
      ...info,
      shape: vol.shape,
      nt: vol.nt,
      affineSource: vol.affineSource,
      ...sampled,
    };

    const dlg = state.dialog;
    const empty = dlg.querySelector(".own-empty");
    if (empty) empty.hidden = true;

    const titleEl = dlg.querySelector(".own-maptitle");
    const metaEl = dlg.querySelector(".own-mapmeta");
    const sourceEl = dlg.querySelector(".own-source");

    titleEl.textContent = info.title || "Untitled map";

    const parts = [
      `Range: ${fmtSigned(sampled.vmin)} to ${fmtSigned(sampled.vmax)}`,
      `Grid: ${vol.shape.join(" x ")}`,
    ];
    if (vol.nt > 1) parts.push(`4D: showing volume 1 of ${vol.nt}`);
    if (sampled.nonZeroCount === 0) parts.push("No non-zero values landed on the cortex (check MNI alignment)");
    metaEl.textContent = parts.join(" · ");

    sourceEl.innerHTML = "";
    if (info.nvUrl || info.collectionUrl) {
      const links = [];
      if (info.nvUrl) {
        links.push(el("a", { href: info.nvUrl, target: "_blank", rel: "noopener", textContent: "NeuroVault image" }));
      }
      if (info.collectionUrl) {
        if (links.length) links.push(" · ");
        links.push(
          el("a", {
            href: info.collectionUrl,
            target: "_blank",
            rel: "noopener",
            textContent: info.collectionName ? `Collection: ${info.collectionName}` : "NeuroVault collection",
          }),
        );
      }
      sourceEl.append(
        el("span", { className: "own-sourcelinks" }, links),
        el("span", {
          className: "own-licence",
          textContent: "Maps from NeuroVault keep the licence and terms of their source.",
        }),
      );
      sourceEl.hidden = false;
    } else {
      sourceEl.hidden = true;
    }

    const gl = initViewer(meta);
    if (gl) {
      gl.vals.set(sampled.normVals);
      gl.geom.attributes.aVal.needsUpdate = true;
      gl.uniforms.uThr.value = state.thr;
      gl.needsRender = true;
      startRenderLoop();
    }

    updateLegend();
    setStatus("", false);
    return state.current;
  }

  /* ---------- Upload handling ---------- */

  async function handleFile(file) {
    if (!file) return;
    try {
      setStatus(`Reading ${file.name}...`, false);
      const buf = await file.arrayBuffer();
      await displayBuffer(buf, { title: file.name, kind: "upload" });
    } catch (err) {
      setStatus(err && err.message ? err.message : "Could not read this file as a NIfTI volume.", true);
    }
  }

  /* ---------- NeuroVault integration ---------- */

  async function fetchCollectionName(collectionId) {
    if (!collectionId) return "";
    if (state.collectionCache.has(collectionId)) return state.collectionCache.get(collectionId);
    const p = fetch(`${NV_API}/collections/${collectionId}/`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => (d && d.name ? d.name : ""))
      .catch(() => "");
    state.collectionCache.set(collectionId, p);
    return p;
  }

  function parseNeuroVaultId(query) {
    const trimmed = (query || "").trim();
    if (/^\d+$/.test(trimmed)) return trimmed;
    const m = trimmed.match(/neurovault\.org\/images\/(\d+)/i);
    return m ? m[1] : null;
  }

  async function searchNeuroVault(query) {
    const q = (query || "").trim();
    const listEl = state.dialog.querySelector(".own-nvlist");
    const msgEl = state.dialog.querySelector(".own-nvmsg");
    if (!q) {
      msgEl.textContent = "Enter a search term or a NeuroVault image ID.";
      msgEl.hidden = false;
      listEl.innerHTML = "";
      return;
    }

    if (state.searchAbort) state.searchAbort.abort();
    const ac = new AbortController();
    state.searchAbort = ac;

    msgEl.textContent = "Searching NeuroVault...";
    msgEl.hidden = false;
    msgEl.classList.remove("is-error");
    listEl.innerHTML = "";

    const slowTimer = setTimeout(() => {
      if (!ac.signal.aborted) msgEl.textContent = "Still waiting for NeuroVault...";
    }, 4500);

    try {
      const directId = parseNeuroVaultId(q);
      let results = [];
      if (directId) {
        const res = await fetch(`${NV_API}/images/${directId}/`, { signal: ac.signal });
        if (res.status === 404) {
          results = [];
        } else if (!res.ok) {
          throw new Error(`NeuroVault returned HTTP ${res.status}.`);
        } else {
          results = [await res.json()];
        }
      } else {
        const url = `${NV_API}/images/?search=${encodeURIComponent(q)}&limit=20`;
        const res = await fetch(url, { signal: ac.signal });
        if (!res.ok) throw new Error(`NeuroVault returned HTTP ${res.status}.`);
        const json = await res.json();
        results = Array.isArray(json.results) ? json.results : [];
      }

      clearTimeout(slowTimer);
      if (ac.signal.aborted) return;

      const withFiles = results.filter((r) => r && r.file);
      if (!withFiles.length) {
        msgEl.textContent = `No NeuroVault maps found for "${q}". Try another term or paste an image ID.`;
        msgEl.hidden = false;
        return;
      }

      msgEl.hidden = true;
      const seenCols = new Set();
      for (const item of withFiles) {
        const colLabel = el("span", {
          className: "own-nvcol",
          textContent: item.collection_id ? `Collection #${item.collection_id}` : "NeuroVault",
        });
        const loadBtn = el("button", {
          type: "button",
          className: "own-nvload",
          textContent: "Load",
          onclick: () => loadNeuroVaultItem(item, loadBtn),
        });
        const row = el("li", { className: "own-nvrow" }, [
          el("div", { className: "own-nvinfo" }, [
            el("strong", { className: "own-nvname", textContent: item.name || `Image ${item.id}` }),
            el("div", { className: "own-nvsub" }, [
              el("span", { className: "own-nvtype", textContent: item.map_type || "Map" }),
              " · ",
              colLabel,
            ]),
          ]),
          loadBtn,
        ]);
        listEl.append(row);

        if (item.collection_id && seenCols.size < 6) {
          seenCols.add(item.collection_id);
          fetchCollectionName(item.collection_id).then((name) => {
            if (name) {
              colLabel.textContent = name;
              item._collectionName = name;
            }
          });
        }
      }
    } catch (err) {
      clearTimeout(slowTimer);
      if (ac.signal.aborted) return;
      msgEl.textContent = err && err.message ? err.message : "Could not reach NeuroVault right now. Please try again.";
      msgEl.classList.add("is-error");
      msgEl.hidden = false;
    }
  }

  async function loadNeuroVaultItem(item, btn) {
    if (!item || !item.file) {
      setStatus("This NeuroVault record has no downloadable NIfTI file.", true);
      return;
    }
    if (state.loadAbort) state.loadAbort.abort();
    const ac = new AbortController();
    state.loadAbort = ac;

    const prevText = btn ? btn.textContent : "";
    if (btn) {
      btn.disabled = true;
      btn.textContent = "Loading...";
    }
    setStatus(`Downloading "${item.name || `Image ${item.id}`}" from NeuroVault...`, false);

    const slowTimer = setTimeout(() => {
      if (!ac.signal.aborted) setStatus("Download is taking a moment (NeuroVault files can be several MB)...", false);
    }, 4500);

    try {
      const fileUrl = toHttps(item.file);
      const [fileRes, colName] = await Promise.all([
        fetch(fileUrl, { signal: ac.signal }),
        item._collectionName ? Promise.resolve(item._collectionName) : fetchCollectionName(item.collection_id),
      ]);
      if (!fileRes.ok) throw new Error(`Could not download the NIfTI file (HTTP ${fileRes.status}).`);
      const buf = await fileRes.arrayBuffer();
      clearTimeout(slowTimer);
      if (ac.signal.aborted) return;

      await displayBuffer(buf, {
        title: item.name || `NeuroVault #${item.id}`,
        kind: "neurovault",
        nvId: item.id,
        nvUrl: toHttps(item.url) || `https://neurovault.org/images/${item.id}/`,
        collectionUrl: toHttps(item.collection) || (item.collection_id ? `https://neurovault.org/collections/${item.collection_id}/` : ""),
        collectionName: colName || (item.collection_id ? `#${item.collection_id}` : ""),
      });
    } catch (err) {
      clearTimeout(slowTimer);
      if (ac.signal.aborted) return;
      setStatus(err && err.message ? err.message : "Failed to load map from NeuroVault.", true);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = prevText;
      }
    }
  }

  async function loadNeuroVaultById(imageId) {
    openDialog("neurovault");
    setStatus(`Fetching NeuroVault image #${imageId}...`, false);
    try {
      const res = await fetch(`${NV_API}/images/${encodeURIComponent(imageId)}/`);
      if (res.status === 404) {
        throw new Error(`NeuroVault image #${imageId} was not found.`);
      }
      if (!res.ok) {
        throw new Error(`NeuroVault returned HTTP ${res.status} for image #${imageId}.`);
      }
      const item = await res.json();
      const input = state.dialog.querySelector(".own-nvq");
      if (input) input.value = String(imageId);
      await loadNeuroVaultItem(item, null);
    } catch (err) {
      setStatus(err && err.message ? err.message : `Could not load NeuroVault image #${imageId}.`, true);
    }
  }

  /* ---------- Dialog UI ---------- */

  function switchTab(tab) {
    state.activeTab = tab;
    const dlg = state.dialog;
    if (!dlg) return;
    dlg.querySelectorAll(".own-tabs [role=tab]").forEach((btn) => {
      btn.setAttribute("aria-selected", String(btn.dataset.tab === tab));
    });
    dlg.querySelector("#own-pane-upload").hidden = tab !== "upload";
    dlg.querySelector("#own-pane-nv").hidden = tab !== "neurovault";
  }

  function buildDialog() {
    if (state.dialog) return state.dialog;

    const fileInput = el("input", {
      type: "file",
      className: "sr-only",
      id: "own-file",
      accept: ".nii,.nii.gz,.gz",
      onchange: (ev) => {
        const f = ev.target.files && ev.target.files[0];
        if (f) handleFile(f);
        ev.target.value = "";
      },
    });

    const dropzone = el("div", { className: "own-drop", tabindex: "0", role: "button", "aria-label": "Drop a NIfTI file here or click to choose one" }, [
      el("p", { className: "own-droptitle", textContent: "Drop a .nii or .nii.gz file here" }),
      el("p", { className: "own-dropsub", textContent: "or choose one from your computer" }),
      el("span", { className: "own-choosebtn", textContent: "Choose file" }),
      fileInput,
    ]);

    dropzone.addEventListener("click", (ev) => {
      if (ev.target !== fileInput) fileInput.click();
    });
    dropzone.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        fileInput.click();
      }
    });
    dropzone.addEventListener("dragover", (ev) => {
      ev.preventDefault();
      dropzone.classList.add("is-over");
    });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-over"));
    dropzone.addEventListener("drop", (ev) => {
      ev.preventDefault();
      dropzone.classList.remove("is-over");
      const f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
      if (f) handleFile(f);
    });

    const uploadPane = el("div", { id: "own-pane-upload", className: "own-pane", role: "tabpanel", "aria-labelledby": "own-tab-upload" }, [
      dropzone,
      el("p", { className: "own-privacy", textContent: "Your map stays in your browser. It is never uploaded." }),
      el("p", {
        className: "own-muted",
        textContent: "Reads NIfTI-1 volumes (.nii and .nii.gz) in MNI space and samples them onto the fsaverage5 cortex. For 4D files, the first volume is shown.",
      }),
    ]);

    const nvInput = el("input", {
      type: "search",
      className: "own-nvq",
      placeholder: "Search term or NeuroVault image ID",
      "aria-label": "Search NeuroVault maps or enter an image ID",
      autocomplete: "off",
    });

    const nvForm = el(
      "form",
      {
        className: "own-nvform",
        onsubmit: (ev) => {
          ev.preventDefault();
          searchNeuroVault(nvInput.value);
        },
      },
      [nvInput, el("button", { type: "submit", className: "own-nvbtn", textContent: "Search" })],
    );

    const nvPane = el("div", { id: "own-pane-nv", className: "own-pane", role: "tabpanel", "aria-labelledby": "own-tab-nv", hidden: true }, [
      nvForm,
      el("p", { className: "own-muted", textContent: "Search public maps on NeuroVault, or paste a numeric image ID (for example, 787859)." }),
      el("p", { className: "own-nvmsg", role: "status", hidden: true }),
      el("ul", { className: "own-nvlist", "aria-label": "NeuroVault results" }),
    ]);

    const thrInput = el("input", {
      type: "range",
      id: "own-thr",
      min: "0",
      max: "0.95",
      step: "0.01",
      value: String(state.thr),
      oninput: (ev) => {
        state.thr = +ev.target.value;
        if (state.gl) {
          state.gl.uniforms.uThr.value = state.thr;
          state.gl.needsRender = true;
        }
        updateLegend();
      },
    });

    const closeBtn = el("button", {
      type: "button",
      className: "iconbtn own-close",
      "aria-label": "Close",
      title: "Close (Esc)",
      onclick: closeDialog,
    });
    closeBtn.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg>';

    const dialog = el("dialog", { id: "ownmap-dialog", className: "own-dialog", "aria-labelledby": "ownmap-title" }, [
      el("header", { className: "own-head" }, [
        el("h2", { id: "ownmap-title", textContent: "Your map" }),
        el("div", { className: "own-tabs", role: "tablist", "aria-label": "Map source" }, [
          el("button", {
            type: "button",
            role: "tab",
            id: "own-tab-upload",
            "data-tab": "upload",
            "aria-selected": "true",
            "aria-controls": "own-pane-upload",
            textContent: "Upload",
            onclick: () => switchTab("upload"),
          }),
          el("button", {
            type: "button",
            role: "tab",
            id: "own-tab-nv",
            "data-tab": "neurovault",
            "aria-selected": "false",
            "aria-controls": "own-pane-nv",
            textContent: "NeuroVault",
            onclick: () => switchTab("neurovault"),
          }),
        ]),
        closeBtn,
      ]),
      el("div", { className: "own-body" }, [
        el("div", { className: "own-side" }, [
          uploadPane,
          nvPane,
          el("p", { className: "own-status", role: "status", "aria-live": "polite", hidden: true }),
        ]),
        el("div", { className: "own-viewer" }, [
          el("div", { className: "own-maphead" }, [
            el("div", { className: "own-mapinfo" }, [
              el("h3", { className: "own-maptitle", textContent: "No map loaded yet" }),
              el("p", { className: "own-mapmeta", textContent: "Choose a NIfTI file or load a map from NeuroVault to view it on the 3D cortex." }),
              el("div", { className: "own-source", hidden: true }),
            ]),
            el("button", {
              type: "button",
              className: "own-reset",
              textContent: "Reset view",
              onclick: resetCamera,
            }),
          ]),
          el("div", { className: "own-stage" }, [
            el("canvas", { className: "own-canvas", role: "img", "aria-label": "3D brain showing your map. Drag to turn, scroll or pinch to zoom." }),
            el("div", { className: "own-empty" }, [
              el("p", { textContent: "Drag to turn and scroll or pinch to zoom once a map is loaded." }),
            ]),
          ]),
          el("div", { className: "own-controls" }, [
            el("div", { className: "own-legend" }, [
              el("canvas", { className: "own-barcanvas", width: "400", height: "12", "aria-hidden": "true" }),
              el("div", { className: "own-barlabels" }, [
                el("span", { className: "own-lbl-neg", textContent: "Negative" }),
                el("span", { className: "own-lbl-mid", textContent: "0" }),
                el("span", { className: "own-lbl-pos", textContent: "Positive" }),
              ]),
            ]),
            el("div", { className: "own-thrwrap" }, [
              el("label", { for: "own-thr", textContent: "Hide weaker than" }),
              el("output", { className: "own-thro mono", for: "own-thr", textContent: `${Math.round(state.thr * 100)}%` }),
              thrInput,
            ]),
          ]),
          el("p", { className: "own-disclaimer", textContent: "Research tool. Not for clinical decisions." }),
        ]),
      ]),
    ]);

    const onDialogClose = () => {
      stopRenderLoop();
      const trig = document.getElementById("ownmapbtn") || state.trigger;
      if (trig) {
        trig.setAttribute("aria-expanded", "false");
      }
    };

    dialog.addEventListener("cancel", onDialogClose);
    dialog.addEventListener("close", () => {
      onDialogClose();
      const trig = document.getElementById("ownmapbtn") || state.trigger;
      if (trig && typeof trig.focus === "function") trig.focus();
    });

    dialog.addEventListener("click", (ev) => {
      if (ev.target === dialog) closeDialog();
    });

    document.body.append(dialog);
    state.dialog = dialog;
    updateLegend();
    return dialog;
  }

  function openDialog(tab) {
    const dlg = buildDialog();
    if (tab) switchTab(tab);
    if (!dlg.open) {
      if (typeof dlg.showModal === "function") dlg.showModal();
      else dlg.setAttribute("open", "");
    }
    if (state.trigger) state.trigger.setAttribute("aria-expanded", "true");
    const activeTabBtn = dlg.querySelector(`.own-tabs [data-tab="${state.activeTab}"]`);
    if (activeTabBtn && typeof activeTabBtn.focus === "function") activeTabBtn.focus();
    if (state.gl) {
      state.gl.needsRender = true;
      startRenderLoop();
    }
  }

  function closeDialog() {
    if (!state.dialog || !state.dialog.open) return;
    if (typeof state.dialog.close === "function") state.dialog.close();
    else {
      state.dialog.removeAttribute("open");
      stopRenderLoop();
      if (state.trigger) state.trigger.setAttribute("aria-expanded", "false");
    }
  }

  /* ---------- Entry button in Explore ---------- */

  function mountTrigger() {
    const pickrow = document.querySelector("#decimate .dx-head .dx-pickrow");
    if (!pickrow) return false;
    let btn = document.getElementById("ownmapbtn");
    if (!btn) {
      btn = el("button", {
        type: "button",
        id: "ownmapbtn",
        className: "own-trigger",
        "aria-expanded": "false",
        "aria-controls": "ownmap-dialog",
        textContent: "Your map",
        onclick: () => openDialog(),
      });
    }
    if (!pickrow.contains(btn)) {
      pickrow.append(btn);
    }
    state.trigger = btn;
    return true;
  }

  function checkDeepLink() {
    if (state.deepLinkHandled) return;
    const params = new URLSearchParams(global.location.search);
    const nv = params.get("nv");
    if (!nv || !/^\d+$/.test(nv.trim())) return;
    state.deepLinkHandled = true;
    waitForSurfaceMeta().then(
      () => loadNeuroVaultById(nv.trim()),
      () => loadNeuroVaultById(nv.trim()),
    );
  }

  function boot() {
    mountTrigger();
    const dec = document.getElementById("decimate");
    if (dec) {
      new MutationObserver(() => {
        if (!document.getElementById("ownmapbtn")) mountTrigger();
      }).observe(dec, { childList: true, subtree: true });
    }
    document.addEventListener("atlas:ready", () => {
      mountTrigger();
      checkDeepLink();
    });
    document.addEventListener("atlas:gl", mountTrigger);
    checkDeepLink();
  }

  global.AtlasOwnMap = {
    open: openDialog,
    close: closeDialog,
    loadNeuroVault: loadNeuroVaultById,
    parseNifti,
    sampleVolume,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})(window);
