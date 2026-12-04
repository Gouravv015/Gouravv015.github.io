// Slide to commit: a port of React Bits' Slide Commit (reactbits.dev/micro/slide-commit, MIT + Commons Clause,
// (c) David Haz) from React + Motion to plain JS + GSAP. Same pieces and numbers: drag the handle across; the handle
// stretches into a pill as it goes and the label fades; let go short of the end and it springs home (squashing as it
// overshoots); reach the end and it commits: a spinner while onConfirm()'s promise runs, then a tick and the done
// label (the pill stays full, with a little landing dip), or a shake and the error label. Keyboard: arrows, End, Home.
// Styles: style.css (.slide-commit). GSAP is the global from the CDN script.
const PAD = 4, SQUASH_MAX = 0.08, SQUASH_DIV = 110, SWELL = 1.03, MIN_PENDING = 300, LANDING_DIP = 0.026;
const SHAKE = [0, -5, 5, -3, 3, -1, 0];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const svg = (body, sw = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const ARROW = svg('<path d="M4 12h15"/><path d="M13 6l6 6-6 6"/>');
const TICK = svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 2.5);
const SPINNER = '<svg class="slide-commit__spinner" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-opacity=".25"/><path d="M12 3a9 9 0 0 1 9 9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';

export function createSlideCommit(root, { label = "Slide to send", doneLabel = "Sent", errorLabel = "Couldn't send", onConfirm, onDone, onError, holdMs = 1500 } = {}) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  root.classList.add("slide-commit");
  root.innerHTML = `<div class="slide-commit__track">
    <span class="slide-commit__label" aria-hidden="true"><span class="slide-commit__text slide-commit__text--plain">${label}</span><span class="slide-commit__text slide-commit__text--error">${errorLabel}</span></span>
    <div class="slide-commit__capsule" role="slider" tabindex="0" aria-label="${label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
      <div class="slide-commit__content">
        <span class="slide-commit__arrow" aria-hidden="true">${ARROW}</span>
        <span class="slide-commit__spin" aria-hidden="true">${SPINNER}</span>
        <span class="slide-commit__done" aria-hidden="true">${TICK}${doneLabel}</span>
      </div>
    </div>
    <span class="slide-commit__sr" aria-live="polite"></span>
  </div>`;
  const $ = (c) => root.querySelector(c);
  const track = $(".slide-commit__track"), capsule = $(".slide-commit__capsule"), content = $(".slide-commit__content");
  const say = $(".slide-commit__label"), arrow = $(".slide-commit__arrow"), spinEl = $(".slide-commit__spin"), sr = $(".slide-commit__sr");

  // the animated values (Motion's motion values in the original)
  const s = { x: 0, anchor: 0, shown: 1, spin: 0, pulse: 1, shake: 0, swell: 1 };
  let phase = "idle", grip = null, run = 0, timer = 0, homeTimer = 0, lastPct = -1;
  let GRIP = 48, INNER = 272, TRAVEL = 224, gripR = 24;
  const setPhase = (p) => {
    phase = p; root.dataset.phase = p;
    sr.textContent = p === "pending" ? "Working" : p === "done" ? doneLabel : p === "error" ? errorLabel : "";
    capsule.toggleAttribute("aria-busy", p === "pending");
  };

  const render = () => {
    const seen = clamp(s.x, 0, TRAVEL), edge = seen + GRIP + clamp(s.anchor - seen, 0, TRAVEL);
    capsule.style.clipPath = `inset(0 ${INNER - edge}px 0 0 round ${gripR}px)`;
    const q = 1 - Math.min(SQUASH_MAX, Math.max(0, -s.x) / SQUASH_DIV); // squash while overshooting home
    capsule.style.transform = `scale(${q * s.swell}, ${s.swell / q})`;
    capsule.style.transformOrigin = `${seen}px 50%`;
    content.style.transform = `translateX(${(seen + edge) / 2 - INNER / 2}px)`;
    say.style.opacity = clamp(1 - seen / (TRAVEL * 0.55), 0, 1);
    arrow.style.opacity = s.shown * clamp(1 - (seen - TRAVEL * 0.55) / (TRAVEL * 0.4), 0, 1);
    spinEl.style.opacity = s.spin;
    track.style.transform = `translateX(${s.shake}px) scale(${s.pulse})`;
    const pct = Math.round((seen / TRAVEL) * 100);
    if (pct !== lastPct) { lastPct = pct; capsule.setAttribute("aria-valuenow", pct); capsule.setAttribute("aria-valuetext", `${label}, ${pct}%`); }
  };
  const measure = () => {
    const W = root.clientWidth, H = root.clientHeight;
    GRIP = H - PAD * 2; INNER = W - PAD * 2; TRAVEL = Math.max(1, INNER - GRIP); gripR = Math.max(0, H / 2 - PAD);
    root.style.setProperty("--sc-font", `${clamp(Math.round(H * 0.25), 13, 17)}px`);
    render();
  };
  new ResizeObserver(measure).observe(root);
  const tween = (vars) => gsap.to(s, { ...vars, overwrite: "auto", onUpdate: render });

  // the springs of the original: home has a little bounce (the overshoot squashes), the commit is critically damped
  const goHome = () => tween(reduce ? { x: 0, duration: 0.2, ease: "power3.out" } : { x: 0, duration: 0.6, ease: "back.out(1.9)" });
  const settle = () => {
    setPhase("idle");
    tween({ shown: 1, duration: 0.2, delay: 0.12 });
    tween({ anchor: 0, duration: reduce ? 0 : 0.3, ease: "power2.out" });
  };
  const resolve = (viaKey) => {
    setPhase("done");
    s.anchor = s.x; // the pill stays full while the handle slides home under it
    tween({ spin: 0, duration: 0.12 });
    if (reduce) { s.x = 0; render(); }
    else {
      tween({ x: 0, duration: 0.5, ease: "power3.out" });
      if (!viaKey) gsap.to(s, { keyframes: [{ pulse: 1 - LANDING_DIP, duration: 0.285, ease: "power2.out" }, { pulse: 1, duration: 0.175, ease: "power2.out" }], delay: 0.1, onUpdate: render });
    }
    onDone?.();
    if (holdMs > 0) timer = setTimeout(settle, holdMs);
  };
  const reject = (reason) => {
    setPhase("error");
    onError?.(reason);
    tween({ spin: 0, duration: 0.12 });
    tween({ shown: 1, duration: 0.2, delay: 0.12 });
    if (reduce) goHome();
    else {
      gsap.to(s, { keyframes: SHAKE.map((v) => ({ shake: v, duration: 0.45 / SHAKE.length })), onUpdate: render });
      homeTimer = setTimeout(() => { if (!grip) goHome(); }, 300);
    }
    timer = setTimeout(() => setPhase("idle"), Math.max(holdMs, 1500));
  };
  const commit = (viaKey) => {
    clearTimeout(timer);
    const id = ++run;
    gsap.killTweensOf(s, "x"); s.x = TRAVEL; render();
    let out;
    try { out = onConfirm?.(); } catch (reason) { reject(reason); return; }
    if (!out || typeof out.then !== "function") { tween({ shown: 0, duration: 0.12 }); resolve(viaKey); return; }
    setPhase("pending");
    tween({ shown: 0, duration: 0.2 });
    tween({ spin: 1, duration: 0.2 });
    const t0 = performance.now();
    const later = (fn) => setTimeout(() => { if (id === run) fn(); }, Math.max(0, MIN_PENDING - (performance.now() - t0)));
    out.then(() => later(() => resolve(viaKey)), (reason) => later(() => reject(reason)));
  };

  // dragging
  const local = (clientX) => clientX - track.getBoundingClientRect().left - PAD;
  const move = (e) => {
    const g = grip;
    if (!g || g.id !== e.pointerId) return;
    const at = local(e.clientX);
    if (g.grab === null) { g.grab = at - s.x; return; }
    const next = clamp(at - g.grab, 0, TRAVEL);
    if (Math.abs(next - s.x) > 0.5) g.moved = true;
    g.hist.push([e.timeStamp, next]); if (g.hist.length > 4) g.hist.shift();
    s.x = next; render();
  };
  const up = (e) => {
    const g = grip;
    if (!g || g.id !== e.pointerId) return;
    grip = null;
    removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
    try { track.releasePointerCapture(e.pointerId); } catch {}
    delete root.dataset.held;
    if (s.x >= TRAVEL) commit(false);
    else if (g.moved) goHome();
  };
  track.addEventListener("pointerdown", (e) => {
    if (grip || phase === "pending" || phase === "done" || e.button !== 0) return;
    gsap.killTweensOf(s, "x");
    grip = { id: e.pointerId, grab: null, moved: false, hist: [] };
    root.dataset.held = "";
    try { track.setPointerCapture(e.pointerId); } catch {} // (fails only for synthetic pointers)
    addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
    move(e); // records where on the handle it was grabbed
  });
  capsule.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && fine && !reduce && phase === "idle" && !grip) tween({ swell: SWELL, duration: 0.2 }); });
  capsule.addEventListener("pointerleave", () => tween({ swell: 1, duration: 0.2 }));
  capsule.addEventListener("keydown", (e) => {
    if (phase === "pending" || phase === "done") return;
    const step = TRAVEL / 10;
    if (e.key === "End") { e.preventDefault(); commit(true); }
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); s.x = Math.min(TRAVEL, s.x + step); render(); if (s.x >= TRAVEL) commit(true); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); s.x = Math.max(0, s.x - step); render(); }
    else if (e.key === "Home") { e.preventDefault(); s.x = 0; render(); }
  });

  setPhase("idle");
  measure();
  return {
    reset() { // back to idle at once (when the form is reopened)
      clearTimeout(timer); clearTimeout(homeTimer); run++; gsap.killTweensOf(s);
      Object.assign(s, { x: 0, anchor: 0, shown: 1, spin: 0, pulse: 1, shake: 0, swell: 1 });
      setPhase("idle"); render();
    },
  };
}
