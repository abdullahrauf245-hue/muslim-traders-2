import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { priceData, type PriceItem } from "@/data";
import { useStage, type Stage } from "./stage";

const COLS = 7;
const STEP = 1.32;
const TALL = 6.4;

interface Live {
  visible: PriceItem[];
  selected: PriceItem;
  onSelect: (item: PriceItem) => void;
}

function rateLabel(item: PriceItem) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const paint = () => {
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, 256, 256);
    g.fillStyle = item.category === "Velo" ? "#14213d" : "#fff6dc";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "800 78px Archivo, sans-serif";
    g.fillText(Math.trunc(item.rate).toLocaleString("en"), 128, 132, 226);
    map.needsUpdate = true;
  };
  paint();
  document.fonts.load("800 78px Archivo").then(paint);
  return map;
}

function build(stage: Stage, live: { current: Live }) {
  const { scene, camera, pointer, host, still } = stage;
  scene.environmentIntensity = 0.5;
  scene.add(new THREE.HemisphereLight("#fff8e0", "#d88a00", 0.8));
  const sun = new THREE.DirectionalLight("#fff3d6", 2.8);
  sun.position.set(-8, 15, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -11,
    right: 11,
    top: 11,
    bottom: -11,
    far: 40,
  });
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 4;
  scene.add(sun);

  const board = new THREE.Group();
  scene.add(board);
  const base = new THREE.Mesh(
    new RoundedBoxGeometry(COLS * STEP + 0.7, 0.5, 5 * STEP + 0.7, 4, 0.2),
    new THREE.MeshStandardMaterial({ color: "#fff1c9", roughness: 0.7 })
  );
  base.position.y = -0.25;
  base.receiveShadow = true;
  board.add(base);

  const shape = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const top = new THREE.PlaneGeometry(0.94, 0.94).rotateX(-Math.PI / 2);
  const blocks = priceData.map(item => {
    const color = new THREE.Color(
      item.category === "Velo" ? "#8fd0ec" : "#0b5a41"
    );
    const mesh = new THREE.Mesh(
      shape,
      new THREE.MeshStandardMaterial({ color, roughness: 0.5 })
    );
    mesh.castShadow = mesh.receiveShadow = true;
    const cap = new THREE.Mesh(
      top,
      new THREE.MeshStandardMaterial({
        map: rateLabel(item),
        transparent: true,
        roughness: 0.5,
      })
    );
    board.add(mesh, cap);
    return { item, mesh, cap, color, h: 0.01, x: 0, z: 0, placed: false };
  });
  const red = new THREE.Color("#e5341d");

  let turn = -0.5;
  let shown = -0.9;
  let grab: { x: number; turn: number; moved: boolean } | null = null;
  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const pick = () => {
    ray.setFromCamera(mouse.set(pointer.x, pointer.y), camera);
    const hit = ray.intersectObjects(
      blocks.filter(b => b.mesh.visible).map(b => b.mesh)
    )[0];
    return blocks.find(b => b.mesh === hit?.object)?.item;
  };
  host.addEventListener("pointerdown", e => {
    grab = { x: e.clientX, turn, moved: false };
    host.setPointerCapture(e.pointerId);
  });
  host.addEventListener("pointermove", e => {
    if (!grab) return;
    const dx = e.clientX - grab.x;
    if (Math.abs(dx) > 5) grab.moved = true;
    if (grab.moved) turn = grab.turn + dx * 0.008;
  });
  const drop = () => {
    if (grab && !grab.moved) {
      const item = pick();
      if (item) live.current.onSelect(item);
    }
    grab = null;
  };
  host.addEventListener("pointerup", drop);
  host.addEventListener("pointercancel", () => (grab = null));

  return ({ dt }: { dt: number }) => {
    const { visible, selected } = live.current;
    // Tallest at the back; heights are to scale against the highest rate shown
    const order = [...visible].sort((a, b) => b.rate - a.rate);
    const max = order[0]?.rate ?? 1;
    const rows = Math.ceil(order.length / COLS);
    for (const b of blocks) {
      const i = order.indexOf(b.item);
      const on = i >= 0;
      if (on) {
        const row = Math.floor(i / COLS);
        const inRow = Math.min(COLS, order.length - row * COLS);
        const x = ((i % COLS) - (inRow - 1) / 2) * STEP;
        const z = (row - (rows - 1) / 2) * STEP;
        const rate = b.placed ? 7 : Infinity;
        b.x = rate === Infinity ? x : THREE.MathUtils.damp(b.x, x, rate, dt);
        b.z = rate === Infinity ? z : THREE.MathUtils.damp(b.z, z, rate, dt);
        b.placed = true;
      }
      b.h = THREE.MathUtils.damp(
        b.h,
        on ? (b.item.rate / max) * TALL : 0,
        5,
        dt
      );
      b.mesh.visible = b.cap.visible = on || b.h > 0.02;
      if (!b.mesh.visible) b.placed = false;
      b.mesh.position.set(b.x, 0, b.z);
      b.mesh.scale.y = Math.max(b.h, 0.001);
      b.cap.position.set(b.x, b.h + 0.012, b.z);
      const m = b.mesh.material as THREE.MeshStandardMaterial;
      m.color.lerp(
        b.item === selected ? red : b.color,
        still ? 1 : Math.min(1, dt * 12)
      );
    }

    shown = THREE.MathUtils.damp(shown, turn, 7, dt);
    board.rotation.y = shown;
    const back = Math.max(1.06, 1.28 / camera.aspect);
    camera.position.set(0, 15.5 * back, 19 * back);
    camera.lookAt(0, 1.35, 0);
    host.style.cursor = grab?.moved
      ? "grabbing"
      : pointer.inside && pick()
        ? "pointer"
        : "grab";
  };
}

export default function RatesScene(props: Live) {
  const live = useRef(props);
  const ref = useStage(stage => build(stage, live));
  useEffect(() => {
    live.current = props;
    ref.current?.dispatchEvent(new Event("stage:redraw"));
  });
  return (
    <div
      ref={ref}
      className="ds-canvas rates-canvas"
      role="img"
      aria-label="A 3D chart of the price list. Each block is one product and its height is the rate in rupees."
    />
  );
}
