// Journey, ported from Gouravv015/masihuddin-portfolio (src/components/Journey.jsx + its timeline in Home.jsx):
// the stage pins and, as you scroll, a bold line comes in from off-screen and draws itself across the top. When it
// reaches a marker, the marker pops and fills and that milestone's chapter (a big year rising out of a mask, a
// count, a title and a line or two) takes over the lower half from the last one.
{
  const stage = document.querySelector(".journey__stage");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (stage) {
    const svg = stage.querySelector(".journey__line");
    const path = stage.querySelector(".journey__draw");
    const tip = stage.querySelector(".journey__tip");
    const marks = [...stage.querySelectorAll(".journey__mark")];
    const chapters = [...stage.querySelectorAll(".journey__chapter")];

    // The route is designed in a fixed box and scaled to the line area's real size, so the stroke keeps an even
    // width. It's the reference route mirrored, starting above the top-right corner (off-screen, so you can't
    // see where the line comes from) and winding right to left.
    const BOX = [1000, 400];
    const ROUTE = "M 1060 -130 C 960 40, 830 110, 700 120 S 560 320, 445 250 C 360 200, 340 90, 400 80 C 470 70, 460 230, 340 250 S 120 140, -20 180";
    const SPOTS = [[880, 60], [700, 120], [445, 250], [400, 80], [200, 205], [40, 175]]; // roughly where each marker sits
    const scalePath = (d, sx, sy) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => `${(x * sx).toFixed(1)} ${(y * sy).toFixed(1)}`);
    let ats = [], L = 0;

    function layout() {
      const w = svg.clientWidth, h = svg.clientHeight;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      path.setAttribute("d", scalePath(ROUTE, w / BOX[0], h / BOX[1]));
      L = path.getTotalLength();
      const nearest = (x, y) => {
        let best = 0;
        for (let s = 0, gap = Infinity; s <= 600; s++) {
          const q = path.getPointAtLength((s / 600) * L);
          const g = Math.hypot(q.x - x, q.y - y);
          if (g < gap) [gap, best] = [g, s / 600];
        }
        return best;
      };
      ats = marks.map((mark, i) => {
        const [sx, sy] = SPOTS[i % SPOTS.length];
        const at = nearest((sx * w) / BOX[0], (sy * h) / BOX[1]);
        const p = path.getPointAtLength(at * L);
        mark.style.left = `${(p.x / w) * 100}%`;
        mark.style.top = `${(p.y / h) * 100}%`;
        mark.style.visibility = "visible";
        return at;
      });
      path.style.strokeDasharray = `${L} ${L}`;
    }
    layout();

    if (reduce || !window.gsap || !window.ScrollTrigger) {
      path.style.strokeDashoffset = 0;
    } else {
      const story = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: stage, start: "top top",
          end: () => `+=${innerHeight * (marks.length * 0.55 + 0.3)}`,
          pin: true, scrub: 0.6, // the line trails the scroll a touch, so drawing and retracting both glide
          // no invalidateOnRefresh: none of the tweens depend on layout, and re-recording their start values on a
          // refresh (fonts, the loader, a reload partway down) could capture "every chapter shown" as the start,
          // which then stacked all six chapters on screen when scrolling back up
        },
      });
      // draw the line (stroke-dashoffset from full to none) and keep the glowing tip on its end
      const draw = { p: 0 };
      story.fromTo(draw, { p: 0 }, {
        p: 1, duration: 1,
        onUpdate() {
          path.style.strokeDashoffset = L * (1 - draw.p);
          const q = path.getPointAtLength(draw.p * L);
          tip.setAttribute("cx", q.x);
          tip.setAttribute("cy", q.y);
          tip.style.visibility = draw.p > 0 && draw.p < 1 ? "visible" : "hidden";
        },
      }, 0);
      gsap.set(chapters, { autoAlpha: 0 });
      marks.forEach((mark, i) => {
        const at = ats[i], chapter = chapters[i];
        story
          .from(mark.querySelector(".journey__dot"), { scale: 0, duration: 0.025, ease: "back.out(3)" }, at - 0.01)
          .from(mark.querySelector(".journey__fill"), { scale: 0, duration: 0.03, ease: "back.out(3)" }, at)
          .from(mark.querySelector(".journey__label"), { autoAlpha: 0, y: 6, duration: 0.04 }, at)
          .set(chapter, { autoAlpha: 1 }, at)
          .from(chapter.querySelector(".journey__year"), { yPercent: 102, duration: 0.07, ease: "expo.out" }, at)
          .from(chapter.querySelectorAll(".journey__count, .journey__title, .journey__text"),
            { autoAlpha: 0, y: 28, duration: 0.06, stagger: 0.012, ease: "power3.out" }, at + 0.015);
        // hand over to the next chapter just before the line reaches its marker
        if (i < marks.length - 1) {
          const out = Math.max(at + 0.08, ats[i + 1] - 0.045);
          story
            .to(chapter.querySelector(".journey__year"), { yPercent: -102, duration: 0.045, ease: "power2.in" }, out)
            .to(chapter.querySelector(".journey__body"), { autoAlpha: 0, y: -20, duration: 0.035, ease: "power2.in" }, out)
            .set(chapter, { autoAlpha: 0 }, out + 0.045);
        }
      });
      story.to({}, { duration: 0.1 }); // a beat on the last chapter before the section moves on
      // the line area's size changes with the window: re-fit the route and markers
      let lastW = innerWidth;
      addEventListener("resize", () => { if (innerWidth !== lastW) { lastW = innerWidth; layout(); path.style.strokeDashoffset = L * (1 - draw.p); } });
    }
  }
}
