// The back of the contact ID card: where Akhil works now. ProductSquads' logo stands up off the card in 3D (lanyard.js
// backLogo); under it, a weather card like a phone widget for that place, live: the city and local time, the
// temperature and sky now, the day's high / low, the next five hours, and feels-like / humidity / wind. Its sky is
// painted to match the real weather there (clear day blue, starry night, grey cloud, rain, fog, storm), from
// Open-Meteo (free, no key), refreshed every 10 minutes; the clock every 30 seconds.
const PLACE = { city: "Ahmedabad", lat: 23.0225, lon: 72.5714, tz: "Asia/Kolkata", zone: "IST" };
export const BACK_LOGO = { src: "assets/productsquads-logo.png", width: 0.74, centerY: 0.235 };

let W = null; // the latest weather, or null until it has loaded

export async function loadWeather(onChange) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${PLACE.lat}&longitude=${PLACE.lon}`
    + "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day"
    + "&hourly=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min"
    + `&timezone=${encodeURIComponent(PLACE.tz)}&forecast_days=2`;
  try {
    const r = await fetch(url);
    if (!r.ok) return;
    const d = await r.json(), c = d.current;
    const now = d.hourly.time.indexOf(c.time.slice(0, 13) + ":00"); // this hour, in the hourly list
    const hours = [];
    for (let i = Math.max(0, now) + 1; hours.length < 5 && i < d.hourly.time.length; i++) {
      hours.push({ t: d.hourly.time[i], temp: Math.round(d.hourly.temperature_2m[i]), code: d.hourly.weather_code[i], day: d.hourly.is_day[i] });
    }
    W = {
      temp: Math.round(c.temperature_2m), feels: Math.round(c.apparent_temperature), hum: Math.round(c.relative_humidity_2m),
      wind: Math.round(c.wind_speed_10m), code: c.weather_code, day: c.is_day,
      hi: Math.round(d.daily.temperature_2m_max[0]), lo: Math.round(d.daily.temperature_2m_min[0]), hours,
    };
    onChange();
  } catch { /* offline: the card shows the place and the time only */ }
}

// WMO weather code -> [words, kind]; kind picks the icon and the card's sky
const sky = (c) => c == null ? ["", "clear"] : c === 0 ? ["Clear", "clear"] : c === 1 ? ["Mostly clear", "clear"] : c === 2 ? ["Partly cloudy", "partly"]
  : c === 3 ? ["Cloudy", "cloud"] : c <= 48 ? ["Foggy", "fog"] : c <= 57 ? ["Drizzle", "rain"] : c <= 67 ? ["Rain", "rain"]
  : c <= 77 ? ["Snow", "snow"] : c <= 82 ? ["Showers", "rain"] : c <= 86 ? ["Snow showers", "snow"] : ["Thunderstorm", "storm"];
const SKIES = { // card gradients (top, bottom) for [day, night]
  clear: [["#2f80e4", "#69b4ff"], ["#070b1f", "#1b2a5c"]],
  partly: [["#3a7fd0", "#86b8e8"], ["#0b1230", "#26355f"]],
  cloud: [["#5d6d84", "#93a4bb"], ["#161b26", "#36415a"]],
  fog: [["#6f7684", "#a6acb7"], ["#1d2029", "#41454f"]],
  rain: [["#2c3a50", "#536a8a"], ["#121822", "#2c3a50"]],
  snow: [["#7d8fa8", "#c3cfdf"], ["#1c2333", "#46536b"]],
  storm: [["#232638", "#454a6b"], ["#0e0f18", "#2a2d45"]],
};

// weather icons, drawn: kind, centre, size, day/night
function icon(x, kind, cx, cy, s, day) {
  const sun = (sx, sy, r) => {
    const glow = x.createRadialGradient(sx, sy, r * 0.4, sx, sy, r * 2.2);
    glow.addColorStop(0, "rgba(255,214,90,.45)"); glow.addColorStop(1, "rgba(255,214,90,0)");
    x.fillStyle = glow; x.beginPath(); x.arc(sx, sy, r * 2.2, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#ffd25a"; x.beginPath(); x.arc(sx, sy, r, 0, Math.PI * 2); x.fill();
  };
  const moon = (sx, sy, r) => {
    const glow = x.createRadialGradient(sx, sy, r * 0.5, sx, sy, r * 2);
    glow.addColorStop(0, "rgba(220,228,255,.3)"); glow.addColorStop(1, "rgba(220,228,255,0)");
    x.fillStyle = glow; x.beginPath(); x.arc(sx, sy, r * 2, 0, Math.PI * 2); x.fill();
    x.save(); x.beginPath(); x.arc(sx, sy, r, 0, Math.PI * 2); x.clip(); // a crescent: the disc less an offset disc
    x.beginPath(); x.arc(sx, sy, r, 0, Math.PI * 2); x.arc(sx + r * 0.55, sy - r * 0.35, r * 0.85, 0, Math.PI * 2);
    x.fillStyle = "#eef1ff"; x.fill("evenodd");
    x.restore();
  };
  const cloud = (ox, oy, k, tone = "#f4f6fb") => {
    x.fillStyle = tone; x.beginPath();
    x.arc(ox - 0.3 * k, oy + 0.08 * k, 0.24 * k, 0, Math.PI * 2); x.arc(ox + 0.02 * k, oy - 0.08 * k, 0.34 * k, 0, Math.PI * 2);
    x.arc(ox + 0.34 * k, oy + 0.1 * k, 0.22 * k, 0, Math.PI * 2); x.roundRect(ox - 0.3 * k, oy + 0.04 * k, 0.64 * k, 0.28 * k, 0.14 * k);
    x.fill();
  };
  const lights = (sx, sy, r) => (day ? sun(sx, sy, r) : moon(sx, sy, r));
  if (kind === "clear") lights(cx, cy, s * 0.3);
  else if (kind === "partly") { lights(cx + s * 0.18, cy - s * 0.18, s * 0.22); cloud(cx - s * 0.04, cy + s * 0.08, s * 0.82); }
  else if (kind === "fog") { cloud(cx, cy - s * 0.08, s * 0.8, "#e6e9f0"); x.strokeStyle = "rgba(240,243,250,.85)"; x.lineWidth = s * 0.06; x.lineCap = "round"; for (let i = 0; i < 2; i++) { x.beginPath(); x.moveTo(cx - s * 0.32, cy + s * (0.34 + i * 0.13)); x.lineTo(cx + s * 0.32, cy + s * (0.34 + i * 0.13)); x.stroke(); } }
  else {
    cloud(cx, cy - s * 0.06, s * 0.9, kind === "storm" ? "#c9cfdc" : "#f4f6fb");
    x.lineCap = "round";
    if (kind === "rain") { x.strokeStyle = "#8fd0ff"; x.lineWidth = s * 0.06; for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(cx + i * s * 0.22, cy + s * 0.34); x.lineTo(cx + i * s * 0.22 - s * 0.07, cy + s * 0.52); x.stroke(); } }
    if (kind === "snow") { x.fillStyle = "#fff"; for (let i = -1; i <= 1; i++) { x.beginPath(); x.arc(cx + i * s * 0.22, cy + s * 0.44, s * 0.045, 0, Math.PI * 2); x.fill(); } }
    if (kind === "storm") { x.fillStyle = "#ffd25a"; x.beginPath(); x.moveTo(cx + s * 0.04, cy + s * 0.26); x.lineTo(cx - s * 0.12, cy + s * 0.5); x.lineTo(cx, cy + s * 0.5); x.lineTo(cx - s * 0.06, cy + s * 0.7); x.lineTo(cx + s * 0.16, cy + s * 0.42); x.lineTo(cx + s * 0.04, cy + s * 0.42); x.closePath(); x.fill(); }
  }
}

const clock = (d, opts) => new Intl.DateTimeFormat("en-IN", { timeZone: PLACE.tz, ...opts }).format(d);

// paints the whole back face (lanyard.js paintBack): w x h canvas, portrait
export function paintBack(x, w, h) {
  const f = w / 1024;
  const bg = x.createRadialGradient(w / 2, h * 0.25, 0, w / 2, h * 0.25, h * 0.85);
  bg.addColorStop(0, "#202026"); bg.addColorStop(1, "#0c0c0e");
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.textAlign = "center"; x.textBaseline = "alphabetic";
  x.fillStyle = "rgba(242,239,233,.5)"; x.font = `600 ${34 * f}px "Space Grotesk", sans-serif`;
  x.fillText("C U R R E N T L Y   A T", w / 2, h * 0.145);
  // (the logo stands here in 3D: BACK_LOGO.centerY)
  x.fillStyle = "#f2efe9"; x.font = `700 ${48 * f}px Urbanist, sans-serif`;
  x.fillText("AI Software Engineer", w / 2, h * 0.37);
  x.fillStyle = "#F02D3A"; x.fillRect(w / 2 - 50 * f, h * 0.385, 100 * f, 5 * f);

  // the weather card
  const [words, kind] = sky(W?.code), day = W ? W.day : 1;
  const px = 64 * f, py = h * 0.415, pw = w - px * 2, ph = h * 0.555, r = 64 * f, L = px + 56 * f, R = px + pw - 56 * f;
  const [c0, c1] = SKIES[kind][day ? 0 : 1];
  x.save();
  x.beginPath(); x.roundRect(px, py, pw, ph, r); x.clip();
  const g = x.createLinearGradient(0, py, 0, py + ph); g.addColorStop(0, c0); g.addColorStop(1, c1);
  x.fillStyle = g; x.fillRect(px, py, pw, ph);
  if (!day && (kind === "clear" || kind === "partly")) { // stars
    x.fillStyle = "rgba(255,255,255,.75)";
    for (let i = 0; i < 46; i++) { const sx = px + ((i * 137.5) % pw), sy = py + ((i * 71.3) % (ph * 0.55)); x.globalAlpha = 0.25 + ((i * 37) % 10) / 14; x.beginPath(); x.arc(sx, sy, (1.2 + (i % 3)) * f, 0, Math.PI * 2); x.fill(); }
    x.globalAlpha = 1;
  }
  if (kind === "rain" || kind === "storm") { // rain streaks
    x.strokeStyle = "rgba(170,205,255,.22)"; x.lineWidth = 3 * f; x.lineCap = "round";
    for (let i = 0; i < 40; i++) { const sx = px + ((i * 97.7) % pw), sy = py + ((i * 53.9) % ph); x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx - 12 * f, sy + 40 * f); x.stroke(); }
  }
  const sheen = x.createLinearGradient(0, py, 0, py + ph * 0.5); sheen.addColorStop(0, "rgba(255,255,255,.12)"); sheen.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = sheen; x.fillRect(px, py, pw, ph * 0.5);
  x.restore();
  x.strokeStyle = "rgba(255,255,255,.14)"; x.lineWidth = 2 * f; x.beginPath(); x.roundRect(px + f, py + f, pw - 2 * f, ph - 2 * f, r); x.stroke();

  const now = new Date(), y0 = py;
  x.fillStyle = "#fff"; x.textAlign = "left";
  // row 1: pin + city / local time
  const pinX = L + 14 * f, pinY = y0 + 74 * f;
  x.beginPath(); x.arc(pinX, pinY - 8 * f, 14 * f, Math.PI, 0); x.lineTo(pinX, pinY + 20 * f); x.closePath(); x.fill();
  x.fillStyle = c0; x.beginPath(); x.arc(pinX, pinY - 8 * f, 5.5 * f, 0, Math.PI * 2); x.fill();
  x.fillStyle = "#fff"; x.font = `600 ${50 * f}px "Space Grotesk", sans-serif`; x.fillText(PLACE.city, L + 44 * f, y0 + 86 * f);
  x.textAlign = "right"; x.font = `600 ${44 * f}px "Space Grotesk", sans-serif`;
  x.fillText(clock(now, { hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase(), R, y0 + 84 * f);
  x.fillStyle = "rgba(255,255,255,.65)"; x.font = `500 ${26 * f}px "Space Grotesk", sans-serif`;
  x.fillText(`${clock(now, { weekday: "short", day: "numeric", month: "short" })} · ${PLACE.zone}`, R, y0 + 122 * f);
  // row 2: big temperature, icon
  x.textAlign = "left"; x.fillStyle = "#fff"; x.font = `300 ${200 * f}px "Space Grotesk", sans-serif`;
  x.fillText(W ? `${W.temp}°` : "--°", L - 10 * f, y0 + 330 * f);
  icon(x, kind, R - 110 * f, y0 + 250 * f, 210 * f, day);
  // row 3: sky + high / low
  x.fillStyle = "#fff"; x.font = `600 ${46 * f}px "Space Grotesk", sans-serif`; x.fillText(words || "Loading weather…", L, y0 + 400 * f);
  x.textAlign = "right"; x.fillStyle = "rgba(255,255,255,.85)"; x.font = `500 ${40 * f}px "Space Grotesk", sans-serif`;
  if (W) x.fillText(`H:${W.hi}°  L:${W.lo}°`, R, y0 + 400 * f);
  // the next five hours
  x.fillStyle = "rgba(255,255,255,.22)"; x.fillRect(L, y0 + 436 * f, R - L, 2 * f);
  if (W) {
    const n = W.hours.length, step = (R - L) / n;
    W.hours.forEach((hr, i) => {
      const cxh = L + step * (i + 0.5);
      x.textAlign = "center"; x.fillStyle = "rgba(255,255,255,.75)"; x.font = `500 ${28 * f}px "Space Grotesk", sans-serif`;
      x.fillText(clock(new Date(hr.t + ":00+05:30"), { hour: "numeric", hour12: true }).toUpperCase(), cxh, y0 + 490 * f);
      icon(x, sky(hr.code)[1], cxh, y0 + 548 * f, 66 * f, hr.day);
      x.fillStyle = "#fff"; x.font = `600 ${34 * f}px "Space Grotesk", sans-serif`; x.fillText(`${hr.temp}°`, cxh, y0 + 626 * f);
    });
    // details
    x.fillStyle = "rgba(255,255,255,.22)"; x.fillRect(L, y0 + 660 * f, R - L, 2 * f);
    x.fillStyle = "rgba(255,255,255,.85)"; x.font = `500 ${28 * f}px "Space Grotesk", sans-serif`; x.textAlign = "center";
    x.fillText(`Feels ${W.feels}°   ·   Humidity ${W.hum}%   ·   Wind ${W.wind} km/h`, (L + R) / 2, y0 + 712 * f);
  }
}
