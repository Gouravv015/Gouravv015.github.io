// One device-quality tier for the whole site, so phones and weaker laptops get lighter 3D. LOW: few CPU cores, little
// memory, or a touch screen. Each WebGL canvas also lowers its own resolution if its frames keep running slow.
const n = navigator;
export const LOW = (n.hardwareConcurrency || 8) <= 4 || (n.deviceMemory || 8) <= 4 || matchMedia("(pointer: coarse)").matches;

// Pixel ratio that steps down (by 0.25, never below 1) after ~1.5 s of frames slower than 40fps.
export function adaptiveDPR() {
  const s = { value: Math.min(devicePixelRatio, LOW ? 1.25 : 2), sum: 0, n: 0 };
  s.tick = (dt) => { // dt in seconds; returns true when the value changed (caller re-sizes its renderer)
    if (dt > 0.2) return false; // a pause (tab hidden, scrolled away), not lag
    s.sum += dt;
    if (++s.n < 90) return false;
    const slow = s.sum / s.n > 1 / 40;
    s.sum = s.n = 0;
    if (!slow || s.value <= 1) return false;
    s.value = Math.max(1, s.value - 0.25);
    return true;
  };
  return s;
}
