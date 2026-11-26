// the top of the home page: a slow, flowing noise field in the page's greens and blues, drawn by
// a small webgl shader as a full-width band behind the header and the top box. moving the
// pointer stirs it: a small velocity field (a texture updated on the gpu every frame) gets a push
// in the direction of the movement, carries itself along, spreads and slowly settles, and the
// noise is displaced by it, so a pass of the mouse leaves a wake that drifts off instead of
// snapping back. the band fades softly into the page at the bottom. it pauses when scrolled away
// or the tab is hidden, draws one still frame for prefers-reduced-motion, and without webgl the
// top box keeps its css glows.
(function () {
  "use strict";
  var hero = document.querySelector("[data-hero]");
  if (!hero) return;
  var canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  var gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: true });
  if (!gl) return;

  var VERT = "attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }";
  var NOISE = [
    "float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }",
    "float noise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);",
    "  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }",
    "float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }"
  ].join("\n");

  // the velocity field: advect itself, spread a little, settle, and take the pointer's push
  var SIM = [
    "precision highp float;",
    "uniform sampler2D u_prev; uniform vec2 u_texel; uniform vec2 u_mouse; uniform vec2 u_push; uniform float u_aspect; uniform float u_packed;",
    "vec2 get(vec2 uv) { vec2 v = texture2D(u_prev, uv).xy; return u_packed > 0.5 ? v * 2.0 - 1.0 : v; }",
    "void main() {",
    "  vec2 uv = gl_FragCoord.xy * u_texel;",
    "  vec2 v = get(uv);",
    "  vec2 carried = get(uv - v * u_texel * 1.6);",
    "  vec2 around = (get(uv + vec2(u_texel.x, 0.0)) + get(uv - vec2(u_texel.x, 0.0)) + get(uv + vec2(0.0, u_texel.y)) + get(uv - vec2(0.0, u_texel.y))) * 0.25;",
    "  vec2 next = mix(carried, around, 0.2) * 0.993;",  // settles over several seconds
    "  vec2 d = uv - u_mouse; d.x *= u_aspect;",
    "  next += u_push * exp(-dot(d, d) * 160.0);",
    "  next = clamp(next, -1.0, 1.0);",
    "  gl_FragColor = vec4(u_packed > 0.5 ? next * 0.5 + 0.5 : next, 0.0, 1.0);",
    "}"
  ].join("\n");

  var DRAW = [
    "precision mediump float;",
    "uniform vec2 u_res; uniform float u_time; uniform vec3 u_base; uniform vec3 u_a; uniform vec3 u_b;",
    "uniform sampler2D u_flow; uniform float u_packed;",
    NOISE,
    "void main() {",
    "  vec2 uv = gl_FragCoord.xy / u_res;",
    "  float aspect = u_res.x / u_res.y;",
    "  vec2 flow = texture2D(u_flow, uv).xy; if (u_packed > 0.5) flow = flow * 2.0 - 1.0;",
    "  vec2 p = uv; p.x *= aspect;",
    "  p -= flow * vec2(aspect, 1.0) * 0.22;",  // the pointer's wake displaces the liquid
    "  float t = u_time * 0.05;",
    "  vec2 q = vec2(fbm(p * 1.4 + vec2(t, -t * 0.6)), fbm(p * 1.4 + vec2(5.2, 1.3) - t * 0.8));",
    "  vec2 r = vec2(fbm(p * 1.2 + 3.0 * q + vec2(1.7, 9.2) + t * 0.9), fbm(p * 1.2 + 3.0 * q + vec2(8.3, 2.8) - t * 0.7));",
    "  vec2 w = vec2(fbm(p + 2.5 * r + t * 0.4), fbm(p + 2.5 * r + vec2(4.1, 7.7) - t * 0.3));",
    "  float f = fbm(p * 1.05 + 2.6 * w);",
    "  vec3 col = mix(u_base, u_a, smoothstep(0.3, 0.85, f) * 0.85);",
    "  col = mix(col, u_b, smoothstep(0.35, 0.95, w.y) * 0.65);",
    "  col += pow(smoothstep(0.55, 0.95, f * 0.6 + w.x * 0.5), 3.0) * 0.18;",
    "  float edge = uv.y + (fbm(vec2(uv.x * 2.5 + t, uv.y * 2.0)) - 0.5) * 0.12;",  // a soft, slightly uneven fade
    "  gl_FragColor = vec4(col, smoothstep(0.0, 0.45, edge));",
    "}"
  ].join("\n");

  function shader(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  }
  function program(frag) {
    var vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, frag);
    if (!vs || !fs) return null;
    var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    return gl.getProgramParameter(pr, gl.LINK_STATUS) ? pr : null;
  }
  var drawProg = program(DRAW), simProg = program(SIM);
  if (!drawProg || !simProg) return;
  var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  function uniforms(pr, names) {
    var out = {}; names.forEach(function (n) { out[n] = gl.getUniformLocation(pr, n); }); return out;
  }
  var ud = uniforms(drawProg, ["u_res", "u_time", "u_base", "u_a", "u_b", "u_flow", "u_packed"]);
  var us = uniforms(simProg, ["u_prev", "u_texel", "u_mouse", "u_push", "u_aspect", "u_packed"]);
  function use(pr) {
    gl.useProgram(pr);
    var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  }

  // the field: two small textures, ping-ponged. half floats where the gpu can render to them,
  // otherwise bytes with the velocity packed into 0..1
  var SIM_W = 192, simH = 64;
  var half = gl.getExtension("OES_texture_half_float"), halfLinear = gl.getExtension("OES_texture_half_float_linear");
  var packed = 1;
  function target(type, w, h) {
    var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    var filter = type === gl.UNSIGNED_BYTE || halfLinear ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, type, null);
    var fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return ok ? { tex: tex, fb: fb } : null;
  }
  var fields = null;
  function makeFields(h) {
    simH = h;
    var a = null, b = null;
    if (half) { a = target(half.HALF_FLOAT_OES, SIM_W, simH); b = a && target(half.HALF_FLOAT_OES, SIM_W, simH); packed = 0; }
    if (!a || !b) { a = target(gl.UNSIGNED_BYTE, SIM_W, simH); b = target(gl.UNSIGNED_BYTE, SIM_W, simH); packed = 1; }
    if (!a || !b) return null;
    [a, b].forEach(function (f) {  // start at rest
      gl.bindFramebuffer(gl.FRAMEBUFFER, f.fb);
      gl.clearColor(packed ? 0.5 : 0, packed ? 0.5 : 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return [a, b];
  }

  var PALETTES = {  // site is stone + green; the band sits on bg-stone-100 / dark:bg-stone-900
    light: { base: [0.961, 0.961, 0.957], a: [0.62, 0.86, 0.69], b: [0.72, 0.84, 0.92] },
    dark: { base: [0.110, 0.098, 0.090], a: [0.10, 0.30, 0.19], b: [0.10, 0.20, 0.30] }
  };
  var colours = {};
  function palette() { colours = document.documentElement.classList.contains("dark") ? PALETTES.dark : PALETTES.light; }
  palette();
  new MutationObserver(function () { palette(); frame(performance.now()); }).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  function bandHeight() { return Math.ceil(hero.getBoundingClientRect().bottom + window.scrollY + 72); }
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var cssH = bandHeight();
    if (canvas.style.height !== cssH + "px") canvas.style.height = cssH + "px";
    var w = Math.max(1, Math.round(document.documentElement.clientWidth * dpr)), h = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    var wantH = Math.max(16, Math.round(SIM_W * h / w));
    if (!fields || wantH !== simH) fields = makeFields(wantH);
  }

  // the pointer: its position and how far it moved since the last frame
  var pointer = { x: 0, y: 0, dx: 0, dy: 0, has: false };
  window.addEventListener("pointermove", function (ev) {
    var r = canvas.getBoundingClientRect();
    if (ev.clientY < r.top || ev.clientY > r.bottom) { pointer.has = false; return; }
    var x = (ev.clientX - r.left) / r.width, y = 1 - (ev.clientY - r.top) / r.height;
    if (pointer.has) { pointer.dx += x - pointer.x; pointer.dy += y - pointer.y; }
    pointer.x = x; pointer.y = y; pointer.has = true;
  }, { passive: true });

  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var start = performance.now();
  function frame(now) {
    resize();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    if (fields && !still) {  // step the field
      use(simProg);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fields[1].fb); gl.viewport(0, 0, SIM_W, simH);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fields[0].tex);
      gl.uniform1i(us.u_prev, 0);
      gl.uniform2f(us.u_texel, 1 / SIM_W, 1 / simH);
      gl.uniform2f(us.u_mouse, pointer.x, pointer.y);
      var push = 6.0;  // movement in band widths per frame, turned into a push
      gl.uniform2f(us.u_push, Math.max(-1, Math.min(1, pointer.dx * push * canvas.width / canvas.height)), Math.max(-1, Math.min(1, pointer.dy * push)));
      gl.uniform1f(us.u_aspect, canvas.width / canvas.height);
      gl.uniform1f(us.u_packed, packed);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      fields.reverse();
      pointer.dx = 0; pointer.dy = 0;
    }
    use(drawProg);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fields ? fields[0].tex : null);
    gl.uniform1i(ud.u_flow, 0);
    gl.uniform1f(ud.u_packed, packed);
    gl.uniform2f(ud.u_res, canvas.width, canvas.height);
    gl.uniform1f(ud.u_time, still ? 12.0 : (now - start) / 1000);
    gl.uniform3fv(ud.u_base, colours.base); gl.uniform3fv(ud.u_a, colours.a); gl.uniform3fv(ud.u_b, colours.b);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // for the browser check: how stirred the field is right now (mean absolute velocity)
  window.__heroStir = function () {
    if (!fields) return 0;
    var px = new Uint8Array(SIM_W * simH * 4), sum = 0;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fields[0].fb);
    if (packed) {
      gl.readPixels(0, 0, SIM_W, simH, gl.RGBA, gl.UNSIGNED_BYTE, px);
      for (var i = 0; i < px.length; i += 4) sum += Math.abs(px[i] - 127.5) + Math.abs(px[i + 1] - 127.5);
      sum = sum / 127.5;
    } else {
      // half floats cannot be read back in webgl1: draw the field into a byte target first
      var probe = target(gl.UNSIGNED_BYTE, SIM_W, simH);
      use(simProg); gl.bindFramebuffer(gl.FRAMEBUFFER, probe.fb); gl.viewport(0, 0, SIM_W, simH);
      gl.bindTexture(gl.TEXTURE_2D, fields[0].tex);
      gl.uniform2f(us.u_push, 0, 0); gl.uniform1f(us.u_packed, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.readPixels(0, 0, SIM_W, simH, gl.RGBA, gl.UNSIGNED_BYTE, px);
      for (var j = 0; j < px.length; j += 4) sum += (px[j] + px[j + 1]) / 255;  // negative halves clamp to 0
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return sum / (SIM_W * simH);
  };

  var visible = true, running = false;
  function loop(now) {
    if (!visible || document.hidden) { running = false; return; }
    frame(now);
    requestAnimationFrame(loop);
  }
  function wake() { if (!running && !still && visible && !document.hidden) { running = true; requestAnimationFrame(loop); } }

  document.body.insertBefore(canvas, document.body.firstChild);
  canvas.style.cssText = "position:absolute;top:0;left:0;width:100%;z-index:-1;display:block;pointer-events:none";
  frame(performance.now());
  if (window.ResizeObserver) new ResizeObserver(function () { frame(performance.now()); }).observe(hero);
  if (still) { window.addEventListener("resize", function () { frame(performance.now()); }); return; }
  if (window.IntersectionObserver) {
    new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; wake(); }).observe(canvas);
  }
  document.addEventListener("visibilitychange", wake);
  wake();
  window.__heroLive = true;
})();
