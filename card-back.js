// The back of the contact ID card: where Akhil works now. ProductSquads' logo stands up off the card in 3D (lanyard.js
// backLogo); under it, a weather card like a phone widget for that place: the city, the local time (live), the
// temperature, the sky and the day's low / high, from Open-Meteo (free, no key), refreshed every 15 minutes.
const PLACE = { city: "Ahmedabad", lat: 23.0225, lon: 72.5714, tz: "Asia/Kolkata", zone: "IST" };
export const BACK_LOGO = { src: "assets/productsquads-logo.png", width: 0.74, centerY: 0.255 };

const weather = { temp: null, code: null, lo: null, hi: null, day: 1 };
// WMO weather codes -> words and an icon
const SKY = (c) => c == null ? ["", "cloud"] : c === 0 ? ["Clear", "sun"] : c <= 2 ? ["Partly cloudy", "partly"] : c === 3 ? ["Cloudy", "cloud"]
  : c <= 48 ? ["Foggy", "cloud"] : c <= 67 || (c >= 80 && c <= 82) ? ["Rain", "rain"] : c <= 77 || c <= 86 ? ["Snow", "cloud"] : ["Thunderstorm", "rain"];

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

const icon = (x, kind, cx, cy, s, day) => {
  const sun = (sx, sy, r) => {
    x.fillStyle = day ? "#ffc83d" : "#e9e4d4";
    x.beginPath(); x.arc(sx, sy, r, 0, Math.PI * 2); x.fill();
    if (day) { x.strokeStyle = "#ffc83d"; x.lineWidth = r * 0.22; x.lineCap = "round"; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; x.beginPath(); x.moveTo(sx + Math.cos(a) * r * 1.35, sy + Math.sin(a) * r * 1.35); x.lineTo(sx + Math.cos(a) * r * 1.75, sy + Math.sin(a) * r * 1.75); x.stroke(); } }
  };
  const cloud = (ox, oy, k) => {
    x.fillStyle = "#f4f6fb";
    x.beginPath();
    x.arc(ox - 0.32 * k, oy + 0.06 * k, 0.26 * k, 0, Math.PI * 2); x.arc(ox + 0.02 * k, oy - 0.12 * k, 0.36 * k, 0, Math.PI * 2);
    x.arc(ox + 0.36 * k, oy + 0.08 * k, 0.24 * k, 0, Math.PI * 2); x.rect(ox - 0.32 * k, oy + 0.06 * k, 0.68 * k, 0.26 * k);
    x.fill();
  };
  if (kind === "sun") sun(cx, cy, s * 0.32);
  else if (kind === "partly") { sun(cx + s * 0.2, cy - s * 0.2, s * 0.24); cloud(cx - s * 0.05, cy + s * 0.1, s * 0.85); }
  else { cloud(cx, cy, s); if (kind === "rain") { x.strokeStyle = "#7cc4ff"; x.lineWidth = s * 0.06; x.lineCap = "round"; for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(cx + i * s * 0.25, cy + s * 0.42); x.lineTo(cx + i * s * 0.25 - s * 0.08, cy + s * 0.62); x.stroke(); } } }
};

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

  // the weather card, like a phone widget
  const px = w * 0.07, py = h * 0.47, pw = w - px * 2, ph = h * 0.45, r = w * 0.07;
  const g = x.createLinearGradient(0, py, 0, py + ph);
  g.addColorStop(0, "#0b1f4d"); g.addColorStop(1, "#1c4fa8");
  x.save(); x.beginPath(); x.roundRect(px, py, pw, ph, r); x.fillStyle = g; x.fill();
  x.clip(); x.fillStyle = "rgba(255,255,255,.06)"; x.beginPath(); x.ellipse(px + pw * 0.85, py + ph * 0.05, pw * 0.5, ph * 0.35, 0, 0, Math.PI * 2); x.fill(); x.restore();
  const L = px + pw * 0.09, f = w / 1024;
  // pin + city
  x.fillStyle = "#fff"; x.beginPath(); x.arc(L + 16 * f, py + ph * 0.15, 15 * f, Math.PI, 0); x.lineTo(L + 16 * f, py + ph * 0.15 + 30 * f); x.closePath(); x.fill();
  x.fillStyle = "#0b1f4d"; x.beginPath(); x.arc(L + 16 * f, py + ph * 0.15, 6 * f, 0, Math.PI * 2); x.fill();
  x.fillStyle = "#fff"; x.textAlign = "left"; x.font = `600 ${58 * f}px "Space Grotesk", sans-serif`;
  x.fillText(PLACE.city, L + 48 * f, py + ph * 0.15 + 20 * f);
  const [sky, kind] = SKY(weather.code);
  icon(x, kind, px + pw * 0.8, py + ph * 0.2, 150 * f, weather.day);
  // temperature (or the time while there's no weather yet)
  const time = new Intl.DateTimeFormat("en-IN", { timeZone: PLACE.tz, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date()).toUpperCase();
  x.font = `700 ${190 * f}px "Space Grotesk", sans-serif`;
  x.fillText(weather.temp == null ? "--°" : `${weather.temp}°`, L - 6 * f, py + ph * 0.55);
  x.font = `500 ${54 * f}px "Space Grotesk", sans-serif`; x.fillStyle = "rgba(255,255,255,.92)";
  x.fillText(sky || "Weather loading", L, py + ph * 0.71);
  x.fillText(weather.lo == null ? "" : `${weather.lo}° / ${weather.hi}°`, L, py + ph * 0.86);
  x.textAlign = "right"; x.fillStyle = "#fff"; x.font = `600 ${54 * f}px "Space Grotesk", sans-serif`;
  x.fillText(time, px + pw * 0.91, py + ph * 0.86);
  x.font = `500 ${30 * f}px "Space Grotesk", sans-serif`; x.fillStyle = "rgba(255,255,255,.6)";
  x.fillText(`local time · ${PLACE.zone}`, px + pw * 0.91, py + ph * 0.93);
}
