// Journey: a bold line drawn from the top-right corner as you scroll, snaking across the screen and looping
// twice in random places (new places on every visit), through six milestones. Each milestone lights up as the
// line reaches it, and its story replaces the last one in the bottom-left corner.
{
  const section = document.querySelector(".journey");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (section && !reduce && window.ScrollTrigger) {
    const pin = section.querySelector(".journey__pin");
    const svg = section.querySelector(".journey__svg");
    const path = svg.querySelector(".journey__path");
    const dotsG = svg.querySelector(".journey__dots");
    const head = svg.querySelector(".journey__head");
    const items = [...section.querySelectorAll(".journey__list li")];
    const cur = section.querySelector(".journey__cur");
    let STOPS = []; // where along the line (0..1) each milestone sits: one per waypoint, so they stay spread out
    const NS = "http://www.w3.org/2000/svg";
    let L = 0, dots = [], labels = [], current = -1;

    // Catmull-Rom through the points -> one smooth cubic-Bezier path
    const smooth = (P) => {
      let d = `M${P[0][0]},${P[0][1]}`;
      for (let i = 0; i < P.length - 1; i++) {
        const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
        d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`;
      }
      return d;
    };

    function build() {
      const W = pin.clientWidth, H = pin.clientHeight;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      // waypoints from the top-right corner, snaking left; kept above the story in the bottom-left
      // and below the title in the top-left
      const xs = [0.86, 0.72, 0.58, 0.44, 0.3, 0.16, 0.05];
      const way = xs.map((fx, i) => {
        const low = fx < 0.5 ? 0.46 : 0.62; // left half stays higher, clear of the story text
        return [fx * W, H * (0.3 + Math.random() * (low - 0.3) + (i % 2 ? 0.04 : -0.04))];
      });
      // two loops, at two different random waypoints
      const picks = new Set();
      while (picks.size < 2) picks.add(1 + Math.floor(Math.random() * (way.length - 2)));
      const pts = [[W + 14, -14]];
      way.forEach(([x, y], i) => {
        if (!picks.has(i)) return pts.push([x, y]);
        // (the loop's first point is the waypoint itself, so the milestone sits where the curl begins)
        const r = Math.min(W, H) * (0.06 + Math.random() * 0.03), cx = x, cy = y - r;
        for (let k = 0; k <= 6; k++) { // a full turn, entering and leaving at the bottom
          const a = Math.PI / 2 - (k / 6) * Math.PI * 2;
          pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
        }
      });
      path.setAttribute("d", smooth(pts));
      L = path.getTotalLength();
      path.style.strokeDasharray = `${L} ${L}`;
      // milestone i sits on waypoint i (the first six); find how far along the line each one is
      const samples = [];
      for (let l = 0; l <= L; l += 4) { const q = path.getPointAtLength(l); samples.push([l, q.x, q.y]); }
      let from = 0;
      STOPS = way.slice(0, 6).map(([x, y]) => {
        let best = from, bd = Infinity;
        for (let k = from; k < samples.length; k++) {
          const dd = (samples[k][1] - x) ** 2 + (samples[k][2] - y) ** 2;
          if (dd < bd) { bd = dd; best = k; }
          if (dd < 4) break; // first time the line passes through it
        }
        from = best + 1;
        return samples[best][0] / L;
      });

      dotsG.replaceChildren();
      dots = []; labels = [];
      STOPS.forEach((f, i) => {
        const p = path.getPointAtLength(f * L);
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("class", "journey__dot");
        c.setAttribute("cx", p.x); c.setAttribute("cy", p.y); c.setAttribute("r", 13);
        const t = document.createElementNS(NS, "text");
        t.setAttribute("class", "journey__label");
        t.setAttribute("x", p.x); t.setAttribute("y", p.y - 30); t.setAttribute("text-anchor", "middle");
        t.textContent = items[i].dataset.year.toUpperCase();
        dotsG.append(c, t);
        dots.push(c); labels.push(t);
      });
      current = -1;
    }

    function draw(p) {
      const len = p * L;
      path.style.strokeDashoffset = L - len;
      const h = path.getPointAtLength(Math.max(0.01, len));
      head.setAttribute("cx", h.x); head.setAttribute("cy", h.y);
      let n = 0;
      STOPS.forEach((f, i) => { const on = p >= f - 0.005; dots[i].classList.toggle("is-on", on); labels[i].classList.toggle("is-on", on); if (on) n = i; });
      if (n !== current) {
        current = n;
        items.forEach((li, i) => li.classList.toggle("is-cur", i === n));
        dots.forEach((d, i) => d.classList.toggle("is-cur", i === n && p >= STOPS[0] - 0.005));
        cur.textContent = String(n + 1).padStart(2, "0");
      }
    }

    build();
    const st = ScrollTrigger.create({
      trigger: section, start: "top top", end: () => "+=" + innerHeight * 4.5,
      pin: pin, invalidateOnRefresh: true,
      onUpdate: (s) => draw(s.progress),
      onRefresh: (s) => draw(s.progress),
    });
    draw(0);
    let lastW = innerWidth;
    addEventListener("resize", () => { if (innerWidth === lastW) return; lastW = innerWidth; build(); draw(st.progress); });
  } else if (section) {
    section.querySelectorAll(".journey__list li").forEach((li) => li.classList.add("is-cur"));
  }
}
