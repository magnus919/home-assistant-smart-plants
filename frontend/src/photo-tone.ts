// The colour a photo lends its timeline card. It comes from the ThumbHash
// preview every care photo has, so the card has its colour before the photo
// is there. It is the hue that prevails, not the mean: purple leaves with green
// edges would cancel out to grey. Vivid parts count more, and lightness and
// strength stay in a fixed range, so the text on the card stays readable.
import { thumbHashToRGBA } from "thumbhash";

const LIGHTNESS = 0.66;
const MIN_CHROMA = 0.06;
const MAX_CHROMA = 0.13;
// The colour circle in parts of 24 degrees.
const HUES = 15;
const tones = new Map<string, string | null>();

const linear = (value: number) => { const v = value / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };

// The two colour axes of OKLab for an sRGB colour.
function colour(red: number, green: number, blue: number): [number, number] {
  const r = linear(red); const g = linear(green); const b = linear(blue);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

function compute(hash: string): string | null {
  try {
    const { w, h, rgba } = thumbHashToRGBA(Uint8Array.from(atob(hash), char => char.charCodeAt(0)));
    const cells: { x: number; y: number; strength: number; hue: number }[] = [];
    const hues = new Array<number>(HUES).fill(0);
    for (let i = 0; i < w * h * 4; i += 4) {
      const [x, y] = colour(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!);
      const strength = Math.hypot(x, y); const hue = Math.floor((Math.atan2(y, x) / (2 * Math.PI) + 1) * HUES) % HUES;
      cells.push({ x, y, strength, hue }); hues[hue]! += strength;
    }
    // The strongest hue together with its neighbours.
    const near = (hue: number) => hues[(hue + HUES - 1) % HUES]! + hues[hue]! + hues[(hue + 1) % HUES]!;
    const peak = hues.reduce((best, _, hue) => near(hue) > near(best) ? hue : best, 0);
    let a = 0; let b = 0; let weight = 0;
    for (const cell of cells) {
      const distance = Math.abs(cell.hue - peak);
      if (Math.min(distance, HUES - distance) > 1) continue;
      a += cell.x * cell.strength; b += cell.y * cell.strength; weight += cell.strength;
    }
    if (!weight) return null;
    a /= weight; b /= weight;
    const chroma = Math.hypot(a, b);
    // A grey photo has no colour to lend.
    if (!(chroma > 0.012)) return null;
    const hue = (Math.atan2(b, a) * 180 / Math.PI + 360) % 360;
    return `oklch(${LIGHTNESS} ${Math.min(MAX_CHROMA, Math.max(MIN_CHROMA, chroma * 1.7)).toFixed(3)} ${hue.toFixed(0)})`;
  } catch { return null; }
}

// The photo's colour for CSS, or null without a usable preview.
export function photoTone(hash: string | null | undefined): string | null {
  if (!hash) return null;
  let tone = tones.get(hash);
  if (tone === undefined) { tone = compute(hash); tones.set(hash, tone); }
  return tone;
}
