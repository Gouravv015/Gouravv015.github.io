// Things that fuel me: the section's stage is sticky, and its scroll drives one GSAP timeline. The closed red
// book rises in, tilted; the front cover swings open over the spine onto one messy spread of stickers; it stays
// open for a while; then it closes from the back (the right page turns over, so the back cover comes to the
// front) and the book flies off. Each turning leaf gets a shadow sweeping across it. The book slides half a page
// as it opens and closes so whatever is showing (front cover, spread, back cover) stays centred.
{
  const section = document.querySelector(".fuel");
  const book = section?.querySelector(".book");
  if (book) {
    const front = book.querySelector(".book__leaf--front"), back = book.querySelector(".book__leaf--back");
    const shades = (leaf) => leaf.querySelectorAll(".book__shade"); // [front face, back face]
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const half = () => book.offsetWidth / 4; // half a page
    const TILT = -4;

    if (reduce || !window.gsap || !window.ScrollTrigger) {
      // no scroll story: just show the book open
      section.style.height = "auto";
      book.style.transform = `rotate(${TILT}deg)`;
      front.style.transform = "perspective(2600px) rotateY(-180deg)";
    } else {
      gsap.set([front, back], { transformPerspective: 2600 });
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true },
      });
      const TURN = 1, OPEN_FOR = 1.4;
      // turn a leaf over the spine onto the left, sliding the book by `slide` to keep things centred
      const turn = (leaf, at, slide) => {
        const [out, inn] = shades(leaf);
        tl.to(leaf, { rotationY: -180, duration: TURN, ease: "power1.inOut" }, at)
          .to(book, { x: slide, duration: TURN, ease: "power1.inOut" }, at)
          .fromTo(out, { opacity: 0 }, { opacity: 0.6, duration: TURN / 2, ease: "power1.in" }, at)
          .fromTo(inn, { opacity: 0.6 }, { opacity: 0, duration: TURN / 2, ease: "power1.out", immediateRender: false }, `${at}+=${TURN / 2}`);
      };
      // arrive closed, front cover centred, settling into its tilt
      tl.fromTo(book, { x: () => -half(), yPercent: 30, rotation: TILT - 8, scale: 0.85 },
        { x: () => -half(), yPercent: 0, rotation: TILT, scale: 1, duration: 0.7, ease: "power2.out" })
        .addLabel("open", "+=0.15");
      turn(front, "open", 0); // open onto the spread
      tl.addLabel("close", `+=${OPEN_FOR}`)
        .set(back, { zIndex: 3 }, "close"); // the right page now turns over on top of the open cover
      turn(back, "close", () => half()); // close from the back: the back cover lands on top
      // and off it goes, up and away with a little spin
      tl.to(book, { yPercent: -130, rotation: TILT + 10, scale: 0.9, duration: 0.8, ease: "power2.in" }, "+=0.25");
    }
  }
}
