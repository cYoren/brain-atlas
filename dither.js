/*! Brain Atlas. Apache-2.0 licence: see LICENSE and NOTICE. */
// A turning brain in one-bit dots. It holds the stage while the maps download, then breaks up to show the real one,
// and it opens the About panel. It is decoration: no map, value or map color is drawn on it.
// Plain WebGL with a 52 KB mesh, so it can start before three.js and the map data arrive.
(() => {
  "use strict";
  const DEG = Math.PI / 180,
    still = matchMedia("(prefers-reduced-motion: reduce)"),
    // the 3/4 view the atlas opens on, turned back a little so the brain is near it when the first map lands
    VIEW = { az: Math.atan2(0.46, -0.86), el: Math.asin(0.24 / Math.hypot(0.86, 0.46, 0.24)) },
    LEAD = 18 * DEG;

  let mesh = null;
  const loadMesh = () =>
    (mesh ||= fetch("data/brain-lite.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("brain-lite.json: HTTP " + r.status))))
      .then((d) => {
        const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)),
          cols = new Int8Array(bytes(d.verts).buffer),
          diff = new Int16Array(bytes(d.faces).buffer),
          verts = new Int8Array(8 * d.n),
          faces = new Uint16Array(6 * d.f),
          half = d.n / 2;
        for (let c = 0; c < 7; c++) for (let i = 0; i < d.n; i++) verts[8 * i + c] = cols[c * d.n + i];
        for (let c = 0; c < 3; c++)
          for (let i = 0, at = 0; i < d.f; i++) ((at += diff[c * d.f + i]), (faces[3 * i + c] = at), (faces[3 * (i + d.f) + c] = at + half));
        return { verts, faces, scale: 127 * d.scale, R: d.R };
      })
      .catch((e) => ((mesh = null), Promise.reject(e))));

  // ---------- first pass: the brain's tone, one texel or more per dot
  const BRAIN_VS = `
    attribute vec3 aPos, aNor; attribute float aSulc;
    uniform mat4 uView, uProj; uniform float uScale;
    varying vec3 vN, vE, vP; varying float vS;
    void main() {
      vec4 e = uView * vec4(aPos * uScale, 1.0);
      vN = mat3(uView) * aNor; vE = e.xyz; vP = aPos * uScale; vS = aSulc;
      gl_Position = uProj * e;
    }`,
    BRAIN_FS = `
    precision highp float;
    uniform float uFlow, uBand, uGap, uWarp;
    varying vec3 vN, vE, vP; varying float vS;
    void main() {
      vec3 N = normalize(vN), V = normalize(-vE);
      float ndv = max(dot(N, V), 0.0);
      float key = max(dot(N, normalize(vec3(-0.45, 0.62, 0.64))), 0.0);
      float back = max(dot(N, normalize(vec3(0.85, -0.25, 0.1))), 0.0);
      float gyrus = 1.0 - smoothstep(-0.35, 0.40, vS);
      // first ink, the anatomy: deep folds go dark, crowns catch the light
      float rim = pow(1.0 - ndv, 3.0) * smoothstep(-0.2, 0.7, N.y - 0.3 * N.x);
      float t = (0.12 + 1.15 * key) * mix(0.26, 1.0, gyrus) + 0.24 * back * gyrus + 0.45 * rim;
      // second ink, slices sweeping through the head as a scanner would take them:
      // each has one hard edge and dissolves away behind it, and the folds bend it
      float ph = fract(dot(vP, vec3(0.25, 0.92, 0.30)) / uGap + uWarp * vS - uFlow);
      float saw = pow(1.0 - ph, 1.6) * smoothstep(0.0, 0.02, ph);
      float s = saw * (0.10 + 1.5 * key) * mix(0.25, 1.0, gyrus) + 0.5 * rim * key;
      gl_FragColor = vec4(clamp(t, 0.0, 1.0), clamp(s * uBand, 0.0, 0.88), 0.0, 1.0);
    }`,
    // ---------- second pass: tone against a fixed 8 by 8 threshold grid, two inks on the ground color
    DOT_VS = `attribute vec2 aAt; void main() { gl_Position = vec4(aAt, 0.0, 1.0); }`,
    DOT_FS = `
    precision highp float;
    uniform sampler2D uTone; uniform vec2 uGrid; uniform float uCell, uGone; uniform vec3 uBg, uInkA, uInkB; uniform float uSolid;
    float b2(vec2 p) { return mod(2.0 * p.x + 3.0 * p.y, 4.0); }
    float bayer(vec2 p) { vec2 a = mod(p, 2.0), b = mod(floor(p / 2.0), 2.0), c = mod(floor(p / 4.0), 2.0); return (16.0 * b2(a) + 4.0 * b2(b) + b2(c) + 0.5) / 64.0; }
    void main() {
      vec2 cell = floor(gl_FragCoord.xy / uCell);
      float th = bayer(cell);
      vec4 s = texture2D(uTone, (cell + 0.5) / uGrid);
      // breaking up: a front crosses from left to right and takes the dots in threshold order
      if (uGone > 0.0 && th < uGone * 2.2 - 1.2 * cell.x / uGrid.x) discard;
      float on = s.r > th || s.g > th ? 1.0 : 0.0;
      vec3 c = s.g > th ? uInkB : on > 0.5 ? uInkA : uBg;
      if (on < 0.5 && uSolid < 0.5) discard;
      gl_FragColor = vec4(c, 1.0);
    }`;

  function program(gl, vs, fs) {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type);
      (gl.shaderSource(s, src), gl.compileShader(s), gl.attachShader(p, s));
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    }
    gl.linkProgram(p);
    const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i);
      u[name] = gl.getUniformLocation(p, name);
    }
    return { p, u };
  }

  // The same camera as the atlas's 3D view: 26 degrees, z up, looking at the centre of the brain.
  function cameraFrom(az, el, dist, aspect, shift) {
    const ce = Math.cos(el), z = [ce * Math.cos(az), ce * Math.sin(az), Math.sin(el)],
      x = [-Math.sin(az), Math.cos(az), 0],
      y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]],
      f = 1 / Math.tan(13 * DEG), near = dist * 0.4, far = dist * 1.8;
    return {
      view: [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, 0, 0, -dist, 1],
      proj: [f / aspect, 0, 0, 0, 0, f, 0, 0, -2 * shift[0], -2 * shift[1], (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0],
    };
  }

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

  const picture = (box) => box.replaceChildren(Object.assign(new Image(), { src: "brain-still.png", alt: "", width: 300, height: 240 }));

  /** Draw the brain on `canvas` until stop() is called. Rejects when WebGL or the mesh is not available. */
  async function mount(canvas, opt = {}) {
    const o = { cell: 3, spin: 10, flow: 0.16, band: 1, gap: 60, warp: 0.1, zoom: 0.9, shift: [0, 0], rest: 0, solid: true, bg: "#111015", inkA: "#6a35f0", inkB: "#d9c8ff", az: still.matches || opt.rest ? VIEW.az : VIEW.az + LEAD, el: VIEW.el, ...opt };
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, premultipliedAlpha: true, powerPreference: "low-power" });
    if (!gl) throw new Error("no WebGL");
    const m = await loadMesh();
    if (gl.isContextLost()) throw new Error("no WebGL");
    const brain = program(gl, BRAIN_VS, BRAIN_FS), dots = program(gl, DOT_VS, DOT_FS),
      vb = gl.createBuffer(), ib = gl.createBuffer(), qb = gl.createBuffer(),
      tone = gl.createTexture(), depth = gl.createRenderbuffer(), fb = gl.createFramebuffer(), SS = 2;
    (gl.bindBuffer(gl.ARRAY_BUFFER, vb), gl.bufferData(gl.ARRAY_BUFFER, m.verts, gl.STATIC_DRAW));
    (gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib), gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.faces, gl.STATIC_DRAW));
    (gl.bindBuffer(gl.ARRAY_BUFFER, qb), gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW));
    gl.bindTexture(gl.TEXTURE_2D, tone);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    let grid = [0, 0], cell = 1, az = o.az + (o.rest && !still.matches ? o.spin * DEG : 0), flow = 0, gone = 0, last = 0, raf = 0, dead = false, seen = true, played = 0;

    // whole device pixels per dot, at any pixel density or browser zoom
    function resize(w, h) {
      const dpr = window.devicePixelRatio || 1;
      ((w ||= Math.round(canvas.clientWidth * dpr)), (h ||= Math.round(canvas.clientHeight * dpr)));
      const c = Math.max(1, Math.round(o.cell * dpr));
      if (!w || !h || (canvas.width === w && canvas.height === h && cell === c)) return;
      ((canvas.width = w), (canvas.height = h), (cell = c), (grid = [Math.ceil(w / c), Math.ceil(h / c)]));
      const tw = grid[0] * SS, th = grid[1] * SS;
      (gl.bindTexture(gl.TEXTURE_2D, tone), gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, tw, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, null));
      (gl.bindRenderbuffer(gl.RENDERBUFFER, depth), gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, tw, th));
      (gl.bindFramebuffer(gl.FRAMEBUFFER, fb), gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tone, 0));
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    }
    function draw() {
      if (dead || !grid[0] || gl.isContextLost()) return;
      const [gw, gh] = grid,
        // the grid can overhang the canvas by part of a dot; the camera frames the canvas itself
        fx = canvas.width / (gw * cell), fy = canvas.height / (gh * cell),
        cam = cameraFrom(az, o.el, 1.48 * m.R * o.zoom, canvas.width / canvas.height, o.shift);
      (gl.bindFramebuffer(gl.FRAMEBUFFER, fb), gl.viewport(0, 0, Math.round(gw * SS * fx), Math.round(gh * SS * fy)), gl.disable(gl.BLEND));
      (gl.clearColor(0, 0, 0, 0), gl.enable(gl.DEPTH_TEST), gl.enable(gl.CULL_FACE), gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT), gl.useProgram(brain.p));
      (gl.uniformMatrix4fv(brain.u.uView, false, cam.view), gl.uniformMatrix4fv(brain.u.uProj, false, cam.proj));
      (gl.uniform1f(brain.u.uScale, m.scale), gl.uniform1f(brain.u.uFlow, flow), gl.uniform1f(brain.u.uBand, o.band), gl.uniform1f(brain.u.uGap, o.gap), gl.uniform1f(brain.u.uWarp, o.warp));
      (gl.bindBuffer(gl.ARRAY_BUFFER, vb), gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib));
      for (const [name, size, at] of [["aPos", 3, 0], ["aNor", 3, 3], ["aSulc", 1, 6]]) {
        const l = gl.getAttribLocation(brain.p, name);
        l >= 0 && (gl.enableVertexAttribArray(l), gl.vertexAttribPointer(l, size, gl.BYTE, true, 8, at));
      }
      gl.drawElements(gl.TRIANGLES, m.faces.length, gl.UNSIGNED_SHORT, 0);
      (gl.bindFramebuffer(gl.FRAMEBUFFER, null), gl.viewport(0, 0, canvas.width, canvas.height), gl.disable(gl.DEPTH_TEST), gl.disable(gl.CULL_FACE));
      (gl.clear(gl.COLOR_BUFFER_BIT), gl.useProgram(dots.p), gl.bindTexture(gl.TEXTURE_2D, tone));
      (gl.uniform1i(dots.u.uTone, 0), gl.uniform2f(dots.u.uGrid, gw, gh), gl.uniform1f(dots.u.uCell, cell), gl.uniform1f(dots.u.uGone, gone), gl.uniform1f(dots.u.uSolid, o.solid ? 1 : 0));
      (gl.uniform3fv(dots.u.uBg, hex(o.bg)), gl.uniform3fv(dots.u.uInkA, hex(o.inkA)), gl.uniform3fv(dots.u.uInkB, hex(o.inkB)));
      for (let i = 0; i < 3; i++) gl.disableVertexAttribArray(i);
      gl.bindBuffer(gl.ARRAY_BUFFER, qb);
      const l = gl.getAttribLocation(dots.p, "aAt");
      (gl.enableVertexAttribArray(l), gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0), gl.drawArrays(gl.TRIANGLES, 0, 3));
      api.frames++;
    }
    let ro = null, io = null, follow = null, left = 0, shown = 0;
    const api = {
      frames: 0,
      get az() { return az; },
      get alive() { return !dead; },
      get running() { return !dead && !still.matches; },
      set(p) { ("az" in p && (az = p.az), "flow" in p && (flow = p.flow), "gone" in p && (gone = p.gone)); const { az: _a, flow: _f, gone: _g, ...rest } = p; Object.assign(o, rest); draw(); },
      // break up over `ms`, following another camera if there is one, then go
      leave(camera, ms = 900) {
        if (dead) return;
        if (still.matches || !seen || !canvas.clientWidth || document.hidden) return api.stop();
        ((follow = camera || (() => null)), (left = ms), setTimeout(api.stop, ms + 4000));
      },
      stop() {
        if (dead) return;
        dead = true;
        (cancelAnimationFrame(raf), ro?.disconnect(), io?.disconnect(), still.removeEventListener("change", start));
        const box = canvas.parentNode;
        (gl.getExtension("WEBGL_lose_context")?.loseContext(), canvas.remove());
        box?.matches(".dx-dither") && box.remove();
      },
    };
    function tick(now) {
      if (dead) return;
      raf = requestAnimationFrame(tick);
      // 30 pictures a second is plenty for dots, and half the work; while two brains overlap, keep step with the other
      if (!follow && now - last < 30) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (follow) {
        const c = follow();
        c && ((az = c.az), (o.el = c.el), (o.zoom = c.zoom));
        // the real scene may stall on its first pictures: count pictures shown, not time passed, so the effect is never skipped
        ++shown > 2 && (gone += (1000 * Math.min(dt, 0.04)) / left);
        if (gone >= 1) return api.stop();
        flow += o.flow * dt;
      } else if (o.rest) {
        // a short turn that slows to a stop
        played = Math.min(o.rest, played + dt);
        const k = 1 - played / o.rest;
        ((az = o.az + o.spin * DEG * k * k), (flow += o.flow * dt * k));
        k <= 0 && (cancelAnimationFrame(raf), (raf = 0));
      } else ((az -= o.spin * DEG * dt), (flow += o.flow * dt));
      draw();
    }
    function start() {
      cancelAnimationFrame(raf);
      raf = 0;
      if (dead || o.hold || still.matches || !seen || (o.rest && played >= o.rest)) return draw();
      raf = requestAnimationFrame((t) => ((last = t - 33), tick(t)));
    }
    // a phone short of memory can take the context away: leave a picture until the maps are here
    canvas.addEventListener("webglcontextlost", () => {
      if (dead) return;
      const box = canvas.parentNode, next = box?.nextSibling, home = box?.parentNode, busy = follow;
      api.stop();
      if (box && !busy) (box.isConnected || home.insertBefore(box, next), picture(box));
    });
    (resize(), draw());
    if (!o.hold) {
      // the browser already stops animation frames in a hidden tab; this also stops them off screen
      ((ro = new ResizeObserver(() => (resize(), draw()))), ro.observe(canvas));
      ((io = new IntersectionObserver(([e]) => e.isIntersecting !== seen && ((seen = e.isIntersecting), start()))), io.observe(canvas));
      (still.addEventListener("change", start), start());
    }
    return api;
  }

  // ---------- where it lives
  const wide = matchMedia("(min-width: 1000px)"),
    BrainDither = (window.BrainDither = { mount, VIEW, boot: null, about }),
    veil = document.querySelector(".dx-dither");
  function place(box, opt) {
    const c = document.createElement("canvas");
    box.replaceChildren(c);
    return mount(c, opt);
  }
  if (veil)
    place(veil, { cell: wide.matches ? 3 : 2, shift: wide.matches ? [0.055, 0.005] : [0, 0.01] }).then(
      (b) => (veil.isConnected ? (BrainDither.boot = b) : b.stop()),
      () => picture(veil),
    );
  let panel = null;
  function about(box, open) {
    (panel?.then((b) => b?.stop()), (panel = null), box.replaceChildren());
    if (!open) return;
    panel = place(box, { solid: false, cell: 2, spin: 42, rest: 5, zoom: 0.62, el: 0.2 }).catch(() => (picture(box), null));
  }
})();
