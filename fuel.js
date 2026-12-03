// Things that fuel me. Two engines, each on its own element so they never fight:
//  - anime.js moves the .book-anim wrapper: the book drops in out of the air onto the "table" (falling, tipping
//    flat and settling with an elastic wobble) as the section arrives, the corner flourishes and tooled frame press
//    in, and once you've scrolled past it's flung up and away. Scrolling back reverses each of these.
//  - GSAP's scrubbed timeline drives .book and its leaves: the front cover swings open onto one messy spread, it
//    stays open for a while, then the right page turns over so the back cover comes to the front. The book slides
//    half a page as it opens and closes so whatever is showing stays centred.
import { animate, createTimeline, stagger, utils } from "animejs";

const section = document.querySelector(".fuel");
const wrap = section?.querySelector(".book-anim");
const book = section?.querySelector(".book");
if (book) {
  const front = book.querySelector(".book__leaf--front"), back = book.querySelector(".book__leaf--back");
  const shades = (leaf) => leaf.querySelectorAll(".book__shade"); // [front face, back face]
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const half = () => book.offsetWidth / 4; // half a board
  const TILT = -4;
  const stickers = [...book.querySelectorAll(".sticker")];

  // ---- drag the stickers anywhere on the open spread: picking one up lifts it (bigger, a deeper shadow) out of
  //      its page into a layer over the whole book, so it can cross the gutter. Dropping it slaps it down (with a
  //      wobble): onto a page if it's on one side (wholly inside it: the pages are clipped at their edges), or, if
  //      it straddles the gutter, it stays in that layer, stuck across the middle. Positions are kept as % of the
  //      page, or of the book for the middle ones (--x/--y/--w).
  //      Book space = page space plus the page's offset: the left page sits on the turned-over front leaf, whose
  //      two 180deg flips cancel out, so its own offset is its offset in the book; the right page is half a book
  //      further right. The book is tilted, so pointer movement is turned back by the tilt. ----
  const pages = { left: book.querySelector(".page--left"), right: book.querySelector(".page--right") };
  const origin = (pg) => [(pg === pages.right ? book.offsetWidth / 2 : 0) + pg.offsetLeft, pg.offsetTop];
  const layer = Object.assign(document.createElement("div"), { className: "book__drag" });
  book.append(layer);
  let top = 10;
  for (const el of stickers) {
    const spot = el.parentElement;
    let sx, sy, x0, y0, x, y, w, id = null;
    el.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      id = e.pointerId; e.preventDefault();
      try { el.setPointerCapture(id); } catch {} // (fails only for synthetic pointers)
      const pg = spot.closest(".page"), [px, py] = pg ? origin(pg) : [0, 0]; // (no page: it's stuck across the middle)
      x0 = x = px + spot.offsetLeft; y0 = y = py + spot.offsetTop; w = spot.offsetWidth;
      sx = e.clientX; sy = e.clientY;
      layer.append(spot);
      Object.assign(spot.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, zIndex: ++top });
      el.classList.add("is-lifted");
      animate(el, { scale: 1.12, rotate: utils.random(-8, 8), duration: 300, ease: "outBack(2)" });
    });
    el.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return;
      const a = (-TILT * Math.PI) / 180, mx = e.clientX - sx, my = e.clientY - sy, h = spot.offsetHeight;
      x = Math.max(-w / 2, Math.min(book.offsetWidth - w / 2, x0 + mx * Math.cos(a) - my * Math.sin(a)));
      y = Math.max(-h / 2, Math.min(book.offsetHeight - h / 2, y0 + mx * Math.sin(a) + my * Math.cos(a)));
      spot.style.left = `${x}px`; spot.style.top = `${y}px`;
    });
    const drop = (e) => {
      if (e.pointerId !== id) return;
      id = null; el.classList.remove("is-lifted");
      const W = book.offsetWidth, H = book.offsetHeight, h = spot.offsetHeight;
      if (x < W / 2 && x + w > W / 2) { // across the gutter: stays in the layer over the spread
        const ty = pages.left.offsetTop, by = ty + pages.left.clientHeight, ly = Math.max(ty, Math.min(by - h, y));
        spot.style.setProperty("--x", `${(x / W) * 100}%`); spot.style.setProperty("--y", `${(ly / H) * 100}%`); spot.style.setProperty("--w", `${(w / W) * 100}%`);
        Object.assign(spot.style, { left: "", top: "", width: "" });
      } else {
        const pg = x + w / 2 < W / 2 ? pages.left : pages.right, [px, py] = origin(pg);
        const pw = pg.clientWidth, ph = pg.clientHeight;
        // each page is clipped at its edges, so the whole sticker has to land on it: keep it inside, with a
        // little room for its tilt and any badge sticking out
        const m = w * 0.08, lx = Math.max(m, Math.min(pw - w - m, x - px)), ly = Math.max(m, Math.min(ph - h - m, y - py));
        spot.style.setProperty("--x", `${(lx / pw) * 100}%`); spot.style.setProperty("--y", `${(ly / ph) * 100}%`); spot.style.setProperty("--w", `${(w / pw) * 100}%`);
        Object.assign(spot.style, { left: "", top: "", width: "" });
        pg.querySelector(".page__stickers").append(spot);
      }
      animate(el, { scale: [1.12, 1], rotate: 0, duration: 900, ease: "outElastic(1, .45)" });
    };
    el.addEventListener("pointerup", drop);
    el.addEventListener("pointercancel", drop);
  }

  if (reduce || !window.gsap || !window.ScrollTrigger) {
    // no motion: just show the book open
    section.style.height = "auto";
    book.style.transform = `rotate(${TILT}deg)`;
    front.style.transform = "perspective(2600px) rotateY(-180deg)";
  } else {
    // ---- GSAP: open and close with the scroll ----
    gsap.set([front, back], { transformPerspective: 2600 });
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true },
    });
    const TURN = 1, OPEN_FOR = 2.2;
    const turn = (leaf, at, from, slide) => { // turn a leaf over the spine onto the left, sliding the book by `slide`
      const [out, inn] = shades(leaf);
      // fromTo with explicit starts throughout: this timeline re-measures on refresh (for half()), and a plain .to
      // would re-record its start from wherever the book happens to be at that moment
      tl.fromTo(leaf, { rotationY: 0 }, { rotationY: -180, duration: TURN, ease: "power1.inOut", immediateRender: false }, at)
        .fromTo(book, { x: from }, { x: slide, duration: TURN, ease: "power1.inOut", immediateRender: false }, at)
        .fromTo(out, { opacity: 0 }, { opacity: 0.6, duration: TURN / 2, ease: "power1.in" }, at)
        .fromTo(inn, { opacity: 0.6 }, { opacity: 0, duration: TURN / 2, ease: "power1.out", immediateRender: false }, `${at}+=${TURN / 2}`);
    };
    tl.fromTo(book, { x: () => -half(), rotation: TILT }, { x: () => -half(), rotation: TILT, duration: 0.45 }) // closed, front cover centred
      .addLabel("open");
    turn(front, "open", () => -half(), 0);
    tl.addLabel("close", `+=${OPEN_FOR}`)
      .fromTo(back, { zIndex: 1 }, { zIndex: 3, duration: 0.001, immediateRender: false }, "close"); // the right page turns over on top
    turn(back, "close", 0, () => half());
    tl.to({}, { duration: 0.45 }); // a beat on the closed back cover

    // ---- anime.js: the stickers slap onto the pages as the cover opens (and peel off if you scroll back) ----
    //      then the red-pen notes write themselves in, left to right, and the doodles draw on
    const notes = [...book.querySelectorAll(".note")];
    const ink = [...book.querySelectorAll(".doodle path")];
    ink.forEach((p) => p.setAttribute("pathLength", "1"));
    utils.set(stickers, { scale: 0, opacity: 0 });
    utils.set(notes, { clipPath: "inset(-20% 100% -20% 0)" });
    utils.set(ink, { strokeDasharray: 1, strokeDashoffset: 1 });
    let shown = false;
    tl.call(() => {
      const show = tl.scrollTrigger.direction > 0;
      if (show === shown) return;
      shown = show;
      animate(stickers, show
        ? { scale: [0, 1], opacity: [0, 1], rotate: () => [utils.random(-35, 35), 0], duration: 750, ease: "outBack(2.2)", delay: stagger(65, { from: "random" }) }
        : { scale: 0, opacity: 0, duration: 250, ease: "inQuad", delay: stagger(20) });
      animate(notes, show
        ? { clipPath: ["inset(-20% 100% -20% 0)", "inset(-20% 0% -20% 0)"], duration: 900, ease: "inOutSine", delay: stagger(140, { start: 650 }) }
        : { clipPath: "inset(-20% 100% -20% 0)", duration: 200, ease: "inQuad" });
      animate(ink, show
        ? { strokeDashoffset: [1, 0], duration: 700, ease: "inOutQuad", delay: stagger(120, { start: 1100 }) }
        : { strokeDashoffset: 1, duration: 200 });
    }, [], "open+=0.55");
    // stickers stuck across the middle can't turn with either page: they peel off as the book starts to close
    // (and go back on if you scroll back)
    let midsOn = true;
    tl.call(() => {
      const on = tl.scrollTrigger.direction < 0, mids = [...layer.querySelectorAll(".sticker")];
      if (on === midsOn) return;
      midsOn = on;
      if (mids.length) animate(mids, on
        ? { scale: [0, 1], opacity: [0, 1], rotate: 0, duration: 600, ease: "outBack(2)" }
        : { scale: 0, opacity: 0, rotate: () => utils.random(-30, 30), duration: 300, ease: "inBack(1.5)" });
    }, [], "close");

    // ---- anime.js: entry and exit ----
    const shine = [...book.querySelectorAll(".cover__fl, .cover__frame")];
    const below = { y: "75vh", rotateX: 58, rotateZ: -26, scale: 0.7, opacity: 0 };
    const above = { y: "-85vh", rotateX: -40, rotateZ: 22, scale: 0.75, opacity: 0 };
    utils.set(wrap, below);
    let state = "below", current;
    const go = (to) => {
      if (state === to) return;
      const from = state; state = to;
      current?.pause();
      if (to === "in") {
        const start = from === "above" ? above : below;
        current = createTimeline()
          .add(wrap, {
            y: [start.y, 0], rotateX: [start.rotateX, 0], rotateZ: [start.rotateZ, 0], scale: [start.scale, 1],
            opacity: { from: 0, to: 1, duration: 300, ease: "outQuad" }, duration: 1500, ease: "outElastic(1, .75)",
          }, 0)
          .add(shine, { opacity: [0.25, 1], scale: [0.96, 1], duration: 700, ease: "outBack(2)", delay: stagger(70) }, 450);
      } else {
        const end = to === "above" ? above : below;
        current = animate(wrap, {
          y: end.y, rotateX: end.rotateX, rotateZ: end.rotateZ, scale: end.scale,
          opacity: { to: 0, delay: 350, duration: 350 }, duration: 800, ease: to === "above" ? "inBack(1.6)" : "inQuad",
        });
      }
    };
    // drops in as the section comes up the screen; leaves downward if you scroll back above it
    ScrollTrigger.create({ trigger: section, start: "top 55%", onEnter: () => go("in"), onLeaveBack: () => go("below") });
    // flung up and away once the scroll story is done; comes back down if you scroll back to it
    ScrollTrigger.create({ trigger: section, start: "bottom bottom", onEnter: () => go("above"), onLeaveBack: () => go("in") });
  }
}
