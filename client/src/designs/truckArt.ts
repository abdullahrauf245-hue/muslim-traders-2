import * as THREE from "three";

/* Pakistani truck art, painted on canvases: rosettes, peacocks, chevrons and lettering. */

export const PAINT = {
  yellow: "#ffb90f",
  red: "#d81e1e",
  green: "#0a7a48",
  blue: "#1450d2",
  pink: "#e0247a",
  orange: "#f26a0f",
  white: "#fff6df",
  ink: "#1b1230",
  sky: "#62c5e6",
};
const P = PAINT;
const HEAD = "Lalezar";
const URDU = '"Noto Nastaliq Urdu"';
type G = CanvasRenderingContext2D;

let fonts: Promise<unknown>;
/** Webfonts the lettering needs; the Urdu one only downloads when asked for by its own letters. */
const lettering = () =>
  (fonts ??= Promise.all([
    document.fonts.load(`90px ${HEAD}`),
    document.fonts.load(`700 90px ${URDU}`, "مسلم ٹریڈرز"),
  ]));

/** A texture that is painted now and once more when the lettering has loaded. */
export function painted(
  w: number,
  h: number,
  draw: (g: G, w: number, h: number) => void,
  done: () => void
) {
  const c = document.createElement("canvas");
  [c.width, c.height] = [w, h];
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const g = c.getContext("2d")!;
  g.lineJoin = g.lineCap = "round";
  draw(g, w, h);
  lettering().then(() => {
    draw(g, w, h);
    map.needsUpdate = true;
    done();
  });
  return map;
}

const fill = (g: G, c: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};

const disc = (g: G, c: string, x: number, y: number, r: number) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
};

function petal(g: G, c: string, r: number, width: number) {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(width, -r * 0.35, width, -r * 0.9, 0, -r);
  g.bezierCurveTo(-width, -r * 0.9, -width, -r * 0.35, 0, 0);
  g.fill();
}

export function rosette(
  g: G,
  x: number,
  y: number,
  r: number,
  colors: string[],
  n = 8
) {
  g.save();
  g.translate(x, y);
  colors.forEach((c, k) => {
    const s = r * (1 - k * 0.27);
    for (let i = 0; i < n; i++) {
      g.save();
      g.rotate(((i + (k % 2) / 2) / n) * Math.PI * 2);
      petal(g, c, s, (s * 2.1) / n);
      g.restore();
    }
  });
  disc(g, P.white, 0, 0, r * 0.17);
  disc(g, P.red, 0, 0, r * 0.1);
  g.restore();
}

/** One brush-stroke leaf, thick at the root and thin at the tip. */
function leaf(
  g: G,
  c: string,
  x: number,
  y: number,
  len: number,
  turn: number
) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  petal(g, c, len, len * 0.3);
  g.strokeStyle = P.white;
  g.lineWidth = len * 0.04;
  g.beginPath();
  g.moveTo(0, -len * 0.15);
  g.lineTo(0, -len * 0.75);
  g.stroke();
  g.restore();
}

function spray(g: G, x: number, y: number, s: number, flip = 1) {
  for (let i = 0; i < 5; i++)
    leaf(g, i % 2 ? P.green : P.yellow, x, y, s, flip * (0.5 + i * 0.42));
}

export function chevrons(
  g: G,
  x: number,
  y: number,
  w: number,
  h: number,
  colors: string[]
) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  const s = h * 0.62;
  for (let i = -2; i * s < w + h; i++) {
    g.fillStyle = colors[(i + 20) % colors.length];
    g.beginPath();
    const a = x + i * s;
    g.moveTo(a, y);
    g.lineTo(a + s, y);
    g.lineTo(a + s + h / 2, y + h / 2);
    g.lineTo(a + s, y + h);
    g.lineTo(a, y + h);
    g.lineTo(a + h / 2, y + h / 2);
    g.fill();
  }
  g.restore();
}

function diamonds(
  g: G,
  x: number,
  y: number,
  w: number,
  h: number,
  bg: string,
  colors: string[]
) {
  fill(g, bg, x, y, w, h);
  const n = Math.round(w / h);
  const s = w / n;
  for (let i = 0; i < n; i++) {
    const cx = x + s * (i + 0.5);
    const cy = y + h / 2;
    [0.46, 0.26].forEach((r, k) => {
      g.fillStyle = k ? P.white : colors[i % colors.length];
      g.beginPath();
      g.moveTo(cx, cy - h * r);
      g.lineTo(cx + s * r, cy);
      g.lineTo(cx, cy + h * r);
      g.lineTo(cx - s * r, cy);
      g.fill();
    });
  }
}

/** A pointed Mughal arch, the usual frame for a painted panel. */
function arch(g: G, x: number, y: number, w: number, h: number) {
  const k = Math.min(h * 0.35, w * 0.45);
  g.beginPath();
  g.moveTo(x, y + h);
  g.lineTo(x, y + k);
  g.bezierCurveTo(x, y + k * 0.35, x + w * 0.36, y + k * 0.4, x + w / 2, y);
  g.bezierCurveTo(
    x + w * 0.64,
    y + k * 0.4,
    x + w,
    y + k * 0.35,
    x + w,
    y + k
  );
  g.lineTo(x + w, y + h);
  g.closePath();
}

export function peacock(g: G, x: number, y: number, s: number, flip = 1) {
  g.save();
  g.translate(x, y);
  g.scale(flip * s, s);
  // Tail fan
  for (const [r, n] of [
    [1, 11],
    [0.74, 9],
    [0.5, 7],
  ])
    for (let i = 0; i < n; i++) {
      const a = -2.0 + (i / (n - 1)) * 2.3;
      const fx = 0.12 + Math.sin(a) * r;
      const fy = 0.12 - Math.cos(a) * r;
      g.strokeStyle = P.green;
      g.lineWidth = 0.05;
      g.beginPath();
      g.moveTo(0.1, 0.15);
      g.lineTo(fx, fy);
      g.stroke();
      disc(g, P.green, fx, fy, 0.125);
      disc(g, P.yellow, fx, fy, 0.09);
      disc(g, P.blue, fx, fy, 0.055);
      disc(g, P.white, fx + 0.015, fy - 0.015, 0.018);
    }
  // Body, neck and head
  g.fillStyle = P.blue;
  g.strokeStyle = P.white;
  g.lineWidth = 0.025;
  g.beginPath();
  g.moveTo(-0.02, 0.42);
  g.bezierCurveTo(-0.3, 0.42, -0.02, 0.12, 0.16, 0.02);
  g.bezierCurveTo(0.42, -0.16, 0.26, -0.42, 0.44, -0.5);
  g.bezierCurveTo(0.6, -0.55, 0.62, -0.38, 0.56, -0.33);
  g.bezierCurveTo(0.6, 0, 0.56, 0.42, 0.2, 0.44);
  g.closePath();
  g.fill();
  g.stroke();
  for (let i = 0; i < 3; i++)
    petalAt(g, [P.orange, P.yellow, P.pink][i], 0.18 + i * 0.05, 0.3, 0.3, -1.7);
  g.fillStyle = P.orange;
  g.beginPath();
  g.moveTo(0.58, -0.46);
  g.lineTo(0.72, -0.39);
  g.lineTo(0.57, -0.37);
  g.fill();
  disc(g, P.white, 0.5, -0.43, 0.035);
  disc(g, P.ink, 0.51, -0.43, 0.018);
  for (const a of [-0.35, 0, 0.35]) {
    const cx = 0.47 + Math.sin(a) * 0.2;
    const cy = -0.5 - Math.cos(a) * 0.2;
    g.strokeStyle = P.yellow;
    g.beginPath();
    g.moveTo(0.47, -0.5);
    g.lineTo(cx, cy);
    g.stroke();
    disc(g, P.pink, cx, cy, 0.035);
  }
  g.restore();
}

function petalAt(
  g: G,
  c: string,
  x: number,
  y: number,
  len: number,
  turn: number
) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  petal(g, c, len, len * 0.32);
  g.restore();
}

/** The mountain-and-lake scene found on almost every truck. */
function landscape(g: G, x: number, y: number, w: number, h: number) {
  const sky = g.createLinearGradient(0, y, 0, y + h * 0.6);
  sky.addColorStop(0, "#f2762e");
  sky.addColorStop(1, "#ffd56b");
  g.fillStyle = sky;
  g.fillRect(x, y, w, h);
  disc(g, P.white, x + w * 0.68, y + h * 0.36, h * 0.1);
  const peak = (px: number, top: number, half: number, c: string) => {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(px - half, y + h * 0.62);
    g.lineTo(px, y + top);
    g.lineTo(px + half, y + h * 0.62);
    g.fill();
    g.fillStyle = P.white;
    g.beginPath();
    g.moveTo(px, y + top);
    g.lineTo(px + half * 0.3, y + top + (h * 0.62 - top) * 0.3);
    g.lineTo(px, y + top + (h * 0.62 - top) * 0.22);
    g.lineTo(px - half * 0.3, y + top + (h * 0.62 - top) * 0.3);
    g.fill();
  };
  peak(x + w * 0.24, h * 0.16, w * 0.26, "#5a3d9a");
  peak(x + w * 0.86, h * 0.24, w * 0.24, "#5a3d9a");
  peak(x + w * 0.54, h * 0.28, w * 0.22, "#7a56bd");
  fill(g, "#2a9fd0", x, y + h * 0.62, w, h * 0.2);
  g.strokeStyle = P.white;
  g.lineWidth = h * 0.008;
  for (let i = 0; i < 6; i++) {
    const lx = x + w * (0.08 + i * 0.15);
    const ly = y + h * (0.67 + (i % 3) * 0.045);
    g.beginPath();
    g.moveTo(lx, ly);
    g.lineTo(lx + w * 0.09, ly);
    g.stroke();
  }
  fill(g, "#2f8f3d", x, y + h * 0.8, w, h * 0.2);
  // A house and two cypresses
  const hx = x + w * 0.3;
  const hy = y + h * 0.82;
  fill(g, P.white, hx, hy - h * 0.13, w * 0.14, h * 0.13);
  g.fillStyle = P.red;
  g.beginPath();
  g.moveTo(hx - w * 0.02, hy - h * 0.13);
  g.lineTo(hx + w * 0.07, hy - h * 0.25);
  g.lineTo(hx + w * 0.16, hy - h * 0.13);
  g.fill();
  for (const tx of [0.14, 0.62, 0.72])
    petalAt(g, "#0d5c33", x + w * tx, y + h * 0.86, h * 0.3, 0);
  for (let i = 0; i < 7; i++)
    rosette(
      g,
      x + w * (0.07 + i * 0.145),
      y + h * 0.92,
      h * 0.05,
      [i % 2 ? P.pink : P.yellow, P.white],
      6
    );
}

/** Painted lettering: outline, drop shade and fill. */
function letters(
  g: G,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  max: number,
  urdu = false
) {
  g.save();
  g.font = urdu ? `700 ${size}px ${URDU}` : `${size}px ${HEAD}, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.strokeStyle = P.ink;
  g.lineWidth = size * 0.14;
  g.strokeText(text, x + size * 0.03, y + size * 0.05, max);
  g.fillStyle = color;
  g.fillText(text, x, y, max);
  g.restore();
}

export function drawSide(g: G, w: number, h: number) {
  fill(g, P.red, 0, 0, w, h);
  // Top frieze: small arches, each with a flower
  const n = 12;
  const s = w / n;
  fill(g, P.yellow, 0, 0, w, h * 0.21);
  for (let i = 0; i < n; i++) {
    arch(g, s * i + s * 0.07, h * 0.018, s * 0.86, h * 0.175);
    g.fillStyle = [P.blue, P.pink, P.green][i % 3];
    g.fill();
    g.strokeStyle = P.white;
    g.lineWidth = 5;
    g.stroke();
    rosette(g, s * (i + 0.5), h * 0.125, s * 0.27, [
      P.yellow,
      [P.red, P.blue, P.orange][i % 3],
      P.white,
    ]);
  }
  chevrons(g, 0, h * 0.205, w, h * 0.045, [P.white, P.blue, P.yellow, P.red]);

  // Middle band: scene, name board, scene
  const top = h * 0.275;
  const mid = h * 0.45;
  const side = w * 0.235;
  for (const x of [w * 0.015, w - side - w * 0.015]) {
    fill(g, P.green, x, top, side, mid);
    g.save();
    arch(g, x + 16, top + 14, side - 32, mid - 28);
    g.save();
    g.clip();
    landscape(g, x + 16, top + 14, side - 32, mid - 28);
    g.restore();
    g.strokeStyle = P.yellow;
    g.lineWidth = 13;
    g.stroke();
    g.strokeStyle = P.white;
    g.lineWidth = 4;
    g.stroke();
    g.restore();
    rosette(g, x + 46, top + 46, 34, [P.pink, P.yellow]);
    rosette(g, x + side - 46, top + 46, 34, [P.pink, P.yellow]);
  }
  const bx = side + w * 0.03;
  const bw = w - bx * 2;
  fill(g, P.blue, bx, top, bw, mid);
  g.strokeStyle = P.yellow;
  g.lineWidth = 12;
  g.strokeRect(bx + 8, top + 8, bw - 16, mid - 16);
  spray(g, bx + 36, top + mid - 34, 96, 1);
  spray(g, bx + bw - 36, top + mid - 34, 96, -1);
  spray(g, bx + 30, top + 110, 60, 1);
  spray(g, bx + bw - 30, top + 110, 60, -1);
  letters(g, "Muslim Traders", w / 2, top + mid * 0.47, h * 0.17, P.yellow, bw * 0.84);
  letters(
    g,
    "مسلم ٹریڈرز چکوال",
    w / 2,
    top + mid * 0.8,
    h * 0.085,
    P.white,
    bw * 0.62,
    true
  );

  // Lower rail
  diamonds(g, 0, h * 0.75, w, h * 0.1, P.green, [P.yellow, P.pink, P.orange]);
  fill(g, P.yellow, 0, h * 0.85, w, h * 0.15);
  for (let i = 0; i < 16; i++) {
    const cx = (w / 16) * (i + 0.5);
    rosette(g, cx, h * 0.925, h * 0.055, [
      [P.red, P.blue, P.pink, P.green][i % 4],
      P.white,
      P.orange,
    ]);
    leaf(g, P.green, cx + w / 32, h * 0.98, h * 0.1, 0);
  }
  g.strokeStyle = P.white;
  g.lineWidth = 8;
  for (const y of [0.268, 0.745, 0.852]) {
    g.beginPath();
    g.moveTo(0, h * y);
    g.lineTo(w, h * y);
    g.stroke();
  }
}

export function drawCrown(g: G, w: number, h: number) {
  fill(g, P.pink, 0, 0, w, h);
  for (let i = 0; i < 9; i++)
    rosette(g, (w / 9) * (i + 0.5), h * 0.2 - Math.sin((i / 8) * Math.PI) * h * 0.09, 40, [
      P.yellow,
      P.blue,
      P.white,
    ]);
  arch(g, w * 0.07, h * 0.16, w * 0.86, h * 0.6);
  g.fillStyle = P.yellow;
  g.fill();
  arch(g, w * 0.09, h * 0.2, w * 0.82, h * 0.54);
  g.fillStyle = P.red;
  g.fill();
  peacock(g, w * 0.25, h * 0.52, h * 0.23, 1);
  peacock(g, w * 0.75, h * 0.52, h * 0.23, -1);
  rosette(g, w / 2, h * 0.42, h * 0.13, [P.yellow, P.green, P.white, P.pink], 10);
  spray(g, w * 0.44, h * 0.72, 60, 1);
  spray(g, w * 0.56, h * 0.72, 60, -1);
  fill(g, P.blue, 0, h * 0.76, w, h * 0.24);
  chevrons(g, 0, h * 0.75, w, h * 0.035, [P.white, P.red, P.yellow]);
  letters(g, "Muslim Traders", w / 2, h * 0.93, h * 0.155, P.yellow, w * 0.9);
}

export function drawTail(g: G, w: number, h: number) {
  fill(g, P.green, 0, 0, w, h);
  chevrons(g, 0, 0, w, h * 0.09, [P.yellow, P.red, P.white, P.blue]);
  arch(g, w * 0.05, h * 0.12, w * 0.9, h * 0.84);
  g.fillStyle = P.yellow;
  g.fill();
  arch(g, w * 0.075, h * 0.16, w * 0.85, h * 0.77);
  g.fillStyle = P.blue;
  g.fill();
  peacock(g, w * 0.27, h * 0.5, h * 0.2, 1);
  peacock(g, w * 0.73, h * 0.5, h * 0.2, -1);
  rosette(g, w / 2, h * 0.36, h * 0.1, [P.pink, P.yellow, P.white], 10);
  letters(g, "پھر ملیں گے", w / 2, h * 0.84, h * 0.15, P.white, w * 0.7, true);
}

export function drawGate(g: G, w: number, h: number) {
  fill(g, P.red, 0, 0, w, h);
  chevrons(g, 0, h * 0.82, w, h * 0.18, [P.yellow, P.ink]);
  fill(g, P.yellow, w * 0.18, h * 0.14, w * 0.64, h * 0.54);
  letters(g, "Horn please", w / 2, h * 0.56, h * 0.4, P.white, w * 0.58);
  rosette(g, w * 0.09, h * 0.41, h * 0.25, [P.yellow, P.blue, P.white]);
  rosette(g, w * 0.91, h * 0.41, h * 0.25, [P.yellow, P.blue, P.white]);
}

export function drawDoor(g: G, w: number, h: number) {
  fill(g, P.green, 0, 0, w, h);
  g.strokeStyle = P.yellow;
  g.lineWidth = 18;
  g.strokeRect(12, 12, w - 24, h - 24);
  arch(g, 50, h * 0.1, w - 100, h * 0.82);
  g.fillStyle = P.orange;
  g.fill();
  g.strokeStyle = P.white;
  g.lineWidth = 8;
  g.stroke();
  rosette(g, w / 2, h * 0.5, h * 0.23, [P.red, P.yellow, P.blue, P.white], 10);
  spray(g, w * 0.26, h * 0.88, 80, 1);
  spray(g, w * 0.74, h * 0.88, 80, -1);
}

export function drawHub(g: G, w: number) {
  const c = w / 2;
  disc(g, P.yellow, c, c, c);
  disc(g, P.red, c, c, c * 0.86);
  rosette(g, c, c, c * 0.8, [P.white, P.blue, P.yellow, P.pink], 10);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    disc(g, P.ink, c + Math.cos(a) * c * 0.68, c + Math.sin(a) * c * 0.68, c * 0.05);
  }
}

export function drawBumper(g: G, w: number, h: number) {
  chevrons(g, 0, 0, w, h, [P.yellow, P.red, P.white, P.blue]);
}

/** One tile of the painted board that divides the page's sections. */
export function drawBoard(g: G, w: number, h: number) {
  fill(g, P.red, 0, 0, w, h);
  for (let i = 0; i < 4; i++) {
    const cx = (w / 4) * (i + 0.5);
    rosette(g, cx, h / 2, h * 0.33, [
      [P.yellow, P.sky, P.white, P.orange][i],
      [P.blue, P.red, P.pink, P.green][i],
      P.white,
    ]);
    leaf(g, P.green, cx + w / 8, h * 0.86, h * 0.66, 0);
    leaf(g, P.yellow, cx + w / 8, h * 0.86, h * 0.45, 0.7);
    leaf(g, P.yellow, cx + w / 8, h * 0.86, h * 0.45, -0.7);
  }
  chevrons(g, 0, 0, w, h * 0.13, [P.yellow, P.blue]);
  chevrons(g, 0, h * 0.87, w, h * 0.13, [P.yellow, P.blue]);
}
