import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import {
  mergeGeometries,
  toCreasedNormals,
} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { glyphs, UNITS } from "./glyphs";

/** Solid lettering standing on y = 0, centred on x and z. */
export function lettering(text: string, size: number, depth: number) {
  const loader = new SVGLoader();
  let x = 0;
  const parts = Array.from(text, ch => {
    const [advance, d] = glyphs[ch];
    const { paths } = loader.parse(`<svg><path d="${d}"/></svg>`);
    const g = new THREE.ExtrudeGeometry(
      paths.flatMap(p => p.toShapes()),
      {
        depth: (depth / size) * UNITS,
        curveSegments: 10,
        bevelSize: 7,
        bevelThickness: 9,
        bevelSegments: 3,
      }
    );
    g.translate(x * UNITS, 0, 0);
    x += advance;
    return g;
  });
  const g = mergeGeometries(parts);
  parts.forEach(p => p.dispose());
  g.translate((-x * UNITS) / 2, 0, (-depth / size / 2) * UNITS);
  g.scale(size / UNITS, size / UNITS, size / UNITS);
  return g;
}

// M and T sharing one stem, drawn to match the headline; y up, centred
const MARK =
  "M-350 230H-205L-70 -60L30 230H350V70H328Q314 164 268 194H140V-194L185 -212V-230H-35V-212L10 -194V5L-74 -238H-97L-247 84V-194L-211 -212V-230H-350V-212L-305 -194V194L-350 212Z";

const LOBES = 12;

/** One solid token: a scalloped edge with the mark cut right through; the axis is z. */
export function token(r: number, t: number, steps = 16) {
  const edge = Array.from({ length: LOBES * steps }, (_, i) => {
    const a = (i / (LOBES * steps)) * Math.PI * 2;
    const k = 500 * (0.95 + 0.05 * Math.abs(Math.cos((a * LOBES) / 2)) ** 0.8);
    return `${Math.sin(a) * k} ${Math.cos(a) * k}`;
  });
  const { paths } = new SVGLoader().parse(
    `<svg><path fill-rule="evenodd" d="M${edge.join("L")}Z${MARK}"/></svg>`
  );
  const bevel = 14;
  const depth = (t / r) * 500 - bevel * 2;
  const g = new THREE.ExtrudeGeometry(paths[0].toShapes(), {
    depth,
    curveSegments: 10,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
  });
  g.translate(0, 0, -depth / 2);
  g.scale(r / 500, r / 500, r / 500);
  // Below the first bevel step, so the flat faces stay flat
  return toCreasedNormals(g, 0.24);
}
