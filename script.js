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
  const card = document.querySelector(".about-card");
  const fill = (q) => {
    const n = Math.round(q * units.length); units.forEach((u, i) => u.classList.toggle("lit", i < n));
    card?.classList.toggle("show", n >= units.length); // pops up once every word is lit
  };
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
      trigger: statement, start: "top 85%", endTrigger: ".about-inner", end: "top 20%", // finishes a little early so the card pops while About is still in frame
      onUpdate: (st) => fill(st.progress), onRefresh: (st) => fill(st.progress),
    });
    // exit: About isn't held; it scrolls up off the screen gradually, shrinking and tilting as it goes
    // (the same move as the hero), so it leaves bit by bit rather than all at once
    const aboutOut = gsap.fromTo(".about-inner", { scale: 1, rotation: 0, y: 0 }, {
      scale: 0.65, rotation: 6, y: 0, ease: "power1.out", // no downward drift: it leaves at scroll speed
      scrollTrigger: { trigger: ".about-inner", start: "top top", end: "bottom top", scrub: 0.6, invalidateOnRefresh: true },
    });
    // Work: the title arrives blown up so its first line ("THINGS I'VE") spans the screen exactly edge to
    // edge, centred; once its screen is in place, scrolling on shrinks it down to its real size
    const firstLine = document.querySelector(".work-title span");
    const workTitle = document.querySelector(".work-title");
    const lineMid = () => firstLine.offsetTop + firstLine.offsetHeight / 2; // first line's centre inside the title
    const workIn = gsap.fromTo(workTitle, {
      // scaled around the first line's centre, and nudged down so that line sits in the middle of the screen
      transformOrigin: () => `50% ${lineMid()}px`,
      scale: () => document.documentElement.clientWidth / firstLine.offsetWidth,
      y: () => workTitle.offsetHeight / 2 - lineMid(),
    }, {
      scale: 1, y: 0, ease: "power2.out",
      scrollTrigger: { trigger: ".work-intro", start: "top top", end: "+=100%", pin: true, scrub: 0.4, invalidateOnRefresh: true },
    });
    // after a re-measure GSAP can keep a stale frame: nudge so each redraws at its trigger's real progress
    ScrollTrigger.addEventListener("refresh", () => {
      for (const anim of [aboutOut, workIn]) { const p = anim.scrollTrigger.progress; anim.progress(p > 0.5 ? p - 0.01 : p + 0.01).progress(p); }
    });
  } else { // CDN didn't load: same effect straight off native scroll
    addEventListener("scroll", update, { passive: true }); addEventListener("resize", update); update();
  }
}
