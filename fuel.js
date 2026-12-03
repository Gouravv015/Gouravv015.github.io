// Things that fuel me: the section's stage is sticky, and its scroll drives one GSAP timeline. The closed red
// book rises in, tilted; the cover swings open over the spine (a shadow sweeping across it) to show one spread
// of stickers; it stays open for a while, then the cover swings shut again and the page moves on.
// The book slides half a page as it opens so the open spread, like the closed cover, stays centred.
{
  const section = document.querySelector(".fuel");
  const book = section?.querySelector(".book");
  if (book) {
    const cover = book.querySelector(".book__leaf");
    const [outShade, inShade] = cover.querySelectorAll(".book__shade");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const half = () => book.offsetWidth / 4; // half a page
    const TILT = -4;

    if (reduce || !window.gsap || !window.ScrollTrigger) {
      // no scroll story: just show the book open
      section.style.height = "auto";
      book.style.transform = `rotate(${TILT}deg)`;
      cover.style.transform = "perspective(2600px) rotateY(-180deg)";
    } else {
      gsap.set(cover, { transformPerspective: 2600 });
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true },
      });
      const TURN = 1, OPEN_FOR = 1.4;
      // arrive closed, cover centred, settling into its tilt
      tl.fromTo(book, { x: () => -half(), yPercent: 30, rotation: TILT - 8, scale: 0.85 },
        { x: () => -half(), yPercent: 0, rotation: TILT, scale: 1, duration: 0.7, ease: "power2.out" })
        .to({}, { duration: 0.15 })
        // open: the cover turns over the spine while the book slides to centre the spread
        .addLabel("open")
        .to(cover, { rotationY: -180, duration: TURN, ease: "power1.inOut" }, "open")
        .to(book, { x: 0, duration: TURN, ease: "power1.inOut" }, "open")
        .fromTo(outShade, { opacity: 0 }, { opacity: 0.6, duration: TURN / 2, ease: "power1.in" }, "open")
        .fromTo(inShade, { opacity: 0.6 }, { opacity: 0, duration: TURN / 2, ease: "power1.out", immediateRender: false }, `open+=${TURN / 2}`)
        .to({}, { duration: OPEN_FOR })
        // close again: the same move in reverse
        .addLabel("close")
        .to(cover, { rotationY: 0, duration: TURN, ease: "power1.inOut" }, "close")
        .to(book, { x: () => -half(), duration: TURN, ease: "power1.inOut" }, "close")
        .to(inShade, { opacity: 0.6, duration: TURN / 2, ease: "power1.in" }, "close")
        .to(outShade, { opacity: 0, duration: TURN / 2, ease: "power1.out" }, `close+=${TURN / 2}`)
        .to({}, { duration: 0.35 }); // a beat on the closed book before the page moves on
    }
  }
}
