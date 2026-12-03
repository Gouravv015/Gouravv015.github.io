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
function travel(p) {
  const eased = reduce ? 1 : p * p; // ease-in: starts slow, accelerates
  // flush with the left edge at 0%, flush with the right edge at 100%
  pct.style.left = `${eased * Math.max(0, innerWidth - pct.offsetWidth)}px`;
}

const hold = new URLSearchParams(location.search).has("hold"); // debug: ?hold keeps the loader up
// Driven by a timer, not requestAnimationFrame: on a first visit the GPU is busy compiling the 3D
// scenes and the browser can stop handing out animation frames, which froze the counter.
const ticker = setInterval(() => step(performance.now()), 33);
function step(now) {
  const q = (now - t0) / MIN;
  // still waiting at 90%: keep creeping toward 99 so it never looks frozen
  const p = heroReady ? Math.min(q, 1) : q < 0.9 ? q : 0.99 - 0.09 * Math.exp(-(q - 0.9) * 1.5);
  pct.textContent = Math.round(p * 100);
  showMood(p);
  travel(p);
  if (p < 1 || hold || step.done) return;
  step.done = true;
  clearInterval(ticker);
  setTimeout(() => { // hold the final (wink) frame for a beat, then slide away
    clearInterval(boil);
    document.body.classList.remove("loading");
    loader.classList.add("done");
    setTimeout(() => loader.remove(), 900);
    loadKeyboard();
  }, 600);
}
step(t0);

// The 3D keyboard (keyboard.js) is heavy for the GPU, so it isn't built during the preloader:
// it loads once the loader is gone and the Toolkit section is getting close.
const V = new URL(document.currentScript.src).search; // same cache-bust as this file
function loadKeyboard() {
  const skills = document.getElementById("skills");
  const kio = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    kio.disconnect();
    import(`./keyboard.js${V}`);
  }, { rootMargin: "100% 0px" });
  kio.observe(skills);
}

function countUp(el) {
  const target = +el.dataset.count;
  if (reduce) return (el.textContent = target);
  const start = performance.now();
  const tick = (now) => {
    const t = Math.min((now - start) / 1200, 1);
    el.textContent = Math.round(target * (1 - (1 - t) ** 3));
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add("in");
    e.target.querySelectorAll("[data-count]").forEach(countUp);
    io.unobserve(e.target);
  }
}, { threshold: 0.15 });

document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

// Hero -> About, a two-card scroll stack (after React Bits' Scroll Stack): the hero is one card that
// pins, shrinks back and dims into a rounded rectangle while the About card slides up over it.
// The About statement starts small and tilted and grows/straightens as it scrolls in; its tags pop on.
{
  const hero = document.getElementById("top"), about = document.getElementById("about"), statement = document.getElementById("statement");
  const clamp = (v) => Math.min(1, Math.max(0, v));
  let queued = false;
  function update() {
    queued = false;
    const h = innerHeight, top = about.getBoundingClientRect().top;
    const p = clamp(1 - top / h); // 0 when About is just below the fold, 1 when it reaches the top
    const e = 1 - (1 - p) ** 3; // ease-out
    hero.style.transform = `translateY(${2.5 * e}rem) scale(${1 - 0.1 * e})`; // top edge peeks above the next card
    hero.style.borderRadius = `${28 * Math.min(1, e * 3)}px`;
    hero.style.outlineColor = `rgba(255,255,255,${0.12 * Math.min(1, e * 3)})`;
    hero.style.filter = `brightness(${1 - 0.55 * e})`;
    statement.style.transform = `scale(${0.45 + 0.55 * e}) rotate(${6 * (1 - e)}deg)`;
    statement.classList.toggle("on", p > 0.7);
  }
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  if (reduce) statement.classList.add("on");
  else { addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll); update(); }
}
