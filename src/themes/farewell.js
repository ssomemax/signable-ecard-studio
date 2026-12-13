import * as THREE from "three";
import { D, rng, clamp, lerp, foilMat, glowMat, paperMat, hasCJK, withCjkFont } from "../engine/paper.js";
import { se, oe, it, Ye, An, Ot, Ht } from "../engine/artHelpers.js";
import { bank, castPiece, critter, dieLetters, fitFont, pathLetters, puffFrame, ribbon, rope, row, sag, sheetPrint } from "../engine/critters.js";

const PAL = {
  sky: "#8fd0ee",
  skyD: "#6dbde6",
  skyL: "#c9ecf8",
  cream: "#fbf3e2",
  navy: "#1f3a5f",
  coral: "#f0705c",
  mustard: "#f5bd4a",
  teal: "#2f9c8c",
  red: "#d8413f",
  blue: "#2c5aa0",
  grass: "#86cc8e",
  grassD: "#4fa56c",
  hill: "#a9dcc4"
};

const FONT = {
  fat: '"Abril Fatface", Georgia, serif',
  sans: '"Josefin Sans", "Trebuchet MS", sans-serif',
  serif: '"Playfair Display", Georgia, serif'
};

const DEFAULT_COPY = {
  title: "BON VOYAGE",
  plaque: "BY BALLOON MAIL",
  tag1: "TO: THE NEXT ADVENTURE",
  tag2: "FROM: ALL OF US",
  stamp: "FIRST CLASS",
  sign1: ["WE MISS YOU", "ALREADY"],
  sign2: ["SEND", "SNACKS"],
  post: ["NEXT ADVENTURE", "OLD DESK", "SNACKS"],
  basket: "WE WILL TRY TO COPE",
  flap1: "PARTING WORDS",
  flap2: "unfold, read, and add yours",
  sheetTitle: "PARTING WORDS",
  sheetSub: "Leave one for the road"
};

const goldMat = (r = 0.26) => foilMat(0xffe9b4, r);
const GORES = 9;
const goreX = (i) => Math.sin(((-90 + (i * 180) / GORES) * Math.PI) / 180);
const bandY = (cw, x) => {
  const rad = cw / 2 - 6;
  const cx = rad + 6;
  const u = Math.min(1, Math.abs((x - cw / 2) / rad));
  return cx - rad * 0.04 + rad * 0.2 * Math.sqrt(1 - u * u);
};

function aviatorCap(ctx, part) {
  if (part === "head") {
    oe(ctx, Ye([[42, 78], [46, 54], [80, 42], [114, 54], [118, 78], [100, 64], [60, 64]], 0.4), "#8a5a3a", { box: [40, 40, 80, 40] });
    for (const x of [62, 98]) {
      ctx.fillStyle = "#f3d27c";
      D.ell(ctx, x, 60, 12);
      ctx.fill();
      ctx.fillStyle = "#cfeaf8";
      D.ell(ctx, x, 60, 8.5);
      ctx.fill();
    }
    ctx.fillStyle = "#6b4226";
    ctx.fillRect(72, 57, 16, 6);
  }
}

function gorePts(w, h, s) {
  const cx = w / 2;
  const rx = w / 2 - 6;
  const cy = rx + 6;
  const bot = h - 10;
  const neck = w * 0.13;
  const pts = [];
  for (let i = 0; i <= 12; i++) {
    const a = ((i / 12) * Math.PI) / 2;
    pts.push([cx + s * rx * Math.sin(a), cy - rx * Math.cos(a)]);
  }
  const p0 = [cx + s * rx, cy];
  const p1 = [cx + s * rx, cy + (bot - cy) * 0.45];
  const p2 = [cx + s * (neck + (rx - neck) * 0.3), bot - (bot - cy) * 0.3];
  const p3 = [cx + s * neck, bot];
  for (let i = 1; i <= 12; i++) {
    const t = i / 12;
    const u = 1 - t;
    pts.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
    ]);
  }
  return pts;
}

function gorePath(ctx, w, h, idx) {
  const a = gorePts(w, h, goreX(idx));
  const b = gorePts(w, h, goreX(idx + 1)).reverse();
  ctx.beginPath();
  a.concat(b).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
}

function balloonOutline(ctx, w, h) {
  const a = gorePts(w, h, -1);
  const b = gorePts(w, h, 1).reverse();
  ctx.beginPath();
  a.concat(b).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
}

function balloonShade(ctx, w, h, filter) {
  for (let i = 0; i < GORES; i++) {
    if (filter && !filter(i)) continue;
    const mid = Math.abs((goreX(i) + goreX(i + 1)) / 2);
    gorePath(ctx, w, h, i);
    ctx.fillStyle = `rgba(20,10,60,${0.02 + mid * mid * 0.2})`;
    ctx.fill();
  }
}

function balloon3D(w, h, cols, opts = {}) {
  const grp = new THREE.Group();
  const thick = opts.thick ?? 0.05;
  const res = opts.res ?? 2;
  const cw = w * 100;
  const ch = h * 100;
  const rad = cw / 2 - 6;

  const back = se({
    w,
    h,
    res,
    thick,
    edge: "#ffffff",
    draw(ctx) {
      balloonOutline(ctx, cw, ch);
      ctx.fillStyle = cols[0];
      ctx.fill();
      for (const i of [2, 6]) {
        gorePath(ctx, cw, ch, i);
        ctx.fillStyle = cols[2];
        ctx.fill();
      }
      balloonShade(ctx, cw, ch);
    }
  });
  const mid = se({
    w,
    h,
    res,
    thick: thick * 0.7,
    edge: "#ffffff",
    draw(ctx) {
      for (let i = 1; i < GORES; i += 2) {
        gorePath(ctx, cw, ch, i);
        ctx.fillStyle = cols[1];
        ctx.fill();
      }
      balloonShade(ctx, cw, ch, (i) => i % 2);
    }
  });
  mid.position.z = thick + 0.012;

  const band = se({
    w,
    h,
    res,
    thick: thick * 0.7,
    edge: "gilt",
    draw(ctx) {
      ctx.save();
      balloonOutline(ctx, cw, ch);
      ctx.clip();
      ctx.beginPath();
      for (let x = 0; x <= cw; x += 6) ctx.lineTo(x, bandY(cw, x));
      for (let x = cw; x >= 0; x -= 6) ctx.lineTo(x, bandY(cw, x) + rad * 0.2);
      ctx.closePath();
      ctx.fillStyle = PAL.navy;
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = PAL.navy;
      D.rr(ctx, cw / 2 - cw * 0.15, ch - 20, cw * 0.3, 18, 5);
      ctx.fill();
      ctx.fillStyle = cols[2];
      D.ell(ctx, cw / 2, 9, cw * 0.07, 7);
      ctx.fill();
    },
    foil(ctx) {
      for (let i = 0; i < 7; i++) {
        const x = cw / 2 + rad * Math.sin(((-66 + i * 22) * Math.PI) / 180);
        D.star(ctx, x, bandY(cw, x) + rad * 0.1, rad * 0.062);
        ctx.fill();
      }
      ctx.fillRect(cw / 2 - cw * 0.15, ch - 14, cw * 0.3, 3);
    }
  });
  band.position.z = thick * 1.7 + 0.03;
  grp.add(back, mid, band);
  grp.userData = { w, h };
  return grp;
}

function basket3D(w, h, res = 3) {
  return se({
    w,
    h,
    res,
    thick: 0.05,
    edge: "#f3dcb8",
    draw(ctx, cw, ch) {
      oe(ctx, Ye([[cw * 0.04, ch * 0.14], [cw * 0.96, ch * 0.14], [cw * 0.86, ch * 0.96], [cw * 0.14, ch * 0.96]], 0.12), "#c4935a", { box: [0, 0, cw, ch] });
      ctx.save();
      D.blob(ctx, [[cw * 0.04, ch * 0.14], [cw * 0.96, ch * 0.14], [cw * 0.86, ch * 0.96], [cw * 0.14, ch * 0.96]], true, 0.12);
      ctx.clip();
      ctx.strokeStyle = "rgba(96,58,22,.55)";
      ctx.lineWidth = ch * 0.02;
      for (let i = 1; i < 7; i++) {
        ctx.beginPath();
        ctx.moveTo(0, ch * (0.14 + i * 0.12));
        ctx.lineTo(cw, ch * (0.14 + i * 0.12));
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(255,236,200,.45)";
      ctx.lineWidth = cw * 0.012;
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.moveTo((cw * (i + 0.5)) / 12, ch * 0.14);
        ctx.lineTo(cw * (0.14 + ((i + 0.5) / 12) * 0.72), ch);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = PAL.red;
      D.rr(ctx, 0, ch * 0.04, cw, ch * 0.16, ch * 0.07);
      ctx.fill();
    },
    foil(ctx, cw, ch) {
      ctx.fillRect(cw * 0.04, ch * 0.17, cw * 0.92, ch * 0.02);
    }
  });
}

function flatBalloon(ctx, w, h, cols) {
  const bw = w;
  const bh = h * 0.76;
  balloonOutline(ctx, bw, bh);
  ctx.fillStyle = cols[0];
  ctx.fill();
  for (let i = 1; i < GORES; i += 2) {
    gorePath(ctx, bw, bh, i);
    ctx.fillStyle = cols[1];
    ctx.fill();
  }
  for (const i of [2, 6]) {
    gorePath(ctx, bw, bh, i);
    ctx.fillStyle = cols[2];
    ctx.fill();
  }
  ctx.strokeStyle = "#8a6a48";
  ctx.lineWidth = Math.max(1.2, w * 0.014);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(w / 2 + s * w * 0.12, bh - 8);
    ctx.lineTo(w / 2 + s * w * 0.1, h * 0.88);
    ctx.stroke();
  }
  ctx.fillStyle = "#b98a4e";
  D.rr(ctx, w / 2 - w * 0.12, h * 0.87, w * 0.24, h * 0.12, 3);
  ctx.fill();
  ctx.fillStyle = PAL.red;
  ctx.fillRect(w / 2 - w * 0.13, h * 0.86, w * 0.26, h * 0.025);
}

function sunProp(rad) {
  const grp = new THREE.Group();
  const w = rad * 2.9;
  const cw = w * 100;
  const c = cw / 2;
  const r1 = se({
    w,
    h: w,
    anchor: "center",
    res: 2,
    thick: 0.03,
    face: "#f5bd4a",
    edge: "#fff3c8",
    draw(ctx) {
      ctx.fillStyle = "#000";
      D.star(ctx, c, c, c - 3, rad * 100 * 1.08, 14);
      ctx.fill();
    }
  });
  const r2 = se({
    w,
    h: w,
    anchor: "center",
    res: 2,
    thick: 0.03,
    face: "#ffd86b",
    edge: "#fff3c8",
    draw(ctx) {
      ctx.fillStyle = "#000";
      D.star(ctx, c, c, c * 0.84, rad * 100 * 1.04, 14, Math.PI / 14 - Math.PI / 2);
      ctx.fill();
    }
  });
  r2.position.z = 0.035;
  const face = se({
    w,
    h: w,
    anchor: "center",
    res: 2.4,
    thick: 0.04,
    edge: "#fff7d8",
    draw(ctx) {
      const f = rad * 100;
      ctx.fillStyle = "#ffe58a";
      D.ell(ctx, c, c, f);
      ctx.fill();
      Ot(ctx, [[c - f * 0.46, c - f * 0.1], [c - f * 0.3, c - f * 0.26], [c - f * 0.14, c - f * 0.1]], "#b8791c", f * 0.07);
      Ot(ctx, [[c + f * 0.14, c - f * 0.1], [c + f * 0.3, c - f * 0.26], [c + f * 0.46, c - f * 0.1]], "#b8791c", f * 0.07);
      Ot(ctx, [[c - f * 0.3, c + f * 0.22], [c, c + f * 0.46], [c + f * 0.3, c + f * 0.22]], "#b8791c", f * 0.07);
      ctx.fillStyle = "rgba(240,112,92,.45)";
      D.ell(ctx, c - f * 0.56, c + f * 0.2, f * 0.15);
      ctx.fill();
      D.ell(ctx, c + f * 0.56, c + f * 0.2, f * 0.15);
      ctx.fill();
    },
    foil(ctx) {
      ctx.lineWidth = 3;
      D.ell(ctx, c, c, rad * 100 - 3);
      ctx.stroke();
    }
  });
  face.position.z = 0.07;
  grp.add(r1, r2, face);
  grp.userData.rays = [r1, r2];
  return grp;
}

const paperPlane = () =>
  se({
    w: 0.7,
    h: 0.4,
    res: 4,
    thick: 0.02,
    anchor: "center",
    edge: 0xffffff,
    draw(ctx) {
      ctx.fillStyle = "#fbf7ee";
      D.poly(ctx, [[2, 14], [68, 2], [36, 38]]);
      ctx.fill();
      ctx.fillStyle = "#e3dccb";
      D.poly(ctx, [[2, 14], [36, 38], [30, 22]]);
      ctx.fill();
      ctx.fillStyle = "#d2cab6";
      D.poly(ctx, [[30, 22], [36, 38], [42, 24]]);
      ctx.fill();
    }
  });

const signPost = (lines, col, w = 1.5) =>
  se({
    w,
    h: 1.5,
    res: 3,
    thick: 0.035,
    edge: "#ffffff",
    draw(ctx) {
      const cw = w * 100;
      ctx.fillStyle = "#b98a4e";
      ctx.fillRect(cw / 2 - 4, 60, 8, 90);
      D.rr(ctx, 2, 2, cw - 4, 66, 7);
      ctx.fillStyle = "#fffaf0";
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.6;
      D.rr(ctx, 8, 8, cw - 16, 54, 4);
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      lines.forEach((line, idx) => {
        fitFont(ctx, line, 17, FONT.sans, 1.4, cw - 34, "600 ");
        Ht(ctx, line, cw / 2, lines.length === 1 ? 35 : 24 + idx * 22, 1.4);
      });
    }
  });

function buildCover(eng, copy) {
  const outer = eng.outer;
  const cx = 500;
  const cy = 262;
  const rx = 330;
  const ry = 198;

  outer.add(
    se({
      w: 10,
      h: 7,
      anchor: "center",
      res: 1,
      thick: 0.03,
      edge: 0xf6efe0,
      draw(ctx) {
        ctx.fillStyle = PAL.sky;
        ctx.fillRect(0, 0, 1000, 700);
        ctx.fillStyle = PAL.skyD;
        ctx.fillRect(0, 0, 1000, 150);
        ctx.fillStyle = "#7cc7ea";
        ctx.fillRect(0, 150, 1000, 80);
        ctx.fillStyle = PAL.skyL;
        ctx.fillRect(0, 380, 1000, 320);
      },
      foil(ctx) {
        ctx.lineWidth = 3;
        for (const [x, y, s] of [[330, 150, 1], [380, 185, 0.7], [640, 330, 0.8], [300, 300, 0.6]]) {
          ctx.beginPath();
          ctx.moveTo(x - 14 * s, y);
          ctx.quadraticCurveTo(x - 6 * s, y - 10 * s, x, y);
          ctx.quadraticCurveTo(x + 6 * s, y - 10 * s, x + 14 * s, y);
          ctx.stroke();
        }
      }
    })
  );

  const box = se({
    w: 9.84,
    h: 6.84,
    anchor: "center",
    thick: 0.7,
    face: 0xefe7d6,
    edge: 0xf6efe0,
    draw(ctx, cw, ch) {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, cw, ch);
      ctx.clearRect(20, 20, cw - 40, ch - 40);
    }
  });
  box.position.z = 0.03;
  outer.add(box);

  const sun = sunProp(0.5);
  sun.position.set(2, 1.35, 0.05);
  sun.scale.z = 0.6;
  outer.add(sun);

  const bgBalloon = se({ w: 0.8, h: 1.15, res: 3.4, thick: 0.03, edge: "#ffffff", draw: (ctx) => flatBalloon(ctx, 80, 115, [PAL.teal, PAL.cream, PAL.mustard]) });
  bgBalloon.position.set(-2, 0.25, 0.07);
  outer.add(bgBalloon);

  const c1 = puffFrame({ cx, cy, rx: rx - 4, ry: ry - 4, puff: 78, n: 15, seed: 3, face: "#d3ecf8", out: 0.12 });
  c1.position.z = 0.14;
  outer.add(c1);
  const c2 = puffFrame({ cx, cy, rx: rx - 2, ry: ry - 2, puff: 62, n: 17, seed: 8, face: "#eef8fd", out: 0.3 });
  c2.position.z = 0.3;
  outer.add(c2);

  const hero = new THREE.Group();
  hero.position.set(0, -1.12, 0.38);
  outer.add(hero);
  eng.coverHero = hero;

  const hBall = balloon3D(2, 2.2, [PAL.coral, PAL.cream, PAL.mustard], { thick: 0.03, res: 2.6 });
  hBall.position.y = 0.92;
  hero.add(hBall);
  const hGoose = castPiece({ sp: "goose", fur: "#ffffff", belly: "#f3efe6", arms: "wave", scarf: PAL.red, extra: aviatorCap, thick: 0.02, res: 3 }, 0.34);
  hGoose.position.set(0, 0.2, 0.02);
  hero.add(hGoose);
  const hBasket = basket3D(0.62, 0.46, 4);
  hBasket.position.set(0, 0, 0.07);
  hBasket.scale.z = 0.6;
  hero.add(hBasket);
  for (const s of [-1, 1]) rope(hero, [[s * 0.25, 0.98, 0.04], [s * 0.27, 0.42, 0.08]], 0x8a6a48, 0.008, 4);

  const c3 = puffFrame({ cx, cy, rx, ry, puff: 44, n: 20, seed: 5, face: "#ffffff", out: 0.45 });
  c3.position.z = 0.52;
  outer.add(c3);

  const holeFn = (pad) => (ctx) => {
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
      holeFn(4)(ctx);
      ctx.fill("evenodd");
    }
  });
  rim.position.z = 0.66;
  outer.add(rim);

  const coverBoard = se({
    w: 10,
    h: 7,
    anchor: "center",
    res: 2.2,
    thick: 0.06,
    edge: 0xfffaf0,
    bump: 0.02,
    draw(ctx) {
      ctx.beginPath();
      ctx.rect(0, 0, 1000, 700);
      holeFn(14)(ctx);
      ctx.save();
      ctx.clip("evenodd");
      ctx.fillStyle = PAL.cream;
      ctx.fillRect(0, 0, 1000, 700);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, 1000, 700);
      ctx.rect(28, 28, 944, 644);
      ctx.clip("evenodd");
      for (let i = -20; i < 60; i++) {
        if (i % 4 === 1 || i % 4 === 2) {
          ctx.fillStyle = i % 2 ? PAL.red : PAL.blue;
          ctx.beginPath();
          ctx.moveTo(i * 30, 0);
          ctx.lineTo(i * 30 + 30, 0);
          ctx.lineTo(i * 30 - 670, 700);
          ctx.lineTo(i * 30 - 700, 700);
          ctx.fill();
        }
      }
      ctx.restore();
      ctx.restore();
    },
    deboss(ctx) {
      ctx.lineWidth = 2.2;
      for (let row = 0; row < 5; row++) {
        ctx.beginPath();
        for (let x = 560; x <= 940; x += 8) {
          const y = 590 + row * 13 + Math.sin(x / 26) * 5;
          if (x === 560) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      for (let row = 0; row < 5; row++) {
        ctx.beginPath();
        for (let x = 60; x <= 250; x += 8) {
          const y = 590 + row * 13 + Math.sin(x / 26) * 5;
          if (x === 60) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    },
    foil(ctx) {
      ctx.lineWidth = 3;
      D.rr(ctx, 36, 36, 928, 628, 10);
      ctx.stroke();
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx + 22, ry + 22, 0, 0, 7);
      ctx.stroke();
      for (const s of [-1, 1]) {
        D.star(ctx, 500 + s * 400, 634, 12);
        ctx.fill();
      }
    }
  });
  coverBoard.position.z = 0.72;
  outer.add(coverBoard);

  const titleMat = paperMat({ color: 0x1f3a5f });
  const titleObj = dieLetters({
    w: 8,
    h: 1.1,
    font: FONT.fat,
    mat: titleMat,
    lines: [{ t: copy.title, px: 92, y: 90, sp: 8, max: 640 }]
  });
  titleObj.position.set(0.35, -3.12, 0.78);
  outer.add(titleObj);

  const plaque = se({
    w: 2.5,
    h: 0.52,
    res: 3.4,
    thick: 0.02,
    anchor: "center",
    edge: "#dfe9f6",
    draw(ctx) {
      ctx.fillStyle = PAL.blue;
      D.rr(ctx, 2, 2, 246, 48, 6);
      ctx.fill();
      ctx.strokeStyle = "#fffaf0";
      ctx.lineWidth = 1.6;
      D.rr(ctx, 8, 8, 234, 36, 3);
      ctx.stroke();
      ctx.fillStyle = "#fffaf0";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      fitFont(ctx, copy.plaque, 17, FONT.sans, 3, 206, "600 ");
      Ht(ctx, copy.plaque, 125, 27, 3);
    }
  });
  plaque.position.set(-3.35, 2.82, 0.8);
  plaque.rotation.z = 0.05;
  outer.add(plaque);

  const stamp = se({
    w: 1.1,
    h: 1.35,
    res: 3.4,
    thick: 0.03,
    anchor: "center",
    edge: "#ffffff",
    draw(ctx) {
      ctx.fillStyle = "#fffaf0";
      ctx.fillRect(0, 0, 110, 135);
      ctx.globalCompositeOperation = "destination-out";
      for (let i = 0; i <= 11; i++) {
        D.ell(ctx, i * 10, 0, 3.4);
        ctx.fill();
        D.ell(ctx, i * 10, 135, 3.4);
        ctx.fill();
      }
      for (let i = 0; i <= 13; i++) {
        D.ell(ctx, 0, i * 10.4, 3.4);
        ctx.fill();
        D.ell(ctx, 110, i * 10.4, 3.4);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = PAL.skyL;
      ctx.fillRect(11, 11, 88, 94);
      ctx.save();
      ctx.translate(27, 17);
      flatBalloon(ctx, 56, 84, [PAL.coral, PAL.cream, PAL.mustard]);
      ctx.restore();
      ctx.fillStyle = PAL.navy;
      ctx.font = `600 9px ${FONT.sans}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      Ht(ctx, copy.stamp, 55, 119, 1.2);
    }
  });
  stamp.position.set(4, 2.5, 0.82);
  stamp.rotation.z = -0.07;
  outer.add(stamp);

  const postmark = se({
    w: 1.1,
    h: 1.1,
    res: 3,
    thick: 0.012,
    anchor: "center",
    face: 0,
    mat: goldMat(),
    edge: "gilt",
    draw(ctx) {
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 4;
      D.ell(ctx, 55, 55, 49);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      D.ell(ctx, 55, 55, 34);
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(4, 43 + i * 11);
        ctx.bezierCurveTo(35, 34 + i * 11, 75, 52 + i * 11, 106, 43 + i * 11);
        ctx.stroke();
      }
    }
  });
  postmark.position.set(3.2, 2.72, 0.795);
  outer.add(postmark);

  const tagGrp = new THREE.Group();
  tagGrp.position.set(-3.6, -1.35, 0.8);
  tagGrp.rotation.z = 0.3;
  tagGrp.scale.setScalar(0.88);
  outer.add(tagGrp);
  tagGrp.add(
    se({
      w: 2.6,
      h: 1.05,
      res: 3.2,
      thick: 0.035,
      anchor: "center",
      edge: "#fff9ea",
      draw(ctx) {
        ctx.fillStyle = "#ecc98a";
        D.poly(ctx, [[0, 30], [26, 4], [258, 4], [258, 101], [26, 101], [0, 75]]);
        ctx.fill();
        ctx.globalCompositeOperation = "destination-out";
        D.ell(ctx, 24, 52, 7.5);
        ctx.fill();
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = PAL.navy;
        ctx.lineWidth = 1.4;
        D.rr(ctx, 44, 14, 204, 78, 4);
        ctx.stroke();
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        for (const [txt, y, col] of [[copy.tag1, 39, PAL.navy], [copy.tag2, 67, PAL.red]]) {
          ctx.fillStyle = col;
          fitFont(ctx, txt, 13, FONT.sans, 1.2, 180, "600 ");
          Ht(ctx, txt, 54, y, 1.2);
        }
      },
      foil(ctx) {
        ctx.lineWidth = 2.6;
        D.ell(ctx, 24, 52, 10.5);
        ctx.stroke();
      }
    })
  );
  rope(tagGrp, [[-1.06, 0, -0.02], [-1.3, 0.1, 0.05], [-1.62, 0.36, 0.06], [-1.5, 0.66, 0.06], [-1.2, 0.5, 0.06], [-1.1, 0.14, 0.06], [-1.06, 0, -0.02]], 0xd8413f, 0.014, 40);
}

function buildInside(eng, copy) {
  eng.inner.add(
    se({
      w: 10,
      h: 7,
      res: 1,
      thick: 0.012,
      edge: 0xf6efe0,
      draw(ctx) {
        ctx.fillStyle = PAL.sky;
        ctx.fillRect(0, 0, 1000, 700);
        ctx.fillStyle = PAL.skyD;
        ctx.fillRect(0, 0, 1000, 120);
        ctx.fillStyle = "#7cc7ea";
        ctx.fillRect(0, 120, 1000, 90);
        ctx.fillStyle = "#a6dcf3";
        ctx.fillRect(0, 380, 1000, 120);
        ctx.fillStyle = PAL.skyL;
        ctx.fillRect(0, 500, 1000, 200);
      },
      foil(ctx) {
        ctx.lineWidth = 3;
        D.rr(ctx, 20, 20, 960, 660, 14);
        ctx.stroke();
        ctx.lineWidth = 2.6;
        for (const [x, y, s] of [[130, 330, 1], [190, 372, 0.7], [860, 330, 0.9], [800, 380, 0.7], [905, 420, 0.6], [90, 440, 0.6], [700, 90, 0.7], [748, 122, 0.5]]) {
          ctx.beginPath();
          ctx.moveTo(x - 16 * s, y);
          ctx.quadraticCurveTo(x - 7 * s, y - 12 * s, x, y);
          ctx.quadraticCurveTo(x + 7 * s, y - 12 * s, x + 16 * s, y);
          ctx.stroke();
        }
      }
    })
  );

  const floorCard = se({
    w: 10,
    h: 2.6,
    res: 1,
    thick: 0.012,
    anchor: "center",
    edge: 0xf6efe0,
    draw(ctx) {
      ctx.fillStyle = PAL.grass;
      ctx.fillRect(0, 0, 1000, 260);
      const r = rng(4);
      ctx.fillStyle = "#9ad6a0";
      for (let i = 0; i < 26; i++) {
        D.ell(ctx, r() * 1000, r() * 260, 40 + r() * 60, 10 + r() * 14);
        ctx.fill();
      }
      ctx.fillStyle = PAL.grassD;
      for (let i = 0; i < 240; i++) ctx.fillRect(r() * 1000, r() * 260, 2, 7);
    }
  });
  floorCard.position.z = 0.001;
  eng.floor.add(floorCard);

  const sun = sunProp(0.78);
  sun.position.set(-3.35, 5.45, 0.014);
  eng.inner.add(sun);

  for (const [x, y, w, seed] of [[3, 5.95, 2, 3], [-1.3, 6.2, 1.5, 6], [3.75, 3.7, 1.4, 9]]) {
    const cA = bank({ w, h: w * 0.38, color: "#e4f3fb", seed, thick: 0.03 });
    cA.position.set(x, y, 0.014);
    eng.inner.add(cA);
    const cB = bank({ w: w * 0.66, h: w * 0.3, color: "#ffffff", seed: seed + 2, thick: 0.035 });
    cB.position.set(x - w * 0.1, y - 0.02, 0.05);
    eng.inner.add(cB);
  }

  const distBal = se({ w: 0.9, h: 1.3, res: 3, thick: 0.03, edge: "#ffffff", draw: (ctx) => flatBalloon(ctx, 90, 130, [PAL.teal, PAL.cream, PAL.mustard]) });
  distBal.position.set(3.25, 4.55, 0.05);
  eng.inner.add(distBal);

  // Slot crown
  const crown = new THREE.Group();
  eng.slot.add(crown);
  const sc1 = bank({ w: 8.8, h: 1.9, color: "#ffffff", seed: 14, thick: 0.024, n: 15 });
  sc1.position.set(-0.3, 6.45, -0.13);
  crown.add(sc1);
  const sc2 = bank({ w: 3.6, h: 1.3, color: "#e4f3fb", seed: 21, thick: 0.02 });
  sc2.position.set(3.2, 6.35, -0.1);
  crown.add(sc2);

  const banW = 7;
  const banY = (x) => 62 + Math.sin((x / (banW * 100)) * Math.PI * 2.2) * 9;
  const banner = se({
    w: banW,
    h: 1.25,
    res: 2,
    thick: 0.018,
    edge: "#ffd2c8",
    draw(ctx) {
      const cw = banW * 100;
      ctx.beginPath();
      ctx.moveTo(4, banY(4) - 46);
      for (let x = 4; x <= cw - 4; x += 10) ctx.lineTo(x, banY(x) - 46);
      ctx.lineTo(cw - 4, banY(cw) + 46);
      for (let x = cw - 4; x >= 4; x -= 10) ctx.lineTo(x, banY(x) + 46);
      ctx.lineTo(46, banY(0));
      ctx.closePath();
      ctx.fillStyle = PAL.coral;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "#d95a48";
      for (const x of [150, 400, 560]) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 40, 0);
        ctx.lineTo(x + 10, 125);
        ctx.lineTo(x - 30, 125);
        ctx.fill();
      }
      ctx.restore();
    },
    foil(ctx) {
      const cw = banW * 100;
      ctx.lineWidth = 3;
      for (const dy of [-38, 38]) {
        ctx.beginPath();
        for (let x = 60; x <= cw - 14; x += 10) {
          if (x === 60) ctx.moveTo(x, banY(x) + dy);
          else ctx.lineTo(x, banY(x) + dy);
        }
        ctx.stroke();
      }
    }
  });
  banner.position.set(-1, 7.25, -0.075);
  crown.add(banner);

  const skyText = pathLetters({
    w: banW,
    h: 1.25,
    text: copy.title,
    px: 80,
    font: FONT.fat,
    sp: 9,
    max: 590,
    x0: banW * 50 + 16,
    yOf: (x) => banY(x) + 27,
    mat: paperMat({ color: 0xfffaf0 }),
    thick: 0.03,
    edge: "gilt"
  });
  skyText.position.set(-1, 7.25, -0.052);
  crown.add(skyText);

  const biplane = se({
    w: 1.9,
    h: 1.3,
    res: 3,
    thick: 0.035,
    edge: "#ffffff",
    draw(ctx) {
      ctx.fillStyle = "#f3ead6";
      D.ell(ctx, 172, 66, 9, 34);
      ctx.fill();
      oe(ctx, Ye([[14, 60], [60, 48], [150, 50], [172, 66], [150, 84], [70, 86], [22, 72]], 0.4), PAL.red, { box: [10, 40, 170, 50] });
      oe(ctx, Ye([[8, 30], [34, 34], [44, 62], [14, 62]], 0.3), PAL.mustard, { box: [6, 28, 40, 36] });
      ctx.fillStyle = PAL.cream;
      D.rr(ctx, 70, 22, 96, 11, 5);
      ctx.fill();
      D.rr(ctx, 76, 88, 86, 10, 5);
      ctx.fill();
      ctx.fillStyle = PAL.navy;
      for (const x of [88, 146]) ctx.fillRect(x, 32, 4, 57);
      ctx.fillStyle = "#2a2f45";
      D.ell(ctx, 120, 108, 12);
      ctx.fill();
      ctx.fillStyle = "#f3ead6";
      D.ell(ctx, 120, 108, 5);
      ctx.fill();
      ctx.fillRect(118, 86, 4, 14);
      ctx.save();
      ctx.translate(86, 20);
      ctx.scale(0.3, 0.3);
      critter(ctx, { sp: "cat", fur: "#e9a04a", belly: "#fbe9c8", part: "head" });
      aviatorCap(ctx, "head");
      ctx.restore();
      ctx.fillStyle = "#fffaf0";
      D.ell(ctx, 62, 66, 9);
      ctx.fill();
    },
    foil(ctx) {
      D.ell(ctx, 172, 66, 4);
      ctx.fill();
      ctx.fillRect(70, 30, 96, 2.5);
    }
  });
  biplane.position.set(4, 7.35, -0.06);
  biplane.scale.set(0.86, 0.86, 1);
  crown.add(biplane);
  rope(crown, [[2.46, 7.9, -0.045], [2.85, 7.8, -0.04], [3.3, 7.9, -0.035]], 0x1f3a5f, 0.02, 10);

  // Side wings
  const wings = [];
  for (const s of [-1, 1]) {
    const wg = new THREE.Group();
    eng.slot.add(wg);
    const put = (m, x, y, z) => {
      m.position.set(s * x, y, z);
      wg.add(m);
      return m;
    };
    put(bank({ w: 3.3, h: 2.5, color: "#bfe6d4", kind: "hill", skew: s * 0.06, thick: 0.024 }), 0, 0, -0.1);
    put(bank({ w: 2.7, h: 1.55, color: "#8fd09c", kind: "hill", skew: s * -0.05, thick: 0.022 }), 0.35, 0, -0.072);
    put(bank({ w: 1.9, h: 0.8, color: PAL.grassD, kind: "bush", seed: 30 + s, thick: 0.02 }), 0.75, 0, -0.046);

    if (s < 0) {
      put(
        se({
          w: 1.5,
          h: 2.7,
          res: 2.6,
          thick: 0.022,
          edge: "#ffffff",
          draw(ctx) {
            ctx.fillStyle = PAL.navy;
            D.rr(ctx, 20, 20, 9, 250, 4);
            ctx.fill();
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(29, 24);
            ctx.lineTo(140, 44);
            ctx.lineTo(140, 70);
            ctx.lineTo(29, 84);
            ctx.closePath();
            ctx.clip();
            for (let i = 0; i < 6; i++) {
              ctx.fillStyle = i % 2 ? "#fffaf0" : PAL.coral;
              ctx.fillRect(29 + i * 19, 0, 19, 120);
            }
            ctx.restore();
            ctx.fillStyle = PAL.mustard;
            D.ell(ctx, 24, 16, 9);
            ctx.fill();
          },
          foil(ctx) {
            D.ell(ctx, 24, 16, 9);
            ctx.fill();
          }
        }),
        0.75,
        1.3,
        -0.05
      );
      const kite = put(
        se({
          w: 1.3,
          h: 1.6,
          res: 2.8,
          thick: 0.022,
          edge: "#ffffff",
          draw(ctx) {
            oe(ctx, Ye([[65, 6], [120, 70], [65, 150], [10, 70]], 0.06), PAL.coral, { box: [10, 0, 110, 150] });
            ctx.fillStyle = PAL.mustard;
            D.poly(ctx, [[65, 6], [120, 70], [65, 70]]);
            ctx.fill();
            ctx.fillStyle = PAL.teal;
            D.poly(ctx, [[65, 150], [10, 70], [65, 70]]);
            ctx.fill();
          }
        }),
        -0.45,
        3.9,
        -0.06
      );
      kite.rotation.z = 0.25;
      rope(wg, [[0.43, 4, -0.05], [0.2, 3, -0.05], [-0.3, 1.5, -0.05]], 0x1f3a5f, 0.012, 10);
      for (const [bx, by, col] of [[-0.33, 3.5, PAL.mustard], [-0.19, 2.95, PAL.teal], [0, 2.3, PAL.red]]) {
        put(
          se({
            w: 0.28,
            h: 0.16,
            res: 5,
            thick: 0.015,
            anchor: "center",
            face: col,
            edge: "#ffffff",
            draw(ctx) {
              ctx.fillStyle = "#000";
              D.poly(ctx, [[0, 0], [14, 8], [0, 16]]);
              ctx.fill();
              D.poly(ctx, [[28, 0], [14, 8], [28, 16]]);
              ctx.fill();
            }
          }),
          bx,
          by,
          -0.04
        );
      }
    } else {
      put(se({ w: 1.2, h: 1.75, res: 2.6, thick: 0.024, edge: "#ffffff", draw: (ctx) => flatBalloon(ctx, 120, 175, [PAL.blue, PAL.cream, PAL.mustard]) }), -0.2, 3.1, -0.06);
      rope(wg, [[-0.2, 3.14, -0.05], [-0.12, 2.8, -0.05], [0.05, 2.46, -0.05]], 0x8a6a48, 0.012, 8);
      put(
        se({
          w: 0.9,
          h: 1.7,
          res: 2.6,
          thick: 0.022,
          edge: "#ffffff",
          draw(ctx) {
            ctx.fillStyle = "#8a5a3a";
            D.rr(ctx, 40, 90, 10, 80, 3);
            ctx.fill();
            oe(ctx, it(45, 60, 34, 54), PAL.teal, { box: [10, 6, 70, 110] });
          }
        }),
        0.95,
        0.85,
        -0.05
      );
    }
    wg.userData = { s, x0: s * 3.3, x1: s * 6.05, a: 0.4 + (s > 0 ? 0.05 : 0), b: 0.74 };
    wings.push(wg);
  }

  const st = (x, y) => ({ x, y, w: 0.22 });
  const l045 = eng.layer(0.45, { struts: [st(-4.4, 1.3), st(4.4, 1.3)] });
  l045.add(row({ w: 9.9, h: 2.5, color: "#bfe6d4", seed: 3, dip: 0.62, kind: "hill" }));
  const backCloud = bank({ w: 3.4, h: 1.2, color: "#ffffff", seed: 40, thick: 0.03 });
  backCloud.position.set(-3.1, 1.75, -0.04);
  l045.add(backCloud);

  const l095 = eng.layer(0.95, { struts: [st(-4.4, 1.2), st(4.4, 1.2)] });
  for (const [x, w, h, seed] of [[-3.1, 4.2, 2.3, 9], [3.2, 4.3, 2.6, 12]]) {
    const b = bank({ w, h, color: "#ffffff", seed, thick: 0.045, n: 9 });
    b.position.set(x, 0, 0);
    l095.add(b);
  }
  const midCloud = bank({ w: 4, h: 1.7, color: "#eef8fd", seed: 17, thick: 0.045 });
  midCloud.position.set(0, 0, 0.06);
  l095.add(midCloud);
  const midHill = row({ w: 9.7, h: 1.5, color: "#8fd09c", seed: 12, dip: 0.5, kind: "hill" });
  midHill.position.z = 0.14;
  l095.add(midHill);

  const l15 = eng.layer(1.5, { struts: [st(-0.3, 1.25), st(0.3, 1.25)] });
  const heroBalloon = new THREE.Group();
  l15.add(heroBalloon);
  const mainBall = balloon3D(4, 4.3, [PAL.coral, PAL.cream, PAL.mustard], { thick: 0.05, res: 2 });
  mainBall.position.y = 2.25;
  heroBalloon.add(mainBall);
  const ring = se({ w: 1.2, h: 0.3, res: 3, thick: 0.03, face: "#9a6c38", edge: "#f3dcb8", draw: (ctx) => { ctx.fillStyle = "#000"; D.rr(ctx, 4, 4, 112, 26, 8); ctx.fill(); } });
  ring.position.set(0, 1.52, 0);
  heroBalloon.add(ring);
  const goose = castPiece({ sp: "goose", fur: "#ffffff", belly: "#f3efe6", arms: "wave", scarf: PAL.red, extra: aviatorCap, thick: 0.035 }, 0.62);
  goose.position.set(0, 0.98, 0.04);
  heroBalloon.add(goose);
  const mainBasket = basket3D(1.3, 0.95);
  mainBasket.position.set(0, 0.8, 0.14);
  heroBalloon.add(mainBasket);
  const basketBanner = ribbon({ text: copy.basket, w: 2.9, fill: PAL.mustard, dark: "#d0932a", ink: PAL.navy, font: `600 15px ${FONT.sans}`, sp: 1.6, sag: 12 });
  basketBanner.position.set(-2, 2.45, 0.1);
  basketBanner.rotation.z = -0.12;
  heroBalloon.add(basketBanner);
  rope(heroBalloon, [[-0.6, 1.7, 0.14], [-0.66, 2.2, 0.12], [-0.7, 2.6, 0.12]], 0x8a6a48, 0.01, 4);
  for (const k of [-1, -0.4, 0.4, 1]) rope(heroBalloon, sag([k * 0.52, 2.36, 0.06], [k * 0.6, 1.62, 0.16], 0.03 + Math.abs(k) * 0.02), 0x8a6a48, 0.012, 8);

  const burner = se({
    w: 0.4,
    h: 0.5,
    res: 5,
    thick: 0.02,
    face: 0,
    mat: glowMat(0xffb14a, 5),
    edge: glowMat(0xff7a20, 5),
    cast: false,
    draw(ctx) {
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.moveTo(20, 2);
      ctx.bezierCurveTo(38, 22, 36, 44, 20, 48);
      ctx.bezierCurveTo(4, 44, 2, 22, 20, 2);
      ctx.fill();
    }
  });
  burner.position.set(0, 1.86, 0.03);
  heroBalloon.add(burner);
  for (const s of [-1, 1]) {
    const sandbag = se({
      w: 0.26,
      h: 0.4,
      res: 5,
      thick: 0.03,
      edge: "#ffffff",
      draw(ctx) {
        ctx.strokeStyle = "#8a6a48";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(13, 0);
        ctx.lineTo(13, 14);
        ctx.stroke();
        oe(ctx, Ye([[6, 14], [20, 14], [24, 36], [2, 36]], 0.4), PAL.mustard, { box: [0, 10, 26, 30] });
      }
    });
    sandbag.position.set(s * 0.62, 1.02, 0.2);
    heroBalloon.add(sandbag);
  }

  const l2 = eng.layer(2, { struts: [st(-3.4, 0.45), st(2.75, 0.45)] });
  const actors = [];
  const addActor = (parent, cfg, x, sc, z = 0, y = 0) => {
    const m = castPiece(cfg, sc);
    m.position.set(x, y, z);
    parent.add(m);
    actors.push(m);
    return m;
  };
  const bear = addActor(l2, { sp: "bear", fur: "#8b5a3a", belly: "#ecd6b4", arms: "hold", vest: PAL.teal, bw: 1.18, bh: 1.05, face: "wow" }, -3.35, 1.08);
  bear.rotation.z = 0.13;
  const rabbit = addActor(l2, { sp: "rabbit", fur: "#b7a9cf", belly: "#f3ebf6", arms: "hold", face: "happy", vest: PAL.mustard, bw: 0.88, bh: 1.14 }, 2.75, 0.98);
  rabbit.rotation.z = -0.12;

  rope(l2, sag([-0.5, 0.98, -0.44], [-3.2, 0.86, 0.12], 0.34, 10).concat([[-3.6, 0.5, 0.12], [-4, 0.12, 0.1]]), 0x8a6a48, 0.016, 28);
  rope(l2, sag([0.5, 0.98, -0.44], [2.6, 0.8, 0.12], 0.3, 10).concat([[3.05, 0.4, 0.12], [3.4, 0.1, 0.1]]), 0x8a6a48, 0.016, 28);

  const trunks = se({
    w: 1.7,
    h: 1,
    res: 2.6,
    thick: 0.05,
    edge: "#ffffff",
    draw(ctx) {
      const trunk = (x, y, w, h, col) => {
        oe(ctx, An(x, y, w, h, 8), col, { box: [x, y, w, h] });
        ctx.strokeStyle = "rgba(0,0,0,.25)";
        ctx.lineWidth = 3;
        ctx.strokeRect(x + w * 0.2, y, w * 0.1, h);
        ctx.strokeRect(x + w * 0.7, y, w * 0.1, h);
      };
      trunk(8, 52, 154, 46, PAL.teal);
      trunk(30, 12, 110, 40, PAL.coral);
      ctx.fillStyle = "#fffaf0";
      ctx.save();
      ctx.translate(120, 76);
      ctx.rotate(-0.2);
      ctx.fillRect(-16, -11, 32, 22);
      ctx.restore();
      ctx.fillStyle = PAL.mustard;
      D.ell(ctx, 50, 74, 11);
      ctx.fill();
    },
    foil(ctx) {
      ctx.fillRect(8, 52, 154, 4);
      ctx.fillRect(30, 12, 110, 4);
    }
  });
  trunks.position.set(1.3, 0, -0.02);
  l2.add(trunks);

  const penguin = addActor(l2, { sp: "penguin", fur: "#2a2f45", belly: "#ffffff", arms: "wave", bw: 1.16, bh: 0.86, hs: 1.06 }, 1.3, 0.74, 0.02, 0.86);
  const hanky = se({
    w: 0.5,
    h: 0.5,
    res: 4,
    thick: 0.02,
    anchor: "center",
    face: "#ffffff",
    edge: "#ffffff",
    draw(ctx) {
      ctx.fillStyle = "#000";
      D.poly(ctx, [[4, 10], [40, 2], [48, 40], [26, 30], [10, 46]]);
      ctx.fill();
    }
  });
  hanky.position.set(0.72, 1.78, 0.08);
  penguin.add(hanky);

  const l23 = eng.layer(2.3, {});
  const dog = addActor(l23, { sp: "dog", fur: "#c99a5a", belly: "#f3e0bc", arms: "wave", scarf: PAL.coral, bw: 1.05, bh: 0.92 }, -2.2, 0.8);
  const s1 = signPost(copy.sign1, PAL.red, 1.7);
  s1.position.set(0.66, 1.12, -0.03);
  dog.add(s1);

  const mouse = addActor(l23, { sp: "mouse", fur: "#c3bdd2", belly: "#f3ebdf", arms: "wave", face: "happy", hs: 1.1 }, -0.75, 0.52);
  const s2 = signPost(copy.sign2, PAL.blue, 1.5);
  s2.scale.setScalar(1.25);
  s2.position.set(0.62, 1.05, -0.03);
  mouse.add(s2);

  const signpost = se({
    w: 2.3,
    h: 2.5,
    res: 2.6,
    thick: 0.045,
    edge: "#ffffff",
    draw(ctx) {
      ctx.fillStyle = "#b98a4e";
      D.rr(ctx, 108, 10, 14, 240, 4);
      ctx.fill();
      const arrow = (y, txt, dir, col) => {
        ctx.fillStyle = col;
        const x0 = dir > 0 ? 44 : 6;
        const x1 = dir > 0 ? 224 : 186;
        ctx.beginPath();
        if (dir > 0) {
          ctx.moveTo(x0, y);
          ctx.lineTo(x1 - 18, y);
          ctx.lineTo(x1, y + 18);
          ctx.lineTo(x1 - 18, y + 36);
          ctx.lineTo(x0, y + 36);
        } else {
          ctx.moveTo(x1, y);
          ctx.lineTo(x0 + 18, y);
          ctx.lineTo(x0, y + 18);
          ctx.lineTo(x0 + 18, y + 36);
          ctx.lineTo(x1, y + 36);
        }
        ctx.fill();
        ctx.fillStyle = "#fffaf0";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        fitFont(ctx, txt, 13, FONT.sans, 1, 142, "600 ");
        Ht(ctx, txt, dir > 0 ? 128 : 102, y + 19, 1);
      };
      arrow(22, copy.post[0], 1, PAL.coral);
      arrow(70, copy.post[1], -1, PAL.navy);
      arrow(118, copy.post[2], 1, PAL.teal);
      ctx.fillStyle = PAL.mustard;
      D.ell(ctx, 115, 10, 9);
      ctx.fill();
    },
    foil(ctx) {
      D.ell(ctx, 115, 10, 9);
      ctx.fill();
    }
  });
  signpost.position.set(4.2, 0, 0);
  signpost.scale.setScalar(0.84);
  l23.add(signpost);

  const suitcase = se({
    w: 1.2,
    h: 0.8,
    res: 3,
    thick: 0.045,
    edge: "#ffffff",
    draw(ctx) {
      oe(ctx, An(6, 20, 108, 58, 8), "#8a5a3a", { box: [6, 20, 108, 58] });
      ctx.fillStyle = "#6b4226";
      ctx.fillRect(6, 40, 108, 6);
      ctx.fillStyle = "#f3d27c";
      for (const x of [22, 92]) ctx.fillRect(x, 20, 8, 58);
      D.rr(ctx, 50, 34, 20, 18, 3);
      ctx.fill();
      ctx.strokeStyle = "#6b4226";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(60, 20, 14, Math.PI, 0);
      ctx.stroke();
    },
    foil(ctx) {
      for (const x of [22, 92]) ctx.fillRect(x, 20, 8, 58);
      D.rr(ctx, 50, 34, 20, 18, 3);
      ctx.fill();
    }
  });
  suitcase.position.set(-4.3, 0, 0);
  l23.add(suitcase);

  const l252 = eng.layer(2.52, {});
  l252.add(
    se({
      w: 9.8,
      h: 0.26,
      res: 2,
      thick: 0.03,
      face: PAL.grassD,
      edge: "#bfe6c4",
      draw(ctx) {
        ctx.fillStyle = "#000";
        ctx.beginPath();
        ctx.moveTo(0, 26);
        const r = rng(8);
        for (let x = 0; x <= 980; x += 9) {
          ctx.lineTo(x + 4, 6 + r() * 12);
          ctx.lineTo(x + 9, 18);
        }
        ctx.lineTo(980, 26);
        ctx.fill();
      }
    })
  );
  const daisies = se({
    w: 9.4,
    h: 0.4,
    res: 2.4,
    thick: 0.02,
    edge: "#ffffff",
    draw(ctx) {
      const r = rng(8);
      for (let i = 0; i < 11; i++) {
        const fx = 30 + i * 86 + r() * 30;
        const fy = 22 + r() * 8;
        ctx.fillStyle = "#ffffff";
        for (let p = 0; p < 6; p++) {
          D.ell(ctx, fx + Math.cos(p * 1.047) * 6, fy + Math.sin(p * 1.047) * 6, 4);
          ctx.fill();
        }
        ctx.fillStyle = "#ffd86b";
        D.ell(ctx, fx, fy, 3.4);
        ctx.fill();
      }
    }
  });
  daisies.position.set(0, -0.08, 0.035);
  l252.add(daisies);

  const plane = paperPlane();
  plane.position.set(-2.45, 3.75, 0.5);
  plane.rotation.z = 0.25;
  l045.add(plane);

  let riseT = -9;
  eng.addClick(heroBalloon, (s) => {
    riseT = s.t;
    eng.celebrate();
  }, (s) => s.p > 0.9);
  let hopT = -9;
  eng.addClick(mouse, (s) => {
    hopT = s.t;
  }, (s) => s.p > 0.9);

  eng.tickTheme = (t, st) => {
    const p = st.p;
    const m = st.reduced ? 0 : 1;
    crown.position.set(0, lerp(-3.95, 0, eng.pops(p, 0.34, 0.66, 1.15)), 0);
    biplane.rotation.z = Math.sin(t * 1.3) * 0.03 * m;
    biplane.position.y = 7.35 + Math.sin(t * 1.3) * 0.03 * m;

    for (const w of wings) {
      const u = w.userData;
      const e = eng.pops(p, u.a, u.b, 1.1);
      const ce = clamp(e);
      w.position.x = lerp(u.x0, u.x1, e);
      w.position.y = lerp(0.05, -0.33, ce);
      w.position.z = -0.12 * ce;
      w.scale.z = 1 + 2.2 * ce;
    }
    const rt = st.t - riseT;
    const rise = rt > 0 && rt < 1.6 ? Math.sin((rt / 1.6) * Math.PI) * 0.22 : 0;
    heroBalloon.position.y = rise + Math.sin(t * 0.8) * 0.05 * m;
    heroBalloon.rotation.z = Math.sin(t * 0.6) * 0.012 * m;
    const fl = 1 + Math.sin(t * 13) * 0.1 * m;
    burner.scale.set(2 - fl, fl * (1 + rise * 2), 1);
    sun.userData.rays[0].rotation.z = t * 0.05 * m;
    sun.userData.rays[1].rotation.z = -t * 0.04 * m;
    plane.position.y += Math.sin(t * 0.9) * 8e-4 * m;
    actors.forEach((a, i) => {
      a.userData.head.rotation.z = Math.sin(t * (1.1 + i * 0.17) + i * 2) * 0.05 * m;
    });
    bear.rotation.z = 0.13 + Math.sin(t * 0.8) * 0.02 * m;
    rabbit.rotation.z = -0.12 - Math.sin(t * 0.8) * 0.02 * m;
    hanky.rotation.z = Math.sin(t * 5) * 0.35 * m;
    const ht = st.t - hopT;
    mouse.position.y = ht > 0 && ht < 0.6 ? Math.sin((ht / 0.6) * Math.PI) * 0.4 : 0;
    if (eng.coverHero) eng.coverHero.position.y = -1.12 + Math.sin(t * 0.9) * 0.025 * m;
  };
}

export const farewellTheme = {
  id: "farewell",
  label: "Farewell",
  blurb: "Bon Voyage: a hot-air balloon send-off",
  title: "Bon Voyage",
  copy: DEFAULT_COPY,
  editableFields: [
    { key: "title", label: "Cover & Banner Title", max: 22 },
    { key: "plaque", label: "Cover Sub-badge", max: 24 },
    { key: "tag1", label: "Tag Line 1", max: 26 },
    { key: "tag2", label: "Tag Line 2", max: 26 },
    { key: "basket", label: "Basket Banner", max: 28 },
    { key: "sheetTitle", label: "Sheet Heading", max: 28 },
    { key: "sheetSub", label: "Sheet Subtitle", max: 56 }
  ],
  day: true,
  bg: 0xc6d5e2,
  table: "linen",
  tableBase: "#dbe3ea",
  tableTint: 0xdfe8f0,
  stock: 0xf4ecd9,
  stockEdge: 0xfffaf0,
  sheetEdge: 0xfffaf0,
  strut: 0x86cc8e,
  fonts: ['400 20px "Abril Fatface"', '600 20px "Josefin Sans"', 'italic 500 20px "Playfair Display"'],
  keyColor: 0xfff4e4,
  keyIntensity: 2.7,
  envIntensity: 0.42,
  bloom: 0.5,
  vignette: 0.26,
  innerLightK: 0,
  aoIntensity: 2.3,
  aoTint: 0x2c3442,
  dust: 0xffffff,
  fog: [22, 70],
  confetti: {
    cols: [0xf0705c, 0xf5bd4a, 0x2f9c8c, 0xfffaf0, 0x2c5aa0, 0xd8413f],
    shape: "plane",
    shapeColor: 0xfffaf0,
    foil: 0xffe6a8
  },
  ui: {
    encore: "Lift off",
    sample: "Bon voyage",
    vars: {
      gold: "#ffd27a",
      cta1: "#ff8a72",
      cta2: "#e85f4c",
      ctaInk: "#fffaf0",
      panel: "#1f3a5f",
      panel2: "#2a4d7c",
      line: "#5f84ae",
      pill: "rgba(31,58,95,.9)",
      muted: "#c9dcee",
      display: '"Abril Fatface",Georgia,serif',
      load1: "#8fd0ee",
      load2: "#1f3a5f"
    }
  },
  extents: { top: 8.95, side: 7.3, sideY: 5.2 },
  env: {
    ambient: 0x8f9aa4,
    list: [
      { pos: [-14, 24, -14], size: [26, 14], color: 0xfff6e6, k: 4.5 },
      { pos: [0, 42, 0.5], size: [18, 12], color: 0xffffff, k: 3 },
      { pos: [3, 30, -15], size: [12, 7], color: 0xffffff, k: 5 },
      { pos: [-9, 24, -19], size: [5, 4], color: 0xffffff, k: 16 },
      { pos: [16, 16, -8], size: [10, 16], color: 0xcfe6ff, k: 2.2 },
      { pos: [-9, -11, 27], size: [6, 4], color: 0xfff0d0, k: 20 },
      { pos: [5, -14, 26], size: [4, 3], color: 0xffffff, k: 30 },
      { pos: [15, -9, 23], size: [4, 5], color: 0xfff0d8, k: 12 },
      { pos: [0, -19, 22], size: [14, 1.6], color: 0xffffff, k: 22 },
      { pos: [0, 6, 36], size: [40, 10], color: 0xeaf2f8, k: 1.2 }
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
        D.rr(ctx, 28, 28, 944, 384, 14);
        ctx.stroke();
        fitFont(ctx, copy.flap1, 66, FONT.fat, 6, 860);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        Ht(ctx, copy.flap1, 500, 200, 6);
        ctx.beginPath();
        ctx.moveTo(482, 338);
        ctx.lineTo(500, 360);
        ctx.lineTo(518, 338);
        ctx.lineWidth = 3.5;
        ctx.stroke();
      }
    }).material[0];

    const door = se({
      w: 5,
      h: 4.4,
      res: 1.5,
      thick: 0.01,
      bump: 0,
      draw(ctx) {
        ctx.fillStyle = "#fbf3e2";
        ctx.fillRect(0, 0, 500, 440);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, 500, 440);
        ctx.rect(34, 34, 432, 372);
        ctx.clip("evenodd");
        for (let i = -20; i < 40; i++) {
          if (i % 4 === 1 || i % 4 === 2) {
            ctx.fillStyle = i % 2 ? PAL.red : PAL.blue;
            ctx.beginPath();
            ctx.moveTo(i * 30, 0);
            ctx.lineTo(i * 30 + 30, 0);
            ctx.lineTo(i * 30 - 410, 440);
            ctx.lineTo(i * 30 - 440, 440);
            ctx.fill();
          }
        }
        ctx.restore();
      },
      foil(ctx) {
        ctx.lineWidth = 3.4;
        D.ell(ctx, 250, 220, 90);
        ctx.stroke();
        D.ell(ctx, 250, 220, 70);
        ctx.stroke();
        D.star(ctx, 250, 220, 62, 16, 4);
        ctx.fill();
        D.star(ctx, 250, 220, 40, 12, 4, Math.PI / 4 - Math.PI / 2);
        ctx.fill();
      }
    }).material[0];
    return { flap, door };
  },
  printSheet(ctx, scale, maskCtx, copy = DEFAULT_COPY) {
    sheetPrint(ctx, scale, maskCtx, {
      title: copy.sheetTitle,
      sub: copy.sheetSub,
      font: FONT.fat,
      line: PAL.blue,
      titleInk: PAL.navy,
      accent: PAL.coral,
      ink: PAL.navy,
      px: 56,
      sp: 6,
      mark(c, x, y, r, dir) {
        c.beginPath();
        c.moveTo(x - dir * r, y - r * 0.5);
        c.lineTo(x + dir * r, y);
        c.lineTo(x - dir * r * 0.3, y + r * 0.8);
        c.lineTo(x - dir * r * 0.4, y + r * 0.1);
        c.closePath();
        c.fill();
      }
    });
  },
  build(eng, opts = {}) {
    const copy = { ...DEFAULT_COPY, ...(opts.copyOverrides || {}) };
    buildCover(eng, copy);
    buildInside(eng, copy);
    const sh = eng.sheet;
    farewellTheme.printSheet(sh.base.getContext("2d"), sh.W / 2000, sh.maskBase.getContext("2d"), copy);
    sh.commit();
  },
  tick(t, st, eng) {
    if (eng.tickTheme) eng.tickTheme(t, st);
  },
  celebrate() {}
};
