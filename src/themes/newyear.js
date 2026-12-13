import * as THREE from "three";
import { D, rng, clamp, lerp, foilMat, glowMat, glitterMat, paperMat, sphere, tint } from "../engine/paper.js";
import { se, oe, it, Ye, An, or, Ht, createChaseBulbs } from "../engine/artHelpers.js";
import { bank, castPiece, dieLetters, fitFont, hang, ribbon, rope, row, sag, sheetPrint } from "../engine/critters.js";

const PAL = {
  crimson: "#9c1926",
  ruby: "#72111d",
  scarlet: "#c92b36",
  indigo: "#181d45",
  plum: "#3b1c48",
  gold: "#f3d27c",
  cream: "#fbf3e2",
  peach: "#f7b392",
  teal: "#1f6f68"
};

const FONT = {
  deco: 'Limelight, "Abril Fatface", Georgia, serif',
  fat: '"Abril Fatface", Georgia, serif',
  sans: '"Josefin Sans", "Trebuchet MS", sans-serif',
  serif: '"Playfair Display", Georgia, serif'
};

const DEFAULT_COPY = {
  title: "Happy New Year",
  cover1: "HAPPY",
  cover2: "NEW YEAR",
  coverTop: "MIDNIGHT EDITION",
  tag1: "CHEERS TO WHAT'S NEXT",
  tag2: "RING IN THE NEW YEAR",
  head1: "HAPPY",
  head2: "NEW YEAR",
  banner: "WISHING YOU A BRIGHT & PROSPEROUS YEAR AHEAD",
  sign: "JOY",
  flap1: "NEW YEAR WISHES",
  flap2: "unfold to read every toast",
  sheetTitle: "TOASTS & WISHES",
  sheetSub: "Leave a wish for the bright year ahead"
};

const octHole = (cx, cy, rx, ry, pad = 0) => (ctx) => {
  const a = rx - pad;
  const b = ry - pad;
  const c = a * 0.42;
  const d = b * 0.42;
  ctx.moveTo(cx - c, cy - b);
  ctx.lineTo(cx + c, cy - b);
  ctx.lineTo(cx + a, cy - d);
  ctx.lineTo(cx + a, cy + d);
  ctx.lineTo(cx + c, cy + b);
  ctx.lineTo(cx - c, cy + b);
  ctx.lineTo(cx - a, cy + d);
  ctx.lineTo(cx - a, cy - d);
  ctx.closePath();
};

function makeLantern(w, h, res = 2.4) {
  const grp = new THREE.Group();
  const body = se({
    w,
    h,
    res,
    thick: 0.05,
    anchor: "center",
    edge: "gilt",
    draw(ctx, cw, ch) {
      oe(ctx, it(cw / 2, ch * 0.44, cw * 0.45, ch * 0.34), PAL.scarlet, { box: [0, 0, cw, ch] });
      ctx.strokeStyle = PAL.gold;
      ctx.lineWidth = Math.max(2, cw * 0.02);
      for (const s of [-0.55, 0, 0.55]) {
        ctx.beginPath();
        ctx.ellipse(cw / 2, ch * 0.44, cw * 0.45 * Math.abs(s) + cw * 0.08, ch * 0.34, 0, 0, 7);
        ctx.stroke();
      }
      ctx.fillStyle = PAL.gold;
      D.rr(ctx, cw * 0.3, ch * 0.06, cw * 0.4, ch * 0.08, 4);
      ctx.fill();
      D.rr(ctx, cw * 0.3, ch * 0.74, cw * 0.4, ch * 0.08, 4);
      ctx.fill();
    },
    foil(ctx, cw, ch) {
      D.rr(ctx, cw * 0.3, ch * 0.06, cw * 0.4, ch * 0.08, 4);
      ctx.fill();
      D.rr(ctx, cw * 0.3, ch * 0.74, cw * 0.4, ch * 0.08, 4);
      ctx.fill();
      ctx.lineWidth = Math.max(2, cw * 0.02);
      D.ell(ctx, cw / 2, ch * 0.44, cw * 0.44, ch * 0.33);
      ctx.stroke();
    }
  });
  grp.add(body);

  const tassel = se({
    w: w * 0.36,
    h: h * 0.36,
    res: 3,
    thick: 0.02,
    anchor: "top",
    face: 0,
    mat: foilMat(0xf3d27c, 0.25),
    edge: "gilt",
    draw(ctx, cw, ch) {
      ctx.fillStyle = "#000";
      D.ell(ctx, cw / 2, 7, 6);
      ctx.fill();
      for (let i = -2; i <= 2; i++) {
        ctx.fillRect(cw / 2 + i * 5 - 1.5, 10, 3, ch - 12);
      }
    }
  });
  tassel.position.set(0, -h * 0.32, 0.03);
  grp.add(tassel);
  grp.userData.tassel = tassel;
  return grp;
}

function festiveVestExtra(ctx, part) {
  if (part === "body") {
    ctx.fillStyle = "#f3d27c";
    D.ell(ctx, 80, 128, 7);
    ctx.fill();
    ctx.strokeStyle = "#b3202f";
    ctx.lineWidth = 2;
    D.ell(ctx, 80, 128, 4);
    ctx.stroke();
  }
}

function festiveHatExtra(ctx, part) {
  if (part === "head") {
    oe(ctx, Ye([[48, 58], [62, 34], [98, 34], [112, 58], [80, 52]], 0.3), PAL.scarlet, { box: [46, 30, 68, 32] });
    ctx.fillStyle = PAL.gold;
    D.ell(ctx, 80, 32, 7);
    ctx.fill();
    ctx.fillRect(52, 50, 56, 5);
  }
}

function drawPlumBlossomBranch(ctx, flip) {
  ctx.save();
  if (flip) {
    ctx.translate(240, 0);
    ctx.scale(-1, 1);
  }
  ctx.strokeStyle = "#5c3424";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(10, 230);
  ctx.quadraticCurveTo(90, 140, 210, 65);
  ctx.moveTo(96, 154);
  ctx.quadraticCurveTo(132, 110, 144, 52);
  ctx.moveTo(138, 118);
  ctx.quadraticCurveTo(180, 120, 212, 144);
  ctx.stroke();
  for (const [fx, fy, r, col] of [
    [144, 52, 14, "#f46874"],
    [206, 66, 16, "#ff8c94"],
    [172, 110, 12, "#ffd1d8"],
    [208, 142, 13, "#f46874"],
    [98, 120, 11, "#ff8c94"]
  ]) {
    ctx.fillStyle = col;
    for (let i = 0; i < 5; i++) {
      D.ell(ctx, fx + Math.cos(i * 1.2566) * r * 0.55, fy + Math.sin(i * 1.2566) * r * 0.55, r * 0.48);
      ctx.fill();
    }
    ctx.fillStyle = PAL.gold;
    D.ell(ctx, fx, fy, r * 0.28);
    ctx.fill();
  }
  ctx.restore();
}

function buildCover(eng, copy) {
  const outer = eng.outer;
  const cx = 500;
  const cy = 264;
  const rx = 315;
  const ry = 212;

  outer.add(
    se({
      w: 10,
      h: 7,
      anchor: "center",
      res: 1,
      thick: 0.03,
      edge: 0xf6efe0,
      draw(ctx) {
        ctx.fillStyle = D.lg(ctx, 0, 0, 0, 700, [PAL.indigo, PAL.plum, "#6e1c36", "#a8333a"]);
        ctx.fillRect(0, 0, 1000, 700);
        D.speckle(ctx, 180, 40, 640, 420, 320, "rgba(255,230,170,.28)", 0.6, 1.8, 17);
      },
      foil(ctx) {
        or(ctx, 220, 60, 560, 340, 30, 21);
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

  const moon = se({
    w: 1.3,
    h: 1.3,
    anchor: "center",
    res: 3,
    thick: 0.02,
    face: 0,
    mat: glowMat(0xffe9a8, 1.9),
    edge: glowMat(0xffd070, 1.9),
    cast: false,
    draw(ctx) {
      ctx.fillStyle = "#000";
      D.ell(ctx, 65, 65, 58);
      ctx.fill();
    }
  });
  moon.position.set(1.3, 1.4, 0.04);
  outer.add(moon);

  const addCloudRing = (z, col, yOff, seed) => {
    const m = se({
      w: 10,
      h: 7,
      anchor: "center",
      res: 1.3,
      thick: 0.04,
      face: col,
      edge: "gilt",
      draw(ctx) {
        ctx.save();
        ctx.beginPath();
        octHole(cx, cy, rx + 24, ry + 24, 0)(ctx);
        ctx.clip();
        ctx.fillStyle = "#000";
        const r = rng(seed);
        ctx.fillRect(160, yOff, 680, 240);
        for (let x = 190; x <= 810; x += 64) {
          D.ell(ctx, x, yOff + (r() - 0.5) * 18, 48 + r() * 18, 34);
          ctx.fill();
        }
        ctx.restore();
      }
    });
    m.position.z = z;
    outer.add(m);
  };
  addCloudRing(0.14, "#4b1838", 385, 3);
  addCloudRing(0.28, "#721626", 420, 8);

  const coverLantern = makeLantern(1.75, 2.2, 2.8);
  coverLantern.position.set(0, 1.45, 0.42);
  outer.add(coverLantern);
  eng.coverLantern = coverLantern;
  hang(outer, 0, 1.45, 2.9, 0.42, 0xf3d27c);

  const rim = se({
    w: 10,
    h: 7,
    anchor: "center",
    res: 1.25,
    thick: 0.04,
    face: 0,
    mat: foilMat(0xf3d27c, 0.2),
    edge: "gilt",
    draw(ctx, cw, ch) {
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.rect(0, 0, cw, ch);
      octHole(cx, cy, rx, ry, -4)(ctx);
      ctx.fill("evenodd");
    }
  });
  rim.position.z = 0.66;
  outer.add(rim);

  const fret = (ctx) => {
    ctx.lineWidth = 2.6;
    for (let x = 60; x < 940; x += 68) {
      for (let y = 60; y < 560; y += 68) {
        if (Math.abs(x - cx) < rx + 26 && Math.abs(y - cy) < ry + 26) continue;
        D.rr(ctx, x, y, 42, 42, 4);
        ctx.stroke();
        D.rr(ctx, x + 10, y + 10, 22, 22, 2);
        ctx.stroke();
      }
    }
  };

  const front = se({
    w: 10,
    h: 7,
    anchor: "center",
    res: 2.2,
    thick: 0.06,
    edge: 0xf6eedc,
    bump: 0.028,
    draw(ctx) {
      ctx.beginPath();
      ctx.rect(0, 0, 1000, 700);
      octHole(cx, cy, rx, ry, -12)(ctx);
      ctx.save();
      ctx.clip("evenodd");
      ctx.fillStyle = PAL.crimson;
      ctx.fillRect(0, 0, 1000, 700);
      ctx.fillStyle = D.rg(ctx, 500, 300, 80, 620, ["rgba(240,80,70,.22)", "rgba(40,0,10,.32)"]);
      ctx.fillRect(0, 0, 1000, 700);
      ctx.restore();
    },
    foil(ctx) {
      ctx.lineWidth = 4;
      D.rr(ctx, 26, 26, 948, 648, 14);
      ctx.stroke();
      ctx.lineWidth = 2;
      D.rr(ctx, 36, 36, 928, 628, 10);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      octHole(cx, cy, rx + 22, ry + 22, 0)(ctx);
      ctx.stroke();
      for (const s of [-1, 1]) {
        D.star(ctx, 500 + s * 404, 264, 14);
        ctx.fill();
        D.star(ctx, 500 + s * 404, 340, 8);
        ctx.fill();
      }
    },
    deboss(ctx) {
      fret(ctx);
    }
  });
  front.position.z = 0.72;
  outer.add(front);

  const plaque = se({
    w: 2.6,
    h: 0.46,
    res: 3,
    thick: 0.035,
    anchor: "center",
    edge: "gilt",
    draw(ctx) {
      ctx.fillStyle = PAL.cream;
      D.poly(ctx, [[0, 23], [16, 2], [244, 2], [260, 23], [244, 44], [16, 44]]);
      ctx.fill();
      ctx.fillStyle = PAL.crimson;
      fitFont(ctx, copy.coverTop, 17, FONT.deco, 3.2, 200);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      Ht(ctx, copy.coverTop, 130, 24, 3.2);
    },
    foil(ctx) {
      ctx.lineWidth = 1.6;
      D.poly(ctx, [[7, 23], [19, 6.5], [241, 6.5], [253, 23], [241, 39.5], [19, 39.5]]);
      ctx.stroke();
    }
  });
  plaque.position.set(0, 3.2, 0.84);
  outer.add(plaque);

  const titleObj = dieLetters({
    w: 8.6,
    h: 1.7,
    font: FONT.deco,
    mat: foilMat(0xf3d27c, 0.2),
    thick: 0.06,
    lines: [{ t: copy.cover1, px: 38, y: 66, sp: 14, max: 400 }, { t: copy.cover2, px: 76, y: 146, sp: 6, max: 760 }]
  });
  titleObj.position.set(0, -3.22, 0.8);
  outer.add(titleObj);

  const tag = se({
    w: 2.5,
    h: 1,
    res: 3,
    thick: 0.035,
    anchor: "center",
    edge: "#fff9ea",
    draw(ctx) {
      ctx.fillStyle = PAL.cream;
      D.rr(ctx, 2, 2, 246, 96, 8);
      ctx.fill();
      ctx.globalCompositeOperation = "destination-out";
      D.ell(ctx, 18, 50, 6);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = PAL.crimson;
      ctx.lineWidth = 1.8;
      D.rr(ctx, 34, 10, 206, 80, 4);
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = PAL.indigo;
      fitFont(ctx, copy.tag1, 12.5, FONT.sans, 1.2, 184, "600 ");
      Ht(ctx, copy.tag1, 44, 36, 1.2);
      ctx.fillStyle = PAL.crimson;
      fitFont(ctx, copy.tag2, 12.5, FONT.sans, 1.2, 184, "600 ");
      Ht(ctx, copy.tag2, 44, 64, 1.2);
    },
    foil(ctx) {
      ctx.lineWidth = 2.4;
      D.ell(ctx, 18, 50, 9);
      ctx.stroke();
    }
  });
  tag.position.set(3.65, 2.65, 0.82);
  tag.rotation.z = -0.1;
  outer.add(tag);
}

function buildInside(eng, copy, bulbs) {
  const parts = { bulbs: [], fireworks: [], skyLanterns: [], actors: [] };

  eng.inner.add(
    se({
      w: 10,
      h: 7,
      res: 1.1,
      thick: 0.012,
      edge: 0xf6eedc,
      draw(ctx) {
        ctx.fillStyle = D.lg(ctx, 0, 0, 0, 700, [PAL.indigo, PAL.plum, "#6f1a36", "#a8333a"]);
        ctx.fillRect(0, 0, 1000, 700);
        D.speckle(ctx, 40, 30, 920, 400, 480, "rgba(255,230,170,.24)", 0.5, 1.8, 33);
      },
      foil(ctx) {
        or(ctx, 40, 30, 920, 380, 60, 41);
        ctx.lineWidth = 3;
        D.rr(ctx, 20, 20, 960, 660, 14);
        ctx.stroke();
      }
    })
  );

  const floorCard = se({
    w: 10,
    h: 2.6,
    res: 1,
    thick: 0.012,
    anchor: "center",
    edge: 0xf6eedc,
    draw(ctx) {
      ctx.fillStyle = D.lg(ctx, 0, 0, 0, 260, ["#8f2632", "#c99a62"]);
      ctx.fillRect(0, 0, 1000, 260);
      const r = rng(19);
      ctx.fillStyle = "rgba(255,220,160,.18)";
      for (let i = 0; i < 40; i++) {
        D.ell(ctx, r() * 1000, r() * 260, 14 + r() * 30, 6 + r() * 10);
        ctx.fill();
      }
    }
  });
  floorCard.position.z = 0.001;
  eng.floor.add(floorCard);

  // Floating sky lanterns on backplate
  for (const [x, y, sc] of [[-3.4, 4.9, 0.5], [3.5, 5.2, 0.45], [-1.9, 5.8, 0.35]]) {
    const sl = se({
      w: sc,
      h: sc * 1.25,
      res: 3,
      thick: 0.015,
      anchor: "center",
      face: 0,
      mat: glowMat(0xffc060, 1.8),
      edge: glowMat(0xff9640, 1.8),
      cast: false,
      draw(ctx, cw, ch) {
        ctx.fillStyle = "#000";
        D.poly(ctx, [[cw * 0.25, ch * 0.1], [cw * 0.75, ch * 0.1], [cw * 0.9, ch * 0.55], [cw * 0.65, ch * 0.9], [cw * 0.35, ch * 0.9], [cw * 0.1, ch * 0.55]]);
        ctx.fill();
      }
    });
    sl.position.set(x, y, 0.03);
    eng.inner.add(sl);
    parts.skyLanterns.push({ m: sl, y0: y, phase: x });
  }

  // Slot crown: celebration arch + headline + 3 interactive fireworks
  const crown = new THREE.Group();
  eng.slot.add(crown);
  const arch = se({
    w: 9.2,
    h: 2.3,
    res: 1.5,
    thick: 0.03,
    edge: "gilt",
    draw(ctx) {
      ctx.fillStyle = PAL.crimson;
      D.poly(ctx, [[10, 220], [50, 76], [240, 26], [460, 10], [680, 26], [870, 76], [910, 220], [780, 220], [750, 130], [460, 104], [170, 130], [140, 220]]);
      ctx.fill();
    },
    foil(ctx) {
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(50, 76);
      ctx.lineTo(240, 26);
      ctx.lineTo(460, 10);
      ctx.lineTo(680, 26);
      ctx.lineTo(870, 76);
      ctx.stroke();
    }
  });
  arch.position.set(0, 6.25, -0.09);
  crown.add(arch);

  const skyTitle = dieLetters({
    w: 8.6,
    h: 2,
    font: FONT.deco,
    mat: foilMat(0xf3d27c, 0.2),
    thick: 0.05,
    lines: [{ t: copy.head1, px: 40, y: 74, sp: 14, max: 320 }, { t: copy.head2, px: 90, y: 168, sp: 6, max: 760 }]
  });
  skyTitle.position.set(0, 6.9, -0.045);
  crown.add(skyTitle);

  for (const [fx, fy, fr, col] of [[-3.1, 8.2, 0.9, 0xffe08a], [3.2, 8.35, 0.85, 0xf29aa6], [0.1, 8.9, 0.72, 0xfff0c8]]) {
    const fw = se({
      w: fr * 2,
      h: fr * 2,
      res: 3,
      thick: 0.015,
      anchor: "center",
      face: 0,
      mat: glowMat(col, 2.2),
      edge: "gilt",
      cast: false,
      draw(ctx, cw, ch) {
        ctx.strokeStyle = "#000";
        ctx.lineWidth = 4;
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6;
          ctx.beginPath();
          ctx.moveTo(cw / 2 + Math.cos(a) * fr * 18, ch / 2 + Math.sin(a) * fr * 18);
          ctx.lineTo(cw / 2 + Math.cos(a) * fr * 88, ch / 2 + Math.sin(a) * fr * 88);
          ctx.stroke();
        }
        D.ell(ctx, cw / 2, ch / 2, fr * 18);
        ctx.fill();
      }
    });
    fw.position.set(fx, fy, -0.07);
    crown.add(fw);
    parts.fireworks.push({ m: fw, phase: fx });
  }

  // Side wings: plum blossom branches + hanging lanterns
  const wings = [];
  for (const s of [-1, 1]) {
    const wg = new THREE.Group();
    eng.slot.add(wg);
    const branch = se({
      w: 2.4,
      h: 2.4,
      res: 2.4,
      thick: 0.026,
      edge: "#ffffff",
      draw: (ctx) => drawPlumBlossomBranch(ctx, s > 0)
    });
    branch.position.set(s * 0.2, 1.4, -0.06);
    wg.add(branch);
    const miniLantern = makeLantern(1, 1.2, 2.8);
    miniLantern.position.set(s * 0.4, 1.1, -0.03);
    wg.add(miniLantern);
    wg.userData = { s, x0: s * 3.3, x1: s * 6, a: 0.4 + (s > 0 ? 0.05 : 0), b: 0.74 };
    wings.push(wg);
  }

  const st = (x, y) => ({ x, y, w: 0.22 });
  const l045 = eng.layer(0.45, { struts: [st(-4.4, 2), st(4.4, 2)] });
  l045.add(row({ w: 9.9, h: 2.8, color: "#4b1838", seed: 12, dip: 0.56, kind: "hill" }));

  const l095 = eng.layer(0.95, { struts: [st(-4.4, 1.4), st(4.4, 1.4)] });
  l095.add(
    row({
      w: 9.7,
      h: 2.2,
      color: "#721626",
      seed: 19,
      dip: 0.5,
      kind: "cloud",
      foil(ctx, cw, ch) {
        ctx.lineWidth = 3;
        for (let x = 80; x < cw - 80; x += 120) {
          ctx.beginPath();
          ctx.arc(x, ch * 0.65, 32, Math.PI, 0);
          ctx.stroke();
        }
      }
    })
  );

  // Layer 1.5: Giant gilded crimson lantern centerpiece + bulb garlands
  const l15 = eng.layer(1.5, { struts: [st(-0.6, 1.2), st(0.6, 1.2)] });
  const centerGrp = new THREE.Group();
  l15.add(centerGrp);

  const ped = se({
    w: 4.2,
    h: 1,
    res: 2,
    thick: 0.06,
    edge: "gilt",
    draw(ctx) {
      oe(ctx, Ye([[30, 96], [56, 36], [364, 36], [390, 96]], 0.15), PAL.crimson, { box: [30, 30, 360, 70] });
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(56, 44, 308, 6);
    },
    foil(ctx) {
      ctx.fillRect(56, 44, 308, 6);
      ctx.fillRect(42, 80, 336, 4);
    }
  });
  centerGrp.add(ped);

  const heroLantern = makeLantern(3.1, 3.6, 2.2);
  heroLantern.position.set(0, 2.7, 0.1);
  centerGrp.add(heroLantern);

  const heroEmblem = se({
    w: 1.35,
    h: 1.35,
    res: 3,
    thick: 0.03,
    anchor: "center",
    face: 0,
    mat: glitterMat(0xf3d27c),
    edge: "gilt",
    draw(ctx, cw, ch) {
      ctx.fillStyle = "#000";
      D.poly(ctx, [[cw / 2, 8], [cw - 8, ch / 2], [cw / 2, ch - 8], [8, ch / 2]]);
      ctx.fill();
    }
  });
  heroEmblem.position.set(0, 2.9, 0.17);
  centerGrp.add(heroEmblem);

  const heroBanner = ribbon({
    text: copy.banner,
    w: 5.4,
    fill: PAL.cream,
    dark: "#d9c39a",
    ink: PAL.crimson,
    font: `600 13px ${FONT.sans}`,
    sp: 1.1
  });
  heroBanner.position.set(0, 1.02, 0.24);
  centerGrp.add(heroBanner);

  for (const s of [-1, 1]) {
    const pts = sag([s * 1.4, 3.8, 0.15], [s * 4.5, 2.4, 0.15], 0.3, 8);
    rope(l15, pts, 0xf3d27c, 0.012, 16);
    for (let i = 1; i < pts.length - 1; i += 2) {
      const b = sphere(0.07, bulbs[i % 3]);
      b.position.set(pts[i][0], pts[i][1] - 0.05, 0.18);
      l15.add(b);
      parts.bulbs.push(b);
    }
  }

  // Layer 2: Festive waving cat, lantern rabbit, toasting bear
  const l2 = eng.layer(2, { struts: [st(-3.3, 0.6), st(3.2, 0.6)] });
  const cat = castPiece(
    { sp: "cat", fur: "#e9a04a", belly: "#fbe9c8", arms: "wave", vest: PAL.scarlet, face: "happy", extra: festiveVestExtra },
    0.96
  );
  cat.position.set(-3.1, 0, 0);
  l2.add(cat);
  parts.actors.push(cat);

  const rabbit = castPiece(
    { sp: "rabbit", fur: "#fbf5e6", belly: "#ffffff", arms: "hold", vest: PAL.crimson, face: "happy", extra: festiveHatExtra },
    0.94
  );
  rabbit.position.set(3.05, 0, 0);
  l2.add(rabbit);
  parts.actors.push(rabbit);

  const miniHandLantern = makeLantern(0.65, 0.8, 3);
  miniHandLantern.position.set(0.45, 1.05, 0.14);
  rabbit.add(miniHandLantern);

  const bear = castPiece(
    { sp: "bear", fur: "#8b5a3a", belly: "#ecd6b4", arms: "up", vest: PAL.indigo, face: "happy", bw: 1.15 },
    1.04
  );
  bear.position.set(1.7, 0, 0.02);
  l2.add(bear);
  parts.actors.push(bear);

  const ingot = se({
    w: 0.72,
    h: 0.42,
    res: 4,
    thick: 0.04,
    anchor: "center",
    face: 0,
    mat: foilMat(0xf3d27c, 0.2),
    edge: "gilt",
    draw(ctx) {
      ctx.fillStyle = "#000";
      D.poly(ctx, [[4, 14], [68, 14], [56, 38], [16, 38]]);
      ctx.fill();
      D.ell(ctx, 36, 12, 16, 10);
      ctx.fill();
    }
  });
  ingot.position.set(-0.62, 1.45, 0.1);
  bear.add(ingot);

  // Layer 2.32: Clickable firecrackers + plum blossom pot
  const l232 = eng.layer(2.32, {});
  const firecrackers = se({
    w: 1.2,
    h: 1.7,
    res: 3,
    thick: 0.045,
    edge: "gilt",
    draw(ctx) {
      ctx.strokeStyle = PAL.gold;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(60, 12);
      ctx.lineTo(60, 150);
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const s = i % 2 ? 1 : -1;
        ctx.save();
        ctx.translate(60 + s * 22, 34 + i * 21);
        ctx.rotate(s * 0.42);
        D.rr(ctx, -18, -7, 36, 14, 3);
        ctx.fillStyle = PAL.scarlet;
        ctx.fill();
        ctx.fillStyle = PAL.gold;
        ctx.fillRect(-14, -7, 6, 14);
        ctx.restore();
      }
      ctx.fillStyle = PAL.gold;
      D.ell(ctx, 60, 16, 10);
      ctx.fill();
    },
    foil(ctx) {
      D.ell(ctx, 60, 16, 10);
      ctx.fill();
    }
  });
  firecrackers.position.set(-1.7, 0.1, 0.04);
  l232.add(firecrackers);

  const spark = sphere(0.09, glowMat(0xffd060, 4.5));
  spark.position.set(0, 0.1, 0.06);
  firecrackers.add(spark);

  const blossomPot = se({
    w: 1.5,
    h: 1.5,
    res: 2.8,
    thick: 0.045,
    edge: "#fff9ea",
    draw(ctx) {
      oe(ctx, Ye([[46, 100], [104, 100], [96, 146], [54, 146]], 0.1), PAL.crimson, { box: [44, 98, 62, 50] });
      ctx.save();
      ctx.translate(-35, -35);
      ctx.scale(0.85, 0.85);
      drawPlumBlossomBranch(ctx, false);
      ctx.restore();
    },
    foil(ctx) {
      ctx.fillRect(46, 104, 58, 4);
    }
  });
  blossomPot.position.set(4.1, 0, 0.04);
  l232.add(blossomPot);

  const l252 = eng.layer(2.52, {});
  l252.add(
    se({
      w: 9.8,
      h: 0.28,
      res: 2,
      thick: 0.03,
      face: PAL.crimson,
      edge: "gilt",
      draw(ctx) {
        ctx.fillStyle = "#000";
        ctx.fillRect(0, 14, 980, 14);
        for (let x = 28; x <= 952; x += 64) {
          D.ell(ctx, x, 14, 34, 12);
          ctx.fill();
        }
      },
      foil(ctx) {
        ctx.fillRect(0, 22, 980, 4);
      }
    })
  );

  let crackT = -9;
  eng.addClick(firecrackers, (s) => {
    crackT = s.t;
  }, (s) => s.p > 0.9);
  eng.addClick(centerGrp, () => eng.celebrate(), (s) => s.p > 0.9);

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
    if (eng.coverLantern) {
      eng.coverLantern.rotation.z = Math.sin(t * 1.1) * 0.05 * m;
      eng.coverLantern.userData.tassel.rotation.z = Math.sin(t * 1.8 - 0.5) * 0.09 * m;
    }
    const cel = eng.celebrateT !== undefined ? Math.max(0, 1 - (st.t - eng.celebrateT) / 2.2) : 0;
    heroLantern.rotation.z = Math.sin(t * 1.1) * 0.04 * m + Math.sin(t * 9) * 0.14 * cel;
    heroLantern.userData.tassel.rotation.z = Math.sin(t * 1.9 - 0.6) * 0.1 * m;
    parts.skyLanterns.forEach((l) => {
      l.m.position.y = l.y0 + Math.sin(t * 0.7 + l.phase) * 0.12 * m;
    });
    parts.fireworks.forEach((f, i) => {
      const pulse = 0.78 + 0.18 * Math.sin(t * 2 + i * 2) * m + cel * 0.55;
      f.m.scale.setScalar(pulse);
      f.m.rotation.z = t * 0.25 * (i % 2 ? 1 : -1) * m;
    });
    parts.actors.forEach((a, i) => {
      a.userData.head.rotation.z = Math.sin(t * (1.1 + i * 0.17) + i * 2) * 0.05 * m;
    });
    const ct = st.t - crackT;
    if (ct > 0 && ct < 0.9) {
      firecrackers.rotation.z = Math.sin(ct * 48) * 0.16 * (1 - ct / 0.9);
      spark.scale.setScalar(0.09 * (1.2 + Math.sin(ct * 60) * 0.8));
    } else {
      firecrackers.rotation.z = 0;
      spark.scale.setScalar(0.001);
    }
    const spd = cel > 0 ? 14 : 2.5;
    if (eng._bulbs) {
      eng._bulbs.forEach((b, i) => {
        const k = st.reduced ? 1 : 0.5 + 0.5 * Math.sin(t * spd - i * 2.094);
        b.color.copy(b.userData.base).multiplyScalar(0.5 + 0.8 * k * k);
      });
    }
  };
}

export const newyearTheme = {
  id: "newyear",
  label: "New Year",
  blurb: "Midnight Edition: crimson lanterns & fireworks",
  title: DEFAULT_COPY.title,
  copy: DEFAULT_COPY,
  editableFields: [
    { key: "cover1", label: "Cover Top Line", max: 18 },
    { key: "cover2", label: "Cover Main Title", max: 20 },
    { key: "coverTop", label: "Top Plaque", max: 24 },
    { key: "tag1", label: "Tag Line 1", max: 24 },
    { key: "tag2", label: "Tag Line 2", max: 24 },
    { key: "head1", label: "Stage Line 1", max: 14 },
    { key: "head2", label: "Stage Line 2", max: 18 },
    { key: "banner", label: "Stage Banner", max: 52 },
    { key: "sheetTitle", label: "Sheet Heading", max: 28 },
    { key: "sheetSub", label: "Sheet Subtitle", max: 56 }
  ],
  bg: 0x220b12,
  table: "oak",
  tableTint: 0xebd4b0,
  stock: 0x8c1622,
  stockEdge: 0x5e0d16,
  sheetEdge: "gilt",
  strut: 0xe8cfa0,
  fonts: [
    "400 20px Limelight",
    '400 20px "Abril Fatface"',
    '600 20px "Josefin Sans"',
    'italic 500 20px "Playfair Display"'
  ],
  keyColor: 0xfff0d6,
  keyIntensity: 3.3,
  envIntensity: 0.44,
  bloom: 0.95,
  vignette: 0.34,
  innerLight: 0xffb65c,
  innerLightK: 1,
  innerLightPos: [0, 2.2, -1],
  aoIntensity: 2.5,
  aoTint: 0x2a080c,
  dust: 0xffe08a,
  fog: [20, 68],
  confetti: {
    mode: "fireworks",
    cols: [0xd8323c, 0xf5bd4a, 0xffdf85, 0xf27d8a, 0xfff4d6],
    shape: "star",
    glitter: 0xffe69a,
    foil: 0xffe3a0
  },
  ui: {
    encore: "Fireworks",
    sample: "Happy New Year",
    vars: {
      gold: "#f3d27c",
      cta1: "#f5c768",
      cta2: "#d99b38",
      ctaInk: "#2a1206",
      panel: "#5c111b",
      panel2: "#781724",
      line: "#a84a4f",
      pill: "rgba(92,17,27,.92)",
      muted: "#f2d6d0",
      display: 'Limelight,"Abril Fatface",Georgia,serif',
      load1: "#8c1622",
      load2: "#220b12"
    }
  },
  extents: { top: 9.4, side: 7.4, sideY: 5.2 },
  env: {
    ambient: 0x1e0e14,
    list: [
      { pos: [0, 42, 0.5], size: [16, 10], color: 0xfff2dc, k: 3.2 },
      { pos: [3, 30, -15], size: [12, 7], color: 0xffeccd, k: 5 },
      { pos: [-9, 24, -19], size: [5, 4], color: 0xffffff, k: 16 },
      { pos: [-14, 22, -16], size: [24, 11], color: 0xfff1dc, k: 3.6 },
      { pos: [16, 18, -10], size: [9, 14], color: 0xd6c8ff, k: 1.8 },
      { pos: [0, 30, 6], size: [16, 16], color: 0xfff6ea, k: 1 },
      { pos: [-9, -11, 27], size: [6, 4], color: 0xffe0b0, k: 24 },
      { pos: [5, -14, 26], size: [4, 3], color: 0xfffaf0, k: 36 },
      { pos: [15, -9, 23], size: [4, 5], color: 0xffd6a4, k: 16 },
      { pos: [10, -13, 26], size: [5, 4], color: 0xfff0d8, k: 26 },
      { pos: [-20, -7, 19], size: [4, 6], color: 0xffe8c8, k: 14 },
      { pos: [0, -19, 22], size: [14, 1.6], color: 0xffffff, k: 28 },
      { pos: [-3, -5, 32], size: [3, 2], color: 0xffffff, k: 24 },
      { pos: [0, 5, 36], size: [34, 5], color: 0xffe6c4, k: 0.7 }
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
        ctx.fillStyle = PAL.crimson;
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
        ctx.lineWidth = 1.4;
        D.rr(ctx, 38, 38, 924, 364, 9);
        ctx.stroke();
        fitFont(ctx, copy.flap1, 62, FONT.deco, 5, 860);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        Ht(ctx, copy.flap1, 500, 200, 5);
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
        ctx.fillStyle = PAL.ruby;
        ctx.fillRect(0, 0, 500, 440);
        ctx.fillStyle = "#560a14";
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 6; c++) {
            const x = c * 100 + (r % 2 ? 50 : 0);
            const y = r * 100 + 20;
            D.ell(ctx, x, y, 28);
            ctx.fill();
          }
        }
      },
      foil(ctx) {
        ctx.lineWidth = 5;
        ctx.strokeRect(18, 18, 464, 404);
        ctx.lineWidth = 3;
        D.ell(ctx, 250, 220, 82);
        ctx.stroke();
        D.rr(ctx, 226, 196, 48, 48, 4);
        ctx.stroke();
      }
    }).material[0];
    return { flap, door };
  },
  printSheet(ctx, scale, maskCtx, copy = DEFAULT_COPY) {
    sheetPrint(ctx, scale, maskCtx, {
      title: copy.sheetTitle,
      sub: copy.sheetSub,
      font: FONT.deco,
      line: PAL.crimson,
      titleInk: PAL.crimson,
      accent: "#d99b38",
      ink: PAL.indigo,
      px: 54,
      sp: 6,
      mark(c, x, y, r) {
        D.star(c, x, y, r, r * 0.45, 5);
        c.fill();
      }
    });
  },
  build(eng, opts = {}) {
    const copy = { ...DEFAULT_COPY, ...(opts.copyOverrides || {}) };
    const bulbs = createChaseBulbs(0xffe08a, 5.2);
    eng._bulbs = bulbs;
    buildCover(eng, copy);
    buildInside(eng, copy, bulbs);
    const sh = eng.sheet;
    newyearTheme.printSheet(sh.base.getContext("2d"), sh.W / 2000, sh.maskBase.getContext("2d"), copy);
    sh.commit();
  },
  tick(t, st, eng) {
    if (eng.tickTheme) eng.tickTheme(t, st);
  },
  celebrate(st, eng) {
    eng.celebrateT = st.t;
  }
};
