document.documentElement.classList.add("js");
document.getElementById("year").textContent = new Date().getFullYear();

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Preloader: count to 100 over a minimum time, but don't finish until the hero's 3D face
// (hero-ascii.js) is ready, so the hero never appears without it. Only the face is waited for:
// the rest of the page (logos, fonts, keyboard) keeps loading behind the hero.
const loader = document.getElementById("loader");
const pct = document.getElementById("loader-pct");
const MIN = reduce ? 500 : 2400;
const t0 = performance.now();
let heroReady = !!window.__heroReady;
addEventListener("hero:ready", () => (heroReady = true));
setTimeout(() => (heroReady = true), 7000); // never trap the visitor if something stalls

// Reloads always start at the top, with the preloader and the hero, not mid-page.
if ("scrollRestoration" in history) history.scrollRestoration = "manual";
scrollTo(0, 0);

// Mood swings: one cutout frame per stage of loading (assets/moods, made by tools/cutout.py).
// A frame that hasn't loaded yet falls back to the first one.
const MOODS = ["1-neutral", "2-bored", "3-impatient", "4-excited", "5-wink"];
const mood = document.getElementById("mood");
const FALLBACK = mood.src;
const frames = MOODS.map((name) => {
  const img = new Image();
  img.src = `assets/moods/${name}.webp`;
  return img;
});
let current = FALLBACK;
function showMood(p) {
  const f = frames[Math.min(Math.floor(p * MOODS.length), MOODS.length - 1)];
  const src = f.complete && f.naturalWidth ? f.src : FALLBACK; // swaps in late-loading frames too
  if (src === current) return;
  current = mood.src = src;
  jitter(4);
}
// Stop-motion "boil": re-place the cutout a little every ~150ms, like hand-animated paper.
function jitter(deg) {
  const r = () => Math.random() * 2 - 1;
  mood.style.transform = `translate(${r() * 3}px, ${r() * 3}px) rotate(${r() * deg}deg)`;
}
const boil = reduce ? 0 : setInterval(() => jitter(1.5), 150);

// The counter travels left -> right along the bottom with the progress, speeding up as it goes.
// Moved with a GPU transform (no layout), and the counter's width is measured once per digit count
// instead of every frame.
const widths = {};
function travel(p) {
  const eased = reduce ? 1 : p * p; // ease-in: starts slow, accelerates
  const len = pct.textContent.length;
  widths[len] ??= pct.offsetWidth;
  // flush with the left edge at 0%, flush with the right edge at 100%
  pct.style.transform = `translate3d(${eased * Math.max(0, innerWidth - widths[len])}px,0,0)`;
}
addEventListener("resize", () => { for (const k in widths) delete widths[k]; });

const hold = new URLSearchParams(location.search).has("hold"); // debug: ?hold keeps the loader up
// Driven by a timer, not requestAnimationFrame: on a first visit the GPU is busy compiling the 3D
// scenes and the browser can stop handing out animation frames, which froze the counter.
// Runs on animation frames for smoothness, with a timer as backup: on a first visit the GPU can be busy
// compiling the 3D scene and stop handing out frames, which used to freeze the counter.
let lastStep = 0;
const ticker = setInterval(() => { if (performance.now() - lastStep > 80) step(performance.now()); }, 50);
(function loop() { if (!step.done) { step(performance.now()); requestAnimationFrame(loop); } })();
function step(now) {
  lastStep = now;
  const q = (now - t0) / MIN;
  // still waiting at 90%: keep creeping toward 99 so it never looks frozen
  const p = heroReady ? Math.min(q, 1) : q < 0.9 ? q : 0.99 - 0.09 * Math.exp(-(q - 0.9) * 1.5);
  const n = String(Math.round(p * 100));
  if (pct.textContent !== n) pct.textContent = n;
  showMood(p);
  travel(p);
  if (p < 1 || hold || step.done) return;
  step.done = true;
  clearInterval(ticker);
  setTimeout(() => { // hold the final (wink) frame for a beat, then slide away
    clearInterval(boil);
    document.body.classList.remove("loading");
    loader.classList.add("done");
    dispatchEvent(new Event("loader:done"));
    setTimeout(() => loader.remove(), 900);
    loadKeyboard();
  }, 600);
}

// The 3D keyboard (keyboard.js) is heavy for the GPU, so it isn't built during the preloader.
const V = new URL(document.currentScript.src).search; // same cache-bust as this file
// Loaded in the first idle moment after the preloader (not when you scroll near it), so building the scene never
// lands in the middle of a scroll; keyboard.js then warms its GPU work up in small idle slices.
function loadKeyboard() {
  const go = () => import(`./keyboard.js${V}`);
  if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 1200);
}

const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add("in");
    io.unobserve(e.target);
  }
}, { threshold: 0.15 });

document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

// Hero -> About -> Work, matching armaankachhawadev.vercel.app:
//  - the hero scrolls away as one rectangle that shrinks, tilts and rounds;
//  - About scrolls in and its statement fills with colour word by word as you read down;
//  - then About holds in frame and shrinks + tilts away the same way while Work slides up over it.
{
  const hero = document.getElementById("top"), statement = document.getElementById("statement");
  // wrap every word (and each tag as a whole) so the fill can step through them in reading order
  const units = [];
  (function wrap(node) {
    for (const n of [...node.childNodes]) {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const part of n.textContent.split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { frag.append(part); continue; }
          const w = document.createElement("span");
          w.className = "w"; w.textContent = part; units.push(w); frag.append(w);
        }
        n.replaceWith(frag);
      } else if (n.classList?.contains("tag")) units.push(n);
      else if (n.nodeType === 1 && n.getAttribute("aria-hidden") !== "true") wrap(n);
    }
  })(statement);
  const clamp = (v) => Math.min(1, Math.max(0, v));
  function update() { // run straight from the scroll event (no rAF hop, which a busy GPU can stall)
    const h = innerHeight;
    const p = clamp(scrollY / h), e = 1 - (1 - p) ** 2; // hero: 0 at the top, 1 one screen down
    hero.style.transform = `translateY(${0.3 * h * e}px) scale(${1 - 0.3 * e}) rotate(${7 * e}deg)`;
    hero.style.borderRadius = `${40 * e}px`;
    hero.style.outlineColor = `rgba(255,255,255,${0.18 * Math.min(1, p * 4)})`;
    const r = statement.getBoundingClientRect(); // fill runs while the statement crosses the screen
    fill(clamp((h * 0.85 - r.top) / (r.height + h * 0.3)));
  }
  // Photo frame: once every word is lit (and the last tag has popped), the frame opens in the middle of the
  // statement and the text flows around it. CSS can't float something in the middle of a paragraph, so each
  // line the frame covers gets an inline spacer as wide as the gap, inserted at the first word that would run
  // into the frame.
  const card = document.querySelector(".about-card");
  let holeOpen = false, holeTimer = 0;
  const holes = () => [...statement.querySelectorAll(".about-hole")];
  const topLevel = (n) => { while (n.parentNode !== statement) n = n.parentNode; return n; };
  // The sticker's outline, slice by slice down the card: [left, right] as fractions of its width, measured from the
  // image's alpha and turned by the card's -5deg tilt, so each line's gap is only as wide as the robot is at that
  // height (the text runs in round its head, body and legs, not round a box). null until the image has loaded.
  const SLICES = 80, TILT = (-5 * Math.PI) / 180;
  let outline = null;
  const stickerImg = card?.querySelector("img");
  function measureOutline() {
    const w = 120, h = Math.round((w * stickerImg.naturalHeight) / stickerImg.naturalWidth), ar = h / w;
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h }), x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(stickerImg, 0, 0, w, h);
    const a = x.getImageData(0, 0, w, h).data, rows = Array.from({ length: SLICES }, () => [Infinity, -Infinity]);
    const cs = Math.cos(TILT), sn = Math.sin(TILT);
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) {
      if (a[(yy * w + xx) * 4 + 3] < 160) continue; // the robot and its paper edge, not the soft shadow
      const px = (xx + 0.5) / w - 0.5, py = ((yy + 0.5) / h - 0.5) * ar; // about the centre, in card widths
      const fx = px * cs - py * sn + 0.5, fy = (px * sn + py * cs) / ar + 0.5; // turned as the card is
      const r = Math.floor(fy * SLICES);
      if (r >= 0 && r < SLICES) { rows[r][0] = Math.min(rows[r][0], fx); rows[r][1] = Math.max(rows[r][1], fx); }
    }
    outline = rows;
  }
  if (stickerImg) {
    if (stickerImg.complete && stickerImg.naturalWidth) measureOutline();
    else stickerImg.addEventListener("load", () => { measureOutline(); relayout(); }, { once: true });
  }
  // how far the sticker reaches across the text between heights t and b (relative to the card's top): [left, right] in
  // fractions of its width, or null where it doesn't reach that line at all
  const reach = (t, b, H) => {
    if (!outline) return t < H && b > 0 ? [0, 1] : null;
    let l = Infinity, r = -Infinity;
    for (let i = Math.max(0, Math.floor((t / H) * SLICES)); i <= Math.min(SLICES - 1, Math.ceil((b / H) * SLICES)); i++) { l = Math.min(l, outline[i][0]); r = Math.max(r, outline[i][1]); }
    return l <= r ? [l, r] : null;
  };
  function carve(imgTop, cx) {
    holes().forEach((h) => { h.nextSibling?.nodeType === 3 && h.nextSibling.remove(); h.remove(); });
    const fs = parseFloat(getComputedStyle(statement).fontSize), W = card.offsetWidth, H = card.offsetHeight, gap = fs * 0.3;
    const x0 = cx - W / 2, done = []; // baselines of lines already gapped (a unit's middle sits ~.35em above its baseline)
    const span = (u) => { // this line's gap, hugging the sticker's outline at the line's height
      const t = u.offsetTop - imgTop, ext = reach(t - gap * 0.4, t + u.offsetHeight + gap * 0.4, H);
      return ext && [x0 + ext[0] * W - gap, x0 + ext[1] * W + gap];
    };
    for (let guard = 0; guard < 30; guard++) {
      let at = null;
      const u = units.find((u) => {
        const t = u.offsetTop, b = t + u.offsetHeight;
        if (done.some((y) => y - (t + b) / 2 > -fs * 0.2 && y - (t + b) / 2 < fs * 0.7)) return false;
        const g = span(u);
        return g && u.offsetLeft + u.offsetWidth > g[0] && (at = g);
      });
      if (!u) break;
      const sp = Object.assign(document.createElement("span"), { className: "about-hole" });
      sp.setAttribute("aria-hidden", "true");
      topLevel(u).before(sp, " ");
      sp.style.width = `${Math.max(0, at[1] - sp.offsetLeft)}px`;
      done.push(sp.offsetTop); // the 1px spacer sits on its line's baseline
    }
  }
  function layoutHole() { // run with transitions off; leaves the spacers at their final widths
    const narrow = matchMedia("(max-width: 700px)").matches;
    statement.classList.toggle("holed", !narrow);
    if (narrow) return carve(-1e9, 0);
    // like the sketch: the frame's top lines up with the first line, just after "I build", and the lines
    // below run past it on both sides and then underneath it
    const imgTop = -parseFloat(getComputedStyle(statement).fontSize) * 0.1, cx = statement.clientWidth * 0.4;
    carve(imgTop, cx);
    card.style.top = `${imgTop}px`;
    card.style.left = `${cx}px`;
  }
  function openHole() {
    statement.classList.add("measuring");
    layoutHole();
    const widths = holes().map((h) => h.style.width);
    holes().forEach((h) => (h.style.width = "0px"));
    statement.classList.remove("holed");
    void statement.offsetWidth;
    statement.classList.remove("measuring");
    requestAnimationFrame(() => {
      if (!holeOpen) return;
      statement.classList.toggle("holed", !matchMedia("(max-width: 700px)").matches);
      holes().forEach((h, i) => (h.style.width = widths[i]));
      card.classList.add("show");
    });
  }
  function closeHole() {
    card.classList.remove("show");
    statement.classList.remove("holed");
    holes().forEach((h) => (h.style.width = "0px"));
    holeTimer = setTimeout(() => !holeOpen && holes().forEach((h) => { h.nextSibling?.nodeType === 3 && h.nextSibling.remove(); h.remove(); }), 700);
  }
  const fill = (q) => {
    const n = Math.round(q * units.length); units.forEach((u, i) => u.classList.toggle("lit", i < n));
    const full = n >= units.length;
    if (!card || full === holeOpen) return;
    holeOpen = full; clearTimeout(holeTimer);
    if (full) holeTimer = setTimeout(openHole, reduce ? 0 : 450); // after the last tag has popped open
    else closeHole();
  };
  const relayout = () => { if (holeOpen && card.classList.contains("show")) { statement.classList.add("measuring"); layoutHole(); void statement.offsetWidth; statement.classList.remove("measuring"); } };
  let lastHoleW = innerWidth;
  addEventListener("resize", () => { if (innerWidth !== lastHoleW) { lastHoleW = innerWidth; relayout(); } });
  document.fonts?.ready.then(relayout);
  if (reduce) fill(1);
  else if (window.gsap && window.ScrollTrigger && window.Lenis) {
    // Lenis smooths the scroll itself; GSAP ScrollTrigger drives everything below off it
    gsap.registerPlugin(ScrollTrigger);
    // the long exponential glide premium sites use: quick to respond, slow to settle, never bouncy
    const lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), wheelMultiplier: 1, touchMultiplier: 1.4, anchors: { offset: 0, duration: 1.6 } });
    ScrollTrigger.config({ ignoreMobileResize: true }); // phone address bars showing/hiding shouldn't re-measure (and jump) the page
    window.lenis = lenis; // handy for scrollTo from the console
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    if (document.body.classList.contains("loading")) { lenis.stop(); addEventListener("loader:done", () => lenis.start(), { once: true }); }
    // re-measure once the loader is gone and the web fonts are in (both change the page's layout)
    addEventListener("loader:done", () => ScrollTrigger.refresh(), { once: true });
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    // Like the reference: the hero isn't held, it scrolls up and away while it shrinks, tilts and rounds
    // its corners; About's content only rises in once the card has left the screen.
    gsap.fromTo(hero, { y: 0, scale: 1, rotation: 0, borderRadius: 0, outlineColor: "rgba(255,255,255,0)" }, {
      y: () => innerHeight * 0.3, scale: 0.7, rotation: 7, borderRadius: 40, outlineColor: "rgba(255,255,255,0.18)", ease: "power1.out",
      scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 0.4, invalidateOnRefresh: true },
    });
    // word fill: from when the statement comes up the screen until the About screen reaches the top
    ScrollTrigger.create({
      trigger: statement, start: "top 85%", endTrigger: ".about-inner", end: "top top",
      onUpdate: (st) => fill(st.progress), onRefresh: (st) => fill(st.progress),
    });
    // exit: About isn't held; it scrolls up off the screen gradually, shrinking and tilting as it goes
    // (the same move as the hero), so it leaves bit by bit rather than all at once
    const aboutOut = gsap.fromTo(".about-inner", { scale: 1, rotation: 0, y: 0 }, {
      scale: 0.65, rotation: 6, y: 0, ease: "power1.out", // no downward drift: it leaves at scroll speed
      scrollTrigger: { trigger: ".about-inner", start: "top top", end: "bottom top", scrub: 0.6, invalidateOnRefresh: true },
    });
    // Work: each line of the title rolls over a drum as it passes through the screen (after the "What I've done"
    // heading on gouravv015.github.io/masihuddin-portfolio): it comes up from below tipped back, faces you in the
    // middle, and tips away over the top
    const titleLines = [...document.querySelectorAll(".work-title span")];
    let titleOn = false, titleTop = NaN;
    ScrollTrigger.create({ trigger: ".work-title", start: "top bottom", end: "bottom top", onToggle: (st) => (titleOn = st.isActive) });
    gsap.ticker.add(() => {
      if (!titleOn) return;
      const top = titleLines[0].parentElement.getBoundingClientRect().top;
      if (top === titleTop) return;
      titleTop = top;
      const R = innerHeight * 0.62; // the drum's radius
      titleLines.forEach((el) => {
        const d = top + el.offsetTop + el.offsetHeight / 2 - innerHeight / 2, n = d / R, a = gsap.utils.clamp(-1.55, 1.55, n);
        el.style.transform = `perspective(1200px) translate3d(0, ${(R * Math.sin(a) - d).toFixed(1)}px, ${(R * Math.cos(a) - R).toFixed(1)}px) rotateX(${(-a).toFixed(4)}rad)`;
        el.style.opacity = Math.abs(n) > 1.5 ? "0" : (0.35 + 0.65 * Math.cos(a)).toFixed(3);
      });
    });
    // after a re-measure GSAP can keep a stale frame: nudge so it redraws at its trigger's real progress
    ScrollTrigger.addEventListener("refresh", () => { const p = aboutOut.scrollTrigger.progress; aboutOut.progress(p > 0.5 ? p - 0.01 : p + 0.01).progress(p); });
  } else { // CDN didn't load: same effect straight off native scroll
    addEventListener("scroll", update, { passive: true }); addEventListener("resize", update); update();
  }
}

// Nav: shrink into the compact pill once the page has scrolled a little; phone menu; Pill Nav's fill size and the dot
// under the section you're in (a spring, as in React Bits' Pill Nav: k 360, bounce 0.3)
{
  const nav = document.getElementById("nav");
  if (nav) {
    const compact = () => nav.classList.toggle("is-compact", scrollY > 120);
    addEventListener("scroll", compact, { passive: true }); compact();
    const toggle = nav.querySelector(".nav__toggle"), pn = nav.querySelector(".pn"), links = [...nav.querySelectorAll(".pn__item")];
    const setOpen = (open) => { nav.classList.toggle("is-open", open); toggle.setAttribute("aria-expanded", open); };
    toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
    links.forEach((a) => a.addEventListener("click", () => setOpen(false)));
    addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
    // the hover fill: a circle just big enough to cover the pill from the middle of its bottom edge
    const sizeFills = () => links.forEach((a) => a.parentElement.style.setProperty("--pn-fill", `${Math.ceil(2 * Math.sqrt((a.offsetWidth / 2) ** 2 + a.offsetHeight ** 2)) + 2}px`));
    new ResizeObserver(sizeFills).observe(pn); sizeFills();
    // the dot
    const dot = nav.querySelector(".pn__dot"), dotState = { x: 0, v: 0, a: 0 };
    let active = -1, raf = 0, last = 0;
    const centre = () => (active < 0 ? null : links[active].parentElement.offsetLeft + links[active].offsetWidth / 2);
    const tick = (now) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016); last = now;
      const c = centre(), k = 360, bounce = 0.3;
      if (c != null) {
        if (dotState.a < 0.02) { dotState.x = c; dotState.v = 0; }
        else for (let i = 0, n = Math.ceil(dt / (1 / 240)), h = dt / n; i < n; i++) { dotState.v += (-k * (dotState.x - c) - 2 * (1 - 0.5 * bounce) * Math.sqrt(k) * dotState.v) * h; dotState.x += dotState.v * h; }
      }
      dotState.a += ((c == null ? 0 : 1) - dotState.a) * (1 - Math.exp(-dt / 0.1));
      const pull = Math.min(2.2, Math.abs(dotState.v) / 700);
      dot.style.transform = `translate3d(${dotState.x}px, 0, 0) scaleX(${1 + pull})`; dot.style.opacity = dotState.a;
      const busy = c == null ? dotState.a > 0.001 : Math.abs(dotState.x - c) > 0.05 || Math.abs(dotState.v) > 0.5 || dotState.a < 0.999;
      raf = busy ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
    nav.addEventListener("transitionend", kick); // the bar resizing moves the items
    links.forEach((a, i) => { // the dot turns dark while its item is hovered (the white fill covers it)
      a.addEventListener("pointerenter", () => pn.toggleAttribute("data-dot-lit", i === active));
      a.addEventListener("pointerleave", () => pn.removeAttribute("data-dot-lit"));
    });
    const byId = new Map(links.map((a, i) => [a.getAttribute("href").slice(1), i]));
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      active = byId.get(e.target.id) ?? -1;
      links.forEach((a, i) => (i === active ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
      kick();
    }), { rootMargin: "-45% 0px -50% 0px" });
    byId.forEach((_, id) => { const s = document.getElementById(id); if (s) io.observe(s); });
    addEventListener("scroll", () => { if (scrollY < innerHeight * 0.5 && active !== -1) { active = -1; links.forEach((a) => a.removeAttribute("aria-current")); kick(); } }, { passive: true });
  }
}
