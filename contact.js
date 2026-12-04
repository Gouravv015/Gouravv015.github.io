// Contact: the four links, and React Bits' Lanyard (lanyard.js) hanging on the right (centred above the links on
// portrait screens). It's created the first time the section fills the screen, so its intro (the card dropping in
// from above) plays then; when the section has fully left and comes back, the card drops in again.
import { createLanyard } from "./lanyard.js";
import { initFlames } from "./contact-flames.js";

const section = document.querySelector(".contact3d");
const holder = section?.querySelector(".contact3d__lanyard");
if (section) initFlames(section); // the tiles' flames
// The rope: the Journey line again (same weight, same glowing head), strung across the top of Contact and sagging a
// little. Contact holds still while ONLY the rope draws itself across with the scroll; then the tiles come in and the
// card drops, its strap looped over the rope (lanyard.js anchorTop; the fold over the top is drawn here). Scrolling
// back up past Contact winds the strap up round the rope (the card rises, the coils wind on); coming back down
// unwinds it. Once drawn, the rope stays drawn.
const portrait = matchMedia("(max-aspect-ratio: 1/1)");
const ropeY = (x) => (portrait.matches ? 0.07 + 0.05 * Math.sin(Math.PI * x) : 0.11 + 0.1 * Math.sin(Math.PI * x)); // x, y: 0..1 of the section
const fit = () => (portrait.matches // the card: hung where the strap folds over the rope
  ? { anchor: "center", size: 0.28, strapLength: 0.42, strapWidth: 1, anchorTop: ropeY(0.5) }
  : { anchor: "right", size: 0.45, strapLength: 0.55, strapWidth: 1, anchorTop: ropeY(0.73) });
const rope = section?.querySelector(".rope__line"), fold = section?.querySelector(".rope__fold");
const coil = section?.querySelector(".rope__coil"), tip = section?.querySelector(".rope__tip");
let wrapped = false, wind = () => {};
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
    const ax01 = f.anchor === "center" ? 0.5 : 0.73, ax = ax01 * w, ay = f.anchorTop * h, top = ay - sw * 0.75;
    fold.setAttribute("d", `M ${ax - sw / 2} ${ay + 8} L ${ax - sw / 2} ${top + sw / 2} A ${sw / 2} ${sw / 2} 0 0 1 ${ax + sw / 2} ${top + sw / 2} L ${ax + sw / 2} ${ay + 8} Z`);
    // the coils the strap makes when it's wound up: loops round the rope, ending at the fold
    const x0 = ax01 - 0.18, turns = 8, r = Math.max(14, sw * 0.32);
    d = "";
    for (let i = 0; i <= 320; i++) {
      const t = i / 320, a = 2 * Math.PI * turns * t, x = x0 + (ax01 - x0) * t;
      d += (i ? " L " : "M ") + `${(x * w + (1 - Math.cos(a)) * r * 0.5).toFixed(1)} ${(ropeY(x) * h - Math.sin(a) * r).toFixed(1)}`;
    }
    coil.setAttribute("d", d);
  };
  new ResizeObserver(shape).observe(svg);
  portrait.addEventListener("change", shape);
  shape();
  // the strap winds up round the rope (up = true) or unwinds back down to its full length
  wind = (up) => {
    if (up === wrapped) return;
    wrapped = up;
    gsap.to(coil, { strokeDashoffset: up ? 0 : 1000, duration: up ? 1.1 : 0.7, ease: up ? "power2.inOut" : "power2.in", overwrite: true });
    cardStrap(up ? 0 : null); // the card rises to the rope / drops back
  };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !window.gsap || !window.ScrollTrigger) { rope.style.strokeDashoffset = 0; fold.style.opacity = 1; ropeDone(); }
  else {
    // the head of the line, glowing, rides the end of the drawn part while it draws (as on Journey)
    const head = () => {
      const off = parseFloat(rope.style.strokeDashoffset) || 0, L = rope.getTotalLength(), p = rope.getPointAtLength(L * (1 - off / 1000));
      tip.setAttribute("cx", p.x); tip.setAttribute("cy", p.y);
      tip.style.visibility = off > 1 && off < 999 ? "visible" : "hidden";
    };
    const tl = gsap.timeline({ paused: true, onUpdate: head })
      .fromTo(rope, { strokeDashoffset: 1000 }, { strokeDashoffset: 0, ease: "none", duration: 0.9 })
      .fromTo(fold, { opacity: 0 }, { opacity: 1, ease: "none", duration: 0.1 });
    let done = false;
    ScrollTrigger.create({
      trigger: section, start: "top top", end: "+=120%", pin: true,
      onUpdate: (st) => {
        if (st.progress > 0.97 && !done) { done = true; ropeDone(); }
        gsap.to(tl, { progress: done ? 1 : st.progress / 0.97, duration: 0.5, ease: "power2.out", overwrite: true });
      },
      onLeaveBack: () => { if (done) wind(true); }, // scrolled back up past Contact: wind the strap up round the rope
      onEnter: () => { if (done) wind(false); },     // and back down: unwind it
    });
  }
}
// the card drops in the first time the rope is finished (var: the rope code above can get here first)
var ropeFinished = false, dropCard, cardStrap = () => {}; // cardStrap(len | null): shorten the strap / back to normal
function ropeDone() { ropeFinished = true; section.classList.add("is-in"); dropCard?.(); } // the tiles come in, the card drops
if (holder) {
  let lanyard = null, away = false;
  portrait.addEventListener("change", () => lanyard?.set(fit()));
  cardStrap = (len) => lanyard?.set(len == null ? fit() : { strapLength: len });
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
