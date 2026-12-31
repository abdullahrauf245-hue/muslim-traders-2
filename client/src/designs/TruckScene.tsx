import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Batch, follow, useStage, type Stage, type View } from "./stage";
import { buildTruck, lightUp } from "./truck";
import { PAINT as P, painted } from "./truckArt";

const { smoothstep, damp } = THREE.MathUtils;

/* Scroll beats: arrive, load, drive, unload. */
const VIEWS: View[] = [
  { p: 0, eye: [-8.6, 1.9, 9.8], look: [0.2, 2.05, 0], shift: [0.1, -0.09] },
  { p: 0.3, eye: [-6, 9.5, 14.5], look: [1, 2.6, 0], shift: [0.2, -0.06] },
  { p: 0.58, eye: [-1, 2.6, 19], look: [0.7, 2.1, 0], shift: [0.17, -0.08] },
  { p: 0.84, eye: [15.5, 4.6, 11.5], look: [4, 1.5, 0], shift: [0.19, -0.04] },
  { p: 1, eye: [16, 4.4, 10.5], look: [4.2, 1.5, 0], shift: [0.19, -0.04] },
];
const PHONE: View[] = VIEWS.map(v => ({
  ...v,
  eye: v.eye.map((n, i) => v.look[i] + (n - v.look[i]) * 1.12) as View["eye"],
}));

const SKIES = [
  { p: 0.12, c: "#1246c8" },
  { p: 0.24, c: "#a3125c" },
  { p: 0.46, c: "#a3125c" },
  { p: 0.56, c: "#0a6b43" },
  { p: 0.72, c: "#0a6b43" },
  { p: 0.82, c: "#b81d18" },
].map(s => ({ p: s.p, c: new THREE.Color(s.c) }));

function skyAt(p: number, out: THREE.Color) {
  let i = SKIES.findIndex(s => s.p > p);
  if (i < 0) i = SKIES.length - 1;
  const from = SKIES[Math.max(i - 1, 0)];
  const to = SKIES[i];
  return out.lerpColors(from.c, to.c, smoothstep(p, from.p, to.p));
}

/** Roadside that slides past while the truck stays in frame. */
function buildRoad({ scene, host }: Stage) {
  const road = new THREE.Group();
  scene.add(road);

  const hills: { mesh: THREE.Mesh; pace: number; shade: number }[] = [];
  [
    { z: -30, y: 9, pace: 0.06, shade: 0.84 },
    { z: -22, y: 5, pace: 0.14, shade: 0.7 },
  ].forEach(({ z, y, pace, shade }) => {
    const ridge = new THREE.Shape();
    ridge.moveTo(-80, -6);
    // Two sines that repeat every 40 units, so the ridge can loop
    for (let x = -80; x <= 80; x += 1) {
      const a = (x / 40) * Math.PI * 2;
      ridge.lineTo(x, y * (0.55 + 0.25 * Math.sin(a) + 0.2 * Math.sin(a * 3 + z)));
    }
    ridge.lineTo(80, -6);
    const mesh = new THREE.Mesh(
      new THREE.ShapeGeometry(ridge),
      new THREE.MeshBasicMaterial({ toneMapped: false })
    );
    mesh.position.z = z;
    road.add(mesh);
    hills.push({ mesh, pace, shade });
  });

  // Kilometre stones and lane marks
  const stone = new Batch()
    .add(new RoundedBoxGeometry(0.62, 0.8, 0.26, 3, 0.1), P.white, [0, 0.4, 0])
    .add(new RoundedBoxGeometry(0.64, 0.34, 0.28, 3, 0.1), P.yellow, [0, 0.8, 0])
    .mesh();
  const text = new THREE.MeshStandardMaterial({
    map: painted(
      256,
      180,
      (g, w, h) => {
        g.fillStyle = P.white;
        g.fillRect(0, 0, w, h);
        g.fillStyle = P.ink;
        g.textAlign = "center";
        g.font = '700 74px "Noto Nastaliq Urdu"';
        g.fillText("چکوال", w / 2, h * 0.66);
      },
      () => host.dispatchEvent(new Event("stage:redraw"))
    ),
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.38), text);
  face.position.set(0, 0.36, 0.135);
  stone.add(face);
  const stones = [-14, 0, 14].map(x => {
    const s = stone.clone();
    s.position.set(x, 0, 2.6);
    road.add(s);
    return s;
  });
  const dash = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1.5, 0.02, 0.12),
    new THREE.MeshBasicMaterial({ color: P.white }),
    18
  );
  dash.frustumCulled = false;
  road.add(dash);

  const m = new THREE.Matrix4();
  const sky = new THREE.Color();
  return (gone: number, p: number, page: HTMLElement) => {
    skyAt(p, sky);
    page.style.setProperty("--sky", `#${sky.getHexString()}`);
    const show = smoothstep(p, 0.38, 0.52) * (1 - smoothstep(p, 0.68, 0.78));
    road.visible = show > 0;
    for (const h of hills) {
      h.mesh.position.x = (gone * h.pace) % 40;
      h.mesh.position.y = (show - 1) * 14;
      (h.mesh.material as THREE.MeshBasicMaterial).color
        .copy(sky)
        .multiplyScalar(h.shade);
    }
    stones.forEach((s, i) => {
      s.position.x = ((((gone + i * 14) % 42) + 42) % 42) - 21;
      s.scale.setScalar(show);
    });
    for (let i = 0; i < 18; i++) {
      m.makeScale(show, 1, show);
      m.setPosition(((gone + i * 3) % 54) - 27, 0.012, 3.6);
      dash.setMatrixAt(i, m);
    }
    dash.instanceMatrix.needsUpdate = true;
  };
}

function build(stage: Stage) {
  const { host, camera, still } = stage;
  lightUp(stage);
  const { truck, update, honk } = buildTruck(stage);
  const road = buildRoad(stage);
  const page = host.closest<HTMLElement>("[data-track]")!;
  let gone = 0;
  let speed = 0;
  let px = still ? 0 : 19;
  host.addEventListener("click", () => {
    honk();
    horn();
  });

  return ({ t, dt, p }: { t: number; dt: number; p: number }) => {
    if (!still) {
      // Drives in from the right and brakes; afterwards the road moves instead
      const arrive = Math.min(px * 1.9, 9);
      px = px < 0.01 ? 0 : Math.max(0, px - arrive * dt);
      const cruise =
        9 * smoothstep(p, 0.4, 0.52) * (1 - smoothstep(p, 0.66, 0.75));
      speed = Math.max(arrive, damp(speed, cruise, 4, dt));
      if (px === 0) gone += speed * dt;
    }
    truck.position.x = px;
    update({
      t,
      dt,
      speed,
      load: smoothstep(p, 0.12, 0.4),
      open: smoothstep(p, 0.74, 0.84),
      unload: THREE.MathUtils.clamp((p - 0.82) / 0.16, 0, 1),
    });
    road(gone, p, page);
    follow(stage, camera.aspect < 1 ? PHONE : VIEWS, { p, dt }, [0, -0.2]);
  };
}

let audio: AudioContext | undefined;
/** A short pressure-horn tune, made from oscillators so there is no file to load. */
export function horn() {
  audio ??= new AudioContext();
  const start = audio.currentTime + 0.02;
  [392, 523, 392, 659, 523].forEach((f, i) => {
    const at = start + i * 0.14;
    const gain = audio!.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.05, at + 0.015);
    gain.gain.setValueAtTime(0.05, at + 0.1);
    gain.gain.linearRampToValueAtTime(0, at + 0.135);
    gain.connect(audio!.destination);
    for (const k of [1, 1.26]) {
      const o = audio!.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f * k;
      o.connect(gain);
      o.start(at);
      o.stop(at + 0.14);
    }
  });
}

export default function TruckScene() {
  const ref = useStage(build);
  return (
    <div
      ref={ref}
      className="ds-canvas"
      role="img"
      aria-label="A 3D truck painted in Pakistani truck-art style with peacocks, flowers and the name Muslim Traders. As you scroll it is loaded with cartons, drives past Chakwal milestones and unloads."
    />
  );
}

/* Closing scene: the truck from behind, driving away as the page ends. */
function buildLeaving(stage: Stage) {
  const { camera, host, still } = stage;
  lightUp(stage);
  const { truck, update, honk } = buildTruck(stage);
  host.addEventListener("click", () => {
    honk();
    horn();
  });
  let speed = 0;
  let from: number | undefined;
  return ({ t, dt }: { t: number; dt: number }) => {
    const r = host.getBoundingClientRect();
    // 0 as the scene enters from below, 1 when its bottom edge meets the screen's
    const p = THREE.MathUtils.clamp((innerHeight - r.top) / r.height, 0, 1);
    const x = still ? 0 : (1 - p) * 5;
    from ??= x;
    speed = damp(speed, (from - x) / Math.max(dt, 0.001), 8, dt);
    from = x;
    truck.position.x = x;
    update({ t, dt, speed, load: 1, open: 0, unload: 0 });
    const far = camera.aspect < 1 ? 1.5 : 1;
    camera.position.set(4 + 12 * far, 1 + 2 * far, 5.4 * far);
    camera.lookAt(1.6, 2.1, 0);
  };
}

export function LeavingScene() {
  const ref = useStage(buildLeaving);
  return (
    <div
      ref={ref}
      className="ds-canvas"
      role="img"
      aria-label="The back of the painted truck. It reads phir milenge, Urdu for see you again, and horn please."
    />
  );
}
