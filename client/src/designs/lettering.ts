import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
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
