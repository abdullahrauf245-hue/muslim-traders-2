import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Batch, type Stage } from "./stage";
import {
  drawBumper,
  drawCrown,
  drawDoor,
  drawGate,
  drawHub,
  drawSide,
  drawTail,
  PAINT as P,
  painted,
} from "./truckArt";

/* A painted Pakistani truck. It faces -x; the bed runs from x = -0.5 to 3.9. */

const FLOOR = 1;
const TOP = 3.3;
const FRONT = -0.5;
const REAR = 3.9;
const WHEEL = 0.5;
const CARTON = [0.8, 0.6, 0.72] as const;

const box = (w: number, h: number, d: number, r = 0.04) =>
  new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const { clamp, smoothstep, lerp } = THREE.MathUtils;
const lerp3 = (a: THREE.Vector3, b: number[], k: number) =>
  a.set(lerp(a.x, b[0], k), lerp(a.y, b[1], k), lerp(a.z, b[2], k));

/** Stretches a flat shape's texture over its bounding box. */
function fitUV(g: THREE.BufferGeometry) {
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  const { position: pos, uv } = g.attributes;
  for (let i = 0; i < pos.count; i++)
    uv.setXY(
      i,
      (pos.getX(i) - min.x) / (max.x - min.x),
      (pos.getY(i) - min.y) / (max.y - min.y)
    );
  return g;
}

export interface TruckState {
  t: number;
  dt: number;
  /** Metres per second. */
  speed: number;
  /** 0..1: how far the scroll has loaded, opened and unloaded the truck. */
  load: number;
  open: number;
  unload: number;
}

export function buildTruck({ scene, still, host }: Stage) {
  const redraw = () => host.dispatchEvent(new Event("stage:redraw"));
  const paint = (
    w: number,
    h: number,
    draw: Parameters<typeof painted>[2],
    roughness = 0.42
  ) =>
    new THREE.MeshStandardMaterial({
      map: painted(w, h, draw, redraw),
      roughness,
      side: THREE.DoubleSide,
    });

  const truck = new THREE.Group();
  const body = new THREE.Group();
  truck.add(body);
  scene.add(truck);
  const put = (
    g: THREE.BufferGeometry,
    m: THREE.Material,
    at: [number, number, number],
    turn = 0,
    parent: THREE.Object3D = body
  ) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(...at);
    mesh.rotation.y = turn;
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const LEFT = -Math.PI / 2; // turns a plane to face the front of the truck

  // Solid painted parts
  const b = new Batch();
  b.add(box(6.6, 0.2, 1.1), "#20242c", [0.65, 0.72, 0]);
  b.add(box(REAR - FRONT, 0.1, 2.3), "#7a5130", [1.7, FLOOR - 0.02, 0]);
  for (const z of [-1.17, 1.17]) {
    b.add(box(REAR - FRONT, TOP - FLOOR, 0.06), "#8a5b34", [1.7, 2.15, z]);
    for (const y of [FLOOR, TOP])
      b.add(box(REAR - FRONT + 0.1, 0.1, 0.16), P.yellow, [1.7, y, z * 1.03]);
    for (const x of [FRONT, 0.62, 2.78, REAR - 0.03])
      b.add(box(0.11, TOP - FLOOR, 0.12), P.yellow, [x, 2.15, z * 1.05]);
    // Scalloped trim along the top edge
    for (let i = 0; i < 20; i++) {
      const x = FRONT + 0.12 + i * 0.2205;
      const disc = new THREE.CylinderGeometry(0.105, 0.105, 0.07, 20);
      disc.rotateX(Math.PI / 2);
      b.add(disc, [P.pink, P.white, P.blue, P.orange][i % 4], [
        x,
        TOP + 0.09,
        z * 1.03,
      ]);
    }
    // Wheel arches
    for (const x of [-1.72, 2.25, 3.3]) {
      const guard = new THREE.TorusGeometry(WHEEL + 0.1, 0.07, 8, 24, Math.PI);
      b.add(guard, P.red, [x, WHEEL, z * 1.02]);
    }
    // Wing mirror on an arm
    b.add(box(0.05, 0.05, 0.6, 0.02), P.yellow, [-2.3, 2.2, z * 1.06]);
    b.add(box(0.07, 0.42, 0.24, 0.03), P.red, [-2.3, 2.1, z * 1.3]);
  }
  b.add(box(0.08, TOP - FLOOR, 2.3), "#8a5b34", [FRONT, 2.15, 0]);
  // Cab shell, roof visor and dashboard line
  b.add(box(1.95, 0.78, 2.3, 0.14), P.red, [-1.55, 1.18, 0]);
  b.add(box(1.8, 1, 2.2, 0.12), P.yellow, [-1.5, 1.98, 0]);
  b.add(box(2.1, 0.12, 2.42, 0.05), P.blue, [-1.6, 2.5, 0]);
  body.add(b.mesh(0.5));

  const chrome = new Batch();
  chrome.add(box(0.1, 0.5, 1.25, 0.04), "#d9dee4", [-2.55, 1.2, 0]);
  for (let i = 0; i < 6; i++)
    chrome.add(box(0.06, 0.03, 1.12, 0.012), "#3a4048", [
      -2.61,
      1.02 + i * 0.072,
      0,
    ]);
  const tank = new THREE.CylinderGeometry(0.24, 0.24, 1.1, 24);
  tank.rotateZ(Math.PI / 2);
  for (const z of [-0.86, 0.86]) {
    chrome.add(tank, "#d9dee4", [0.5, 0.62, z]);
    const lamp = new THREE.CylinderGeometry(0.2, 0.2, 0.12, 28);
    lamp.rotateZ(Math.PI / 2);
    chrome.add(lamp, "#eef1f4", [-2.56, 1.22, z]);
  }
  const metal = chrome.mesh(0.22);
  (metal.material as THREE.MeshStandardMaterial).metalness = 0.75;
  body.add(metal);

  const glow = new THREE.MeshStandardMaterial({
    color: "#fff3c4",
    emissive: "#ffd978",
    emissiveIntensity: 0.9,
  });
  for (const z of [-0.86, 0.86]) {
    const g = new THREE.SphereGeometry(0.16, 20, 14).scale(0.4, 1, 1);
    put(g, glow, [-2.62, 1.22, z]);
  }

  // Glass: split windscreen and door windows
  const glass = new THREE.MeshStandardMaterial({
    color: "#16303d",
    roughness: 0.08,
    metalness: 0.5,
  });
  for (const z of [-0.51, 0.51])
    put(box(0.05, 0.62, 0.92, 0.02), glass, [-2.39, 2.02, z]);
  for (const z of [-1.1, 1.1])
    put(box(0.8, 0.52, 0.04, 0.02), glass, [-1.55, 2.05, z]);

  // Painted panels
  const side = paint(2048, 1072, drawSide);
  const panel = new THREE.PlaneGeometry(REAR - FRONT, TOP - FLOOR);
  put(panel, side, [1.7, 2.15, 1.207]);
  put(panel, side, [1.7, 2.15, -1.207], Math.PI);
  const door = paint(512, 384, drawDoor);
  put(new THREE.PlaneGeometry(1.35, 0.72), door, [-1.5, 1.2, 1.156]);
  put(new THREE.PlaneGeometry(1.35, 0.72), door, [-1.5, 1.2, -1.156], Math.PI);
  const bumper = paint(1024, 128, drawBumper);
  put(new THREE.BoxGeometry(2.6, 0.28, 0.14), bumper, [-2.76, 0.7, 0], LEFT);
  put(
    new THREE.PlaneGeometry(2.36, 0.46),
    paint(1024, 200, drawGate),
    [REAR + 0.06, 0.73, 0],
    -LEFT
  );

  // The crown over the cab
  const s = new THREE.Shape();
  s.moveTo(-1.28, 0);
  s.lineTo(1.28, 0);
  s.bezierCurveTo(1.5, 0.5, 1.62, 1, 1.42, 1.4);
  s.bezierCurveTo(1, 1.36, 0.5, 1.5, 0, 1.95);
  s.bezierCurveTo(-0.5, 1.5, -1, 1.36, -1.42, 1.4);
  s.bezierCurveTo(-1.62, 1, -1.5, 0.5, -1.28, 0);
  const crownAt = new THREE.Group();
  crownAt.position.set(-2.5, 2.52, 0);
  crownAt.rotation.y = LEFT;
  const crown = new THREE.Group();
  crown.rotation.x = 0.2;
  crownAt.add(crown);
  body.add(crownAt);
  const slab = new THREE.ExtrudeGeometry(s, {
    depth: 0.1,
    bevelSize: 0.05,
    bevelThickness: 0.04,
    curveSegments: 20,
  });
  const yellow = new THREE.MeshStandardMaterial({
    color: P.yellow,
    roughness: 0.5,
  });
  put(slab, yellow, [0, 0, -0.1], 0, crown);
  put(
    fitUV(new THREE.ShapeGeometry(s, 24)),
    paint(1400, 1000, drawCrown),
    [0, 0, 0.045],
    0,
    crown
  );
  // Wings that join the crown to the bed
  const wing = new THREE.Shape();
  wing.moveTo(-2.55, 0);
  wing.lineTo(FRONT, 0);
  wing.lineTo(FRONT, 0.85);
  wing.bezierCurveTo(-1.2, 0.75, -1.9, 0.9, -2.7, 1.3);
  const wingArt = paint(512, 384, drawDoor);
  for (const z of [-1.18, 1.18])
    put(fitUV(new THREE.ShapeGeometry(wing, 12)), wingArt, [0, 2.54, z]);

  // Tail panel: hinged at the floor, it lowers into a ramp
  const hinge = new THREE.Group();
  hinge.position.set(REAR + 0.02, FLOOR, 0);
  body.add(hinge);
  const ramp = new Batch();
  ramp.add(box(0.07, 2.28, 2.3), "#8a5b34", [0, 1.14, 0]);
  for (let i = 0; i < 7; i++)
    ramp.add(box(0.05, 0.06, 2.1, 0.01), "#5e3c20", [-0.05, 0.25 + i * 0.3, 0]);
  hinge.add(ramp.mesh());
  put(
    new THREE.PlaneGeometry(2.3, 2.28),
    paint(1024, 1016, drawTail),
    [0.042, 1.14, 0],
    -LEFT,
    hinge
  );

  // Wheels
  const tyre = new THREE.CylinderGeometry(WHEEL, WHEEL, 0.32, 36);
  tyre.rotateX(Math.PI / 2);
  const rubber = new THREE.MeshStandardMaterial({
    color: "#191b20",
    roughness: 0.9,
  });
  const hub = paint(256, 256, drawHub);
  const wheels: THREE.Object3D[] = [];
  for (const x of [-1.72, 2.25, 3.3])
    for (const z of [-0.98, 0.98]) {
      const w = put(tyre, rubber, [x, WHEEL, z], 0, truck);
      const cap = put(
        new THREE.CircleGeometry(WHEEL * 0.68, 32),
        hub,
        [0, 0, Math.sign(z) * 0.166],
        z < 0 ? Math.PI : 0,
        w
      );
      cap.castShadow = false;
      wheels.push(w);
    }

  // Hanging chains with leaf pendants, one draw call
  const hung = new Batch();
  hung.add(new THREE.CylinderGeometry(0.009, 0.009, 0.2, 5), "#ffe08a", [
    0, -0.1, 0,
  ]);
  hung.add(
    new THREE.SphereGeometry(0.055, 8, 6).scale(1, 1.35, 0.3),
    "#ffd35c",
    [0, -0.25, 0]
  );
  const hungMesh = hung.mesh(0.3);
  const hooks: { at: THREE.Vector3; turn: number }[] = [];
  for (let i = 0; i < 30; i++)
    for (const z of [-1.24, 1.24])
      hooks.push({
        at: new THREE.Vector3(FRONT + 0.1 + i * 0.147, FLOOR - 0.05, z),
        turn: 0,
      });
  for (let i = 0; i < 17; i++)
    hooks.push({
      at: new THREE.Vector3(-2.78, 0.57, -1.2 + i * 0.15),
      turn: Math.PI / 2,
    });
  const chains = new THREE.InstancedMesh(
    hungMesh.geometry,
    hungMesh.material,
    hooks.length
  );
  chains.castShadow = true;
  chains.frustumCulled = false;
  body.add(chains);

  // Bulbs around the crown and along the top rail
  const spots = [
    ...s.getSpacedPoints(46).map(q => {
      const v = new THREE.Vector3(q.x, q.y, 0.09);
      crown.updateMatrix();
      crownAt.updateMatrix();
      return v.applyMatrix4(crown.matrix).applyMatrix4(crownAt.matrix);
    }),
    ...Array.from({ length: 36 }, (_, i) => {
      const x = FRONT + 0.2 + (i >> 1) * 0.245;
      return new THREE.Vector3(x, TOP - 0.02, i % 2 ? 1.3 : -1.3);
    }),
  ];
  const bulbs = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.042, 10, 8),
    new THREE.MeshBasicMaterial({ toneMapped: false }),
    spots.length
  );
  const bulbColors = ["#ff5a4d", "#ffe45c", "#6dff9a", "#7cd3ff"].map(
    c => new THREE.Color(c)
  );
  const m = new THREE.Matrix4();
  spots.forEach((v, i) => bulbs.setMatrixAt(i, m.makeTranslation(v)));
  body.add(bulbs);

  // Cartons: a packed bed, a load that drops in on top, and six that go to the shop
  const kraft = new THREE.MeshStandardMaterial({
    map: painted(
      256,
      192,
      (g, w, h) => {
        g.fillStyle = "#cf9550";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#e6bd80";
        g.fillRect(0, h * 0.42, w, h * 0.16);
        g.fillStyle = "#4a2c12";
        g.font = "44px Lalezar, sans-serif";
        g.textAlign = "center";
        g.fillText("Chakwal", w / 2, h * 0.88);
      },
      redraw
    ),
    roughness: 0.85,
  });
  const [cw, ch, cd] = CARTON;
  const slot = (col: number, layer: number, row: number) =>
    new THREE.Vector3(
      FRONT + 0.48 + col * (cw + 0.03),
      FLOOR + 0.04 + ch / 2 + layer * (ch + 0.01),
      (row - 1) * (cd + 0.03)
    );
  const packed: THREE.Vector3[] = [];
  const dropped: THREE.Vector3[] = [];
  const sold: THREE.Vector3[] = [];
  for (let col = 0; col < 4; col++)
    for (let row = 0; row < 3; row++) {
      for (let l = 0; l < 3; l++) packed.push(slot(col, l, row));
      dropped.push(slot(col, 3, row));
    }
  for (let col = 0; col < 3; col++)
    for (const row of [0.5, 1.5]) dropped.push(slot(col + 0.5, 4, row));
  for (const l of [1, 0])
    for (let row = 0; row < 3; row++) sold.push(slot(4, l, row));
  const shelf = [
    [7, 0, -0.8],
    [7, 0, 0],
    [7, 0, 0.8],
    [7, 1, -0.4],
    [7, 1, 0.4],
    [7, 2, 0],
  ];
  const cartons = new THREE.InstancedMesh(
    box(cw, ch, cd, 0.025),
    kraft,
    packed.length + dropped.length + sold.length
  );
  cartons.castShadow = cartons.receiveShadow = true;
  cartons.frustumCulled = false;
  body.add(cartons);
  const v = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const one = new THREE.Vector3(1, 1, 1);
  const c = new THREE.Color();
  packed.forEach((p, i) => cartons.setMatrixAt(i, m.makeTranslation(p)));

  let swing = 0;
  let swingV = 0;
  let last = 0;
  let kick = 0;
  /** Horn: the truck hops on its springs. */
  const honk = () => (kick = 1);

  const update = ({ t, dt, speed, load, open, unload }: TruckState) => {
    const accel = clamp((speed - last) / Math.max(dt, 0.001), -14, 14);
    last = speed;
    wheels.forEach(w => (w.rotation.z += (speed * dt) / WHEEL));
    kick = Math.max(0, kick - dt * 1.6);

    if (!still) {
      // Pendants swing like a damped pendulum pushed by the truck
      const step = Math.min(dt, 0.03);
      swingV += (-60 * swing - 3 * swingV + accel * 2.6) * step;
      swing = clamp(swing + swingV * step, -0.9, 0.9);
      const rough = Math.min(speed / 9, 1);
      body.position.y =
        Math.sin(t * 13) * 0.012 * rough +
        Math.sin(t * 21) * 0.008 * rough +
        Math.abs(Math.sin(kick * 14)) * kick * 0.1;
      body.rotation.z = THREE.MathUtils.damp(
        body.rotation.z,
        -accel * 0.0035,
        6,
        dt
      );
      body.rotation.x = Math.sin(t * 7) * 0.004 * rough;
    }
    hooks.forEach(({ at, turn }, i) => {
      const sway =
        swing + Math.sin(t * 2.2 + i * 0.9) * (still ? 0 : 0.05 + speed * 0.012);
      e.set(turn ? sway * 0.4 : 0, turn, turn ? 0 : sway + kick * 0.5);
      chains.setMatrixAt(i, m.compose(at, q.setFromEuler(e), one));
    });
    chains.instanceMatrix.needsUpdate = true;

    spots.forEach((_, i) => {
      const on = still ? 1 : 0.35 + 0.65 * Math.max(0, Math.sin(t * 5 - i * 0.8));
      bulbs.setColorAt(i, c.copy(bulbColors[i % 4]).multiplyScalar(on));
    });
    bulbs.instanceColor!.needsUpdate = true;

    hinge.rotation.z = -open * (Math.PI / 2 + 0.44);

    dropped.forEach((p, i) => {
      const k = clamp(load * 2.1 - (i / dropped.length) * 1.1, 0, 1);
      const fall =
        k < 0.8
          ? 1 - (k / 0.8) ** 2
          : 0.03 * Math.sin(((k - 0.8) / 0.2) * Math.PI);
      v.copy(p).setY(p.y + fall * 5.5);
      e.set(fall * 0.25, Math.sin(i * 7) * 0.05 + fall * 0.8, fall * 0.2);
      m.compose(v, q.setFromEuler(e), k > 0 ? one : v.set(0, 0, 0));
      cartons.setMatrixAt(packed.length + i, m);
    });
    sold.forEach((p, i) => {
      const k = clamp(unload * 2.4 - (i / sold.length) * 1.4, 0, 1);
      const [sx, layer, sz] = shelf[i];
      const slope = 0.44;
      v.copy(p);
      const start = smoothstep(k, 0, 0.25);
      const slide = clamp((k - 0.25) / 0.35, 0, 1) ** 1.4;
      const hop = smoothstep(k, 0.6, 1);
      lerp3(v, [REAR + 0.2, FLOOR + 0.42, p.z], start);
      lerp3(v, [REAR + 2.05, 0.5, p.z], slide);
      lerp3(v, [sx, ch / 2 + layer * (ch + 0.01), sz], hop);
      v.y += Math.sin(hop * Math.PI) * (0.5 + layer * 0.35);
      e.set(0, hop * (Math.PI + Math.sin(i * 5) * 0.12), 0);
      e.z = -slope * smoothstep(k, 0.2, 0.35) * (1 - smoothstep(k, 0.55, 0.7));
      m.compose(v, q.setFromEuler(e), one);
      cartons.setMatrixAt(packed.length + dropped.length + i, m);
    });
    cartons.instanceMatrix.needsUpdate = true;
  };

  return { truck, update, honk };
}

/** Sunlight and a floor that shows only the shadow, so the page colour is the ground. */
export function lightUp({ scene }: Stage) {
  scene.environmentIntensity = 0.55;
  scene.add(new THREE.HemisphereLight("#ffffff", "#ffd9a8", 1));
  const sun = new THREE.DirectionalLight("#fff1d6", 2.6);
  sun.position.set(-9, 13, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -11,
    right: 11,
    top: 9,
    bottom: -9,
    far: 40,
  });
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 5;
  scene.add(sun);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 60),
    new THREE.ShadowMaterial({ color: "#05082a", opacity: 0.42 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
}
