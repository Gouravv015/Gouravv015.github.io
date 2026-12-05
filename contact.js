// Contact: the four links, and React Bits' Lanyard (lanyard.js) hanging on the right (centred above the links on
// portrait screens). It's created the first time the section fills the screen, so its intro (the card dropping in
// from above) plays then; when the section has fully left and comes back, the card drops in again.
import { createLanyard } from "./lanyard.js";
import { initFlames } from "./contact-flames.js";
import { paintBack, paintWeather, loadWeather, BACK_LOGO, WEATHER } from "./card-back.js";

const section = document.querySelector(".contact3d");
const holder = section?.querySelector(".contact3d__lanyard");
// the link rows rise in once the section is in view
if (section) initFlames(section); // the tiles' flames
if (section) new IntersectionObserver(([e], io) => { if (e.isIntersecting) { section.classList.add("is-in"); io.disconnect(); } }, { threshold: 0.35 }).observe(section);

if (holder) {
  const portrait = matchMedia("(max-aspect-ratio: 1/1)");
  // the strap starts at a retractable badge reel (lanyard.js holder), brought down on screen so it shows
  // (a bigger card; the reel can sit partly above the top edge)
  // the whole reel shows, below the navbar: it stands ~0.86 units above the strap's top, i.e. ~19% (desktop) / 12%
  // (phone) of the view at these sizes, plus the nav's height
  // the canvas reaches UP past the section's top by EXTEND (style.css .contact3d__lanyard), so the reel is never cut off
  // at the section's edge while Contact scrolls in. Sizes and positions below are given against the section and
  // converted to the taller canvas, so the card looks exactly as before.
  const EXTEND = 0.3;
  const onCanvas = (o) => ({ ...o, size: o.size / (1 + EXTEND), anchorTop: (EXTEND + o.anchorTop) / (1 + EXTEND) });
  const fit = () => onCanvas(portrait.matches ? { anchor: "center", size: 0.3, strapLength: 0, holder: true, anchorTop: 0.22 }
    : { anchor: "right", size: 0.5, strapLength: 0, holder: true, anchorTop: 0.16 }); // the card level with the four tiles
  let lanyard = null;
  portrait.addEventListener("change", () => lanyard?.set(fit()));
  // built just before Contact scrolls in, hanging still (no drop-in), so it's simply there when you arrive
  new IntersectionObserver(([e], io) => {
    if (e.isIntersecting) {
      io.disconnect();
      lanyard = createLanyard(holder, {
        ...fit(), intro: false, breeze: 0, // hangs still and settles, so it stops rendering until touched
        frontImage: "assets/about-portrait.webp", // Akhil's photo across the whole front
        cardColor: "#141414", // the card's edge: dark, so there's no light rim round the photo
        button: { label: "SEND A MESSAGE →", onClick: () => window.openMessage?.("akhil") /* the message form (msg.js), to Akhil's inbox */ },
        paintBack, backLogo: BACK_LOGO, backPanel: { ...WEATHER, paint: paintWeather }, // the back: where he works now (card-back.js), the weather card raised in 3D
      });
      // keep the back's clock and weather current
      const redraw = () => lanyard.repaint();
      loadWeather(redraw);
      setInterval(redraw, 30000);
      setInterval(() => loadWeather(redraw), 10 * 60000);
    }
  }, { rootMargin: "100% 0px" }).observe(section);
}
