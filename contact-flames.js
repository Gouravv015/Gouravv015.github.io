// Contact tiles as Shader Cards (after React Bits Pro's Shader Card): a luminous flame in each brand's colour, each a
// different height, rises up from the bottom edge while the tile is hovered, swaying and flickering and fading out
// toward the top so the text stays readable; it sinks away after. Hover also tilts the card and lights its border
// (Border Glow) in the brand's colour.
// One WebGL context draws all four flames in turn and copies each into its tile's own 2D canvas, so the tiles can
// tilt in CSS 3D without needing four GL contexts. Runs only while the section is on screen.
import { LOW } from "./perf.js";

// The flame (the earlier look): noise streaming upward and warped into tongues, with a soft glowing body, bright
// edges, fine contour lines, bloom, a slow pulse and grain, fading out toward the top.
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uRise, uSeed, uSize, uLean; // uLean: <0 the flame piles up on the left, >0 on the right
uniform vec3 uMouse; // xy: the pointer in pixels (bottom-left origin), z: 0..1 how present it is
uniform vec3 uColor, uHi;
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
  float h = 0.4 * uRise * uSize;                            // how high it reaches: about half the card, each tile its own
  float body = n * 1.25 - p.y / max(h, 0.001) - abs(p.x - uLean * 0.3) * 0.45 + uLean * p.x * 1.1 + 0.35;
  // the pointer thins the flame a little around it: blended in, not a hard clearing
  float md = length(gl_FragCoord.xy - uMouse.xy) / uRes.y, mr = 0.11 + 0.02 * sin(t * 2.0); // radius: ~11% of the card's height, breathing
  body -= uMouse.z * 0.28 * (1.0 - smoothstep(0.0, mr * 2.0, md));
  float fill = smoothstep(-0.15, 0.95, body);                // soft, glowing body, not a solid shape
  float rim = smoothstep(-0.1, 0.1, body) * (1.0 - smoothstep(0.1, 0.45, body)); // luminous edge
  float lines = 1.0 - smoothstep(0.0, 0.07, abs(fract(n * 7.0 - t * 0.15) - 0.5) - 0.42); // contour lines
  float bloom = smoothstep(-0.7, 0.3, body) * 0.3;
  float flash = 0.85 + 0.15 * sin(t * 2.3) * sin(t * 1.7);  // the slow pulse
  vec3 col = uColor * (fill * 0.95 + bloom) + uHi * (rim * 0.6 + lines * fill * 0.14);
  col *= flash;
  col += (hash(gl_FragCoord.xy + fract(t) * 91.0) - 0.5) * 0.09 * fill;     // grain
  col *= 1.0 - smoothstep(0.38, 0.7, uv.y);               // fade toward the top: the text lives there
  col = 1.0 - exp(-col * 1.3);                              // soft roll-off instead of clipping to flat colour
  gl_FragColor = vec4(col, max(col.r, max(col.g, col.b))); // light only (premultiplied): the glass tile shows round it
}`;
const VERT = "attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }";

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

// Border Glow's CSS variables for one colour (the same recipe drum.js uses for the work cards)
function borderGlowVars(hexColor) {
  const [r, g, b] = hex(hexColor), mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = Math.round((h * 60 + 360) % 360);
  const sat = d ? 90 : 0, lum = 72;
  const tint = (k) => "#" + hex(hexColor).map((v) => Math.round((v + (1 - v) * k) * 255).toString(16).padStart(2, "0")).join("");
  const vars = { "--card-bg": "rgba(22, 22, 26, .42)", /* frosted glass, as the footer */ "--edge-sensitivity": 30, "--border-radius": "12px", "--glow-padding": "40px", "--cone-spread": 25, "--fill-opacity": 0.5 };
  ["", "-60", "-50", "-40", "-30", "-20", "-10"].forEach((k, i) => (vars[`--glow-color${k}`] = `hsl(${h}deg ${sat}% ${lum}% / ${[100, 60, 50, 40, 30, 20, 10][i]}%)`));
  const colors = [tint(0.35), tint(0.6), hexColor];
  const pos = ["80% 55%", "69% 34%", "8% 6%", "41% 38%", "86% 85%", "82% 18%", "51% 4%"], map = [0, 1, 2, 0, 1, 2, 1];
  ["one", "two", "three", "four", "five", "six", "seven"].forEach((k, i) => (vars[`--gradient-${k}`] = `radial-gradient(at ${pos[i]}, ${colors[map[i]]} 0px, transparent 50%)`));
  vars["--gradient-base"] = `linear-gradient(${colors[0]} 0 100%)`;
  return Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(";");
}

export function initFlames(section) {
  // every visit deals each tile a different flame: heights from low to tall and leans from left to right, shuffled
  // separately (so a tall one isn't always the one leaning right), each nudged a little more at random
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const heights = shuffle([0.6, 0.85, 1.08, 1.32]), leans = shuffle([-0.45, -0.15, 0.15, 0.45]);
  const looks = heights.map((h, i) => ({ size: h + (Math.random() - 0.5) * 0.1, lean: leans[i] + (Math.random() - 0.5) * 0.1 }));
  const tiles = [...section.querySelectorAll(".contact3d__links a")].map((a, i) => {
    const color = hex(getComputedStyle(a.parentElement).getPropertyValue("--brand").trim());
    return { a, canvas: a.querySelector(".c-flame"), ctx: null, color, hi: color.map((v) => v + (1 - v) * 0.55), size: looks[i].size, lean: looks[i].lean, // a lighter tone for the edges; this tile's own (random) flame
       seed: Math.random() * 100, rise: 0, hover: 0, drawn: false, tiltX: 0, tiltY: 0 };
  });
  const gl = document.createElement("canvas").getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true });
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
  const u = Object.fromEntries(["uRes", "uTime", "uRise", "uSize", "uLean", "uSeed", "uColor", "uHi", "uMouse"].map((n) => [n, gl.getUniformLocation(prog, n)]));
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dpr = Math.min(devicePixelRatio, LOW ? 1 : 1.5);

  // Border Glow (React Bits), as on the work cards, in each brand's colour: same CSS (style.css .border-glow-card)
  for (const tl of tiles) tl.a.style.cssText += ";" + borderGlowVars(getComputedStyle(tl.a.parentElement).getPropertyValue("--brand").trim());

  // hover: tilt toward the pointer (up to 8deg), the flame rises, and the border lights up near the pointer
  for (const tl of tiles) {
    tl.a.addEventListener("pointermove", (e) => {
      const r = tl.a.getBoundingClientRect();
      const cx = r.width / 2, cy = r.height / 2, dx = e.clientX - r.left - cx, dy = e.clientY - r.top - cy;
      const kx = dx ? cx / Math.abs(dx) : Infinity, ky = dy ? cy / Math.abs(dy) : Infinity; // edge proximity + angle, as the component computes them
      let ang = Math.atan2(dy, dx) * (180 / Math.PI) + 90; if (ang < 0) ang += 360;
      tl.a.style.setProperty("--edge-proximity", (Math.min(Math.max(1 / Math.min(kx, ky), 0), 1) * 100).toFixed(2));
      tl.a.style.setProperty("--cursor-angle", `${ang.toFixed(2)}deg`);
      tl.tiltY = ((e.clientX - r.left) / r.width - 0.5) * 16; // tilt: up to 8deg each way
      tl.tiltX = -((e.clientY - r.top) / r.height - 0.5) * 16;
      tl.hover = 1;
      const c = tl.canvas.getBoundingClientRect(); // the pointer in the flame canvas' pixels, y up
      tl.mx = (e.clientX - c.left) * (tl.canvas.width / c.width); tl.my = (c.bottom - e.clientY) * (tl.canvas.height / c.height);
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
      // the flame only burns while the tile is hovered: it rises up from the bottom edge, and sinks back after
      const goal = tl.hover;
      tl.rise = reduce ? goal : tl.rise + (goal - tl.rise) * (1 - Math.exp(-dt * (goal ? 4 : 3.2)));
      tl.a.style.transform = `perspective(900px) rotateX(${tl.tiltX.toFixed(2)}deg) rotateY(${tl.tiltY.toFixed(2)}deg)`;
      if (tl.rise < 0.02 && !goal) { // out: nothing to draw
        if (tl.drawn) { tl.ctx.clearRect(0, 0, tl.canvas.width, tl.canvas.height); tl.drawn = false; }
        continue;
      }
      tl.drawn = true;
      const w = tl.canvas.width, h = tl.canvas.height;
      gl.canvas.width !== w && (gl.canvas.width = w); gl.canvas.height !== h && (gl.canvas.height = h);
      gl.viewport(0, 0, w, h);
      gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uTime, time); gl.uniform1f(u.uRise, tl.rise); gl.uniform1f(u.uSize, tl.size); gl.uniform1f(u.uLean, tl.lean); gl.uniform3f(u.uMouse, tl.mx || 0, tl.my || 0, tl.hover); gl.uniform1f(u.uSeed, tl.seed);
      gl.uniform3fv(u.uColor, tl.color); gl.uniform3fv(u.uHi, tl.hi);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      tl.ctx.clearRect(0, 0, w, h); // the flame has see-through parts now, so wipe the last frame first
      tl.ctx.drawImage(gl.canvas, 0, 0);
    }
  };
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf) { last = 0; raf = requestAnimationFrame(frame); }
  }, { threshold: 0.3 }).observe(section);
}
