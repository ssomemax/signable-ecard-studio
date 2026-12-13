import * as THREE from "three";

export const PPU = 100;
export const Q = { phone: false, maxAniso: 8 };

export const CJK_RE = /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/;
export const hasCJK = (str) => typeof str === "string" && CJK_RE.test(str);

let activeCjkFont = '"Ma Shan Zheng"';
export function setActiveCjkFont(family) {
  activeCjkFont = family ? `"${family.replace(/"/g, "")}"` : '"Ma Shan Zheng"';
}
export function getActiveCjkFont() {
  return activeCjkFont;
}
export function withCjkFont(fontStr, cjkFamily = activeCjkFont) {
  const fam = cjkFamily.startsWith('"') ? cjkFamily : `"${cjkFamily}"`;
  return `${fontStr}, ${fam}, "PingFang SC", "Microsoft YaHei", serif`;
}

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const easeOutBack = (x, s = 1.5) => {
  const t = clamp(x) - 1;
  return 1 + t * t * ((s + 1) * t + s);
};
export const easeInOut = (x) => {
  const t = clamp(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

export function mkCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(2, Math.round(w));
  c.height = Math.max(2, Math.round(h));
  return c;
}

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s >>>= 0;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}

const MS_TABLE = (() => {
  const table = [];
  for (let i = 0; i < 16; i++) {
    const b = [!!(i & 8), !!(i & 4), !!(i & 2), !!(i & 1)];
    const edges = [];
    for (let s = 0; s < 4; s++) {
      if (!b[s] && b[(s + 1) % 4]) {
        let r = (s + 1) % 4;
        while (!(b[r] && !b[(r + 1) % 4])) r = (r + 1) % 4;
        edges.push(r, s);
      }
    }
    table.push(edges);
  }
  return table;
})();

const polyArea = (pts) => {
  let a = 0;
  const n = pts.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    a += pts[2 * j] * pts[2 * i + 1] - pts[2 * i] * pts[2 * j + 1];
  }
  return a / 2;
};

function marchingSquares(data, w, h, thr = 127.5) {
  const next = new Int32Array(2 * w * h).fill(-1);
  const edgeId = (x, y, e) =>
    e === 0 ? 2 * (y * w + x) : e === 1 ? 2 * (y * w + x + 1) + 1 : e === 2 ? 2 * ((y + 1) * w + x) : 2 * (y * w + x) + 1;

  for (let y = 0; y < h - 1; y++) {
    let row = y * w;
    for (let x = 0; x < w - 1; x++, row++) {
      const code =
        (data[row] > thr ? 8 : 0) |
        (data[row + 1] > thr ? 4 : 0) |
        (data[row + w + 1] > thr ? 2 : 0) |
        (data[row + w] > thr ? 1 : 0);
      if (code === 0 || code === 15) continue;
      const segs = MS_TABLE[code];
      for (let k = 0; k < segs.length; k += 2) {
        next[edgeId(x, y, segs[k])] = edgeId(x, y, segs[k + 1]);
      }
    }
  }

  const pushPt = (id, out) => {
    const vert = id & 1;
    const cell = id >> 1;
    const x = cell % w;
    const y = (cell / w) | 0;
    if (vert) {
      const v0 = data[cell];
      const v1 = data[cell + w];
      out.push(x - 0.5, y + (thr - v0) / (v1 - v0) - 0.5);
    } else {
      const v0 = data[cell];
      const v1 = data[cell + 1];
      out.push(x + (thr - v0) / (v1 - v0) - 0.5, y - 0.5);
    }
  };

  const loops = [];
  for (let i = 0; i < next.length; i++) {
    if (next[i] < 0) continue;
    const loop = [];
    let cur = i;
    let guard = 0;
    while (next[cur] >= 0 && guard++ < 4e6) {
      pushPt(cur, loop);
      const n = next[cur];
      next[cur] = -1;
      cur = n;
    }
    if (loop.length >= 6) loops.push(loop);
  }
  return loops;
}

function rdpSimplify(pts, tol) {
  const n = pts.length / 2;
  if (n < 8) return pts;
  let farIdx = 0;
  let farD2 = -1;
  for (let i = 1; i < n; i++) {
    const dx = pts[2 * i] - pts[0];
    const dy = pts[2 * i + 1] - pts[1];
    const d2 = dx * dx + dy * dy;
    if (d2 > farD2) {
      farD2 = d2;
      farIdx = i;
    }
  }
  const keep = new Uint8Array(n + 1);
  keep[0] = keep[farIdx] = keep[n] = 1;
  const gx = (i) => pts[2 * (i % n)];
  const gy = (i) => pts[2 * (i % n) + 1];
  const stack = [0, farIdx, farIdx, n];
  const tol2 = tol * tol;

  while (stack.length) {
    const b = stack.pop();
    const a = stack.pop();
    if (b - a < 2) continue;
    const ax = gx(a);
    const ay = gy(a);
    const bx = gx(b);
    const by = gy(b);
    const vx = bx - ax;
    const vy = by - ay;
    const len2 = vx * vx + vy * vy || 1e-9;
    let maxD2 = -1;
    let split = -1;
    for (let i = a + 1; i < b; i++) {
      const px = gx(i) - ax;
      const py = gy(i) - ay;
      let t = (px * vx + py * vy) / len2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const dx = px - t * vx;
      const dy = py - t * vy;
      const d2 = dx * dx + dy * dy;
      if (d2 > maxD2) {
        maxD2 = d2;
        split = i;
      }
    }
    if (maxD2 > tol2) {
      keep[split] = 1;
      stack.push(a, split, split, b);
    }
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    if (keep[i]) out.push(pts[2 * i], pts[2 * i + 1]);
  }
  return out;
}

function pointInPoly(poly, px, py) {
  let inside = false;
  const n = poly.length / 2;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = poly[2 * i];
    const yi = poly[2 * i + 1];
    const xj = poly[2 * j];
    const yj = poly[2 * j + 1];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

export function shapesFromCanvas(canvas, w, h, tol = 0.3, minArea = 6) {
  const cw = canvas.width;
  const ch = canvas.height;
  const img = canvas.getContext("2d").getImageData(0, 0, cw, ch).data;
  const pw = cw + 2;
  const ph = ch + 2;
  const alpha = new Uint8Array(pw * ph);
  for (let y = 0; y < ch; y++) {
    for (let x = 0, dst = (y + 1) * pw + 1, src = y * cw * 4 + 3; x < cw; x++, dst++, src += 4) {
      alpha[dst] = img[src];
    }
  }
  const loops = marchingSquares(alpha, pw, ph)
    .map((loop) => {
      for (let i = 0; i < loop.length; i++) loop[i] -= 1;
      return rdpSimplify(loop, tol);
    })
    .filter((l) => l.length >= 6);
  if (!loops.length) return [];

  const withArea = loops.map((l) => ({ l, a: polyArea(l) })).filter((x) => Math.abs(x.a) > minArea);
  if (!withArea.length) return [];

  let outer = withArea[0];
  for (const item of withArea) {
    if (Math.abs(item.a) > Math.abs(outer.a)) outer = item;
  }
  const outerSign = Math.sign(outer.a);
  const outers = withArea.filter((x) => Math.sign(x.a) === outerSign);
  const holes = withArea.filter((x) => Math.sign(x.a) !== outerSign);

  const sx = w / cw;
  const sy = h / ch;
  const toPath = (l, Ctor) => {
    const path = new Ctor();
    const cnt = l.length / 2;
    for (let i = 0; i < cnt; i++) {
      const px = l[2 * i] * sx - w / 2;
      const py = h - l[2 * i + 1] * sy;
      if (i) path.lineTo(px, py);
      else path.moveTo(px, py);
    }
    path.closePath();
    return path;
  };

  outers.forEach((o) => {
    o.shape = toPath(o.l, THREE.Shape);
  });
  for (const hole of holes) {
    let parent = null;
    for (const o of outers) {
      if (
        Math.abs(o.a) > Math.abs(hole.a) &&
        pointInPoly(o.l, hole.l[0], hole.l[1]) &&
        (!parent || Math.abs(o.a) < Math.abs(parent.a))
      ) {
        parent = o;
      }
    }
    if (parent) parent.shape.holes.push(toPath(hole.l, THREE.Path));
  }
  return outers.map((o) => o.shape);
}

let cachedGrain = null;
let cachedGlitter = null;

export function getGrain() {
  if (cachedGrain) return cachedGrain;
  const size = 1024;
  const rand = rng(77);
  const height = new Float32Array(size * size);
  for (let i = 0; i < height.length; i++) height[i] = (rand() - 0.5) * 0.55;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * 6.2832;
      const v = (y / size) * 6.2832;
      height[y * size + x] +=
        0.22 * Math.sin(3 * u + 1.3 * Math.sin(2 * v)) * Math.cos(2 * v + 0.7) +
        0.16 * Math.sin(7 * u + 5 * v + 1.1) +
        0.12 * Math.cos(11 * v - 4 * u);
    }
  }

  const c1 = mkCanvas(size, size);
  const ctx1 = c1.getContext("2d");
  ctx1.fillStyle = "#808080";
  ctx1.fillRect(0, 0, size, size);
  ctx1.lineCap = "round";

  const drawFiber = (len, lw, alpha) => {
    const x = rand() * size;
    const y = rand() * size;
    const ang = rand() * 6.283;
    const bend = (rand() - 0.5) * 1.6;
    const x2 = x + Math.cos(ang) * len;
    const y2 = y + Math.sin(ang) * len;
    const cx = (x + x2) / 2 - Math.sin(ang) * bend * len * 0.3;
    const cy = (y + y2) / 2 + Math.cos(ang) * bend * len * 0.3;
    ctx1.strokeStyle = rand() < 0.55 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
    ctx1.lineWidth = lw;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        if (x + ox < -len - 4 || x + ox > size + len + 4 || y + oy < -len - 4 || y + oy > size + len + 4) continue;
        ctx1.beginPath();
        ctx1.moveTo(x + ox, y + oy);
        ctx1.quadraticCurveTo(cx + ox, cy + oy, x2 + ox, y2 + oy);
        ctx1.stroke();
      }
    }
  };
  for (let i = 0; i < 5200; i++) drawFiber(8 + rand() * 16, 0.8 + rand() * 0.7, 0.16 + rand() * 0.2);
  for (let i = 0; i < 1900; i++) drawFiber(24 + rand() * 44, 1.1 + rand() * 1.3, 0.14 + rand() * 0.2);

  const fiberData = ctx1.getImageData(0, 0, size, size).data;
  for (let i = 0; i < height.length; i++) height[i] += ((fiberData[i * 4] - 128) / 128) * 1.25;

  const smoothH = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xm = (x + size - 1) % size;
      const xp = (x + 1) % size;
      const ym = (y + size - 1) % size;
      const yp = (y + 1) % size;
      smoothH[y * size + x] =
        (height[y * size + x] * 4 +
          height[y * size + xm] * 2 +
          height[y * size + xp] * 2 +
          height[ym * size + x] * 2 +
          height[yp * size + x] * 2 +
          height[ym * size + xm] +
          height[ym * size + xp] +
          height[yp * size + xm] +
          height[yp * size + xp]) /
        16;
    }
  }

  const c2 = mkCanvas(size, size);
  const ctx2 = c2.getContext("2d");
  ctx2.fillStyle = "#808080";
  ctx2.fillRect(0, 0, size, size);
  for (let i = 0; i < 260; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 30 + rand() * 90;
    const g = ctx2.createRadialGradient(x, y, 0, x, y, r);
    const light = rand() < 0.5;
    g.addColorStop(0, light ? "rgba(255,255,255,.1)" : "rgba(0,0,0,.1)");
    g.addColorStop(1, "rgba(128,128,128,0)");
    ctx2.fillStyle = g;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        if (x + ox < -r || x + ox > size + r || y + oy < -r || y + oy > size + r) continue;
        ctx2.setTransform(1, 0, 0, 1, ox, oy);
        ctx2.fillRect(x - r, y - r, r * 2, r * 2);
      }
    }
  }
  ctx2.setTransform(1, 0, 0, 1, 0, 0);
  ctx2.globalAlpha = 0.85;
  ctx2.drawImage(c1, 0, 0);
  ctx2.globalAlpha = 1;
  ctx2.globalCompositeOperation = "source-over";
  for (let i = 0; i < 380; i++) {
    ctx2.fillStyle = `rgba(40,25,10,${0.18 + rand() * 0.3})`;
    ctx2.beginPath();
    ctx2.arc(rand() * size, rand() * size, 0.5 + rand() * 1.1, 0, 7);
    ctx2.fill();
  }

  const albData = ctx2.getImageData(0, 0, size, size).data;
  const rgba = new Uint8Array(size * size * 4);
  const slope = 2.9;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xm = (x + size - 1) % size;
      const xp = (x + 1) % size;
      const ym = (y + size - 1) % size;
      const yp = (y + 1) % size;
      const dx = (smoothH[y * size + xp] - smoothH[y * size + xm]) * slope;
      const dy = (smoothH[yp * size + x] - smoothH[ym * size + x]) * slope;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const dst = ((size - 1 - y) * size + x) * 4;
      rgba[dst] = (-dx * inv * 0.5 + 0.5) * 255;
      rgba[dst + 1] = (dy * inv * 0.5 + 0.5) * 255;
      rgba[dst + 2] = (inv * 0.5 + 0.5) * 255;
      rgba[dst + 3] = clamp(128 + (albData[(y * size + x) * 4] - 128) * 1.15, 0, 255);
    }
  }
  c1.width = c1.height = c2.width = c2.height = 0;

  cachedGrain = new THREE.DataTexture(rgba, size, size, THREE.RGBAFormat);
  cachedGrain.wrapS = cachedGrain.wrapT = THREE.RepeatWrapping;
  cachedGrain.minFilter = THREE.LinearMipmapLinearFilter;
  cachedGrain.magFilter = THREE.LinearFilter;
  cachedGrain.generateMipmaps = true;
  cachedGrain.anisotropy = Q.maxAniso;
  cachedGrain.needsUpdate = true;
  return cachedGrain;
}

function getGlitterNormal() {
  if (cachedGlitter) return cachedGlitter;
  const size = 256;
  const rand = rng(5);
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const ang = rand() * 6.283;
    const r = rand() * 0.75;
    data[i * 4] = 128 + Math.cos(ang) * r * 127;
    data[i * 4 + 1] = 128 + Math.sin(ang) * r * 127;
    data[i * 4 + 2] = 255 * Math.sqrt(1 - r * r * 0.8);
    data[i * 4 + 3] = 255;
  }
  cachedGlitter = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  cachedGlitter.wrapS = cachedGlitter.wrapT = THREE.RepeatWrapping;
  cachedGlitter.magFilter = cachedGlitter.minFilter = THREE.NearestFilter;
  cachedGlitter.generateMipmaps = false;
  cachedGlitter.needsUpdate = true;
  return cachedGlitter;
}

const VERT_HEADER = `attribute vec2 guv; varying vec2 vGuv; varying vec2 vPuv;\n`;
const FRAG_HEADER = `varying vec2 vGuv; varying vec2 vPuv; uniform sampler2D tGrain; uniform float uGrainK; uniform float uBump; uniform float uHolo; uniform float uAlb; uniform vec2 uMaskTexel;
#ifdef P_MASK
uniform sampler2D tMask;
#endif
mat3 pFrame(vec3 eye_pos, vec3 N, vec2 uv){
  vec3 q0 = dFdx(eye_pos); vec3 q1 = dFdy(eye_pos); vec2 st0 = dFdx(uv); vec2 st1 = dFdy(uv);
  vec3 q1p = cross(q1, N); vec3 q0p = cross(N, q0);
  vec3 T = q1p*st0.x + q0p*st1.x; vec3 B = q1p*st0.y + q0p*st1.y;
  float det = max(dot(T,T), dot(B,B)); float sc = det == 0.0 ? 0.0 : inversesqrt(det);
  return mat3(T*sc, B*sc, N);
}
vec3 pBump(vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float fd){
  vec3 vSigmaX = dFdx(surf_pos); vec3 vSigmaY = dFdy(surf_pos); vec3 vN = surf_norm;
  vec3 R1 = cross(vSigmaY, vN); vec3 R2 = cross(vN, vSigmaX);
  float fDet = dot(vSigmaX, R1) * fd;
  vec3 vGrad = sign(fDet) * (dHdxy.x*R1 + dHdxy.y*R2);
  return normalize(abs(fDet)*surf_norm - vGrad);
}\n`;

export function patchPaperShader(mat, opts) {
  const uniforms = (mat.userData.u = {
    tGrain: { value: getGrain() },
    uGrainK: { value: opts.grain ?? 0.5 },
    uBump: { value: opts.bump ?? 0.022 },
    uHolo: { value: 0 },
    uAlb: { value: opts.alb ?? 0.85 },
    tMask: { value: opts.mask || null },
    uMaskTexel: { value: new THREE.Vector2(1, 1) }
  });
  if (opts.mask) mat.defines.P_MASK = "";
  if (opts.noHolo) mat.defines.P_NOHOLO = "";

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      VERT_HEADER +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\n vGuv = guv; vPuv = uv;`
      );
    shader.fragmentShader =
      FRAG_HEADER +
      shader.fragmentShader
        .replace(
          "#include <metalnessmap_fragment>",
          `#include <metalnessmap_fragment>
        vec4 pg = texture2D(tGrain, vGuv);
        #ifdef P_MASK
          vec4 pm = texture2D(tMask, vPuv);
          roughnessFactor = pm.g; metalnessFactor = pm.b;
        #endif
        diffuseColor.rgb *= mix(1.0, pg.a * 2.0, uAlb * (1.0 - metalnessFactor));`
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
        {
          vec3 gn = pg.xyz * 2.0 - 1.0; gn.xy *= uGrainK * (1.0 - 0.8 * metalnessFactor);
          normal = normalize(pFrame(-vViewPosition, normal, vGuv) * gn);
        }
        #ifdef P_MASK
        {
          float h0 = pm.r;
          float hx = texture2D(tMask, vPuv + dFdx(vPuv)).r; float hy = texture2D(tMask, vPuv + dFdy(vPuv)).r;
          normal = pBump(-vViewPosition, normal, vec2(hx - h0, hy - h0) * uBump * 2.0, faceDirection);
          #ifndef P_NOHOLO
          if (pm.a > 0.01) {
            vec3 pV = normalize(vViewPosition);
            float hp = dot(normal, pV) * 2.6 + vPuv.x * 3.1 + vPuv.y * 2.3 + dot(pV.xy, vec2(1.7, 1.1));
            vec3 holo = 0.74 + 0.3 * cos(6.2832 * (hp + vec3(0.0, 0.33, 0.67)));
            diffuseColor.rgb = mix(diffuseColor.rgb, holo, pm.a);
          }
          #endif
        }
        #endif`
        );
  };
  mat.customProgramCacheKey = () => "paper" + (opts.mask ? "M" : "") + (opts.noHolo ? "N" : "");
  return mat;
}

const matCache = new Map();

export function clearPaperMaterialCache() {
  for (const m of matCache.values()) {
    m.dispose();
  }
  matCache.clear();
}

export function paperMat(opts = {}) {
  const key =
    !opts.map && !opts.mask && !opts.nocache
      ? JSON.stringify([
          opts.color,
          opts.rough,
          opts.metal,
          opts.grain,
          opts.sheen,
          opts.spec,
          opts.opacity,
          opts.side,
          opts.clearcoat,
          opts.emissive
        ])
      : null;
  if (key && matCache.has(key)) return matCache.get(key);

  const col = new THREE.Color(opts.color ?? 0xffffff);
  const mat = new THREE.MeshPhysicalMaterial({
    color: opts.map ? 0xffffff : col,
    map: opts.map || null,
    roughness: opts.rough ?? 0.88,
    metalness: opts.metal ?? 0,
    specularIntensity: opts.spec ?? 0.5,
    sheen: opts.sheen ?? 0.3,
    sheenRoughness: 0.75,
    sheenColor: opts.map ? new THREE.Color(0.55, 0.52, 0.5) : col.clone().lerp(new THREE.Color(1, 1, 1), 0.45),
    clearcoat: opts.clearcoat ?? 0,
    clearcoatRoughness: opts.clearcoatRoughness ?? 0.12,
    side: opts.side ?? THREE.FrontSide,
    transparent: (opts.opacity ?? 1) < 1,
    opacity: opts.opacity ?? 1
  });
  if (opts.emissive) {
    mat.emissive = new THREE.Color(opts.emissive);
    mat.emissiveIntensity = opts.emissiveIntensity ?? 1;
  }
  patchPaperShader(mat, opts);
  if (key) matCache.set(key, mat);
  return mat;
}

export const foilMat = (color = 0xffe9b4, rough = 0.2) =>
  paperMat({ color, rough, metal: 1, grain: 0.1, sheen: 0, spec: 1 });

export const glowMat = (color, mult = 6) => {
  const c = new THREE.Color(color).multiplyScalar(mult);
  return new THREE.MeshBasicMaterial({ color: c, toneMapped: false, fog: false });
};

export const vellumMat = (color = 0xffffff, opacity = 0.75) =>
  paperMat({ color, opacity, rough: 0.6, side: THREE.DoubleSide, nocache: true });

export const acetateMat = () =>
  new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.16,
    roughness: 0.08,
    metalness: 0,
    side: THREE.DoubleSide,
    depthWrite: false
  });

export function glitterMat(color = 0xf6d98a) {
  const key = "glit" + color;
  if (matCache.has(key)) return matCache.get(key);
  const mat = new THREE.MeshStandardMaterial({
    color,
    metalness: 1,
    roughness: 0.32,
    normalMap: getGlitterNormal(),
    normalScale: new THREE.Vector2(1.1, 1.1)
  });
  mat.userData.glitter = true;
  matCache.set(key, mat);
  return mat;
}

export const colorHex = (c) => (typeof c === "number" ? c : new THREE.Color(c).getHex());
export const colorCss = (c) => (typeof c === "string" ? c : "#" + new THREE.Color(c).getHexString());
export const tint = (c, amount, target = 0xffffff) => new THREE.Color(c).lerp(new THREE.Color(target), amount).getHex();

const readAlpha = (canvas) => {
  const data = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
  const out = new Uint8Array(canvas.width * canvas.height);
  for (let i = 0; i < out.length; i++) out[i] = data[i * 4 + 3];
  return out;
};

function applyPaperUVs(geo, w, h, anchor) {
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const count = pos.count;
  const uv = new Float32Array(count * 2);
  const guv = new Float32Array(count * 2);
  const ox = Math.random() * 7;
  const oy = Math.random() * 7;
  const scale = 1 / 3.4;

  for (let i = 0; i < count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    uv[2 * i] = x / w + 0.5;
    uv[2 * i + 1] = y / h;
    if (Math.abs(norm.getZ(i)) > 0.5) {
      guv[2 * i] = x * scale + ox;
      guv[2 * i + 1] = y * scale + oy;
    } else {
      guv[2 * i] = (x * norm.getY(i) - y * norm.getX(i)) * scale + ox;
      guv[2 * i + 1] = z * scale + oy;
    }
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setAttribute("guv", new THREE.BufferAttribute(guv, 2));
  if (anchor === "center") geo.translate(0, -h / 2, 0);
  else if (anchor === "top") geo.translate(0, -h, 0);
  return geo;
}

function smearEdges(canvas, smearBase) {
  const ctx = canvas.getContext("2d");
  const tmp = mkCanvas(canvas.width, canvas.height);
  tmp.getContext("2d").drawImage(canvas, 0, 0);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "destination-over";
  for (const r of [1, 2, 4, 7]) {
    for (let a = 0; a < 8; a++) {
      ctx.drawImage(tmp, Math.round(Math.cos(a * 0.7854) * r), Math.round(Math.sin(a * 0.7854) * r));
    }
  }
  if (smearBase) {
    ctx.fillStyle = smearBase;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.restore();
  tmp.width = tmp.height = 0;
}

export function cut(opts) {
  const w = opts.w;
  const h = opts.h;
  const res = opts.res ?? 1;
  const cw = w * PPU;
  const ch = h * PPU;
  const canvas = mkCanvas(cw * res, ch * res);
  const ctx = canvas.getContext("2d");
  ctx.scale(canvas.width / cw, canvas.height / ch);
  ctx.lineJoin = ctx.lineCap = "round";

  if (opts.draw) {
    opts.draw(ctx, cw, ch);
  } else {
    ctx.fillStyle = colorCss(opts.face ?? "#fff");
    ctx.fillRect(0, 0, cw, ch);
  }

  const hasDraw = opts.face === undefined;
  const masks = {};
  let hasMask = false;

  for (const key of ["foil", "holo", "gloss", "emboss", "deboss"]) {
    if (!opts[key]) continue;
    hasMask = true;
    const mc = mkCanvas(canvas.width, canvas.height);
    const mctx = mc.getContext("2d");
    mctx.scale(mc.width / cw, mc.height / ch);
    mctx.lineJoin = mctx.lineCap = "round";
    mctx.fillStyle = mctx.strokeStyle = "#000";
    opts[key](mctx, cw, ch);
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.globalCompositeOperation = "destination-in";
    mctx.drawImage(canvas, 0, 0);

    if (key === "foil" || key === "holo") {
      const tintCanvas = mkCanvas(mc.width, mc.height);
      const tctx = tintCanvas.getContext("2d");
      tctx.drawImage(mc, 0, 0);
      tctx.globalCompositeOperation = "source-in";
      tctx.fillStyle = colorCss(key === "holo" ? "#e9e4f2" : opts.foilTint ?? "#ffe3a0");
      tctx.fillRect(0, 0, tintCanvas.width, tintCanvas.height);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "source-atop";
      ctx.drawImage(tintCanvas, 0, 0);
      ctx.restore();
      tintCanvas.width = tintCanvas.height = 0;
    }
    masks[key] = readAlpha(mc);
    mc.width = mc.height = 0;
  }

  let shapes = opts.shapes;
  if (!shapes) {
    shapes = shapesFromCanvas(canvas, w, h, (opts.tol ?? 0.3) * Math.max(1, res * 0.8), opts.minArea ?? 6 * res * res);
  }
  if (!shapes.length) {
    const fallback = new THREE.Shape();
    fallback.moveTo(-w / 2, 0);
    fallback.lineTo(w / 2, 0);
    fallback.lineTo(w / 2, h);
    fallback.lineTo(-w / 2, h);
    shapes = [fallback];
  }

  const thick = opts.thick ?? 0.03;
  const geo = applyPaperUVs(
    new THREE.ExtrudeGeometry(shapes, { depth: thick, bevelEnabled: false, curveSegments: 1, steps: 1 }),
    w,
    h,
    opts.anchor
  );

  let mapTex = null;
  let maskTex = null;
  const rough = opts.rough ?? 0.88;

  if (hasDraw || hasMask) {
    smearEdges(canvas, opts.smearBase);
    mapTex = new THREE.CanvasTexture(canvas);
    mapTex.colorSpace = THREE.SRGBColorSpace;
    mapTex.anisotropy = Q.maxAniso;
    mapTex.generateMipmaps = true;
    mapTex.minFilter = THREE.LinearMipmapLinearFilter;
    mapTex.onUpdate = () => {
      canvas.width = canvas.height = 0;
      mapTex.onUpdate = null;
    };
  }

  if (hasMask) {
    const mw = canvas.width;
    const mh = canvas.height;
    const total = mw * mh;
    const tmpRgba = new Uint8Array(total * 4);
    const height = new Float32Array(total);
    const foilRough = opts.foilRough ?? 0.26;

    for (let i = 0; i < total; i++) {
      const f = (masks.foil ? masks.foil[i] : 0) / 255;
      const ho = (masks.holo ? masks.holo[i] : 0) / 255;
      const gl = (masks.gloss ? masks.gloss[i] : 0) / 255;
      const em = (masks.emboss ? masks.emboss[i] : 0) / 255;
      const de = (masks.deboss ? masks.deboss[i] : 0) / 255;
      const metal = Math.max(f, ho);
      height[i] = 0.5 + 0.5 * em - 0.5 * de - 0.3 * metal * (1 - em) + 0.22 * gl;
      let r = lerp(rough, foilRough, metal);
      r = lerp(r, 0.22, gl * (1 - metal));
      tmpRgba[i * 4 + 1] = r * 255;
      tmpRgba[i * 4 + 2] = metal * 255;
      tmpRgba[i * 4 + 3] = ho * 255;
    }

    for (let pass = 0; pass < (opts.blur ?? 2); pass++) {
      const hPass = new Float32Array(total);
      for (let y = 0; y < mh; y++) {
        for (let x = 0; x < mw; x++) {
          const i = y * mw + x;
          const l = x ? i - 1 : i;
          const r = x < mw - 1 ? i + 1 : i;
          hPass[i] = (height[l] + height[i] * 2 + height[r]) / 4;
        }
      }
      for (let y = 0; y < mh; y++) {
        for (let x = 0; x < mw; x++) {
          const i = y * mw + x;
          const u = y ? i - mw : i;
          const d = y < mh - 1 ? i + mw : i;
          height[i] = (hPass[u] + hPass[i] * 2 + hPass[d]) / 4;
        }
      }
    }

    const maskData = new Uint8Array(total * 4);
    for (let y = 0; y < mh; y++) {
      for (let x = 0; x < mw; x++) {
        const s = y * mw + x;
        const d = ((mh - 1 - y) * mw + x) * 4;
        maskData[d] = clamp(height[s]) * 255;
        maskData[d + 1] = tmpRgba[s * 4 + 1];
        maskData[d + 2] = tmpRgba[s * 4 + 2];
        maskData[d + 3] = tmpRgba[s * 4 + 3];
      }
    }

    maskTex = new THREE.DataTexture(maskData, mw, mh, THREE.RGBAFormat);
    maskTex.minFilter = THREE.LinearMipmapLinearFilter;
    maskTex.magFilter = THREE.LinearFilter;
    maskTex.generateMipmaps = true;
    maskTex.anisotropy = Q.maxAniso;
    maskTex.needsUpdate = true;
  }

  let faceMat;
  if (opts.mat) {
    faceMat = opts.mat;
  } else if (mapTex) {
    faceMat = paperMat({
      map: mapTex,
      mask: maskTex,
      rough,
      bump: opts.bump,
      grain: opts.grain,
      sheen: opts.sheen,
      clearcoat: opts.clearcoat,
      opacity: opts.opacity,
      side: opts.side
    });
  } else {
    faceMat = paperMat({
      color: colorHex(opts.face),
      rough,
      grain: opts.grain,
      sheen: opts.sheen,
      clearcoat: opts.clearcoat,
      opacity: opts.opacity,
      side: opts.side
    });
  }
  if (!mapTex) canvas.width = canvas.height = 0;

  let edgeMat;
  const edgeCfg = opts.edge ?? 0xf4eee0;
  if (edgeCfg === "gilt") edgeMat = foilMat(0xffdf98, 0.3);
  else if (edgeCfg && edgeCfg.isMaterial) edgeMat = edgeCfg;
  else edgeMat = paperMat({ color: colorHex(edgeCfg), rough: 0.95, grain: 0.3, sheen: 0.15 });

  const mesh = new THREE.Mesh(geo, [faceMat, edgeMat]);
  mesh.castShadow = opts.cast !== false;
  mesh.receiveShadow = opts.receive !== false;
  mesh.userData.w = w;
  mesh.userData.h = h;
  mesh.userData.thick = thick;
  return mesh;
}

export function board(w, h, opts = {}) {
  const shape = new THREE.Shape();
  const r = opts.radius ?? 0;
  if (r) {
    shape.moveTo(-w / 2 + r, 0);
    shape.lineTo(w / 2 - r, 0);
    shape.absarc(w / 2 - r, r, r, -Math.PI / 2, 0);
    shape.lineTo(w / 2, h - r);
    shape.absarc(w / 2 - r, h - r, r, 0, Math.PI / 2);
    shape.lineTo(-w / 2 + r, h);
    shape.absarc(-w / 2 + r, h - r, r, Math.PI / 2, Math.PI);
    shape.lineTo(-w / 2, r);
    shape.absarc(-w / 2 + r, r, r, Math.PI, Math.PI * 1.5);
  } else {
    shape.moveTo(-w / 2, 0);
    shape.lineTo(w / 2, 0);
    shape.lineTo(w / 2, h);
    shape.lineTo(-w / 2, h);
    shape.closePath();
  }
  return cut({ w, h, shapes: [shape], ...opts });
}

export function sphere(radius, mat) {
  if (!sphere.g) sphere.g = new THREE.SphereGeometry(1, 14, 10);
  const mesh = new THREE.Mesh(sphere.g, mat);
  mesh.scale.setScalar(radius);
  return mesh;
}

export const D = {
  blob(ctx, pts, closed = true, tension = 0.5) {
    const n = pts.length;
    ctx.beginPath();
    const get = (idx) => pts[closed ? (idx + n) % n : clamp(idx, 0, n - 1)];
    ctx.moveTo(get(0)[0], get(0)[1]);
    const end = closed ? n : n - 1;
    const k = (tension / 3) * 2;
    for (let i = 0; i < end; i++) {
      const p0 = get(i - 1);
      const p1 = get(i);
      const p2 = get(i + 1);
      const p3 = get(i + 2);
      ctx.bezierCurveTo(
        p1[0] + ((p2[0] - p0[0]) * k) / 2,
        p1[1] + ((p2[1] - p0[1]) * k) / 2,
        p2[0] - ((p3[0] - p1[0]) * k) / 2,
        p2[1] - ((p3[1] - p1[1]) * k) / 2,
        p2[0],
        p2[1]
      );
    }
    if (closed) ctx.closePath();
  },
  ell(ctx, x, y, rx, ry = rx, rot = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, 6.2832);
  },
  rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  },
  star(ctx, x, y, rOut, rIn = rOut * 0.45, pts = 5, a0 = -Math.PI / 2) {
    ctx.beginPath();
    for (let i = 0; i < pts * 2; i++) {
      const a = a0 + (i * Math.PI) / pts;
      const r = i % 2 ? rIn : rOut;
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
  },
  burst(ctx, x, y, rOut, rIn, rays, a0 = 0) {
    ctx.beginPath();
    for (let i = 0; i < rays; i++) {
      const a = a0 + (i * 6.2832) / rays;
      const da = (3.1416 / rays) * 0.55;
      ctx.moveTo(x + Math.cos(a - da) * rIn, y + Math.sin(a - da) * rIn);
      ctx.lineTo(x + Math.cos(a) * rOut, y + Math.sin(a) * rOut);
      ctx.lineTo(x + Math.cos(a + da) * rIn, y + Math.sin(a + da) * rIn);
      ctx.closePath();
    }
  },
  poly(ctx, pts) {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    ctx.closePath();
  },
  lg(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) =>
      g.addColorStop(Array.isArray(s) ? s[0] : i / (stops.length - 1), Array.isArray(s) ? s[1] : s)
    );
    return g;
  },
  rg(ctx, x0, y0, r0, r1, stops) {
    const g = ctx.createRadialGradient(x0, y0, r0, x0, y0, r1);
    stops.forEach((s, i) =>
      g.addColorStop(Array.isArray(s) ? s[0] : i / (stops.length - 1), Array.isArray(s) ? s[1] : s)
    );
    return g;
  },
  arcText(ctx, text, cx, cy, rad, centerAng, scale = 1, flip = false) {
    const widths = [...text].map((ch) => ctx.measureText(ch).width * scale);
    const total = widths.reduce((a, b) => a + b, 0);
    let ang = centerAng - ((flip ? -1 : 1) * total) / rad / 2;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    [...text].forEach((ch, i) => {
      const half = (widths[i] / rad / 2) * (flip ? -1 : 1);
      ang += half;
      ctx.save();
      ctx.translate(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad);
      ctx.rotate(ang + ((flip ? -1 : 1) * Math.PI) / 2);
      ctx.fillText(ch, 0, 0);
      ctx.restore();
      ang += half;
    });
    ctx.restore();
  },
  speckle(ctx, x, y, w, h, count, color, rMin = 0.6, rMax = 1.6, seed = 3) {
    const rand = rng(seed);
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      ctx.beginPath();
      ctx.arc(x + rand() * w, y + rand() * h, rMin + rand() * (rMax - rMin), 0, 6.3);
      ctx.fill();
    }
  }
};
