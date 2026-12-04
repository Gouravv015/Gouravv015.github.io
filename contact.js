// Contact: the four links, and React Bits' Lanyard (lanyard.js) hanging on the right (centred above the links on
// portrait screens). It's created the first time the section fills the screen, so its intro (the card dropping in
// from above) plays then; when the section has fully left and comes back, the card drops in again.
import { createLanyard } from "./lanyard.js";
import { initFlames } from "./contact-flames.js";

const section = document.querySelector(".contact3d");
const holder = section?.querySelector(".contact3d__lanyard");
// the link rows rise in once the section is in view
if (section) initFlames(section); // the tiles' flames
// the rope draws itself as Contact scrolls in: done by the time the section is nearly in, just before the card drops
const rope = section?.querySelector(".contact3d__rope path");
if (rope) { // drawn in real pixels (a stretched viewBox breaks the dash maths): in from the left edge at 43% of the
  // screen's height, curving down to Contact's top edge and running along it past the right edge
  const svg = rope.ownerSVGElement;
  const shape = () => {
    const w = svg.clientWidth, h = svg.clientHeight;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    rope.setAttribute("d", `M ${-0.03 * w} ${0.43 * h} C ${0.23 * w} ${0.43 * h} ${0.3 * w} ${h} ${0.44 * w} ${h} L ${1.03 * w} ${h}`);
  };
  new ResizeObserver(shape).observe(svg);
  shape();
}
if (rope && window.gsap && window.ScrollTrigger) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) rope.style.strokeDashoffset = 0;
  else gsap.fromTo(rope, { strokeDashoffset: 1 }, {
    strokeDashoffset: 0, ease: "none",
    scrollTrigger: {
      trigger: section, start: "top 95%", end: "top 18%", scrub: 0.6,
      // once it has been drawn all the way it stays: scrolling back up, the strap is still hanging from it
      onLeave: (st) => { st.kill(); gsap.to(rope, { strokeDashoffset: 0, duration: 0.3, overwrite: true }); },
    },
  });
}
if (section) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { section.classList.add("is-in"); io.disconnect(); } }, { threshold: 0.35 }).observe(section);

if (holder) {
  const portrait = matchMedia("(max-aspect-ratio: 1/1)");
  const fit = () => (portrait.matches ? { anchor: "center", size: 0.36, strapLength: 0.1 } : { anchor: "right", size: 0.6, strapLength: 0.5 });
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
