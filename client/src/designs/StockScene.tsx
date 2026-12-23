import { useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { timelineData } from "@/data";
import { Batch, follow, useStage, type Stage, type View } from "./stage";

const W = 1.2;
const H = 0.86;
const D = 1;
const GAP = 4.6;
const FONT = '"Big Shoulders Stencil"';

const stackX = (i: number) => (i - (timelineData.length - 1) / 2) * GAP;

export const VIEWS: View[] = [
  { p: 0, eye: [-3, 4.6, 26], look: [0, 1.9, 0], shift: [0, -0.2] },
  ...timelineData.map(
    (_, i): View => ({
      p: 0.24 + i * 0.24,
      eye: [stackX(i) + 3, 3.6, 12.6],
      look: [stackX(i), 2.35, 0],
      shift: [0.2, 0],
    })
  ),
];

function label(year: number, name: string) {
  const c = document.createElement("canvas");
  [c.width, c.height] = [384, 272];
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const paint = () => {
    const g = c.getContext("2d")!;
    g.fillStyle = "#c48d4e";
    g.fillRect(0, 0, 384, 272);
    g.fillStyle = "#d9b27a";
    g.fillRect(0, 118, 384, 34); // packing tape
    g.fillStyle = "#2a1a0c";
    g.textAlign = "center";
    g.font = `800 132px ${FONT}, sans-serif`;
    g.fillText(String(year), 192, 128);
    g.font = `700 40px ${FONT}, sans-serif`;
    g.fillText(name.toUpperCase(), 192, 218, 340);
    map.needsUpdate = true;
  };
  paint();
  document.fonts.load(`800 132px ${FONT}`).then(paint);
  return map;
}

interface Carton {
  mesh: THREE.Mesh;
  y: number;
  delay: number;
  year: number;
  pull: number;
}

function buildRoom(scene: THREE.Scene) {
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 50),
    new THREE.MeshStandardMaterial({
      color: "#31473f",
      roughness: 0.42,
      metalness: 0.1,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const room = new Batch();
  // Corrugated back wall with steel posts
  for (let i = 0; i < 90; i++)
    room.add(new THREE.CylinderGeometry(0.26, 0.26, 12, 8), "#1f4a40", [
      -22.5 + i * 0.5,
      6,
      -5,
    ]);
  for (let i = 0; i < 9; i++)
    room.add(new THREE.BoxGeometry(0.3, 12, 0.4), "#17382f", [
      -18.4 + i * GAP,
      6,
      -4.5,
    ]);
  // Yellow lane line in front of the pallets
  room.add(new THREE.BoxGeometry(60, 0.01, 0.14), "#f0b13c", [0, 0.01, 2.3]);
  timelineData.forEach((_, i) => {
    const x = stackX(i);
    for (const z of [-0.95, -0.32, 0.32, 0.95])
      room.add(new THREE.BoxGeometry(2.7, 0.07, 0.42), "#a67c48", [x, 0.22, z]);
    for (const px of [-1.2, 0, 1.2])
      room.add(new THREE.BoxGeometry(0.16, 0.18, 2.3), "#7f5c32", [
        x + px,
        0.09,
        0,
      ]);
  });
  scene.add(room.mesh(0.6));
}

function build(stage: Stage, tag: { current: HTMLElement | null }) {
  const { scene, camera, pointer, host, still } = stage;
  scene.background = new THREE.Color("#0d1f1a");
  scene.fog = new THREE.Fog("#0d1f1a", 22, 46);
  scene.environmentIntensity = 0.22;
  buildRoom(scene);

  const key = new THREE.DirectionalLight("#ffd9a0", 1.5);
  key.position.set(-7, 13, 11);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, {
    left: -13,
    right: 13,
    top: 10,
    bottom: -8,
    far: 40,
  });
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 4;
  scene.add(key);

  const side = new THREE.MeshStandardMaterial({
    color: "#c48d4e",
    roughness: 0.8,
  });
  const shape = new RoundedBoxGeometry(W, H, D, 2, 0.03);
  const face = new THREE.PlaneGeometry(W - 0.05, H - 0.05);
  const cartons: Carton[] = [];

  timelineData.forEach((entry, s) => {
    const x = stackX(s);
    const lamp = new THREE.SpotLight("#ffbf6b", 130, 14, 0.62, 0.7, 1.8);
    lamp.position.set(x, 6.8, 1.6);
    lamp.target.position.set(x, 0, 0.2);
    scene.add(lamp, lamp.target);

    const start = Number(entry.year);
    const end = Number(entry.endYear) || new Date().getFullYear();
    const name = entry.business.replace(/ Industries| \(PTC\)| Company/g, "");
    // One carton per year of the partnership, four to a layer
    for (let n = 0; n < end - start; n++) {
      const mesh = new THREE.Mesh(shape, side);
      mesh.castShadow = mesh.receiveShadow = true;
      const front = new THREE.Mesh(
        face,
        new THREE.MeshStandardMaterial({
          map: label(start + n, name),
          roughness: 0.8,
        })
      );
      front.position.z = D / 2 + 0.002;
      mesh.add(front);
      const wobble = Math.sin(start + n * 7.3);
      mesh.position.x = x + (n % 2 ? 0.62 : -0.62) + wobble * 0.025;
      mesh.position.z = n % 4 < 2 ? 0.53 : -0.53;
      mesh.rotation.y = wobble * 0.035;
      scene.add(mesh);
      cartons.push({
        mesh,
        y: 0.26 + H / 2 + Math.floor(n / 4) * (H + 0.005),
        delay: 0.2 + n * 0.055 + s * 0.12,
        year: start + n,
        pull: 0,
      });
    }
  });

  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const at = new THREE.Vector3();

  return ({ t, dt, p }: { t: number; dt: number; p: number }) => {
    follow(stage, VIEWS, { p, dt }, [0, -0.14]);
    camera.updateMatrixWorld();

    let over: Carton | undefined;
    if (pointer.inside) {
      ray.setFromCamera(mouse.set(pointer.x, pointer.y), camera);
      const hit = ray.intersectObjects(
        cartons.map(c => c.mesh),
        false
      )[0];
      over = cartons.find(c => c.mesh === hit?.object);
    }
    for (const c of cartons) {
      const k = still ? 1 : THREE.MathUtils.clamp((t - c.delay) / 0.55, 0, 1);
      // Fall, then one small settle
      const fall =
        k < 0.72
          ? 1 - (k / 0.72) ** 2
          : 0.03 * Math.sin(((k - 0.72) / 0.28) * Math.PI);
      c.mesh.visible = k > 0;
      c.pull = THREE.MathUtils.damp(c.pull, c === over ? 1 : 0, 10, dt);
      c.mesh.position.y = c.y + fall * 3;
      c.mesh.position.z =
        Math.sign(c.mesh.position.z) * 0.53 +
        (c.mesh.position.z > 0 ? c.pull * 0.45 : 0);
    }

    const el = tag.current;
    if (!el) return;
    el.hidden = !over;
    if (over) {
      over.mesh
        .getWorldPosition(at)
        .setY(at.y + H * 0.65)
        .project(camera);
      el.style.left = `${((at.x + 1) / 2) * host.clientWidth}px`;
      el.style.top = `${((1 - at.y) / 2) * host.clientHeight}px`;
      const year = over.year;
      const partners = timelineData.filter(
        e => year >= +e.year && year < (Number(e.endYear) || Infinity)
      );
      el.textContent = `In ${year} we distributed for ${new Intl.ListFormat("en").format(partners.map(e => e.business))}`;
    }
  };
}

export default function StockScene() {
  const tag = useRef<HTMLDivElement>(null);
  const ref = useStage(stage => build(stage, tag));
  return (
    <>
      <div
        ref={ref}
        className="ds-canvas"
        role="img"
        aria-label="A 3D warehouse with four pallets of cartons, one pallet for each company and one carton for each year of the partnership."
      />
      <div ref={tag} className="stock-tag" hidden />
    </>
  );
}
