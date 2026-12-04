// Contact: the four links, and React Bits' Lanyard (lanyard.js) hanging on the right (centred above the links on
// portrait screens). Its strap comes down from above the top edge, carrying on from the strap wound round the rope on
// the screen before (rope.js), which hangs at the same spot and width. The card is put up as soon as Contact starts to
// come into view, so the strap is never seen cut off between the two screens.
import { createLanyard } from "./lanyard.js";
import { initFlames } from "./contact-flames.js";
import { portrait, cardFit } from "./rope.js";

const section = document.querySelector(".contact3d");
const holder = section?.querySelector(".contact3d__lanyard");
if (section) initFlames(section); // the tiles' flames
// the link tiles rise in once the section is in view
if (section) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { section.classList.add("is-in"); io.disconnect(); } }, { threshold: 0.35 }).observe(section);

if (holder) {
  let lanyard = null;
  portrait.addEventListener("change", () => lanyard?.set(cardFit()));
  new IntersectionObserver(([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    lanyard = createLanyard(holder, {
      ...cardFit(),
      intro: false, // already hanging: its strap is the one wound round the rope above
      frontImage: "assets/about-portrait.webp", // Akhil's photo across the whole front (and the back)
      cardColor: "#141414", // the card's edge: dark, so there's no light rim round the photo
      button: { label: "SEND A MESSAGE →", onClick: () => window.openMessage?.("akhil") /* the message form (msg.js), to Akhil's inbox */ },
    });
  }, { rootMargin: "0px 0px 200px 0px" }).observe(section);
}
