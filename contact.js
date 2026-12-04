// Contact: the four links, and React Bits' Lanyard (lanyard.js) hanging on the right (centred above the links on
// portrait screens). It's created the first time the section fills the screen, so its intro (the card dropping in
// from above) plays then; when the section has fully left and comes back, the card drops in again.
import { createLanyard } from "./lanyard.js";
import { initFlames } from "./contact-flames.js";

const section = document.querySelector(".contact3d");
const holder = section?.querySelector(".contact3d__lanyard");
// the link rows rise in once the section is in view
if (section) initFlames(section); // the tiles' flames
// The rope, as sketched: strung across the top of Contact from the left edge to the right, sagging a little; the
// lanyard's strap is wound round it in loops for a stretch and then drops from it to the card. It draws with the
// scroll (the rope first, then the coils) as Contact comes in, and once drawn it stays drawn.
const portrait = matchMedia("(max-aspect-ratio: 1/1)");
const ANCHOR_X = () => (portrait.matches ? 0.5 : 0.73); // where the strap leaves the rope (lanyard.js anchors)
const ropeY = (x) => (portrait.matches ? 0.07 + 0.05 * Math.sin(Math.PI * x) : 0.11 + 0.1 * Math.sin(Math.PI * x)); // x, y: 0..1 of the section
const rope = section?.querySelector(".rope__line"), coil = section?.querySelector(".rope__coil");
if (rope) {
  const svg = rope.ownerSVGElement;
  const shape = () => { // in real pixels: a stretched viewBox would break the dash maths
    const w = svg.clientWidth, h = svg.clientHeight, pt = (x, y) => `${(x * w).toFixed(1)} ${(y * h).toFixed(1)}`;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    let d = "";
    for (let i = 0; i <= 60; i++) { const x = -0.02 + (1.04 * i) / 60; d += (i ? " L " : "M ") + pt(x, ropeY(x)); }
    rope.setAttribute("d", d);
    // the coils: loops round the rope, from a little way left of the anchor to the anchor itself
    const x1 = ANCHOR_X(), x0 = x1 - (portrait.matches ? 0.2 : 0.22), turns = 7, r = 14;
    d = "";
    for (let i = 0; i <= 280; i++) {
      const t = i / 280, a = 2 * Math.PI * turns * t, x = x0 + (x1 - x0) * t;
      d += (i ? " L " : "M ") + `${(x * w + Math.cos(a + Math.PI) * r * 0.55 + r * 0.55).toFixed(1)} ${(ropeY(x) * h - Math.sin(a) * r).toFixed(1)}`;
    }
    coil.setAttribute("d", d);
  };
  new ResizeObserver(shape).observe(svg);
  portrait.addEventListener("change", shape);
  shape();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !window.gsap || !window.ScrollTrigger) rope.style.strokeDashoffset = coil.style.strokeDashoffset = 0;
  else {
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section, start: "top bottom", end: "top 15%", scrub: 0.8,
        onLeave: (st) => { st.kill(); gsap.to([rope, coil], { strokeDashoffset: 0, duration: 0.3, overwrite: true }); }, // stays drawn
      },
    });
    tl.fromTo(rope, { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: "none", duration: 0.7 })
      .fromTo(coil, { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: "none", duration: 0.3 });
  }
}
if (section) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { section.classList.add("is-in"); io.disconnect(); } }, { threshold: 0.35 }).observe(section);

if (holder) {
  // the strap hangs from the rope, where the coils end
  const fit = () => (portrait.matches ? { anchor: "center", size: 0.3, strapLength: 0.08, anchorTop: ropeY(0.5) }
    : { anchor: "right", size: 0.5, strapLength: 0.12, anchorTop: ropeY(0.73) });
  let lanyard = null, away = false;
  portrait.addEventListener("change", () => lanyard?.set(fit()));
  new IntersectionObserver(([e]) => {
    if (e.intersectionRatio >= 0.85) {
      if (!lanyard) lanyard = createLanyard(holder, {
        ...fit(),
        frontImage: "assets/about-portrait.webp", // Akhil's photo across the whole front (and the back)
        cardColor: "#141414", // the card's edge: dark, so there's no light rim round the photo
        button: { label: "SEND A MESSAGE →", onClick: () => window.openMessage?.("akhil") /* the message form (msg.js), to Akhil's inbox */ },
      });
      else if (away) lanyard.replay();
      away = false;
    } else if (!e.isIntersecting) away = true;
  }, { threshold: [0, 0.85] }).observe(section);
}
