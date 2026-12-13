import * as THREE from "three";
import {
  D,
  cut,
  foilMat,
  glowMat,
  glitterMat,
  paperMat,
  sphere,
  tint,
  clamp,
  lerp,
  smooth,
  rng,
  hasCJK,
  withCjkFont
} from "../engine/paper.js";
import {
  qi,
  Pi,
  se,
  createChaseBulbs,
  oe,
  ds,
  f0,
  nu,
  jl,
  or,
  Ht,
  drawMouseActor,
  drawBearRingmaster,
  drawBearCane,
  drawFoxJuggler,
  drawUnicycleWheel,
  drawCupcake,
  drawCrescentMoon,
  drawMoonRabbit,
  drawBoxOwl,
  drawBoxOwlFoil,
  drawBoxPigeons
} from "../engine/artHelpers.js";
import { fitFont, dieLetters } from "../engine/critters.js";

const DEFAULT_COPY = {
  title: "The Birthday Spectacular",
  cover1: "THE BIRTHDAY",
  cover2: "SPECTACULAR",
  coverTop: "ONE NIGHT ONLY",
  ticket1: "ADMIT ONE",
  ticket2: "GUEST OF HONOUR",
  ticket3: "ROW A · BEST SEAT IN THE HOUSE",
  headline1: "HAPPY",
  headline2: "BIRTHDAY",
  banner: "HELD OVER FOR ANOTHER SENSATIONAL YEAR",
  sign: "APPLAUSE",
  flap1: "THE REVIEWS ARE IN",
  flap2: "unfold to read them, then add yours",
  sheetTitle: "RAVE REVIEWS",
  sheetSub: "Draw, type or scribble yours anywhere"
};

function buildCover(eng, copy, bulbs) {
  const outer = eng.outer;
  const W = 10;
  const H = 7;

  const archPath = (ctx, pad = 0, bottom = 525) => {
    const hw = 320 - pad;
    const top = 50 + pad;
    const spring = 235;
    ctx.beginPath();
    ctx.moveTo(500 - hw, bottom);
    ctx.lineTo(500 - hw, spring);
    ctx.bezierCurveTo(500 - hw, top + 20, 500 - hw * 0.55, top, 500, top);
    ctx.bezierCurveTo(500 + hw * 0.55, top, 500 + hw, top + 20, 500 + hw, spring);
    ctx.lineTo(500 + hw, bottom);
    ctx.closePath();
  };
  const cardCut = (opts) => se({ w: W, h: H, anchor: "center", res: 1.25, thick: 0.045, ...opts });

  const sky = se({
    w: W,
    h: H,
    anchor: "center",
    res: 1,
    thick: 0.03,
    edge: 0xf1e9d8,
    draw(ctx) {
      ctx.fillStyle = D.lg(ctx, 0, 0, 0, 700, ["#0e1230", "#1b2358", "#3a2f6e", "#6b3f73"]);
      ctx.fillRect(0, 0, 1000, 700);
      ctx.save();
      ctx.translate(500, 520);
      ctx.globalAlpha = 0.1;
      ctx.fillStyle = "#ffe9b0";
      for (let i = 0; i < 14; i++) {
        ctx.rotate(Math.PI / 14);
        if (!(i % 2)) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-900, -40);
          ctx.lineTo(-900, 40);
          ctx.fill();
        }
      }
      ctx.restore();
      ctx.fillStyle = D.rg(ctx, 610, 190, 10, 150, ["rgba(255,240,200,.5)", "rgba(255,240,200,0)"]);
      ctx.fillRect(400, 0, 400, 400);
      ctx.fillStyle = "#f6e7b8";
      D.ell(ctx, 610, 190, 46);
      ctx.fill();
      ctx.fillStyle = "#1b2358";
      D.ell(ctx, 630, 178, 40);
      ctx.fill();
      ctx.fillStyle = "rgba(120,110,190,.5)";
      for (const [cx, cy, sc] of [[380, 300, 1], [640, 330, 0.8], [480, 150, 0.6]]) {
        for (let i = 0; i < 5; i++) {
          D.ell(ctx, cx + (i - 2) * 34 * sc, cy - Math.sin(i * 1.1) * 12 * sc, 36 * sc, 20 * sc);
          ctx.fill();
        }
      }
      D.speckle(ctx, 180, 40, 640, 470, 500, "rgba(255,255,255,.06)", 0.5, 1.5, 9);
    },
    foil(ctx) {
      or(ctx, 200, 60, 600, 380, 34, 11);
    }
  });
  sky.position.z = 0;
  outer.add(sky);

  const boxWall = se({
    w: W - 0.16,
    h: H - 0.16,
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
  boxWall.position.z = 0.03;
  outer.add(boxWall);

  const addCurtain = (z, inset, topOff, cols, seed, tieY, pleatStep) => {
    const xL = 180 + inset;
    const xR = 820 - inset;
    const yT = 60 + topOff;
    const yB = 560;
    const swags = 4;
    const sx0 = tieY ? xL + 60 : xL + 6;
    const swW = (xR - xL - (tieY ? 120 : 12)) / swags;
    const opening = (ctx) => {
      ctx.moveTo(xL, yB);
      if (tieY) {
        ctx.bezierCurveTo(xL - inset * 0.1, yB - 80, xL - inset * 0.9, tieY + 70, xL - inset * 0.85, tieY);
        ctx.bezierCurveTo(xL - inset * 0.6, tieY - 80, xL + 30, yT + 60, xL + 60, yT);
      } else {
        ctx.bezierCurveTo(xL + 14, yB - 150, xL - 10, yT + 150, xL + 6, yT);
      }
      for (let i = 0; i < swags; i++) {
        const ax = sx0 + i * swW;
        const bx = ax + swW;
        ctx.bezierCurveTo(ax + swW * 0.2, yT + 46, bx - swW * 0.2, yT + 46, bx, yT);
      }
      if (tieY) {
        ctx.bezierCurveTo(xR - 30, yT + 60, xR + inset * 0.6, tieY - 80, xR + inset * 0.85, tieY);
        ctx.bezierCurveTo(xR + inset * 0.9, tieY + 70, xR + inset * 0.1, yB - 80, xR, yB);
      } else {
        ctx.bezierCurveTo(xR + 10, yT + 150, xR - 14, yB - 150, xR, yB);
      }
      ctx.closePath();
    };
    const mask = (ctx) => {
      ctx.beginPath();
      ctx.rect(0, 0, 1000, 700);
      opening(ctx);
    };
    const base = cardCut({
      face: cols[0],
      edge: 0xf6efe0,
      thick: 0.045,
      draw(ctx) {
        mask(ctx);
        ctx.fillStyle = "#000";
        ctx.fill("evenodd");
      }
    });
    base.position.z = z;
    outer.add(base);

    const addPleat = (ratio, skew, col, dz, thick) => {
      const m = cardCut({
        face: col,
        edge: tint(col, 0.55),
        thick,
        tol: 0.5,
        draw(ctx) {
          ctx.save();
          mask(ctx);
          ctx.clip("evenodd");
          ctx.fillStyle = "#000";
          nu(ctx, 40, 960, 0, 600, pleatStep, ratio, seed, skew);
          ctx.restore();
        }
      });
      m.position.z = z + dz;
      outer.add(m);
    };
    addPleat(0.56, 0, cols[1], 0.045, 0.022);
    addPleat(0.2, 0.17, cols[2], 0.067, 0.018);
  };

  addCurtain(0.13, 165, 30, ["#4a0c18", "#6b1322", "#8a1a2c"], 3, 0, 44);
  addCurtain(0.34, 105, 14, ["#6d1120", "#96192a", "#b92a3a"], 5, 0, 50);
  addCurtain(0.52, 55, 0, ["#8e1626", "#b72232", "#d8424c"], 8, 330, 56);

  const pelmet = cardCut({
    thick: 0.03,
    edge: 0xf6efe0,
    res: 1.6,
    draw(ctx) {
      ctx.beginPath();
      ctx.moveTo(120, 8);
      ctx.lineTo(880, 8);
      ctx.lineTo(850, 96);
      for (let i = 5; i > 0; i--) {
        const ax = 150 + i * 140;
        const bx = ax - 140;
        ctx.bezierCurveTo(ax - 26, 150, bx + 26, 150, bx, 96);
      }
      ctx.closePath();
      ctx.fillStyle = "#c42c3a";
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "#a51c2c";
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(220 + i * 140, 70, 44, 60, 0, 0, 7);
        ctx.fill();
      }
      ctx.restore();
    },
    foil(ctx) {
      for (let i = 0; i < 5; i++) jl(ctx, 150 + i * 140, 96, 290 + i * 140, 96, 54, 16, 12);
    }
  });
  pelmet.position.z = 0.625;
  outer.add(pelmet);

  for (const s of [-1, 1]) {
    const tie = se({
      w: 1.1,
      h: 0.7,
      res: 3,
      thick: 0.03,
      anchor: "center",
      face: 0,
      mat: foilMat(0xffe3a0, 0.26),
      edge: "gilt",
      draw(ctx) {
        ctx.save();
        if (s > 0) {
          ctx.translate(110, 0);
          ctx.scale(-1, 1);
        }
        ctx.strokeStyle = "#000";
        ctx.lineWidth = 9;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(8, 14);
        ctx.quadraticCurveTo(60, 50, 96, 22);
        ctx.stroke();
        ctx.fillStyle = "#000";
        D.ell(ctx, 88, 44, 9, 20, 0.2);
        ctx.fill();
        ctx.restore();
      }
    });
    tie.position.set(s * 3.02, 0.12, 0.625);
    outer.add(tie);
  }

  const cake = se({
    w: 2.3,
    h: 2.9,
    res: 2.4,
    thick: 0.035,
    edge: "#fff6e6",
    draw(ctx) {
      ds.cakeSmall(ctx);
    },
    foil(ctx) {
      ds.cakeSmallFoil(ctx);
    },
    gloss(ctx) {
      ds.cakeSmallGloss(ctx);
    }
  });
  cake.scale.setScalar(1.08);
  cake.position.set(-0.25, -1.66, 0.24);
  outer.add(cake);

  const cakeFlame = se({
    w: 0.3,
    h: 0.42,
    res: 4,
    thick: 0.02,
    mat: glowMat(0xffc45e, 5),
    edge: glowMat(0xffa030, 5),
    face: 0,
    cast: false,
    draw(ctx) {
      ds.flame(ctx, 15, 40, 26);
    }
  });
  cakeFlame.position.set(-0.25, -1.66 + 2.52 * 1.08, 0.27);
  outer.add(cakeFlame);
  eng.coverFlame = cakeFlame;

  const apron = se({
    w: 6.6,
    h: 0.62,
    res: 1.6,
    thick: 0.04,
    edge: "#e8c98f",
    draw(ctx) {
      D.rr(ctx, 0, 8, 660, 80, 6);
      ctx.fillStyle = D.lg(ctx, 0, 0, 0, 62, ["#c98a4b", "#8a5326"]);
      ctx.fill();
      ctx.save();
      ctx.clip();
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = "rgba(60,25,5,.25)";
        ctx.fillRect(i * 44 - 2, 0, 2.5, 90);
        ctx.fillStyle = "rgba(255,220,160,.12)";
        ctx.fillRect(i * 44 + 2, 0, 12, 90);
      }
      ctx.restore();
      ctx.fillStyle = "#5e0f1c";
      ctx.fillRect(0, 8, 660, 13);
    },
    foil(ctx) {
      ctx.fillRect(0, 9, 660, 4);
      for (let i = 0; i < 22; i++) {
        D.ell(ctx, 15 + i * 30, 27, 4.5);
        ctx.fill();
      }
    }
  });
  apron.position.set(0, -2.2, 0.44);
  outer.add(apron);

  const mouse = se({
    w: 1.15,
    h: 1.5,
    res: 3,
    thick: 0.03,
    edge: "#fff6e6",
    draw(ctx) {
      drawMouseActor(ctx, "match");
    }
  });
  mouse.scale.setScalar(1.15);
  mouse.position.set(1.42, -1.62, 0.25);
  outer.add(mouse);

  const matchFlame = se({
    w: 0.16,
    h: 0.22,
    res: 5,
    thick: 0.015,
    mat: glowMat(0xffc45e, 4.5),
    edge: glowMat(0xffa030, 4),
    face: 0,
    cast: false,
    draw(ctx) {
      ds.flame(ctx, 8, 21, 14);
    }
  });
  matchFlame.position.set(1.42 - 0.455 * 1.15, -1.62 + 1.3 * 1.15, 0.285);
  outer.add(matchFlame);
  eng.matchGlow = matchFlame;

  const archGold = cardCut({
    thick: 0.04,
    face: 0xf0cf7a,
    mat: foilMat(0xf2d182, 0.24),
    edge: "gilt",
    draw(ctx) {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, 1000, 700);
      ctx.globalCompositeOperation = "destination-out";
      archPath(ctx, 14, 548);
      ctx.fill();
    }
  });
  archGold.position.z = 0.68;
  outer.add(archGold);

  const frame = cardCut({
    thick: 0.06,
    edge: 0xf1e9d8,
    res: 2.2,
    bump: 0.02,
    blur: 3,
    draw(ctx) {
      ctx.fillStyle = qi.stockCss;
      ctx.fillRect(0, 0, 1000, 700);
      ctx.fillStyle = D.rg(ctx, 500, 300, 100, 640, ["rgba(60,80,170,.28)", "rgba(10,10,30,.3)"]);
      ctx.fillRect(0, 0, 1000, 700);
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "#000";
      archPath(ctx, 0, 540);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
    },
    foil(ctx) {
      ctx.lineWidth = 4;
      D.rr(ctx, 26, 26, 948, 648, 16);
      ctx.stroke();
      ctx.lineWidth = 2;
      D.rr(ctx, 36, 36, 928, 628, 10);
      ctx.stroke();
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(500 + s * 446, 60);
        ctx.scale(s, 1);
        ctx.lineWidth = 2.2;
        for (let i = 0; i < 9; i++) {
          const a = Math.PI * 0.5 + (i * Math.PI) / 16;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 118, Math.sin(a) * 118);
          ctx.stroke();
        }
        for (const r of [40, 80, 118]) {
          ctx.beginPath();
          ctx.arc(0, 0, r, Math.PI * 0.5, Math.PI);
          ctx.stroke();
        }
        ctx.restore();
      }
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          D.star(ctx, 500 + s * 416, 330 + i * 76, i % 2 ? 9 : 15);
          ctx.fill();
        }
      }
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      fitFont(ctx, copy.cover1, 30, Pi.deco, 13, 360);
      Ht(ctx, copy.cover1, 500, 592, 13);
      fitFont(ctx, copy.cover2, 70, Pi.deco, 6, 860);
      Ht(ctx, copy.cover2, 500, 655, 6);
      for (const s of [-1, 1]) {
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(500 + s * 190, 582);
        ctx.lineTo(500 + s * 330, 582);
        ctx.stroke();
        D.star(ctx, 500 + s * 350, 582, 8);
        ctx.fill();
      }
    },
    deboss(ctx) {
      ctx.lineWidth = 8;
      D.rr(ctx, 14, 14, 972, 672, 22);
      ctx.stroke();
    }
  });
  frame.position.z = 0.74;
  outer.add(frame);

  const coverBulbs = [];
  const bulbPts = [];
  {
    const poly = [];
    const bez = (p0, p1, p2, p3, t) => {
      const u = 1 - t;
      return [
        u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
        u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
      ];
    };
    for (let i = 0; i <= 16; i++) poly.push([152, 520 - (285 * i) / 16]);
    for (let i = 1; i <= 30; i++) poly.push(bez([152, 235], [152, 42], [500 - 348 * 0.55, 22], [500, 22], i / 30));
    for (let i = 1; i <= 30; i++) poly.push(bez([500, 22], [500 + 348 * 0.55, 22], [848, 42], [848, 235], i / 30));
    for (let i = 1; i <= 16; i++) poly.push([848, 235 + (285 * i) / 16]);
    let totalLen = 0;
    for (let i = 1; i < poly.length; i++) totalLen += Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]);
    const steps = 40;
    const stepLen = totalLen / steps;
    let acc = 0;
    let next = 0;
    for (let i = 1; i < poly.length; i++) {
      const seg = Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]);
      while (acc + seg >= next && bulbPts.length <= steps) {
        const t = (next - acc) / seg;
        bulbPts.push([poly[i - 1][0] + (poly[i][0] - poly[i - 1][0]) * t, poly[i - 1][1] + (poly[i][1] - poly[i - 1][1]) * t]);
        next += stepLen;
      }
      acc += seg;
    }
  }

  const brassMat = foilMat(0xd9b25a, 0.35);
  bulbPts.forEach((pt, idx) => {
    if (Math.abs(pt[0] - 500) < 135 && pt[1] < 60) return;
    const base = sphere(0.078, brassMat);
    base.scale.z = 0.028;
    base.position.set(pt[0] / 100 - 5, 3.5 - pt[1] / 100, 0.802);
    base.castShadow = true;
    outer.add(base);
    const bulb = sphere(0.05, bulbs[idx % 3]);
    bulb.position.set(pt[0] / 100 - 5, 3.5 - pt[1] / 100, 0.835);
    outer.add(bulb);
    coverBulbs.push(bulb);
  });

  const topPlaque = se({
    w: 2.5,
    h: 0.44,
    res: 3,
    thick: 0.035,
    anchor: "center",
    edge: "#fff6e6",
    draw(ctx) {
      ctx.fillStyle = qi.cream;
      D.poly(ctx, [[0, 22], [16, 2], [234, 2], [250, 22], [234, 42], [16, 42]]);
      ctx.fill();
      ctx.fillStyle = qi.red;
      fitFont(ctx, copy.coverTop, 19, Pi.deco, 3.6, 200);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      Ht(ctx, copy.coverTop, 125, 23.5, 3.6);
    },
    foil(ctx) {
      ctx.lineWidth = 1.6;
      D.poly(ctx, [[7, 22], [19, 6.5], [231, 6.5], [243, 22], [231, 37.5], [19, 37.5]]);
      ctx.stroke();
    }
  });
  topPlaque.position.set(0, 3.5 - 0.3, 0.84);
  outer.add(topPlaque);

  const ticket = se({
    w: 2.5,
    h: 1.15,
    res: 3,
    thick: 0.035,
    anchor: "center",
    edge: "#fff9ea",
    bump: 0.02,
    draw(ctx) {
      ctx.fillStyle = "#f6ead0";
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(242, 0);
      ctx.arc(250, 0, 8, Math.PI, Math.PI / 2, true);
      ctx.lineTo(250, 107);
      ctx.arc(250, 115, 8, -Math.PI / 2, Math.PI, true);
      ctx.lineTo(8, 115);
      ctx.arc(0, 115, 8, 0, -Math.PI / 2, true);
      ctx.lineTo(0, 8);
      ctx.arc(0, 0, 8, Math.PI / 2, 0, true);
      ctx.fill();
      ctx.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 9; i++) {
        D.ell(ctx, 62, 8 + i * 12.4, 2.6);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = qi.red;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      fitFont(ctx, copy.ticket1, 25, Pi.deco, 2.5, 160);
      Ht(ctx, copy.ticket1, 157, 34, 2.5);
      ctx.fillStyle = qi.ink;
      fitFont(ctx, copy.ticket2, 12.5, Pi.sans, 2.6, 160, "600 ");
      Ht(ctx, copy.ticket2, 157, 62, 2.6);
      fitFont(ctx, copy.ticket3, 7.6, Pi.sans, 1.2, 160, "500 ");
      Ht(ctx, copy.ticket3, 157, 87, 1.2);
      ctx.save();
      ctx.translate(31, 58);
      ctx.rotate(-Math.PI / 2);
      ctx.font = `600 9px ${Pi.sans}`;
      ctx.fillStyle = qi.red;
      Ht(ctx, "No. 000001", 0, 0, 2);
      ctx.restore();
      ctx.strokeStyle = qi.red;
      ctx.lineWidth = 1.4;
      D.rr(ctx, 72, 9, 170, 97, 5);
      ctx.stroke();
    },
    foil(ctx) {
      ctx.fillRect(100, 48.5, 114, 1.4);
      ctx.fillRect(100, 73.5, 114, 1.4);
      D.star(ctx, 157, 101, 5);
      ctx.fill();
    }
  });
  ticket.position.set(3.72, -1.2, 0.84);
  ticket.rotation.z = 0.3;
  outer.add(ticket);

  const seal = sphere(0.07, paperMat({ color: 0xc8323a, roughness: 0.25, clearcoat: 1, sheen: 0 }));
  seal.position.set(3.05, -0.95, 0.9);
  seal.castShadow = true;
  outer.add(seal);

  for (const [x, y, r, rot] of [[-4.2, 1.1, 0.26, 0.2], [4.25, 1.3, 0.2, -0.3]]) {
    const st = se({
      w: r * 2.1,
      h: r * 2.1,
      res: 3,
      thick: 0.03,
      anchor: "center",
      mat: foilMat(0xfff0c4, 0.22),
      edge: "gilt",
      face: 0,
      draw(ctx, cw, ch) {
        ctx.fillStyle = "#000";
        D.star(ctx, cw / 2, ch / 2, r * 100, r * 48);
        ctx.fill();
      }
    });
    st.position.set(x, y, 0.82);
    st.rotation.z = rot;
    outer.add(st);
  }
  eng.coverBulbs = coverBulbs;
}

function buildInside(eng, copy, bulbs) {
  const parts = { flames: [], bulbs: [], stars: [], cups: [] };
  const brassMat = foilMat(0xd9b25a, 0.35);

  const addBulb = (parent, x, y, z, idx, r = 0.05) => {
    const cap = sphere(r * 1.5, brassMat);
    cap.scale.z = r * 0.55;
    cap.position.set(x, y, z);
    cap.castShadow = true;
    parent.add(cap);
    const bulb = sphere(r, bulbs[idx % 3]);
    bulb.position.set(x, y, z + r * 0.7);
    parent.add(bulb);
    parts.bulbs.push(bulb);
    return bulb;
  };

  const addCord = (parent, x, y0, y1, z) => {
    const geo = new THREE.CylinderGeometry(0.007, 0.007, y1 - y0, 5);
    geo.setAttribute("guv", new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    const mesh = new THREE.Mesh(geo, paperMat({ color: 0xe9e0cc }));
    mesh.position.set(x, (y0 + y1) / 2, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const backdrop = se({
    w: 10,
    h: 7,
    res: 1.1,
    thick: 0.012,
    edge: qi.stockEdge,
    draw(ctx) {
      ctx.fillStyle = D.lg(ctx, 0, 0, 0, 700, ["#0d1130", "#18205a", "#3b2c70", "#7a3f6e"]);
      ctx.fillRect(0, 0, 1000, 700);
      ctx.save();
      ctx.translate(500, 560);
      for (let i = 0; i < 24; i++) {
        ctx.rotate(Math.PI / 24);
        if (!(i % 2)) {
          ctx.fillStyle = "rgba(255,225,170,.075)";
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-1100, -36);
          ctx.lineTo(-1100, 36);
          ctx.fill();
        }
      }
      ctx.restore();
      ctx.fillStyle = D.rg(ctx, 500, 430, 20, 520, ["rgba(255,200,140,.35)", "rgba(255,160,120,0)"]);
      ctx.fillRect(0, 0, 1000, 700);
      for (const s of [-1, 1]) {
        ctx.fillStyle = D.lg(ctx, 500 + s * 480, 0, 500 - s * 60, 520, ["rgba(255,240,200,.16)", "rgba(255,240,200,0)"]);
        ctx.beginPath();
        ctx.moveTo(500 + s * 500, 0);
        ctx.lineTo(500 + s * 60, 600);
        ctx.lineTo(500 - s * 280, 600);
        ctx.fill();
      }
      D.speckle(ctx, 0, 0, 1000, 700, 900, "rgba(255,255,255,.05)", 0.5, 1.6, 4);
    },
    foil(ctx) {
      or(ctx, 40, 30, 920, 420, 70, 23);
      ctx.lineWidth = 3;
      D.rr(ctx, 20, 20, 960, 660, 14);
      ctx.stroke();
      ctx.lineWidth = 1.2;
      D.rr(ctx, 29, 29, 942, 642, 9);
      ctx.stroke();
    }
  });
  backdrop.position.z = 0;
  eng.inner.add(backdrop);

  const bunting = se({
    w: 9.6,
    h: 0.62,
    res: 2,
    thick: 0.02,
    edge: "#fff6e6",
    draw(ctx) {
      const cols = ["#f6ead0", "#cf3a44", "#f3d27c", "#2f8f83", "#f2a3b3"];
      const yFn = (x) => 6 + Math.sin((x / 960) * Math.PI) * 14 + Math.sin((x / 960) * Math.PI * 3) * 4;
      ctx.strokeStyle = "#f6ead0";
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= 960; x += 12) {
        if (x) ctx.lineTo(x, yFn(x));
        else ctx.moveTo(x, yFn(x));
      }
      ctx.stroke();
      for (let i = 0; i < 24; i++) {
        const x = 8 + i * 39.6;
        ctx.fillStyle = cols[i % 5];
        ctx.beginPath();
        ctx.moveTo(x, yFn(x) - 1);
        ctx.lineTo(x + 36, yFn(x + 36) - 1);
        ctx.lineTo(x + 18, yFn(x + 18) + 38);
        ctx.fill();
      }
    },
    foil(ctx) {
      const yFn = (x) => 6 + Math.sin((x / 960) * Math.PI) * 14 + Math.sin((x / 960) * Math.PI * 3) * 4;
      for (let i = 2; i < 24; i += 5) {
        const x = 8 + i * 39.6;
        ctx.beginPath();
        ctx.moveTo(x, yFn(x) - 1);
        ctx.lineTo(x + 36, yFn(x + 36) - 1);
        ctx.lineTo(x + 18, yFn(x + 18) + 38);
        ctx.fill();
      }
    }
  });
  bunting.position.set(0, 6.34, 0.03);
  eng.inner.add(bunting);

  const stageFloor = se({
    w: 10,
    h: 2.6,
    res: 1,
    thick: 0.012,
    anchor: "center",
    edge: qi.stockEdge,
    draw(ctx) {
      ctx.fillStyle = D.lg(ctx, 0, 0, 0, 260, ["#7a4a24", "#b57a40"]);
      ctx.fillRect(0, 0, 1000, 260);
      for (let i = 0; i < 21; i++) {
        const x = i * 50 + (i % 2) * 6;
        ctx.fillStyle = "rgba(40,18,4,.4)";
        ctx.fillRect(x, 0, 2.4, 260);
        ctx.fillStyle = `rgba(255,220,160,${0.04 + ((i * 7) % 5) * 0.02})`;
        ctx.fillRect(x + 3, 0, 44, 260);
      }
      const r = rng(8);
      for (let i = 0; i < 260; i++) {
        ctx.fillStyle = `rgba(40,18,4,${0.1 + r() * 0.14})`;
        ctx.fillRect(r() * 1000, r() * 260, 1.2, 14 + r() * 50);
      }
      ctx.fillStyle = D.rg(ctx, 500, 140, 20, 380, ["rgba(255,236,190,.42)", "rgba(255,236,190,0)"]);
      ctx.save();
      ctx.scale(1, 0.55);
      ctx.fillRect(0, 0, 1000, 500);
      ctx.restore();
    }
  });
  stageFloor.position.z = 0.001;
  eng.floor.add(stageFloor);

  // Slot starburst crown
  const crown = new THREE.Group();
  eng.slot.add(crown);
  const sunburst = se({
    w: 6.6,
    h: 3.26,
    res: 1.4,
    thick: 0.028,
    edge: "gilt",
    bump: 0.03,
    draw(ctx) {
      ctx.translate(0, 16);
      const cx = 330;
      const cy = 300;
      const rays = 17;
      for (let i = 0; i < rays; i++) {
        const a0 = Math.PI + (i * Math.PI) / rays;
        const a1 = a0 + Math.PI / rays;
        const rad = 268 + (i % 2 ? 0 : 26);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, rad, a0, a1);
        ctx.closePath();
        ctx.fillStyle = i % 2 ? "#a51c2c" : "#f6ead0";
        ctx.fill();
        const mid = (a0 + a1) / 2;
        D.ell(ctx, cx + Math.cos(mid) * (rad + 2), cy + Math.sin(mid) * (rad + 2), 17.5);
        ctx.fill();
      }
      ctx.fillStyle = D.rg(ctx, cx, cy, 40, 300, ["rgba(40,0,20,.35)", "rgba(0,0,0,0)"]);
      ctx.fillRect(0, -16, 660, 326);
      ctx.fillStyle = "#171d42";
      ctx.beginPath();
      ctx.arc(cx, cy, 128, Math.PI, 0);
      ctx.fill();
    },
    foil(ctx) {
      ctx.translate(0, 16);
      const cx = 330;
      const cy = 300;
      const rays = 17;
      ctx.lineWidth = 2.4;
      for (let i = 0; i <= rays; i++) {
        const a = Math.PI + (i * Math.PI) / rays;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 128, cy + Math.sin(a) * 128);
        ctx.lineTo(cx + Math.cos(a) * 268, cy + Math.sin(a) * 268);
        ctx.stroke();
      }
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, 128, Math.PI, 0);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 138, Math.PI, 0);
      ctx.stroke();
      for (let i = 0; i < rays; i++) {
        const a = Math.PI + ((i + 0.5) * Math.PI) / rays;
        const rad = 268 + (i % 2 ? 0 : 26);
        D.ell(ctx, cx + Math.cos(a) * (rad + 2), cy + Math.sin(a) * (rad + 2), i % 2 ? 6 : 9);
        ctx.fill();
      }
      or(ctx, 230, 190, 200, 100, 14, 3);
    }
  });
  sunburst.position.set(0, 0, -0.03);
  crown.add(sunburst);

  const glitterStar = se({
    w: 1.9,
    h: 1.9,
    res: 2,
    thick: 0.014,
    anchor: "center",
    face: 0,
    mat: glitterMat(0xf8dc92),
    edge: "gilt",
    draw(ctx) {
      ctx.fillStyle = "#000";
      D.star(ctx, 95, 95, 90, 40);
      ctx.fill();
    }
  });
  glitterStar.position.set(0, 1.5, 0);
  crown.add(glitterStar);

  const holoStar = se({
    w: 1,
    h: 1,
    res: 3,
    thick: 0.008,
    anchor: "center",
    draw(ctx) {
      ctx.fillStyle = "#fff";
      D.star(ctx, 50, 50, 44, 19);
      ctx.fill();
    },
    holo(ctx) {
      D.star(ctx, 50, 50, 44, 19);
      ctx.fill();
    }
  });
  holoStar.position.set(0, 1.5, 0.014);
  crown.add(holoStar);

  // Side opera boxes & spotlights
  const wings = [];
  for (const s of [-1, 1]) {
    const boxGrp = new THREE.Group();
    eng.slot.add(boxGrp);
    const boxBack = se({
      w: 2.7,
      h: 2.9,
      res: 1.6,
      thick: 0.028,
      edge: "#e8c98f",
      draw(ctx) {
        ctx.save();
        if (s > 0) {
          ctx.translate(270, 0);
          ctx.scale(-1, 1);
        }
        D.rr(ctx, 20, 40, 230, 190, 10);
        ctx.fillStyle = D.lg(ctx, 0, 40, 0, 230, ["#1a1030", "#3a1f4a"]);
        ctx.fill();
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(4, 8);
        ctx.lineTo(266, 8);
        ctx.lineTo(266, 60);
        for (let i = 3; i > 0; i--) {
          const ax = 4 + i * 87.3;
          const bx = ax - 87.3;
          ctx.bezierCurveTo(ax - 14, 104, bx + 14, 104, bx, 60);
        }
        ctx.closePath();
        ctx.clip();
        f0(ctx, 0, 270, 0, 110, 10, "#a51c2c", "#6a0f1d", "#cf3a44", 31 + s);
        ctx.fillStyle = "rgba(0,0,0,.18)";
        ctx.fillRect(0, 60, 270, 60);
        ctx.restore();
        for (const x of [8, 240]) {
          D.rr(ctx, x, 56, 22, 190, 4);
          ctx.fillStyle = D.lg(ctx, x, 0, x + 22, 0, ["#d9c39a", "#fbf0d9", "#cbb082"]);
          ctx.fill();
        }
        ctx.fillStyle = "#cbb082";
        ctx.beginPath();
        ctx.moveTo(20, 244);
        ctx.lineTo(250, 244);
        ctx.bezierCurveTo(230, 270, 180, 290, 135, 290);
        ctx.bezierCurveTo(90, 290, 40, 270, 20, 244);
        ctx.fill();
        ctx.restore();
      },
      foil(ctx) {
        ctx.save();
        if (s > 0) {
          ctx.translate(270, 0);
          ctx.scale(-1, 1);
        }
        for (let i = 0; i < 3; i++) jl(ctx, 4 + i * 87.3, 60, 4 + (i + 1) * 87.3, 60, 44, 12, 10);
        ctx.fillRect(4, 6, 262, 5);
        for (const x of [8, 240]) {
          ctx.fillRect(x, 56, 22, 5);
          ctx.fillRect(x, 240, 22, 5);
        }
        D.star(ctx, 135, 268, 10);
        ctx.fill();
        ctx.restore();
      }
    });
    boxBack.position.set(0, 0, -0.055);
    boxGrp.add(boxBack);

    const judge =
      s < 0
        ? se({ w: 1.5, h: 1.5, res: 2.4, thick: 0.012, draw: drawBoxOwl, foil: drawBoxOwlFoil, edge: "#fff6e6" })
        : se({ w: 1.9, h: 1.5, res: 2.4, thick: 0.012, draw: drawBoxPigeons, edge: "#fff6e6" });
    judge.position.set(s < 0 ? -0.22 : 0.12, 1, -0.026);
    boxGrp.add(judge);

    const parapet = se({
      w: 2.7,
      h: 1.3,
      res: 1.8,
      thick: 0.02,
      edge: "#fff6e6",
      bump: 0.03,
      draw(ctx) {
        ctx.beginPath();
        ctx.moveTo(14, 14);
        ctx.lineTo(256, 14);
        ctx.lineTo(256, 44);
        ctx.bezierCurveTo(250, 96, 200, 124, 135, 124);
        ctx.bezierCurveTo(70, 124, 20, 96, 14, 44);
        ctx.closePath();
        ctx.fillStyle = D.lg(ctx, 0, 0, 270, 0, ["#d9c39a", "#fbf2dc", "#fffaf0", "#f3e4c4", "#cbb082"]);
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = D.lg(ctx, 0, 20, 0, 124, ["rgba(255,255,255,0)", "rgba(120,80,30,.28)"]);
        ctx.fillRect(0, 0, 270, 130);
        ctx.restore();
        D.rr(ctx, 6, 2, 258, 22, 9);
        ctx.fillStyle = D.lg(ctx, 0, 2, 0, 24, ["#cf3a44", "#8a1626"]);
        ctx.fill();
      },
      foil(ctx) {
        ctx.lineWidth = 2.6;
        for (let i = 0; i < 3; i++) {
          const ax = 36 + i * 66;
          const bx = ax + 66;
          ctx.beginPath();
          ctx.moveTo(ax, 40);
          ctx.bezierCurveTo(ax + 12, 76, bx - 12, 76, bx, 40);
          ctx.stroke();
          D.ell(ctx, ax, 40, 4.5);
          ctx.fill();
        }
        D.ell(ctx, 234, 40, 4.5);
        ctx.fill();
        D.star(ctx, 135, 96, 11);
        ctx.fill();
        ctx.fillRect(8, 22, 254, 2.2);
      },
      emboss(ctx) {
        ctx.lineWidth = 5;
        for (let i = 0; i < 3; i++) {
          const ax = 36 + i * 66;
          const bx = ax + 66;
          ctx.beginPath();
          ctx.moveTo(ax, 40);
          ctx.bezierCurveTo(ax + 12, 76, bx - 12, 76, bx, 40);
          ctx.stroke();
        }
      }
    });
    parapet.position.set(0, -0.12, -0.012);
    boxGrp.add(parapet);

    const wingArch = se({
      w: 2.3,
      h: 3.25,
      res: 1.5,
      thick: 0.012,
      edge: 0xf6efe0,
      draw(ctx) {
        ctx.fillStyle = "#8e1626";
        ctx.fillRect(30, 0, 170, 60);
        ctx.fillStyle = "#f3e4c4";
        ctx.fillRect(18, 0, 24, 60);
        ctx.fillRect(188, 0, 24, 60);
        ctx.translate(0, 45);
        ctx.fillStyle = "#8e1626";
        D.rr(ctx, 30, 20, 170, 260, 8);
        ctx.fill();
        ctx.fillStyle = "#b72232";
        for (let i = 0; i < 4; i++) ctx.fillRect(44 + i * 40, 20, 18, 260);
        ctx.fillStyle = "#1a1030";
        ctx.beginPath();
        ctx.moveTo(62, 280);
        ctx.lineTo(62, 150);
        ctx.quadraticCurveTo(115, 84, 168, 150);
        ctx.lineTo(168, 280);
        ctx.fill();
        for (const x of [18, 188]) {
          ctx.fillStyle = "#f3e4c4";
          D.rr(ctx, x, 0, 24, 280, 4);
          ctx.fill();
          ctx.fillStyle = "#d9c39a";
          ctx.fillRect(x + 15, 0, 5, 280);
        }
        ctx.fillStyle = "#f3e4c4";
        D.rr(ctx, 8, 262, 214, 18, 4);
        ctx.fill();
      },
      foil(ctx) {
        ctx.translate(0, 45);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(62, 280);
        ctx.lineTo(62, 150);
        ctx.quadraticCurveTo(115, 84, 168, 150);
        ctx.lineTo(168, 280);
        ctx.stroke();
        D.star(ctx, 115, 70, 12);
        ctx.fill();
        ctx.fillRect(8, 262, 214, 4);
      }
    });
    wingArch.position.set(s * 0.12, -2.5, -0.07);
    boxGrp.add(wingArch);
    boxGrp.userData = { wing: wingArch, y: 2.55, x0: s * 3.4, x1: s * 6, a: s < 0 ? 0.4 : 0.44, b: s < 0 ? 0.7 : 0.74 };
    boxGrp.position.y = 2.55;
    wings.push(boxGrp);

    const spotGrp = new THREE.Group();
    eng.slot.add(spotGrp);
    const spotBody = se({
      w: 2,
      h: 1.3,
      res: 2,
      thick: 0.028,
      edge: "#8f89a8",
      draw(ctx) {
        ctx.save();
        if (s > 0) {
          ctx.translate(200, 0);
          ctx.scale(-1, 1);
        }
        ctx.strokeStyle = "#2a2836";
        ctx.lineWidth = 15;
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(200, 32);
        ctx.lineTo(86, 32);
        ctx.lineTo(86, 52);
        ctx.stroke();
        ctx.save();
        ctx.translate(80, 74);
        ctx.rotate(0.42);
        oe(ctx, (c) => D.rr(c, -44, -30, 78, 60, 12), "#22212e", { box: [-44, -30, 78, 60], hi: 0.5 });
        oe(ctx, (c) => D.poly(c, [[34, -30], [58, -42], [58, 42], [34, 30]]), "#15141d", { box: [34, -42, 24, 84], hi: 0.4 });
        ctx.fillStyle = "#d9b25a";
        ctx.fillRect(-30, -30, 5, 60);
        ctx.fillRect(-12, -30, 5, 60);
        D.rr(ctx, -54, -12, 12, 24, 4);
        ctx.fillStyle = "#15141d";
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#d9b25a";
        D.ell(ctx, 86, 54, 7);
        ctx.fill();
        ctx.restore();
      },
      foil(ctx) {
        ctx.save();
        if (s > 0) {
          ctx.translate(200, 0);
          ctx.scale(-1, 1);
        }
        D.ell(ctx, 86, 54, 7);
        ctx.fill();
        ctx.save();
        ctx.translate(80, 74);
        ctx.rotate(0.42);
        ctx.fillRect(-30, -30, 5, 60);
        ctx.fillRect(-12, -30, 5, 60);
        ctx.restore();
        ctx.restore();
      }
    });
    spotBody.position.set(0, 0, -0.045);
    spotGrp.add(spotBody);

    const beam = se({
      w: 0.3,
      h: 0.86,
      res: 3,
      thick: 0.01,
      anchor: "center",
      face: 0,
      mat: bulbs[s < 0 ? 0 : 2],
      edge: bulbs[1],
      cast: false,
      draw(ctx) {
        ctx.fillStyle = "#000";
        D.ell(ctx, 15, 43, 9, 39);
        ctx.fill();
      }
    });
    beam.position.set(-s * 0.33, 0.32, -0.012);
    beam.rotation.z = s * 0.42;
    spotGrp.add(beam);
    spotGrp.userData = { y: 5.3, x0: s * 3.9, x1: s * 5.85, a: s < 0 ? 0.5 : 0.54, b: s < 0 ? 0.78 : 0.82 };
    spotGrp.position.y = 5.3;
    wings.push(spotGrp);
  }

  // Layer 0.5: Proscenium curtains, marquee, swinging moon rabbit, stars
  const l05 = eng.layer(0.5, {
    struts: [{ x: -4.55, y: 5.7, w: 0.3 }, { x: 4.55, y: 5.7, w: 0.3 }, { x: -4.6, y: 2.6, w: 0.3 }, { x: 4.6, y: 2.6, w: 0.3 }]
  });
  const curtainOpen = (ctx) => {
    ctx.moveTo(210, 640);
    ctx.bezierCurveTo(204, 560, 120, 470, 124, 420);
    ctx.bezierCurveTo(140, 360, 214, 280, 206, 196);
    ctx.lineTo(794, 196);
    ctx.bezierCurveTo(786, 280, 860, 360, 876, 420);
    ctx.bezierCurveTo(880, 470, 796, 560, 790, 640);
    ctx.closePath();
  };
  const curtainMask = (ctx) => {
    ctx.beginPath();
    ctx.rect(0, 0, 1000, 640);
    curtainOpen(ctx);
  };
  l05.add(
    se({
      w: 10,
      h: 6.4,
      res: 1.3,
      thick: 0.05,
      face: "#8e1626",
      edge: 0xf6efe0,
      draw(ctx) {
        curtainMask(ctx);
        ctx.fillStyle = "#000";
        ctx.fill("evenodd");
      }
    })
  );
  const addLayerPleat = (ratio, skew, col, z, thick) => {
    const m = se({
      w: 10,
      h: 6.4,
      res: 1.3,
      thick,
      face: col,
      edge: tint(col, 0.55),
      tol: 0.5,
      draw(ctx) {
        ctx.save();
        curtainMask(ctx);
        ctx.clip("evenodd");
        ctx.fillStyle = "#000";
        nu(ctx, 0, 1000, 150, 640, 52, ratio, 12, skew);
        ctx.restore();
      }
    });
    m.position.z = z;
    l05.add(m);
  };
  addLayerPleat(0.56, 0, "#b72232", 0.05, 0.025);
  addLayerPleat(0.2, 0.17, "#d8424c", 0.075, 0.02);

  const topValance = se({
    w: 10,
    h: 2.7,
    res: 1.5,
    thick: 0.035,
    edge: 0xf6efe0,
    draw(ctx) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(1000, 0);
      ctx.lineTo(1000, 196);
      ctx.lineTo(794, 196);
      for (let i = 5; i > 0; i--) {
        const ax = 206 + i * 117.6;
        const bx = ax - 117.6;
        ctx.bezierCurveTo(ax - 22, 252, bx + 22, 252, bx, 196);
      }
      ctx.lineTo(0, 196);
      ctx.closePath();
      ctx.fillStyle = "#c42c3a";
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "#a51c2c";
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(264.8 + i * 117.6, 168, 38, 62, 0, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = "#8e1626";
      ctx.fillRect(0, 0, 1000, 26);
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.ellipse(55 + i * 111, 26, 55, 40, 0, 0, Math.PI);
        ctx.fill();
      }
      ctx.restore();
    },
    foil(ctx) {
      for (let i = 0; i < 5; i++) jl(ctx, 206 + i * 117.6, 196, 206 + (i + 1) * 117.6, 196, 56, 16, 15);
      ctx.fillRect(0, 24, 1000, 5);
      ctx.lineWidth = 3;
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.ellipse(55 + i * 111, 26, 55, 40, 0, 0, Math.PI);
        ctx.stroke();
        D.star(ctx, 55 + i * 111, 46, 7);
        ctx.fill();
      }
      for (const x of [40, 110, 890, 960]) {
        for (let y = 110; y < 190; y += 34) {
          D.star(ctx, x, y, 6);
          ctx.fill();
        }
      }
    }
  });
  topValance.position.set(0, 6.4 - 2.7, 0.1);
  l05.add(topValance);

  for (const s of [-1, 1]) {
    const tie = se({
      w: 1.5,
      h: 0.9,
      res: 2.4,
      thick: 0.035,
      anchor: "center",
      face: 0,
      mat: foilMat(0xffe3a0, 0.26),
      edge: "gilt",
      draw(ctx) {
        ctx.save();
        if (s > 0) {
          ctx.translate(150, 0);
          ctx.scale(-1, 1);
        }
        ctx.strokeStyle = "#000";
        ctx.lineWidth = 11;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(8, 16);
        ctx.quadraticCurveTo(80, 62, 134, 34);
        ctx.stroke();
        ctx.fillStyle = "#000";
        D.ell(ctx, 126, 62, 10, 25, 0.15);
        ctx.fill();
        ctx.restore();
      }
    });
    tie.position.set(s * 4.32, 2.25, 0.1);
    l05.add(tie);
  }

  const marquee = new THREE.Group();
  marquee.position.set(0, 4.36, 0.16);
  l05.add(marquee);
  const marqueeShape = (ctx) => {
    ctx.beginPath();
    ctx.moveTo(14, 196);
    ctx.lineTo(14, 52);
    ctx.quadraticCurveTo(14, 38, 28, 38);
    ctx.lineTo(190, 38);
    ctx.bezierCurveTo(230, 38, 270, 4, 340, 4);
    ctx.bezierCurveTo(410, 4, 450, 38, 490, 38);
    ctx.lineTo(652, 38);
    ctx.quadraticCurveTo(666, 38, 666, 52);
    ctx.lineTo(666, 196);
    ctx.closePath();
  };
  marquee.add(
    se({
      w: 6.8,
      h: 2,
      res: 1.8,
      thick: 0.05,
      edge: "gilt",
      bump: 0.03,
      draw(ctx) {
        marqueeShape(ctx);
        ctx.fillStyle = D.lg(ctx, 0, 0, 0, 200, ["#1d2456", "#10143a"]);
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = D.rg(ctx, 340, 110, 20, 380, ["rgba(80,100,220,.35)", "rgba(0,0,0,0)"]);
        ctx.fillRect(0, 0, 680, 200);
        ctx.restore();
      },
      foil(ctx) {
        ctx.save();
        ctx.translate(340, 100);
        ctx.scale(0.955, 0.9);
        ctx.translate(-340, -100);
        ctx.translate(0, 4);
        marqueeShape(ctx);
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      },
      deboss(ctx) {
        ctx.save();
        ctx.translate(340, 100);
        ctx.scale(0.93, 0.84);
        ctx.translate(-340, -100);
        ctx.translate(0, 5);
        marqueeShape(ctx);
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.restore();
      }
    })
  );

  const headline = dieLetters({
    w: 6.8,
    h: 2,
    font: Pi.deco,
    mat: foilMat(0xfff0c4, 0.3),
    thick: 0.075,
    lines: [
      { t: copy.headline1, px: 44, y: 84, sp: 16, max: 280 },
      { t: copy.headline2, px: 94, y: 166, sp: 7, max: 540 }
    ]
  });
  headline.position.z = 0.1;
  marquee.add(headline);

  {
    const poly = [];
    const bez = (p0, p1, p2, p3) => {
      for (let i = 1; i <= 20; i++) {
        const t = i / 20;
        const u = 1 - t;
        poly.push([
          u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
          u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
        ]);
      }
    };
    poly.push([27, 186], [27, 51], [192, 51]);
    bez([192, 51], [236, 51], [272, 17], [340, 17]);
    bez([340, 17], [408, 17], [444, 51], [488, 51]);
    poly.push([653, 51], [653, 186], [27, 186]);
    let totalLen = 0;
    for (let i = 1; i < poly.length; i++) totalLen += Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]);
    const totalBulbs = 54;
    const step = totalLen / totalBulbs;
    let acc = 0;
    let next = 0;
    let idx = 0;
    for (let i = 1; i < poly.length && idx < totalBulbs; i++) {
      const seg = Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]);
      while (acc + seg >= next && idx < totalBulbs) {
        const t = (next - acc) / seg;
        addBulb(
          marquee,
          (poly[i - 1][0] + (poly[i][0] - poly[i - 1][0]) * t) / 100 - 3.4,
          2 - (poly[i - 1][1] + (poly[i][1] - poly[i - 1][1]) * t) / 100,
          0.052,
          idx,
          0.045
        );
        next += step;
        idx++;
      }
      acc += seg;
    }
  }

  const bannerMesh = se({
    w: 6.2,
    h: 0.78,
    res: 2.6,
    thick: 0.02,
    edge: "#fff9ea",
    draw(ctx) {
      const yFn = (x) => 10 + Math.pow((x - 310) / 310, 2) * 26;
      ctx.fillStyle = "#d9c39a";
      D.poly(ctx, [[0, yFn(0) + 12], [44, yFn(44) + 8], [44, yFn(44) + 44], [0, yFn(0) + 50], [16, yFn(0) + 30]]);
      ctx.fill();
      D.poly(ctx, [[620, yFn(620) + 12], [576, yFn(576) + 8], [576, yFn(576) + 44], [620, yFn(620) + 50], [604, yFn(620) + 30]]);
      ctx.fill();
      ctx.beginPath();
      for (let x = 30; x <= 590; x += 14) {
        if (x === 30) ctx.moveTo(x, yFn(x));
        else ctx.lineTo(x, yFn(x));
      }
      for (let x = 590; x >= 30; x -= 14) ctx.lineTo(x, yFn(x) + 38);
      ctx.closePath();
      ctx.fillStyle = D.lg(ctx, 0, 0, 620, 0, ["#e6d3a8", "#fbf2dc", "#fffaf0", "#fbf2dc", "#e6d3a8"]);
      ctx.fill();
      ctx.fillStyle = qi.red;
      const cjk = hasCJK(copy.banner);
      const font = cjk ? withCjkFont(`600 15px ${Pi.sans}`) : `600 15px ${Pi.sans}`;
      ctx.font = font;
      ctx.textBaseline = "middle";
      const chars = [...copy.banner];
      const sp = cjk ? 0.7 : 2.3;
      const widths = chars.map((c) => ctx.measureText(c).width);
      const total = widths.reduce((a, b) => a + b, 0) + sp * Math.max(0, chars.length - 1);
      const scale = Math.min(1, 510 / Math.max(1, total));
      let cx = 310 - (total * scale) / 2;
      chars.forEach((c, i) => {
        const mx = cx + (widths[i] * scale) / 2;
        const slope = (2 * (mx - 310) / (310 * 310)) * 26;
        ctx.save();
        ctx.translate(mx, yFn(mx) + 20.5);
        ctx.rotate(Math.atan(slope));
        ctx.scale(scale, 1);
        ctx.textAlign = "center";
        ctx.fillText(c, 0, 0);
        ctx.restore();
        cx += (widths[i] + sp) * scale;
      });
    }
  });
  bannerMesh.scale.setScalar(0.9);
  bannerMesh.position.set(0, 3.74, 0.3);
  l05.add(bannerMesh);

  const moonSwing = new THREE.Group();
  moonSwing.position.set(-3.75, 6.36, 0.42);
  l05.add(moonSwing);
  addCord(moonSwing, -0.45, -2.14, 0, 0);
  addCord(moonSwing, 0.02, -1.92, 0, 0);

  const moon = se({
    w: 1.6,
    h: 1.7,
    res: 2.4,
    thick: 0.035,
    edge: "gilt",
    draw: drawCrescentMoon,
    foil(ctx) {
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(82, 85, 73, 0.75, 5.55);
      ctx.stroke();
      or(ctx, 6, 30, 60, 120, 10, 2);
    },
    deboss(ctx) {
      for (const [x, y, r] of [[30, 60, 9], [24, 100, 6], [44, 130, 8], [50, 34, 5]]) {
        D.ell(ctx, x, y, r);
        ctx.fill();
      }
    }
  });
  moon.position.set(0, -3.56, 0);
  moonSwing.add(moon);

  const rabbit = se({ w: 0.9, h: 1.3, res: 3, thick: 0.025, draw: drawMoonRabbit, edge: "#ffffff" });
  rabbit.position.set(0.05, -3.3, 0.045);
  rabbit.scale.setScalar(0.7);
  moonSwing.add(rabbit);

  for (const [x, y, r, z, mat] of [
    [3.55, 3.75, 0.3, 0.34, glitterMat(0xfff0c4)],
    [4, 3.1, 0.22, 0.46, foilMat(0xfff0c4, 0.22)],
    [4.42, 3.95, 0.17, 0.28, foilMat(0xffc4d0, 0.25)]
  ]) {
    const grp = new THREE.Group();
    grp.position.set(x, 6.36, z);
    l05.add(grp);
    addCord(grp, 0, y - 6.36 + r * 0.8, 0, 0);
    const st = se({
      w: r * 2.1,
      h: r * 2.1,
      res: 3,
      thick: 0.03,
      anchor: "center",
      face: 0,
      mat,
      edge: "gilt",
      side: THREE.DoubleSide,
      draw(ctx, cw, ch) {
        ctx.fillStyle = "#000";
        D.star(ctx, cw / 2, ch / 2, r * 100, r * 46);
        ctx.fill();
      }
    });
    st.position.set(0, y - 6.36, -0.015);
    grp.add(st);
    parts.stars.push(grp);
  }

  // Layer 1: clouds
  const l1 = eng.layer(1, { struts: [{ x: -4.2, y: 2.3, w: 0.3 }, { x: 4.2, y: 2.3, w: 0.3 }] });
  const makeClouds = (w, h, cols, seed, dip, hasFoil) =>
    se({
      w,
      h,
      res: 1.2,
      thick: 0.045,
      edge: tint(cols[0], 0.6),
      draw(ctx, cw, ch) {
        const r = rng(seed);
        ctx.beginPath();
        ctx.moveTo(0, ch);
        let x = -20;
        const yFn = (px) => ch - ch * (dip + (1 - dip) * Math.pow(Math.abs(px / cw - 0.5) * 2, 1.5)) + 34;
        ctx.lineTo(-20, yFn(0));
        while (x < cw + 20) {
          const rad = 34 + r() * 44;
          const cx = x + rad;
          ctx.arc(cx, yFn(cx) + rad * 0.25, rad, Math.PI, 0);
          x += rad * 2 * (0.72 + r() * 0.1);
          ctx.lineTo(x, yFn(x) + 20);
        }
        ctx.lineTo(cw + 20, ch);
        ctx.closePath();
        ctx.fillStyle = cols[0];
        ctx.fill();
      },
      foil: hasFoil
        ? (ctx, cw, ch) => {
            const r = rng(seed + 1);
            ctx.lineWidth = 2;
            for (let i = 0; i < 9; i++) {
              const s = i % 2 ? 1 : -1;
              const cx = cw / 2 + s * (cw * 0.2 + r() * cw * 0.26);
              const cy = ch * (0.45 + r() * 0.4);
              const rad = 16 + r() * 16;
              ctx.beginPath();
              ctx.arc(cx, cy, rad, Math.PI * 1.1, Math.PI * 2.2);
              ctx.arc(cx + rad * 0.45, cy, rad * 0.55, 0, Math.PI * 1.3);
              ctx.stroke();
            }
          }
        : null
    });
  l1.add(makeClouds(9.7, 3.05, ["#2c4f86", "#1a2a5c"], 3, 0.42));
  const cMid = makeClouds(9.5, 2.75, ["#4a86b5", "#2a5388"], 9, 0.36, true);
  cMid.position.z = 0.16;
  l1.add(cMid);

  // Layer 1.48: cake centerpiece
  const l148 = eng.layer(1.48, { struts: [{ x: -0.9, y: 1.15, w: 0.3 }, { x: 0.9, y: 1.15, w: 0.3 }] });
  const cakeGrp = new THREE.Group();
  l148.add(cakeGrp);
  const cFront = makeClouds(9.3, 1.75, ["#8fc0d6", "#5a9cc0"], 15, 0.3, true);
  cFront.position.z = -0.1;
  cakeGrp.add(cFront);

  const stand = se({
    w: 3.8,
    h: 0.6,
    res: 1.6,
    thick: 0.04,
    face: 0,
    mat: foilMat(0xfff0c4, 0.26),
    edge: "gilt",
    draw(ctx) {
      ctx.fillStyle = "#000";
      D.rr(ctx, 0, 0, 380, 15, 7);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(150, 12);
      ctx.bezierCurveTo(170, 30, 168, 40, 120, 60);
      ctx.lineTo(260, 60);
      ctx.bezierCurveTo(212, 40, 210, 30, 230, 12);
      ctx.fill();
    }
  });
  cakeGrp.add(stand);

  const addTier = (w, h, y, z, cols, decorFn, seed, dripCol) => {
    const tier = se({
      w,
      h,
      res: 1.8,
      thick: 0.075,
      edge: tint(cols[0], 0.65),
      draw(ctx, cw, ch) {
        ds.tier(ctx, 0, 0, cw, ch, cols[0], cols[1], cols[2], 12);
        ctx.save();
        D.rr(ctx, 0, 0, cw, ch, 12);
        ctx.clip();
        decorFn(ctx, cw, ch);
        ctx.restore();
      },
      foil(ctx, cw, ch) {
        for (let x = 10; x < cw - 6; x += 12) {
          D.ell(ctx, x, ch - 7, 3.4);
          ctx.fill();
        }
      }
    });
    tier.position.set(0, y, z);
    cakeGrp.add(tier);
    const drip = se({
      w,
      h: 0.5,
      res: 2,
      thick: 0.018,
      edge: tint(dripCol, 0.4),
      anchor: "top",
      draw(ctx, cw) {
        ds.drip(ctx, 0, 4, cw, dripCol, seed, 22, 12);
      },
      gloss(ctx, cw) {
        ds.drip(ctx, 0, 4, cw, "#000", seed, 22, 12);
      },
      bump: 0.035
    });
    drip.position.set(0, y + h + 0.012, z + 0.075);
    cakeGrp.add(drip);
  };

  addTier(
    3.1,
    1.08,
    0.58,
    0.04,
    ["#f2a3b3", "#c56a83", "#fcd3da"],
    (ctx, cw) => {
      ctx.strokeStyle = "rgba(255,255,255,.8)";
      ctx.lineWidth = 3.4;
      for (let i = 0; i < 6; i++) {
        const ax = (i * cw) / 6;
        const bx = ax + cw / 6;
        ctx.beginPath();
        ctx.moveTo(ax, 44);
        ctx.bezierCurveTo(ax + 10, 78, bx - 10, 78, bx, 44);
        ctx.stroke();
      }
      ctx.fillStyle = "#cf3a44";
      for (let i = 0; i <= 6; i++) {
        D.ell(ctx, (i * cw) / 6, 46, 5);
        ctx.fill();
      }
    },
    4,
    "#fff8ea"
  );
  addTier(
    2.3,
    0.96,
    1.66,
    0.13,
    ["#9fd6c2", "#5fa790", "#d6f2e7"],
    (ctx, _cw, ch) => {
      ctx.fillStyle = "rgba(31,122,116,.4)";
      for (let i = 0; i < 12; i++) ctx.fillRect(8 + i * 19.4, 30, 7, ch);
    },
    6,
    "#f6ead0"
  );
  addTier(
    1.5,
    0.84,
    2.62,
    0.22,
    ["#fbf0d9", "#d6bf94", "#ffffff"],
    (ctx) => {
      ctx.fillStyle = "#cf3a44";
      for (let i = 0; i < 5; i++) {
        D.star(ctx, 22 + i * 26.5, 52, 7.5);
        ctx.fill();
      }
    },
    9,
    "#f4a6b6"
  );

  [-0.5, -0.25, 0, 0.25, 0.5].forEach((x, idx) => {
    const h = 0.46 + (idx % 2) * 0.07;
    const candle = se({
      w: 0.13,
      h,
      res: 5,
      thick: 0.03,
      edge: "#ffffff",
      draw(ctx, cw, ch) {
        D.rr(ctx, 1, 0, cw - 2, ch, 3);
        ctx.fillStyle = "#fbf5e6";
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = ["#cf3a44", "#2f8f83", "#2c3a7c"][idx % 3];
        ctx.lineWidth = 3.2;
        for (let i = -2; i < 9; i++) {
          ctx.beginPath();
          ctx.moveTo(-3, i * 8.5);
          ctx.lineTo(cw + 3, i * 8.5 - 8);
          ctx.stroke();
        }
        ctx.restore();
      }
    });
    candle.position.set(x, 3.44, 0.27);
    cakeGrp.add(candle);
    const fl = se({
      w: 0.26,
      h: 0.36,
      res: 5,
      thick: 0.02,
      face: 0,
      mat: glowMat(0xffc45e, 5),
      edge: glowMat(0xff9a30, 5),
      cast: false,
      draw(ctx) {
        ds.flame(ctx, 13, 34, 28);
      }
    });
    fl.position.set(x, 3.44 + h - 0.02, 0.275);
    cakeGrp.add(fl);
    parts.flames.push(fl);
  });

  const cherryMat = paperMat({ color: 0xc8202f, rough: 0.2, clearcoat: 1, sheen: 0, grain: 0 });
  for (const x of [-0.62, -0.37, -0.12, 0.13, 0.38, 0.63]) {
    const ch = sphere(0.075, cherryMat);
    ch.position.set(x, 3.5, 0.33);
    ch.castShadow = true;
    cakeGrp.add(ch);
  }

  // Layer 1.98: Ringmaster bear & juggler fox
  const l198 = eng.layer(1.98, { struts: [{ x: -2.75, y: 1.5, w: 0.3 }, { x: 2.75, y: 1.5, w: 0.3 }] });
  const bearGrp = new THREE.Group();
  bearGrp.position.set(-2.8, 0, 0);
  bearGrp.scale.setScalar(0.9);
  l198.add(bearGrp);
  const addBearPart = (part, z, extra = {}) => {
    const m = se({ w: 2.6, h: 3.45, res: 2, thick: 0.05, edge: "#fff6e6", draw: (ctx) => drawBearRingmaster(ctx, part), ...extra });
    m.position.z = z;
    bearGrp.add(m);
    return m;
  };
  addBearPart("tails", 0);
  addBearPart("body", 0.06, { foil: (ctx) => drawBearRingmaster(ctx, "bodyFoil") });
  const bearHead = addBearPart("head", 0.17);
  const bearHat = addBearPart("hat", 0.24, { foil: (ctx) => drawBearRingmaster(ctx, "hatFoil") });
  const canePivot = new THREE.Group();
  canePivot.position.set(0.52, 1.85, 0.115);
  bearGrp.add(canePivot);
  const cane = se({
    w: 1.5,
    h: 1.9,
    res: 2,
    thick: 0.045,
    edge: "#fff6e6",
    draw: (ctx) => drawBearCane(ctx, false),
    foil: (ctx) => drawBearCane(ctx, true)
  });
  cane.position.set(0.49, -0.26, 0);
  canePivot.add(cane);

  const foxRoot = new THREE.Group();
  foxRoot.position.set(2.8, 0, 0);
  foxRoot.scale.setScalar(0.9);
  l198.add(foxRoot);
  const foxPivot = new THREE.Group();
  foxPivot.position.y = 0.68;
  foxRoot.add(foxPivot);
  const addFoxPart = (part, z, extra = {}) => {
    const m = se({ w: 2.6, h: 3.3, res: 2, thick: 0.05, edge: "#fff6e6", draw: (ctx) => drawFoxJuggler(ctx, part), ...extra });
    m.position.set(0, -0.68, z);
    foxPivot.add(m);
    return m;
  };
  addFoxPart("tail", 0);
  addFoxPart("body", 0.1);
  addFoxPart("head", 0.2, { foil: (ctx) => drawFoxJuggler(ctx, "headFoil") });
  const wheel = se({ w: 1.1, h: 1.1, res: 2.6, thick: 0.035, anchor: "center", draw: drawUnicycleWheel, edge: "#55506a", tol: 0.25 });
  wheel.position.set(0, 0.68, 0.055);
  foxRoot.add(wheel);
  for (let i = 0; i < 3; i++) {
    const cup = se({ w: 0.44, h: 0.5, res: 4, thick: 0.03, anchor: "center", draw: (ctx) => drawCupcake(ctx, i), edge: "#fff6e6" });
    cup.position.z = 0.22;
    foxRoot.add(cup);
    parts.cups.push(cup);
  }

  // Layer 2.32: Gift, applause mouse, encore drum
  const l232 = eng.layer(2.32, {});
  const gift = se({
    w: 1.3,
    h: 1.25,
    res: 2.4,
    thick: 0.04,
    edge: "#fff6e6",
    draw(ctx) {
      const box = (x, y, w, h, col, rib) => {
        oe(ctx, (c) => D.rr(c, x, y, w, h, 3), col, { box: [x, y, w, h] });
        ctx.fillStyle = rib;
        ctx.fillRect(x + w / 2 - 6, y, 12, h);
        ctx.fillRect(x, y + h * 0.32, w, 9);
      };
      box(8, 62, 114, 63, "#2f8f83", "#f3d27c");
      box(26, 12, 74, 50, "#f2a3b3", "#b3202f");
      ctx.fillStyle = "#b3202f";
      D.ell(ctx, 50, 8, 14, 8, -0.3);
      ctx.fill();
      D.ell(ctx, 76, 8, 14, 8, 0.3);
      ctx.fill();
      D.ell(ctx, 63, 11, 6);
      ctx.fill();
    },
    foil(ctx) {
      ctx.fillRect(59, 62, 12, 63);
      ctx.fillRect(8, 62 + 63 * 0.32, 114, 9);
    }
  });
  gift.position.set(-4.3, 0, 0);
  l232.add(gift);

  const stageMouse = new THREE.Group();
  stageMouse.position.set(-4.42, 1.2, 0.05);
  l232.add(stageMouse);
  stageMouse.add(se({ w: 1.15, h: 1.5, res: 3, thick: 0.03, edge: "#fff6e6", draw: (ctx) => drawMouseActor(ctx, "sign", "body") }));
  const smHead = se({ w: 1.15, h: 1.5, res: 3, thick: 0.03, edge: "#fff6e6", draw: (ctx) => drawMouseActor(ctx, "sign", "head") });
  smHead.position.z = 0.035;
  stageMouse.add(smHead);
  stageMouse.scale.setScalar(0.8);

  const applauseSign = se({
    w: 1.5,
    h: 1.12,
    res: 3.2,
    thick: 0.035,
    edge: "#fff6e6",
    draw(ctx) {
      ctx.fillStyle = "#b98a4e";
      ctx.fillRect(71, 40, 8, 72);
      D.rr(ctx, 2, 2, 146, 46, 6);
      ctx.fillStyle = "#fbf5e6";
      ctx.fill();
      ctx.strokeStyle = qi.red;
      ctx.lineWidth = 2;
      D.rr(ctx, 7, 7, 136, 36, 3);
      ctx.stroke();
      ctx.fillStyle = qi.red;
      fitFont(ctx, copy.sign, 19, Pi.deco, 1.6, 124);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      Ht(ctx, copy.sign, 75, 26, 1.6);
    }
  });
  applauseSign.position.set(0.445, 0.78, 0.07);
  stageMouse.add(applauseSign);

  const drum = se({
    w: 1.25,
    h: 1.25,
    res: 2.6,
    thick: 0.045,
    edge: "#fff6e6",
    bump: 0.03,
    draw(ctx) {
      oe(ctx, (c) => D.ell(c, 62, 66, 56), "#b3202f", { box: [6, 10, 112, 112] });
      oe(ctx, (c) => D.ell(c, 62, 66, 45), "#fbf5e6", { box: [17, 21, 90, 90], lo: 0.14 });
      ctx.fillStyle = "#1d2550";
      ctx.font = `19px ${Pi.deco}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("ENCORE", 62, 60);
      D.star(ctx, 62, 84, 9);
      ctx.fillStyle = "#cf3a44";
      ctx.fill();
      ctx.fillStyle = "#5e0f1c";
      ctx.fillRect(30, 118, 10, 7);
      ctx.fillRect(84, 118, 10, 7);
    },
    foil(ctx) {
      ctx.lineWidth = 4;
      D.ell(ctx, 62, 66, 54);
      ctx.stroke();
      D.ell(ctx, 62, 66, 46.5);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        D.ell(ctx, 62 + Math.cos(a) * 50.3, 66 + Math.sin(a) * 50.3, 2.6);
        ctx.fill();
      }
    }
  });
  drum.position.set(4.3, 0, 0);
  l232.add(drum);

  // Layer 2.5: Footlights strip
  const l25 = eng.layer(2.5, {});
  l25.add(
    se({
      w: 9.7,
      h: 0.36,
      res: 1.6,
      thick: 0.04,
      edge: "#e8c98f",
      draw(ctx) {
        ctx.save();
        D.rr(ctx, 0, 4, 970, 32, 5);
        ctx.clip();
        f0(ctx, 0, 970, 0, 36, 40, "#8a1626", "#5e0f1c", "#b3202f", 5);
        ctx.restore();
      },
      foil(ctx) {
        ctx.fillRect(0, 4, 970, 4);
        ctx.fillRect(0, 31, 970, 5);
        for (let i = 0; i < 40; i++) {
          D.star(ctx, i * 24.5 + 12, 19.5, 4.2);
          ctx.fill();
        }
      }
    })
  );
  for (let i = 0; i < 5; i++) {
    const x = -1.5 + i * 0.75;
    const shell = se({
      w: 0.62,
      h: 0.42,
      res: 3.4,
      thick: 0.03,
      face: 0,
      mat: foilMat(0xfff0c4, 0.28),
      edge: "gilt",
      bump: 0.04,
      draw(ctx) {
        ctx.fillStyle = "#000";
        ctx.beginPath();
        ctx.moveTo(4, 42);
        for (let k = 0; k < 5; k++) {
          const a0 = Math.PI + (k * Math.PI) / 5;
          const a1 = a0 + Math.PI / 5;
          const am = (a0 + a1) / 2;
          ctx.lineTo(31 + Math.cos(a0) * 27, 42 + Math.sin(a0) * 34);
          ctx.quadraticCurveTo(31 + Math.cos(am) * 33, 42 + Math.sin(am) * 41, 31 + Math.cos(a1) * 27, 42 + Math.sin(a1) * 34);
        }
        ctx.closePath();
        ctx.fill();
      }
    });
    shell.scale.setScalar(0.8);
    shell.position.set(x, 0.2, 0.045);
    l25.add(shell);
    const b = sphere(0.07, bulbs[i % 3]);
    b.position.set(x, 0.3, -0.07);
    l25.add(b);
    parts.bulbs.push(b);
  }

  let blowT = -9;
  let hatT = -9;
  let drumT = -9;
  eng.addClick(cakeGrp, (s) => {
    blowT = s.t;
  }, (s) => s.p > 0.9);
  eng.addClick(bearHat, (s) => {
    hatT = s.t;
  }, (s) => s.p > 0.9);
  eng.addClick(drum, (s) => {
    drumT = s.t;
    eng.celebrate();
  }, (s) => s.p > 0.9);
  eng.addClick(marquee, () => eng.celebrate(), (s) => s.p > 0.9);

  eng.tickInside = (t, st) => {
    const p = st.p;
    const m = st.reduced ? 0 : 1;
    crown.position.set(0, lerp(3.86, 6.18, eng.pops(p, 0.34, 0.64, 1.2)), 0);
    glitterStar.rotation.z =
      Math.sin(t * 0.5) * 0.08 * m + (eng.celebrateT !== undefined ? Math.max(0, 1 - (st.t - eng.celebrateT) / 2.2) * 6 : 0);
    holoStar.rotation.z = glitterStar.rotation.z;

    for (const w of wings) {
      const u = w.userData;
      const e = eng.pops(p, u.a, u.b, 1.1);
      w.position.x = lerp(u.x0, u.x1, e);
      if (u.wing) u.wing.position.y = lerp(-2.45, -2.87, smooth(0.6, 1, e));
    }
    moonSwing.rotation.z = Math.sin(t * 0.9) * 0.03 * m + (1 - smooth(0.3, 0.7, p)) * 0.25;
    parts.stars.forEach((sg, i) => {
      sg.rotation.z = Math.sin(t * (1.1 + i * 0.23) + i) * 0.04 * m;
      sg.children[1].rotation.y = Math.sin(t * (0.6 + i * 0.17) + i * 2) * 0.12 * m;
    });

    const bt = st.t - blowT;
    parts.flames.forEach((fl, i) => {
      const relight = bt > 1.4 + i * 0.28 ? Math.min(1, (bt - 1.4 - i * 0.28) * 4) : bt < 0.25 ? 1 - bt * 4 : 0;
      const sc = smooth(0.5, 0.8, p) * (bt < 0 || bt > 9 ? 1 : relight);
      fl.scale.set(sc * (1 + Math.sin(t * 9 + i) * 0.06 * m), sc * (1 + Math.sin(t * 12.3 + i * 2) * 0.1 * m), 1);
      fl.rotation.z = Math.sin(t * 6 + i * 1.7) * 0.08 * m + (bt < 0.4 && bt > 0 ? 0.5 : 0);
    });

    canePivot.rotation.z = Math.sin(t * 1.5) * 0.09 * m + (1 - eng.pops(p, 0.5, 0.8)) * -1.2;
    const hp = clamp(st.t - hatT, 0, 1.4) / 1.4;
    const hLift = hatT > 0 && hp < 1 ? Math.sin(hp * Math.PI) : 0;
    bearHat.position.y = hLift * 0.5 + (1 - eng.pops(p, 0.55, 0.8)) * -0.3;
    bearHat.rotation.z = hLift * -0.45;
    bearHead.rotation.z = Math.sin(t * 0.8) * 0.025 * m;

    foxPivot.rotation.z = Math.sin(t * 1.3) * 0.055 * m;
    wheel.rotation.z = Math.sin(t * 1.3) * -0.7 * m;
    foxRoot.position.x = 2.8 + Math.sin(t * 1.3) * 0.06 * m;
    parts.cups.forEach((cup, i) => {
      const cyc = (((t * 0.42 * (m || 0) + i / 3) % 1) + 1) % 1;
      const ang = Math.PI * cyc;
      const sc = eng.pops(p, 0.6 + i * 0.05, 0.85 + i * 0.05);
      cup.position.x = Math.cos(ang) * -0.78 * Math.cos(foxPivot.rotation.z);
      cup.position.y = 2.5 + Math.sin(ang) * 1.05;
      cup.rotation.z = cyc * 6.283;
      cup.scale.setScalar(sc);
    });

    stageMouse.rotation.z = Math.sin(t * 2.1) * 0.03 * m;
    applauseSign.rotation.z = Math.sin(t * 2.1 + 1) * 0.06 * m;
    const dt = st.t - drumT;
    drum.rotation.z = dt < 0.6 && dt > 0 ? Math.sin(dt * 50) * 0.05 * (1 - dt / 0.6) : 0;
    for (const b of parts.bulbs) b.scale.setScalar(b.userData.r || (b.userData.r = b.scale.x));
    eng.insideOn = smooth(0.45, 0.8, p);
  };
}

export const birthdayTheme = {
  id: "birthday",
  label: "Birthday",
  blurb: "The Birthday Spectacular: a toy theatre",
  title: DEFAULT_COPY.title,
  copy: DEFAULT_COPY,
  editableFields: [
    { key: "cover1", label: "Cover Top Line", max: 20 },
    { key: "cover2", label: "Cover Main Title", max: 22 },
    { key: "coverTop", label: "Cover Badge", max: 24 },
    { key: "headline1", label: "Stage Line 1", max: 14 },
    { key: "headline2", label: "Stage Line 2", max: 18 },
    { key: "banner", label: "Stage Banner", max: 52 },
    { key: "sheetTitle", label: "Sheet Heading", max: 28 },
    { key: "sheetSub", label: "Sheet Subtitle", max: 56 }
  ],
  bg: 0x150f0d,
  table: "walnut",
  stock: qi.stock,
  stockEdge: qi.stockEdge,
  sheetEdge: 0xf6eedc,
  fonts: [
    "400 20px Limelight",
    '400 20px "Abril Fatface"',
    '600 20px "Josefin Sans"',
    '500 20px "Josefin Sans"',
    'italic 500 20px "Playfair Display"'
  ],
  keyColor: 0xfff0dc,
  keyIntensity: 3.5,
  envIntensity: 0.42,
  tableTint: 0xf2e6da,
  bloom: 0.85,
  vignette: 0.42,
  innerLight: 0xffc98a,
  innerLightK: 0.9,
  innerLightPos: [0, 1.2, -1],
  extents: { top: 9.3, side: 7.4, sideY: 6.3 },
  ui: { encore: "Encore", sample: "Happy birthday", vars: {} },
  env: {
    ambient: 0x1a1612,
    list: [
      { pos: [0, 42, 0.5], size: [16, 10], color: 0xfff2dc, k: 3.2 },
      { pos: [3, 30, -15], size: [12, 7], color: 0xffeccd, k: 5 },
      { pos: [-9, 24, -19], size: [5, 4], color: 0xffffff, k: 16 },
      { pos: [-14, 22, -16], size: [24, 11], color: 0xfff1dc, k: 3.6 },
      { pos: [-2, 26, -22], size: [9, 5], color: 0xffffff, k: 10 },
      { pos: [16, 18, -10], size: [9, 14], color: 0xbfd0ff, k: 1.6 },
      { pos: [0, 30, 6], size: [16, 16], color: 0xfff6ea, k: 1 },
      { pos: [-9, -11, 27], size: [6, 4], color: 0xffe0b0, k: 22 },
      { pos: [5, -14, 26], size: [4, 3], color: 0xfffaf0, k: 34 },
      { pos: [15, -9, 23], size: [4, 5], color: 0xffd6a4, k: 14 },
      { pos: [10, -13, 26], size: [5, 4], color: 0xfff0d8, k: 26 },
      { pos: [-20, -7, 19], size: [4, 6], color: 0xffe8c8, k: 12 },
      { pos: [0, -19, 22], size: [14, 1.6], color: 0xffffff, k: 26 },
      { pos: [-3, -5, 32], size: [3, 2], color: 0xffffff, k: 24 },
      { pos: [0, 5, 36], size: [34, 5], color: 0xffe6c4, k: 0.6 }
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
        ctx.fillStyle = "#8a1626";
        ctx.fillRect(0, 0, 1000, 440);
        ctx.fillStyle = D.rg(ctx, 500, 220, 60, 620, ["rgba(220,70,80,.35)", "rgba(40,0,10,.4)"]);
        ctx.fillRect(0, 0, 1000, 440);
        ctx.fillStyle = qi.cream;
        ctx.font = `italic 500 25px ${Pi.serif}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(copy.flap2, 500, 290);
      },
      foil(ctx) {
        ctx.lineWidth = 3;
        D.rr(ctx, 28, 28, 944, 384, 14);
        ctx.stroke();
        ctx.lineWidth = 1.2;
        D.rr(ctx, 38, 38, 924, 364, 9);
        ctx.stroke();
        fitFont(ctx, copy.flap1, 62, Pi.deco, 5, 860);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        Ht(ctx, copy.flap1, 500, 205, 5);
        for (let n = -2; n <= 2; n++) {
          D.star(ctx, 500 + n * 46, 118, n ? 11 : 16);
          ctx.fill();
        }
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
        ctx.fillStyle = "#7d1424";
        ctx.fillRect(0, 0, 500, 440);
        ctx.fillStyle = "#6a0f1d";
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 6; c++) {
            const x = c * 100 + (r % 2 ? 50 : 0);
            const y = r * 110;
            D.poly(ctx, [[x, y - 55], [x + 50, y], [x, y + 55], [x - 50, y]]);
            ctx.fill();
          }
        }
      },
      foil(ctx) {
        ctx.lineWidth = 3.4;
        for (let n = -6; n < 12; n++) {
          ctx.beginPath();
          ctx.moveTo(n * 100 + 50, 0);
          ctx.lineTo(n * 100 + 50 + 200, 440);
          ctx.moveTo(n * 100 + 50, 0);
          ctx.lineTo(n * 100 + 50 - 200, 440);
          ctx.stroke();
        }
        ctx.lineWidth = 6;
        ctx.strokeRect(16, 16, 468, 408);
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 6; c++) {
            D.star(ctx, c * 100 + (r % 2 ? 50 : 0), r * 110, 9);
            ctx.fill();
          }
        }
      }
    }).material[0];
    return { flap, door };
  },
  build(eng, opts = {}) {
    const copy = { ...DEFAULT_COPY, ...(opts.copyOverrides || {}) };
    const bulbs = createChaseBulbs(0xffc477, 5.2);
    eng._bulbs = bulbs;
    buildCover(eng, copy, bulbs);
    buildInside(eng, copy, bulbs);
    const sh = eng.sheet;
    birthdayTheme.printSheet(sh.base.getContext("2d"), sh.W / 2000, sh.maskBase.getContext("2d"), copy);
    sh.commit();
  },
  printSheet(ctx, scale, maskCtx, copy = DEFAULT_COPY) {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.fillStyle = "#fcf6e8";
    ctx.fillRect(0, 0, 2000, 880);
    ctx.fillStyle = D.rg(ctx, 1000, 440, 300, 1250, ["rgba(255,255,255,0)", "rgba(170,130,70,.07)"]);
    ctx.fillRect(0, 0, 2000, 880);
    const crease = (x0, y0, x1, y1) => {
      ctx.strokeStyle = "rgba(90,60,30,.16)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.5)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x0 + 2, y0 + 2);
      ctx.lineTo(x1 + 2, y1 + 2);
      ctx.stroke();
    };
    crease(500, 0, 500, 880);
    crease(1500, 0, 1500, 880);
    crease(0, 440, 2000, 440);
    ctx.strokeStyle = "#b3202f";
    ctx.lineWidth = 3;
    D.rr(ctx, 20, 20, 1960, 840, 16);
    ctx.stroke();
    ctx.lineWidth = 1;
    D.rr(ctx, 29, 29, 1942, 822, 11);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#e2bb62";
    const titleFont = hasCJK(copy.sheetTitle) ? withCjkFont(Pi.deco) : Pi.deco;
    fitFont(ctx, copy.sheetTitle, 54, titleFont, 8, 1200);
    const tw = Ht(ctx, copy.sheetTitle, 1000, 84, 8);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        D.star(ctx, 1000 + s * (tw / 2 + 44 + i * 34), 84, 12 - i * 3);
        ctx.fill();
      }
    }
    ctx.fillStyle = "#3a3050";
    ctx.font = hasCJK(copy.sheetSub) ? withCjkFont(`italic 500 22px ${Pi.serif}`) : `italic 500 22px ${Pi.serif}`;
    ctx.fillText(copy.sheetSub, 1000, 134);
    ctx.strokeStyle = "rgba(179,32,47,.5)";
    ctx.lineWidth = 1.4;
    for (const [x, y, sx, sy] of [[44, 44, 1, 1], [1956, 44, -1, 1], [44, 836, 1, -1], [1956, 836, -1, -1]]) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sx, sy);
      for (const r of [26, 44, 62]) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI / 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();

    if (maskCtx) {
      maskCtx.save();
      maskCtx.scale(scale / 2, scale / 2);
      maskCtx.fillStyle = "rgb(128,226,0)";
      maskCtx.fillRect(0, 0, 2000, 880);
      maskCtx.fillStyle = "rgb(105,70,255)";
      maskCtx.textAlign = "center";
      maskCtx.textBaseline = "middle";
      fitFont(maskCtx, copy.sheetTitle, 54, titleFont, 8, 1200);
      const mtw = Ht(maskCtx, copy.sheetTitle, 1000, 84, 8);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          D.star(maskCtx, 1000 + s * (mtw / 2 + 44 + i * 34), 84, 12 - i * 3);
          maskCtx.fill();
        }
      }
      maskCtx.restore();
    }
  },
  tick(t, st, eng) {
    if (eng.tickInside) eng.tickInside(t, st);
    const fl = 1 + Math.sin(t * 11) * 0.06 + Math.sin(t * 17.3) * 0.05;
    if (eng.coverFlame) {
      eng.coverFlame.scale.set(1 + Math.sin(t * 9) * 0.05, fl, 1);
      eng.matchGlow.scale.set(fl, 2 - fl, 1);
    }
    const fast = eng.celebrateT !== undefined && st.t - eng.celebrateT < 2.6;
    const spd = fast ? 14 : 2.4;
    if (eng._bulbs) {
      eng._bulbs.forEach((b, i) => {
        const k = st.reduced ? 1 : 0.5 + 0.5 * Math.sin(t * spd - i * 2.094);
        b.color.copy(b.userData.base).multiplyScalar(0.5 + 0.8 * k * k);
      });
    }
  },
  celebrate(st, eng) {
    eng.celebrateT = st.t;
  }
};
