import * as THREE from "three";
import {
  EffectComposer,
  RenderPass,
  EffectPass,
  DepthOfFieldEffect,
  BloomEffect,
  ToneMappingEffect,
  VignetteEffect,
  NoiseEffect,
  SMAAEffect,
  ToneMappingMode,
  BlendFunction
} from "postprocessing";
import { N8AOPostPass } from "n8ao";
import * as Paper from "./paper.js";
import { installSoftShadows, makeEnv, makeTableCanvas } from "./lighting.js";

const {
  Q,
  clamp,
  lerp,
  smooth,
  easeInOut,
  easeOutBack,
  mkCanvas,
  rng,
  paperMat,
  foilMat,
  glitterMat,
  board,
  clearPaperMaterialCache,
  setActiveCjkFont
} = Paper;

export const CARD = {
  W: 10,
  D: 7,
  BASE_T: 0.012,
  SP: 0.34,
  STAGE: 2.6,
  ROW: 4.4,
  SHEET_W: 2000,
  SHEET_H: 880,
  PANEL_T: 0.03
};

const OPEN_DUR = 5.6;
const CLOSE_DUR = 3.6;
const SIGN_DUR = 1.3;
const SIGN_DIST = 44;

export function createCardEngine(canvas, theme, opts = {}) {
  if (opts.cjkFont) setActiveCjkFont(opts.cjkFont);

  let reduced = opts.reduced ?? matchMedia("(prefers-reduced-motion: reduce)").matches;
  const phone =
    opts.phone ??
    (matchMedia("(pointer:coarse)").matches && Math.min(innerWidth, innerHeight) < 820);
  const shots = !!opts.shots;
  const lite = !!opts.lite;
  Q.phone = phone;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: "high-performance",
    stencil: false,
    depth: false,
    alpha: false
  });
  Q.maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  installSoftShadows(lite ? 4 : phone ? 8 : 14, lite ? 6 : phone ? 12 : 22);

  const baseDpr = lite ? 1 : phone ? clamp(devicePixelRatio || 2, 2, 3) : Math.min(devicePixelRatio || 1, 2);
  let resScale = 1;

  const scene = new THREE.Scene();
  const bgColor = new THREE.Color(theme.bg ?? 0x0c0a12);
  scene.background = bgColor;
  scene.fog = new THREE.Fog(bgColor, theme.fog?.[0] ?? 30, theme.fog?.[1] ?? 62);

  const camera = new THREE.PerspectiveCamera(26, 1, 2, 220);
  const envRT = makeEnv(renderer, theme.env);
  scene.environment = envRT.texture;
  scene.environmentIntensity = theme.envIntensity ?? 0.58;

  const keyLight = new THREE.DirectionalLight(theme.keyColor ?? 0xfff0dc, theme.keyIntensity ?? 2.9);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.setScalar(lite ? 1024 : phone ? 2048 : 4096);
  keyLight.shadow.camera.near = 8;
  keyLight.shadow.camera.far = 70;
  keyLight.shadow.bias = -5e-4;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight, keyLight.target);

  const lightSize = theme.lightSize ?? 0.055;
  const updateKeyLight = (t) => {
    const dir = new THREE.Vector3(lerp(-0.6, -0.66, t), lerp(1, 0.86, t), lerp(-0.42, 0.78, t)).normalize();
    const tgt = new THREE.Vector3(0, lerp(0, 2.5, t), lerp(0, 1.4, t));
    keyLight.target.position.copy(tgt);
    keyLight.position.copy(tgt).addScaledVector(dir, 36);
    const half = lerp(7.6, 14.5, t);
    const cam = keyLight.shadow.camera;
    if (Math.abs(cam.right - half) > 0.001) {
      cam.left = -half;
      cam.right = half;
      cam.top = half;
      cam.bottom = -half;
      cam.updateProjectionMatrix();
    }
    keyLight.shadow.radius = (lightSize * (cam.far - cam.near)) / (2 * half);
  };

  const innerLight = new THREE.PointLight(theme.innerLight ?? 0xffc98a, 0, 4.2, 1.8);
  innerLight.position.set(...(theme.innerLightPos ?? [0, 2.4, -1.3]));
  scene.add(innerLight);

  const tableKind = theme.table ?? "walnut";
  const tableSize = phone || lite ? 1024 : 2048;
  const tableCanvas = makeTableCanvas(tableKind, tableSize, theme.tableBase);
  const isCloth = tableKind === "linen" || tableKind === "felt";
  const repeat = tableKind === "linen" ? 36 : tableKind === "felt" ? 22 : tableKind === "oak" ? 10 : 12;

  const tableMap = new THREE.CanvasTexture(tableCanvas);
  tableMap.colorSpace = THREE.SRGBColorSpace;
  tableMap.wrapS = tableMap.wrapT = THREE.RepeatWrapping;
  tableMap.repeat.set(repeat, repeat);
  tableMap.anisotropy = Q.maxAniso;

  const tableBump = new THREE.CanvasTexture(tableCanvas);
  tableBump.wrapS = tableBump.wrapT = THREE.RepeatWrapping;
  tableBump.repeat.set(repeat, repeat);

  const table = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 420),
    new THREE.MeshPhysicalMaterial({
      map: tableMap,
      bumpMap: tableBump,
      bumpScale: tableKind === "felt" ? 1.4 : isCloth ? 0.9 : 0.5,
      roughness: tableKind === "felt" ? 1 : isCloth ? 0.95 : tableKind === "oak" ? 0.52 : 0.6,
      metalness: 0,
      clearcoat: isCloth ? 0 : tableKind === "oak" ? 0.2 : 0.28,
      clearcoatRoughness: 0.4,
      sheen: tableKind === "felt" ? 0.9 : isCloth ? 0.5 : 0,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0xfff4e0),
      color: theme.tableTint ?? 0xffffff
    })
  );
  table.rotation.x = -Math.PI / 2;
  table.rotation.z = 0.06;
  table.receiveShadow = true;
  scene.add(table);

  const v = CARD;
  const card = new THREE.Group();
  scene.add(card);

  const stock = theme.stock ?? 0x1a2142;
  const stockEdge = theme.stockEdge ?? 0x2b3566;
  const layFlat = (m) => {
    m.rotation.x = -Math.PI / 2;
    return m;
  };

  const baseBoard = layFlat(
    board(v.W - 0.02, v.D - 0.03, {
      anchor: "center",
      thick: v.BASE_T,
      face: stock,
      edge: theme.sheetEdge ?? 0xf3ead6
    })
  );
  baseBoard.position.set(0, 0, -0.015);
  card.add(baseBoard);

  const spine = board(v.W, v.SP - 0.01, { thick: 0.04, face: stock, edge: stockEdge });
  spine.position.set(0, 0, -v.D / 2 - 0.04);
  card.add(spine);

  const floor = layFlat(new THREE.Group());
  floor.position.set(0, v.BASE_T, -v.D / 2 + v.STAGE / 2);
  card.add(floor);

  const cover = new THREE.Group();
  cover.position.set(0, v.SP, -v.D / 2);
  card.add(cover);

  const inner = new THREE.Group();
  inner.rotation.x = Math.PI / 2;
  cover.add(inner);

  const slot = new THREE.Group();
  slot.rotation.x = Math.PI / 2;
  slot.position.y = 0.065;
  cover.add(slot);

  const outer = new THREE.Group();
  outer.rotation.x = -Math.PI / 2;
  outer.position.set(0, 0.17, v.D / 2);
  cover.add(outer);

  const innerBoard = board(v.W, v.D, { thick: 0.04, face: stock, edge: stockEdge });
  innerBoard.position.z = -0.04;
  inner.add(innerBoard);

  const outerBoard = board(v.W, v.D, { anchor: "center", thick: 0.05, face: stock, edge: stockEdge });
  outerBoard.position.z = -0.05;
  outer.add(outerBoard);

  const popGroup = new THREE.Group();
  card.add(popGroup);

  const layers = [];
  const strutMat = paperMat({ color: theme.strut ?? 0xe9e0cc });
  const strutGeo = new THREE.BoxGeometry(1, 0.012, 1);
  strutGeo.translate(0, 0, 0.5);
  strutGeo.setAttribute("guv", new THREE.BufferAttribute(new Float32Array(strutGeo.attributes.position.count * 2), 2));

  function layer(depth, cfg = {}) {
    const hinge = new THREE.Group();
    const art = new THREE.Group();
    art.rotation.x = Math.PI / 2;
    hinge.add(art);
    popGroup.add(hinge);
    const entry = { depth, hinge, art, idx: layers.length, delay: cfg.delay ?? 0, struts: [] };
    layers.push(entry);
    for (const sCfg of cfg.struts || []) {
      const m = new THREE.Mesh(strutGeo, strutMat);
      m.castShadow = m.receiveShadow = true;
      m.scale.x = sCfg.w ?? 0.35;
      popGroup.add(m);
      entry.struts.push({ m, x: sCfg.x, y: sCfg.y });
    }
    return art;
  }

  // Sheet textures: downsized on mobile to prevent iOS Safari Canvas memory exhaustion
  const sheetW = phone || lite ? 2048 : 4096;
  const sheetH = Math.round((sheetW * v.SHEET_H) / v.SHEET_W);
  const sheetCanvas = mkCanvas(sheetW, sheetH);
  const sheetCtx = sheetCanvas.getContext("2d");
  const sheetBase = mkCanvas(sheetW, sheetH);
  const maskCanvas = mkCanvas(sheetW / 2, sheetH / 2);
  const maskCtx = maskCanvas.getContext("2d");
  const maskBase = mkCanvas(sheetW / 2, sheetH / 2);

  const sheetTex = new THREE.CanvasTexture(sheetCanvas);
  sheetTex.colorSpace = THREE.SRGBColorSpace;
  sheetTex.anisotropy = Q.maxAniso;

  const maskTex = new THREE.CanvasTexture(maskCanvas);
  maskTex.anisotropy = 4;

  const sheetFaceMat = paperMat({ map: sheetTex, mask: maskTex, bump: 0.012, grain: 0.22, alb: 0.38, noHolo: true });
  const sheetEdgeMat =
    theme.sheetEdge === "gilt"
      ? foilMat(0xe8c56e, 0.3)
      : paperMat({ color: theme.sheetEdge ?? 0xf3ead6 });

  function makePanel(w, h, sx, sy, backMat, backUvMode) {
    const geo = new THREE.BoxGeometry(w, v.PANEL_T, h);
    geo.translate(0, v.PANEL_T / 2, h / 2);
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const uv = geo.attributes.uv;
    const guv = new Float32Array(pos.count * 2);
    const ox = Math.random() * 5;
    const oy = Math.random() * 5;

    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      const ny = norm.getY(i);
      guv[2 * i] = px / 3 + ox;
      guv[2 * i + 1] = pz / 3 + oy;
      if (ny > 0.5) {
        uv.setXY(i, (sx + (px + w / 2) * 100) / v.SHEET_W, 1 - (sy + pz * 100) / v.SHEET_H);
      } else if (ny < -0.5) {
        if (backUvMode === "x") uv.setXY(i, (px + w / 2) / w, pz / h);
        else uv.setXY(i, 1 - (px + w / 2) / w, 1 - pz / h);
      }
    }
    geo.setAttribute("guv", new THREE.BufferAttribute(guv, 2));
    const mesh = new THREE.Mesh(geo, [
      sheetEdgeMat,
      sheetEdgeMat,
      sheetFaceMat,
      backMat,
      sheetEdgeMat,
      sheetEdgeMat
    ]);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }

  const gateRoot = new THREE.Group();
  card.add(gateRoot);

  const under = theme.underMaterials
    ? theme.underMaterials(Paper, opts.copyOverrides)
    : { flap: paperMat({ color: 0xf3ead6 }), door: paperMat({ color: 0xf3ead6 }) };

  const rowZ = -v.D / 2 + v.STAGE;
  const pt = v.PANEL_T;
  const bt = v.BASE_T;

  const topCenter = makePanel(10, v.ROW, 500, 0, under.door);
  topCenter.position.set(0, bt, rowZ);
  gateRoot.add(topCenter);

  const makeDoor = (side, parent, py, pz, sy, meshY) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 5, py, pz);
    parent.add(pivot);
    const panel = makePanel(5, v.ROW, side < 0 ? 0 : 1500, sy, under.door, "z");
    panel.position.set(side * 2.5, meshY, 0);
    pivot.add(panel);
    return pivot;
  };

  const doorY = (bt + 2 * pt + 0.004 + 0.002) / 2;
  const topLeftDoor = makeDoor(-1, gateRoot, doorY, rowZ, 0, -doorY + 0.002);
  const topRightDoor = makeDoor(1, gateRoot, doorY, rowZ, 0, -doorY + 0.002);

  const flapY = (bt + 4 * pt + 0.008 + 0.002) / 2;
  const flapPivot = new THREE.Group();
  flapPivot.position.set(0, flapY, v.D / 2);
  gateRoot.add(flapPivot);

  const botCenter = makePanel(10, v.ROW, 500, 440, under.flap, "x");
  botCenter.position.set(0, -flapY + 0.002, 0);
  flapPivot.add(botCenter);

  const botLeftDoor = makeDoor(-1, flapPivot, -flapY + 0.004 + pt, 0, 440, -pt - 0.002);
  const botRightDoor = makeDoor(1, flapPivot, -flapY + 0.004 + pt, 0, 440, -pt - 0.002);

  function commitSheet(drawDiffuse, drawMask) {
    sheetCtx.setTransform(1, 0, 0, 1, 0, 0);
    sheetCtx.globalCompositeOperation = "source-over";
    sheetCtx.drawImage(sheetBase, 0, 0);
    maskCtx.setTransform(1, 0, 0, 1, 0, 0);
    maskCtx.drawImage(maskBase, 0, 0);
    if (drawDiffuse) {
      sheetCtx.save();
      sheetCtx.scale(sheetW / v.SHEET_W, sheetH / v.SHEET_H);
      drawDiffuse(sheetCtx, sheetW / v.SHEET_W);
      sheetCtx.restore();
    }
    if (drawMask) {
      maskCtx.save();
      maskCtx.scale(sheetW / 2 / v.SHEET_W, sheetH / 2 / v.SHEET_H);
      drawMask(maskCtx, sheetW / 2 / v.SHEET_W);
      maskCtx.restore();
    }
    sheetTex.needsUpdate = true;
    maskTex.needsUpdate = true;
    dirty = true;
  }

  function setBakedSheet(diffuseImg, maskImg) {
    sheetCtx.setTransform(1, 0, 0, 1, 0, 0);
    sheetCtx.globalCompositeOperation = "source-over";
    sheetCtx.drawImage(sheetBase, 0, 0);
    if (diffuseImg) {
      sheetCtx.drawImage(diffuseImg, 0, 0, sheetW, sheetH);
    }
    maskCtx.setTransform(1, 0, 0, 1, 0, 0);
    maskCtx.drawImage(maskBase, 0, 0);
    if (maskImg) {
      maskCtx.drawImage(maskImg, 0, 0, sheetW / 2, sheetH / 2);
    }
    sheetTex.needsUpdate = true;
    maskTex.needsUpdate = true;
    dirty = true;
  }

  // Confetti
  const confettiCount = reduced ? 80 : 280;
  const zeroGuv = (g) => {
    g.setAttribute("guv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    return g;
  };
  const confCfg = Array.isArray(theme.confetti) ? { cols: theme.confetti } : theme.confetti || {};
  const shapeCoords = {
    plane: [
      [-0.13, 0.02],
      [0.13, 0.1],
      [0.03, -0.1],
      [-0.01, -0.02]
    ],
    leaf: [
      [-0.12, 0],
      [-0.05, 0.055],
      [0.04, 0.06],
      [0.12, 0],
      [0.04, -0.06],
      [-0.05, -0.055]
    ],
    pennant: [
      [-0.1, 0.08],
      [0.1, 0.08],
      [0, -0.11]
    ],
    heart: [
      [0, -0.1],
      [-0.1, 0],
      [-0.1, 0.06],
      [-0.05, 0.1],
      [0, 0.06],
      [0.05, 0.1],
      [0.1, 0.06],
      [0.1, 0]
    ]
  }[confCfg.shape];

  const geoStrip = zeroGuv(new THREE.PlaneGeometry(0.2, 0.11));
  const geoDot = zeroGuv(new THREE.CircleGeometry(0.075, 12));
  const geoSpecial = (() => {
    const s = new THREE.Shape();
    if (shapeCoords) {
      shapeCoords.forEach((p, idx) => (idx ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])));
    } else if (confCfg.shape === "snowflake") {
      for (let i = 0; i < 24; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 12;
        const r = i % 2 ? 0.036 : i % 4 === 0 ? 0.13 : 0.088;
        if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
    } else if (confCfg.shape === "blossom") {
      for (let i = 0; i < 15; i++) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 15;
        const r = i % 3 === 1 ? 0.11 : i % 3 === 2 ? 0.095 : 0.042;
        if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
    } else {
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? 0.045 : 0.11;
        if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
    }
    s.closePath();
    return zeroGuv(new THREE.ShapeGeometry(s));
  })();

  const snowfallMode = confCfg.mode === "snowfall";
  const fireworksMode = confCfg.mode === "fireworks";
  const snowPuffGeo = snowfallMode ? zeroGuv(new THREE.CircleGeometry(0.052, 10)) : geoDot;
  const geoStreamer = fireworksMode
    ? (() => {
        const g = new THREE.PlaneGeometry(0.085, 0.72, 1, 10);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const y = p.getY(i);
          const u = (y + 0.36) / 0.72;
          p.setZ(i, Math.sin(u * Math.PI * 3.0) * 0.09);
          p.setX(i, p.getX(i) + Math.cos(u * Math.PI * 2.5) * 0.045);
        }
        g.computeVertexNormals();
        return zeroGuv(g);
      })()
    : null;
  const geoSpark = fireworksMode
    ? (() => {
        const s = new THREE.Shape();
        s.moveTo(0, -0.18);
        s.lineTo(0.032, 0.02);
        s.lineTo(0, 0.18);
        s.lineTo(-0.032, 0.02);
        s.closePath();
        return zeroGuv(new THREE.ShapeGeometry(s));
      })()
    : null;

  const specialMat =
    confCfg.shapeColor !== undefined
      ? paperMat({ color: confCfg.shapeColor, side: THREE.DoubleSide, nocache: true })
      : glitterMat(confCfg.glitter ?? 0xfff0c4).clone();
  specialMat.side = THREE.DoubleSide;

  const confMeshes = snowfallMode
    ? [
        new THREE.InstancedMesh(geoSpecial, paperMat({ color: 0xffffff, side: THREE.DoubleSide, nocache: true }), confettiCount),
        new THREE.InstancedMesh(snowPuffGeo, paperMat({ color: 0xffffff, side: THREE.DoubleSide, nocache: true }), confettiCount),
        new THREE.InstancedMesh(geoSpecial, glitterMat(confCfg.glitter ?? 0xeaf6ff).clone(), confettiCount),
        new THREE.InstancedMesh(geoSpecial, specialMat, confettiCount)
      ]
    : fireworksMode
    ? [
        new THREE.InstancedMesh(geoStreamer, paperMat({ color: 0xffffff, side: THREE.DoubleSide, nocache: true }), confettiCount),
        new THREE.InstancedMesh(geoSpark, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false }), confettiCount),
        new THREE.InstancedMesh(
          geoStreamer,
          paperMat({
            color: confCfg.foil ?? 0xffe3a0,
            metal: 1,
            rough: 0.22,
            grain: 0.04,
            sheen: 0,
            spec: 1,
            side: THREE.DoubleSide,
            nocache: true
          }),
          confettiCount
        ),
        new THREE.InstancedMesh(geoSpecial, glitterMat(confCfg.glitter ?? 0xffe69a).clone(), confettiCount)
      ]
    : [
        new THREE.InstancedMesh(geoStrip, paperMat({ color: 0xffffff, side: THREE.DoubleSide, nocache: true }), confettiCount),
        new THREE.InstancedMesh(geoDot, paperMat({ color: 0xffffff, side: THREE.DoubleSide, nocache: true }), confettiCount),
        new THREE.InstancedMesh(
          geoStrip,
          paperMat({
            color: confCfg.foil ?? 0xffe6a8,
            metal: 1,
            rough: 0.26,
            grain: 0.05,
            sheen: 0,
            spec: 1,
            side: THREE.DoubleSide,
            nocache: true
          }),
          confettiCount
        ),
        new THREE.InstancedMesh(geoSpecial, specialMat, confettiCount)
      ];
  if (snowfallMode) confMeshes[2].material.side = THREE.DoubleSide;
  if (fireworksMode) confMeshes[3].material.side = THREE.DoubleSide;

  const rand = rng(99);
  const confCols = (confCfg.cols ?? [0xd8324a, 0xf2b54b, 0x2f8f83, 0xf4eee0, 0xe8735a, 0x3b56a8]).map(
    (c) => new THREE.Color(c)
  );
  const confData = [];
  const confCounts = [0, 0, 0, 0];
  const offCard = (x, z) => x < -10.5 || x > 10.5 || z < -4.6 || z > 8.4;

  for (let i = 0; i < confettiCount; i++) {
    const resting = i % 3 === 0;
    let m = snowfallMode
      ? [0, 3, 2, 0, 1, 3, 2, 0][i % 8]
      : fireworksMode
      ? [0, 1, 2, 1, 0, 2, 3, 1][i % 8]
      : [0, 1, 0, 2, 1, 0, 3, 2][i % 8];
    if (fireworksMode && resting && m === 1) m = 2;
    const spinScale = snowfallMode ? 0.35 : 1;
    const item = {
      m,
      idx: confCounts[m]++,
      resting,
      p: new THREE.Vector3(),
      v: new THREE.Vector3(),
      e: new THREE.Euler(rand() * 6, rand() * 6, rand() * 6),
      w: new THREE.Vector3((rand() - 0.5) * 14 * spinScale, (rand() - 0.5) * 14 * spinScale, (rand() - 0.5) * 14 * spinScale),
      s: fireworksMode && m === 1 ? 0.9 + rand() * 0.7 : 0.7 + rand() * 0.7,
      live: false,
      land: 0,
      age: 0,
      life: 1.5 + rand() * 0.9,
      sc: 1,
      ph: rand() * 6.3
    };
    if (resting) {
      let px, pz;
      let guard = 0;
      do {
        const a = rand() * 6.283;
        const r = 4.5 + rand() * 9;
        px = Math.cos(a) * r;
        pz = 1.2 + Math.sin(a) * r;
      } while (!offCard(px, pz) && guard++ < 40);
      if (!offCard(px, pz)) px = (rand() < 0.5 ? -1 : 1) * (10.8 + rand() * 2.5);
      item.p.set(px, 0.006 + rand() * 0.01, pz);
      item.e.set(-Math.PI / 2 + (rand() - 0.5) * 0.16, 0, rand() * 6.3);
    } else {
      item.sc = 0;
    }
    if (m < 2) {
      const col = confCols[i % confCols.length];
      confMeshes[m].setColorAt(item.idx, fireworksMode && m === 1 ? col.clone().multiplyScalar(2.4) : col);
    }
    confData.push(item);
  }
  confMeshes.forEach((im, idx) => {
    im.count = confCounts[idx];
    im.castShadow = !(fireworksMode && idx === 1);
    im.receiveShadow = idx < 2 && !(fireworksMode && idx === 1);
    im.frustumCulled = false;
    scene.add(im);
  });

  const dummy = new THREE.Object3D();
  const upVec = new THREE.Vector3(0, 1, 0);
  const tmpDir = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  function syncConfetti() {
    for (const c of confData) {
      dummy.position.copy(c.p);
      dummy.rotation.copy(c.e);
      dummy.scale.setScalar(c.s * c.sc);
      dummy.updateMatrix();
      confMeshes[c.m].setMatrixAt(c.idx, dummy.matrix);
    }
    for (const im of confMeshes) im.instanceMatrix.needsUpdate = true;
  }

  const fireworkShells = [
    new THREE.Vector3(-3.8, 7.4, -2.0),
    new THREE.Vector3(0.0, 9.0, -2.4),
    new THREE.Vector3(3.8, 7.6, -1.8)
  ];

  function burst(origin = new THREE.Vector3(0, 2.5, -2.2), power = 1) {
    if (reduced) return;
    let shellIdx = 0;
    for (const c of confData) {
      if (c.resting) continue;
      c.live = true;
      c.land = 0;
      c.age = 0;
      c.sc = 1;
      if (snowfallMode) {
        c.p.set((rand() - 0.5) * 18, 7.5 + rand() * 7.5, -3.5 + rand() * 9.5);
        c.v.set((rand() - 0.5) * 1.4, -(0.9 + rand() * 1.3), (rand() - 0.5) * 1.0).multiplyScalar(power);
      } else if (fireworksMode) {
        const ctr = fireworkShells[shellIdx++ % fireworkShells.length];
        const theta = rand() * 6.2832;
        const cosPhi = rand() * 2 - 1;
        const sinPhi = Math.sqrt(Math.max(0, 1 - cosPhi * cosPhi));
        const spd = (c.m === 1 || c.m === 3 ? 6.8 + rand() * 6.2 : 5.2 + rand() * 5.2) * power;
        c.p.copy(ctr).add(new THREE.Vector3((rand() - 0.5) * 0.35, (rand() - 0.5) * 0.35, (rand() - 0.5) * 0.35));
        c.v.set(sinPhi * Math.cos(theta) * spd, cosPhi * spd + 1.8, sinPhi * Math.sin(theta) * spd);
      } else {
        c.p.copy(origin).add(new THREE.Vector3((rand() - 0.5) * 5, rand() * 1.5, (rand() - 0.5) * 0.6));
        const ang = (rand() - 0.5) * 2.4;
        const vy = 9 + rand() * 9;
        c.v.set(Math.sin(ang) * (4 + rand() * 9), vy, 1.5 + rand() * 7.5).multiplyScalar(power);
      }
    }
  }

  function tickConfetti(dt, t) {
    let changed = false;
    for (const c of confData) {
      if (!c.live) {
        if (c.land > 0 && c.sc > 0 && c.onCard) {
          c.land += dt;
          if (c.land > (snowfallMode ? 2.4 : fireworksMode ? 2.2 : 2)) {
            c.sc = Math.max(0, c.sc - dt * (snowfallMode ? 1.8 : 2.5));
            changed = true;
          }
        }
        continue;
      }
      changed = true;
      if (fireworksMode && (c.m === 1 || c.m === 3)) {
        c.age += dt;
        if (c.age >= c.life) {
          c.live = false;
          c.sc = 0;
          continue;
        }
        c.v.y -= 7.2 * dt;
        c.v.multiplyScalar(Math.exp(-2.1 * dt));
        const fadeStart = c.life * 0.55;
        c.sc = c.age > fadeStart ? clamp(1 - (c.age - fadeStart) / (c.life - fadeStart)) : 1;
        c.p.addScaledVector(c.v, dt);
        if (c.v.lengthSq() > 1e-4) {
          tmpDir.copy(c.v).normalize();
          tmpQuat.setFromUnitVectors(upVec, tmpDir);
          c.e.setFromQuaternion(tmpQuat);
        }
        continue;
      }
      if (snowfallMode) {
        c.v.y -= 1.8 * dt;
        const drag = Math.exp(-0.55 * dt);
        c.v.multiplyScalar(drag);
        c.v.x += Math.sin(t * 2.1 + c.ph) * 1.6 * dt;
        c.v.z += Math.cos(t * 1.7 + c.ph) * 1.2 * dt;
        if (c.v.y < -2.2) c.v.y = -2.2;
      } else if (fireworksMode) {
        c.v.y -= 9.5 * dt;
        const drag = Math.exp(-1.5 * dt);
        c.v.multiplyScalar(drag);
        c.v.x += Math.sin(t * 4.5 + c.ph) * 2.4 * dt;
        c.v.z += Math.cos(t * 3.8 + c.ph) * 2.0 * dt;
        if (c.v.y < -2.5) c.v.y = -2.5;
      } else {
        c.v.y -= 16 * dt;
        const drag = Math.exp(-1.9 * dt);
        c.v.multiplyScalar(drag);
        c.v.x += Math.sin(t * 5 + c.ph) * 2.2 * dt;
        c.v.z += Math.cos(t * 4.3 + c.ph) * 2.2 * dt;
        if (c.v.y < -2.6) c.v.y = -2.6;
      }
      c.p.addScaledVector(c.v, dt);
      c.e.x += c.w.x * dt;
      c.e.y += c.w.y * dt;
      c.e.z += c.w.z * dt;
      const onCard = !offCard(c.p.x, c.p.z);
      const floorY = onCard ? (c.p.z < -0.9 ? 0.06 : 0.09) : 0.008;
      if (c.p.y <= floorY && c.v.y < 0) {
        c.p.y = floorY + (c.idx % 7) * 0.0015;
        c.live = false;
        c.land = 0.001;
        c.onCard = onCard;
        c.e.set(-Math.PI / 2 + (rand() - 0.5) * 0.12, 0, c.e.z);
      }
    }
    if (changed) syncConfetti();
    return changed;
  }

  function settleConfetti(openNow) {
    for (const c of confData) {
      if (!c.resting) {
        c.live = false;
        c.sc = 0;
        c.land = 0;
      }
    }
    if (openNow && !reduced) {
      burst();
      const steps = snowfallMode ? 120 : fireworksMode ? 80 : 260;
      for (let i = 0; i < steps; i++) tickConfetti(1 / 30, i / 30);
    }
    syncConfetti();
  }
  syncConfetti();

  // Floating dust / snow motes
  const dustCount = 110;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSeeds = [];
  for (let i = 0; i < dustCount; i++) {
    dustSeeds.push([(rand() - 0.5) * 26, 0.6 + rand() * 9, -5 + rand() * 14, rand() * 6.3, 0.15 + rand() * 0.3]);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustTex = (() => {
    const c = mkCanvas(32, 32);
    const gctx = c.getContext("2d");
    const grad = gctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.4, "rgba(255,255,255,.35)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  })();
  const dustMat = new THREE.PointsMaterial({
    size: 0.11,
    map: dustTex,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: new THREE.Color(theme.dust ?? 0xffe2b0).multiplyScalar(0.55),
    opacity: 1,
    fog: false
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  scene.add(dustPoints);

  // Postprocessing composer
  const composer = new EffectComposer(renderer, {
    frameBufferType: THREE.HalfFloatType,
    multisampling: phone || lite ? 0 : 4
  });
  composer.addPass(new RenderPass(scene, camera));

  const n8aoPass = new N8AOPostPass(scene, camera, 2, 2);
  Object.assign(n8aoPass.configuration, {
    aoRadius: 0.9,
    intensity: theme.aoIntensity ?? 2.8,
    distanceFalloff: 1,
    halfRes: true,
    depthAwareUpsampling: true,
    aoSamples: phone ? 8 : 16,
    denoiseSamples: phone ? 4 : 8,
    denoiseRadius: 10,
    color: new THREE.Color(theme.aoTint ?? 0x0a0612),
    gammaCorrection: false
  });
  composer.addPass(n8aoPass);
  if (lite) n8aoPass.enabled = false;

  let dof = null;
  let dofPass = null;
  if (!phone && !lite) {
    dof = new DepthOfFieldEffect(camera, {
      focusDistance: 30,
      focusRange: 6,
      bokehScale: 1.7,
      resolutionScale: 0.75
    });
    dofPass = new EffectPass(camera, dof);
    composer.addPass(dofPass);
  }

  const bloom = new BloomEffect({
    luminanceThreshold: 1.35,
    luminanceSmoothing: 0.3,
    mipmapBlur: true,
    intensity: theme.bloom ?? 1,
    radius: 0.72
  });
  const toneMap = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
  const vignette = new VignetteEffect({ darkness: theme.vignette ?? 0.62, offset: 0.3 });
  const noise = new NoiseEffect({ blendFunction: BlendFunction.OVERLAY, premultiply: false });
  noise.blendMode.opacity.value = 0.07;
  const fxList = [bloom, toneMap, vignette, noise];
  if (phone) fxList.push(new SMAAEffect());
  composer.addPass(new EffectPass(camera, ...fxList));

  // Animation & camera state
  const st = { p: 0, target: 0, sign: 0, signTarget: 0, t: 0, open: 0, reduced, phone, door: 0 };
  let doorT = 0;
  let doorCb = null;
  let dirty = true;
  let viewW = 2;
  let viewH = 2;
  let lastTickP = -1;

  const orb = { az: 0, el: 0, zoom: 1, vaz: 0, vel: 0, px: 0, py: 0 };
  const signView = { cx: 1000, cy: 440, z: 0.5 };
  const listeners = { frame: [], state: [] };
  const clickables = [];

  function coverCurve(p) {
    let o = easeInOut(clamp(p / 0.42));
    if (p > 0.42) {
      const rem = p - 0.42;
      o += 0.035 * Math.sin(rem * 46) * Math.exp(-rem * 13);
    }
    return o;
  }

  const pops = (p, a, b, s = 1.4) => easeOutBack(clamp((p - a) / (b - a)), s);

  function poseCard(p) {
    const o = coverCurve(p);
    const ang = (o * Math.PI) / 2;
    st.open = o;
    cover.rotation.x = -ang;
    const zK = lerp(0.1, 1, smooth(0.05, 0.6, o));
    popGroup.visible = p > 0.004;

    for (const lyr of layers) {
      const lift = (1 - smooth(0.25, 0.9, o)) * (0.14 + lyr.idx * 0.012);
      lyr.hinge.position.set(0, v.BASE_T + lift, -v.D / 2 + lyr.depth * zK);
      lyr.hinge.rotation.x = -ang;
      lyr.art.scale.z = lerp(0.12, 1, smooth(0.3, 0.95, o));
      for (const s of lyr.struts) {
        const sy = Math.max(0.1, s.y - (v.SP - v.BASE_T));
        const ay = v.SP + sy * Math.sin(ang);
        const az = -v.D / 2 + sy * Math.cos(ang);
        const ty = v.BASE_T + lift + s.y * Math.sin(ang);
        const tz = -v.D / 2 + lyr.depth * zK + s.y * Math.cos(ang);
        s.m.position.set(s.x, ay, az);
        s.m.lookAt(card.localToWorld(new THREE.Vector3(s.x, ty, tz)));
        s.m.scale.z = Math.hypot(ty - ay, tz - az);
        s.m.visible = o > 0.02;
      }
    }

    const flapP = easeInOut(clamp((p - 0.44) / 0.28));
    const leftP = easeInOut(clamp((p - 0.68) / 0.29)) * (1 - st.door);
    const rightP = easeInOut(clamp((p - 0.72) / 0.28)) * (1 - st.door);
    const curl = (1 - st.sign) * 0.035;

    flapPivot.rotation.x = -(1 - flapP) * Math.PI;
    const la = (1 - leftP) * Math.PI + leftP * curl;
    const ra = (1 - rightP) * Math.PI + rightP * curl;
    topLeftDoor.rotation.z = -la;
    botLeftDoor.rotation.z = -la;
    topRightDoor.rotation.z = ra;
    botRightDoor.rotation.z = ra;

    updateKeyLight(smooth(0.05, 0.5, p));
    innerLight.intensity = (theme.innerLightK ?? 14) * smooth(0.3, 0.8, p);
  }

  const tmpCam = new THREE.PerspectiveCamera();
  function fitPoints(pts, az, el, baseTarget, fovDeg, aspect, pad, insets) {
    const dir = new THREE.Vector3(
      Math.sin(az) * Math.cos(el),
      Math.sin(el),
      Math.cos(az) * Math.cos(el)
    );
    const look = dir.clone().negate();
    const right = new THREE.Vector3().crossVectors(look, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, look);
    const tanY = Math.tan((fovDeg * Math.PI) / 360);
    const tanX = tanY * aspect;
    const minX = -1 + 2 * insets.l;
    const maxX = 1 - 2 * insets.r;
    const minY = -1 + 2 * insets.b;
    const maxY = 1 - 2 * insets.t;
    const tgt = baseTarget.clone();
    let dist = 30;

    for (let it = 0; it < 5; it++) {
      let x0 = 1e9,
        x1 = -1e9,
        y0 = 1e9,
        y1 = -1e9;
      for (const p of pts) {
        const rel = p.clone().sub(tgt);
        const z = dist - rel.dot(dir);
        const sx = rel.dot(right) / (z * tanX);
        const sy = rel.dot(up) / (z * tanY);
        x0 = Math.min(x0, sx);
        x1 = Math.max(x1, sx);
        y0 = Math.min(y0, sy);
        y1 = Math.max(y1, sy);
      }
      const scale = Math.max((x1 - x0) / (maxX - minX), (y1 - y0) / (maxY - minY)) * pad;
      const dx = (x0 + x1) / 2 - (minX + maxX) / 2;
      const dy = (y0 + y1) / 2 - (minY + maxY) / 2;
      tgt.addScaledVector(right, dx * dist * tanX).addScaledVector(up, dy * dist * tanY);
      dist *= scale;
    }
    return { tgt, dir, dist };
  }

  const closedPts = [];
  for (const x of [-5, 5]) for (const z of [-3.6, 3.5]) for (const y of [0, 1]) closedPts.push(new THREE.Vector3(x, y, z));

  const openPtsWide = [];
  const openPtsPort = [];
  const ext = theme.extents ?? { top: 9.2, side: 6.6, sideY: 5.2 };
  for (const x of [-8.6, 8.6]) for (const z of [-0.9, 7.3]) openPtsWide.push(new THREE.Vector3(x, 0, z));
  for (const x of [-ext.side, ext.side]) openPtsWide.push(new THREE.Vector3(x, ext.sideY, -3.5));
  for (const x of [-3, 3]) openPtsWide.push(new THREE.Vector3(x, ext.top, -3.5));
  for (const x of [-5.4, 5.4]) openPtsPort.push(new THREE.Vector3(x, 0.2, -3.5), new THREE.Vector3(x, ext.sideY, -3.5));
  for (const x of [-3, 3]) openPtsPort.push(new THREE.Vector3(x, ext.top, -3.5));
  for (const x of [-5, 5]) openPtsPort.push(new THREE.Vector3(x, 0, 3.6));

  let closedCam = null;
  let openCam = null;
  const insets = { l: 0, r: 0, t: 0.02, b: 0.1 };

  function updateFraming() {
    const aspect = viewW / viewH;
    const port = aspect < 0.9;
    closedCam = fitPoints(closedPts, -0.14, (62 * Math.PI) / 180, new THREE.Vector3(0, 0.4, 0), 26, aspect, port ? 1.1 : 1.2, insets);
    openCam = fitPoints(
      port ? openPtsPort : openPtsWide,
      0,
      ((port ? 24 : 21) * Math.PI) / 180,
      new THREE.Vector3(0, 3, 0.5),
      26,
      aspect,
      port ? 1.03 : 1.06,
      insets
    );
  }

  function evalStageCam(p, out) {
    const k = 1 - Math.pow(1 - clamp(p / 0.6), 2.6);
    const baseAz = lerp(-0.14, 0, k);
    const baseEl = (lerp(62, viewW / viewH < 0.9 ? 24 : 21, k) * Math.PI) / 180;
    const zoom = orb.zoom;
    const az = baseAz + orb.az + orb.px * 0.05 + Math.sin(st.t * 0.13) * 0.018 * (reduced ? 0 : 1);
    const el = clamp(baseEl + orb.el + orb.py * 0.03 + Math.sin(st.t * 0.17 + 1) * 0.008 * (reduced ? 0 : 1), 0.1, 1.45);
    const tgt = closedCam.tgt.clone().lerp(openCam.tgt, k);
    const dist = lerp(closedCam.dist, openCam.dist, k) * zoom;
    if (zoom < 1) {
      tgt.lerp(new THREE.Vector3(0, lerp(0.5, 3.2, k), lerp(0, -1.6, k)), clamp((1 - zoom) * 1.6));
    }
    const vDir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    out.pos.copy(tgt).addScaledVector(vDir, dist);
    tmpCam.position.copy(out.pos);
    tmpCam.up.set(0, 1, 0);
    tmpCam.lookAt(tgt);
    out.quat.copy(tmpCam.quaternion);
    out.fov = 26;
    out.focus = dist;
    return out;
  }

  const overheadQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  function evalSignCam(out) {
    const wx = (signView.cx - 1000) / 100;
    const wz = signView.cy / 100 - 0.9;
    out.pos.set(wx, SIGN_DIST + 0.05, wz);
    out.quat.copy(overheadQuat);
    out.fov = (2 * Math.atan(viewH / (2 * signView.z * 100 * SIGN_DIST)) * 180) / Math.PI;
    out.focus = SIGN_DIST;
    return out;
  }

  const stagePose = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), fov: 26 };
  const signPose = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), fov: 26 };

  function syncCamera() {
    evalStageCam(st.p, stagePose);
    const s = easeInOut(st.sign);
    if (s > 0) {
      evalSignCam(signPose);
      camera.position.lerpVectors(stagePose.pos, signPose.pos, s);
      camera.quaternion.slerpQuaternions(stagePose.quat, signPose.quat, s);
      camera.fov = Math.exp(lerp(Math.log(stagePose.fov), Math.log(signPose.fov), s));
    } else {
      camera.position.copy(stagePose.pos);
      camera.quaternion.copy(stagePose.quat);
      camera.fov = stagePose.fov;
    }
    const camDist = camera.position.length();
    scene.fog.near = camDist + (theme.fog?.[0] ?? 16);
    scene.fog.far = camDist + (theme.fog?.[1] ?? 58);
    camera.near = Math.max(1, camDist * 0.25);
    camera.far = camDist + 120;
    camera.aspect = viewW / viewH;
    camera.updateProjectionMatrix();

    if (dof) {
      const fPt = new THREE.Vector3(0, lerp(0.5, 2.6, st.open), lerp(0, -1.9, st.open));
      const fDist = lerp(stagePose.pos.distanceTo(fPt), SIGN_DIST, s);
      dof.cocMaterial.copyCameraSettings(camera);
      dof.cocMaterial.worldFocusDistance = fDist;
      dof.cocMaterial.worldFocusRange = lerp(7, 16, smooth(0, 0.6, st.p)) * lerp(1, 6, s);
      dof.bokehScale = 1.7 * (1 - s);
      dofPass.enabled = s < 0.98;
    }
    dustMat.opacity = 1 - s;
  }

  function resize() {
    if (disposed) return;
    const rect = canvas.getBoundingClientRect();
    viewW = Math.max(2, Math.round(rect.width));
    viewH = Math.max(2, Math.round(rect.height));
    const dpr = st.sign > 0.5 ? baseDpr : baseDpr * resScale;
    renderer.setPixelRatio(dpr);
    renderer.setSize(viewW, viewH, false);
    composer.setSize(viewW, viewH);
    updateFraming();
    dirty = true;
    renderNow();
  }

  function setInsets(next) {
    Object.assign(insets, next);
    updateFraming();
    dirty = true;
  }

  let lastFrameTime = performance.now();
  let running = true;
  let disposed = false;
  let rafId = 0;
  let fpsTimer = 0;
  let fpsCount = 0;
  let warmup = 0;
  let downgradeStage = 0;

  function step(dt) {
    st.t += dt;
    if (st.p !== st.target) {
      const dir = Math.sign(st.target - st.p);
      const dur = reduced ? 0.6 : dir > 0 ? OPEN_DUR : CLOSE_DUR;
      const prev = st.p;
      st.p = clamp(st.p + (dir * dt) / dur, Math.min(prev, st.target), Math.max(prev, st.target));
      if (dir > 0 && prev < 0.36 && st.p >= 0.36) burst();
      if (st.p === st.target) listeners.state.forEach((fn) => fn(st));
      dirty = true;
    }
    if (st.sign !== st.signTarget) {
      const dir = Math.sign(st.signTarget - st.sign);
      const prev = st.sign;
      st.sign = clamp(st.sign + (dir * dt) / (reduced ? 0.3 : SIGN_DUR), Math.min(prev, st.signTarget), Math.max(prev, st.signTarget));
      if (st.sign === st.signTarget) {
        listeners.state.forEach((fn) => fn(st));
        if (st.sign === 1 || st.sign === 0) resize();
      }
      dirty = true;
    }
    if (doorT > 0) {
      doorT += dt / (reduced ? 0.5 : 1.7);
      if (doorT >= 0.5 && doorCb) {
        const cb = doorCb;
        doorCb = null;
        cb();
      }
      st.door = doorT >= 1 ? 0 : easeInOut(Math.sin(Math.PI * doorT));
      if (doorT >= 1) doorT = 0;
      dirty = true;
    }

    orb.az += orb.vaz * dt;
    orb.el += orb.vel * dt;
    const damp = Math.exp(-6 * dt);
    orb.vaz *= damp;
    orb.vel *= damp;
    if (!dragging && st.p !== 0 && st.p !== 1) {
      const rec = 1 - Math.exp(-1.2 * dt);
      orb.az = lerp(orb.az, 0, rec);
      orb.el = lerp(orb.el, 0, rec);
    }

    if (st.sign < 1) {
      poseCard(st.p);
      if ((!reduced || lastTickP !== st.p) && theme.tick) theme.tick(st.t, st, engine);
      lastTickP = st.p;
      if (tickConfetti(dt, st.t)) dirty = true;
      if (!reduced) {
        for (let i = 0; i < dustCount; i++) {
          const s = dustSeeds[i];
          dustPos[3 * i] = s[0] + Math.sin(st.t * s[4] + s[3]) * 1.2;
          dustPos[3 * i + 1] = s[1] + Math.sin(st.t * s[4] * 0.7 + s[3] * 2) * 0.5;
          dustPos[3 * i + 2] = s[2] + Math.cos(st.t * s[4] * 0.8 + s[3]) * 1;
        }
        dustGeo.attributes.position.needsUpdate = true;
        dirty = true;
      }
    }
    listeners.frame.forEach((fn) => fn(dt, st));
  }

  function renderNow() {
    if (disposed) return;
    syncCamera();
    composer.render();
    dirty = false;
  }

  function loop(now) {
    if (!running || disposed) return;
    rafId = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;
    if (!shots) {
      step(dt);
      if (dirty || (st.sign < 1 && !reduced)) renderNow();
      if (st.sign === 0 && !document.hidden) {
        warmup += dt;
        if (warmup > 3) {
          fpsTimer += dt;
          fpsCount++;
          if (fpsTimer > 2) {
            const fps = fpsCount / fpsTimer;
            fpsTimer = fpsCount = 0;
            if (fps < 25 && downgradeStage < 5) {
              downgradeStage++;
              if (downgradeStage === 1) n8aoPass.enabled = false;
              else {
                resScale = Math.max(0.6, resScale * 0.88);
                resize();
              }
              warmup = 1.5;
            }
          }
        }
      }
    }
  }

  let dragging = false;
  let dragDist = 0;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function pickClickable(ev) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -(((ev.clientY - rect.top) / rect.height) * 2 - 1));
    raycaster.setFromCamera(ndc, camera);
    for (const c of clickables) {
      if ((!c.when || c.when(st)) && raycaster.intersectObject(c.obj, true).length) return c;
    }
    return null;
  }

  const pointers = new Map();
  let pinchDist0 = 0;
  let pinchZoom0 = 1;

  const onPointerDown = (ev) => {
    if (st.sign > 0) return;
    if (ev.isPrimary) pointers.clear();
    pointers.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (pointers.size === 2) {
      const pts = [...pointers.values()];
      pinchDist0 = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
      pinchZoom0 = orb.zoom;
    }
    dragging = true;
    dragDist = 0;
    try {
      canvas.setPointerCapture(ev.pointerId);
    } catch {}
  };

  const onPointerMove = (ev) => {
    if (st.sign > 0) return;
    const rect = canvas.getBoundingClientRect();
    if (ev.pointerType === "mouse") {
      orb.px = lerp(orb.px, ((ev.clientX - rect.left) / rect.width) * 2 - 1, 0.2);
      orb.py = lerp(orb.py, ((ev.clientY - rect.top) / rect.height) * 2 - 1, 0.2);
    }
    if (!dragging || !pointers.has(ev.pointerId)) {
      if (ev.pointerType === "mouse" && !dragging) {
        canvas.style.cursor = pickClickable(ev) || st.p === 0 ? "pointer" : "grab";
      }
      return;
    }
    const prev = pointers.get(ev.pointerId);
    const dx = ev.clientX - prev[0];
    const dy = ev.clientY - prev[1];
    pointers.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (pointers.size === 2) {
      const pts = [...pointers.values()];
      const d = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
      orb.zoom = clamp((pinchZoom0 * pinchDist0) / Math.max(d, 1), 0.45, 1.25);
      return;
    }
    dragDist += Math.abs(dx) + Math.abs(dy);
    orb.az = clamp(orb.az - dx * 0.0045, -0.9, 0.9);
    orb.el = clamp(orb.el + dy * 0.003, -0.26, 0.55);
    orb.vaz = -dx * 0.12;
    orb.vel = dy * 0.06;
  };

  const onPointerUp = (ev) => {
    if (!pointers.has(ev.pointerId)) return;
    pointers.delete(ev.pointerId);
    if (!pointers.size) {
      dragging = false;
      if (!(st.sign > 0) && dragDist < (ev.pointerType === "touch" ? 22 : 8)) {
        const hit = pickClickable(ev);
        if (hit) hit.fn(st, engine);
        else if (st.p === 0 && st.target === 0) engine.open();
      }
    }
  };

  const onWheel = (ev) => {
    if (st.sign > 0) return;
    ev.preventDefault();
    orb.zoom = clamp(orb.zoom * Math.exp(ev.deltaY * 0.0012), 0.45, 1.25);
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });

  const resizeObs = new ResizeObserver(() => resize());
  resizeObs.observe(canvas);

  const engine = {
    K: Paper,
    CARD,
    THREE,
    scene,
    camera,
    renderer,
    st,
    card,
    cover,
    floor,
    inner,
    slot,
    outer,
    layer,
    pops,
    burst,
    key: keyLight,
    innerLight,
    sheet: {
      ctx: sheetCtx,
      base: sheetBase,
      maskBase,
      commit: commitSheet,
      setBaked: setBakedSheet,
      W: sheetW,
      H: sheetH
    },
    addClick(obj, fn, when) {
      clickables.push({ obj, fn, when });
    },
    on(evt, fn) {
      listeners[evt].push(fn);
    },
    open() {
      if (!(st.sign > 0)) {
        st.target = 1;
        listeners.state.forEach((fn) => fn(st));
      }
    },
    close() {
      st.signTarget = 0;
      st.target = 0;
      listeners.state.forEach((fn) => fn(st));
    },
    toggle() {
      if (st.target) engine.close();
      else engine.open();
    },
    enterSign() {
      if (st.p < 1) st.target = 1;
      st.signTarget = 1;
      for (const c of confData) {
        if (!c.resting && !offCard(c.p.x, c.p.z)) {
          c.live = false;
          c.sc = 0;
        }
      }
      syncConfetti();
      listeners.state.forEach((fn) => fn(st));
    },
    exitSign() {
      st.signTarget = 0;
      listeners.state.forEach((fn) => fn(st));
    },
    setSignView(cx, cy, z) {
      signView.cx = cx;
      signView.cy = cy;
      signView.z = z;
      dirty = true;
    },
    flipDoors(cb) {
      if (st.p < 1 || st.sign > 0) {
        cb();
        return;
      }
      if (doorT > 0) {
        doorCb = cb;
        return;
      }
      doorT = 1e-4;
      doorCb = cb;
    },
    signView,
    resize,
    setInsets,
    renderNow,
    invalidate() {
      dirty = true;
    },
    get size() {
      return { W: viewW, H: viewH };
    },
    celebrate() {
      burst(new THREE.Vector3(0, 3.4, -2.4), 1.1);
      if (theme.celebrate) theme.celebrate(st, engine);
    },
    jump(p, sign = 0) {
      st.p = st.target = p;
      st.sign = st.signTarget = sign;
      orb.az = orb.el = 0;
      orb.zoom = 1;
      poseCard(p);
      if (theme.tick) theme.tick(st.t, st, engine);
      settleConfetti(p >= 0.36);
      listeners.state.forEach((fn) => fn(st));
      resize();
    },
    orbit(az, el, zoom = 1) {
      orb.az = az;
      orb.el = el;
      orb.zoom = zoom;
      orb.vaz = 0;
      orb.vel = 0;
      dirty = true;
    },
    setReduced(val) {
      reduced = !!val;
      st.reduced = reduced;
      dirty = true;
      listeners.state.forEach((fn) => fn(st));
    },
    frames(count = 1, dt = 1 / 30) {
      for (let i = 0; i < count; i++) step(dt);
      renderNow();
    },
    stop() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("wheel", onWheel);

      const geos = new Set();
      const mats = new Set();
      const texs = new Set();
      scene.traverse((obj) => {
        if (obj.geometry) geos.add(obj.geometry);
        if (obj.material) {
          const list = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (const m of list) mats.add(m);
        }
      });
      for (const m of mats) {
        for (const k of Object.keys(m)) {
          const v = m[k];
          if (v && v.isTexture) texs.add(v);
        }
        if (m.userData && m.userData.u) {
          for (const u of Object.values(m.userData.u)) {
            if (u && u.value && u.value.isTexture && u.value !== Paper.getGrain()) {
              texs.add(u.value);
            }
          }
        }
        m.dispose();
      }
      for (const g of geos) g.dispose();
      for (const t of texs) t.dispose();

      envRT.dispose();
      tableCanvas.width = tableCanvas.height = 0;
      sheetCanvas.width = sheetCanvas.height = 0;
      sheetBase.width = sheetBase.height = 0;
      maskCanvas.width = maskCanvas.height = 0;
      maskBase.width = maskBase.height = 0;
      dustTex.dispose();
      tableMap.dispose();
      tableBump.dispose();
      sheetTex.dispose();
      maskTex.dispose();

      clearPaperMaterialCache();
      composer.dispose();
      renderer.dispose();
    }
  };

  theme.build(engine, opts);
  poseCard(0);
  if (theme.tick) theme.tick(0, st, engine);
  resize();
  rafId = requestAnimationFrame(loop);
  return engine;
}
