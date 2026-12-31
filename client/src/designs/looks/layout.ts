import * as THREE from "three";

/* Where the page's own words sit, so a scene can draw them in the same place. */

export interface Words {
  lines: { text: string; x: number; y: number }[];
  font: string;
  spacing: string;
  size: number;
  /** Box around the lines, in CSS pixels from the top left of the screen. */
  box: { x: number; y: number; w: number; h: number };
}

const pen = document.createElement("canvas").getContext("2d")!;

/** Reads each `.lk-drawn` element: the name first, then the years. */
export function readWords(host: HTMLElement): Words[] {
  const track = host.closest("[data-track]")!;
  return Array.from(track.querySelectorAll<HTMLElement>(".lk-drawn"), el => {
    const css = getComputedStyle(el);
    const size = parseFloat(css.fontSize);
    const font = `${css.fontWeight} ${size}px ${css.fontFamily}`;
    pen.font = font;
    pen.letterSpacing =
      css.letterSpacing === "normal" ? "0px" : css.letterSpacing;
    // A note sticks to the screen at its `top`; the name starts at the page top
    const note = el.closest<HTMLElement>(".lg-beat > div");
    const top = note ? parseFloat(getComputedStyle(note).top) : 0;
    const home = (note ?? track).getBoundingClientRect();
    const spans = el.children.length ? Array.from(el.children) : [el];
    let [x0, y0, x1, y1] = [Infinity, Infinity, 0, 0];
    const lines = spans.map(s => {
      const r = s.getBoundingClientRect();
      const text = s.textContent!;
      const m = pen.measureText(text);
      const x = r.left - (note ? 0 : home.left);
      const middle = r.top - home.top + top + r.height / 2;
      const y =
        middle + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
      x0 = Math.min(x0, x - m.actualBoundingBoxLeft);
      x1 = Math.max(x1, x + m.actualBoundingBoxRight);
      y0 = Math.min(y0, y - m.actualBoundingBoxAscent);
      y1 = Math.max(y1, y + m.actualBoundingBoxDescent);
      return { text, x, y };
    });
    const pad = size * 0.06;
    return {
      lines,
      font,
      spacing: pen.letterSpacing,
      size,
      box: {
        x: x0 - pad,
        y: y0 - pad,
        w: x1 - x0 + pad * 2,
        h: y1 - y0 + pad * 2,
      },
    };
  });
}

/**
 * Which stop the scroll is at: 0 for the name, 1 to 4 for the partners, and in
 * between while moving on. The spans match the notes' fades in legacy.css.
 */
export function stop(p: number, from = 15, to = 70) {
  const s = p * 520; // the track scrolls 4 notes of 130svh
  let at = 0;
  for (let k = 0; k < 4; k++)
    at += THREE.MathUtils.smootherstep(s, 130 * k + from, 130 * k + to);
  return at;
}
