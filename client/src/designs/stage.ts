import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export interface Stage {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  host: HTMLElement;
  /** Pointer over the host, -1..1 on both axes; `inside` is false when it leaves. */
  pointer: { x: number; y: number; inside: boolean };
  /** Reduced motion: frames are drawn only on scroll, resize and input. */
  still: boolean;
}

export interface Tick {
  t: number;
  dt: number;
  /** Scroll progress 0..1 through the closest [data-track] ancestor. */
  p: number;
}

/** The frame function may return false when nothing moved, so nothing is drawn. */
export type Build = (stage: Stage) => (tick: Tick) => void | boolean;

function mount(host: HTMLElement, build: Build) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance", // laptops with two GPUs use the fast one
    });
  } catch {
    return; // No WebGL: the page still reads, only the scene is missing.
  }
  let ratio = Math.min(devicePixelRatio, 1.5);
  renderer.setPixelRatio(ratio);
  // Reading back shader logs stalls the page, so only do it while developing
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  pmrem.dispose();

  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const camera = new THREE.PerspectiveCamera(28, 1, 0.5, 200);
  const pointer = { x: 0, y: 0, inside: false };
  const track = host.closest<HTMLElement>("[data-track]");

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  const frame = build({ scene, camera, renderer, host, pointer, still });

  const progress = () => {
    if (!track) return 0;
    const r = track.getBoundingClientRect();
    return THREE.MathUtils.clamp(-r.top / (r.height - innerHeight), 0, 1);
  };

  let p = progress();
  let t = 0;
  let last = performance.now();
  let raf = 0;
  let visible = true;
  let ready = false;
  const draw = (now: number, force = true) => {
    const dt = still ? 10 : Math.min((now - last) / 1000, 0.1);
    last = now;
    t += dt;
    p = still ? progress() : THREE.MathUtils.damp(p, progress(), 6, dt);
    if (frame({ t, dt, p }) !== false || force) renderer.render(scene, camera);
  };
  let force = true;
  let slow = 0;
  const loop = (now: number) => {
    // Draws fewer pixels if this machine keeps missing frames
    const gap = now - last;
    if (gap < 100) slow = Math.max(0, slow + (gap > 21 ? 2 : -1));
    if (slow > 40 && ratio > 1) {
      slow = 0;
      ratio = Math.max(1, ratio * 0.82);
      renderer.setPixelRatio(ratio);
      force = true;
    }
    draw(now, force);
    force = false;
    raf = requestAnimationFrame(loop);
  };
  const redraw = () => still && ready && draw(performance.now());

  const play = () => {
    cancelAnimationFrame(raf);
    if (visible && ready && !still) {
      last = performance.now();
      force = true;
      raf = requestAnimationFrame(loop);
    }
  };
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    play();
  });
  io.observe(host);
  const ro = new ResizeObserver(() => {
    resize();
    if (ready) draw(performance.now());
  });
  ro.observe(host);

  // Shaders compile in the background, so the page never freezes for them
  let gone = false;
  renderer.compileAsync(scene, camera).then(() => {
    if (gone) return;
    ready = true;
    draw(performance.now());
    play();
  });

  const move = (e: PointerEvent) => {
    const r = host.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
    pointer.inside = true;
    redraw();
  };
  const leave = () => {
    pointer.inside = false;
    redraw();
  };
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerdown", move);
  host.addEventListener("pointerleave", leave);
  host.addEventListener("stage:redraw", redraw);
  addEventListener("scroll", redraw, { passive: true });

  return () => {
    gone = true;
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerdown", move);
    host.removeEventListener("pointerleave", leave);
    host.removeEventListener("stage:redraw", redraw);
    removeEventListener("scroll", redraw);
    scene.traverse(o => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat()) {
        m.map?.dispose();
        m.dispose();
      }
    });
    env.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}

/** Returns a check that is true while any of its numbers is still changing. */
export function motion() {
  let before: number[] = [];
  return (...now: number[]) => {
    const moved = now.some((v, i) => !(Math.abs(v - before[i]) < 1e-4));
    if (moved) before = now;
    return moved;
  };
}

/** Mounts a three.js scene in the returned ref and cleans it up on unmount. */
export function useStage(build: Build) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = ref.current!;
    let stop: (() => void) | undefined;
    const start = () => {
      near.disconnect();
      clearTimeout(wait);
      stop ??= mount(host, build);
    };
    // The scene on screen starts at once; the others once the page has settled,
    // or sooner if the visitor scrolls to them.
    const near = new IntersectionObserver(
      ([e]) => e.isIntersecting && start(),
      { rootMargin: "50% 0px" }
    );
    near.observe(host);
    const wait = setTimeout(
      start,
      4000 + host.getBoundingClientRect().top / 8
    );
    return () => {
      near.disconnect();
      clearTimeout(wait);
      stop?.();
    };
    // The scene is built once; live values reach it through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return ref;
}

/** Collects static coloured shapes and draws them all in one call. */
export class Batch {
  private parts: THREE.BufferGeometry[] = [];

  add(
    geometry: THREE.BufferGeometry,
    color: string,
    at: [number, number, number],
    rot: [number, number, number] = [0, 0, 0],
    parent?: THREE.Matrix4
  ) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    g.deleteAttribute("uv");
    const m = new THREE.Matrix4()
      .makeRotationFromEuler(new THREE.Euler(...rot))
      .setPosition(...at);
    if (parent) m.premultiply(parent);
    g.applyMatrix4(m);
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    this.parts.push(g);
    return this;
  }

  mesh(roughness = 0.85) {
    const mesh = new THREE.Mesh(
      mergeGeometries(this.parts),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness })
    );
    this.parts.forEach(g => g.dispose());
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

export interface View {
  p: number;
  eye: [number, number, number];
  look: [number, number, number];
  /** How far the subject sits from the middle of the frame, as a share of it. */
  shift: [number, number];
}

const a = new THREE.Vector3();
const b = new THREE.Vector3();

/** Moves the camera between views as `p` goes 0..1, pulling back on narrow screens. */
export function follow(
  { camera, host, pointer, still }: Stage,
  views: View[],
  { p, dt }: Pick<Tick, "p" | "dt">,
  phoneShift: [number, number]
) {
  let i = views.findIndex(v => v.p > p);
  if (i < 0) i = views.length - 1;
  const from = views[Math.max(i - 1, 0)];
  const to = views[i];
  const k = THREE.MathUtils.smootherstep(p, from.p, to.p);
  const eye = a.fromArray(from.eye).lerp(b.fromArray(to.eye), k).clone();
  const look = a.fromArray(from.look).lerp(b.fromArray(to.look), k).clone();
  const narrow = camera.aspect < 1;
  // shortcut: one pull-back factor for every view, tune per view if a phone crop looks off
  if (camera.aspect < 1.5)
    eye
      .sub(look)
      .multiplyScalar(narrow ? 1.75 : 1.25)
      .add(look);
  camera.position.lerp(
    a
      .copy(eye)
      .add(b.set(still ? 0 : pointer.x * 0.8, still ? 0 : pointer.y * 0.4, 0)),
    still || !camera.userData.placed ? 1 : 1 - Math.exp(-7 * dt)
  );
  camera.userData.placed = true;
  camera.lookAt(look);
  const [sx, sy] = narrow
    ? phoneShift
    : from.shift.map((s, n) => s + (to.shift[n] - s) * k);
  const { clientWidth: w, clientHeight: h } = host;
  camera.setViewOffset(w, h, -sx * w, sy * h, w, h);
}
