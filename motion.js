// Motion layer (GSAP; Lenis is the only smooth-scroll engine, set up in script.js).
// - Hero intro, played as the preloader lifts: the ASCII face settles out of a slight zoom while the logo and
//   nav drop in one by one. The nav is usable throughout (only transform/opacity move).
// - Headings that weren't choreographed yet (Toolkit, Journey, Contact) rise in word by word, or letter by letter
//   for one-word display titles, out of a mask, once, when they enter the viewport.
// - Contact: the big "Let's talk" line rises out of a mask (it's a link, so it stays whole), then the links follow.
// Split text keeps its accessible name (aria-label on the heading, split pieces aria-hidden), and nothing is
// split or hidden without JavaScript or under reduced motion: the plain markup is the final state.
{
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce && window.gsap && window.ScrollTrigger) {
    // ---- split helpers ----
    const split = (el, by) => {
      if (el.dataset.split) return [...el.querySelectorAll(".sx__i")];
      el.dataset.split = by;
      el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
      const pieces = [];
      for (const node of [...el.childNodes]) {
        if (node.nodeType !== 3) { // keep inline elements (like the section number) whole, inside one mask
          if (node.nodeType === 1) {
            node.setAttribute("aria-hidden", "true");
            const m = Object.assign(document.createElement("span"), { className: "sx" });
            node.replaceWith(m); m.append(node); node.classList.add("sx__i"); pieces.push(node);
          }
          continue;
        }
        const frag = document.createDocumentFragment();
        const parts = by === "chars" ? [...node.textContent] : node.textContent.split(/(\s+)/);
        for (const part of parts) {
          if (!part) continue;
          if (/^\s+$/.test(part)) { frag.append(part); continue; }
          const m = Object.assign(document.createElement("span"), { className: "sx" });
          const i = Object.assign(document.createElement("span"), { className: "sx__i", textContent: part });
          m.setAttribute("aria-hidden", "true");
          m.append(i); frag.append(m); pieces.push(i);
        }
        node.replaceWith(frag);
      }
      return pieces;
    };
    // rise a split element in once, when it enters the viewport
    const rise = (el, by, { stagger = 0.06, start = "top 85%", then } = {}) => {
      el.classList.remove("reveal"); // GSAP owns it now; the CSS fade would fight it
      const pieces = split(el, by);
      const tl = gsap.timeline({ paused: true })
        .from(pieces, { yPercent: 115, rotate: by === "chars" ? 6 : 3, duration: 1.05, ease: "expo.out", stagger });
      if (then) then(tl);
      ScrollTrigger.create({ trigger: el, start, once: true, onEnter: () => tl.play() });
    };

    // ---- headings ----
    document.querySelectorAll(".section-title").forEach((h) => rise(h, "words"));
    const jh = document.querySelector(".journey__heading");
    if (jh) rise(jh, "chars", { stagger: 0.045, start: "top 90%" });

    // ---- contact: the big line rises out of its mask as one piece (it's a link, so it isn't split), then the
    //      links and the note follow ----
    const big = document.querySelector(".contact-big");
    if (big) {
      const rest = [...document.querySelectorAll(".contact .socials > *, .contact__note")];
      [big, ...rest].forEach((el) => el.classList.remove("reveal"));
      const tl = gsap.timeline({ paused: true })
        .from(big, { yPercent: 110, rotate: 2, duration: 1.2, ease: "expo.out" })
        .from(rest, { y: 24, autoAlpha: 0, duration: 0.7, ease: "power3.out", stagger: 0.07 }, "-=0.7");
      ScrollTrigger.create({ trigger: big, start: "top 88%", once: true, onEnter: () => tl.play() });
    }

    // ---- hero intro, as the preloader lifts ----
    const heroCanvas = document.querySelector(".hero-ascii");
    const navBits = [document.querySelector(".logo"), ...document.querySelectorAll(".nav nav a")].filter(Boolean);
    const intro = () => {
      gsap.timeline({ defaults: { ease: "expo.out" } })
        .from(heroCanvas, { scale: 1.08, autoAlpha: 0, duration: 1.6 }, 0)
        .from(navBits, { yPercent: -120, autoAlpha: 0, duration: 0.9, stagger: 0.06, clearProps: "transform,opacity,visibility" }, 0.25);
    };
    if (document.body.classList.contains("loading")) addEventListener("loader:done", intro, { once: true });
  }
}
