// Contact tiles as Shader Cards (after React Bits Pro's Shader Card): on hover a luminous flame in the brand's colour
// rises up from the bottom edge, sways and flickers, with bright edges, fine contour lines, a soft bloom and film
// grain, fading out toward the top so the text stays readable; it sinks away when the pointer leaves. Hover also
// tilts the card toward the pointer.
// One WebGL context draws all four flames in turn and copies each into its tile's own 2D canvas, so the tiles can
// tilt in CSS 3D without needing four GL contexts. Runs only while the section is on screen.
import { LOW } from "./perf.js";

// The flame, with React Bits Pro Shader Card's default ("Violet" preset) settings, colours aside: width 320,
// height 400, speed 0.5, position Y 0, scale 4, branch intensity 2, vertical/horizontal extent 1.5, effect radius
// 0.9, effect boost 0.5, noise scale 1.5, width factor 1.5, wave 0.15, edge min 0 / max 1, falloff power 2,
// contours 1, flash 0.6, blur 4px (CSS, style.css), intensity 1, bloom 0.8, grain 0.25, fade 0.6, opacity 1,
// tilt 8deg, parallax 1, hover rise 1. Flame colour = highlight colour = the brand's colour.
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uRise, uHover, uSeed;
uniform vec3 uColor, uHi, uBg;
const float POS_Y = 0.0, SCALE = 4.0, BRANCH = 2.0, V_EXT = 1.5, H_EXT = 1.5, RADIUS = 0.9, BOOST = 0.5;
const float NOISE = 1.5, WIDTH = 1.5, WAVE = 0.15, EDGE_MIN = 0.0, EDGE_MAX = 1.0, FALLOFF = 2.0;
const float CONTOURS = 1.0, FLASH = 0.6, INTENSITY = 1.0, BLOOM = 0.8, GRAIN = 0.25, FADE = 0.6, OPACITY = 1.0, HOVER_RISE = 1.0;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.02 + 17.0; a *= 0.5; }
  return v;
}
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;                              // 0,0 = bottom left
  float t = uTime + uSeed;
  float rise = uRise * (1.0 + 0.25 * HOVER_RISE * uHover);       // hover: rises...
  vec2 p = vec2((uv.x - 0.5) * (uRes.x / uRes.y) / H_EXT, (uv.y - POS_Y) * 3.0 / (V_EXT * max(rise, 0.001))); // tip ~half way up, as in the demo
  p.x += sin(t * 1.3 + p.y * 4.0) * WAVE * p.y;                  // sway
  vec2 q = p * SCALE * 0.25 * NOISE;
  q.y -= t * 1.2;
  vec2 w = vec2(fbm(q + vec2(0.0, t * 0.3)), fbm(q + vec2(5.2, 1.3) - t * 0.2));
  float n = fbm(q + BRANCH * (w - 0.5));                         // branches: warped into tongues
  float width = RADIUS * WIDTH * 0.42 * (1.0 - p.y * 0.55);
  float shape = pow(clamp(1.0 - abs(p.x) / max(width, 0.01), 0.0, 1.0), FALLOFF) * clamp(1.0 - p.y * 0.8, 0.0, 1.0);
  float flame = shape * (0.6 + BOOST) + (n - 0.5) * 1.1;
  float edge = mix(EDGE_MIN, EDGE_MAX, clamp(p.y, 0.0, 1.0)) * 0.45 + 0.05; // edge threshold, base -> tip
  float body = smoothstep(edge, edge + 0.35, flame);
  float rim = smoothstep(edge - 0.05, edge + 0.04, flame) - smoothstep(edge + 0.04, edge + 0.22, flame);
  float lines = (1.0 - smoothstep(0.0, 0.06, abs(fract(n * 8.0 - t * 0.2) - 0.5) - 0.4)) * CONTOURS;
  float flash = 1.0 + FLASH * 0.6 * pow(max(0.0, sin(t * 0.9)), 8.0);
  vec3 col = uColor * body * 0.7 + uHi * (rim * 0.9 + lines * body * 0.2);
  col += uColor * BLOOM * smoothstep(edge - 0.45, edge + 0.3, flame) * 0.4;
  col *= INTENSITY * flash * (1.0 + 0.25 * HOVER_RISE * uHover); // ...brightens
  col += (hash(gl_FragCoord.xy + fract(t) * 91.0) - 0.5) * GRAIN * 0.35 * body;
  col *= 1.0 - smoothstep(1.0 - FADE, 1.0 - FADE * 0.3, uv.y);   // fades out below the top: the text lives there
  col = 1.0 - exp(-col * 1.2);
  gl_FragColor = vec4(uBg + col * (1.0 - uBg) * OPACITY, 1.0);
}`;
const VERT = "attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }";

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

export function initFlames(section) {
  const tiles = [...section.querySelectorAll(".contact3d__links a")].map((a, i) => {
    const color = hex(getComputedStyle(a.parentElement).getPropertyValue("--brand").trim());
    return { a, canvas: a.querySelector(".c-flame"), ctx: null, color, hi: color, seed: i * 13.7, rise: 0, hover: 0, drawn: false, tiltX: 0, tiltY: 0 };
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
  const u = Object.fromEntries(["uRes", "uTime", "uRise", "uHover", "uSeed", "uColor", "uHi", "uBg"].map((n) => [n, gl.getUniformLocation(prog, n)]));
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
    time += reduce ? 0 : dt * 0.5 * (anyHover ? 1.25 : 1); // speed 0.5; hover quickens it
    for (const tl of tiles) {
      if (!tl.ctx) continue;
      // the flame only burns while the tile is hovered: it rises up from the bottom edge, and sinks back after
      const goal = tl.hover;
      tl.rise = reduce ? goal : tl.rise + (goal - tl.rise) * (1 - Math.exp(-dt * (goal ? 2.6 : 3.2)));
      if (tl.rise < 0.02 && !goal) { // out: nothing to draw
        if (tl.drawn) { tl.ctx.clearRect(0, 0, tl.canvas.width, tl.canvas.height); tl.drawn = false; }
        tl.a.style.transform = `perspective(900px) rotateX(${tl.tiltX.toFixed(2)}deg) rotateY(${tl.tiltY.toFixed(2)}deg)`;
      tl.a.style.setProperty("--rx", tl.tiltX.toFixed(2)); tl.a.style.setProperty("--ry", tl.tiltY.toFixed(2)); // parallax (style.css)
        continue;
      }
      tl.drawn = true;
      tl.a.style.transform = `perspective(900px) rotateX(${tl.tiltX.toFixed(2)}deg) rotateY(${tl.tiltY.toFixed(2)}deg)`;
      tl.a.style.setProperty("--rx", tl.tiltX.toFixed(2)); tl.a.style.setProperty("--ry", tl.tiltY.toFixed(2)); // parallax (style.css)
      const w = tl.canvas.width, h = tl.canvas.height;
      gl.canvas.width !== w && (gl.canvas.width = w); gl.canvas.height !== h && (gl.canvas.height = h);
      gl.viewport(0, 0, w, h);
      gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uRise, Math.min(1, tl.rise)); gl.uniform1f(u.uHover, tl.rise); gl.uniform1f(u.uSeed, tl.seed);
      gl.uniform3fv(u.uColor, tl.color); gl.uniform3fv(u.uHi, tl.hi);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      tl.ctx.drawImage(gl.canvas, 0, 0);
    }
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { last = 0; raf = requestAnimationFrame(frame); }
  }, { threshold: 0.3 }).observe(section);
}
