document.documentElement.classList.add("js");
document.getElementById("year").textContent = new Date().getFullYear();

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Preloader: count to 100 over a minimum time, but don't finish until the page has loaded.
const loader = document.getElementById("loader");
const pct = document.getElementById("loader-pct");
const MIN = reduce ? 500 : 3000;
const t0 = performance.now();
let loaded = false;
addEventListener("load", () => (loaded = true));
setTimeout(() => (loaded = true), 8000); // never trap the visitor if something stalls

const hold = new URLSearchParams(location.search).has("hold"); // debug: ?hold keeps the loader up
(function step(now) {
  const p = Math.min((now - t0) / MIN, loaded ? 1 : 0.95);
  pct.textContent = Math.round(p * 100);
  if (p < 1 || hold) return requestAnimationFrame(step);
  // Loaded: the ASCII scene is interactive, so wait for the visitor to click / press Enter / scroll.
  loader.classList.add("ready");
  const enter = () => {
    if (loader.classList.contains("done")) return;
    document.body.classList.remove("loading");
    loader.classList.add("done");
    setTimeout(() => { loader.remove(); dispatchEvent(new Event("loader:done")); }, 900);
  };
  loader.addEventListener("click", enter);
  loader.addEventListener("wheel", enter, { passive: true });
  addEventListener("keydown", (e) => { if (["Enter", " ", "Escape"].includes(e.key)) enter(); });
})(t0);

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
