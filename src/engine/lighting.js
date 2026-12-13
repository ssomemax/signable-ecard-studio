import * as THREE from "three";
import { mkCanvas, rng } from "./paper.js";

export function installSoftShadows(blockerSamples = 14, pcfSamples = 22) {
  let frag = THREE.ShaderChunk.shadowmap_pars_fragment;
  if (frag.includes("pcssShadow")) return;
  const pcssBlock = `
  float pcssIGN(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
  float pcssShadow(sampler2D shadowMap, vec2 mapSize, float k, vec4 coord){
    vec2 uv = coord.xy; float zR = coord.z;
    float rot = pcssIGN(gl_FragCoord.xy) * 6.2831853;
    vec2 texel = 1.0 / mapSize;
    float searchR = max(k * 0.085, texel.x * 2.0);
    float sum = 0.0; float cnt = 0.0;
    for (int i = 0; i < ${blockerSamples}; i++) {
      float fi = float(i);
      float r = sqrt((fi + 0.5) / ${blockerSamples}.0); float a = fi * 2.3999632 + rot;
      float d = unpackRGBAToDepth(texture2D(shadowMap, uv + vec2(cos(a), sin(a)) * r * searchR));
      if (d < zR) { sum += d; cnt += 1.0; }
    }
    if (cnt < 0.5) return 1.0;
    float zB = sum / cnt;
    float pen = clamp((zR - zB) * k, texel.x * 1.1, searchR * 1.4);
    float lit = 0.0;
    for (int i = 0; i < ${pcfSamples}; i++) {
      float fi = float(i);
      float r = sqrt((fi + 0.5) / ${pcfSamples}.0); float a = fi * 2.3999632 + rot * 1.7 + 1.3;
      lit += step(zR, unpackRGBAToDepth(texture2D(shadowMap, uv + vec2(cos(a), sin(a)) * r * pen)));
    }
    return lit / ${pcfSamples}.0;
  }
  float getShadow(`;

  frag = frag.replace("float getShadow(", pcssBlock);
  const s = frag.indexOf("#if defined( SHADOWMAP_TYPE_PCF )");
  const r = frag.indexOf("#elif defined( SHADOWMAP_TYPE_PCF_SOFT )");
  frag =
    frag.slice(0, s) +
    `#if defined( SHADOWMAP_TYPE_PCF )\n shadow = pcssShadow( shadowMap, shadowMapSize, shadowRadius, shadowCoord );\n` +
    frag.slice(r);
  THREE.ShaderChunk.shadowmap_pars_fragment = frag;
}

export function makeEnv(renderer, envConfig) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(envConfig.ambient ?? 0x0b0a10);
  const planeGeo = new THREE.PlaneGeometry(1, 1);
  const mats = [];
  for (const box of envConfig.list) {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(box.color).multiplyScalar(box.k),
      side: THREE.DoubleSide
    });
    mats.push(mat);
    const mesh = new THREE.Mesh(planeGeo, mat);
    mesh.position.set(...box.pos);
    mesh.scale.set(box.size[0], box.size[1], 1);
    mesh.lookAt(0, box.aimY ?? 0, 0);
    scene.add(mesh);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.012, 0.1, 200);
  pmrem.dispose();
  planeGeo.dispose();
  for (const m of mats) m.dispose();
  return rt;
}

export function makeTableCanvas(kind, size = 2048, baseColor) {
  const canvas = mkCanvas(size, size);
  const ctx = canvas.getContext("2d");
  const rand = rng(21);

  if (kind === "felt") {
    ctx.fillStyle = baseColor || "#9db59a";
    ctx.fillRect(0, 0, size, size);
    const count = Math.round(52000 * (size / 2048) ** 1.2);
    for (let i = 0; i < count; i++) {
      const a = rand() * 6.283;
      const len = (4 + rand() * 14) * (size / 2048);
      const x = rand() * size;
      const y = rand() * size;
      ctx.strokeStyle =
        rand() < 0.5 ? `rgba(255,255,245,${0.04 + rand() * 0.09})` : `rgba(30,50,34,${0.04 + rand() * 0.1})`;
      ctx.lineWidth = (0.7 + rand() * 1.1) * (size / 2048);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + Math.cos(a) * len * 0.5 + (rand() - 0.5) * 6,
        y + Math.sin(a) * len * 0.5 + (rand() - 0.5) * 6,
        x + Math.cos(a) * len,
        y + Math.sin(a) * len
      );
      ctx.stroke();
    }
    return canvas;
  }

  if (kind === "oak") {
    const plankH = size / 5;
    for (let p = 0; p < 5; p++) {
      const y0 = p * plankH;
      const r = rng(500 + p * 7);
      const l = 77 + r() * 4;
      const h = 32 + r() * 5;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, y0, size, plankH);
      ctx.clip();
      ctx.fillStyle = `hsl(${h},24%,${l}%)`;
      ctx.fillRect(0, y0, size, plankH);
      const cy = y0 + plankH * (0.3 + r() * 0.4);
      const freq = 1 + Math.floor(r() * 2);
      const ph1 = r() * 6.3;
      const ph2 = r() * 6.3;
      for (let g = 0; g < 40; g++) {
        const off = (g - 20) * (plankH / 34) * (1 + Math.abs(g - 20) * 0.05);
        ctx.strokeStyle =
          g % 3 ? `rgba(130,96,62,${0.05 + r() * 0.09})` : `rgba(255,240,215,${0.08 + r() * 0.1})`;
        ctx.lineWidth = (0.8 + r() * 2.4) * (size / 2048);
        ctx.beginPath();
        for (let x = 0; x <= size; x += 16) {
          const t = (x / size) * 6.283;
          const wave = Math.sin(t * freq + ph1) * plankH * 0.2 + Math.sin(t * 3 + ph2) * plankH * 0.05;
          const y = cy + wave + off * (1 + 0.5 * Math.sin(t * 2 + ph1 + g * 0.05));
          if (x) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      for (let i = 0; i < 2600; i++) {
        ctx.fillStyle = `rgba(120,88,54,${0.04 + r() * 0.09})`;
        ctx.fillRect(r() * size, y0 + r() * plankH, 3 + r() * 10, 0.7 + r() * 0.6);
      }
      ctx.restore();
      ctx.fillStyle = "rgba(110,80,50,.4)";
      ctx.fillRect(0, y0 - 1, size, 2.2);
      ctx.fillStyle = "rgba(255,245,225,.25)";
      ctx.fillRect(0, y0 + 1.4, size, 1.2);
    }
    return canvas;
  }

  if (kind === "linen") {
    ctx.fillStyle = baseColor || "#d9cfbd";
    ctx.fillRect(0, 0, size, size);
    const step = Math.max(2, Math.round((4 * size) / 2048));
    for (let i = 0; i < size; i += step) {
      const a = 0.05 + rand() * 0.1;
      const w = (1.6 + rand() * 1.2) * (size / 2048);
      ctx.fillStyle = `rgba(${rand() < 0.5 ? "255,252,244" : "110,92,70"},${a})`;
      ctx.fillRect(i + rand() * 1.5, 0, w, size);
      ctx.fillStyle = `rgba(${rand() < 0.5 ? "255,252,244" : "110,92,70"},${0.05 + rand() * 0.1})`;
      ctx.fillRect(0, i + rand() * 1.5, size, w);
    }
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = `rgba(120,100,76,${0.1 + rand() * 0.16})`;
      const horiz = rand() < 0.5;
      ctx.fillRect(rand() * size, rand() * size, horiz ? 8 + rand() * 30 : 1.6, horiz ? 1.6 : 8 + rand() * 30);
    }
    return canvas;
  }

  // walnut default
  const planks = 6;
  const plankH = size / planks;
  for (let p = 0; p < planks; p++) {
    const y0 = p * plankH;
    const l = 25 + rand() * 6;
    const h = 20 + rand() * 6;
    const r = rng(1000 + p * 10);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y0, size, plankH);
    ctx.clip();
    ctx.fillStyle = `hsl(${h},30%,${l}%)`;
    ctx.fillRect(0, y0, size, plankH);
    const cy = y0 + plankH * (0.3 + r() * 0.4);
    const freq = 1 + Math.floor(r() * 2);
    const ph1 = r() * 6.3;
    const ph2 = r() * 6.3;
    for (let g = 0; g < 46; g++) {
      const off = (g - 23) * (plankH / 40) * (1 + Math.abs(g - 23) * 0.05);
      const dark = g % 3 !== 0;
      ctx.strokeStyle = dark ? `rgba(26,12,5,${0.12 + r() * 0.2})` : `rgba(200,150,105,${0.05 + r() * 0.08})`;
      ctx.lineWidth = (0.8 + r() * 2.6) * (size / 2048);
      ctx.beginPath();
      for (let x = 0; x <= size; x += 16) {
        const t = (x / size) * 6.283;
        const wave = Math.sin(t * freq + ph1) * plankH * 0.22 + Math.sin(t * 3 + ph2) * plankH * 0.06;
        const y = cy + wave + off * (1 + 0.55 * Math.sin(t * 2 + ph1 + g * 0.05));
        if (x) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 3200; i++) {
      ctx.fillStyle = `rgba(16,7,3,${0.14 + r() * 0.3})`;
      ctx.fillRect(r() * size, y0 + r() * plankH, 3 + r() * 9, 0.7 + r() * 0.7);
    }
    ctx.restore();
    ctx.fillStyle = "rgba(8,4,2,.85)";
    ctx.fillRect(0, y0 - 1.2, size, 2.6);
    ctx.fillStyle = "rgba(255,200,150,.06)";
    ctx.fillRect(0, y0 + 1.6, size, 1.4);
  }
  return canvas;
}
