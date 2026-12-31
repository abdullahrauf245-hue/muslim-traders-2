import * as THREE from "three";
import { useStage, type Build } from "../stage";
import { readWords, stop, type Words } from "./layout";

/* Carved: the name and the years cut into one long marble wall, painted maroon.
   The light follows the cursor, so the cuts deepen and flatten as it moves. */

/** Distance in pixels from each point inside the letters to their edge. */
function depthMap({ lines, font, spacing, box }: Words) {
  const scale = Math.min(devicePixelRatio, 1.5, 1100 / box.w);
  const w = Math.ceil(box.w * scale);
  const h = Math.ceil(box.h * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const pen = canvas.getContext("2d", { willReadFrequently: true })!;
  pen.scale(scale, scale);
  pen.font = font;
  pen.letterSpacing = spacing;
  for (const l of lines) pen.fillText(l.text, l.x - box.x, l.y - box.y);
  const ink = pen.getImageData(0, 0, w, h).data;

  // Exact distance transform, one pass per axis (Felzenszwalb and Huttenlocher)
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) {
    const a = ink[i * 4 + 3] / 255;
    d[i] = a === 0 ? 0 : a === 1 ? 1e9 : a * a;
  }
  const n = Math.max(w, h);
  const f = new Float32Array(n);
  const v = new Uint16Array(n);
  const z = new Float32Array(n + 1);
  const pass = (start: number, step: number, len: number) => {
    for (let q = 0; q < len; q++) f[q] = d[start + q * step];
    let k = 0;
    v[0] = 0;
    z[0] = -Infinity;
    z[1] = Infinity;
    for (let q = 1; q < len; q++) {
      let s;
      do {
        const r = v[k];
        s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2;
      } while (s <= z[k] && --k > -1);
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < len; q++) {
      while (z[k + 1] < q) k++;
      const r = v[k];
      d[start + q * step] = f[r] + (q - r) ** 2;
    }
  };
  for (let x = 0; x < w; x++) pass(x, w, h);
  for (let y = 0; y < h; y++) pass(y * w, 1, w);
  const half = new Uint16Array(w * h);
  for (let i = 0; i < d.length; i++)
    half[i] = THREE.DataUtils.toHalfFloat(Math.sqrt(d[i]) / scale);
  const map = new THREE.DataTexture(
    half,
    w,
    h,
    THREE.RedFormat,
    THREE.HalfFloatType
  );
  map.minFilter = map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

const noise = /* glsl */ `
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 6; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
    return s;
  }`;

/** Draws the marble once; the wall then only looks it up. */
function marble(renderer: THREE.WebGLRenderer) {
  const target = new THREE.WebGLRenderTarget(2048, 1024, {
    wrapS: THREE.MirroredRepeatWrapping,
    wrapT: THREE.MirroredRepeatWrapping,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    depthBuffer: false,
  });
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      vertexShader: `varying vec2 at; void main() { at = uv * vec2(2, 1); gl_Position = vec4(position.xy, 0, 1); }`,
      fragmentShader: /* glsl */ `
        varying vec2 at;
        ${noise}
        float vein(vec2 p, float w) {
          vec2 q = p + 0.55 * vec2(fbm(p * 1.7 + 3.1), fbm(p * 1.7 + 9.7));
          float n = fbm(q * 1.5 + 5.0);
          return 1.0 - smoothstep(0.0, w, abs(n - 0.47));
        }
        void main() {
          float cloud = fbm(at * 3.0 + fbm(at * 2.0) * 1.5);
          float v = vein(at, 0.028) * smoothstep(0.35, 0.65, fbm(at * 2.3 + 20.0));
          float fine = vein(at * 2.4 + 7.0, 0.018) * smoothstep(0.4, 0.62, fbm(at * 3.1 + 40.0));
          vec3 c = mix(vec3(0.955, 0.95, 0.945), vec3(0.89, 0.89, 0.896), smoothstep(0.4, 0.75, cloud));
          c = mix(c, vec3(0.6, 0.6, 0.625), v * 0.6);
          c = mix(c, vec3(0.7, 0.695, 0.715), fine * 0.5);
          gl_FragColor = vec4(c + (hash(at * 900.0) - 0.5) * 0.022, 1.0);
        }`,
    })
  );
  renderer.setRenderTarget(target);
  renderer.render(quad, new THREE.Camera());
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  quad.material.dispose();
  return target.texture;
}

const wall: Build = ({ scene, renderer, host, pointer, still }) => {
  const size = new THREE.Vector2();
  const light = new THREE.Vector3();
  const shared = {
    stone: { value: marble(renderer) },
    size: { value: size },
    light: { value: light },
    pan: { value: 0 },
  };
  // Every quad works in CSS pixels on the wall, so the marble runs on between them
  const slab = (depth: THREE.Texture | null, box: THREE.Vector4) =>
    new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({
        depthTest: false,
        depthWrite: false,
        defines: depth ? { CARVED: 1 } : {},
        uniforms: {
          ...shared,
          depthMap: { value: depth },
          box: { value: box },
          cut: { value: 0 },
        },
        vertexShader: /* glsl */ `
          uniform vec2 size; uniform vec4 box; uniform float pan;
          varying vec2 at, inBox;
          void main() {
            inBox = uv;
            vec2 px = box.xy + vec2(uv.x, 1.0 - uv.y) * box.zw;
            at = px;
            #ifndef CARVED
            at.x += pan;
            #endif
            px.x = at.x - pan;
            gl_Position = vec4(px.x / size.x * 2.0 - 1.0, 1.0 - px.y / size.y * 2.0, 0, 1);
          }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D stone, depthMap;
          uniform vec2 size; uniform vec4 box; uniform vec3 light;
          uniform float pan, cut;
          varying vec2 at, inBox;
          const float SLOPE = 1.05;
          float depthAt(vec2 p) {
            vec2 uv = (p - box.xy) / box.zw;
            float done = smoothstep(0.0, 0.12, cut * 1.12 - uv.x);
            return texture2D(depthMap, uv).r * done;
          }
          void main() {
            vec2 screen = vec2(at.x - pan, at.y);
            vec3 base = texture2D(stone, at / vec2(2700, 1350)).rgb;
            vec3 toLight = vec3(light.xy - screen, light.z);
            vec3 n = vec3(0, 0, 1);
            float shade = 1.0, inside = 0.0;
            #ifdef CARVED
            // Look into the cut at the angle the eye sees it from
            vec2 eye = (screen - size * 0.5) / max(size.x, size.y);
            vec2 p = at;
            for (int i = 0; i < 3; i++) p = at - eye * depthAt(p) * SLOPE * 0.9;
            float d = depthAt(p);
            float e = 0.8;
            vec2 slope = vec2(depthAt(p + vec2(e, 0)) - depthAt(p - vec2(e, 0)),
                              depthAt(p + vec2(0, e)) - depthAt(p - vec2(0, e))) / (2.0 * e);
            float len = length(slope);
            n = normalize(vec3(slope * SLOPE * smoothstep(0.0, 0.6, len), 1.0));
            inside = smoothstep(0.35, 1.25, d);
            // Shadow thrown across the cut by its own edge
            float deep = d * SLOPE;
            if (d > 0.1) {
              vec2 dir = toLight.xy / toLight.z;
              float lit = 1.0;
              for (int i = 1; i <= 12; i++) {
                float up = deep * float(i) / 12.0;
                float ground = -depthAt(p + dir * up) * SLOPE;
                lit = min(lit, 1.0 - smoothstep(0.0, 1.0 + deep * 0.12, ground - (up - deep)));
              }
              shade *= mix(0.4, 1.0, lit);
            }
            base = mix(base, vec3(0.56, 0.055, 0.17) * (0.86 + 0.28 * base.r), inside);
            #endif
            float far = length(toLight) / max(size.x, size.y);
            vec3 l = normalize(toLight);
            float diffuse = max(dot(n, l), 0.0);
            vec3 h = normalize(l + vec3((size * 0.5 - screen) / max(size.x, size.y) * 0.7, 1.0));
            float shine = pow(max(dot(n, h), 0.0), 48.0) * mix(0.05, 0.3, inside);
            float glow = 1.0 / (1.0 + 1.5 * far * far);
            vec3 c = base * (0.77 + 0.38 * diffuse * shade * glow - 0.3 * inside * (1.0 - diffuse * shade)) + shine * shade * glow;
            gl_FragColor = vec4(c, 1.0);
          }`,
      })
    );

  const flat = slab(null, new THREE.Vector4());
  flat.frustumCulled = false;
  scene.add(flat);
  let cuts: ReturnType<typeof slab>[] = [];
  let job = 0;

  // Cuts the words again whenever the page lays them out differently
  const carve = async () => {
    const mine = ++job;
    size.set(host.clientWidth, host.clientHeight);
    flat.material.uniforms.box.value.set(0, 0, size.x, size.y);
    await document.fonts.load("700 80px Cinzel").catch(() => {});
    const fresh: typeof cuts = [];
    for (const [i, words] of Array.from(readWords(host).entries())) {
      const { box } = words;
      const mesh = slab(
        depthMap(words),
        new THREE.Vector4(box.x + i * size.x, box.y, box.w, box.h)
      );
      mesh.frustumCulled = false;
      mesh.renderOrder = 1;
      fresh.push(mesh);
      // One word at a time, so scrolling never waits for the rest
      if (!i || !cuts.length) {
        if (mine !== job) return;
        if (!i) drop();
        scene.add(mesh);
        cuts.push(mesh);
        host.dispatchEvent(new Event("stage:redraw"));
      }
      await new Promise(done => setTimeout(done, 30));
      if (mine !== job) return;
      if (!cuts.includes(mesh)) {
        scene.add(mesh);
        cuts.push(mesh);
      }
    }
    host.dispatchEvent(new Event("stage:redraw"));
  };
  const drop = () => {
    for (const c of cuts) {
      c.removeFromParent();
      c.geometry.dispose();
      c.material.uniforms.depthMap.value.dispose();
      c.material.dispose();
    }
    cuts = [];
  };
  carve();

  let resized = 0;
  let opened = 0;
  const aim = new THREE.Vector3();
  return ({ t, dt, p }) => {
    if (host.clientWidth !== size.x || host.clientHeight !== size.y) {
      size.set(host.clientWidth, host.clientHeight);
      flat.material.uniforms.box.value.set(0, 0, size.x, size.y);
      resized = t;
    }
    if (resized && t - resized > 0.15) {
      resized = 0;
      carve();
    }
    shared.pan.value = stop(p) * size.x;
    if (cuts.length) {
      host.dataset.ready = "";
      opened += dt;
    }
    const reach = Math.min(size.x, size.y);
    if (pointer.inside && !still)
      aim.set(
        (pointer.x + 1) * 0.5 * size.x,
        (1 - pointer.y) * 0.5 * size.y,
        reach * 0.3
      );
    else {
      const a = still ? 0 : t * 0.45;
      aim.set(
        size.x * (0.3 + 0.34 * Math.sin(a)),
        size.y * (0.16 + 0.1 * Math.cos(a * 1.3)),
        reach * 0.42
      );
    }
    light.lerp(aim, still || t < 0.1 ? 1 : 1 - Math.exp(-6 * dt));
    cuts.forEach((c, i) => {
      const k = i ? stop(p, 48, 96) - (i - 1) : opened / 1.9;
      c.material.uniforms.cut.value = still
        ? 1
        : THREE.MathUtils.clamp(k, 0, 1);
    });
  };
};

export default function CarvedScene() {
  return <div className="ds-canvas" ref={useStage(wall)} aria-hidden="true" />;
}
