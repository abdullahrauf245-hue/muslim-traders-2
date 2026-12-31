import { useEffect, useRef } from "react";
import * as THREE from "three";
import { timelineData } from "@/data";
import {
  daylight,
  enamel,
  lettering,
  LOBES,
  MAROON,
  ROSE,
  token,
} from "./coin";
import { follow, useStage, type Stage, type View } from "./stage";

const { clamp, damp, lerp, smoothstep, smootherstep } = THREE.MathUtils;

/* ── The coin rolls from the headline through the four partnerships ── */

const STEP = 18; // distance between two years
const FLAT = 9.4; // level ground after each year, room for the numerals
const HILL = 1.5;

function height(x: number) {
  if (x < 0 || x > STEP * timelineData.length) return 0;
  const k = (x % STEP) - FLAT;
  const span = STEP - FLAT - 1.6;
  return k > 0 && k < span
    ? (HILL * (1 - Math.cos((k / span) * Math.PI * 2))) / 2
    : 0;
}

/** Path length from 0 to every 1/40 of a unit. */
const lengths = [0];
for (let i = 1; i <= STEP * timelineData.length * 40; i++)
  lengths.push(
    lengths[i - 1] + Math.hypot(1 / 40, height(i / 40) - height((i - 1) / 40))
  );
const travelled = (x: number) =>
  lengths[clamp(Math.round(x * 40), 0, lengths.length - 1)];
/** Sized to turn exactly twice per stretch, so MT is upright at every year. */
const R = travelled(STEP) / (4 * Math.PI);

const VIEWS: View[] = [
  { p: 0.02, eye: [-1.6, 1.7, 11.9], look: [0, 1.5, 0], shift: [0.3, -0.07] },
  { p: 0.17, eye: [-0.6, 3.6, 16.8], look: [2.9, 1.9, 0], shift: [0.06, -0.14] },
  { p: 1, eye: [-0.6, 3.6, 16.8], look: [2.9, 1.9, 0], shift: [0.06, -0.14] },
];
const PHONE: View[] = [
  { p: 0.02, eye: [-1.4, 1.9, 10], look: [0, 1.5, 0], shift: [0, 0] },
  { p: 0.17, eye: [2, 5, 25.5], look: [3.45, 1.9, 0], shift: [0, 0] },
  { p: 1, eye: [2, 5, 25.5], look: [3.45, 1.9, 0], shift: [0, 0] },
];

/** Scroll progress at which the coin rests beside each year. */
const RESTS = timelineData.map((_, i) => 0.22 + i * 0.25);

function whereIs(p: number) {
  let x = 0;
  let from = 0.04;
  for (const rest of RESTS) {
    x += STEP * smootherstep(p, from, rest - 0.035);
    from = rest + 0.045;
  }
  return x;
}

function buildRoll(stage: Stage) {
  const { scene, host, camera, pointer, still } = stage;
  const page = host.closest<HTMLElement>("[data-track]")!;
  daylight(scene, 13);

  const world = new THREE.Group();
  scene.add(world);
  const end = STEP * timelineData.length;
  const side = new THREE.Shape();
  side.moveTo(-40, 0);
  for (let x = 0; x <= end; x += 0.2) side.lineTo(x, height(x));
  side.lineTo(end + 40, 0);
  side.lineTo(end + 40, -0.22);
  for (let x = end; x >= 0; x -= 0.2) side.lineTo(x, height(x) - 0.22);
  side.lineTo(-40, -0.22);
  const ribbon = new THREE.Mesh(
    new THREE.ExtrudeGeometry(side, { depth: 4.4, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: ROSE, roughness: 0.75 })
  );
  ribbon.position.z = -2.4;
  ribbon.receiveShadow = true;
  world.add(ribbon);

  const ink = enamel(MAROON);
  const years = timelineData.map((e, i) => {
    const mesh = new THREE.Mesh(lettering(e.year, 3.1, 0.55), ink);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.set((i + 1) * STEP + 4.9, 0, -1.2);
    world.add(mesh);
    return mesh;
  });

  const coin = new THREE.Mesh(token(R, R * 0.2), ink);
  coin.castShadow = coin.receiveShadow = true;
  const tilt = new THREE.Group(); // turns the face; the coin inside it rolls
  tilt.add(coin);
  scene.add(tilt);

  const white = new THREE.Color("#ffffff");
  const blush = new THREE.Color("#f8e9ea");
  const sky = new THREE.Color();
  let turn = still ? 0 : -9;
  let drop = still ? 0 : 5;
  let fall = 0;

  // The coin on springs: it faces the cursor, and a quick swipe spins it round
  const at = new THREE.Vector3(); // the coin on screen, -1..1 like the pointer
  let yaw = 0;
  let yawSpeed = 0;
  let pitch = 0;
  let pitchSpeed = 0;
  let nudge = 0;
  let lastX: number | null = null;
  const near = () =>
    Math.hypot((pointer.x - at.x) * camera.aspect, pointer.y - at.y) < 0.75;
  host.addEventListener("pointerdown", () => {
    if (!still && near()) yawSpeed += pointer.x < at.x ? 24 : -24;
  });
  const reach = (dt: number) => {
    const on = pointer.inside;
    const dx = on ? clamp(pointer.x - at.x, -1.2, 1.2) : 0;
    const dy = on ? clamp(pointer.y - at.y, -1.2, 1.2) : 0;
    if (on && lastX !== null && near()) yawSpeed += (pointer.x - lastX) * 45;
    lastX = on ? pointer.x : null;
    yawSpeed = clamp(yawSpeed, -28, 28);
    // Settles facing front, however many times it went round
    const face = dx * 0.75;
    const front = face + Math.round((yaw - face) / (Math.PI * 2)) * Math.PI * 2;
    yawSpeed += ((front - yaw) * 40 - yawSpeed * 4.5) * dt;
    yaw += yawSpeed * dt;
    pitchSpeed += ((-dy * 0.45 - pitch) * 40 - pitchSpeed * 5.5) * dt;
    pitch += pitchSpeed * dt;
    // Rolls towards the cursor, but stops short of the headline on its left
    nudge = damp(nudge, clamp(dx * 0.6, -0.12, 0.35), 4, dt);
  };

  return ({ t, dt, p }: { t: number; dt: number; p: number }) => {
    const x = whereIs(p);
    const y = height(x);
    const slope = (height(x + 0.05) - height(x - 0.05)) / 0.1;
    const n = Math.hypot(1, slope);
    world.position.set(-x, -y * 0.55, 0);

    if (!still && drop > 0) {
      // Lands once, with a single small bounce
      fall += dt * 16;
      drop -= fall * dt;
      if (drop <= 0) {
        drop = fall > 6 ? 0.001 : 0;
        fall = fall > 6 ? -fall * 0.28 : 0;
      }
    }
    turn = damp(turn, 0, 1.7, dt);
    const idle = still ? 0 : 1 - smoothstep(p, 0.01, 0.07);
    // Rests on two scallops between the peaks, so it dips a little as it rolls
    if (!still) reach(dt);
    const spin = (travelled(x) + nudge) / R;
    const lobe = (Math.PI * 2) / LOBES;
    const sit = R * Math.cos(spin - Math.round(spin / lobe) * lobe);
    tilt.position.set((-slope / n) * sit + nudge, y * 0.45 + sit / n + drop, 0.55);
    tilt.rotation.y =
      turn + yaw + (pointer.inside ? 0.12 : 0.42) * idle * Math.sin(t * 0.7);
    tilt.rotation.x = pitch;
    coin.rotation.z = -spin;

    years.forEach((mesh, i) => {
      const rise = still
        ? 1
        : smoothstep(x, (i + 1) * STEP - 9, (i + 1) * STEP - 1);
      mesh.visible = rise > 0;
      mesh.scale.y = Math.max(rise, 0.001);
    });

    sky.lerpColors(white, blush, smoothstep(p, 0.04, 0.16));
    page.style.setProperty("--sky", `#${sky.getHexString()}`);
    follow(
      stage,
      camera.aspect < 1 ? PHONE : VIEWS,
      { p, dt },
      [0, lerp(-0.02, -0.1, smoothstep(p, 0.04, 0.16))]
    );
    camera.updateMatrixWorld();
    at.copy(tilt.position).project(camera);
  };
}

export function RollScene() {
  const ref = useStage(buildRoll);
  return (
    <div
      ref={ref}
      className="ds-canvas"
      role="img"
      aria-label="A 3D maroon token with a scalloped edge and the letters MT cut through it. As you scroll, it rolls along a path past the years 1988, 1990, 1991 and 2007."
    />
  );
}

/* ── A price as a pile of coins, one for every thousand rupees ── */

export const COIN_WORTH = 1000;
const PILE = 8;
const MOST = 40;

export function CoinPile({ rupees }: { rupees: number | null }) {
  const want = useRef(0);
  want.current = rupees
    ? clamp(Math.round(rupees / COIN_WORTH), 1, MOST)
    : 0;
  const ref = useStage(({ scene, camera, host, pointer, still }) => {
    daylight(scene, 6);
    const r = 0.78;
    const h = 0.2;
    const coins = new THREE.InstancedMesh(
      token(r, h, 8).rotateX(-Math.PI / 2),
      enamel(ROSE),
      MOST
    );
    coins.castShadow = coins.receiveShadow = true;
    coins.frustumCulled = false;
    scene.add(coins);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 40),
      new THREE.ShadowMaterial({ color: MAROON, opacity: 0.22 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const grown = new Float32Array(MOST);
    const o = new THREE.Object3D();
    let shown = 0;
    const eye = new THREE.Vector3();
    return ({ dt }) => {
      const gap = want.current - shown;
      shown += clamp(gap, -dt * 45, dt * 30);
      for (let i = 0; i < MOST; i++) {
        grown[i] = damp(grown[i], i < shown - 0.01 ? 1 : 0, 11, dt);
        const k = grown[i];
        const pile = Math.floor(i / PILE);
        const wobble = Math.sin(i * 12.9);
        o.position.set(
          pile * 1.72 + wobble * 0.035,
          h / 2 + (i % PILE) * (h + 0.004) + (1 - k) * 3.2,
          (pile % 2) * -0.5 + Math.cos(i * 7.7) * 0.035
        );
        o.rotation.set((1 - k) * 1.4, i, (1 - k) * wobble);
        o.scale.setScalar(k < 0.02 ? 0 : Math.min(1, k * 2.5));
        o.updateMatrix();
        coins.setMatrixAt(i, o.matrix);
      }
      coins.instanceMatrix.needsUpdate = true;
      // Frames the whole row of five piles, left edge fixed
      const wide = 9.9;
      const middle = wide / 2 - 1.25;
      const d =
        wide / 2 / Math.tan((camera.fov * Math.PI) / 360) / camera.aspect;
      eye.set(
        middle + (still ? 0 : pointer.x * 1.2),
        d * 0.34 + 0.9,
        d * 0.94
      );
      camera.position.lerp(
        eye,
        still || !host.dataset.placed ? 1 : 1 - Math.exp(-5 * dt)
      );
      host.dataset.placed = "1";
      camera.lookAt(middle, 0.8, 0);
    };
  });
  useEffect(() => {
    ref.current?.dispatchEvent(new Event("stage:redraw"));
  }, [ref, rupees]);
  return (
    <figure className="lg-pile">
      <div ref={ref} aria-hidden="true" />
      <figcaption>One coin is about Rs 1,000</figcaption>
    </figure>
  );
}

/* ── A coin spun on the counter that settles flat; point at it or click to spin it again ── */

export function SpinScene() {
  const ref = useStage(({ scene, camera, host, still }) => {
    daylight(scene, 5);
    const coin = new THREE.Mesh(token(1.5, 0.3), enamel(ROSE));
    coin.castShadow = coin.receiveShadow = true;
    coin.rotation.x = -Math.PI / 2;
    const lean = new THREE.Group();
    lean.add(coin);
    scene.add(lean);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.ShadowMaterial({ color: "#22020a", opacity: 0.5 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    let clock = still ? 99 : 0;
    let round = 0;
    host.addEventListener("click", () => {
      if (!still) clock = 0;
    });
    host.addEventListener("pointerenter", () => {
      if (!still && clock > 5) clock = 0;
    });
    const side = new THREE.Vector3();
    return ({ dt }) => {
      clock += dt;
      // Stands and spins first, then wobbles lower and faster like a real coin
      const angle =
        clock < 1.3
          ? 1.5
          : 1.5 * Math.max(0, 1 - (clock - 1.3) / 3.6) ** 1.6;
      if (angle > 0) round += dt * (clock < 1.3 ? 9 : 4 + 4 / (angle + 0.35));
      side.set(Math.cos(round), 0, Math.sin(round));
      lean.quaternion.setFromAxisAngle(side, angle);
      lean.position.y = Math.sin(angle) * 1.5 + Math.cos(angle) * 0.15;
      const far = camera.aspect < 1.1 ? 1.25 : 1;
      camera.position.set(0, 6.6 * far, 7.8 * far);
      camera.lookAt(0, 1, 0);
    };
  });
  return (
    <div
      ref={ref}
      className="ds-canvas lg-spin"
      role="img"
      aria-label="A rose coloured MT coin spinning until it lies flat."
    />
  );
}
