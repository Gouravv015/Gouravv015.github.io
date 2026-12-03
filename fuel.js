// Things that fuel me: the section's stage is sticky, and its scroll drives one GSAP timeline. The closed book
// rises in, the cover swings open over the spine, the pages turn one by one (each leaf rotates -180deg around
// its left edge, with a shadow sweeping across it), then the back cover closes over and the book moves on.
// The book slides half a page so that whatever is showing (the cover, a spread, the back cover) stays centred.
{
  const section = document.querySelector(".fuel");
  const book = section?.querySelector(".book");
  if (book) {
    const leaves = [...book.querySelectorAll(".book__leaf")];
    const n = leaves.length;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const half = () => book.offsetWidth / 4; // half a page
    leaves.forEach((leaf, i) => window.gsap?.set(leaf, { zIndex: n - i, rotationY: 0, transformPerspective: 2600 }));

    if (reduce || !window.gsap || !window.ScrollTrigger) {
      // no scroll story: just show the first spread, open
      section.style.height = "auto";
      if (window.gsap) { gsap.set(leaves[0], { rotationY: -180, zIndex: n + 1 }); }
      else leaves[0].style.transform = "rotateY(-180deg)";
    } else {
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true },
      });
      // arrive closed, cover centred
      tl.fromTo(book, { x: () => -half(), yPercent: 35, rotation: -8, scale: 0.86 },
        { x: () => -half(), yPercent: 0, rotation: 0, scale: 1, duration: 0.6, ease: "power2.out" });
      const HOLD = 0.55, TURN = 1;
      leaves.forEach((leaf, i) => {
        const at = tl.duration() + (i ? HOLD : 0.1);
        tl.to(leaf, { rotationY: -180, duration: TURN, ease: "power1.inOut" }, at)
          .set(leaf, { zIndex: n + 1 + i }, at + TURN / 2) // past the spine: now on top of the left stack
          // a shadow sweeps over the face that's leaving, then the face that's arriving
          .fromTo(leaf.querySelector(".book__face--front .book__shade"), { opacity: 0 }, { opacity: 0.6, duration: TURN / 2, ease: "power1.in" }, at)
          .fromTo(leaf.querySelector(".book__face--back .book__shade"), { opacity: 0.6 }, { opacity: 0, duration: TURN / 2, ease: "power1.out", immediateRender: false }, at + TURN / 2);
        // opening shifts the closed book over to centre the spread; closing shifts it on to centre the back cover
        if (i === 0) tl.to(book, { x: 0, duration: TURN, ease: "power1.inOut" }, at);
        if (i === n - 1) tl.to(book, { x: () => half(), duration: TURN, ease: "power1.inOut" }, at);
      });
      tl.to({}, { duration: 0.4 }); // a beat on the closed book before the page moves on
    }
  }
}
