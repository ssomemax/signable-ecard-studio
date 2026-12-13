import * as THREE from "three";
import { D, rng, clamp, lerp, foilMat, glowMat, glitterMat, paperMat, sphere } from "../engine/paper.js";
import { se, oe, it, Ye, An, Ot, Yn, Mn, or, Ht, createChaseBulbs } from "../engine/artHelpers.js";
import { bank, castPiece, fitFont, puffFrame, rope, row, sag, sheetPrint } from "../engine/critters.js";

const PAL = {
  sky0: "#070d1f",
  sky1: "#101b3a",
  sky2: "#1b2e5a",
  navy: "#132247",
  indigo: "#263f78",
  peri: "#8daee6",
  gold: "#f8df96",
  amber: "#e6b44c",
  blush: "#f3b8b2",
  rose: "#e88f8c",
  cream: "#fbf4e4",
  ivory: "#fffaf0",
  deep: "#101b38"
};

const FONT = {
  round: '"Baloo 2", "Trebuchet MS", sans-serif',
  sans: '"Josefin Sans", "Trebuchet MS", sans-serif',
  serif: '"Playfair Display", Georgia, serif'
};

const DEFAULT_COPY = {
  cover: "WELCOME 2027",
  tag1: "DEC 31 · 23:59",
  tag2: "COUNTDOWN TO 2027",
  head1: "WELCOME",
  head2: "2027",
  post: "2027",
  flap1: "WISHES FOR 2027",
  flap2: "unfold, read, and add yours",
  sheetTitle: "WISHES FOR 2027",
  sheetSub: "Cheers, hopes and midnight wishes for 2027"
};

const goldMat = (r = 0.2) => foilMat(0xf8df96, r);

function drawFirework(ctx, cx, cy, r, col, rays = 14) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineCap = "round";
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * 6.2832;
    const len = r * (i % 2 ? 0.65 : 1);
    ctx.lineWidth = i % 2 ? 1.5 : 2.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.16, cy + Math.sin(a) * r * 0.16);
    ctx.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
    ctx.stroke();
    D.ell(ctx, cx + Math.cos(a) * (len + 4), cy + Math.sin(a) * (len + 4), i % 2 ? 1.6 : 2.5);
    ctx.fill();
  }
  ctx.restore();
}

function drawSkyline(ctx, w, h, seed, col, litCol) {
  const r = rng(seed);
  ctx.fillStyle = col;
  let x = 0;
  ctx.fillRect(0, h - 18, w, 18);
  while (x < w) {
    const bw = 28 + r() * 44;
    const bh = 46 + r() * (h - 62);
    const by = h - bh;
    ctx.fillStyle = col;
    ctx.fillRect(x, by, bw - 2, bh);
    if (r() > 0.5) {
      ctx.fillRect(x + bw * 0.42, by - 16, 4, 18);
    }
    if (litCol) {
      ctx.fillStyle = litCol;
      for (let wy = by + 10; wy < h - 22; wy += 16) {
        for (let wx = x + 6; wx < x + bw - 10; wx += 11) {
          if (r() > 0.45) ctx.fillRect(wx, wy, 5, 8);
        }
      }
    }
    x += bw;
  }
}

function letterCharm(ch, col, w, font) {
  return se({
    w,
    h: w * 1.18,
    res: 3.4,
    thick: 0.035,
    anchor: "top",
    edge: "#fff4d6",
    draw(ctx, cw, chPx) {
      const r = cw / 2 - 3;
      ctx.fillStyle = col;
      for (let i = 0; i < 14; i++) {
        D.ell(ctx, cw / 2 + Math.cos(i * 0.4488) * r * 0.86, chPx - cw / 2 + Math.sin(i * 0.4488) * r * 0.86, r * 0.2);
        ctx.fill();
      }
      D.ell(ctx, cw / 2, chPx - cw / 2, r * 0.9);
      ctx.fill();
      const tabW = Math.max(4, cw * 0.052);
      ctx.fillRect(cw / 2 - tabW / 2, 0, tabW, chPx - cw + 8);
      ctx.fillStyle = PAL.deep;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.font = `800 ${cw * 0.66}px ${font}`;
      ctx.fillText(ch, cw / 2, chPx - cw / 2 + cw * 0.225);
    },
    foil(ctx, cw, chPx) {
      ctx.lineWidth = Math.max(2.2, cw * 0.028);
      D.ell(ctx, cw / 2, chPx - cw / 2, (cw / 2 - 3) * 0.76);
      ctx.stroke();
    },
    foilTint: PAL.gold
  });
}

function drawClockFace(ctx, cw, ch, hourText = "2027") {
  const cx = cw / 2;
  const cy = ch / 2;
  const r = Math.min(cw, ch) * 0.42;
  oe(ctx, it(cx, cy, r), PAL.gold, { box: [cx - r, cy - r, r * 2, r * 2] });
  ctx.fillStyle = PAL.cream;
  D.ell(ctx, cx, cy, r * 0.84);
  ctx.fill();
  ctx.strokeStyle = PAL.deep;
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.2832 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.65, cy + Math.sin(a) * r * 0.65);
    ctx.lineTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78);
    ctx.stroke();
  }
  ctx.fillStyle = PAL.amber;
  ctx.font = `800 ${Math.round(r * 0.26)}px ${FONT.round}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(hourText, cx, cy + r * 0.36);

  // Minute & hour hands poised at 11:58 midnight countdown
  ctx.strokeStyle = PAL.deep;
  ctx.lineCap = "round";
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - r * 0.06, cy - r * 0.42);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - r * 0.16, cy - r * 0.58);
  ctx.stroke();
  ctx.fillStyle = PAL.amber;
  D.ell(ctx, cx, cy, 6);
  ctx.fill();
}

function champagnePair() {
  return se({
    w: 1.5,
    h: 1.35,
    res: 3,
    thick: 0.04,
    anchor: "bottom",
    edge: "#fff4d6",
    draw(ctx) {
      const drawFlute = (cx0, tilt) => {
        ctx.save();
        ctx.translate(cx0, 94);
        ctx.rotate(tilt);
        ctx.fillStyle = PAL.gold;
        ctx.fillRect(-3, 0, 6, 36);
        D.ell(ctx, 0, 36, 18, 5);
        ctx.fill();
        ctx.fillStyle = "rgba(255,250,240,0.9)";
        D.poly(ctx, [[-14, -56], [14, -56], [8, 2], [-8, 2]]);
        ctx.fill();
        ctx.fillStyle = PAL.gold;
        D.poly(ctx, [[-11, -36], [11, -36], [7, 0], [-7, 0]]);
        ctx.fill();
        ctx.restore();
      };
      drawFlute(52, 0.22);
      drawFlute(98, -0.22);
    },
    foil(ctx) {
      D.star(ctx, 75, 22, 12, 5, 4);
      ctx.fill();
    },
    foilTint: PAL.gold
  });
}

function fireworksFan(r = 0.85, col = PAL.gold) {
  return se({
    w: r * 2,
    h: r * 2,
    res: 3,
    thick: 0.025,
    anchor: "center",
    face: 0,
    mat: foilMat(col, 0.18),
    edge: "gilt",
    draw(ctx, cw, ch) {
      ctx.fillStyle = "#000";
      D.star(ctx, cw / 2, ch / 2, r * 92, r * 28, 10);
      ctx.fill();
    }
  });
}

function partyHatExtra(ctx, part, col = PAL.amber) {
  if (part === "head") {
    oe(ctx, Ye([[58, 36], [80, 4], [102, 36]], 0.12), col, { box: [56, 2, 48, 36] });
    ctx.fillStyle = PAL.gold;
    D.ell(ctx, 80, 5, 7);
    ctx.fill();
    ctx.fillStyle = PAL.blush;
    ctx.fillRect(62, 28, 36, 5);
  }
}

function buildCover(eng, copy, bulbs) {
  const outer = eng.outer;
  const cx = 500;
  const cy = 268;
  const rx = 322;
  const ry = 222;

  outer.add(
    se({
      w: 10,
      h: 7,
      anchor: "center",
      res: 1,
      thick: 0.03,
      edge: 0xfff4d6,
      draw(ctx) {
        ctx.fillStyle = D.lg(ctx, 0, 0, 0, 700, [PAL.sky0, PAL.sky1, PAL.sky2, "#243b70"]);
        ctx.fillRect(0, 0, 1000, 700);
        D.speckle(ctx, 180, 40, 640, 360, 240, "rgba(255,244,210,.55)", 0.6, 2.2, 19);
        drawFirework(ctx, 320, 175, 52, "rgba(248,223,150,.7)", 12);
        drawFirework(ctx, 685, 190, 46, "rgba(243,184,178,.7)", 12);
        drawSkyline(ctx, 1000, 535, 31, "#0d1630", "rgba(248,223,150,.65)");
      },
      foil(ctx) {
        or(ctx, 220, 60, 560, 260, 28, 17);
      },
      foilTint: PAL.gold
    })
  );

  const box = se({
    w: 9.84,
    h: 6.84,
    anchor: "center",
    thick: 0.7,
    face: 0x162850,
    edge: 0xf8df96,
    draw(ctx, cw, ch) {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, cw, ch);
      ctx.clearRect(20, 20, cw - 40, ch - 40);
    }
  });
  box.position.z = 0.03;
  outer.add(box);

  const moon = se({
    w: 1.05,
    h: 1.05,
    anchor: "center",
    res: 3,
    thick: 0.02,
    face: 0,
    mat: glowMat(0xffe9a8, 1.8),
    edge: glowMat(0xffd070, 1.8),
    cast: false,
    draw(ctx) {
      ctx.fillStyle = "#000";
      D.ell(ctx, 52, 52, 46);
      ctx.fill();
    }
  });
  moon.position.set(1.85, 1.78, 0.04);
  outer.add(moon);

  const p1 = puffFrame({ cx, cy, rx: rx - 4, ry: ry - 4, puff: 74, n: 15, seed: 4, face: PAL.indigo, out: 0.12 });
  p1.position.z = 0.13;
  outer.add(p1);
  const p2 = puffFrame({ cx, cy, rx: rx - 2, ry: ry - 2, puff: 58, n: 17, seed: 9, face: "#324f8c", out: 0.3 });
  p2.position.z = 0.29;
  outer.add(p2);

  // Center cover clock & skyline podium
  const coverClock = se({
    w: 2.35,
    h: 2.35,
    res: 3,
    thick: 0.055,
    anchor: "center",
    edge: "gilt",
    draw(ctx, cw, ch) {
      drawClockFace(ctx, cw, ch, "2027");
    },
    foil(ctx, cw, ch) {
      ctx.lineWidth = 3;
      D.ell(ctx, cw / 2, ch / 2, cw * 0.42);
      ctx.stroke();
    },
    foilTint: PAL.gold
  });
  coverClock.position.set(0, 0.65, 0.42);
  outer.add(coverClock);
  eng.coverClock = coverClock;

  const fwL = fireworksFan(0.55, 0xf8df96);
  fwL.position.set(-1.95, 1.32, 0.36);
  const fwR = fireworksFan(0.48, 0xf3b8b2);
  fwR.position.set(1.92, 0.95, 0.36);
  outer.add(fwL, fwR);

  const p3 = puffFrame({ cx, cy, rx, ry, puff: 42, n: 21, seed: 6, face: PAL.peri, out: 0.45 });
  p3.position.z = 0.52;
  outer.add(p3);

  const hole = (pad) => (ctx) => {
    ctx.moveTo(cx + rx + pad, cy);
    ctx.ellipse(cx, cy, rx + pad, ry + pad, 0, 0, 6.2832);
  };
  const rim = se({
    w: 10,
    h: 7,
    anchor: "center",
    res: 1.25,
    thick: 0.04,
    face: 0,
    mat: goldMat(),
    edge: goldMat(),
    draw(ctx, cw, ch) {
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.rect(0, 0, cw, ch);
      hole(4)(ctx);
      ctx.fill("evenodd");
    }
  });
  rim.position.z = 0.66;
  outer.add(rim);

  const starsDeboss = (ctx) => {
    const r = rng(27);
    for (let i = 0; i < 60; i++) {
      const x = r() * 1000;
      const y = r() * 700;
      if (Math.hypot((x - cx) / (rx + 48), (y - cy) / (ry + 48)) < 1) continue;
      if (y > 555 && x > 120 && x < 880) continue;
      if (x < 56 || x > 944 || y < 56 || y > 644) continue;
      D.star(ctx, x, y, 7 + r() * 6, 3, 4);
      ctx.fill();
    }
  };

  const front = se({
    w: 10,
    h: 7,
    anchor: "center",
    res: 2.2,
    thick: 0.06,
    edge: 0xf8df96,
    bump: 0.03,
    draw(ctx) {
      ctx.beginPath();
      ctx.rect(0, 0, 1000, 700);
      hole(14)(ctx);
      ctx.save();
      ctx.clip("evenodd");
      ctx.fillStyle = PAL.navy;
      ctx.fillRect(0, 0, 1000, 700);
      ctx.fillStyle = D.rg(ctx, 500, 300, 80, 580, ["rgba(141,174,230,.15)", "rgba(7,13,31,.4)"]);
      ctx.fillRect(0, 0, 1000, 700);
      ctx.fillStyle = "#1d3162";
      starsDeboss(ctx);
      ctx.restore();
    },
    foil(ctx) {
      ctx.lineWidth = 4;
      D.rr(ctx, 26, 26, 948, 648, 22);
      ctx.stroke();
      ctx.lineWidth = 2;
      D.rr(ctx, 36, 36, 928, 628, 16);
      ctx.stroke();
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx + 24, ry + 24, 0, 0, 7);
      ctx.stroke();
      for (const s of [-1, 1]) {
        D.star(ctx, 500 + s * 408, 628, 11);
        ctx.fill();
        D.star(ctx, 500 + s * 432, 602, 7);
        ctx.fill();
      }
    },
    deboss(ctx) {
      starsDeboss(ctx);
    },
    foilTint: PAL.gold
  });
  front.position.z = 0.72;
  outer.add(front);

  // Chasing fairy bulbs crowning the cover oval
  const coverBulbs = [];
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * (0.18 + (i / 10) * 0.64);
    const bx = Math.cos(a) * 3.45;
    const by = 0.82 + Math.sin(a) * 2.4;
    const b = sphere(0.052, bulbs[i % 3]);
    b.position.set(bx, by, 0.80);
    outer.add(b);
    coverBulbs.push(b);
  }
  eng.coverBulbs = coverBulbs;

  const titleObj = se({
    w: 8.2,
    h: 1.05,
    res: 2.6,
    thick: 0.055,
    face: 0,
    mat: goldMat(0.18),
    edge: goldMat(0.28),
    tol: 0.25,
    draw(ctx) {
      ctx.fillStyle = "#000";
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      fitFont(ctx, copy.cover, 84, FONT.round, 5, 760, "800 ");
      Ht(ctx, copy.cover, 410, 82, 5);
    }
  });
  titleObj.position.set(0, -3.14, 0.78);
  outer.add(titleObj);

  const tag = se({
    w: 2.6,
    h: 1,
    res: 3,
    thick: 0.035,
    anchor: "center",
    edge: "#fff4d6",
    draw(ctx) {
      ctx.fillStyle = PAL.cream;
      D.rr(ctx, 2, 2, 256, 96, 8);
      ctx.fill();
      ctx.globalCompositeOperation = "destination-out";
      D.ell(ctx, 18, 50, 6);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = PAL.amber;
      ctx.lineWidth = 2;
      D.rr(ctx, 34, 10, 216, 80, 4);
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = PAL.deep;
      fitFont(ctx, copy.tag1, 13.5, FONT.sans, 1.3, 194, "600 ");
      Ht(ctx, copy.tag1, 44, 38, 1.3);
      ctx.fillStyle = PAL.amber;
      fitFont(ctx, copy.tag2, 12, FONT.sans, 1.1, 194, "600 ");
      Ht(ctx, copy.tag2, 44, 64, 1.1);
    }
  });
  tag.position.set(3.45, 2.75, 0.8);
  tag.rotation.z = -0.1;
  outer.add(tag);
}

function buildInside(eng, copy, bulbs) {
  const parts = { bubbles: [], actors: [] };

  eng.inner.add(
    se({
      w: 10,
      h: 7,
      res: 1.1,
      thick: 0.012,
      edge: 0xf8df96,
      draw(ctx) {
        ctx.fillStyle = D.lg(ctx, 0, 0, 0, 700, [PAL.sky0, PAL.sky1, PAL.sky2, "#243a6d"]);
        ctx.fillRect(0, 0, 1000, 700);
        D.speckle(ctx, 40, 30, 920, 420, 420, "rgba(255,244,210,.55)", 0.5, 2.0, 27);
        drawFirework(ctx, 210, 180, 68, "rgba(248,223,150,.55)", 14);
        drawFirework(ctx, 790, 170, 72, "rgba(243,184,178,.55)", 14);
        drawFirework(ctx, 500, 125, 56, "rgba(141,174,230,.5)", 12);
      },
      foil(ctx) {
        or(ctx, 50, 40, 900, 380, 56, 33);
        ctx.lineWidth = 3;
        D.rr(ctx, 20, 20, 960, 660, 14);
        ctx.stroke();
      },
      foilTint: PAL.gold
    })
  );

  const moonGlow = se({
    w: 1.5,
    h: 1.5,
    anchor: "center",
    res: 3,
    thick: 0.02,
    face: 0,
    mat: glowMat(0xffe9a8, 1.8),
    edge: glowMat(0xffd070, 1.8),
    cast: false,
    draw(ctx) {
      ctx.fillStyle = "#000";
      D.ell(ctx, 75, 75, 68);
      ctx.fill();
    }
  });
  moonGlow.position.set(2.55, 3.3, 0.014);
  eng.inner.add(moonGlow);

  const floorCard = se({
    w: 10,
    h: 2.6,
    res: 1,
    thick: 0.012,
    anchor: "center",
    edge: 0xf8df96,
    draw(ctx) {
      ctx.fillStyle = "#16244a";
      ctx.fillRect(0, 0, 1000, 260);
      const r = rng(18);
      ctx.fillStyle = "rgba(248,223,150,.22)";
      for (let i = 0; i < 48; i++) {
        D.star(ctx, r() * 1000, r() * 260, 6 + r() * 8, 2.5, 4);
        ctx.fill();
      }
    }
  });
  floorCard.position.z = 0.001;
  eng.floor.add(floorCard);

  // Midnight celebration crown with city skyline & chasing lights
  const crown = new THREE.Group();
  eng.slot.add(crown);
  const cCloud = bank({ w: 9.2, h: 2.1, color: "#1d3263", seed: 28, thick: 0.024, n: 15 });
  cCloud.position.set(0, 6.2, -0.1);
  crown.add(cCloud);

  const crownStars = [];
  for (const [fx, fy, sc, col] of [
    [-3.3, 7.6, 0.62, 0xf8df96],
    [3.35, 7.5, 0.58, 0xf3b8b2],
    [0, 8.2, 0.68, 0xf8df96]
  ]) {
    const fw = fireworksFan(sc, col);
    fw.position.set(fx, fy, -0.05);
    crown.add(fw);
    crownStars.push(fw);
  }

  const stringPts = sag([-4.4, 6.85, -0.02], [4.4, 6.85, -0.02], 0.34, 16);
  rope(crown, stringPts, 0xf8df96, 0.01, 24);
  const crownBulbs = [];
  for (let i = 1; i < stringPts.length - 1; i++) {
    const b = sphere(0.062, bulbs[i % 3]);
    b.position.set(stringPts[i][0], stringPts[i][1] - 0.06, 0.02);
    crown.add(b);
    crownBulbs.push(b);
  }

  // Side wings: illuminated skyline towers + golden firework clusters
  const wings = [];
  for (const s of [-1, 1]) {
    const wg = new THREE.Group();
    eng.slot.add(wg);
    const tower = se({
      w: 2.5,
      h: 4.1,
      res: 2,
      thick: 0.032,
      edge: "#f8df96",
      draw(ctx) {
        drawSkyline(ctx, 250, 410, 40 + s, PAL.navy, PAL.gold);
      },
      foil(ctx) {
        drawFirework(ctx, 125, 86, 56, "#000", 12);
      },
      foilTint: PAL.gold
    });
    tower.position.set(s * 0.22, 0, -0.08);
    wg.add(tower);

    const wFw = fireworksFan(0.55, s < 0 ? 0xf8df96 : 0xf3b8b2);
    wFw.position.set(s * 0.35, 3.65, -0.04);
    wg.add(wFw);
    crownStars.push(wFw);

    wg.userData = { s, x0: s * 3.4, x1: s * 6, a: 0.4 + (s > 0 ? 0.05 : 0), b: 0.74 };
    wings.push(wg);
  }

  // Layer 0.45: Art-Deco lampposts + "WELCOME" + 2x "2 0 2 7" medallions
  const st = (x, y) => ({ x, y, w: 0.22 });
  const l045 = eng.layer(0.45, { struts: [st(-4.45, 4.6), st(4.45, 4.6)] });
  l045.add(row({ w: 9.9, h: 2.1, color: "#1d3263", seed: 14, dip: 0.5, kind: "hill" }));

  for (const s of [-1, 1]) {
    const post = se({
      w: 0.7,
      h: 6.9,
      res: 2,
      thick: 0.04,
      edge: "#fff4d6",
      draw(ctx) {
        ctx.fillStyle = PAL.navy;
        D.rr(ctx, 24, 52, 22, 636, 4);
        ctx.fill();
        D.rr(ctx, 12, 650, 46, 38, 6);
        ctx.fill();
        ctx.fillStyle = PAL.gold;
        ctx.fillRect(20, 120, 30, 8);
        ctx.fillRect(20, 560, 30, 8);
        D.ell(ctx, 35, 36, 22, 22);
        ctx.fill();
      },
      foil(ctx) {
        ctx.fillRect(28, 60, 14, 590);
      },
      foilTint: PAL.gold
    });
    post.position.set(s * 4.45, 0, 0.06);
    l045.add(post);
    const globe = sphere(0.22, glowMat(0xffe6a4, 2.1));
    globe.position.set(s * 4.45, 6.52, 0.08);
    l045.add(globe);
  }

  const charms = [];
  const hangBunting = (txt, y, sagAmt, size, cols, z) => {
    const p0 = [-4.42, y, z];
    const p1 = [4.42, y, z];
    const len = txt.length;
    rope(l045, sag(p0, p1, sagAmt, 24), 0xf8df96, 0.012, 48);
    [...txt].forEach((ch, idx) => {
      if (ch === " ") return;
      const u = (idx + 1) / (len + 1);
      const px = lerp(p0[0], p1[0], u);
      const py = y - sagAmt * 4 * u * (1 - u);
      const pivot = new THREE.Group();
      pivot.position.set(px, py, z + 0.02 + (idx % 2) * 0.03);
      const tag = letterCharm(ch, cols[idx % cols.length], size, FONT.round);
      tag.castShadow = false;
      pivot.add(tag);
      l045.add(pivot);
      charms.push(pivot);
    });
  };
  const head2Chars = Math.max(4, [...String(copy.head2 || "")].length);
  const head2Size = Math.min(1.56, 7.6 / head2Chars);
  hangBunting(copy.head1, 6.6, 0.26, 0.98, [PAL.gold, PAL.cream, PAL.blush, PAL.peri], 0.16);
  hangBunting(copy.head2, 5.38, 0.24, head2Size, [PAL.gold, PAL.blush, PAL.cream, PAL.peri], 0.3);

  // Layer 0.95: Midnight city skyline terrace
  const l095 = eng.layer(0.95, { struts: [st(-4.4, 1.2), st(4.4, 1.2)] });
  const cityMid = se({
    w: 9.7,
    h: 2.8,
    res: 1.8,
    thick: 0.035,
    edge: "#f8df96",
    draw(ctx) {
      drawSkyline(ctx, 970, 280, 61, "#182b57", "rgba(248,223,150,.7)");
    }
  });
  l095.add(cityMid);

  // Layer 1.5: Grand Midnight Clock Tower + Clinking Champagne Flutes
  const l15 = eng.layer(1.5, { struts: [st(-0.6, 0.9), st(0.6, 0.9)] });
  const clockTower = new THREE.Group();
  l15.add(clockTower);

  const towerBody = se({
    w: 2.9,
    h: 3.1,
    res: 2.2,
    thick: 0.06,
    edge: "#f8df96",
    draw(ctx) {
      oe(ctx, Ye([[32, 310], [42, 68], [145, 16], [248, 68], [258, 310]], 0.08), PAL.navy, { box: [30, 14, 230, 296] });
      ctx.fillStyle = PAL.indigo;
      D.rr(ctx, 54, 180, 182, 130, 14);
      ctx.fill();
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(38, 174, 214, 12);
      ctx.fillRect(26, 298, 238, 12);
    },
    foil(ctx) {
      ctx.lineWidth = 3;
      D.rr(ctx, 44, 62, 202, 236, 14);
      ctx.stroke();
    },
    foilTint: PAL.gold
  });
  clockTower.add(towerBody);

  const stageClock = se({
    w: 1.7,
    h: 1.7,
    res: 3,
    thick: 0.045,
    anchor: "center",
    edge: "gilt",
    draw(ctx, cw, ch) {
      drawClockFace(ctx, cw, ch, "12:00");
    }
  });
  stageClock.position.set(0, 1.92, 0.07);
  clockTower.add(stageClock);

  const flutes = champagnePair();
  flutes.position.set(0, 0.06, 0.14);
  clockTower.add(flutes);

  for (let i = 0; i < 6; i++) {
    const r0 = 0.045 + (i % 2) * 0.02;
    const bub = sphere(r0, glitterMat(0xffe9b4));
    bub.userData = { x0: (i - 2.5) * 0.14, y0: 1.15 + (i % 3) * 0.25, ph: i * 1.1, r0 };
    bub.position.set(bub.userData.x0, bub.userData.y0, 0.2);
    clockTower.add(bub);
    parts.bubbles.push(bub);
  }

  // Layer 2: Party Bear with Sparkler & Tuxedo Fox with Champagne Bottle
  const l2 = eng.layer(2, { struts: [st(-3.3, 0.6), st(3.2, 0.6)] });
  const actors = [];

  const bear = castPiece(
    { sp: "bear", fur: "#8b5a3a", belly: "#ecd6b4", arms: "wave", vest: PAL.navy, bw: 1.1, face: "happy", extra: partyHatExtra },
    1.0
  );
  bear.position.set(-3.2, 0, 0);
  l2.add(bear);
  actors.push(bear);

  const sparkler = se({
    w: 0.7,
    h: 1.15,
    res: 3.4,
    thick: 0.025,
    edge: "#fff4d6",
    draw(ctx) {
      ctx.strokeStyle = PAL.gold;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(35, 110);
      ctx.lineTo(35, 40);
      ctx.stroke();
      drawFirework(ctx, 35, 34, 24, PAL.gold, 12);
    }
  });
  sparkler.position.set(0.68, 0.85, 0.1);
  bear.add(sparkler);
  const sparkGlow = sphere(0.11, glowMat(0xffe698, 2.8));
  sparkGlow.position.set(0.68, 1.65, 0.14);
  bear.add(sparkGlow);
  parts.sparkGlow = sparkGlow;

  const fox = castPiece(
    { sp: "fox", fur: "#e2772c", belly: "#fbf0dc", arms: "hold", scarf: PAL.gold, vest: PAL.deep, bh: 1.08, face: "happy", extra: partyHatExtra },
    1.02
  );
  fox.position.set(3.15, 0, 0);
  l2.add(fox);
  actors.push(fox);

  const bottle = se({
    w: 0.6,
    h: 1.15,
    res: 3.4,
    thick: 0.035,
    anchor: "center",
    edge: "#fff4d6",
    draw(ctx) {
      oe(ctx, Ye([[20, 108], [20, 56], [26, 40], [26, 12], [34, 12], [34, 40], [40, 56], [40, 108]], 0.12), "#1d4a3a", { box: [16, 10, 28, 100] });
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(25, 12, 10, 20);
      ctx.fillRect(21, 66, 18, 22);
    },
    foil(ctx) {
      ctx.fillRect(21, 66, 18, 22);
    },
    foilTint: PAL.gold
  });
  bottle.position.set(-0.08, 0.78, 0.14);
  bottle.rotation.z = 0.25;
  fox.add(bottle);

  // Layer 2.3: Star-balloon Rabbit, Party Hedgehog, Gifts stack & 2027 Signpost
  const l23 = eng.layer(2.3, {});
  const rabbit = castPiece({ sp: "rabbit", fur: "#fbf5e6", belly: "#ffffff", arms: "hold", scarf: PAL.blush, bw: 0.92, extra: partyHatExtra }, 0.82);
  rabbit.position.set(-1.95, 0, 0);
  l23.add(rabbit);
  actors.push(rabbit);

  const starBalloon = se({
    w: 0.9,
    h: 0.95,
    res: 3.6,
    thick: 0.03,
    anchor: "center",
    face: 0,
    mat: foilMat(0xf8df96, 0.2),
    edge: "gilt",
    draw(ctx, cw, ch) {
      ctx.fillStyle = "#000";
      D.star(ctx, cw / 2, ch / 2, 38, 17, 5);
      ctx.fill();
    }
  });
  starBalloon.position.set(-0.35, 2.05, 0.08);
  rabbit.add(starBalloon);
  rope(rabbit, [[-0.25, 0.85, 0.08], [-0.35, 1.65, 0.08]], 0xfffaf0, 0.008, 6);

  const giftStack = se({
    w: 1.5,
    h: 1.25,
    res: 3,
    thick: 0.045,
    edge: "#fff4d6",
    draw(ctx) {
      oe(ctx, An(14, 52, 76, 70, 8), PAL.indigo, { box: [14, 52, 76, 70] });
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(46, 52, 12, 70);
      ctx.fillRect(14, 82, 76, 10);
      oe(ctx, An(64, 72, 66, 50, 6), PAL.blush, { box: [64, 72, 66, 50] });
      ctx.fillStyle = PAL.navy;
      ctx.fillRect(92, 72, 10, 50);
    },
    foil(ctx) {
      ctx.fillRect(46, 52, 12, 70);
    },
    foilTint: PAL.gold
  });
  giftStack.position.set(1.65, 0, 0.04);
  l23.add(giftStack);

  const yearPost = se({
    w: 1.5,
    h: 1.85,
    res: 3,
    thick: 0.045,
    edge: "#fff4d6",
    draw(ctx) {
      ctx.fillStyle = PAL.gold;
      D.rr(ctx, 70, 64, 10, 120, 3);
      ctx.fill();
      D.rr(ctx, 14, 14, 122, 62, 10);
      ctx.fillStyle = PAL.navy;
      ctx.fill();
      ctx.strokeStyle = PAL.gold;
      ctx.lineWidth = 3;
      D.rr(ctx, 18, 18, 114, 54, 8);
      ctx.stroke();
      ctx.fillStyle = PAL.gold;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      fitFont(ctx, copy.post, 28, FONT.round, 2, 98, "800 ");
      Ht(ctx, copy.post, 75, 46, 2);
    },
    foil(ctx) {
      ctx.lineWidth = 3;
      D.rr(ctx, 18, 18, 114, 54, 8);
      ctx.stroke();
    },
    foilTint: PAL.gold
  });
  yearPost.position.set(4.35, 0, 0);
  l23.add(yearPost);

  const l252 = eng.layer(2.52, {});
  l252.add(
    se({
      w: 9.8,
      h: 0.24,
      res: 2,
      thick: 0.03,
      face: PAL.indigo,
      edge: "#f8df96",
      draw(ctx) {
        ctx.fillStyle = "#000";
        for (let x = 0; x <= 980; x += 28) {
          D.ell(ctx, x + 14, 14, 16, 12);
          ctx.fill();
        }
        ctx.fillRect(0, 14, 980, 10);
      }
    })
  );

  let boomT = -9;
  const triggerCountdown = (s) => {
    boomT = s.t;
    eng.celebrate();
  };
  eng.addClick(clockTower, triggerCountdown, (s) => s.p > 0.9);
  eng.addClick(fox, triggerCountdown, (s) => s.p > 0.9);
  actors.push(clockTower);

  eng.tickTheme = (t, st) => {
    const p = st.p;
    const m = st.reduced ? 0 : 1;
    crown.position.set(0, lerp(-3.6, 0, eng.pops(p, 0.34, 0.66, 1.15)), 0);
    for (const w of wings) {
      const u = w.userData;
      const e = eng.pops(p, u.a, u.b, 1.1);
      const ce = clamp(e);
      w.position.x = lerp(u.x0, u.x1, e);
      w.position.y = lerp(0.05, -0.33, ce);
      w.position.z = -0.12 * ce;
      w.scale.z = 1 + 2.2 * ce;
    }
    charms.forEach((c, i) => {
      c.rotation.z = Math.sin(t * (1.1 + (i % 5) * 0.13) + i * 1.7) * 0.07 * m;
    });
    crownStars.forEach((s0, i) => {
      s0.rotation.z = t * (0.25 + i * 0.05) * (i % 2 ? -1 : 1) * m;
    });
    parts.bubbles.forEach((b) => {
      const cycle = ((t * 0.45 * m + b.userData.ph) % 1);
      b.position.y = b.userData.y0 + cycle * 0.65;
      b.scale.setScalar((b.userData.r0 || 0.05) * (1 - cycle * 0.65));
    });
    if (parts.sparkGlow) {
      const sg = 1 + Math.sin(t * 14 * m) * 0.22;
      parts.sparkGlow.scale.setScalar(0.11 * sg);
    }
    const bt = st.t - boomT;
    const hop = bt > 0 && bt < 0.7 ? Math.sin((bt / 0.7) * Math.PI) : 0;
    clockTower.position.y = hop * 0.16;
    fox.position.y = hop * 0.25;
    bear.position.y = hop * 0.2;
    rabbit.position.y = hop * 0.22;
    starBalloon.position.y = 2.05 + Math.sin(t * 1.4) * 0.06 * m;
    actors.forEach((a, i) => {
      if (a.userData && a.userData.head) {
        a.userData.head.rotation.z = Math.sin(t * (1.1 + i * 0.17) + i * 2) * 0.05 * m;
      }
    });
    const fast = eng.celebrateT !== undefined && st.t - eng.celebrateT < 2.6;
    const spd = fast ? 14 : 2.5;
    bulbs.forEach((b, i) => {
      const k = st.reduced ? 1 : 0.5 + 0.5 * Math.sin(t * spd - i * 2.094);
      b.color.copy(b.userData.base).multiplyScalar(0.5 + 0.85 * k * k);
    });
  };
}

export const babyTheme = {
  id: "baby",
  label: "Welcome 2027",
  blurb: "Midnight Countdown: ringing in 2027",
  title: "Welcome 2027",
  copy: DEFAULT_COPY,
  editableFields: [
    { key: "cover", label: "Cover Main Title", max: 24 },
    { key: "tag1", label: "Tag Line 1", max: 24 },
    { key: "tag2", label: "Tag Line 2", max: 24 },
    { key: "head1", label: "Bunting Line 1", max: 14 },
    { key: "head2", label: "Bunting Line 2", max: 16 },
    { key: "sheetTitle", label: "Sheet Heading", max: 28 },
    { key: "sheetSub", label: "Sheet Subtitle", max: 56 }
  ],
  day: false,
  bg: 0x0b1224,
  table: "felt",
  tableBase: "#14203b",
  tableTint: 0xdce6ff,
  stock: 0x132247,
  stockEdge: 0x2b477e,
  sheetEdge: "gilt",
  strut: 0x8daee6,
  fonts: ['800 20px "Baloo 2"', '600 20px "Josefin Sans"', 'italic 500 20px "Playfair Display"'],
  keyColor: 0xfff0d4,
  keyIntensity: 3.1,
  envIntensity: 0.44,
  bloom: 0.92,
  vignette: 0.36,
  innerLight: 0xffd58a,
  innerLightK: 1.0,
  innerLightPos: [0, 1.5, -1.2],
  aoIntensity: 2.5,
  aoTint: 0x080f22,
  dust: 0xffe9b4,
  fog: [18, 64],
  confetti: {
    cols: [0xf8df96, 0xfffaf0, 0xf3b8b2, 0x5c84cc, 0xe8b54c],
    shape: "star",
    glitter: 0xffe9b4,
    foil: 0xf8df96
  },
  ui: {
    encore: "Countdown",
    sample: "Welcome 2027",
    vars: {
      gold: "#f8df96",
      cta1: "#f8df96",
      cta2: "#c99636",
      ctaInk: "#131c36",
      panel: "#132247",
      panel2: "#1e3468",
      line: "#4a6ca8",
      pill: "rgba(19,34,71,.92)",
      muted: "#c9d7f2",
      display: '"Baloo 2","Trebuchet MS",sans-serif',
      load1: "#f8df96",
      load2: "#0b1224"
    }
  },
  extents: { top: 9.3, side: 7.4, sideY: 4.8 },
  env: {
    ambient: 0x141b30,
    list: [
      { pos: [0, 42, 0.5], size: [16, 10], color: 0xfff2dc, k: 3.2 },
      { pos: [3, 30, -15], size: [12, 7], color: 0xffeccd, k: 5 },
      { pos: [-9, 24, -19], size: [5, 4], color: 0xffffff, k: 16 },
      { pos: [-14, 22, -16], size: [24, 11], color: 0xfff1dc, k: 3.6 },
      { pos: [16, 18, -10], size: [9, 14], color: 0xb9ccff, k: 1.8 },
      { pos: [0, 30, 6], size: [16, 16], color: 0xfff6ea, k: 1 },
      { pos: [-9, -11, 27], size: [6, 4], color: 0xffe6b0, k: 22 },
      { pos: [5, -14, 26], size: [4, 3], color: 0xfffaf0, k: 34 },
      { pos: [15, -9, 23], size: [4, 5], color: 0xffe0b0, k: 14 },
      { pos: [0, -19, 22], size: [14, 1.6], color: 0xffffff, k: 26 },
      { pos: [0, 5, 36], size: [34, 5], color: 0xd8e2ff, k: 0.7 }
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
        ctx.fillStyle = PAL.navy;
        ctx.fillRect(0, 0, 1000, 440);
        ctx.fillStyle = PAL.cream;
        ctx.font = `italic 500 25px ${FONT.serif}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(copy.flap2, 500, 290);
      },
      foil(ctx) {
        ctx.lineWidth = 3;
        D.rr(ctx, 28, 28, 944, 384, 22);
        ctx.stroke();
        fitFont(ctx, copy.flap1, 62, FONT.round, 5, 860, "800 ");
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
        ctx.fillStyle = PAL.sky1;
        ctx.fillRect(0, 0, 500, 440);
        ctx.fillStyle = "#1c2d5c";
        for (let r = 0; r < 6; r++) {
          for (let c = 0; c < 6; c++) {
            D.star(ctx, c * 96 + (r % 2 ? 48 : 0), r * 80 + 20, 20, 8, 4);
            ctx.fill();
          }
        }
      },
      foil(ctx) {
        ctx.lineWidth = 4;
        ctx.strokeRect(18, 18, 464, 404);
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 5; c++) {
            D.star(ctx, c * 100 + 50, r * 90 + 40, 8, 3, 4);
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
      font: FONT.round,
      weight: "800 ",
      line: PAL.navy,
      titleInk: PAL.navy,
      accent: PAL.amber,
      ink: PAL.deep,
      px: 52,
      sp: 6,
      mark(c, x, y, r) {
        D.star(c, x, y, r, r * 0.42, 5);
        c.fill();
      }
    });
  },
  build(eng, opts = {}) {
    const copy = { ...DEFAULT_COPY, ...(opts.copyOverrides || {}) };
    const bulbs = createChaseBulbs(0xffe09a, 5.2);
    eng._bulbs = bulbs;
    buildCover(eng, copy, bulbs);
    buildInside(eng, copy, bulbs);
    const sh = eng.sheet;
    babyTheme.printSheet(sh.base.getContext("2d"), sh.W / 2000, sh.maskBase.getContext("2d"), copy);
    sh.commit();
  },
  tick(t, st, eng) {
    if (eng.tickTheme) eng.tickTheme(t, st);
  },
  celebrate(st, eng) {
    eng.celebrateT = st.t;
  }
};
