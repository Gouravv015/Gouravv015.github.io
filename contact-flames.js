// Contact tiles as Shader Cards (after React Bits Pro's Shader Card): a luminous flame in each brand's colour, each a
// different height, rises into the card when it appears, sways and flickers, throwing up embers, fading out toward
// the top so the text stays readable. Hover tilts the card toward the pointer and stokes the flame.
// One WebGL context draws all four flames in turn and copies each into its tile's own 2D canvas, so the tiles can
// tilt in CSS 3D without needing four GL contexts. Runs only while the section is on screen.
import { LOW } from "./perf.js";

// The flame (the earlier look): noise streaming upward and warped into tongues, with a soft glowing body, bright
// edges, fine contour lines, bloom, a slow pulse and grain, fading out toward the top; plus rising embers.
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uRise, uSeed, uSize;
uniform vec3 uColor, uHi, uBg;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; }
  return v;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;                       // 0,0 = bottom left
  vec2 p = vec2((uv.x - 0.5) * uRes.x / uRes.y, uv.y);
  float t = uTime + uSeed;
  // the flame: noise that streams upward, warped so it splits into tongues and sways
  vec2 q = vec2(p.x * 1.5 + sin(t * 0.7 + p.y * 3.0) * 0.15 * p.y, p.y * 1.3 - t * 0.55);
  vec2 warp = vec2(fbm(q * 1.6 + t * 0.12), fbm(q * 1.6 - t * 0.1 + 5.2));
  float n = fbm(q * 2.2 + warp * 1.4);
  float h = 0.4 * uRise * uSize;                           // how high it reaches (each tile its own height)
  float body = n * 1.25 - p.y / max(h, 0.001) - abs(p.x) * 0.85 + 0.3;
  float fill = smoothstep(-0.15, 0.95, body);                // soft, glowing body, not a solid shape
  float rim = smoothstep(-0.1, 0.1, body) * (1.0 - smoothstep(0.1, 0.45, body)); // luminous edge
  float lines = 1.0 - smoothstep(0.0, 0.07, abs(fract(n * 7.0 - t * 0.15) - 0.5) - 0.42); // contour lines
  float bloom = smoothstep(-0.7, 0.3, body) * 0.3;
  float flash = 0.85 + 0.15 * sin(t * 2.3) * sin(t * 1.7);  // the slow pulse
  vec3 col = uColor * (fill * 0.95 + bloom) + uHi * (rim * 0.6 + lines * fill * 0.14);
  col *= flash;
  col += (hash(gl_FragCoord.xy + fract(t) * 91.0) - 0.5) * 0.09 * fill;     // grain
  col *= 1.0 - smoothstep(0.2, 0.62, uv.y);               // fade toward the top: the text lives there
  // embers: sparks that float up out of the flame, drifting and flickering, dimming as they rise
  for (int i = 0; i < 18; i++) {
    float fi = float(i);
    float r1 = hash(vec2(fi, uSeed)), r2 = hash(vec2(uSeed + 3.1, fi * 1.7)), r3 = hash(vec2(fi * 3.1, uSeed + 9.0));
    float life = fract(t * (0.12 + 0.22 * r2) + r1);
    vec2 ep = vec2((r3 - 0.5) * 0.9 * uRes.x / uRes.y + sin(t * 1.7 + fi * 2.3) * 0.05 * life, life * (h * 1.7 + 0.12));
    float d = length(p - ep);
    float glow = (smoothstep(0.009, 0.0, d) + exp(-d * 70.0) * 0.45) * (1.0 - life) * smoothstep(0.0, 0.08, life);
    glow *= 0.6 + 0.4 * sin(t * 9.0 + fi * 5.0);           // flicker
    col += mix(uHi, vec3(1.0), 0.35) * glow * uRise;
  }
  col = 1.0 - exp(-col * 1.3);                              // soft roll-off instead of clipping to flat colour
  gl_FragColor = vec4(uBg + col * (1.0 - uBg), 1.0);
}`;
const VERT = "attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }";

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export function initFlames(section) {
  const tiles = [...section.querySelectorAll(".contact3d__links a")].map((a, i) => {
    const color = hex(getComputedStyle(a.parentElement).getPropertyValue("--brand").trim());
    return { a, canvas: a.querySelector(".c-flame"), ctx: null, color, hi: color.map((v) => v + (1 - v) * 0.55), size: 0.7 + Math.random() * 0.45, // a lighter tone for the edges; a random height each visit
       seed: i * 13.7, rise: 0, target: 0, hover: 0, tiltX: 0, tiltY: 0 };
  });
  const gl = document.createElement("canvas").getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl || !tiles.length) return; // no WebGL: the tiles stay plain dark cards
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(["uRes", "uTime", "uRise", "uSize", "uSeed", "uColor", "uHi", "uBg"].map((n) => [n, gl.getUniformLocation(prog, n)]));
  gl.uniform3f(u.uBg, 0.086, 0.086, 0.102); // the tile's #16161a
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dpr = Math.min(devicePixelRatio, LOW ? 1 : 1.5);

  // hover: tilt toward the pointer (up to 8deg) and stoke the flame
  for (const tl of tiles) {
    tl.a.addEventListener("pointermove", (e) => {
      const r = tl.a.getBoundingClientRect();
      tl.tiltY = ((e.clientX - r.left) / r.width - 0.5) * 16; // tilt: up to 8deg each way
      tl.tiltX = -((e.clientY - r.top) / r.height - 0.5) * 16;
      tl.hover = 1;
    });
    tl.a.addEventListener("pointerleave", () => { tl.hover = 0; tl.tiltX = tl.tiltY = 0; });
  }

  const size = () => {
    for (const tl of tiles) {
      const w = Math.max(1, Math.round(tl.canvas.clientWidth * dpr)), h = Math.max(1, Math.round(tl.canvas.clientHeight * dpr));
      if (tl.canvas.width !== w || tl.canvas.height !== h) { tl.canvas.width = w; tl.canvas.height = h; tl.ctx = tl.canvas.getContext("2d"); }
    }
  };
  new ResizeObserver(size).observe(section.querySelector(".contact3d__links"));
  size();

  let visible = false, raf = 0, last = 0, time = 0, lastDraw = 0;
  const frame = (now) => {
    raf = visible ? requestAnimationFrame(frame) : 0;
    if (LOW && now - lastDraw < 33) return; // ~30fps is plenty on weaker devices
    lastDraw = now;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
    const anyHover = tiles.some((tl) => tl.hover);
    time += reduce ? 0 : dt * 0.5 * (anyHover ? 1.3 : 1); // hover quickens it
    for (const tl of tiles) {
      if (!tl.ctx) continue;
      // the flame rises in when the section appears, and burns higher and brighter while the tile is hovered
      const goal = tl.target * (1 + tl.hover * 0.35);
      tl.rise = reduce ? goal : tl.rise + (goal - tl.rise) * (1 - Math.exp(-dt * (tl.hover ? 4 : 1.8)));
      tl.a.style.transform = `perspective(900px) rotateX(${tl.tiltX.toFixed(2)}deg) rotateY(${tl.tiltY.toFixed(2)}deg)`;
      const w = tl.canvas.width, h = tl.canvas.height;
      gl.canvas.width !== w && (gl.canvas.width = w); gl.canvas.height !== h && (gl.canvas.height = h);
      gl.viewport(0, 0, w, h);
      gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uRise, tl.rise); gl.uniform1f(u.uSize, tl.size); gl.uniform1f(u.uSeed, tl.seed);
      gl.uniform3fv(u.uColor, tl.color); gl.uniform3fv(u.uHi, tl.hi);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      tl.ctx.drawImage(gl.canvas, 0, 0);
    }
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) { for (const tl of tiles) tl.target = 1; if (!raf) { last = 0; raf = requestAnimationFrame(frame); } } // the flames rise in
    else for (const tl of tiles) { tl.target = 0; tl.rise = 0; } // and rise again next time
  }, { threshold: 0.3 }).observe(section);
}
