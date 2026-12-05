// The back of the contact ID card: where Akhil works now. ProductSquads' logo stands up off the card in 3D (lanyard.js
// backLogo); under it, a weather card like a phone widget for that place: the city, the local time (live), the
// temperature, the sky and the day's low / high, from Open-Meteo (free, no key), refreshed every 10 minutes. The card's
// sky and its icon follow the real weather there, day or night.
const PLACE = { city: "Ahmedabad", lat: 23.0225, lon: 72.5714, tz: "Asia/Kolkata", zone: "IST" };
export const BACK_LOGO = { src: "assets/productsquads-logo.png", width: 0.74, centerY: 0.255 };

const weather = { temp: null, code: null, lo: null, hi: null, day: 1 };
// WMO weather codes -> words and an icon kind (the kind also picks the card's sky)
const SKY = (c) => c == null ? ["", "cloud"] : c === 0 ? ["Clear", "clear"] : c === 1 ? ["Mostly clear", "clear"] : c === 2 ? ["Partly cloudy", "partly"]
  : c === 3 ? ["Cloudy", "cloud"] : c <= 48 ? ["Foggy", "fog"] : c <= 67 || (c >= 80 && c <= 82) ? ["Rain", "rain"]
  : c <= 77 || (c >= 85 && c <= 86) ? ["Snow", "snow"] : ["Thunderstorm", "storm"];
// the card's sky for each kind: [day top, day bottom], [night top, night bottom]
const CARD_SKY = {
  clear: [["#1f63c9", "#4ea3f7"], ["#0a1236", "#1f3478"]], partly: [["#2a64b8", "#5f9be0"], ["#0d1638", "#243a72"]],
  cloud: [["#3f5372", "#7189ab"], ["#141b2c", "#2f3d5a"]], fog: [["#56606f", "#8b95a5"], ["#1a1e27", "#3a414f"]],
  rain: [["#25344d", "#4b6488"], ["#0f1522", "#27354d"]], snow: [["#5e78a0", "#a9bcd8"], ["#18213a", "#3c4c6e"]],
  storm: [["#1c2033", "#3b4166"], ["#0b0c16", "#262a45"]],
};

export async function loadWeather(onChange) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${PLACE.lat}&longitude=${PLACE.lon}&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=${encodeURIComponent(PLACE.tz)}&forecast_days=1`;
  try {
    const r = await fetch(url);
    if (!r.ok) return;
    const d = await r.json();
    Object.assign(weather, { temp: Math.round(d.current.temperature_2m), code: d.current.weather_code, day: d.current.is_day, lo: Math.round(d.daily.temperature_2m_min[0]), hi: Math.round(d.daily.temperature_2m_max[0]) });
    onChange();
  } catch { /* offline: the card shows the place and time only */ }
}

// Weather icons, drawn in layers like a phone's weather app: a glowing gradient sun, a crescent moon with a halo,
// soft two-tone clouds with a shadow, teardrop rain, six-armed snowflakes, a lit bolt, misty fog bars.
function icon(x, kind, cx, cy, s, day) {
  const sun = (sx, sy, r) => {
    const halo = x.createRadialGradient(sx, sy, r * 0.6, sx, sy, r * 2.3);
    halo.addColorStop(0, "rgba(255,200,70,.5)"); halo.addColorStop(1, "rgba(255,200,70,0)");
    x.fillStyle = halo; x.beginPath(); x.arc(sx, sy, r * 2.3, 0, Math.PI * 2); x.fill();
    x.save(); x.translate(sx, sy); x.fillStyle = "#ffcf4a";
    for (let i = 0; i < 12; i++) { x.rotate(Math.PI / 6); x.beginPath(); x.roundRect(-r * 0.09, -r * 1.62, r * 0.18, r * 0.36, r * 0.09); x.fill(); }
    x.restore();
    const core = x.createRadialGradient(sx - r * 0.3, sy - r * 0.35, r * 0.1, sx, sy, r);
    core.addColorStop(0, "#fff6c4"); core.addColorStop(0.55, "#ffcd3c"); core.addColorStop(1, "#ff9e1b");
    x.fillStyle = core; x.beginPath(); x.arc(sx, sy, r, 0, Math.PI * 2); x.fill();
  };
  const moon = (sx, sy, r) => {
    const halo = x.createRadialGradient(sx, sy, r * 0.7, sx, sy, r * 2.2);
    halo.addColorStop(0, "rgba(200,212,255,.38)"); halo.addColorStop(1, "rgba(200,212,255,0)");
    x.fillStyle = halo; x.beginPath(); x.arc(sx, sy, r * 2.2, 0, Math.PI * 2); x.fill();
    const face = x.createLinearGradient(sx - r, sy - r, sx + r, sy + r);
    face.addColorStop(0, "#ffffff"); face.addColorStop(1, "#c9d2f3");
    x.save(); x.beginPath(); x.arc(sx, sy, r, 0, Math.PI * 2); x.clip(); // a crescent: the disc less an offset disc
    x.beginPath(); x.arc(sx, sy, r, 0, Math.PI * 2); x.arc(sx + r * 0.5, sy - r * 0.32, r * 0.82, 0, Math.PI * 2);
    x.fillStyle = face; x.fill("evenodd"); x.restore();
    x.fillStyle = "#fff"; for (const [dx, dy, k] of [[1.15, 0.55, 0.07], [0.75, 1.05, 0.05], [1.45, -0.15, 0.045]]) { x.beginPath(); x.arc(sx + r * dx, sy + r * dy, r * k, 0, Math.PI * 2); x.fill(); }
  };
  const puff = (ox, oy, k) => { // one cloud outline: three puffs on a rounded base
    x.beginPath();
    x.arc(ox - 0.3 * k, oy + 0.06 * k, 0.24 * k, 0, Math.PI * 2);
    x.arc(ox + 0.02 * k, oy - 0.1 * k, 0.34 * k, 0, Math.PI * 2);
    x.arc(ox + 0.34 * k, oy + 0.08 * k, 0.22 * k, 0, Math.PI * 2);
    x.roundRect(ox - 0.54 * k, oy + 0.02 * k, 1.1 * k, 0.3 * k, 0.15 * k);
  };
  const cloud = (ox, oy, k, dark = false) => {
    // a second cloud behind, then the front one: white to pale blue, lifted by a soft shadow
    puff(ox + 0.28 * k, oy - 0.16 * k, k * 0.62);
    x.fillStyle = dark ? "#59627a" : "rgba(214,225,244,.9)"; x.fill();
    x.save(); x.shadowColor = "rgba(0,10,40,.35)"; x.shadowBlur = k * 0.12; x.shadowOffsetY = k * 0.05;
    const g = x.createLinearGradient(0, oy - 0.45 * k, 0, oy + 0.35 * k);
    g.addColorStop(0, dark ? "#9aa3b8" : "#ffffff"); g.addColorStop(1, dark ? "#5c6680" : "#d7e2f3");
    puff(ox, oy, k); x.fillStyle = g; x.fill(); x.restore();
  };
  const drop = (dx, dy, k) => { // a teardrop
    const g = x.createLinearGradient(0, dy - k, 0, dy + k * 0.6);
    g.addColorStop(0, "#bfe5ff"); g.addColorStop(1, "#3fa2f5");
    x.fillStyle = g; x.beginPath(); x.moveTo(dx, dy - k);
    x.bezierCurveTo(dx + k * 0.15, dy - k * 0.45, dx + k * 0.55, dy - k * 0.05, dx + k * 0.55, dy + k * 0.25);
    x.arc(dx, dy + k * 0.25, k * 0.55, 0, Math.PI); x.bezierCurveTo(dx - k * 0.55, dy - k * 0.05, dx - k * 0.15, dy - k * 0.45, dx, dy - k); x.fill();
  };
  const flake = (fx, fy, k) => {
    x.strokeStyle = "#ffffff"; x.lineWidth = k * 0.16; x.lineCap = "round";
    for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; x.beginPath(); x.moveTo(fx - Math.cos(a) * k, fy - Math.sin(a) * k); x.lineTo(fx + Math.cos(a) * k, fy + Math.sin(a) * k); x.stroke(); }
  };
  const light = (lx, ly, r) => (day ? sun(lx, ly, r) : moon(lx, ly, r));
  if (kind === "clear") light(cx, cy, s * 0.3);
  else if (kind === "partly") { light(cx + s * 0.2, cy - s * 0.18, s * 0.22); cloud(cx - s * 0.06, cy + s * 0.12, s * 0.78); }
  else if (kind === "fog") {
    cloud(cx, cy - s * 0.1, s * 0.78);
    x.lineCap = "round"; x.lineWidth = s * 0.07;
    [[-0.34, 0.32, 0.26, 0.32, 0.75], [-0.22, 0.47, 0.38, 0.47, 0.5]].forEach(([a, b, c, d, o]) => { x.strokeStyle = `rgba(235,240,250,${o})`; x.beginPath(); x.moveTo(cx + a * s, cy + b * s); x.lineTo(cx + c * s, cy + d * s); x.stroke(); });
  } else {
    cloud(cx, cy - s * 0.1, s * 0.82, kind === "storm");
    if (kind === "rain") [[-0.24, 0.42], [0.02, 0.5], [0.28, 0.42]].forEach(([a, b]) => drop(cx + a * s, cy + b * s, s * 0.1));
    if (kind === "snow") [[-0.24, 0.44], [0.04, 0.54], [0.3, 0.44]].forEach(([a, b]) => flake(cx + a * s, cy + b * s, s * 0.08));
    if (kind === "storm") {
      x.save(); x.shadowColor = "rgba(255,210,80,.8)"; x.shadowBlur = s * 0.12; x.fillStyle = "#ffd447";
      x.beginPath(); x.moveTo(cx + s * 0.06, cy + s * 0.18); x.lineTo(cx - s * 0.14, cy + s * 0.48); x.lineTo(cx - s * 0.01, cy + s * 0.48);
      x.lineTo(cx - s * 0.08, cy + s * 0.74); x.lineTo(cx + s * 0.18, cy + s * 0.38); x.lineTo(cx + s * 0.04, cy + s * 0.38); x.closePath(); x.fill(); x.restore();
    }
  }
}

// paints the whole back face (lanyard.js paintBack): w x h canvas, portrait
export function paintBack(x, w, h) {
  const bg = x.createRadialGradient(w / 2, h * 0.3, 0, w / 2, h * 0.3, h * 0.8);
  bg.addColorStop(0, "#202026"); bg.addColorStop(1, "#0c0c0e");
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.textAlign = "center"; x.textBaseline = "alphabetic";
  x.fillStyle = "rgba(242,239,233,.5)"; x.font = `600 ${w * 0.034}px "Space Grotesk", sans-serif`;
  x.fillText("C U R R E N T L Y   A T", w / 2, h * 0.16);
  // (the logo stands here in 3D, around 0.255 of the height)
  x.fillStyle = "#f2efe9"; x.font = `700 ${w * 0.05}px Urbanist, sans-serif`;
  x.fillText("AI Software Engineer", w / 2, h * 0.405);
  x.fillStyle = "#F02D3A"; x.fillRect(w / 2 - w * 0.05, h * 0.425, w * 0.1, h * 0.004);
  // a soft shadow where the weather card (a raised slab, lanyard.js backPanel) stands off the card
  const sx = w * WEATHER.x, sy = h * WEATHER.y, sw = w * WEATHER.w, sh = h * WEATHER.h;
  x.save(); x.shadowColor = "rgba(0,0,0,.7)"; x.shadowBlur = w * 0.06; x.shadowOffsetY = w * 0.02;
  x.fillStyle = "#0c0c0e"; x.beginPath(); x.roundRect(sx, sy, sw, sh, w * 0.07); x.fill(); x.restore();
}

// where the weather card sits on the back (fractions of the card) - it's its own 3D slab (lanyard.js backPanel)
export const WEATHER = { x: 0.07, y: 0.47, w: 0.86, h: 0.45 };

// paints the weather card, like a phone widget, filling a pw x ph canvas; its sky follows the real weather there
export function paintWeather(x, pw, ph) {
  const w = pw / WEATHER.w, px = 0, py = 0, r = w * 0.07; // w: the whole card's width, for the sizes below
  x.clearRect(0, 0, pw, ph);
  const [sky, kind] = SKY(weather.code), day = weather.day;
  const [c0, c1] = CARD_SKY[kind][day ? 0 : 1];
  x.beginPath(); x.roundRect(px, py, pw, ph, r);
  const g = x.createLinearGradient(px, py, px + pw * 0.4, py + ph); g.addColorStop(0, c0); g.addColorStop(1, c1);
  x.fillStyle = g; x.fill();
  x.save(); x.beginPath(); x.roundRect(px, py, pw, ph, r); x.clip();
  if (!day) { // a few stars on a night sky
    for (let i = 0; i < 34; i++) { x.fillStyle = `rgba(255,255,255,${0.25 + ((i * 37) % 10) / 16})`; x.beginPath(); x.arc(px + ((i * 137.5) % pw), py + ((i * 71.3) % (ph * 0.62)), ((i % 3) + 1.2) * (w / 1024), 0, Math.PI * 2); x.fill(); }
  }
  if (kind === "rain" || kind === "storm") { // streaks of rain across the card
    x.strokeStyle = "rgba(170,205,255,.18)"; x.lineWidth = w * 0.003; x.lineCap = "round";
    for (let i = 0; i < 30; i++) { const sx = px + ((i * 97.7) % pw), sy = py + ((i * 53.9) % ph); x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx - w * 0.012, sy + w * 0.04); x.stroke(); }
  }
  const glow = x.createRadialGradient(px + pw * 0.82, py + ph * 0.18, 0, px + pw * 0.82, py + ph * 0.18, pw * 0.6); // light from the icon's corner
  glow.addColorStop(0, day ? "rgba(255,255,255,.18)" : "rgba(190,205,255,.12)"); glow.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = glow; x.fillRect(px, py, pw, ph);
  const sheen = x.createLinearGradient(0, py, 0, py + ph * 0.45); sheen.addColorStop(0, "rgba(255,255,255,.1)"); sheen.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = sheen; x.fillRect(px, py, pw, ph * 0.45);
  x.restore();
  x.strokeStyle = "rgba(255,255,255,.16)"; x.lineWidth = w * 0.002; x.beginPath(); x.roundRect(px + 1, py + 1, pw - 2, ph - 2, r); x.stroke();
  const L = px + pw * 0.09, f = w / 1024;
  // pin + city
  const pX = L + 16 * f, pY = py + ph * 0.15 - 4 * f, pr = 15 * f; // a map pin: round head tapering to a point
  x.fillStyle = "#fff"; x.beginPath(); x.moveTo(pX, pY + pr * 2.3);
  x.bezierCurveTo(pX - pr * 0.4, pY + pr * 1.4, pX - pr, pY + pr * 0.7, pX - pr, pY); x.arc(pX, pY, pr, Math.PI, 0);
  x.bezierCurveTo(pX + pr, pY + pr * 0.7, pX + pr * 0.4, pY + pr * 1.4, pX, pY + pr * 2.3); x.fill();
  x.fillStyle = c0; x.beginPath(); x.arc(pX, pY, pr * 0.4, 0, Math.PI * 2); x.fill();
  x.fillStyle = "#fff"; x.textAlign = "left"; x.font = `600 ${58 * f}px "Space Grotesk", sans-serif`;
  x.fillText(PLACE.city, L + 48 * f, py + ph * 0.15 + 20 * f);
  icon(x, kind, px + pw * 0.79, py + ph * 0.24, 170 * f, day);
  // temperature (or the time while there's no weather yet)
  const time = new Intl.DateTimeFormat("en-IN", { timeZone: PLACE.tz, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date()).toUpperCase();
  x.font = `500 ${190 * f}px "Space Grotesk", sans-serif`;
  x.fillText(weather.temp == null ? "--°" : `${weather.temp}°`, L - 6 * f, py + ph * 0.55);
  x.font = `500 ${54 * f}px "Space Grotesk", sans-serif`; x.fillStyle = "rgba(255,255,255,.92)";
  x.fillText(sky || "Weather loading", L, py + ph * 0.71);
  x.fillText(weather.lo == null ? "" : `${weather.lo}° / ${weather.hi}°`, L, py + ph * 0.86);
  x.textAlign = "right"; x.fillStyle = "#fff"; x.font = `600 ${54 * f}px "Space Grotesk", sans-serif`;
  x.fillText(time, px + pw * 0.91, py + ph * 0.86);
  x.font = `500 ${30 * f}px "Space Grotesk", sans-serif`; x.fillStyle = "rgba(255,255,255,.6)";
  x.fillText(`local time · ${PLACE.zone}`, px + pw * 0.91, py + ph * 0.93);
}
