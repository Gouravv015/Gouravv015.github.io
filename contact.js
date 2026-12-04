// Contact: the four links, and React Bits' Lanyard (lanyard.js) hanging on the right (centred above the links on
// portrait screens). It's created the first time the section fills the screen, so its intro (the card dropping in
// from above) plays then; when the section has fully left and comes back, the card drops in again.
import { createLanyard } from "./lanyard.js";
import { initFlames } from "./contact-flames.js";

const section = document.querySelector(".contact3d");
const holder = section?.querySelector(".contact3d__lanyard");
// the link rows rise in once the section is in view
if (section) initFlames(section); // the tiles' flames
// The rope, as sketched: strung across the top of Contact from the left edge to the right, sagging a little. The
// lanyard's strap loops over it: its top is fixed on the rope (lanyard.js anchorTop) and the fold of the strap over
// the top of the rope is drawn here, the width of the strap. It draws with the scroll (the rope, then the fold) as
// Contact comes in, and once drawn it stays drawn.
const portrait = matchMedia("(max-aspect-ratio: 1/1)");
const ropeY = (x) => (portrait.matches ? 0.07 + 0.05 * Math.sin(Math.PI * x) : 0.11 + 0.1 * Math.sin(Math.PI * x)); // x, y: 0..1 of the section
const fit = () => (portrait.matches // the card: hung where the strap folds over the rope
  ? { anchor: "center", size: 0.3, strapLength: 0.25, strapWidth: 1, anchorTop: ropeY(0.5) }
  : { anchor: "right", size: 0.5, strapLength: 0.35, strapWidth: 1, anchorTop: ropeY(0.73) });
const rope = section?.querySelector(".rope__line"), fold = section?.querySelector(".rope__fold");
if (rope) {
  const svg = rope.ownerSVGElement;
  const shape = () => { // in real pixels: a stretched viewBox would break the dash maths
    const w = svg.clientWidth, h = svg.clientHeight, f = fit();
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    let d = "";
    for (let i = 0; i <= 60; i++) { const x = -0.02 + (1.04 * i) / 60; d += (i ? " L " : "M ") + `${(x * w).toFixed(1)} ${(ropeY(x) * h).toFixed(1)}`; }
    rope.setAttribute("d", d);
    // the strap's width on screen, from lanyard.js's framing (card 1.6 x 2.25, strap 0.36 x strapWidth, in its units)
    const viewH = Math.max(2.25 / f.size, 1.6 / 0.72 / (w / h)), sw = (0.36 * f.strapWidth * h) / viewH;
    const ax = (f.anchor === "center" ? 0.5 : 0.73) * w, ay = f.anchorTop * h, top = ay - sw * 0.75;
    fold.setAttribute("d", `M ${ax - sw / 2} ${ay + 8} L ${ax - sw / 2} ${top + sw / 2} A ${sw / 2} ${sw / 2} 0 0 1 ${ax + sw / 2} ${top + sw / 2} L ${ax + sw / 2} ${ay + 8} Z`);
  };
  new ResizeObserver(shape).observe(svg);
  portrait.addEventListener("change", shape);
  shape();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !window.gsap || !window.ScrollTrigger) { rope.style.strokeDashoffset = 0; fold.style.opacity = 1; ropeDone(); }
  else {
    // Contact holds still (pinned) for a screen's worth of scroll while the rope draws across it, left to right, and
    // the strap folds over it; then the card drops in. Once drawn it stays drawn, scrolling back up included.
    const tl = gsap.timeline({ paused: true })
      .fromTo(rope, { strokeDashoffset: 1000 }, { strokeDashoffset: 0, ease: "none", duration: 0.85 })
      .fromTo(fold, { opacity: 0 }, { opacity: 1, ease: "none", duration: 0.15 });
    let done = false;
    ScrollTrigger.create({
      trigger: section, start: "top top", end: "+=100%", pin: true,
      onUpdate: (st) => {
        if (st.progress > 0.97 && !done) { done = true; ropeDone(); }
        gsap.to(tl, { progress: done ? 1 : st.progress / 0.97, duration: 0.5, ease: "power2.out", overwrite: true });
      },
    });
  }
}
if (section) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { section.classList.add("is-in"); io.disconnect(); } }, { threshold: 0.35 }).observe(section);

// the card drops in the first time the rope is finished (var: the rope code above can get here first)
var ropeFinished = false, dropCard;
function ropeDone() { ropeFinished = true; dropCard?.(); }
if (holder) {
  let lanyard = null, away = false;
  portrait.addEventListener("change", () => lanyard?.set(fit()));
  dropCard = () => {
    if (!lanyard) lanyard = createLanyard(holder, {
      ...fit(),
      frontImage: "assets/about-portrait.webp", // Akhil's photo across the whole front (and the back)
      cardColor: "#141414", // the card's edge: dark, so there's no light rim round the photo
      button: { label: "SEND A MESSAGE →", onClick: () => window.openMessage?.("akhil") /* the message form (msg.js), to Akhil's inbox */ },
    });
  };
  if (ropeFinished || !rope) dropCard(); // (rope already drawn, or no rope: just hang it)
  // when Contact has fully left and comes back, the card drops in again
  new IntersectionObserver(([e]) => {
    if (e.intersectionRatio >= 0.85) { if (lanyard && away) lanyard.replay(); away = false; }
    else if (!e.isIntersecting) away = true;
  }, { threshold: [0, 0.85] }).observe(section);
}
