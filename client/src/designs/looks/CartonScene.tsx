import * as THREE from "three";
import { useStage, type Build } from "../stage";
import { partners } from "../parts";
import { stop } from "./layout";

/* Cartons: the name printed across a wall of cartons. Scrolling turns them, and
   the next year comes round. They lean out to the cursor; a click sends a wave. */

const PRINTS = [
  { lines: ["MUSLIM", "TRADERS"], wide: "MUSLIM TRADERS" },
  ...partners.map(e => ({ lines: [e.year], wide: e.year })),
];
// Board and ink of each print, as linear light
const board = ["#7a1230", "#dedbda", "#1c1819", "#dedbda", "#7a1230"];
const ink = ["#f6f4f3", "#7a1230", "#f6f4f3", "#1c1819", "#f6f4f3"];

const TILE = 128; // pixels of print on each carton

/** Every print as one layer of a texture: white where there is ink. */
function print(cols: number, rows: number, seen: number, menu: number) {
  const canvas = document.createElement("canvas");
  canvas.width = cols * TILE;
  canvas.height = rows * TILE;
  const pen = canvas.getContext("2d", { willReadFrequently: true })!;
  const { width: w, height: h } = canvas;
  const layer = w * h;
  const data = new Uint8Array(layer * PRINTS.length);
  pen.textAlign = "center";
  PRINTS.forEach(({ lines, wide }, n) => {
    pen.fillStyle = "#000";
    pen.fillRect(0, 0, w, h);
    pen.fillStyle = "#fff";
    const measure = (text: string) => {
      pen.font = "700 100px Cinzel, serif";
      const m = pen.measureText(text);
      return {
        w: m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
        h: m.actualBoundingBoxAscent,
        x: (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2,
      };
    };
    // One line or two, whichever prints larger
    const fit = (set: string[]) => {
      const m = set.map(measure);
      const gap = 1.32;
      const tall = m[0].h * (1 + (set.length - 1) * gap);
      return {
        set,
        m,
        gap,
        tall,
        k: Math.min(
          (seen * TILE * 0.9) / Math.max(...m.map(o => o.w)),
          (h * (0.88 - menu)) / tall
        ),
      };
    };
    const one = fit([wide]);
    const two = fit(lines);
    const best = two.k > one.k ? two : one;
    pen.font = `700 ${100 * best.k}px Cinzel, serif`;
    best.set.forEach((text, i) =>
      pen.fillText(
        text,
        w / 2 - best.m[i].x * best.k,
        (h * (1 + menu)) / 2 +
          best.k * (best.m[0].h * (1 + i * best.gap) - best.tall / 2)
      )
    );
    const px = pen.getImageData(0, 0, w, h).data;
    // Bottom row first, the way textures are read
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        data[n * layer + (h - 1 - y) * w + x] = px[(y * w + x) * 4];
  });
  const map = new THREE.DataArrayTexture(data, w, h, PRINTS.length);
  map.format = THREE.RedFormat;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.anisotropy = 4;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

/** A carton with soft edges; `side` says which of its four turning faces a corner is on. */
function carton() {
  const g = new THREE.BoxGeometry(1, 1, 1, 6, 6, 6);
  const at = g.attributes.position;
  const normal = g.attributes.normal;
  const side = new Float32Array(at.count);
  const v = new THREE.Vector3();
  const core = new THREE.Vector3();
  const r = 0.035;
  for (let i = 0; i < at.count; i++) {
    const [nx, ny, nz] = [normal.getX(i), normal.getY(i), normal.getZ(i)];
    side[i] = ny ? -1 : nz > 0 ? 0 : nx > 0 ? 1 : nz < 0 ? 2 : 3;
    // Pull the outer rings in to the rounded edge
    v.fromBufferAttribute(at, i);
    for (const a of ["x", "y", "z"] as const) {
      const s = Math.abs(v[a]);
      if (s > 0.3 && s < 0.4) v[a] = Math.sign(v[a]) * (0.5 - r);
      else if (s > 0.1 && s < 0.3) v[a] = Math.sign(v[a]) * 0.25;
    }
    core.copy(v).clampScalar(-0.5 + r, 0.5 - r);
    const out = v.clone().sub(core);
    if (out.lengthSq() > 1e-9) {
      out.normalize();
      v.copy(core).addScaledVector(out, r);
      normal.setXYZ(i, out.x, out.y, out.z);
    }
    at.setXYZ(i, v.x, v.y, v.z);
    // The print goes by where a point ended up, or the corners would swallow it
    const across = ny ? v.x : nz ? v.x * nz : -v.z * nx;
    g.attributes.uv.setXY(i, across + 0.5, (ny ? v.z : v.y) + 0.5);
  }
  g.setAttribute("side", new THREE.BufferAttribute(side, 1));
  return g;
}

const wall: Build = ({ scene, camera, renderer, host, pointer, still }) => {
  renderer.toneMapping = THREE.NoToneMapping;
  scene.environment = null; // two lights only, so the maroon stays the brand maroon
  scene.add(new THREE.HemisphereLight("#ffffff", "#5a5053", 1.9));
  const sun = new THREE.DirectionalLight("#fffaf5", 3.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  const uniforms = {
    prints: { value: null as THREE.DataArrayTexture | null },
    grid: { value: new THREE.Vector2(1, 1) },
    front: { value: 0 },
    shown: { value: new THREE.Vector4(0, 1, 2, 3) },
    boards: { value: board.map(c => new THREE.Color(c)) },
    inks: { value: ink.map(c => new THREE.Color(c)) },
  };
  const material = new THREE.MeshLambertMaterial();
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute float side, busy; attribute vec3 cell;
        uniform vec2 grid;
        varying float vSide, vTint, vBusy; varying vec2 vFace, vPrint;`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vSide = side; vBusy = busy; vTint = cell.z; vFace = uv; vPrint = (cell.xy + uv) / grid;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        precision highp sampler2DArray;
        uniform sampler2DArray prints; uniform vec4 shown;
        uniform vec3 boards[5]; uniform vec3 inks[5];
        varying float vSide, vTint, vBusy; varying vec2 vFace, vPrint; uniform float front;`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        int s = int(vSide + 0.5);
        float layer = vSide < -0.5 ? shown.x : s == 0 ? shown.x : s == 1 ? shown.y : s == 2 ? shown.z : shown.w;
        // Standing still, a carton's sides are plain board; the next print shows as it turns
        bool plain = vSide < -0.5 || (vBusy < 0.02 && abs(vSide - front) > 0.5);
        if (plain) layer = front < 0.5 ? shown.x : front < 1.5 ? shown.y : front < 2.5 ? shown.z : shown.w;
        int n = int(layer + 0.5);
        vec3 paper = boards[n] * (0.93 + 0.14 * vTint);
        // Tape down the middle and a seam under it
        float mid = abs(vFace.x - 0.5);
        float tape = smoothstep(0.118, 0.108, mid);
        float ends = vSide < -0.5 ? 1.0 : 1.0 - smoothstep(0.085, 0.095, min(vFace.y, 1.0 - vFace.y));
        paper = mix(paper, mix(paper, vec3(dot(paper, vec3(0.33)) > 0.3 ? 0.3 : 0.5), 0.22), tape * ends);
        float amount = plain ? 0.0 : texture(prints, vec3(vPrint, layer)).r;
        float rim = min(min(vFace.x, 1.0 - vFace.x), min(vFace.y, 1.0 - vFace.y));
        diffuseColor.rgb = mix(paper, inks[n] * (0.95 + 0.08 * vTint), amount) * mix(0.62, 1.0, smoothstep(0.0, 0.05, rim));`
      );
  };

  let mesh: THREE.InstancedMesh | undefined;
  let cols = 0;
  let rows = 0;
  let unit = 1; // carton size, with the wall 10 units high
  const HIGH = 10;
  let wide = 0;
  let low = 0; // how much of the screen's foot stays clear for the words
  let bulge = new Float32Array(0);
  let busy: THREE.InstancedBufferAttribute;
  const size = new THREE.Vector2();
  const geometry = carton();

  const build = () => {
    size.set(host.clientWidth, host.clientHeight);
    const hero = host.closest("[data-track]")!;
    const offer = hero.querySelector(".lk-offer")!.getBoundingClientRect();
    const clear = hero.getBoundingClientRect().top + size.y - offer.top;
    const notes = Array.from(
      hero.querySelectorAll<HTMLElement>(".lg-beat > div"),
      n => n.offsetHeight
    );
    low = (Math.max(clear, ...notes) + 24) / size.y;
    const view = HIGH / (1 - low);
    wide = (view * size.x) / size.y;
    // Few enough that each letter spans a couple of cartons
    rows = wide / HIGH > 1.1 ? 6 : 8;
    unit = HIGH / rows;
    cols = Math.ceil(wide / unit) + 2;
    cols += cols % 2;
    // The print fits what the screen shows, not the cartons cut off at its edges
    uniforms.grid.value.set(cols, rows);
    uniforms.prints.value?.dispose();
    uniforms.prints.value = print(
      cols,
      rows,
      wide / unit,
      64 / size.y / (1 - low)
    );
    mesh?.removeFromParent();
    mesh?.dispose();
    const own = geometry.clone();
    const cell = new Float32Array(cols * rows * 3);
    for (let i = 0; i < cols * rows; i++) {
      cell[i * 3] = i % cols;
      cell[i * 3 + 1] = Math.floor(i / cols);
      cell[i * 3 + 2] = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1;
    }
    own.setAttribute("cell", new THREE.InstancedBufferAttribute(cell, 3));
    busy = new THREE.InstancedBufferAttribute(new Float32Array(cols * rows), 1);
    busy.setUsage(THREE.DynamicDrawUsage);
    own.setAttribute("busy", busy);
    mesh = new THREE.InstancedMesh(own, material, cols * rows);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    bulge = new Float32Array(cols * rows);
    scene.add(mesh);
    sun.position.set(-wide * 0.8, HIGH * 1.7, 9);
    sun.target.position.set(0, HIGH / 2, 0);
    Object.assign(sun.shadow.camera, {
      left: -wide * 0.7,
      right: wide * 0.7,
      top: HIGH,
      bottom: -HIGH,
      far: 50,
    });
    sun.shadow.camera.updateProjectionMatrix();
    // The front of the wall fills the screen's width exactly
    camera.fov = 24;
    camera.updateProjectionMatrix();
  };

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 60),
    new THREE.MeshLambertMaterial({ color: "#1b1718" })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = 20;
  floor.receiveShadow = true;
  scene.add(floor);

  let alive = false;
  document.fonts
    .load("700 100px Cinzel")
    .catch(() => {})
    .then(() => {
      build();
      alive = true;
      host.dispatchEvent(new Event("stage:redraw"));
    });

  // A click sends a full turn out from that carton
  let wave = { x: 0, y: 0, at: -99 };
  let now = 0;
  if (!still)
    host.addEventListener("click", () => {
      wave = {
        x: (pointer.x * wide) / 2,
        y: ((pointer.y + 1) / 2 - low) * (HIGH / (1 - low)),
        at: now,
      };
    });

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const at = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const sway = new THREE.Vector2();
  let shown = 0;
  let resized = 0;
  return ({ t, dt, p }) => {
    if (!alive || !mesh) return;
    host.dataset.ready = "";
    now = t;
    if (host.clientWidth !== size.x || host.clientHeight !== size.y) {
      resized ||= t;
      if (still || t - resized > 0.15) {
        resized = 0;
        build();
      }
    }
    shown += dt;
    const place = stop(p, 8, 84);
    const near = Math.round(place);
    // Four sides, five prints: the side out of sight takes the print to come
    const s = uniforms.shown.value;
    for (let f = 0; f < 4; f++) {
      let n = f;
      while (n < near - 2) n += 4;
      if (n > 4) n -= 4;
      s.setComponent(f, n);
    }
    if (near >= 3) s.x = 4;
    uniforms.front.value = near % 4;
    const view = HIGH / (1 - low);
    const px = (pointer.x * wide) / 2;
    const py = ((pointer.y + 1) / 2 - low) * view;
    const ease = 1 - Math.exp(-9 * dt);
    for (let i = 0; i < cols * rows; i++) {
      const cx = i % cols;
      const cy = Math.floor(i / cols);
      const x = (cx - (cols - 1) / 2) * unit;
      const y = (cy + 0.5) * unit;
      // Cartons turn one after another, from the lower left
      const order = (cx / cols) * 0.62 + (1 - cy / rows) * 0.18;
      const whole = Math.floor(place);
      const part = place - whole;
      const k = THREE.MathUtils.smootherstep(
        part,
        order * 0.75,
        order * 0.75 + 0.4
      );
      let turn = whole + k;
      let lift = Math.sin(k * Math.PI);
      const since = now - wave.at - Math.hypot(x - wave.x, y - wave.y) * 0.075;
      if (since > 0 && since < 0.9) {
        const w = THREE.MathUtils.smootherstep(since / 0.9, 0, 1);
        turn -= w * 4;
        lift = Math.max(lift, Math.sin(w * Math.PI));
      }
      busy.setX(i, lift);
      const d = Math.hypot(x - px, y - py) / unit;
      const want = pointer.inside && !still ? Math.exp(-d * d * 0.22) : 0;
      bulge[i] += (want - bulge[i]) * ease;
      const b = bulge[i];
      // On arrival the wall is stacked row by row
      const loose = ((i * 7919) % 97) / 97 - 0.5; // no hand stacks them dead straight
      const land = still
        ? 1
        : THREE.MathUtils.clamp((shown - cy * 0.07 - cx * 0.012) / 0.6, 0, 1);
      const drop = (1 - land) ** 2 * 9;
      e.set(
        b * THREE.MathUtils.clamp((y - py) / unit, -1.5, 1.5) * -0.13,
        -turn * (Math.PI / 2) +
          b * THREE.MathUtils.clamp((x - px) / unit, -1.5, 1.5) * 0.13 +
          loose * 0.035,
        0
      );
      q.setFromEuler(e);
      at.set(x, y + drop, unit * (-0.5 + 0.24 * loose + b * 0.75 + lift * 0.9));
      const z = unit * (0.985 - 0.3 * lift);
      m.compose(at, q, scale.set(z, z, z));
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = busy.needsUpdate = true;

    sway.x += ((still ? 0 : pointer.x) - sway.x) * (1 - Math.exp(-3 * dt));
    sway.y += ((still ? 0 : pointer.y) - sway.y) * (1 - Math.exp(-3 * dt));
    const far = view / 2 / Math.tan((camera.fov * Math.PI) / 360);
    const midY = view / 2 - low * view;
    camera.position.set(
      -wide * 0.2 + sway.x * 2.4,
      midY + 1.8 + sway.y * 1.4,
      far
    );
    camera.lookAt(0, midY, 0);
  };
};

export default function CartonScene() {
  return (
    <div
      className="ds-canvas lk-click"
      ref={useStage(wall)}
      aria-hidden="true"
    />
  );
}
