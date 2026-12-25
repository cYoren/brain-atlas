/*! Brain Atlas. Apache-2.0 licence: see LICENSE and NOTICE. */
(() => {
  "use strict";

  const BG_HEX = 0x111015;
  const DEFAULT_FPS = 30;

  let dialog = null;
  let statusEl = null;
  let pngDimEl = null;
  let videoProgWrap = null;
  let videoProgBar = null;
  let videoTimeEl = null;
  let btnPng = null;
  let btnRec = null;
  let btnStop = null;
  let btnGlb = null;
  let transparentChk = null;

  let pngScale = 2;
  let videoDurSec = 5;
  let videoRes = "720p"; // "720p" | "1080p"
  let busy = false;
  let recState = null;

  function slug(text) {
    const clean = String(text || "brain")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return (clean || "brain").slice(0, 48);
  }

  function timestamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return (
      d.getFullYear() +
      pad(d.getMonth() + 1) +
      pad(d.getDate()) +
      "-" +
      pad(d.getHours()) +
      pad(d.getMinutes()) +
      pad(d.getSeconds())
    );
  }

  function currentMapShort() {
    const m = window.AtlasDecimate && window.AtlasDecimate.getMap ? window.AtlasDecimate.getMap() : null;
    return slug((m && (m.short || m.title || m.id)) || "cortex");
  }

  function setStatus(msg, isError) {
    if (!statusEl) return;
    statusEl.textContent = msg || "";
    statusEl.classList.toggle("is-err", !!isError);
  }

  function setBusy(nextBusy, recording) {
    busy = !!nextBusy;
    if (btnPng) btnPng.disabled = busy;
    if (btnGlb) btnGlb.disabled = busy;
    if (btnRec) btnRec.disabled = busy || !pickVideoMime();
    if (btnStop) btnStop.disabled = !recording;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  function getExploreContext() {
    const dec = window.AtlasDecimate;
    if (!dec || !dec.getScene || !dec.getCamera || !dec.getViewEl) {
      throw new Error("Explore view is not ready yet.");
    }
    const scene = dec.getScene();
    const cam = dec.getCamera();
    const viewEl = dec.getViewEl();
    if (!scene || !cam || !viewEl) {
      throw new Error("3D scene is still loading. Wait a moment and try again.");
    }
    return { scene, cam, viewEl, dec };
  }

  function cloneCameraForSize(srcCam, outW, outH) {
    const c = srcCam.clone();
    c.clearViewOffset();
    c.aspect = outW / outH;
    c.updateProjectionMatrix();
    c.updateMatrixWorld(true);
    return c;
  }

  function renderWithScale(renderer, scene, cam, outH, clearHex, clearAlpha) {
    const U = window.AtlasGL && window.AtlasGL.U;
    const prevScale = U && U.uScale ? U.uScale.value : null;
    if (U && U.uScale) {
      U.uScale.value = (outH * 0.5) / Math.tan((cam.fov * Math.PI) / 360);
    }
    try {
      renderer.setClearColor(clearHex, clearAlpha);
      renderer.clear(true, true, false);
      renderer.render(scene, cam);
    } finally {
      if (U && U.uScale && prevScale !== null) {
        U.uScale.value = prevScale;
      }
      if (window.AtlasGL && window.AtlasGL.dirty) window.AtlasGL.dirty();
    }
  }

  function disposeRenderer(renderer) {
    if (!renderer) return;
    try {
      renderer.dispose();
    } catch (e) {}
    try {
      renderer.forceContextLoss();
    } catch (e) {}
  }

  function updatePngDimsLabel() {
    if (!pngDimEl) return;
    const el = window.AtlasDecimate && window.AtlasDecimate.getViewEl ? window.AtlasDecimate.getViewEl() : null;
    if (!el) {
      pngDimEl.textContent = "";
      return;
    }
    const r = el.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width * pngScale));
    const h = Math.max(1, Math.round(r.height * pngScale));
    pngDimEl.textContent = `${w} x ${h} px`;
  }

  // ---------- 1. Image (PNG) ----------

  async function exportPNG() {
    if (busy) return null;
    setBusy(true, false);
    setStatus("Rendering PNG...");
    let renderer = null;
    try {
      const { scene, cam, viewEl } = getExploreContext();
      const rect = viewEl.getBoundingClientRect();
      const baseW = Math.max(64, Math.round(rect.width || 1280));
      const baseH = Math.max(64, Math.round(rect.height || 720));

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      });
      renderer.autoClear = false;
      renderer.setPixelRatio(1);

      const gl = renderer.getContext();
      const maxRb = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) || 4096;
      const maxVp = gl.getParameter(gl.MAX_VIEWPORT_DIMS) || [4096, 4096];
      const maxW = Math.min(maxRb, maxVp[0] || maxRb);
      const maxH = Math.min(maxRb, maxVp[1] || maxRb);

      let outW = Math.round(baseW * pngScale);
      let outH = Math.round(baseH * pngScale);
      if (outW > maxW || outH > maxH) {
        const k = Math.min(maxW / outW, maxH / outH);
        outW = Math.max(1, Math.floor(outW * k));
        outH = Math.max(1, Math.floor(outH * k));
      }

      renderer.setSize(outW, outH, false);
      const exportCam = cloneCameraForSize(cam, outW, outH);
      const transparent = !!(transparentChk && transparentChk.checked);

      renderWithScale(renderer, scene, exportCam, outH, transparent ? 0x000000 : BG_HEX, transparent ? 0 : 1);

      const blob = await new Promise((resolve, reject) => {
        renderer.domElement.toBlob((b) => {
          if (b) resolve(b);
          else reject(new Error("Could not encode PNG image."));
        }, "image/png");
      });

      const filename = `brain-atlas-${currentMapShort()}-${timestamp()}.png`;
      downloadBlob(blob, filename);
      setStatus(`Saved ${filename} (${outW} x ${outH} px).`);
      return { filename, width: outW, height: outH, bytes: blob.size };
    } catch (err) {
      setStatus(err && err.message ? err.message : "PNG export failed.", true);
      return null;
    } finally {
      disposeRenderer(renderer);
      setBusy(false, false);
    }
  }

  // ---------- 2. Video (WebM) ----------

  function pickVideoMime() {
    if (typeof MediaRecorder === "undefined") return "";
    const probe = document.createElement("canvas");
    if (typeof probe.captureStream !== "function") return "";
    const candidates = [
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm",
    ];
    for (const mime of candidates) {
      try {
        if (MediaRecorder.isTypeSupported(mime)) return mime;
      } catch (e) {}
    }
    return "";
  }

  function videoDimensions() {
    return videoRes === "1080p" ? { w: 1920, h: 1080 } : { w: 1280, h: 720 };
  }

  function finishRecordingCleanup(state) {
    if (!state) return;
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = 0;
    }
    if (state.dec && state.dec.setSpin && !state.wasSpin) {
      state.dec.setSpin(false);
    }
    if (state.stream) {
      state.stream.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch (e) {}
      });
    }
    disposeRenderer(state.renderer);
    state.renderer = null;
    state.stream = null;
  }

  function startVideo() {
    if (busy || recState) return;
    const mimeType = pickVideoMime();
    if (!mimeType) {
      setStatus("Video recording is not supported in this browser (MediaRecorder WebM unavailable).", true);
      return;
    }

    let ctx;
    try {
      ctx = getExploreContext();
    } catch (err) {
      setStatus(err && err.message ? err.message : "3D scene is not ready.", true);
      return;
    }

    const { scene, cam, dec } = ctx;
    const { w: outW, h: outH } = videoDimensions();
    const durationMs = videoDurSec * 1000;

    let renderer = null;
    let stream = null;
    let recorder = null;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      });
      renderer.autoClear = false;
      renderer.setPixelRatio(1);
      renderer.setSize(outW, outH, false);

      const initCam = cloneCameraForSize(cam, outW, outH);
      renderWithScale(renderer, scene, initCam, outH, BG_HEX, 1);

      stream = renderer.domElement.captureStream(DEFAULT_FPS);
      recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: outW >= 1920 ? 8000000 : 5000000,
      });
    } catch (err) {
      if (stream) stream.getTracks().forEach((t) => t.stop());
      disposeRenderer(renderer);
      setStatus(err && err.message ? err.message : "Could not start video recorder.", true);
      return;
    }

    const wasSpin = !!(dec.getState && dec.getState().autoRotate);
    const hasSpin = typeof dec.setSpin === "function";
    if (hasSpin) {
      dec.setSpin(true);
    }

    const chunks = [];
    const state = {
      renderer,
      stream,
      recorder,
      dec,
      wasSpin,
      chunks,
      mimeType,
      outW,
      outH,
      durationMs,
      t0: performance.now(),
      rafId: 0,
      stopping: false,
      cancelled: false,
    };
    recState = state;

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onerror = () => {
      state.cancelled = true;
      finishRecordingCleanup(state);
      recState = null;
      if (videoProgWrap) videoProgWrap.hidden = true;
      setBusy(false, false);
      setStatus("Video recording failed.", true);
    };

    recorder.onstop = () => {
      finishRecordingCleanup(state);
      recState = null;
      if (videoProgWrap) videoProgWrap.hidden = true;
      setBusy(false, false);
      if (state.cancelled) {
        setStatus("Recording cancelled.");
        return;
      }
      const blob = new Blob(chunks, { type: mimeType });
      if (!blob.size) {
        setStatus("Recording produced an empty file.", true);
        return;
      }
      const filename = `brain-atlas-${currentMapShort()}-${timestamp()}.webm`;
      downloadBlob(blob, filename);
      setStatus(`Saved ${filename} (${outW} x ${outH}, ${(blob.size / 1024).toFixed(0)} KB).`);
    };

    setBusy(true, true);
    if (videoProgWrap) videoProgWrap.hidden = false;
    if (videoProgBar) videoProgBar.value = 0;
    if (videoTimeEl) videoTimeEl.textContent = `0.0 s / ${videoDurSec}.0 s`;
    setStatus(
      hasSpin
        ? `Recording ${outW} x ${outH} video (spinning)...`
        : `Recording ${outW} x ${outH} video. Drag the brain to rotate.`,
    );

    try {
      recorder.start(250);
    } catch (err) {
      finishRecordingCleanup(state);
      recState = null;
      if (videoProgWrap) videoProgWrap.hidden = true;
      setBusy(false, false);
      setStatus(err && err.message ? err.message : "Could not start recording.", true);
      return;
    }

    const frameInterval = 1000 / DEFAULT_FPS;
    let lastDraw = 0;

    function tick(now) {
      if (!recState || recState !== state || state.stopping) return;
      const elapsed = now - state.t0;
      const clamped = Math.min(elapsed, durationMs);
      if (videoProgBar) videoProgBar.value = clamped / durationMs;
      if (videoTimeEl) videoTimeEl.textContent = `${(clamped / 1000).toFixed(1)} s / ${videoDurSec}.0 s`;

      if (!lastDraw || now - lastDraw >= frameInterval * 0.85) {
        lastDraw = now;
        const frameCam = cloneCameraForSize(cam, outW, outH);
        renderWithScale(renderer, scene, frameCam, outH, BG_HEX, 1);
      }

      if (elapsed >= durationMs) {
        stopVideo(false);
        return;
      }
      state.rafId = requestAnimationFrame(tick);
    }

    state.rafId = requestAnimationFrame(tick);
  }

  function stopVideo(cancel) {
    if (!recState || recState.stopping) return;
    recState.stopping = true;
    recState.cancelled = !!cancel;
    if (recState.rafId) {
      cancelAnimationFrame(recState.rafId);
      recState.rafId = 0;
    }
    try {
      if (recState.recorder && recState.recorder.state !== "inactive") {
        recState.recorder.stop();
      } else {
        const s = recState;
        finishRecordingCleanup(s);
        recState = null;
        if (videoProgWrap) videoProgWrap.hidden = true;
        setBusy(false, false);
      }
    } catch (err) {
      const s = recState;
      finishRecordingCleanup(s);
      recState = null;
      if (videoProgWrap) videoProgWrap.hidden = true;
      setBusy(false, false);
      setStatus("Could not stop recording cleanly.", true);
    }
  }

  // ---------- 3. 3D model (glTF 2.0 GLB) ----------

  function clamp01(x) {
    return x < 0 ? 0 : x > 1 ? 1 : x;
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp01((x - edge0) / Math.max(edge1 - edge0, 1e-6));
    return t * t * (3 - 2 * t);
  }

  function mix(a, b, t) {
    return a + (b - a) * t;
  }

  function ramp3(a, b, c, t) {
    t = clamp01(t);
    if (t < 0.5) {
      const u = t * 2;
      return [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)];
    }
    const u = t * 2 - 1;
    return [mix(b[0], c[0], u), mix(b[1], c[1], u), mix(b[2], c[2], u)];
  }

  function palPos(pal, t) {
    if (pal === 1) return ramp3([0.55, 0.05, 0.48], [0.98, 0.30, 0.36], [1.00, 0.92, 0.38], t);
    if (pal === 2) return ramp3([0.32, 0.06, 0.54], [0.96, 0.34, 0.14], [1.00, 0.96, 0.72], t);
    return ramp3([0.58, 0.04, 0.07], [0.99, 0.36, 0.08], [1.00, 0.94, 0.56], t);
  }

  function palNeg(pal, t) {
    if (pal === 1) return ramp3([0.03, 0.32, 0.42], [0.08, 0.78, 0.68], [0.62, 1.00, 0.88], t);
    if (pal === 2) return ramp3([0.08, 0.12, 0.44], [0.18, 0.64, 0.94], [0.80, 0.96, 1.00], t);
    return ramp3([0.05, 0.14, 0.58], [0.14, 0.52, 0.99], [0.64, 0.95, 1.00], t);
  }

  function srgbToLinear(c) {
    c = clamp01(c);
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function buildGLB(meta, vals, opts) {
    const n = meta.n;
    const pial = meta.pial;
    const sulc = meta.sulc;
    const faces = meta.faces;
    const pal = opts.pal || 0;
    const thr = opts.binary ? 0.5 : opts.thr;
    const meshName = opts.name || "BrainAtlasCortex";

    // Positions: convert Z-up mm to glTF Y-up metres: (x, z, -y) * 0.001
    const pos = new Float32Array(n * 3);
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      const x = pial[i3] * 0.001;
      const y = pial[i3 + 2] * 0.001;
      const z = -pial[i3 + 1] * 0.001;
      pos[i3] = x;
      pos[i3 + 1] = y;
      pos[i3 + 2] = z;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (z < minZ) minZ = z;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
      if (z > maxZ) maxZ = z;
    }

    // Vertex colours: COLOR_0 VEC4 float32 (linear RGB, alpha = 1)
    const col = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const v = vals ? vals[i] : 0;
      const s = sulc ? sulc[i] : 0;
      const sulcus = smoothstep(-0.30, 0.32, s);
      const ao = mix(1.0, 0.46, sulcus);

      const a = Math.abs(v);
      const on =
        thr <= 0.005
          ? smoothstep(0.002, 0.025, a)
          : smoothstep(thr - 0.015, thr + 0.015, a) * (a >= 1e-4 ? 1 : 0);
      const t = clamp01((a - thr) / Math.max(1.0 - thr, 1e-3));
      const tFull = clamp01(a);
      const ov = v >= 0 ? palPos(pal, t) : palNeg(pal, t);
      const ovSub = v >= 0 ? palPos(pal, 0.15 + 0.55 * tFull) : palNeg(pal, 0.15 + 0.55 * tFull);

      const subMix = 0.32 * smoothstep(0.01, Math.max(thr, 0.08), a);
      const subGain = 0.42 + 0.25 * ao;
      const b0 = mix(0.38 * ao, ovSub[0] * subGain, subMix);
      const b1 = mix(0.365 * ao, ovSub[1] * subGain, subMix);
      const b2 = mix(0.44 * ao, ovSub[2] * subGain, subMix);

      const ovGain = 0.78 + 0.22 * ao;
      const r = mix(b0, ov[0] * ovGain, on);
      const g = mix(b1, ov[1] * ovGain, on);
      const b = mix(b2, ov[2] * ovGain, on);

      const i4 = i * 4;
      col[i4] = srgbToLinear(r);
      col[i4 + 1] = srgbToLinear(g);
      col[i4 + 2] = srgbToLinear(b);
      col[i4 + 3] = 1.0;
    }

    // Indices: Uint32Array
    const idx = faces instanceof Uint32Array ? faces : Uint32Array.from(faces);

    const posBytes = pos.byteLength;
    const colBytes = col.byteLength;
    const idxBytes = idx.byteLength;
    const rawBinLen = posBytes + colBytes + idxBytes;
    const binPad = (4 - (rawBinLen % 4)) % 4;
    const binChunkLen = rawBinLen + binPad;

    const gltf = {
      asset: {
        version: "2.0",
        generator: "Brain Atlas Studio",
      },
      extensionsUsed: ["KHR_materials_unlit"],
      scene: 0,
      scenes: [{ name: "BrainAtlas", nodes: [0] }],
      nodes: [{ name: meshName, mesh: 0 }],
      materials: [
        {
          name: "CortexMap",
          doubleSided: true,
          pbrMetallicRoughness: {
            baseColorFactor: [1, 1, 1, 1],
            metallicFactor: 0,
            roughnessFactor: 1,
          },
          extensions: {
            KHR_materials_unlit: {},
          },
        },
      ],
      meshes: [
        {
          name: meshName,
          primitives: [
            {
              attributes: {
                POSITION: 0,
                COLOR_0: 1,
              },
              indices: 2,
              mode: 4,
              material: 0,
            },
          ],
        },
      ],
      buffers: [{ byteLength: binChunkLen }],
      bufferViews: [
        { buffer: 0, byteOffset: 0, byteLength: posBytes, target: 34962 },
        { buffer: 0, byteOffset: posBytes, byteLength: colBytes, target: 34962 },
        { buffer: 0, byteOffset: posBytes + colBytes, byteLength: idxBytes, target: 34963 },
      ],
      accessors: [
        {
          bufferView: 0,
          byteOffset: 0,
          componentType: 5126,
          count: n,
          type: "VEC3",
          min: [minX, minY, minZ],
          max: [maxX, maxY, maxZ],
        },
        {
          bufferView: 1,
          byteOffset: 0,
          componentType: 5126,
          count: n,
          type: "VEC4",
        },
        {
          bufferView: 2,
          byteOffset: 0,
          componentType: 5125,
          count: idx.length,
          type: "SCALAR",
        },
      ],
    };

    const enc = new TextEncoder();
    const jsonBytes = enc.encode(JSON.stringify(gltf));
    const jsonPad = (4 - (jsonBytes.length % 4)) % 4;
    const jsonChunkLen = jsonBytes.length + jsonPad;

    const totalLen = 12 + 8 + jsonChunkLen + 8 + binChunkLen;
    const out = new ArrayBuffer(totalLen);
    const dv = new DataView(out);
    const u8 = new Uint8Array(out);

    // GLB header
    dv.setUint32(0, 0x46546c67, true); // "glTF"
    dv.setUint32(4, 2, true); // version 2
    dv.setUint32(8, totalLen, true);

    // Chunk 0: JSON
    let off = 12;
    dv.setUint32(off, jsonChunkLen, true);
    dv.setUint32(off + 4, 0x4e4f534a, true); // "JSON"
    off += 8;
    u8.set(jsonBytes, off);
    for (let i = 0; i < jsonPad; i++) u8[off + jsonBytes.length + i] = 0x20;
    off += jsonChunkLen;

    // Chunk 1: BIN
    dv.setUint32(off, binChunkLen, true);
    dv.setUint32(off + 4, 0x004e4942, true); // "BIN\0"
    off += 8;
    u8.set(new Uint8Array(pos.buffer, pos.byteOffset, posBytes), off);
    off += posBytes;
    u8.set(new Uint8Array(col.buffer, col.byteOffset, colBytes), off);
    off += colBytes;
    u8.set(new Uint8Array(idx.buffer, idx.byteOffset, idxBytes), off);

    return new Blob([out], { type: "model/gltf-binary" });
  }

  function exportGLB() {
    if (busy) return null;
    setBusy(true, false);
    setStatus("Building GLB mesh...");
    try {
      const dataOnly = window.Atlas && window.Atlas.dataOnly;
      const meta =
        (dataOnly && dataOnly.surfaceMeta && dataOnly.surfaceMeta()) ||
        (window.AtlasGL && window.AtlasGL.surfaceMeta && window.AtlasGL.surfaceMeta());
      if (!meta || !meta.pial || !meta.faces || !meta.n) {
        throw new Error("Cortex surface data is not loaded yet.");
      }

      const dec = window.AtlasDecimate;
      const curMap = dec && dec.getMap ? dec.getMap() : null;
      const state = dec && dec.getState ? dec.getState() : { pal: 0, mthr: 0.2 };
      const vals =
        curMap && curMap.k != null
          ? (dataOnly && dataOnly.surfaceVals && dataOnly.surfaceVals(curMap.k)) ||
            (window.AtlasGL && window.AtlasGL.surfaceVals && window.AtlasGL.surfaceVals(curMap.k))
          : null;

      const shortName = currentMapShort();
      const blob = buildGLB(meta, vals, {
        pal: state.pal || 0,
        thr: typeof state.mthr === "number" ? state.mthr : 0.2,
        binary: !!(curMap && curMap.binary),
        name: shortName,
      });

      const filename = `brain-atlas-${shortName}-surface.glb`;
      downloadBlob(blob, filename);
      setStatus(`Saved ${filename} (${meta.n.toLocaleString()} vertices, ${(blob.size / 1024).toFixed(0)} KB).`);
      return { filename, vertices: meta.n, indices: meta.faces.length, bytes: blob.size };
    } catch (err) {
      setStatus(err && err.message ? err.message : "GLB export failed.", true);
      return null;
    } finally {
      setBusy(false, false);
    }
  }

  // ---------- Dialog UI ----------

  function buildDialog() {
    if (dialog) return dialog;
    dialog = document.createElement("dialog");
    dialog.id = "studio-dialog";
    dialog.className = "studio-dialog";
    dialog.setAttribute("aria-labelledby", "studio-title");

    dialog.innerHTML = `
      <div class="studio-head">
        <div>
          <h2 id="studio-title">Export</h2>
          <p class="studio-sub" id="studio-map-label">Current Explore view</p>
        </div>
        <button type="button" class="iconbtn studio-close" id="studio-close" aria-label="Close export panel">
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg>
        </button>
      </div>
      <div class="studio-body">
        <section class="studio-sec" aria-labelledby="studio-img-h">
          <div class="studio-sechead">
            <h3 id="studio-img-h">Image (PNG)</h3>
            <span class="studio-meta mono" id="studio-png-dims"></span>
          </div>
          <p class="studio-desc">High-resolution figure of the current brain view without interface chrome.</p>
          <div class="studio-row">
            <span class="tlabel">Scale</span>
            <div class="seg" id="studio-png-scale" role="group" aria-label="Image scale">
              <button type="button" data-scale="1" aria-pressed="false">1x</button>
              <button type="button" data-scale="2" aria-pressed="true">2x</button>
              <button type="button" data-scale="4" aria-pressed="false">4x</button>
            </div>
          </div>
          <label class="studio-check">
            <input type="checkbox" id="studio-png-trans">
            <span>Transparent background</span>
          </label>
          <div class="studio-actions">
            <button type="button" class="studio-primary" id="studio-png-btn">Download PNG</button>
          </div>
        </section>

        <section class="studio-sec" aria-labelledby="studio-vid-h">
          <div class="studio-sechead">
            <h3 id="studio-vid-h">Video (WebM)</h3>
            <span class="studio-meta mono">30 fps</span>
          </div>
          <p class="studio-desc">Record a short turntable clip of the 3D view. Spin turns on automatically while recording.</p>
          <div class="studio-row">
            <span class="tlabel">Duration</span>
            <div class="seg" id="studio-vid-dur" role="group" aria-label="Video duration">
              <button type="button" data-dur="5" aria-pressed="true">5 s</button>
              <button type="button" data-dur="10" aria-pressed="false">10 s</button>
            </div>
          </div>
          <div class="studio-row">
            <span class="tlabel">Resolution</span>
            <div class="seg" id="studio-vid-res" role="group" aria-label="Video resolution">
              <button type="button" data-res="720p" aria-pressed="true">1280 x 720</button>
              <button type="button" data-res="1080p" aria-pressed="false">1920 x 1080</button>
            </div>
          </div>
          <div class="studio-prog" id="studio-vid-prog" hidden>
            <progress id="studio-vid-bar" max="1" value="0"></progress>
            <span class="mono" id="studio-vid-time">0.0 s / 5.0 s</span>
          </div>
          <div class="studio-actions">
            <button type="button" class="studio-primary" id="studio-rec-btn">Record</button>
            <button type="button" class="studio-secondary" id="studio-stop-btn" disabled>Stop</button>
          </div>
        </section>

        <section class="studio-sec" aria-labelledby="studio-glb-h">
          <div class="studio-sechead">
            <h3 id="studio-glb-h">3D model (GLB)</h3>
            <span class="studio-meta">glTF 2.0</span>
          </div>
          <p class="studio-desc">fsaverage5 pial cortex with the current map baked into vertex colours (Y-up, metres, unlit). Opens in Blender and Three.js.</p>
          <div class="studio-actions">
            <button type="button" class="studio-primary" id="studio-glb-btn">Download GLB</button>
          </div>
        </section>
      </div>
      <div class="studio-foot">
        <p class="studio-status" id="studio-status" role="status" aria-live="polite"></p>
      </div>
    `;

    document.body.appendChild(dialog);

    statusEl = dialog.querySelector("#studio-status");
    pngDimEl = dialog.querySelector("#studio-png-dims");
    videoProgWrap = dialog.querySelector("#studio-vid-prog");
    videoProgBar = dialog.querySelector("#studio-vid-bar");
    videoTimeEl = dialog.querySelector("#studio-vid-time");
    btnPng = dialog.querySelector("#studio-png-btn");
    btnRec = dialog.querySelector("#studio-rec-btn");
    btnStop = dialog.querySelector("#studio-stop-btn");
    btnGlb = dialog.querySelector("#studio-glb-btn");
    transparentChk = dialog.querySelector("#studio-png-trans");

    dialog.querySelector("#studio-close").addEventListener("click", closeDialog);
    dialog.addEventListener("click", (ev) => {
      if (ev.target === dialog) closeDialog();
    });
    dialog.addEventListener("cancel", () => {
      if (recState) stopVideo(true);
    });

    dialog.querySelector("#studio-png-scale").addEventListener("click", (ev) => {
      const btn = ev.target.closest("button[data-scale]");
      if (!btn || busy) return;
      pngScale = Number(btn.dataset.scale) || 2;
      dialog.querySelectorAll("#studio-png-scale button").forEach((b) => {
        b.setAttribute("aria-pressed", String(Number(b.dataset.scale) === pngScale));
      });
      updatePngDimsLabel();
    });

    dialog.querySelector("#studio-vid-dur").addEventListener("click", (ev) => {
      const btn = ev.target.closest("button[data-dur]");
      if (!btn || busy) return;
      videoDurSec = Number(btn.dataset.dur) || 5;
      dialog.querySelectorAll("#studio-vid-dur button").forEach((b) => {
        b.setAttribute("aria-pressed", String(Number(b.dataset.dur) === videoDurSec));
      });
    });

    dialog.querySelector("#studio-vid-res").addEventListener("click", (ev) => {
      const btn = ev.target.closest("button[data-res]");
      if (!btn || busy) return;
      videoRes = btn.dataset.res === "1080p" ? "1080p" : "720p";
      dialog.querySelectorAll("#studio-vid-res button").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.res === videoRes));
      });
    });

    btnPng.addEventListener("click", () => exportPNG());
    btnRec.addEventListener("click", () => startVideo());
    btnStop.addEventListener("click", () => stopVideo(false));
    btnGlb.addEventListener("click", () => exportGLB());

    if (!pickVideoMime()) {
      btnRec.disabled = true;
      btnRec.title = "MediaRecorder WebM is not available in this browser";
    }

    return dialog;
  }

  function openDialog() {
    const dlg = buildDialog();
    const curMap = window.AtlasDecimate && window.AtlasDecimate.getMap ? window.AtlasDecimate.getMap() : null;
    const sub = dlg.querySelector("#studio-map-label");
    if (sub) {
      sub.textContent = curMap ? (curMap.title || curMap.short || "Current Explore view") : "Current Explore view";
    }
    updatePngDimsLabel();
    setStatus(pickVideoMime() ? "" : "Video recording is unavailable in this browser; PNG and GLB exports work normally.");
    setBusy(false, false);
    if (!dlg.open) {
      dlg.showModal();
    }
  }

  function closeDialog() {
    if (recState) stopVideo(true);
    if (dialog && dialog.open) {
      dialog.close();
    }
  }

  // ---------- Entry point in Explore ----------

  function ensureTrigger() {
    const pickrow = document.querySelector("#decimate .dx-pickrow");
    if (!pickrow || !pickrow.querySelector("#dxnext")) return;
    if (document.getElementById("studio-open-btn")) return;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "studio-open-btn";
    btn.className = "studio-trigger";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.title = "Export image, video, or 3D model";
    btn.innerHTML =
      '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v7M5 6.5l3-4 3 4M3 11v2.5h10V11"/></svg><span>Export</span>';
    btn.addEventListener("click", openDialog);
    pickrow.appendChild(btn);
  }

  function boot() {
    ensureTrigger();
    const host = document.getElementById("decimate");
    if (host && typeof MutationObserver !== "undefined") {
      new MutationObserver(() => ensureTrigger()).observe(host, { childList: true, subtree: true });
    }
    document.addEventListener("atlas:ready", ensureTrigger);
    document.addEventListener("atlas:gl", ensureTrigger);
    window.addEventListener("resize", () => {
      if (dialog && dialog.open) updatePngDimsLabel();
    });
  }

  window.AtlasStudio = {
    open: openDialog,
    close: closeDialog,
    exportPNG,
    exportGLB,
    startVideo,
    stopVideo,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
