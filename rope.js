// The rope: its own screen between the book and Contact. It holds still (pinned) while a bold red line, the Journey
// line with its glowing head, draws itself across with the scroll; then the ID card's strap appears wound three times
// round it and hanging straight down off the bottom of the screen, into Contact, where the 3D strap (lanyard.js)
// carries on down to the card. Once drawn it stays drawn.
// The strap is drawn here to match the 3D one: same width on screen, same black woven look (style.css .strap-*).

export const portrait = matchMedia("(max-aspect-ratio: 1/1)");
// the card's framing in Contact (lanyard.js props); the rope's strap hangs exactly where the card's strap starts
export const cardFit = () => (portrait.matches
  ? { anchor: "center", size: 0.32, strapLength: 0.3, strapWidth: 1 }
  : { anchor: "right", size: 0.5, strapLength: 0.45, strapWidth: 1 });
const anchorX = () => (portrait.matches ? 0.5 : 0.73); // lanyard.js ANCHORS
// the 3D strap's width on screen, from lanyard.js's framing (card 1.6 x 2.25, strap 0.36 x strapWidth, in its units)
const strapPx = (w, h) => { const f = cardFit(), viewH = Math.max(2.25 / f.size, 1.6 / 0.72 / (w / h)); return (0.36 * f.strapWidth * h) / viewH; };
const lineY = (x) => 0.42 + 0.06 * Math.sin(Math.PI * x); // across the middle, sagging a little (fractions of the screen)

const section = document.querySelector(".rope");
if (section) {
  const svg = section.querySelector(".rope__svg"), line = section.querySelector(".rope__line"), tip = section.querySelector(".rope__tip");
  const drop = section.querySelector(".rope__drop"), wrapsG = section.querySelector(".rope__wraps");
  const NS = "http://www.w3.org/2000/svg", TURNS = 3;
  const shape = () => { // in real pixels: a stretched viewBox would break the dash maths
    const w = svg.clientWidth, h = svg.clientHeight;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    let d = "";
    for (let i = 0; i <= 60; i++) { const x = -0.02 + (1.04 * i) / 60; d += (i ? " L " : "M ") + `${(x * w).toFixed(1)} ${(lineY(x) * h).toFixed(1)}`; }
    line.setAttribute("d", d);
    // the strap: three turns round the line, each seen as a band slanting across the front of it, the last one
    // running into the straight drop down to the bottom of the screen
    const bw = strapPx(w, h), ax = anchorX() * w, ry = lineY(anchorX()) * h;
    const R = 10 + bw * 0.28, bulge = bw * 0.16, pitch = bw * 0.95, x0 = ax - bw / 2 - TURNS * pitch;
    wrapsG.replaceChildren();
    for (let k = 0; k < TURNS; k++) {
      const xa = x0 + k * pitch, y1 = ry - R, y2 = ry + R;
      const band = `M ${xa} ${y1} Q ${xa + bw / 2} ${y1 - bulge} ${xa + bw} ${y1} L ${xa + bw + pitch} ${y2} Q ${xa + pitch + bw / 2} ${y2 + bulge} ${xa + pitch} ${y2} Z`;
      const g = document.createElementNS(NS, "g");
      g.setAttribute("class", "wrap");
      for (const cls of ["strap-base", "strap-weave", ""]) {
        const p = document.createElementNS(NS, "path");
        p.setAttribute("d", band);
        if (cls) p.setAttribute("class", cls); else p.setAttribute("fill", "none"); // the outline
        g.append(p);
      }
      wrapsG.append(g);
    }
    for (const r of drop.children) { r.setAttribute("x", ax - bw / 2); r.setAttribute("y", ry); r.setAttribute("width", bw); r.setAttribute("height", h - ry + 2); }
    showTurns();
  };
  let done = false;
  const turns = { n: 0 }; // how many of the turns are showing (0..3), each fading in as n passes it
  const showTurns = () => [...wrapsG.children].forEach((g, i) => (g.style.opacity = Math.min(1, Math.max(0, turns.n - i))));
  new ResizeObserver(shape).observe(svg);
  portrait.addEventListener("change", shape);
  shape();

  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !window.gsap || !window.ScrollTrigger) {
    done = true; line.style.strokeDashoffset = 0; turns.n = TURNS; showTurns();
  } else {
    const head = () => { // the glowing head rides the end of the drawn part while it draws (as on Journey)
      const off = parseFloat(line.style.strokeDashoffset) || 0, L = line.getTotalLength(), p = line.getPointAtLength(L * (1 - off / 1000));
      tip.setAttribute("cx", p.x); tip.setAttribute("cy", p.y);
      tip.style.visibility = off > 1 && off < 999 ? "visible" : "hidden";
    };
    gsap.set(drop, { scaleY: 0, transformOrigin: "50% 0%" });
    const tl = gsap.timeline({ paused: true, onUpdate: head })
      .fromTo(line, { strokeDashoffset: 1000 }, { strokeDashoffset: 0, ease: "none", duration: 0.68 }) // the line first, on its own
      .to(turns, { n: TURNS, duration: 0.18, ease: "none", onUpdate: showTurns })                        // then the turns, one by one
      .to(drop, { scaleY: 1, duration: 0.14, ease: "power1.in" });                                       // then it drops away down
    ScrollTrigger.create({
      trigger: section, start: "top top", end: "+=110%", pin: true,
      onUpdate: (st) => {
        if (st.progress > 0.97) done = true;
        gsap.to(tl, { progress: done ? 1 : st.progress / 0.97, duration: 0.5, ease: "power2.out", overwrite: true });
      },
    });
  }
}
