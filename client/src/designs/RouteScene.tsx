import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Batch, follow, useStage, type Stage, type View } from "./stage";

const HX = 10; // half width of the road loop
const HZ = 6; // half depth
const R = 2.5; // corner radius
const ROAD = 2.2;

const VIEWS: View[] = [
  { p: 0, eye: [37, 34, 54], look: [0, 0, 0], shift: [0.2, -0.09] },
  { p: 0.24, eye: [4, 8, 17], look: [-13, 1.2, 0], shift: [0.18, 0] },
  { p: 0.48, eye: [-14, 11, 24], look: [-3, 0.5, 4], shift: [0.18, 0] },
  { p: 0.72, eye: [9, 6.5, 24], look: [0.5, 1, 4], shift: [0.18, 0] },
  { p: 1, eye: [22, 9, 14], look: [6.5, 1, 0], shift: [0.18, 0] },
];

function loop(hx: number, hz: number, r: number, path: THREE.Path) {
  const q = Math.PI / 2;
  path.moveTo(-hx, 0);
  path.lineTo(-hx, hz - r);
  path.absarc(-hx + r, hz - r, r, Math.PI, q, true);
  path.lineTo(hx - r, hz);
  path.absarc(hx - r, hz - r, r, q, 0, true);
  path.lineTo(hx, -hz + r);
  path.absarc(hx - r, -hz + r, r, 0, -q, true);
  path.lineTo(-hx + r, -hz);
  path.absarc(-hx + r, -hz + r, r, -q, -Math.PI, true);
  path.lineTo(-hx, 0);
  return path;
}

const box = (w: number, h: number, d: number, r = 0.05) =>
  new RoundedBoxGeometry(w, h, d, 2, r);

interface Shop {
  hit: THREE.Mesh;
  door: THREE.Vector3;
  light: THREE.MeshStandardMaterial;
  u: number;
  lit: number;
}

const WALLS = ["#f3efe6", "#e9c9a4", "#dfe7dc", "#f0d9c8", "#cfdde2"];
const SIGNS = ["#0f6b4f", "#e2481d", "#1d5fa8", "#f2b01e", "#8c2f5a"];

function buildShop(town: Batch, scene: THREE.Scene, i: number, at: number[]) {
  const [x, z, rot] = at;
  const m = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, z);
  const w = 2.3;
  const h = i % 3 === 1 ? 3 : 1.9;
  const sign = SIGNS[i % SIGNS.length];
  town.add(box(w, h, 2), WALLS[i % WALLS.length], [0, h / 2, 0], [0, 0, 0], m);
  town.add(box(w + 0.1, 0.12, 2.1), "#fbf8f1", [0, h, 0], [0, 0, 0], m);
  town.add(box(w - 0.1, 0.34, 0.1), sign, [0, 1.62, 1.04], [0, 0, 0], m);
  // Striped awning
  for (let s = 0; s < 6; s++)
    town.add(
      box(w / 6, 0.05, 0.85, 0.015),
      s % 2 ? "#fffdf7" : sign,
      [-w / 2 + (w / 6) * (s + 0.5), 1.3, 1.36],
      [0.38, 0, 0],
      m
    );
  // Goods on the step
  town.add(box(0.34, 0.3, 0.3), "#c9924f", [-0.85, 0.2, 1.25], [0, 0.2, 0], m);
  town.add(box(0.3, 0.24, 0.3), "#b98142", [0.88, 0.17, 1.25], [0, -0.3, 0], m);
  if (h > 2)
    for (const wx of [-0.6, 0.6])
      town.add(box(0.55, 0.65, 0.06), "#4c6a72", [wx, 2.35, 1], [0, 0, 0], m);
  // Rooftop water tank
  town.add(
    new THREE.CylinderGeometry(0.3, 0.3, 0.5, 18),
    i % 2 ? "#2f6fb0" : "#e8ecec",
    [0.6, h + 0.3, -0.4],
    [0, 0, 0],
    m
  );

  const light = new THREE.MeshStandardMaterial({
    color: "#3a2f28",
    emissive: "#ffb24a",
    emissiveIntensity: 0,
  });
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.05), light);
  inside.applyMatrix4(
    new THREE.Matrix4().makeTranslation(0, 0.62, 1.012).premultiply(m)
  );
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(w, h + 0.6, 2.8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.applyMatrix4(
    new THREE.Matrix4().makeTranslation(0, h / 2, 0.3).premultiply(m)
  );
  scene.add(inside, hit);
  return {
    hit,
    light,
    door: new THREE.Vector3(0, 0.4, 1.2).applyMatrix4(m),
    u: 0,
    lit: 0,
  };
}

function buildTown(scene: THREE.Scene, path: THREE.Path) {
  const town = new Batch();
  const flat = -Math.PI / 2;

  town.add(box(37, 1.6, 25, 0.7), "#a8743f", [-1, -0.95, -0.6]);
  town.add(box(37, 0.4, 25, 0.2), "#9db56a", [-1, -0.19, -0.6]);

  const road = loop(
    HX + ROAD / 2,
    HZ + ROAD / 2,
    R + ROAD / 2,
    new THREE.Shape()
  ) as THREE.Shape;
  road.holes.push(
    loop(HX - ROAD / 2, HZ - ROAD / 2, R - ROAD / 2, new THREE.Path())
  );
  const inner = loop(9, 5, 1.5, new THREE.Shape()) as THREE.Shape;
  town.add(
    new THREE.ShapeGeometry(inner, 16),
    "#e3d3b2",
    [0, 0.02, 0],
    [flat, 0, 0]
  );
  town.add(
    new THREE.ShapeGeometry(road, 16),
    "#566067",
    [0, 0.03, 0],
    [flat, 0, 0]
  );
  for (let i = 0; i < 44; i++) {
    const q = path.getPointAt(i / 44);
    const d = path.getTangentAt(i / 44);
    town.add(
      new THREE.BoxGeometry(0.09, 0.02, 0.5),
      "#f5f1e4",
      [q.x, 0.04, q.y],
      [0, Math.atan2(d.x, d.y), 0]
    );
  }

  // Warehouse, its yard and the road out to the loop
  town.add(new THREE.BoxGeometry(5.2, 0.04, 9), "#c9c2b2", [-13.4, 0.02, 0]);
  town.add(box(5.4, 3.4, 8), "#f4f1ea", [-15.6, 1.7, 0]);
  town.add(box(5.5, 0.5, 8.1), "#0f6b4f", [-15.6, 0.25, 0]);
  // Curved roof: a circle segment as wide as the walls, stretched along them
  const arch = new THREE.Shape().absarc(0, -3.6, 5.46, 2.42, 0.72, true);
  const roof = new THREE.ExtrudeGeometry(arch, {
    depth: 5.7,
    bevelEnabled: false,
    curveSegments: 32,
  });
  town.add(roof, "#8fa3a8", [-18.45, 3.4, 0], [0, Math.PI / 2, 0]);
  for (const z of [-2.1, 2.1]) {
    town.add(box(0.1, 2, 2.6, 0.02), "#3f5158", [-12.87, 1.1, z]);
    for (let r = 0; r < 6; r++)
      town.add(box(0.06, 0.05, 2.5, 0.01), "#6d8087", [
        -12.8,
        0.4 + r * 0.3,
        z,
      ]);
  }
  for (let i = 0; i < 9; i++)
    town.add(box(0.62, 0.5, 0.62, 0.03), i % 2 ? "#c9924f" : "#bd8644", [
      -12.2 + (i % 3 === 2 ? 0.1 : 0),
      0.28 + Math.floor(i / 3) * 0.51,
      -0.66 + (i % 3) * 0.66,
    ]);

  // Mosque in the middle of town
  town.add(box(4.6, 1.9, 3), "#fbfaf5", [-1.6, 0.95, -1.4]);
  town.add(box(4.8, 0.16, 3.2), "#0f6b4f", [-1.6, 1.95, -1.4]);
  town.add(
    new THREE.CylinderGeometry(1, 1, 0.5, 32),
    "#fbfaf5",
    [-1.6, 2.2, -1.4]
  );
  town.add(
    new THREE.SphereGeometry(1.08, 32, 18, 0, 7, 0, 1.75),
    "#1b7d5f",
    [-1.6, 2.6, -1.4]
  );
  town.add(new THREE.ConeGeometry(0.07, 0.6, 10), "#e0ab3a", [-1.6, 3.9, -1.4]);
  for (const x of [-4.3, 1.1]) {
    town.add(new THREE.CylinderGeometry(0.24, 0.32, 4.6, 16), "#fbfaf5", [
      x,
      2.3,
      -2.6,
    ]);
    town.add(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 16), "#0f6b4f", [
      x,
      3.9,
      -2.6,
    ]);
    town.add(new THREE.ConeGeometry(0.34, 0.8, 16), "#1b7d5f", [x, 5, -2.6]);
  }
  for (const x of [-3, -1.6, -0.2])
    town.add(box(0.8, 1.25, 0.08, 0.04), "#7ba595", [x, 0.72, 0.1]);

  // Homes behind the shops
  [
    [4.2, -2.6],
    [4.4, 0.1],
    [-6.6, -2.6],
    [-6.8, 0.2],
  ].forEach(([x, z], i) => {
    const h = 1.5 + (i % 2) * 0.8;
    town.add(box(2, h, 1.8), WALLS[(i + 2) % 5], [x, h / 2, z]);
    town.add(box(2.1, 0.12, 1.9), "#fbf8f1", [x, h, z]);
  });

  // Low hills along the back, like the Salt Range south of the town
  [
    [-13, 4.6],
    [-7.5, 3.4],
    [-1, 5],
    [6, 3.7],
    [12, 4.4],
  ].forEach(([x, s], i) => {
    const g = new THREE.IcosahedronGeometry(1, 2).scale(s, s * 0.52, 2);
    town.add(g, i % 2 ? "#b99a5e" : "#c7a869", [x, 0, -11.3 + (i % 2) * 0.4]);
  });

  // Trees on fixed spots, clear of the road and shop fronts
  const trees = [
    [-9.5, 9.2],
    [-6.3, 9.8],
    [-3, 9.1],
    [0.6, 9.9],
    [4, 9.2],
    [7.4, 9.8],
    [11, 8.6],
    [13.6, 7.2],
    [13.4, 3.4],
    [14.6, 0.6],
    [13.2, -2.4],
    [14.8, -5],
    [13.6, -8],
    [-12.6, 7.4],
    [-15.4, 8.6],
    [-17.4, 6.4],
    [-12.8, -6.6],
    [-15.6, -7.6],
    [-17.6, -5.6],
    [2.6, -1],
    [2.7, -3.6],
    [-8, 1.8],
    [16.2, 5.2],
  ];
  trees.forEach(([x, z], i) => {
    const s = 0.75 + ((i * 7) % 5) * 0.11;
    town.add(new THREE.CylinderGeometry(0.09, 0.13, 1.1 * s, 8), "#7a5233", [
      x,
      0.55 * s,
      z,
    ]);
    const green = ["#3f7f49", "#4f9152", "#33704a"][i % 3];
    town.add(new THREE.IcosahedronGeometry(0.75 * s, 2), green, [
      x,
      1.5 * s,
      z,
    ]);
    town.add(new THREE.IcosahedronGeometry(0.52 * s, 2), green, [
      x + 0.42 * s,
      1.15 * s,
      z + 0.2,
    ]);
  });

  const spots = [
    ...[-6.3, -3.5, -0.7, 2.1, 4.9].map(x => [x, 3.35, 0]),
    ...[-2.4, 0.4].map(z => [7.35, z, Math.PI / 2]),
    ...[-7, -4, -1, 2, 5, 8].map(x => [x, -8.65, 0]),
  ];
  const shops: Shop[] = spots.map((s, i) => buildShop(town, scene, i, s));
  // Where along the loop the truck stops for each shop
  for (const shop of shops) {
    let best = Infinity;
    for (let i = 0; i < 400; i++) {
      const q = path.getPointAt(i / 400);
      const d = (q.x - shop.door.x) ** 2 + (q.y - shop.door.z) ** 2;
      if (d < best) [best, shop.u] = [d, i / 400];
    }
  }
  scene.add(town.mesh());
  return shops.sort((s, o) => s.u - o.u);
}

function buildSign(scene: THREE.Scene) {
  const c = document.createElement("canvas");
  [c.width, c.height] = [1024, 128];
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const paint = () => {
    const g = c.getContext("2d")!;
    g.fillStyle = "#0f6b4f";
    g.fillRect(0, 0, 1024, 128);
    g.fillStyle = "#fffdf7";
    g.font = "700 92px Gabarito, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("Muslim Traders", 512, 68);
    map.needsUpdate = true;
  };
  paint();
  document.fonts.load("700 92px Gabarito").then(paint);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 0.75),
    new THREE.MeshStandardMaterial({ map, roughness: 0.7 })
  );
  sign.position.set(-12.84, 2.68, 0);
  sign.rotation.y = Math.PI / 2;
  scene.add(sign);
}

function buildTruck(scene: THREE.Scene) {
  const truck = new THREE.Group();
  const body = new Batch();
  const red = "#e2481d";
  body.add(box(1.24, 0.16, 3.1, 0.04), "#2b3236", [0, 0.4, 0]);
  body.add(box(1.24, 0.62, 1, 0.12), red, [0, 0.76, 1.05]);
  body.add(box(1.14, 0.6, 0.78, 0.12), "#fff8ee", [0, 1.24, 0.96]);
  body.add(box(1, 0.36, 0.06, 0.02), "#24414d", [0, 1.25, 1.34], [-0.06, 0, 0]);
  for (const x of [-0.56, 0.56]) {
    body.add(box(0.05, 0.32, 0.46, 0.02), "#24414d", [x, 1.25, 0.95]);
    body.add(box(0.06, 0.36, 1.95, 0.02), red, [x * 1.05, 0.66, -0.52]);
    body.add(box(0.2, 0.14, 0.05, 0.02), "#ffe9a8", [x * 0.75, 0.74, 1.56]);
  }
  body.add(box(1.22, 0.36, 0.06, 0.02), red, [0, 0.66, -1.5]);
  body.add(box(1.22, 0.7, 0.06, 0.02), red, [0, 0.84, 0.48]);
  body.add(box(1.24, 0.12, 0.08, 0.03), "#fff8ee", [0, 0.48, 1.58]);
  truck.add(body.mesh(0.45));

  const tyre = new THREE.CylinderGeometry(0.28, 0.28, 0.2, 22);
  tyre.rotateZ(Math.PI / 2);
  const rubber = new THREE.MeshStandardMaterial({
    color: "#1c2023",
    roughness: 0.9,
  });
  for (const x of [-0.56, 0.56])
    for (const z of [-0.95, 1]) {
      const w = new THREE.Mesh(tyre, rubber);
      w.position.set(x, 0.28, z);
      w.castShadow = true;
      truck.add(w);
    }

  const card = new THREE.MeshStandardMaterial({
    color: "#cf9a57",
    roughness: 0.85,
  });
  const cartonShape = box(0.5, 0.42, 0.56, 0.03);
  const load = Array.from({ length: 12 }, (_, i) => {
    const c = new THREE.Mesh(cartonShape, card);
    c.position.set(
      i % 2 ? 0.27 : -0.27,
      0.7 + Math.floor(i / 6) * 0.44,
      0.12 - (Math.floor(i / 2) % 3) * 0.6
    );
    c.castShadow = true;
    truck.add(c);
    return c;
  });
  const flying = new THREE.Mesh(cartonShape, card);
  flying.castShadow = true;
  flying.visible = false;
  scene.add(truck, flying);
  return { truck, load, flying };
}

function build(stage: Stage) {
  const { scene, camera, pointer, host, still } = stage;
  scene.environmentIntensity = 0.45;
  scene.add(new THREE.HemisphereLight("#eaf6ff", "#c4a26a", 0.9));
  const sun = new THREE.DirectionalLight("#fff0d2", 3);
  sun.position.set(-13, 24, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -23,
    right: 23,
    top: 19,
    bottom: -19,
    far: 70,
  });
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 3;
  scene.add(sun);

  const path = loop(HX, HZ, R, new THREE.Path());
  const length = path.getLength();
  const shops = buildTown(scene, path);
  buildSign(scene);
  const { truck, load, flying } = buildTruck(scene);

  // The first shops are already stocked so the still frame shows the idea.
  shops.slice(0, 3).forEach(s => (s.lit = 1));
  let next = 3;
  let u = still ? shops[3].u - 0.05 : shops[2].u + 0.02;
  let speed = 0;
  let wait = 0;
  let cargo = 9;
  const from = new THREE.Vector3();

  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const pick = () => {
    if (!pointer.inside) return -1;
    ray.setFromCamera(mouse.set(pointer.x, pointer.y), camera);
    const hit = ray.intersectObjects(shops.map(s => s.hit))[0];
    return hit ? shops.findIndex(s => s.hit === hit.object) : -1;
  };
  host.addEventListener("click", () => {
    const i = pick();
    if (i < 0 || wait > 0) return;
    next = i;
    if (still) {
      shops[i].lit = 1;
      host.dispatchEvent(new Event("stage:redraw"));
    }
  });

  return ({ dt, p }: { dt: number; p: number }) => {
    if (!still) {
      if (wait > 0) {
        // Unloading: one carton travels from the truck bed to the shop door
        wait = Math.max(0, wait - dt);
        const k = THREE.MathUtils.smoothstep(1.3 - wait, 0.15, 1);
        flying.visible = k > 0 && k < 1;
        flying.position.lerpVectors(from, shops[next].door, k);
        flying.position.y += Math.sin(k * Math.PI) * 1.3;
        flying.rotation.y = k * 3;
        if (k >= 1) shops[next].lit = 1;
        if (wait === 0) next = (next + 1) % shops.length;
      } else {
        const gap = (((shops[next].u - u) % 1) + 1) % 1;
        const metres = gap * length;
        speed = Math.min(speed + dt * 2.4, 3.4, Math.sqrt(3.6 * metres) + 0.04);
        const step = speed * dt;
        // Passing the warehouse at the start of the loop refills the truck
        if (u + step / length >= 1) cargo = load.length;
        u = (u + step / length) % 1;
        if (metres - step < 0.03) {
          speed = 0;
          wait = 1.3;
          cargo = Math.max(cargo - 1, 0);
          from.copy(load[cargo].position).applyMatrix4(truck.matrixWorld);
        }
      }
    }
    const q = path.getPointAt(u);
    const d = path.getTangentAt(u);
    // Traffic keeps left
    truck.position.set(q.x + d.y * 0.5, 0.03, q.y - d.x * 0.5);
    truck.rotation.y = Math.atan2(d.x, d.y);
    load.forEach((c, i) => (c.visible = i < cargo));

    follow(stage, VIEWS, { p, dt }, [0, -0.2]);
    camera.updateMatrixWorld();
    const over = pick();
    host.style.cursor = over >= 0 ? "pointer" : "";
    shops.forEach((s, i) => {
      if (!still) s.lit = Math.max(0, s.lit - dt / 45);
      s.light.emissiveIntensity = (i === over ? 0.5 : 0) + s.lit * 1.1;
    });
  };
}

export default function RouteScene() {
  const ref = useStage(build);
  return (
    <div
      ref={ref}
      className="ds-canvas"
      role="img"
      aria-label="A small 3D model of a town: a red truck carries cartons from the Muslim Traders warehouse to shops around a loop of road."
    />
  );
}
