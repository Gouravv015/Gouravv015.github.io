// Work: numbered project cards on a 3D ring that the scroll turns (after Gouravv015/pranshu-portfolio).
// The section pins while you scroll; the card facing you comes forward, its neighbours swing away and dim,
// and the ring winds down like a spiral. Hovering the front card tilts it toward the cursor like React Bits'
// Tilted Card, with its layers (picture, title, button) at different depths, and React Bits' Border Glow
// lights the edge nearest the cursor.
{
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const ring = document.querySelector(".ring");
  const spin = ring.querySelector(".ring__spin");
  const cards = [...spin.querySelectorAll(".card")];
  // wrap each card's content in a face that can tilt independently of the card's place on the ring
  cards.forEach((c) => {
    const face = Object.assign(document.createElement("span"), { className: "card__in" });
    face.append(...c.childNodes, Object.assign(document.createElement("span"), { className: "card__glow" }));
    c.append(face);
  });
  const cur = ring.querySelector(".ring__cur");
  const N = cards.length, STEP = 360 / N;
  let current = -1;

  function turn(p) { // p: 0 -> 1 across the pinned scroll
    const at = p * (N - 1); // which card faces you (fractional)
    const r = cards[0].offsetWidth * 0.98, rise = cards[0].offsetHeight * 0.42;
    spin.style.transform = `translateZ(${-r}px) translateY(${-at * rise}px) rotateY(${-at * STEP}deg)`;
    cards.forEach((c, i) => {
      const off = Math.abs(i - at); // how far round the ring this card is from the front
      c.style.opacity = Math.max(0, 1 - off * 0.38).toFixed(3);
      c.style.filter = `brightness(${Math.max(0.35, 1 - off * 0.3).toFixed(3)})`;
    });
    const n = Math.round(at);
    cards.forEach((c, i) => c.classList.toggle("is-front", i === n && Math.abs(i - at) < 0.18));
    if (n !== current) {
      const dir = n > current ? 1 : -1;
      current = n;
      cur.textContent = String(n + 1).padStart(2, "0");
      if (!reduce && window.gsap) gsap.fromTo(cur, { yPercent: 70 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.45, ease: "expo.out", overwrite: true });
    }
  }

  if (!reduce && window.ScrollTrigger) {
    ScrollTrigger.create({
      trigger: ring, start: "top top", end: () => "+=" + innerHeight * 0.75 * (N - 1),
      pin: true, scrub: 0.8, invalidateOnRefresh: true,
      onUpdate: (st) => turn(st.progress),
      onRefresh: (st) => turn(st.progress),
    });
  }
  turn(0);

  // Tilted Card + Border Glow on the front card
  if (fine && !reduce && window.gsap) {
    cards.forEach((card) => {
      const face = card.querySelector(".card__in");
      const num = card.querySelector(".card__n"), of = card.querySelector(".card__of");
      const q = (el, prop, d = 0.6) => gsap.quickTo(el, prop, { duration: d, ease: "power3" });
      const rx = q(face, "--rx"), ry = q(face, "--ry"), s = q(face, "--s", 0.8), hv = q(face, "--hover", 0.5), edge = q(face, "--edge", 0.35);
      const nx = q(num, "x", 0.9), ny = q(num, "y", 0.9), ox = q(of, "x", 1.1), oy = q(of, "y", 1.1);
      let inside = false;
      const leave = () => {
        if (!inside) return;
        inside = false;
        card.classList.remove("is-hover");
        rx(0); ry(0); s(1); hv(0); edge(0); nx(0); ny(0); ox(0); oy(0);
      };
      card.addEventListener("pointermove", (e) => {
        if (!card.classList.contains("is-front")) return leave();
        const r = face.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height; // 0..1
        if (!inside) { inside = true; card.classList.add("is-hover"); }
        face.style.setProperty("--mx", `${px * 100}%`);
        face.style.setProperty("--my", `${py * 100}%`);
        // Border Glow: strongest when the pointer is close to an edge
        const d = Math.min(px, 1 - px, (py * r.height) / r.width, ((1 - py) * r.height) / r.width);
        edge(Math.max(0.35, 1 - d / 0.22));
        rx((0.5 - py) * 14); ry((px - 0.5) * 18); s(1.035); hv(1);
        nx((0.5 - px) * 22); ny((0.5 - py) * 16); ox((0.5 - px) * 10); oy((0.5 - py) * 8);
      });
      card.addEventListener("pointerleave", leave);
    });
  }
}
