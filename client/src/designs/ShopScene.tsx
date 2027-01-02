import * as THREE from "three";
import { lettering, token } from "./lettering";
import { Batch, useStage, type Build } from "./stage";
import { partners } from "./parts";

/* Shop: a closed shop in Chakwal after dark, the name lit above its shutter.
   Scrolling rolls the shutter up, walks in, and passes the shelves year by year.
   The MT coin leads the way: in off the street, then along the counter. */

const HALF = 3.6; // half the shop's width
const TOP = 3.35; // where the shutter ends and the sign begins
const BAY = 5.4; // one stretch of shelving
const BACK = -9;

/**
 * Which stop the scroll is at: 0 for the name, 1 to 4 for the partners, and in
 * between while moving on. The spans match the notes' fades in shop.css.
 */
function stop(p: number, from = 15, to = 70) {
  const s = p * 520; // the track scrolls 4 notes of 130svh
  let at = 0;
  for (let k = 0; k < 4; k++)
    at += THREE.MathUtils.smootherstep(s, 130 * k + from, 130 * k + to);
  return at;
}

/** Ribbed steel, hung from its top edge at y = 0. */
function shutter() {
  const slat = 0.17;
  const n = Math.round(TOP / slat) + 1;
  const g = new THREE.PlaneGeometry(HALF * 2, n * slat, 1, n * 8);
  const at = g.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const k = (((at.getY(i) / slat) % 1) + 1) % 1;
    at.setZ(i, 0.05 * Math.sin(Math.PI * k) ** 0.7);
  }
  g.translate(0, (n * slat) / 2, 0);
  g.computeVertexNormals();
  return g;
}

const NAMES = partners.flatMap(e => e.brands);
const ROWS = Math.ceil(NAMES.length / 4);

/** Every brand name in white on black, four to a row, for the boxes to pick from. */
function nameSheet(host: HTMLElement) {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = ROWS * 256;
  const pen = c.getContext("2d")!;
  const map = new THREE.CanvasTexture(c);
  map.anisotropy = 8;
  const draw = () => {
    pen.fillStyle = "#000";
    pen.fillRect(0, 0, c.width, c.height);
    pen.fillStyle = "#fff";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    NAMES.forEach((name, i) => {
      const at = name.lastIndexOf(" ");
      const lines = at < 0 ? [name] : [name.slice(0, at), name.slice(at + 1)];
      pen.font = "700 100px Cinzel, serif";
      const wide = Math.max(...lines.map(l => pen.measureText(l).width));
      const size = Math.min((100 * 480) / wide, lines.length > 1 ? 116 : 190);
      pen.font = `700 ${size}px Cinzel, serif`;
      lines.forEach((l, k) =>
        pen.fillText(
          l,
          (i % 4) * 512 + 256,
          Math.floor(i / 4) * 256 + 134 + (k - (lines.length - 1) / 2) * size
        )
      );
    });
    map.needsUpdate = true;
  };
  draw();
  // The page's lettering can arrive after the shop does
  document.fonts.load("700 100px Cinzel").then(
    () => {
      draw();
      host.dispatchEvent(new Event("stage:redraw"));
    },
    () => {}
  );
  return map;
}

/** Cartons packed along the shelves, each bay with its own partner's brands. */
function stock(host: HTMLElement) {
  const seed = (i: number) => Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1;
  const colors = ["#430818", "#a9a5a3", "#1a1516", "#a9a5a3", "#520a1d"];
  const items: {
    at: [number, number, number];
    size: [number, number, number];
    c: string;
    /** Which name, and how much of the front it covers */
    label: [number, number, number];
  }[] = [];
  let i = 0;
  for (let bay = -1; bay <= partners.length; bay++) {
    const { brands } =
      partners[THREE.MathUtils.clamp(bay, 0, partners.length - 1)];
    let next = 0;
    for (let row = 0; row < 4; row++) {
      // Runs of one brand, sized to fill the shelf from post to post
      const room = BAY - 0.2;
      const runs: { w: number; n: number }[] = [];
      for (let used = 0; used < room - 0.6; ) {
        const w = 0.78 + seed(++i) * 0.34;
        const n = seed(i + 50) > 0.55 ? 2 : 1;
        runs.push({ w, n });
        used += w * n;
      }
      const fit = room / runs.reduce((sum, r) => sum + r.w * r.n, 0);
      let x = bay * BAY - room / 2;
      for (const r of runs) {
        const w = r.w * fit;
        const c = colors[++i % colors.length];
        const name = NAMES.indexOf(brands[next++ % brands.length]);
        const high = seed(i + 20) > 0.5 ? 2 : 1;
        const h = (0.6 + seed(i + 9) * 0.13) / high;
        for (let k = 0; k < r.n; k++, x += w)
          for (let up = 0; up < high; up++) {
            const wide = Math.min(w * 0.86, h * 0.84 * 2);
            items.push({
              at: [
                x + w / 2,
                0.42 + row * 0.86 + up * h,
                BACK + 0.5 + (seed(i * 31 + k + up * 7) - 0.5) * 0.05,
              ],
              size: [w * 0.96, h * 0.98, 0.55],
              c,
              label: [name, wide / w, wide / 2 / h],
            });
          }
      }
    }
  }
  const g = new THREE.BoxGeometry(1, 1, 1);
  g.translate(0, 0.5, 0);
  g.setAttribute(
    "aLabel",
    new THREE.InstancedBufferAttribute(
      new Float32Array(items.flatMap(o => o.label)),
      3
    )
  );
  const material = new THREE.MeshStandardMaterial({ roughness: 0.95 });
  const names = { value: nameSheet(host) };
  material.addEventListener("dispose", () => names.value.dispose());
  material.onBeforeCompile = s => {
    s.uniforms.names = names;
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        attribute vec3 aLabel;
        varying vec2 vFace; varying float vFront; varying vec3 vLabel;`
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvFace = uv; vFront = normal.z; vLabel = aLabel;"
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform sampler2D names;
        varying vec2 vFace; varying float vFront; varying vec3 vLabel;`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float lum = dot(diffuseColor.rgb, vec3(0.33));
        vec3 ink = lum > 0.3 ? vec3(0.045, 0.001, 0.006) : vec3(0.72);
        vec2 at = (vFace - 0.5) / vLabel.yz + 0.5;
        float cell = floor(vLabel.x + 0.5);
        vec2 sheet = (vec2(mod(cell, 4.0), ${ROWS}.0 - 1.0 - floor(cell / 4.0)) + at) / vec2(4.0, ${ROWS}.0);
        vec2 within = step(vec2(0.0), at) * step(at, vec2(1.0));
        float name = texture2D(names, sheet).r * within.x * within.y * step(0.5, vFront);
        float edge = min(min(vFace.x, 1.0 - vFace.x), min(vFace.y, 1.0 - vFace.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, ink, name) * mix(0.55, 1.0, smoothstep(0.0, 0.03, edge));`
      );
  };
  const mesh = new THREE.InstancedMesh(g, material, items.length);
  const m = new THREE.Matrix4();
  const color = new THREE.Color();
  items.forEach((o, n) => {
    m.makeScale(...o.size).setPosition(...o.at);
    mesh.setMatrixAt(n, m);
    mesh.setColorAt(n, color.set(o.c));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

/** Fine speckle and stains for plaster and paving. */
function grit(light: number, spread: number, repeat: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const pen = c.getContext("2d")!;
  pen.fillStyle = `rgb(${light},${light},${light})`;
  pen.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i++) {
    const v = light + (Math.random() - 0.5) * spread;
    const r = i < 200 ? 20 + Math.random() * 60 : Math.random() * 2.2;
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    pen.globalAlpha = i < 200 ? 0.06 : 0.5;
    pen.fillStyle = `rgb(${v},${v * 0.985},${v * 0.98})`;
    for (const [dx, dy] of [
      [0, 0],
      [512, 0],
      [0, 512],
      [-512, 0],
      [0, -512],
    ]) {
      pen.beginPath();
      pen.arc(x + dx, y + dy, r, 0, 7);
      pen.fill();
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeat, repeat);
  map.anisotropy = 4;
  return map;
}

const shop: Build = ({ scene, camera, renderer, host, pointer, still }) => {
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  scene.environmentIntensity = 0.05;
  scene.fog = new THREE.Fog("#0b090a", 14, 46);
  scene.background = new THREE.Color("#0b090a");
  const box = (w: number, h: number, d: number) =>
    new THREE.BoxGeometry(w, h, d);

  /* The street front */
  const plaster = new THREE.MeshStandardMaterial({
    map: grit(74, 60, 1),
    roughness: 0.95,
  });
  // Two sides and the part above, around the doorway
  for (const [w, h, x, y] of [
    [36, 14, -HALF - 18, 7],
    [36, 14, HALF + 18, 7],
    [HALF * 2, 14 - TOP, 0, (14 + TOP) / 2],
  ]) {
    const g = box(w, h, 0.45);
    const { uv, position } = g.attributes;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (position.getX(i) + x) / 5, (position.getY(i) + y) / 5);
    const wall = new THREE.Mesh(g, plaster);
    wall.position.set(x, y, -0.23);
    wall.castShadow = wall.receiveShadow = true;
    scene.add(wall);
  }

  const paving = grit(118, 70, 1);
  const street = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 40),
    new THREE.MeshStandardMaterial({ map: paving, roughness: 0.5 })
  );
  paving.repeat.set(16, 8);
  street.rotation.x = -Math.PI / 2;
  street.position.z = 19.5;
  street.receiveShadow = true;
  scene.add(street);

  const trim = new Batch();
  // Steps, guide rails, sign box and its frame
  trim.add(box(HALF * 2 + 1.2, 0.16, 0.9), "#55504f", [0, 0.08, 0.3]);
  for (const s of [-1, 1]) {
    trim.add(box(0.14, TOP, 0.16), "#8d8887", [
      s * (HALF + 0.02),
      TOP / 2,
      0.02,
    ]);
    trim.add(box(0.5, TOP + 2.6, 0.22), "#241f20", [
      s * (HALF + 0.36),
      (TOP + 2.6) / 2,
      0.08,
    ]);
  }
  trim.add(box(HALF * 2 + 1.5, 2.36, 0.34), "#5c0c23", [0, TOP + 1.36, 0.16]);
  for (const y of [0.12, 2.6])
    trim.add(box(HALF * 2 + 1.66, 0.12, 0.46), "#cfcac8", [0, TOP + y, 0.18]);
  // Lamps on arms over the sign
  const lamps = [-2.2, 0, 2.2];
  const arm = new THREE.TorusGeometry(0.42, 0.025, 8, 20, Math.PI * 0.75);
  const shade = new THREE.CylinderGeometry(0.06, 0.27, 0.26, 24, 1, true);
  for (const x of lamps) {
    trim.add(arm, "#2a2526", [x, TOP + 2.95, 0.42], [0, -Math.PI / 2, 0]);
    trim.add(shade, "#2a2526", [x, TOP + 3.12, 0.9], [-0.32, 0, 0]);
  }
  const trims = trim.mesh(0.55);
  (trims.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  scene.add(trims);
  const bulbs = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.1, 16, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.2, 3.2) }),
    lamps.length
  );
  lamps.forEach((x, i) =>
    bulbs.setMatrixAt(
      i,
      new THREE.Matrix4().makeTranslation(x, TOP + 3.05, 0.93)
    )
  );
  bulbs.frustumCulled = false;
  scene.add(bulbs);

  /* The name, standing off the sign */
  const paint = new THREE.MeshStandardMaterial({
    color: "#f1eeec",
    roughness: 0.35,
  });
  const name = new THREE.Group();
  const words = ["MUSLIM", "TRADERS"].map(w => {
    const g = lettering(w, 1, 0.16);
    g.computeBoundingBox();
    const mesh = new THREE.Mesh(g, paint);
    mesh.castShadow = mesh.receiveShadow = true;
    name.add(mesh);
    return { mesh, w: g.boundingBox!.max.x - g.boundingBox!.min.x };
  });
  name.position.z = 0.42;
  scene.add(name);

  /* The shutter */
  const cover = new THREE.Plane(new THREE.Vector3(0, -1, 0), TOP);
  const steel = new THREE.MeshStandardMaterial({
    color: "#7a1230",
    roughness: 0.42,
    metalness: 0.25,
    side: THREE.DoubleSide,
    clippingPlanes: [cover],
    clipShadows: true,
  });
  const roll = new THREE.Group();
  const slats = new THREE.Mesh(shutter(), steel);
  slats.castShadow = slats.receiveShadow = true;
  const bar = new THREE.Mesh(
    box(HALF * 2, 0.13, 0.1),
    new THREE.MeshStandardMaterial({
      color: "#b9b4b2",
      roughness: 0.4,
      metalness: 0.5,
      clippingPlanes: [cover],
    })
  );
  bar.position.set(0, 0.06, 0.05);
  bar.castShadow = true;
  roll.add(slats, bar);
  roll.position.z = -0.16;
  scene.add(roll);

  /* Inside */
  const long = BAY * partners.length;
  const mid = (long - BAY) / 2;
  const room = new Batch();
  room.add(box(long + 16, 0.1, 10), "#4a4342", [mid, -0.06, -5]);
  room.add(box(long + 16, 9, 0.2), "#1e080e", [mid, 4.5, BACK - 0.1]);
  room.add(box(long + 16, 0.2, 9), "#1d1819", [mid, 5.9, -5]);
  for (let i = -1; i <= partners.length + 1; i++)
    room.add(box(0.12, 4, 0.8), "#2b2223", [i * BAY - BAY / 2, 2, BACK + 0.45]);
  for (let row = 0; row < 5; row++)
    room.add(box(long + BAY * 2, 0.07, 0.8), "#3a2f30", [
      mid,
      0.38 + row * 0.86,
      BACK + 0.45,
    ]);
  scene.add(room.mesh(0.75), stock(host));

  partners.forEach((e, i) => {
    const mesh = new THREE.Mesh(lettering(e.year, 1.25, 0.22), paint);
    mesh.position.set(i * BAY, 3.9, BACK + 0.55);
    mesh.castShadow = true;
    scene.add(mesh);
  });

  /* The counter: its dark front is where the notes are read */
  const counter = new THREE.Group();
  const face = new THREE.Mesh(
    box(60, 6, 0.1),
    new THREE.MeshBasicMaterial({ color: "#0b090a", fog: false })
  );
  face.position.set(0, -3, 0.13);
  const top = new THREE.Mesh(
    box(60, 0.05, 0.1),
    new THREE.MeshStandardMaterial({ color: "#8b8583", roughness: 1 })
  );
  top.position.z = 0.12;
  top.receiveShadow = true;
  counter.add(face, top);
  scene.add(counter);

  /* The coin */
  const coin = new THREE.Mesh(
    token(1, 0.3, 10),
    new THREE.MeshStandardMaterial({
      color: "#f1eeec",
      roughness: 0.45,
      emissive: "#f1eeec",
    })
  );
  coin.castShadow = true;
  coin.rotation.order = "YXZ"; // roll first, then face where it is going
  const glow = new THREE.PointLight("#fff0e0", 0, 7, 1.4);
  scene.add(coin, glow);
  let spin = 0; // turns still to come from clicks
  if (!still) host.addEventListener("click", () => (spin += 2));

  /* Light: moon on the street, lamps on the sign, and the shop spilling out */
  scene.add(new THREE.HemisphereLight("#8d93ad", "#1d1412", 0.35));
  const wash = lamps.map(x => {
    const l = new THREE.SpotLight("#ffdfb8", 26, 7, 0.95, 0.75, 1.6);
    l.position.set(x, TOP + 3.0, 1.35);
    l.target.position.set(x, TOP + 0.6, 0.1);
    scene.add(l, l.target);
    return l;
  });
  const inside = new THREE.SpotLight("#ffe2bd", 0, 26, 0.95, 0.5, 1.2);
  inside.position.set(0, 4.2, -7.4);
  inside.target.position.set(0, 0, 3.4);
  inside.castShadow = true;
  inside.shadow.mapSize.set(1024, 1024);
  inside.shadow.camera.near = 0.5;
  inside.shadow.bias = -0.002;
  inside.shadow.radius = 5;
  // Lights the shelves in front of whoever is walking past them
  const shelf = new THREE.PointLight("#fff0e0", 0, 14, 1.2);
  const torch = new THREE.SpotLight("#fff4e6", 0, 26, 0.24, 0.9, 1);
  scene.add(inside, inside.target, shelf, torch, torch.target);

  const eye = new THREE.Vector3();
  const look = new THREE.Vector3();
  const ray = new THREE.Vector3();
  let set = 0;
  let outside = 34; // field of view from the street
  let lows: number[] = []; // share of the screen each note needs
  let gate = 0;
  let nudge = 0;
  // Everything that travels shares one easing, so the coin never leaves the view
  const move = { walk: 0, bay: 0, roll: 0, next: 0, x: 0, y: 0 };
  let turned = 0;
  // Notes grow a line once the real font arrives
  document.fonts.ready.then(() => {
    set = 0;
    host.dispatchEvent(new Event("stage:redraw"));
  });

  return ({ t, dt, p }) => {
    host.dataset.ready = "";
    const { aspect } = camera;
    // The name takes one line on a wide sign and two on a narrow one
    if (set !== aspect) {
      set = aspect;
      outside = aspect < 0.8 ? 46 : aspect < 1.4 ? 40 : 34;
      lows = Array.from(
        host
          .closest("[data-track]")!
          .querySelectorAll<HTMLElement>(".lg-beat > div"),
        n => n.offsetHeight / host.clientHeight
      );
      const k = Math.min(7.1 / words[1].w, 1.35);
      words.forEach(({ mesh }, i) => {
        mesh.scale.setScalar(k);
        mesh.position.set(0, TOP + (i ? 0.34 : 1.4), 0);
      });
    }
    const s = p * 520;
    const step = THREE.MathUtils.smootherstep;
    const open = step(s, 4, 52);
    const ease = still || !camera.userData.placed ? 1 : 1 - Math.exp(-6 * dt);
    move.walk += (step(s, 26, 78) - move.walk) * ease;
    move.bay += (Math.max(stop(p, 15, 78) - 1, 0) * BAY - move.bay) * ease;
    move.roll += (step(s, 4, 44) - move.roll) * ease;
    move.next += (Math.max(stop(p, 6, 78) - 1, 0) - move.next) * ease;
    const { walk, bay } = move;
    // The counter is only as tall as the note on it
    const n = Math.floor(bay / BAY);
    const low = THREE.MathUtils.lerp(
      lows[n],
      lows[n + 1] ?? lows[n],
      bay / BAY - n
    );

    // It rattles up a little when the cursor is on it
    const near = pointer.inside && !still && s < 4 && pointer.y < 0.25 ? 1 : 0;
    nudge += (near - nudge) * (1 - Math.exp(-7 * dt));
    gate = open * TOP * 0.985 + nudge * 0.34;
    roll.position.y = 0.15 + gate;

    const lit = THREE.MathUtils.clamp(gate / 1.2, 0, 1);
    inside.intensity = 170 * lit * (1 - 0.9 * walk);
    shelf.intensity = 14 * lit + 12 * walk;
    shelf.position.set(bay, 3.4, BACK + 4.2);

    // Far enough back for the whole sign to fit, whatever the screen's shape
    const half = Math.tan((outside * Math.PI) / 360);
    const inHalf = Math.tan((56 * Math.PI) / 360);
    camera.fov = THREE.MathUtils.lerp(outside, 56, walk);
    camera.updateProjectionMatrix();
    const fit = Math.max((HALF + 0.35) / (half * aspect), 3.95 / half);
    const outY = TOP + 0.2; // leaves room for the menu above the lamps
    // Inside, the shelves fill what the counter leaves free
    const inFit = 5.3 / (2 * inHalf * (1 - low));
    const inZ = Math.min(BACK + 0.9 + inFit, -0.9);
    const depth = inZ - BACK - 0.9;
    const inY = 5.45 - depth * inHalf; // the years sit just under the top edge
    const lerp = THREE.MathUtils.lerp;
    eye.set(
      bay,
      lerp(Math.max(outY - 0.7, 1.5), inY, walk),
      lerp(fit + 0.5, inZ, walk)
    );
    look.set(bay, lerp(outY, inY, walk), BACK);
    const c = Math.min(1.5, depth * 0.3);
    // The lip sits above the note: measured, so the words have even space around them
    const rest = inY - (c - 0.17) * inHalf * (1 - 2 * low) + 0.045;
    const top = lerp(-0.6, rest, walk); // it comes up from under the floor
    counter.position.set(bay, top - 0.04, inZ - c);
    counter.visible = walk > 0.3;
    if (!still) {
      move.x += (pointer.x - move.x) * ease;
      move.y += (pointer.y - move.y) * ease;
    }
    // Inside, the view only slides sideways: a tilt would move the counter's
    // edge, and with it the gap around the words
    eye.x += move.x * lerp(1.1, 0.15, walk);
    eye.y += move.y * 0.3 * (1 - walk);
    look.x += move.x * 0.15 * walk;
    camera.position.copy(eye);
    camera.userData.placed = true;
    camera.lookAt(look.x, look.y, look.z);

    // It rolls along the pavement to the door, then goes in ahead of the camera
    // until the counter comes up under it
    const { roll: k, next } = move;
    const seen = c * inHalf * aspect; // half the counter's width on screen
    // It waits beside the shop, wherever the screen's edge is
    const edge = (fit - 1.2) * half * aspect;
    const x0 = aspect < 1 ? -2.4 : -Math.min(HALF + 1.4, edge - 1);
    const size = lerp(
      aspect < 1 ? 0.6 : 0.78,
      Math.min(0.2, seen * 0.36),
      walk
    );
    const came = still ? 1 : 1 - (1 - Math.min(t / 2.4, 1)) ** 3;
    coin.scale.setScalar(size);
    coin.position.set(
      lerp(x0 - (1 - came) * 9, bay + seen * 0.5, k) +
        seen * 0.25 * Math.sin(Math.PI * (next % 1)),
      (top + Math.sqrt(top * top + 0.04)) / 2 + size,
      camera.position.z - lerp(fit - 1.2, c - 0.06, walk)
    );
    spin *= Math.exp(-2.6 * dt);
    // Whole turns between stops, so MT always comes to rest upright. A fast
    // scroll must not spin it faster than the eye can follow
    const left = 2 * came + k + walk + next - spin - turned;
    const most = still ? Infinity : 1.3 * dt;
    turned += THREE.MathUtils.clamp(
      left * (still ? 1 : 1 - Math.exp(-9 * dt)),
      -most,
      most
    );
    coin.rotation.set(
      -move.y * 0.25,
      0.5 * Math.sin(Math.PI * walk) + move.x * 0.5,
      -turned * Math.PI * 2
    );
    glow.position.copy(coin.position);
    glow.position.y += size * 2.4;
    glow.position.z += size * 3;
    // On a phone the street fills the view, so out there it would show as a spot
    glow.intensity = 16 * size ** 1.5 * (aspect < 1 ? walk : 1);
    coin.material.emissiveIntensity = aspect < 1 ? 0.45 * (1 - walk) : 0;

    // The cursor carries a torch
    torch.position.copy(camera.position);
    ray
      .set(pointer.x, pointer.y, 0.5)
      .unproject(camera)
      .sub(camera.position)
      .normalize();
    torch.target.position.copy(camera.position).addScaledVector(ray, 12);
    torch.intensity +=
      ((pointer.inside && !still ? 34 : 0) - torch.intensity) *
      (1 - Math.exp(-5 * dt));

    // Up close the torch would bleach the coin, but only while it points there
    const off = ray.angleTo(look.copy(coin.position).sub(camera.position));
    const hit = 1 - THREE.MathUtils.smoothstep(off, 0.1, 0.35);
    coin.material.color.setScalar(0.88 - 0.013 * torch.intensity * walk * hit);

    // The left lamp has a loose wire
    const flicker = still
      ? 1
      : 0.94 +
        0.06 * Math.sin(t * 31) * Math.sin(t * 7.3) -
        (t % 9 < 0.12 ? 0.55 : 0);
    wash[0].intensity = 26 * flicker;
  };
};

export default function ShopScene() {
  return <div className="ds-canvas" ref={useStage(shop)} aria-hidden="true" />;
}
