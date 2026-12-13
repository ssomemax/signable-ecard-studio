import * as THREE from "three";
import { D, rng, clamp, lerp, foilMat, glowMat, paperMat, sphere, tint } from "../engine/paper.js";
import { se, oe, it, Ye, An, Ot, or, Ht, createChaseBulbs } from "../engine/artHelpers.js";
import { bank, castPiece, dieLetters, fitFont, hang, ribbon, rope, row, sag, sheetPrint } from "../engine/critters.js";

const PAL = {
  velvet: "#3c162b",
  velvetD: "#2a0e1e",
  plum: "#55203c",
  mauve: "#7c3b5a",
  roseD: "#a84461",
  rose: "#d96b86",
  blush: "#f5b8c2",
  peach: "#fbc8a4",
  gold: "#ffe0bd",
  crimson: "#b82842",
  cream: "#fbf3e6",
  ivory: "#fffaf2",
  leaf: "#2f6b56",
  leafL: "#528f76",
  wood: "#8a5a3a"
};

const FONT = {
  slab: '"Alfa Slab One", "Abril Fatface", Georgia, serif',
  sans: '"Josefin Sans", "Trebuchet MS", sans-serif',
  serif: '"Playfair Display", Georgia, serif'
};

const DEFAULT_COPY = {
  cover1: "HAPPY",
  cover2: "ANNIVERSARY",
  badge: "LOVE · ALWAYS",
  tag1: "TO: MY FAVOURITE PERSON",
  tag2: "EVERY DAY WITH YOU",
  head1: "HAPPY",
  head2: "ANNIVERSARY",
  banner: "STILL MY FAVOURITE ADVENTURE, EVERY SINGLE DAY",
  camp: "FOREVER US",
  trail: "LOVE NOTES",
  flap1: "LOVE NOTES",
  flap2: "unfold, read, and keep forever",
  sheetTitle: "LOVE NOTES",
  sheetSub: "Sweet memories, promises and doodles for us"
};

const SKY = ["#231232", "#3b1c47", "#5c2754", "#8a3860", "#b8506b", "#dc727c", "#f39b8c", "#fbc49c", "#ffe2bd"];
const roseGoldMat = (r = 0.2) => foilMat(0xffd9c4, r);

function drawHeartPath(ctx, cx, cy, r) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.25);
  ctx.bezierCurveTo(cx + r * 0.45, cy - r * 0.95, cx + r * 1.15, cy - r * 0.35, cx + r * 0.88, cy + r * 0.24);
  ctx.bezierCurveTo(cx + r * 0.68, cy + r * 0.68, cx + r * 0.25, cy + r * 0.88, cx, cy + r);
  ctx.bezierCurveTo(cx - r * 0.25, cy + r * 0.88, cx - r * 0.68, cy + r * 0.68, cx - r * 0.88, cy + r * 0.24);
  ctx.bezierCurveTo(cx - r * 1.15, cy - r * 0.35, cx - r * 0.45, cy - r * 0.95, cx, cy - r * 0.25);
  ctx.closePath();
}

const heartHole = (cx, cy, rx, ry, pad = 0) => (ctx) => {
  const hw = rx + pad;
  const hh = ry + pad;
  const yCleft = cy - hh * 0.56;
  const yTip = cy + hh * 0.92;
  ctx.moveTo(cx, yCleft);
  ctx.bezierCurveTo(cx + hw * 0.42, cy - hh * 1.06, cx + hw * 1.06, cy - hh * 0.58, cx + hw * 0.88, cy + hh * 0.08);
  ctx.bezierCurveTo(cx + hw * 0.72, cy + hh * 0.56, cx + hw * 0.28, cy + hh * 0.80, cx, yTip);
  ctx.bezierCurveTo(cx - hw * 0.28, cy + hh * 0.80, cx - hw * 0.72, cy + hh * 0.56, cx - hw * 0.88, cy + hh * 0.08);
  ctx.bezierCurveTo(cx - hw * 1.06, cy - hh * 0.58, cx - hw * 0.42, cy - hh * 1.06, cx, yCleft);
  ctx.closePath();
};

function drawRose(ctx, cx, cy, r, col = PAL.rose, colIn = PAL.blush) {
  ctx.fillStyle = PAL.leafL;
  for (const a of [-0.6, 0.6, 2.5, -2.5]) {
    D.ell(ctx, cx + Math.cos(a) * r * 1.05, cy + Math.sin(a) * r * 1.05, r * 0.55, r * 0.28, a);
    ctx.fill();
  }
  ctx.fillStyle = col;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.2832;
    D.ell(ctx, cx + Math.cos(a) * r * 0.48, cy + Math.sin(a) * r * 0.48, r * 0.58, r * 0.48, a);
    ctx.fill();
  }
  ctx.fillStyle = colIn;
  D.ell(ctx, cx, cy, r * 0.52);
  ctx.fill();
  ctx.strokeStyle = PAL.crimson;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.26, 0, Math.PI * 1.5);
  ctx.stroke();
}

function coupleBowExtra(ctx, part) {
  if (part === "head") {
    ctx.fillStyle = PAL.crimson;
    D.ell(ctx, 56, 30, 12, 8, -0.4);
    ctx.fill();
    D.ell(ctx, 74, 24, 11, 8, 0.35);
    ctx.fill();
    ctx.fillStyle = PAL.blush;
    D.ell(ctx, 65, 27, 6);
    ctx.fill();
  }
}

function tuxExtra(ctx, part) {
  if (part === "body") {
    ctx.fillStyle = PAL.crimson;
    D.poly(ctx, [[64, 116], [80, 124], [64, 132]]);
    ctx.fill();
    D.poly(ctx, [[96, 116], [80, 124], [96, 132]]);
    ctx.fill();
    ctx.fillStyle = PAL.gold;
    D.ell(ctx, 80, 124, 4);
    ctx.fill();
  }
}

function heartPiece(size = 0.55, col = PAL.crimson, glow = false) {
  return se({
    w: size,
    h: size,
    res: 3.6,
    thick: 0.03,
    anchor: "center",
    face: glow ? 0 : col,
    mat: glow ? glowMat(0xff6b88, 2.2) : undefined,
    edge: glow ? glowMat(0xff4f72, 2.2) : "#fff4eb",
    cast: !glow,
    draw(ctx, cw, ch) {
      ctx.fillStyle = "#000";
      drawHeartPath(ctx, cw / 2, ch / 2, cw * 0.42);
      ctx.fill();
    }
  });
}

function buildCover(eng, copy) {
  const outer = eng.outer;
  const cx = 500;
  const cy = 262;
  const rx = 318;
  const ry = 205;

  outer.add(
    se({
      w: 10,
      h: 7,
      anchor: "center",
      res: 1,
      thick: 0.03,
      edge: 0xf6efe0,
      draw(ctx) {
        SKY.forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.fillRect(0, 40 + i * 46, 1000, 700);
        });
        ctx.fillStyle = SKY[0];
        ctx.fillRect(0, 0, 1000, 84);
        D.speckle(ctx, 180, 30, 640, 220, 180, "rgba(255,235,215,.55)", 0.5, 1.8, 12);
      },
      foil(ctx) {
        or(ctx, 220, 56, 560, 130, 22, 9);
      },
      foilTint: PAL.gold
    })
  );

  const box = se({
    w: 9.84,
    h: 6.84,
    anchor: "center",
    thick: 0.7,
    face: 0x3b152a,
    edge: 0xffd9c4,
    draw(ctx, cw, ch) {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, cw, ch);
      ctx.clearRect(20, 20, cw - 40, ch - 40);
    }
  });
  box.position.z = 0.03;
  outer.add(box);

  const moon = se({
    w: 1.2,
    h: 1.2,
    anchor: "center",
    res: 3,
    thick: 0.02,
    face: 0,
    mat: glowMat(0xffe0b8, 1.9),
    edge: glowMat(0xffc090, 1.9),
    cast: false,
    draw(ctx) {
      ctx.fillStyle = "#000";
      D.ell(ctx, 60, 60, 54);
      ctx.fill();
    }
  });
  moon.position.set(1.38, 1.48, 0.04);
  outer.add(moon);

  const addFrame = (z, col, pad) => {
    const m = se({
      w: 10,
      h: 7,
      anchor: "center",
      res: 1.25,
      thick: 0.05,
      face: col,
      edge: tint(col, 0.45),
      draw(ctx, cw, ch) {
        ctx.fillStyle = "#000";
        ctx.beginPath();
        ctx.rect(0, 0, cw, ch);
        heartHole(cx, cy, rx, ry, pad)(ctx);
        ctx.fill("evenodd");
      }
    });
    m.position.z = z;
    outer.add(m);
  };

  const addHillLayer = (z, col, yOff, pad) => {
    const m = se({
      w: 10,
      h: 7,
      anchor: "center",
      res: 1.4,
      thick: 0.04,
      face: col,
      edge: "#f8d8dc",
      draw(ctx) {
        ctx.save();
        ctx.beginPath();
        heartHole(cx, cy, rx + 20, ry + 20, pad)(ctx);
        ctx.clip();
        ctx.fillStyle = "#000";
        ctx.beginPath();
        ctx.moveTo(120, 560);
        ctx.bezierCurveTo(320, yOff - 36, 680, yOff + 28, 880, yOff - 16);
        ctx.lineTo(880, 560);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    });
    m.position.z = z;
    outer.add(m);
  };

  addHillLayer(0.08, "#5d2647", 365, 56);
  addFrame(0.14, PAL.plum, 56);
  addHillLayer(0.22, "#7c3b5a", 402, 34);
  addFrame(0.30, PAL.mauve, 34);
  addHillLayer(0.36, PAL.roseD, 435, 14);

  // Cute couple inside heart cutout: Tuxedo Fox & Blush Rabbit side by side under a glowing heart
  const coupleGrp = new THREE.Group();
  coupleGrp.position.set(0, -0.32, 0.43);
  outer.add(coupleGrp);
  eng.coverCouple = coupleGrp;

  const covFox = castPiece({ sp: "fox", fur: "#e2772c", belly: "#fbf0dc", arms: "wave", scarf: PAL.crimson, thick: 0.025, res: 3, extra: tuxExtra }, 0.62);
  covFox.position.set(-0.56, 0, 0);
  const covRab = castPiece({ sp: "rabbit", fur: "#fbf5e6", belly: "#ffffff", arms: "wave", scarf: PAL.blush, thick: 0.025, res: 3, extra: coupleBowExtra }, 0.62);
  covRab.position.set(0.56, 0, 0.02);
  const covHeart = heartPiece(0.52, PAL.crimson, true);
  covHeart.position.set(0, 1.32, 0.06);
  coupleGrp.add(covFox, covRab, covHeart);

  addFrame(0.52, PAL.blush, 14);

  const rim = se({
    w: 10,
    h: 7,
    anchor: "center",
    res: 1.25,
    thick: 0.04,
    face: 0,
    mat: roseGoldMat(),
    edge: roseGoldMat(),
    draw(ctx, cw, ch) {
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.rect(0, 0, cw, ch);
      heartHole(cx, cy, rx, ry, -4)(ctx);
      ctx.fill("evenodd");
    }
  });
  rim.position.z = 0.66;
  outer.add(rim);

  const rosePattern = (ctx) => {
    const r = rng(19);
    for (let i = 0; i < 28; i++) {
      const x = r() * 1000;
      const y = r() * 700;
      if (Math.hypot((x - cx) / (rx + 48), (y - cy) / (ry + 48)) < 1) continue;
      if (x < 60 || x > 940 || y < 60 || y > 540) continue;
      drawHeartPath(ctx, x, y, 8 + r() * 8);
      ctx.stroke();
    }
  };

  const front = se({
    w: 10,
    h: 7,
    anchor: "center",
    res: 2.2,
    thick: 0.06,
    edge: 0xffd9c4,
    bump: 0.03,
    draw(ctx) {
      ctx.beginPath();
      ctx.rect(0, 0, 1000, 700);
      heartHole(cx, cy, rx, ry, -14)(ctx);
      ctx.save();
      ctx.clip("evenodd");
      ctx.fillStyle = PAL.velvet;
      ctx.fillRect(0, 0, 1000, 700);
      ctx.fillStyle = D.rg(ctx, 500, 300, 90, 560, ["rgba(217,107,134,.18)", "rgba(28,8,20,.42)"]);
      ctx.fillRect(0, 0, 1000, 700);
      ctx.strokeStyle = "#5c2442";
      ctx.lineWidth = 2;
      rosePattern(ctx);
      ctx.restore();
    },
    foil(ctx) {
      ctx.lineWidth = 4;
      D.rr(ctx, 26, 26, 948, 648, 18);
      ctx.stroke();
      ctx.lineWidth = 2;
      D.rr(ctx, 36, 36, 928, 628, 12);
      ctx.stroke();
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      heartHole(cx, cy, rx, ry, -28)(ctx);
      ctx.stroke();
      for (const s of [-1, 1]) {
        drawHeartPath(ctx, 500 + s * 412, 270, 13);
        ctx.fill();
        D.star(ctx, 500 + s * 412, 330, 8);
        ctx.fill();
      }
    },
    deboss(ctx) {
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 2;
      rosePattern(ctx);
      ctx.lineWidth = 8;
      D.rr(ctx, 14, 14, 972, 672, 22);
      ctx.stroke();
    },
    foilTint: PAL.gold
  });
  front.position.z = 0.72;
  outer.add(front);

  const titleObj = dieLetters({
    w: 8.4,
    h: 1.75,
    font: FONT.slab,
    mat: roseGoldMat(0.14),
    thick: 0.055,
    lines: [{ t: copy.cover1, px: 36, y: 72, sp: 10, max: 360 }, { t: copy.cover2, px: 72, y: 146, sp: 4, max: 760 }]
  });
  titleObj.position.set(0, -3.14, 0.78);
  outer.add(titleObj);

  // Crimson Wax Seal Medallion at top-left
  const badge = se({
    w: 1.5,
    h: 1.5,
    res: 3.4,
    thick: 0.04,
    anchor: "center",
    edge: "#ffddc8",
    draw(ctx) {
      ctx.fillStyle = PAL.crimson;
      for (let i = 0; i < 16; i++) {
        D.ell(ctx, 75 + Math.cos(i * 0.3927) * 62, 75 + Math.sin(i * 0.3927) * 62, 12);
        ctx.fill();
      }
      ctx.fillStyle = "#961a32";
      D.ell(ctx, 75, 75, 58);
      ctx.fill();
      ctx.fillStyle = PAL.gold;
      drawHeartPath(ctx, 75, 82, 22);
      ctx.fill();
      ctx.fillStyle = "#fffaf0";
      ctx.font = `600 10px ${FONT.sans}`;
      D.arcText(ctx, copy.badge, 75, 75, 48, -Math.PI / 2, 1.38);
    },
    foil(ctx) {
      ctx.lineWidth = 2.4;
      D.ell(ctx, 75, 75, 58);
      ctx.stroke();
      drawHeartPath(ctx, 75, 82, 22);
      ctx.fill();
    },
    foilTint: PAL.gold
  });
  badge.position.set(-4.05, 2.6, 0.81);
  badge.rotation.z = 0.12;
  outer.add(badge);

  // Corner love-letter tag at top-right
  const tag = se({
    w: 2.65,
    h: 1,
    res: 3,
    thick: 0.035,
    anchor: "center",
    edge: "#fff4eb",
    draw(ctx) {
      ctx.fillStyle = PAL.cream;
      D.rr(ctx, 2, 2, 261, 96, 8);
      ctx.fill();
      ctx.globalCompositeOperation = "destination-out";
      D.ell(ctx, 18, 50, 6);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = PAL.crimson;
      ctx.lineWidth = 1.8;
      D.rr(ctx, 34, 10, 221, 80, 4);
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = PAL.velvet;
      fitFont(ctx, copy.tag1, 11.5, FONT.sans, 1.1, 196, "600 ");
      Ht(ctx, copy.tag1, 44, 36, 1.1);
      ctx.fillStyle = PAL.crimson;
      fitFont(ctx, copy.tag2, 12, FONT.sans, 1.1, 196, "600 ");
      Ht(ctx, copy.tag2, 44, 64, 1.1);
    }
  });
  tag.position.set(3.55, 2.75, 0.8);
  tag.rotation.z = -0.1;
  outer.add(tag);
}

function buildInside(eng, copy, bulbs) {
  eng.inner.add(
    se({
      w: 10,
      h: 7,
      res: 1,
      thick: 0.012,
      edge: 0xf6efe0,
      draw(ctx) {
        SKY.forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.fillRect(0, i * 60, 1000, 700);
        });
        D.speckle(ctx, 40, 30, 920, 320, 320, "rgba(255,244,230,.5)", 0.5, 1.8, 17);
      },
      foil(ctx) {
        or(ctx, 50, 40, 900, 260, 50, 23);
        ctx.lineWidth = 3;
        D.rr(ctx, 20, 20, 960, 660, 14);
        ctx.stroke();
      },
      foilTint: PAL.gold
    })
  );

  const moonGlow = se({
    w: 1.65,
    h: 1.65,
    anchor: "center",
    res: 3,
    thick: 0.02,
    face: 0,
    mat: glowMat(0xffe0b8, 2.0),
    edge: glowMat(0xffc090, 2.0),
    cast: false,
    draw(ctx) {
      ctx.fillStyle = "#000";
      D.ell(ctx, 82, 82, 76);
      ctx.fill();
    }
  });
  moonGlow.position.set(-2.75, 3.55, 0.014);
  eng.inner.add(moonGlow);

  // Shimmering rose-lit garden terrace floor
  const floorCard = se({
    w: 10,
    h: 2.6,
    res: 1,
    thick: 0.012,
    anchor: "center",
    edge: 0xf6efe0,
    draw(ctx) {
      ctx.fillStyle = "#f9ecee";
      ctx.fillRect(0, 0, 1000, 260);
      ctx.fillStyle = D.lg(ctx, 0, 0, 0, 220, ["#e9ccd8", "#f6dfe4", "#f9ecee"]);
      ctx.fillRect(140, 0, 720, 150);
      const r = rng(14);
      for (let i = 0; i < 38; i++) {
        ctx.fillStyle = i % 2 ? "rgba(217,107,134,.4)" : "rgba(184,40,66,.28)";
        drawHeartPath(ctx, r() * 1000, 20 + r() * 230, 5 + r() * 6);
        ctx.fill();
      }
    }
  });
  floorCard.position.z = 0.001;
  eng.floor.add(floorCard);

  // Scalloped Rose-Vine Floral Crown + Headline + Fairy Bulbs
  const crown = new THREE.Group();
  eng.slot.add(crown);
  const cArch = bank({ w: 9.4, h: 2.3, color: PAL.plum, seed: 22, thick: 0.028, n: 17 });
  cArch.position.set(0, 6.28, -0.09);
  crown.add(cArch);

  const skyTitle = dieLetters({
    w: 9.2,
    h: 2.1,
    font: FONT.slab,
    mat: paperMat({ color: 0xfffaf2 }),
    thick: 0.045,
    lines: [{ t: copy.head1, px: 44, y: 76, sp: 12, max: 300 }, { t: copy.head2, px: 98, y: 180, sp: 4, max: 820 }]
  });
  skyTitle.position.set(0, 6.95, -0.05);
  crown.add(skyTitle);

  const wirePts = sag([-4.45, 6.82, -0.02], [4.45, 6.82, -0.02], 0.34, 16);
  rope(crown, wirePts, 0xffe0bd, 0.01, 24);
  for (let i = 1; i < wirePts.length - 1; i++) {
    const b = sphere(0.06, bulbs[i % 3]);
    b.position.set(wirePts[i][0], wirePts[i][1] - 0.06, 0.02);
    crown.add(b);
  }

  // Side Wings: Blooming Rose Tree Boughs + Glowing Hanging Lanterns
  const wings = [];
  for (const s of [-1, 1]) {
    const wg = new THREE.Group();
    eng.slot.add(wg);
    const bushWing = bank({ w: 3.1, h: 3.2, color: PAL.leaf, seed: 30 + s, thick: 0.024, n: 13 });
    bushWing.position.set(s * 0.25, 0, -0.09);
    wg.add(bushWing);

    const bough = se({
      w: 2.4,
      h: 3.8,
      res: 2,
      thick: 0.025,
      edge: "#ffe8ec",
      draw(ctx) {
        ctx.strokeStyle = PAL.wood;
        ctx.lineWidth = 14;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(s < 0 ? 40 : 200, 380);
        ctx.quadraticCurveTo(120, 210, s < 0 ? 180 : 60, 80);
        ctx.stroke();
        for (const [rx0, ry0, r0, c0] of [[110, 120, 24, PAL.rose], [160, 90, 20, PAL.blush], [76, 175, 22, PAL.crimson], [140, 210, 18, PAL.rose]]) {
          drawRose(ctx, rx0, ry0, r0, c0, PAL.peach);
        }
      }
    });
    bough.position.set(s * 0.15, 0.15, -0.05);
    wg.add(bough);

    const lantern = sphere(0.18, glowMat(0xffd296, 2.2));
    lantern.position.set(s * 0.65, 2.2, 0.02);
    wg.add(lantern);
    rope(wg, [[s * 0.65, 2.85, 0.02], [s * 0.65, 2.2, 0.02]], 0xffe0bd, 0.008, 4);

    wg.userData = { s, x0: s * 3.3, x1: s * 6, a: 0.4 + (s > 0 ? 0.05 : 0), b: 0.74 };
    wings.push(wg);
  }

  // Layer 0.45: Twilight hills & Hanging Paper-Heart Garland
  const st = (x, y) => ({ x, y, w: 0.22 });
  const l045 = eng.layer(0.45, { struts: [st(-4.4, 2.2), st(4.4, 2.2)] });
  l045.add(row({ w: 9.9, h: 3.1, color: PAL.mauve, seed: 8, dip: 0.5, kind: "hill" }));

  const heartPts = sag([-4.3, 5.2, 0.14], [4.3, 5.2, 0.14], 0.45, 10);
  rope(l045, heartPts, 0xffe0bd, 0.01, 20);
  const hangingHearts = [];
  for (let i = 1; i < heartPts.length - 1; i++) {
    const hg = new THREE.Group();
    hg.position.set(heartPts[i][0], heartPts[i][1], 0.15);
    const hp = heartPiece(0.38, [PAL.rose, PAL.blush, PAL.gold, PAL.crimson][i % 4]);
    hp.position.y = -0.22;
    hg.add(hp);
    l045.add(hg);
    hangingHearts.push(hg);
  }

  // Layer 0.95: Moonlit Shimmering Lake & Stone Garden Bridge + Swan Boat
  const l095 = eng.layer(0.95, { struts: [st(-4.4, 1.3), st(4.4, 1.3)] });
  const lake = se({
    w: 9.7,
    h: 2.2,
    res: 1.5,
    thick: 0.03,
    edge: "#f5d4dc",
    draw(ctx) {
      ctx.fillStyle = PAL.plum;
      ctx.fillRect(0, 0, 970, 110);
      ctx.fillStyle = D.lg(ctx, 0, 90, 0, 220, ["#5c2b4f", "#8a4268", "#a85272"]);
      ctx.fillRect(0, 90, 970, 130);
      ctx.fillStyle = "rgba(255,224,189,.35)";
      for (let i = 0; i < 8; i++) D.ell(ctx, 210 + i * 16, 120 + i * 11, 56 - i * 4, 3);
      ctx.fill();
    }
  });
  l095.add(lake);

  const swanBoat = se({
    w: 1.45,
    h: 1.05,
    res: 3,
    thick: 0.035,
    anchor: "bottom",
    edge: "#fffaf2",
    draw(ctx) {
      oe(ctx, Ye([[12, 74], [38, 102], [116, 102], [134, 68], [108, 72], [38, 72]], 0.25), "#fffaf2", { box: [10, 66, 126, 40] });
      Ot(ctx, [[116, 74], [126, 36], [118, 22], [108, 28]], "#fffaf2", 14);
      ctx.fillStyle = "#f08a3c";
      D.poly(ctx, [[108, 26], [96, 30], [108, 34]]);
      ctx.fill();
      ctx.fillStyle = PAL.crimson;
      D.ell(ctx, 70, 56, 12);
      ctx.fill();
      ctx.fillStyle = PAL.gold;
      D.ell(ctx, 84, 58, 11);
      ctx.fill();
    }
  });
  swanBoat.position.set(2.4, 0.78, 0.14);
  l095.add(swanBoat);

  // Layer 1.5: Romantic Rose-Vine Heart Gazebo + Clinking Couple + Floating Heart
  const l15 = eng.layer(1.5, { struts: [st(-0.6, 1.2), st(0.6, 1.2)] });
  const gazebo = new THREE.Group();
  l15.add(gazebo);

  const bridge = se({
    w: 6.4,
    h: 1.3,
    res: 2,
    thick: 0.055,
    edge: "#f8e2e6",
    draw(ctx) {
      ctx.beginPath();
      ctx.moveTo(0, 130);
      ctx.quadraticCurveTo(320, 26, 640, 130);
      ctx.lineTo(640, 130);
      ctx.lineTo(0, 130);
      ctx.fillStyle = "#f2dde4";
      ctx.fill();
      ctx.strokeStyle = PAL.roseD;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(20, 96);
      ctx.quadraticCurveTo(320, 14, 620, 96);
      ctx.stroke();
    }
  });
  gazebo.add(bridge);

  const floralArch = se({
    w: 4.5,
    h: 4.5,
    res: 2,
    thick: 0.05,
    edge: "#ffdfe6",
    draw(ctx) {
      ctx.strokeStyle = PAL.leaf;
      ctx.lineWidth = 24;
      ctx.beginPath();
      ctx.arc(225, 235, 178, Math.PI * 0.96, Math.PI * 2.04);
      ctx.stroke();
      for (const [ang, col] of [
        [Math.PI * 1.05, PAL.crimson],
        [Math.PI * 1.25, PAL.rose],
        [Math.PI * 1.5, PAL.blush],
        [Math.PI * 1.75, PAL.rose],
        [Math.PI * 1.95, PAL.crimson]
      ]) {
        drawRose(ctx, 225 + Math.cos(ang) * 178, 235 + Math.sin(ang) * 178, 26, col, PAL.peach);
      }
    },
    foil(ctx) {
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(225, 235, 194, Math.PI, Math.PI * 2);
      ctx.stroke();
    },
    foilTint: PAL.gold
  });
  floralArch.position.set(0, 0.35, 0.04);
  gazebo.add(floralArch);

  const actors = [];
  const heroFox = castPiece({ sp: "fox", fur: "#e2772c", belly: "#fbf0dc", arms: "wave", scarf: PAL.crimson, vest: PAL.velvet, extra: tuxExtra }, 0.98);
  heroFox.position.set(-0.72, 0.88, 0.14);
  const heroRabbit = castPiece({ sp: "rabbit", fur: "#fbf5e6", belly: "#ffffff", arms: "wave", scarf: PAL.blush, extra: coupleBowExtra }, 0.96);
  heroRabbit.position.set(0.72, 0.88, 0.14);
  const heroHeart = heartPiece(0.75, PAL.crimson, true);
  heroHeart.position.set(0, 2.75, 0.22);
  gazebo.add(heroFox, heroRabbit, heroHeart);
  actors.push(heroFox, heroRabbit);

  const loveBanner = ribbon({
    text: copy.banner,
    w: 5.8,
    fill: PAL.cream,
    dark: "#e2c8c2",
    ink: PAL.velvet,
    font: `600 13px ${FONT.sans}`,
    sp: 1.1
  });
  loveBanner.position.set(0, 0.72, 0.24);
  loveBanner.scale.set(0.92, 0.92, 1);
  gazebo.add(loveBanner);

  // Layer 2 & 2.3: Candlelit Bistro Table, Heart Balloon Bouquet, FOREVER US Signpost & Love Letter
  const l2 = eng.layer(2, { struts: [st(-3.3, 0.7), st(3.2, 0.7)] });

  const bistroTable = se({
    w: 2.3,
    h: 1.8,
    res: 2.6,
    thick: 0.045,
    edge: "#fff4eb",
    draw(ctx) {
      ctx.fillStyle = PAL.velvet;
      D.rr(ctx, 110, 88, 12, 92, 3);
      ctx.fill();
      ctx.fillRect(82, 170, 68, 10);
      ctx.fillStyle = PAL.cream;
      D.rr(ctx, 28, 76, 174, 24, 8);
      ctx.fill();
      ctx.fillStyle = PAL.blush;
      D.poly(ctx, [[34, 90], [196, 90], [186, 136], [44, 136]]);
      ctx.fill();
      // Two wine glasses & candle stick
      for (const gx of [68, 162]) {
        ctx.fillStyle = PAL.gold;
        ctx.fillRect(gx - 2, 54, 4, 22);
        D.rr(ctx, gx - 10, 72, 20, 4, 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,250,240,.9)";
        D.poly(ctx, [[gx - 12, 34], [gx + 12, 34], [gx + 7, 56], [gx - 7, 56]]);
        ctx.fill();
        ctx.fillStyle = PAL.crimson;
        D.poly(ctx, [[gx - 10, 42], [gx + 10, 42], [gx + 6, 54], [gx - 6, 54]]);
        ctx.fill();
      }
      ctx.fillStyle = PAL.ivory;
      D.rr(ctx, 109, 44, 12, 34, 3);
      ctx.fill();
    }
  });
  bistroTable.position.set(-3.15, 0, 0.06);
  l2.add(bistroTable);

  const candleGlow = se({
    w: 0.42,
    h: 0.62,
    res: 3,
    thick: 0.015,
    anchor: "bottom",
    face: 0,
    mat: glowMat(0xffc970, 3.2),
    edge: glowMat(0xff9840, 3.2),
    cast: false,
    draw(ctx) {
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.moveTo(21, 4);
      ctx.bezierCurveTo(36, 28, 34, 54, 21, 58);
      ctx.bezierCurveTo(8, 54, 6, 28, 21, 4);
      ctx.fill();
    }
  });
  candleGlow.position.set(-3.15, 1.32, 0.11);
  l2.add(candleGlow);

  // Floating Heart Balloon Cluster (right wing)
  const balloons = new THREE.Group();
  balloons.position.set(3.25, 0, 0.06);
  l2.add(balloons);
  for (const [bx, by, sz, col] of [
    [-0.36, 2.35, 0.85, PAL.crimson],
    [0.32, 2.55, 0.78, PAL.rose],
    [0.02, 1.95, 0.72, PAL.blush]
  ]) {
    rope(balloons, [[0, 0.45, 0], [bx, by - 0.25, 0]], 0xffe0bd, 0.008, 6);
    const hb = heartPiece(sz, col);
    hb.position.set(bx, by, 0.04);
    balloons.add(hb);
  }
  const roseStand = se({
    w: 1.4,
    h: 1.2,
    res: 3,
    thick: 0.04,
    edge: "#fff4eb",
    draw(ctx) {
      oe(ctx, Ye([[34, 114], [106, 114], [116, 48], [24, 48]], 0.12), PAL.velvet, { box: [22, 46, 96, 70] });
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(28, 58, 84, 10);
      drawRose(ctx, 46, 36, 18, PAL.crimson, PAL.blush);
      drawRose(ctx, 74, 26, 20, PAL.rose, PAL.peach);
      drawRose(ctx, 98, 38, 17, PAL.blush, PAL.ivory);
    },
    foil(ctx) {
      ctx.fillRect(28, 58, 84, 10);
    },
    foilTint: PAL.gold
  });
  balloons.add(roseStand);

  const l23 = eng.layer(2.3, {});
  const foreverSign = se({
    w: 1.85,
    h: 1.35,
    res: 3,
    thick: 0.04,
    edge: "#fff4eb",
    draw(ctx) {
      ctx.fillStyle = PAL.wood;
      D.rr(ctx, 86, 44, 12, 90, 3);
      ctx.fill();
      ctx.fillStyle = PAL.velvet;
      D.rr(ctx, 8, 6, 168, 48, 8);
      ctx.fill();
      ctx.strokeStyle = PAL.gold;
      ctx.lineWidth = 2.4;
      D.rr(ctx, 13, 11, 158, 38, 5);
      ctx.stroke();
      ctx.fillStyle = PAL.gold;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      fitFont(ctx, copy.camp, 20, FONT.slab, 2, 138);
      Ht(ctx, copy.camp, 92, 31, 2);
    },
    foil(ctx) {
      ctx.lineWidth = 2.4;
      D.rr(ctx, 13, 11, 158, 38, 5);
      ctx.stroke();
    },
    foilTint: PAL.gold
  });
  foreverSign.position.set(-4.2, 0, 0.08);
  l23.add(foreverSign);

  const loveLetter = se({
    w: 1.35,
    h: 0.95,
    res: 3.4,
    thick: 0.04,
    edge: "#fffaf2",
    draw(ctx) {
      oe(ctx, An(10, 18, 115, 72, 6), PAL.cream, { box: [10, 18, 115, 72] });
      ctx.strokeStyle = PAL.roseD;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(12, 20);
      ctx.lineTo(67, 58);
      ctx.lineTo(122, 20);
      ctx.stroke();
      ctx.fillStyle = PAL.crimson;
      drawHeartPath(ctx, 67, 58, 12);
      ctx.fill();
    }
  });
  loveLetter.position.set(-1.35, 0, 0.06);
  l23.add(loveLetter);

  const loveNotesSign = se({
    w: 1.95,
    h: 1.6,
    res: 2.8,
    thick: 0.045,
    edge: "#ffffff",
    draw(ctx) {
      ctx.fillStyle = PAL.wood;
      D.rr(ctx, 90, 50, 14, 110, 4);
      ctx.fill();
      ctx.fillStyle = PAL.cream;
      D.rr(ctx, 8, 10, 178, 54, 10);
      ctx.fill();
      ctx.strokeStyle = PAL.crimson;
      ctx.lineWidth = 2.2;
      D.rr(ctx, 14, 16, 166, 42, 6);
      ctx.stroke();
      ctx.fillStyle = PAL.crimson;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      fitFont(ctx, copy.trail, 20, FONT.slab, 1.4, 148);
      Ht(ctx, copy.trail, 97, 38, 1.4);
    }
  });
  loveNotesSign.position.set(4.2, 0, 0.05);
  l23.add(loveNotesSign);

  // Foreground rose garden grass trim
  const l252 = eng.layer(2.52, {});
  l252.add(
    se({
      w: 9.8,
      h: 0.24,
      res: 2,
      thick: 0.03,
      face: PAL.leaf,
      edge: "#bfe6d0",
      draw(ctx) {
        ctx.fillStyle = "#000";
        for (let x = 0; x <= 980; x += 28) {
          D.ell(ctx, x + 14, 16, 18, 12);
          ctx.fill();
        }
        ctx.fillRect(0, 16, 980, 10);
      }
    })
  );

  let loveT = -9;
  const triggerLove = (s) => {
    loveT = s.t;
    eng.celebrate();
  };
  eng.addClick(gazebo, triggerLove, (s) => s.p > 0.9);
  eng.addClick(balloons, triggerLove, (s) => s.p > 0.9);

  eng.tickTheme = (t, st) => {
    const p = st.p;
    const m = st.reduced ? 0 : 1;
    crown.position.set(0, lerp(-3.4, 0, eng.pops(p, 0.34, 0.66, 1.15)), 0);
    for (const w of wings) {
      const u = w.userData;
      const e = eng.pops(p, u.a, u.b, 1.1);
      const ce = clamp(e);
      w.position.x = lerp(u.x0, u.x1, e);
      w.position.y = lerp(0.05, -0.33, ce);
      w.position.z = -0.12 * ce;
      w.scale.z = 1 + 2.2 * ce;
    }
    hangingHearts.forEach((h, i) => {
      h.rotation.z = Math.sin(t * (1.2 + i * 0.14) + i) * 0.08 * m;
    });
    swanBoat.position.x = Math.sin(t * 0.24 * m) * 2.4;
    const fl = 1 + Math.sin(t * 11 * m) * 0.09;
    candleGlow.scale.set(2 - fl, fl, 1);

    const lt = st.t - loveT;
    const hop = lt > 0 && lt < 0.7 ? Math.sin((lt / 0.7) * Math.PI) : 0;
    heroFox.position.y = 0.88 + hop * 0.25;
    heroRabbit.position.y = 0.88 + hop * 0.25;
    heroHeart.position.y = 2.75 + Math.sin(t * 1.8 * m) * 0.06 + hop * 0.22;
    heroHeart.scale.setScalar(1 + hop * 0.25 + Math.sin(t * 2.4 * m) * 0.04);
    balloons.position.y = Math.sin(t * 1.2 * m) * 0.05 + hop * 0.15;

    actors.forEach((a, i) => {
      a.userData.head.rotation.z = Math.sin(t * (1.1 + i * 0.17) + i * 2) * 0.05 * m;
    });
    if (eng.coverCouple) {
      eng.coverCouple.children.forEach((ch, idx) => {
        if (ch.userData && ch.userData.head) {
          ch.userData.head.rotation.z = Math.sin(t * 1.3 + idx * 1.4) * 0.05 * m;
        }
      });
    }
    const fast = eng.celebrateT !== undefined && st.t - eng.celebrateT < 2.6;
    const spd = fast ? 14 : 2.2;
    bulbs.forEach((b, i) => {
      const k = st.reduced ? 1 : 0.5 + 0.5 * Math.sin(t * spd - i * 2.094);
      b.color.copy(b.userData.base).multiplyScalar(0.5 + 0.8 * k * k);
    });
  };
}

export const anniversaryTheme = {
  id: "anniversary",
  label: "Anniversary",
  blurb: "Forever Us: a starlit couple anniversary",
  title: "Happy Anniversary",
  copy: DEFAULT_COPY,
  editableFields: [
    { key: "cover1", label: "Cover Top Line", max: 20 },
    { key: "cover2", label: "Cover Main Title", max: 20 },
    { key: "badge", label: "Wax Seal Text", max: 22 },
    { key: "tag1", label: "Tag Line 1", max: 26 },
    { key: "tag2", label: "Tag Line 2", max: 26 },
    { key: "head1", label: "Stage Line 1", max: 14 },
    { key: "head2", label: "Stage Line 2", max: 18 },
    { key: "banner", label: "Stage Banner", max: 54 },
    { key: "sheetTitle", label: "Sheet Heading", max: 28 },
    { key: "sheetSub", label: "Sheet Subtitle", max: 56 }
  ],
  bg: 0xe2cfd2,
  table: "oak",
  tableTint: 0xfff4f2,
  stock: 0x3c162b,
  stockEdge: 0x6b2c4c,
  sheetEdge: "gilt",
  strut: 0xc27a96,
  fonts: ['400 20px "Alfa Slab One"', '600 20px "Josefin Sans"', 'italic 500 20px "Playfair Display"'],
  keyColor: 0xfff0e6,
  keyIntensity: 2.8,
  envIntensity: 0.44,
  bloom: 0.9,
  vignette: 0.32,
  innerLight: 0xffb88c,
  innerLightK: 0.7,
  innerLightPos: [0, 2.8, -2.5],
  aoIntensity: 2.4,
  aoTint: 0x2d1224,
  dust: 0xffe4d2,
  fog: [22, 70],
  confetti: {
    cols: [0xf5a4b4, 0xc92e4b, 0xffd9c4, 0xfffaf0, 0xd87593, 0xf2b56b],
    shape: "heart",
    shapeColor: 0xd83b5c,
    foil: 0xffd9c4
  },
  ui: {
    encore: "Send Love",
    sample: "Happy Anniversary",
    vars: {
      gold: "#ffd9c4",
      cta1: "#f598aa",
      cta2: "#c83856",
      ctaInk: "#fffaf2",
      panel: "#3c162b",
      panel2: "#55203c",
      line: "#944c6c",
      pill: "rgba(60,22,43,.92)",
      muted: "#ead0da",
      display: '"Alfa Slab One",Georgia,serif',
      load1: "#f5b8c2",
      load2: "#3c162b"
    }
  },
  extents: { top: 9.3, side: 7.4, sideY: 4.5 },
  env: {
    ambient: 0x887684,
    list: [
      { pos: [-14, 24, -14], size: [26, 14], color: 0xfff2e8, k: 4.2 },
      { pos: [0, 42, 0.5], size: [18, 12], color: 0xfff4ea, k: 2.8 },
      { pos: [3, 30, -15], size: [12, 7], color: 0xffeedd, k: 5 },
      { pos: [-9, 24, -19], size: [5, 4], color: 0xffffff, k: 16 },
      { pos: [16, 16, -8], size: [10, 16], color: 0xffd6e6, k: 2.2 },
      { pos: [-9, -11, 27], size: [6, 4], color: 0xffe0b0, k: 22 },
      { pos: [5, -14, 26], size: [4, 3], color: 0xfffaf0, k: 32 },
      { pos: [15, -9, 23], size: [4, 5], color: 0xfff0d8, k: 14 },
      { pos: [0, -19, 22], size: [14, 1.6], color: 0xffffff, k: 24 },
      { pos: [0, 6, 36], size: [40, 10], color: 0xf4eaec, k: 1.1 }
    ]
  },
  underMaterials(_Paper, copyOverrides) {
    const copy = { ...DEFAULT_COPY, ...(copyOverrides || {}) };
    const flap = se({
      w: 10,
      h: 4.4,
      res: 1.3,
      thick: 0.01,
      draw(ctx) {
        ctx.fillStyle = PAL.velvet;
        ctx.fillRect(0, 0, 1000, 440);
        ctx.fillStyle = PAL.cream;
        ctx.font = `italic 500 25px ${FONT.serif}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(copy.flap2, 500, 290);
      },
      foil(ctx) {
        ctx.lineWidth = 3;
        D.rr(ctx, 28, 28, 944, 384, 14);
        ctx.stroke();
        fitFont(ctx, copy.flap1, 60, FONT.slab, 5, 860);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        Ht(ctx, copy.flap1, 500, 200, 5);
        ctx.beginPath();
        ctx.moveTo(482, 338);
        ctx.lineTo(500, 360);
        ctx.lineTo(518, 338);
        ctx.lineWidth = 3.5;
        ctx.stroke();
      },
      foilTint: PAL.gold
    }).material[0];

    const door = se({
      w: 5,
      h: 4.4,
      res: 1.5,
      thick: 0.01,
      bump: 0,
      draw(ctx) {
        ctx.fillStyle = PAL.plum;
        ctx.fillRect(0, 0, 500, 440);
        ctx.fillStyle = "#69284b";
        for (let r = 0; r < 6; r++) {
          for (let c = 0; c < 6; c++) {
            drawHeartPath(ctx, c * 96 + (r % 2 ? 48 : 0), r * 80 + 30, 18);
            ctx.fill();
          }
        }
      },
      foil(ctx) {
        ctx.lineWidth = 4;
        ctx.strokeRect(18, 18, 464, 404);
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 5; c++) {
            drawHeartPath(ctx, c * 100 + 50, r * 90 + 40, 8);
            ctx.fill();
          }
        }
      },
      foilTint: PAL.gold
    }).material[0];
    return { flap, door };
  },
  printSheet(ctx, scale, maskCtx, copy = DEFAULT_COPY) {
    sheetPrint(ctx, scale, maskCtx, {
      title: copy.sheetTitle,
      sub: copy.sheetSub,
      font: FONT.slab,
      line: PAL.roseD,
      titleInk: PAL.velvet,
      accent: PAL.crimson,
      ink: "#3a2232",
      px: 52,
      sp: 6,
      mark(c, x, y, r) {
        drawHeartPath(c, x, y, r);
        c.fill();
      }
    });
  },
  build(eng, opts = {}) {
    const copy = { ...DEFAULT_COPY, ...(opts.copyOverrides || {}) };
    const bulbs = createChaseBulbs(0xffd2a8, 4.8);
    eng._bulbs = bulbs;
    buildCover(eng, copy);
    buildInside(eng, copy, bulbs);
    const sh = eng.sheet;
    anniversaryTheme.printSheet(sh.base.getContext("2d"), sh.W / 2000, sh.maskBase.getContext("2d"), copy);
    sh.commit();
  },
  tick(t, st, eng) {
    if (eng.tickTheme) eng.tickTheme(t, st);
  },
  celebrate(st, eng) {
    eng.celebrateT = st.t;
  }
};
