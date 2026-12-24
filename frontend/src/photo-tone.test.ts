import { describe, expect, it } from "vitest";
import { rgbaToThumbHash } from "thumbhash";
import { photoTone } from "./photo-tone.js";

const hash = (red: number, green: number, blue: number): string => {
  const rgba = new Uint8Array(16 * 16 * 4);
  for (let i = 0; i < rgba.length; i += 4) rgba.set([red, green, blue, 255], i);
  return btoa(String.fromCharCode(...rgbaToThumbHash(16, 16, rgba)));
};
const parts = (tone: string | null) => /^oklch\(([\d.]+) ([\d.]+) (\d+)\)$/.exec(tone ?? "")!.slice(1).map(Number);

describe("the colour a photo lends its card", () => {
  it("follows the photo's hue at one lightness and a bounded strength", () => {
    const green = parts(photoTone(hash(40, 160, 60))); const clay = parts(photoTone(hash(190, 100, 60)));
    expect(green[2]).toBeGreaterThan(120); expect(green[2]).toBeLessThan(170);
    expect(clay[2]).toBeGreaterThan(30); expect(clay[2]).toBeLessThan(70);
    expect(green[0]).toBe(clay[0]);
    for (const [, chroma] of [green, clay]) { expect(chroma).toBeGreaterThanOrEqual(0.045); expect(chroma).toBeLessThanOrEqual(0.13); }
  });
  it("takes the hue that prevails where two would cancel out", () => {
    const rgba = new Uint8Array(16 * 16 * 4);
    for (let i = 0; i < 256; i++) rgba.set(i % 16 < 10 ? [120, 30, 130, 255] : [90, 170, 50, 255], i * 4);
    const [, , hue] = parts(photoTone(btoa(String.fromCharCode(...rgbaToThumbHash(16, 16, rgba)))));
    expect(hue).toBeGreaterThan(300); expect(hue).toBeLessThan(345);
  });
  it("is absent for a grey photo and without a usable preview", () => {
    expect(photoTone(hash(128, 128, 128))).toBeNull();
    expect(photoTone(null)).toBeNull();
    expect(photoTone("%%")).toBeNull();
  });
});
