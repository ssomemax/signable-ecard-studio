import * as THREE from "three";
import { D, rng, clamp, lerp, smooth, foilMat, glowMat, glitterMat, paperMat, acetateMat, sphere, tint } from "../engine/paper.js";
import { se, oe, it, Ye, An, Ot, Yn, Mn, or, Ht, createChaseBulbs } from "../engine/artHelpers.js";
import { bank, castPiece, dieLetters, fitFont, hang, puffFrame, ribbon, rope, row, sag, sheetPrint } from "../engine/critters.js";

const PAL = {
  sky0: "#0a1b2a",
  sky1: "#133046",
  sky2: "#1d4a58",
  aurora1: "#45b89e",
  aurora2: "#8ae0b8",
  spruce: "#16362d",
  pineD: "#1b4b38",
  pine: "#28684d",
  pineL: "#3d8764",
  crimson: "#b3202f",
  berry: "#d63b48",
  cream: "#fbf3e2",
  snow: "#f7fbff",
  ice: "#cfe8f7",
  gold: "#f3d27c",
  wood: "#8a5a3a",
  ginger: "#c47d44"
};

const FONT = {
  fat: '"Abril Fatface", Georgia, serif',
  deco: 'Limelight, "Abril Fatface", Georgia, serif',
  sans: '"Josefin Sans", "Trebuchet MS", sans-serif',
  serif: '"Playfair Display", Georgia, serif'
};

const DEFAULT_COPY = {
  title: "Winter Eve",
  cover1: "MERRY",
  cover2: "CHRISTMAS",
  coverTop: "NORTH POLE EXPRESS",
  tag1: "SPECIAL DELIVERY",
  tag2: "DEC 25 · DO NOT PEEK",
  head1: "MERRY",
  head2: "CHRISTMAS",
  banner: "WARM WISHES FOR A BRIGHT & COZY WINTER",
  sign: "JOY",
  flap1: "HOLIDAY WISHES",
  flap2: "unfold to read every note",
  sheetTitle: "SEASON'S GREETINGS",
  sheetSub: "Warm wishes, doodles & holiday cheer"
};

function santaHatExtra(ctx, part) {
  if (part === "head") {
    oe(ctx, Ye([[44, 62], [58, 22], [108, 12], [116, 46], [112, 62], [48, 62]], 0.35), PAL.crimson, { box: [42, 10, 80, 56] });
    ctx.fillStyle = "#ffffff";
    D.rr(ctx, 40, 54, 80, 14, 7);
    ctx.fill();
    D.ell(ctx, 118, 22, 11);
    ctx.fill();
  }
}

function drawGingerbread(ctx) {
  const box = [10, 0, 120, 160];
  oe(ctx, Ye([[54, 100], [34, 150], [58, 152], [70, 120], [82, 152], [106, 150], [86, 100], [114, 86], [112, 68], [86, 68], [94, 40], [70, 16], [46, 40], [54, 68], [28, 68], [26, 86]], 0.35), PAL.ginger, { box });
  ctx.strokeStyle = "#fffaf0";
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  for (const [x, y] of [[38, 78], [102, 78]]) {
    ctx.beginPath();
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x, y + 8);
    ctx.stroke();
  }
  Yn(ctx, 60, 42, 3.6);
  Yn(ctx, 80, 42, 3.6);
  Mn(ctx, 52, 52, 6);
  Mn(ctx, 88, 52, 6);
  Ot(ctx, [[61, 55], [70, 61], [79, 55]], "#fffaf0", 2.4);
  for (const [y, col] of [[84, PAL.crimson], [102, PAL.pine]]) {
    ctx.fillStyle = col;
    D.ell(ctx, 70, y, 5.5);
    ctx.fill();
  }
  ctx.fillStyle = PAL.crimson;
  D.poly(ctx, [[70, 70], [59, 64], [59, 76]]);
  ctx.fill();
  D.poly(ctx, [[70, 70], [81, 64], [81, 76]]);
  ctx.fill();
}

function drawSnowman(ctx) {
  const box = [0, 0, 120, 160];
  oe(ctx, it(60, 118, 34, 30), PAL.snow, { box });
  oe(ctx, it(60, 78, 26, 23), PAL.snow, { box });
  oe(ctx, it(60, 46, 20, 18), PAL.snow, { box });
  oe(ctx, Ye([[44, 28], [76, 28], [74, 8], [46, 8]], 0.1), "#222536", { box: [40, 6, 40, 26] });
  oe(ctx, it(60, 29, 28, 5), "#222536", { box: [32, 22, 56, 12] });
  ctx.fillStyle = PAL.crimson;
  ctx.fillRect(46, 23, 28, 5);
  oe(ctx, Ye([[40, 60], [60, 65], [80, 60], [82, 69], [60, 74], [38, 69]], 0.3), "#2f8f83", { box });
  oe(ctx, Ye([[68, 68], [78, 70], [82, 92], [72, 92]], 0.2), "#2f8f83", { box });
  Yn(ctx, 53, 42, 2.8);
  Yn(ctx, 67, 42, 2.8);
  oe(ctx, Ye([[60, 46], [60, 52], [80, 50]], 0.1), "#ef7d3c", { box });
  ctx.fillStyle = "#222536";
  for (const y of [80, 92]) {
    D.ell(ctx, 60, y, 2.8);
    ctx.fill();
  }
}

function buildCover(eng, copy, bulbs) {
  const outer = eng.outer;
  const cx = 500;
  const cy = 266;
  const rad = 218;

  outer.add(
    se({
      w: 10,
      h: 7,
      anchor: "center",
      res: 1,
      thick: 0.03,
      edge: 0xf6efe0,
      draw(ctx) {
        ctx.fillStyle = D.lg(ctx, 0, 0, 0, 700, [PAL.sky0, PAL.sky1, PAL.sky2, "#24585c"]);
        ctx.fillRect(0, 0, 1000, 700);
        const aur = D.lg(ctx, 250, 90, 750, 290, ["rgba(69,184,158,0)", "rgba(138,224,184,.36)", "rgba(69,184,158,.18)", "rgba(69,184,158,0)"]);
        ctx.fillStyle = aur;
        ctx.beginPath();
        ctx.moveTo(180, 260);
        ctx.bezierCurveTo(320, 80, 520, 220, 820, 110);
        ctx.lineTo(820, 320);
        ctx.lineTo(180, 320);
        ctx.fill();
        D.speckle(ctx, 240, 40, 520, 340, 260, "rgba(255,255,255,.4)", 0.6, 2.2, 12);
      },
      foil(ctx) {
        or(ctx, 260, 60, 480, 240, 24, 15);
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
    w: 1.1,
    h: 1.1,
    anchor: "center",
    res: 3,
    thick: 0.02,
    face: 0,
    mat: glowMat(0xfff0c8, 1.8),
    edge: glowMat(0xffd98a, 1.8),
    cast: false,
    draw(ctx) {
      ctx.fillStyle = "#000";
      D.ell(ctx, 55, 55, 48);
      ctx.fill();
    }
  });
  moon.position.set(1.25, 1.65, 0.04);
  outer.add(moon);

  const globeHole = (pad = 0) => (ctx) => {
    ctx.moveTo(cx + rad + pad, cy);
    ctx.ellipse(cx, cy, rad + pad, rad + pad, 0, 0, 6.2832);
  };

  const addSnowHill = (z, col, yOff, trees) => {
    const m = se({
      w: 10,
      h: 7,
      anchor: "center",
      res: 1.4,
      thick: 0.04,
      face: col,
      edge: "#ffffff",
      draw(ctx) {
        ctx.save();
        ctx.beginPath();
        globeHole(24)(ctx);
        ctx.clip();
        ctx.fillStyle = "#000";
        ctx.beginPath();
        ctx.moveTo(200, 560);
        ctx.bezierCurveTo(350, yOff - 40, 650, yOff + 30, 800, yOff - 10);
        ctx.lineTo(800, 560);
        ctx.closePath();
        ctx.fill();
        if (trees) {
          const r = rng(trees);
          for (let x = 270; x <= 730; x += 36) {
            if (Math.abs(x - 500) < 60 && trees > 10) continue;
            const h = 45 + r() * 45;
            const by = yOff + (x > 500 ? 6 : -8);
            ctx.beginPath();
            ctx.moveTo(x - 16, by);
            ctx.lineTo(x, by - h);
            ctx.lineTo(x + 16, by);
            ctx.fill();
          }
        }
        ctx.restore();
      }
    });
    m.position.z = z;
    outer.add(m);
  };

  addSnowHill(0.14, "#8cb5cf", 355, 5);
  addSnowHill(0.28, "#cce2f2", 390, 14);

  const deer = se({
    w: 2,
    h: 2,
    res: 3,
    thick: 0.035,
    anchor: "center",
    face: 0,
    mat: foilMat(0xffe9b4, 0.24),
    edge: "gilt",
    draw(ctx) {
      ctx.fillStyle = "#000";
      D.blob(ctx, [[56, 128], [86, 114], [116, 110], [134, 92], [142, 76], [156, 78], [146, 92], [132, 114], [146, 140], [136, 142], [118, 124], [88, 128], [66, 152], [58, 146], [70, 128], [46, 134]], true, 0.35);
      ctx.fill();
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(138, 76);
      ctx.lineTo(132, 54);
      ctx.moveTo(135, 64);
      ctx.lineTo(145, 56);
      ctx.moveTo(133, 60);
      ctx.lineTo(123, 56);
      ctx.stroke();
    }
  });
  deer.position.set(0.1, 0.25, 0.38);
  outer.add(deer);

  const redNose = sphere(0.045, glowMat(0xff4a58, 3.2));
  redNose.position.set(0.62, 0.45, 0.42);
  outer.add(redNose);

  // Santa's gold-foil sleigh & warm glowing snow cabin inside snow-globe
  const coverCabin = se({
    w: 1.15,
    h: 1.05,
    res: 3,
    thick: 0.03,
    anchor: "center",
    edge: "#ffffff",
    draw(ctx) {
      ctx.fillStyle = PAL.wood;
      D.rr(ctx, 22, 46, 70, 54, 4);
      ctx.fill();
      ctx.fillStyle = PAL.crimson;
      D.poly(ctx, [[10, 50], [57, 16], [104, 50]]);
      ctx.fill();
      ctx.fillStyle = PAL.snow;
      D.poly(ctx, [[10, 50], [57, 16], [104, 50], [92, 55], [57, 29], [22, 55]]);
      ctx.fill();
      ctx.fillStyle = "#ffe596";
      D.rr(ctx, 34, 62, 18, 20, 3);
      ctx.fill();
      D.rr(ctx, 64, 62, 18, 20, 3);
      ctx.fill();
    },
    foil(ctx) {
      ctx.fillRect(34, 62, 18, 20);
      ctx.fillRect(64, 62, 18, 20);
    }
  });
  coverCabin.position.set(-1.18, -0.35, 0.30);
  outer.add(coverCabin);

  const coverSleigh = se({
    w: 1.35,
    h: 1.0,
    res: 3,
    thick: 0.025,
    anchor: "center",
    face: 0,
    mat: foilMat(0xf3d27c, 0.22),
    edge: "gilt",
    draw(ctx) {
      ctx.fillStyle = "#000";
      D.blob(ctx, [[22, 56], [42, 34], [62, 48], [94, 44], [112, 36], [104, 66], [30, 68]], true, 0.25);
      ctx.fill();
      D.ell(ctx, 56, 30, 11, 13);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#000";
      ctx.beginPath();
      ctx.moveTo(16, 80);
      ctx.quadraticCurveTo(64, 86, 118, 72);
      ctx.moveTo(36, 66);
      ctx.lineTo(36, 80);
      ctx.moveTo(92, 66);
      ctx.lineTo(92, 76);
      ctx.stroke();
    }
  });
  coverSleigh.position.set(-1.05, 0.42, 0.36);
  outer.add(coverSleigh);
  rope(outer, [[-0.55, 0.48, 0.37], [-0.05, 0.44, 0.38], [0.42, 0.45, 0.39]], 0xf3d27c, 0.008, 12);

  addSnowHill(0.46, PAL.snow, 435, 0);

  // Glass dome specular crescent
  const domeSheen = se({
    w: 4.3,
    h: 4.3,
    res: 2,
    thick: 0.006,
    anchor: "center",
    face: 0,
    mat: acetateMat(),
    cast: false,
    draw(ctx) {
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.arc(215, 215, 204, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  domeSheen.position.set(0, 0.84, 0.58);
  outer.add(domeSheen);

  const rim = se({
    w: 10,
    h: 7,
    anchor: "center",
    res: 1.25,
    thick: 0.04,
    face: 0,
    mat: foilMat(0xf3d27c, 0.22),
    edge: "gilt",
    draw(ctx, cw, ch) {
      ctx.fillStyle = "#000";
      ctx.beginPath();
      ctx.rect(0, 0, cw, ch);
      globeHole(-4)(ctx);
      ctx.fill("evenodd");
    }
  });
  rim.position.z = 0.66;
  outer.add(rim);

  const pineSprigs = (ctx) => {
    ctx.lineWidth = 2.6;
    const r = rng(19);
    for (let i = 0; i < 42; i++) {
      const x = r() * 1000;
      const y = r() * 700;
      if (Math.hypot(x - cx, y - cy) < rad + 42) continue;
      if (x < 60 || x > 940 || y < 60 || y > 560) continue;
      const a = r() * 6.283;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(18, 0);
      for (let k = -12; k <= 12; k += 6) {
        ctx.moveTo(k, 0);
        ctx.lineTo(k - 5, -7);
        ctx.moveTo(k, 0);
        ctx.lineTo(k - 5, 7);
      }
      ctx.stroke();
      ctx.restore();
    }
  };

  const front = se({
    w: 10,
    h: 7,
    anchor: "center",
    res: 2.2,
    thick: 0.06,
    edge: 0xfffaf0,
    bump: 0.025,
    draw(ctx) {
      ctx.beginPath();
      ctx.rect(0, 0, 1000, 700);
      globeHole(-12)(ctx);
      ctx.save();
      ctx.clip("evenodd");
      ctx.fillStyle = PAL.spruce;
      ctx.fillRect(0, 0, 1000, 700);
      ctx.fillStyle = D.rg(ctx, 500, 300, 100, 600, ["rgba(69,184,158,.14)", "rgba(8,20,16,.32)"]);
      ctx.fillRect(0, 0, 1000, 700);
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
      ctx.ellipse(cx, cy, rad + 22, rad + 22, 0, 0, 7);
      ctx.stroke();
      for (const s of [-1, 1]) {
        D.star(ctx, 500 + s * 400, 350, 13);
        ctx.fill();
        D.star(ctx, 500 + s * 400, 420, 8);
        ctx.fill();
      }
    },
    deboss(ctx) {
      ctx.strokeStyle = "#000";
      pineSprigs(ctx);
    }
  });
  front.position.z = 0.72;
  outer.add(front);

  const globeBase = se({
    w: 3.4,
    h: 0.76,
    res: 2.6,
    thick: 0.045,
    anchor: "center",
    edge: "gilt",
    draw(ctx) {
      oe(ctx, Ye([[44, 14], [296, 14], [326, 68], [14, 68]], 0.15), "#8a5a3a", { box: [10, 10, 320, 60] });
      ctx.fillStyle = PAL.gold;
      D.rr(ctx, 64, 24, 212, 32, 6);
      ctx.fill();
      ctx.fillStyle = PAL.spruce;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      fitFont(ctx, copy.coverTop, 16, FONT.sans, 2.2, 190, "600 ");
      Ht(ctx, copy.coverTop, 170, 41, 2.2);
    },
    foil(ctx) {
      ctx.lineWidth = 2;
      ctx.strokeRect(48, 16, 244, 3);
      D.rr(ctx, 64, 24, 212, 32, 6);
      ctx.stroke();
    }
  });
  globeBase.position.set(0, -1.35, 0.8);
  outer.add(globeBase);

  const titleObj = dieLetters({
    w: 8.6,
    h: 1.7,
    font: FONT.fat,
    mat: foilMat(0xffe9b4, 0.2),
    thick: 0.06,
    lines: [{ t: copy.cover1, px: 38, y: 66, sp: 14, max: 400 }, { t: copy.cover2, px: 76, y: 144, sp: 6, max: 760 }]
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
      ctx.lineWidth = 2;
      D.rr(ctx, 34, 10, 206, 80, 4);
      ctx.stroke();
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = PAL.spruce;
      fitFont(ctx, copy.tag1, 13, FONT.sans, 1.3, 184, "600 ");
      Ht(ctx, copy.tag1, 44, 36, 1.3);
      ctx.fillStyle = PAL.crimson;
      fitFont(ctx, copy.tag2, 12, FONT.sans, 1.1, 184, "600 ");
      Ht(ctx, copy.tag2, 44, 64, 1.1);
    }
  });
  tag.position.set(3.6, 2.65, 0.82);
  tag.rotation.z = -0.1;
  outer.add(tag);

  // Subtle fairy bulbs on top arch of snow globe
  const coverBulbs = [];
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * (0.2 + (i / 10) * 0.6);
    const bx = Math.cos(a) * 2.4;
    const by = 0.84 + Math.sin(a) * 2.4;
    const b = sphere(0.052, bulbs[i % 3]);
    b.position.set(bx, by, 0.82);
    outer.add(b);
    coverBulbs.push(b);
  }
  eng.coverBulbs = coverBulbs;

  // Raised 3D Holly Berry Clusters around globe bezel
  const makeHolly = (rot) => {
    const h = se({
      w: 1.3,
      h: 1.1,
      res: 3,
      thick: 0.035,
      anchor: "center",
      edge: "#dff2e6",
      draw(ctx) {
        for (const [cx0, cy0, ang, col] of [
          [42, 62, -0.5, PAL.pine],
          [86, 58, 0.55, PAL.pineL],
          [64, 34, 0.05, PAL.pineD]
        ]) {
          ctx.save();
          ctx.translate(cx0, cy0);
          ctx.rotate(ang);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(-26, 0);
          ctx.quadraticCurveTo(-12, -16, 0, -8);
          ctx.quadraticCurveTo(14, -18, 28, 0);
          ctx.quadraticCurveTo(14, 18, 0, 8);
          ctx.quadraticCurveTo(-12, 16, -26, 0);
          ctx.fill();
          ctx.restore();
        }
        for (const [bx, by, r] of [[56, 58, 9], [72, 58, 9], [64, 46, 9.5]]) {
          oe(ctx, it(bx, by, r), PAL.crimson, { box: [bx - 12, by - 12, 24, 24], hi: 0.45 });
        }
      },
      foil(ctx) {
        ctx.lineWidth = 1.6;
        D.ell(ctx, 64, 46, 5);
        ctx.stroke();
      }
    });
    h.rotation.z = rot;
    return h;
  };
  const hollyL = makeHolly(0.45);
  hollyL.position.set(-1.82, 2.08, 0.81);
  const hollyR = makeHolly(-0.55);
  hollyR.position.set(1.86, -0.25, 0.81);
  outer.add(hollyL, hollyR);

  // Raised 3D Crimson Ribbon Bow above plaque
  const coverBow = se({
    w: 1.55,
    h: 0.95,
    res: 3.2,
    thick: 0.04,
    anchor: "center",
    edge: "#fff3dd",
    draw(ctx) {
      oe(ctx, Ye([[66, 46], [34, 88], [52, 92], [74, 52]], 0.15), "#9c1926", { box: [30, 44, 48, 50] });
      oe(ctx, Ye([[88, 46], [120, 88], [102, 92], [80, 52]], 0.15), "#9c1926", { box: [78, 44, 48, 50] });
      oe(ctx, Ye([[74, 38], [22, 14], [14, 40], [32, 56], [74, 44]], 0.35), PAL.crimson, { box: [12, 12, 66, 48] });
      oe(ctx, Ye([[80, 38], [132, 14], [140, 40], [122, 56], [80, 44]], 0.35), PAL.crimson, { box: [76, 12, 66, 48] });
      oe(ctx, it(77, 40, 14, 12), PAL.berry, { box: [62, 26, 30, 28] });
    },
    foil(ctx) {
      ctx.lineWidth = 2.4;
      D.ell(ctx, 77, 40, 12, 10);
      ctx.stroke();
    }
  });
  coverBow.position.set(0, -0.94, 0.86);
  outer.add(coverBow);

  // Raised 3D Layered Snowflakes + Crossed Candy Canes + Mini Gift Stack
  const makeCoverFlake = (size, col = "#f7fbff") =>
    se({
      w: size,
      h: size,
      res: 3.4,
      thick: 0.035,
      anchor: "center",
      edge: "#d6ecfa",
      draw(ctx, cw, ch) {
        ctx.fillStyle = col;
        D.star(ctx, cw / 2, ch / 2, cw * 0.45, cw * 0.18, 6);
        ctx.fill();
        ctx.fillStyle = PAL.gold;
        D.ell(ctx, cw / 2, ch / 2, cw * 0.11);
        ctx.fill();
      },
      foil(ctx, cw, ch) {
        D.ell(ctx, cw / 2, ch / 2, cw * 0.11);
        ctx.fill();
      }
    });
  for (const [fx, fy, sz, fz] of [
    [-3.75, 2.35, 0.72, 0.79],
    [-3.55, 0.35, 0.86, 0.80],
    [3.55, 0.35, 0.86, 0.80],
    [3.92, 1.38, 0.66, 0.79]
  ]) {
    const sf = makeCoverFlake(sz);
    sf.position.set(fx, fy, fz);
    sf.rotation.z = fx * 0.2;
    outer.add(sf);
  }

  const coverCanes = se({
    w: 1.05,
    h: 1.15,
    res: 3.2,
    thick: 0.035,
    anchor: "center",
    edge: "#ffffff",
    draw(ctx) {
      const drawOne = (cx0, dir) => {
        ctx.save();
        ctx.translate(cx0, 58);
        ctx.rotate(dir * 0.42);
        ctx.lineCap = "round";
        ctx.lineWidth = 14;
        ctx.strokeStyle = "#fffaf0";
        ctx.beginPath();
        ctx.moveTo(0, 42);
        ctx.lineTo(0, -18);
        ctx.arc(-dir * 10, -18, 10, dir > 0 ? 0 : Math.PI, dir > 0 ? Math.PI : 0, dir > 0);
        ctx.stroke();
        ctx.strokeStyle = PAL.crimson;
        ctx.lineWidth = 6.5;
        ctx.setLineDash([7, 7]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      };
      drawOne(44, -1);
      drawOne(62, 1);
    }
  });
  coverCanes.position.set(-3.82, -1.35, 0.82);
  outer.add(coverCanes);

  const coverGifts = se({
    w: 1.15,
    h: 1.0,
    res: 3.2,
    thick: 0.04,
    anchor: "center",
    edge: "#fff9ea",
    draw(ctx) {
      oe(ctx, An(10, 38, 60, 52, 6), PAL.crimson, { box: [10, 38, 60, 52] });
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(34, 38, 12, 52);
      ctx.fillRect(10, 58, 60, 10);
      oe(ctx, An(56, 50, 48, 40, 5), PAL.pineL, { box: [56, 50, 48, 40] });
      ctx.fillStyle = PAL.crimson;
      ctx.fillRect(75, 50, 10, 40);
      ctx.fillRect(56, 65, 48, 9);
      ctx.fillStyle = PAL.gold;
      D.ell(ctx, 32, 33, 10, 6, -0.35);
      ctx.fill();
      D.ell(ctx, 48, 33, 10, 6, 0.35);
      ctx.fill();
    },
    foil(ctx) {
      ctx.fillRect(34, 38, 12, 52);
      ctx.fillRect(10, 58, 60, 10);
    }
  });
  coverGifts.position.set(3.82, -1.35, 0.82);
  outer.add(coverGifts);
}

function buildInside(eng, copy, bulbs) {
  const parts = { bulbs: [], actors: [] };

  eng.inner.add(
    se({
      w: 10,
      h: 7,
      res: 1.1,
      thick: 0.012,
      edge: 0xf6efe0,
      draw(ctx) {
        ctx.fillStyle = D.lg(ctx, 0, 0, 0, 700, [PAL.sky0, PAL.sky1, PAL.sky2, "#295a5c"]);
        ctx.fillRect(0, 0, 1000, 700);
        ctx.fillStyle = D.lg(ctx, 100, 80, 900, 320, ["rgba(69,184,158,0)", "rgba(138,224,184,.32)", "rgba(95,180,220,.2)", "rgba(69,184,158,0)"]);
        ctx.beginPath();
        ctx.moveTo(0, 260);
        ctx.bezierCurveTo(280, 40, 620, 280, 1000, 90);
        ctx.lineTo(1000, 380);
        ctx.lineTo(0, 380);
        ctx.fill();
        D.speckle(ctx, 40, 30, 920, 400, 420, "rgba(255,255,255,.38)", 0.5, 1.8, 12);
      },
      foil(ctx) {
        or(ctx, 40, 30, 920, 380, 56, 29);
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
    edge: 0xf6efe0,
    draw(ctx) {
      ctx.fillStyle = "#e8f2f9";
      ctx.fillRect(0, 0, 1000, 260);
      const r = rng(17);
      ctx.fillStyle = "#d1e3f2";
      for (let i = 0; i < 36; i++) {
        D.ell(ctx, r() * 1000, r() * 260, 24 + r() * 55, 8 + r() * 12);
        ctx.fill();
      }
    }
  });
  floorCard.position.z = 0.001;
  eng.floor.add(floorCard);

  // Slot crown: sky cloud + headline + fairy lights
  const crown = new THREE.Group();
  eng.slot.add(crown);
  const cCloud = bank({ w: 9.2, h: 2.2, color: "#dcecf7", seed: 18, thick: 0.024, n: 15 });
  cCloud.position.set(0, 6.2, -0.1);
  crown.add(cCloud);

  const headline = dieLetters({
    w: 8.8,
    h: 2.1,
    font: FONT.fat,
    mat: foilMat(0xffe9b4, 0.2),
    thick: 0.05,
    lines: [{ t: copy.head1, px: 42, y: 74, sp: 14, max: 320 }, { t: copy.head2, px: 96, y: 170, sp: 6, max: 760 }]
  });
  headline.position.set(0, 6.95, -0.05);
  crown.add(headline);

  const stringPts = sag([-4.4, 6.8, -0.02], [4.4, 6.8, -0.02], 0.35, 16);
  rope(crown, stringPts, 0x1e382e, 0.01, 24);
  for (let i = 1; i < stringPts.length - 1; i++) {
    const b = sphere(0.065, bulbs[i % 3]);
    b.position.set(stringPts[i][0], stringPts[i][1] - 0.06, 0.02);
    crown.add(b);
    parts.bulbs.push(b);
  }

  // Side wings: snow cottage (left) and fireplace stocking mantle (right)
  const wings = [];
  for (const s of [-1, 1]) {
    const wg = new THREE.Group();
    eng.slot.add(wg);
    const hill = bank({ w: 3.1, h: 2.2, color: "#cce2f2", kind: "hill", skew: s * 0.06, thick: 0.024 });
    hill.position.set(0, 0, -0.08);
    wg.add(hill);

    if (s < 0) {
      const cottage = se({
        w: 2.4,
        h: 2.6,
        res: 2,
        thick: 0.035,
        edge: "#ffffff",
        draw(ctx) {
          ctx.fillStyle = PAL.wood;
          D.rr(ctx, 40, 120, 160, 136, 6);
          ctx.fill();
          ctx.fillStyle = PAL.crimson;
          D.poly(ctx, [[16, 126], [120, 42], [224, 126]]);
          ctx.fill();
          ctx.fillStyle = PAL.snow;
          D.poly(ctx, [[16, 126], [120, 42], [224, 126], [202, 134], [120, 66], [38, 134]]);
          ctx.fill();
          ctx.fillStyle = "#ffe596";
          D.rr(ctx, 64, 152, 42, 42, 4);
          ctx.fill();
          D.rr(ctx, 134, 152, 42, 42, 4);
          ctx.fill();
          ctx.strokeStyle = PAL.wood;
          ctx.lineWidth = 3;
          ctx.strokeRect(64, 152, 42, 42);
          ctx.strokeRect(134, 152, 42, 42);
        },
        foil(ctx) {
          ctx.fillRect(64, 152, 42, 42);
          ctx.fillRect(134, 152, 42, 42);
        }
      });
      cottage.position.set(s * 0.25, 0.2, -0.04);
      wg.add(cottage);
    } else {
      const chimney = se({
        w: 2.2,
        h: 2.7,
        res: 2,
        thick: 0.035,
        edge: "#ffffff",
        draw(ctx) {
          ctx.fillStyle = "#94352c";
          D.rr(ctx, 36, 48, 148, 218, 6);
          ctx.fill();
          ctx.fillStyle = "#2b1614";
          D.rr(ctx, 64, 174, 92, 90, 12);
          ctx.fill();
          ctx.fillStyle = PAL.wood;
          D.rr(ctx, 20, 96, 180, 22, 5);
          ctx.fill();
          ctx.fillStyle = PAL.snow;
          D.rr(ctx, 24, 34, 172, 22, 10);
          ctx.fill();
          for (const [sx, col] of [[68, PAL.crimson], [116, PAL.pine], [156, PAL.crimson]]) {
            ctx.fillStyle = col;
            D.rr(ctx, sx - 12, 118, 22, 42, 6);
            ctx.fill();
            D.ell(ctx, sx + 4, 156, 16, 10);
            ctx.fill();
            ctx.fillStyle = PAL.snow;
            D.rr(ctx, sx - 14, 114, 26, 11, 4);
            ctx.fill();
          }
        },
        foil(ctx) {
          ctx.fillRect(20, 96, 180, 4);
        }
      });
      chimney.position.set(s * 0.25, 0.2, -0.04);
      wg.add(chimney);

      const hearthFire = se({
        w: 0.72,
        h: 0.82,
        res: 3,
        thick: 0.02,
        anchor: "bottom",
        face: 0,
        mat: glowMat(0xff9b3a, 3.2),
        edge: glowMat(0xff6b20, 3.2),
        cast: false,
        draw(ctx) {
          ctx.fillStyle = "#000";
          ctx.beginPath();
          ctx.moveTo(36, 6);
          ctx.bezierCurveTo(64, 40, 62, 76, 36, 80);
          ctx.bezierCurveTo(10, 76, 8, 40, 36, 6);
          ctx.fill();
        }
      });
      hearthFire.position.set(s * 0.25, 0.22, 0.01);
      wg.add(hearthFire);
      parts.hearthFire = hearthFire;
    }
    wg.userData = { s, x0: s * 3.3, x1: s * 6, a: 0.4 + (s > 0 ? 0.05 : 0), b: 0.74 };
    wings.push(wg);
  }

  // Layer 0.45: Distant snow hills & hanging foil snowflakes
  const st = (x, y) => ({ x, y, w: 0.22 });
  const l045 = eng.layer(0.45, { struts: [st(-4.4, 2.2), st(4.4, 2.2)] });
  l045.add(row({ w: 9.9, h: 3.4, color: "#7ba7c4", seed: 7, dip: 0.52, kind: "peak" }));

  const flakes = [];
  for (const [x, y, r, z] of [[-3.7, 4.4, 0.28, 0.14], [3.75, 4.1, 0.24, 0.16], [-2.5, 5.1, 0.18, 0.12]]) {
    const fg = new THREE.Group();
    fg.position.set(x, 6.2, z);
    l045.add(fg);
    hang(fg, 0, y - 6.2 + r * 0.8, 0, 0);
    const fl = se({
      w: r * 2.2,
      h: r * 2.2,
      res: 3,
      thick: 0.025,
      anchor: "center",
      face: 0,
      mat: foilMat(0xeaf6ff, 0.18),
      edge: "gilt",
      draw(ctx, cw, ch) {
        ctx.fillStyle = "#000";
        D.star(ctx, cw / 2, ch / 2, r * 100, r * 36, 6);
        ctx.fill();
      }
    });
    fl.position.set(0, y - 6.2, -0.01);
    fg.add(fl);
    flakes.push(fg);
  }

  // Hanging gold holiday bells & pine boughs on backdrop corners
  for (const s of [-1, 1]) {
    const bellGrp = new THREE.Group();
    bellGrp.position.set(s * 2.95, 6.2, 0.16);
    l045.add(bellGrp);
    hang(bellGrp, 0, -1.05, 0, 0);
    const bell = se({
      w: 0.72,
      h: 0.85,
      res: 3.4,
      thick: 0.03,
      anchor: "center",
      edge: "gilt",
      draw(ctx) {
        oe(ctx, Ye([[22, 62], [28, 26], [44, 26], [50, 62], [58, 72], [14, 72]], 0.2), PAL.gold, { box: [12, 22, 48, 54] });
        ctx.fillStyle = PAL.crimson;
        D.ell(ctx, 26, 22, 11, 7, -0.35);
        ctx.fill();
        D.ell(ctx, 46, 22, 11, 7, 0.35);
        ctx.fill();
        ctx.fillStyle = "#d99b38";
        D.ell(ctx, 36, 75, 7);
        ctx.fill();
      },
      foil(ctx) {
        ctx.fillRect(20, 60, 32, 8);
      }
    });
    bell.position.set(0, -1.25, 0);
    bellGrp.add(bell);
    flakes.push(bellGrp);
  }

  // Flying Santa sleigh & reindeer silhouetted across aurora sky (clickable)
  const skySleigh = se({
    w: 2.35,
    h: 0.9,
    res: 2.8,
    thick: 0.025,
    anchor: "center",
    face: 0,
    mat: foilMat(0xffe6a8, 0.22),
    edge: "gilt",
    draw(ctx) {
      ctx.fillStyle = "#000";
      D.blob(ctx, [[16, 48], [34, 28], [52, 40], [82, 38], [94, 30], [88, 56], [24, 58]], true, 0.25);
      ctx.fill();
      D.ell(ctx, 48, 25, 9, 10);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#000";
      ctx.beginPath();
      ctx.moveTo(12, 66);
      ctx.quadraticCurveTo(54, 72, 98, 60);
      ctx.moveTo(86, 44);
      ctx.lineTo(148, 42);
      ctx.stroke();
      for (const [rx, ry] of [[156, 42], [198, 36]]) {
        D.blob(ctx, [[rx - 14, ry + 6], [rx + 6, ry + 2], [rx + 14, ry - 12], [rx + 22, ry - 10], [rx + 12, ry + 4], [rx + 16, ry + 16], [rx - 10, ry + 16]], true, 0.3);
        ctx.fill();
      }
    }
  });
  skySleigh.position.set(-1.4, 5.42, 0.08);
  l045.add(skySleigh);

  // Layer 0.95: Pine forest
  const l095 = eng.layer(0.95, { struts: [st(-4.4, 1.4), st(4.4, 1.4)] });
  l095.add(row({ w: 9.7, h: 2.7, color: PAL.pineD, seed: 22, dip: 0.48, kind: "pine" }));
  const snowHill = row({ w: 9.6, h: 1.5, color: PAL.snow, seed: 11, dip: 0.44, kind: "hill" });
  snowHill.position.z = 0.14;
  l095.add(snowHill);

  // Layer 1.5: 3-Tier Glossy-Snow Christmas Tree + Glitter Star + Gifts
  const l15 = eng.layer(1.5, { struts: [st(-0.6, 1.3), st(0.6, 1.3)] });
  const treeGrp = new THREE.Group();
  l15.add(treeGrp);

  const trunk = se({
    w: 0.9,
    h: 1,
    res: 2,
    thick: 0.06,
    face: PAL.wood,
    edge: "#e8c9a0",
    draw(ctx) {
      ctx.fillStyle = "#000";
      D.rr(ctx, 18, 0, 54, 100, 6);
      ctx.fill();
    }
  });
  treeGrp.add(trunk);

  const addBough = (w, h, y, z, col, seed) => {
    const b = se({
      w,
      h,
      res: 2,
      thick: 0.055,
      edge: "#dff2e6",
      bump: 0.03,
      draw(ctx, cw, ch) {
        ctx.beginPath();
        ctx.moveTo(cw * 0.5, 4);
        ctx.bezierCurveTo(cw * 0.72, ch * 0.4, cw * 0.96, ch * 0.72, cw - 6, ch - 8);
        for (let i = 4; i > 0; i--) {
          const ax = (cw * i) / 4;
          const bx = ax - cw / 4;
          ctx.quadraticCurveTo((ax + bx) / 2, ch + 12, bx + (i === 1 ? 6 : 0), ch - 8);
        }
        ctx.bezierCurveTo(cw * 0.04, ch * 0.72, cw * 0.28, ch * 0.4, cw * 0.5, 4);
        ctx.closePath();
        ctx.fillStyle = col;
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = PAL.snow;
        const r = rng(seed);
        for (let i = 0; i < 6; i++) {
          D.ell(ctx, cw * (0.16 + i * 0.14), ch * (0.45 + (i % 2) * 0.24) + r() * 8, 22, 12);
          ctx.fill();
        }
        ctx.restore();
      },
      gloss(ctx, cw, ch) {
        const r = rng(seed);
        for (let i = 0; i < 6; i++) {
          D.ell(ctx, cw * (0.16 + i * 0.14), ch * (0.45 + (i % 2) * 0.24) + r() * 8, 22, 12);
          ctx.fill();
        }
      },
      foil(ctx, cw, ch) {
        ctx.lineWidth = 3;
        for (let i = 0; i < 3; i++) {
          const cy = ch * (0.35 + i * 0.25);
          ctx.beginPath();
          ctx.moveTo(cw * (0.36 - i * 0.1), cy);
          ctx.quadraticCurveTo(cw * 0.5, cy + 28, cw * (0.64 + i * 0.1), cy);
          ctx.stroke();
        }
      }
    });
    b.position.set(0, y, z);
    treeGrp.add(b);
  };
  addBough(4.2, 2.1, 0.7, 0.04, PAL.pineD, 3);
  addBough(3.2, 1.9, 1.9, 0.11, PAL.pine, 7);
  addBough(2.2, 1.6, 3.05, 0.18, PAL.pineL, 11);

  for (let i = 0; i < 12; i++) {
    const rowIdx = i % 3;
    const x = ((i % 4) - 1.5) * (0.72 - rowIdx * 0.16);
    const y = 1.2 + rowIdx * 1.12 + (i % 2) * 0.18;
    const b = sphere(0.08, bulbs[i % 3]);
    b.position.set(x, y, 0.14 + rowIdx * 0.06);
    treeGrp.add(b);
    parts.bulbs.push(b);
  }

  const treeStar = se({
    w: 1.05,
    h: 1.05,
    res: 3,
    thick: 0.04,
    anchor: "center",
    face: 0,
    mat: glitterMat(0xffe9b4),
    edge: "gilt",
    draw(ctx, cw, ch) {
      ctx.fillStyle = "#000";
      D.star(ctx, cw / 2, ch / 2, 48, 21);
      ctx.fill();
    }
  });
  treeStar.position.set(0, 4.78, 0.26);
  treeGrp.add(treeStar);

  const treeBanner = ribbon({
    text: copy.banner,
    w: 5.2,
    fill: PAL.cream,
    dark: "#d9c39a",
    ink: PAL.crimson,
    font: `600 13.5px ${FONT.sans}`,
    sp: 1.3
  });
  treeBanner.position.set(0, 1.35, 0.25);
  treeGrp.add(treeBanner);

  // Glossy crimson & gold 3D baubles on boughs + wrapped presents & toy drum around tree base
  const baubleCols = [0xc92b36, 0xf3d27c, 0x2f8f83];
  for (let i = 0; i < 6; i++) {
    const bx = (i % 2 ? 1 : -1) * (0.45 + (i % 3) * 0.34);
    const by = 1.65 + Math.floor(i / 2) * 0.92;
    const bau = sphere(0.11, foilMat(baubleCols[i % 3], 0.18));
    bau.position.set(bx, by, 0.24 + Math.floor(i / 2) * 0.04);
    treeGrp.add(bau);
  }

  const baseGiftsL = se({
    w: 1.3,
    h: 1.0,
    res: 3,
    thick: 0.045,
    edge: "#fff9ea",
    draw(ctx) {
      oe(ctx, An(8, 36, 66, 60, 6), PAL.crimson, { box: [8, 36, 66, 60] });
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(35, 36, 12, 60);
      ctx.fillRect(8, 60, 66, 10);
      oe(ctx, An(64, 54, 56, 42, 6), PAL.pineL, { box: [64, 54, 56, 42] });
      ctx.fillStyle = PAL.crimson;
      ctx.fillRect(87, 54, 10, 42);
    },
    foil(ctx) {
      ctx.fillRect(35, 36, 12, 60);
    }
  });
  baseGiftsL.position.set(-1.12, 0, 0.24);
  treeGrp.add(baseGiftsL);

  const toyDrumR = se({
    w: 1.25,
    h: 0.95,
    res: 3,
    thick: 0.045,
    edge: "#fff9ea",
    draw(ctx) {
      oe(ctx, An(10, 26, 64, 62, 8), PAL.crimson, { box: [10, 26, 64, 62] });
      ctx.fillStyle = PAL.cream;
      D.ell(ctx, 42, 28, 32, 10);
      ctx.fill();
      ctx.strokeStyle = PAL.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(14, 34);
      ctx.lineTo(28, 84);
      ctx.lineTo(42, 34);
      ctx.lineTo(56, 84);
      ctx.lineTo(70, 34);
      ctx.stroke();
      oe(ctx, An(66, 48, 48, 40, 5), PAL.gold, { box: [66, 48, 48, 40] });
      ctx.fillStyle = PAL.crimson;
      ctx.fillRect(85, 48, 10, 40);
    }
  });
  toyDrumR.position.set(1.12, 0, 0.24);
  treeGrp.add(toyDrumR);

  // Layer 2: Santa bear, candy fox, snowman penguin
  const l2 = eng.layer(2, { struts: [st(-3.3, 0.6), st(3.2, 0.6)] });
  const bear = castPiece(
    { sp: "bear", fur: "#8b5a3a", belly: "#ecd6b4", arms: "hold", vest: PAL.crimson, bw: 1.15, bh: 1.04, face: "happy", extra: santaHatExtra },
    1.04
  );
  bear.position.set(-3.15, 0, 0);
  l2.add(bear);
  parts.actors.push(bear);

  const bearGift = se({
    w: 0.9,
    h: 0.8,
    res: 3.4,
    thick: 0.04,
    anchor: "center",
    edge: "#ffffff",
    draw(ctx) {
      oe(ctx, An(10, 18, 70, 56, 6), PAL.pine, { box: [10, 18, 70, 56] });
      ctx.fillStyle = PAL.gold;
      ctx.fillRect(39, 18, 12, 56);
      ctx.fillRect(10, 40, 70, 10);
      D.ell(ctx, 35, 13, 12, 7, -0.35);
      ctx.fill();
      D.ell(ctx, 55, 13, 12, 7, 0.35);
      ctx.fill();
    },
    foil(ctx) {
      ctx.fillRect(39, 18, 12, 56);
      ctx.fillRect(10, 40, 70, 10);
    }
  });
  bearGift.position.set(0, 0.72, 0.12);
  bear.add(bearGift);

  const fox = castPiece({ sp: "fox", fur: "#e2772c", belly: "#fbf0dc", arms: "wave", scarf: PAL.pine, bw: 1.02, face: "wow" }, 0.96);
  fox.position.set(2.95, 0, 0);
  l2.add(fox);
  parts.actors.push(fox);

  const cane = se({
    w: 0.5,
    h: 1,
    res: 4,
    thick: 0.03,
    edge: "#ffffff",
    draw(ctx) {
      ctx.lineCap = "round";
      ctx.lineWidth = 14;
      ctx.strokeStyle = "#fffaf0";
      ctx.beginPath();
      ctx.moveTo(28, 92);
      ctx.lineTo(28, 30);
      ctx.arc(19, 30, 9, 0, Math.PI, true);
      ctx.stroke();
      ctx.strokeStyle = PAL.crimson;
      ctx.lineWidth = 6;
      ctx.setLineDash([7, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  });
  cane.position.set(0.68, 0.86, 0.08);
  fox.add(cane);

  const penguin = castPiece({ sp: "penguin", fur: "#2a2f45", belly: "#ffffff", arms: "wave", scarf: PAL.crimson, bw: 1.12, bh: 0.88 }, 0.76);
  penguin.position.set(1.6, 0, 0.04);
  l2.add(penguin);
  parts.actors.push(penguin);

  const snowman = se({ w: 1.2, h: 1.6, res: 3, thick: 0.045, edge: "#ffffff", draw: drawSnowman });
  snowman.position.set(4.15, 0, 0.05);
  l2.add(snowman);

  // Layer 2.32: Gingerbread man (clickable) & cocoa mug stand
  const l232 = eng.layer(2.32, {});
  const ginger = se({ w: 1.4, h: 1.6, res: 3, thick: 0.045, edge: "#fff6e6", draw: drawGingerbread });
  ginger.position.set(-1.75, 0, 0.04);
  ginger.scale.setScalar(0.88);
  l232.add(ginger);

  const cocoaSign = se({
    w: 1.5,
    h: 1.2,
    res: 3,
    thick: 0.035,
    edge: "#fff9ea",
    draw(ctx) {
      ctx.fillStyle = PAL.wood;
      D.rr(ctx, 71, 44, 8, 76, 3);
      ctx.fill();
      D.rr(ctx, 4, 4, 142, 48, 8);
      ctx.fillStyle = PAL.cream;
      ctx.fill();
      ctx.strokeStyle = PAL.crimson;
      ctx.lineWidth = 2.5;
      D.rr(ctx, 9, 9, 132, 38, 5);
      ctx.stroke();
      ctx.fillStyle = PAL.crimson;
      fitFont(ctx, copy.sign, 20, FONT.fat, 2, 118);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      Ht(ctx, copy.sign, 75, 29, 2);
    }
  });
  cocoaSign.position.set(-4.15, 0, 0.04);
  l232.add(cocoaSign);

  const cocoaMug = se({
    w: 0.72,
    h: 0.85,
    res: 3.4,
    thick: 0.035,
    edge: "#fffaf0",
    draw(ctx) {
      ctx.strokeStyle = "rgba(255,250,240,.8)";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      for (const sx of [26, 38]) {
        ctx.beginPath();
        ctx.moveTo(sx, 34);
        ctx.quadraticCurveTo(sx - 6, 22, sx + 4, 10);
        ctx.stroke();
      }
      ctx.strokeStyle = PAL.crimson;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(54, 58, 10, -1.3, 1.3);
      ctx.stroke();
      oe(ctx, An(14, 38, 40, 44, 6), PAL.crimson, { box: [14, 38, 40, 44] });
      ctx.fillStyle = "#fffaf0";
      D.ell(ctx, 28, 38, 7, 5);
      ctx.fill();
      D.ell(ctx, 40, 38, 7, 5);
      ctx.fill();
    }
  });
  cocoaMug.position.set(-3.45, 0, 0.14);
  l232.add(cocoaMug);

  const l252 = eng.layer(2.52, {});
  l252.add(
    se({
      w: 9.8,
      h: 0.28,
      res: 2,
      thick: 0.03,
      face: PAL.snow,
      edge: "#ffffff",
      draw(ctx) {
        ctx.fillStyle = "#000";
        const r = rng(14);
        let x = 0;
        ctx.fillRect(0, 14, 980, 14);
        while (x < 980) {
          const w = 44 + r() * 68;
          D.ell(ctx, x + w / 2, 16, w / 2, 7 + r() * 8);
          ctx.fill();
          x += w * 0.8;
        }
      }
    })
  );

  let gingerT = -9;
  eng.addClick(ginger, (s) => {
    gingerT = s.t;
  }, (s) => s.p > 0.9);
  eng.addClick(treeGrp, () => eng.celebrate(), (s) => s.p > 0.9);
  eng.addClick(skySleigh, () => eng.celebrate(), (s) => s.p > 0.9);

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
    flakes.forEach((f, i) => {
      f.rotation.z = Math.sin(t * (1 + i * 0.2) + i) * 0.06 * m;
      f.children[1].rotation.y = Math.sin(t * 0.7 + i * 2) * 0.18 * m;
    });
    skySleigh.position.x = Math.sin(t * 0.28 * m) * 2.1;
    skySleigh.position.y = 5.42 + Math.sin(t * 0.9 * m) * 0.12;
    if (parts.hearthFire) {
      const hf = 1 + Math.sin(t * 10.5 * m) * 0.09;
      parts.hearthFire.scale.set(2 - hf, hf, 1);
    }
    treeStar.rotation.z =
      Math.sin(t * 0.7) * 0.08 * m + (eng.celebrateT !== undefined ? Math.max(0, 1 - (st.t - eng.celebrateT) / 2.2) * 6.5 : 0);
    parts.actors.forEach((a, i) => {
      a.userData.head.rotation.z = Math.sin(t * (1.1 + i * 0.17) + i * 2) * 0.05 * m;
    });
    const gt = st.t - gingerT;
    ginger.position.y = gt > 0 && gt < 0.7 ? Math.sin((gt / 0.7) * Math.PI) * 0.45 : 0;
    ginger.rotation.z = gt > 0 && gt < 0.7 ? Math.sin(gt * 18) * 0.12 : 0;

    const fast = eng.celebrateT !== undefined && st.t - eng.celebrateT < 2.6;
    const spd = fast ? 14 : 2.6;
    if (eng._bulbs) {
      eng._bulbs.forEach((b, i) => {
        const k = st.reduced ? 1 : 0.5 + 0.5 * Math.sin(t * spd - i * 2.094);
        b.color.copy(b.userData.base).multiplyScalar(0.5 + 0.8 * k * k);
      });
    }
  };
}

export const christmasTheme = {
  id: "christmas",
  label: "Christmas",
  blurb: "Winter Eve: a glowing snow-globe stage",
  title: DEFAULT_COPY.title,
  copy: DEFAULT_COPY,
  editableFields: [
    { key: "cover1", label: "Cover Top Line", max: 18 },
    { key: "cover2", label: "Cover Main Title", max: 20 },
    { key: "coverTop", label: "Globe Plaque", max: 24 },
    { key: "tag1", label: "Tag Line 1", max: 24 },
    { key: "tag2", label: "Tag Line 2", max: 24 },
    { key: "head1", label: "Stage Line 1", max: 14 },
    { key: "head2", label: "Stage Line 2", max: 18 },
    { key: "banner", label: "Stage Banner", max: 52 },
    { key: "sheetTitle", label: "Sheet Heading", max: 28 },
    { key: "sheetSub", label: "Sheet Subtitle", max: 56 }
  ],
  bg: 0x0c1718,
  table: "walnut",
  tableTint: 0xd8c8bc,
  stock: 0x16362d,
  stockEdge: 0x2b594c,
  sheetEdge: "gilt",
  strut: 0xd9e6df,
  fonts: ['400 20px "Abril Fatface"', '600 20px "Josefin Sans"', 'italic 500 20px "Playfair Display"'],
  keyColor: 0xffe8d2,
  keyIntensity: 3.1,
  envIntensity: 0.44,
  bloom: 0.9,
  vignette: 0.38,
  innerLight: 0xffaa58,
  innerLightK: 1.1,
  innerLightPos: [0, 1.4, -1.2],
  aoIntensity: 2.6,
  aoTint: 0x091814,
  dust: 0xffffff,
  fog: [18, 62],
  confetti: {
    mode: "snowfall",
    cols: [0xffffff, 0xe8f5ff, 0xd6ecfa, 0xf7fbff],
    shape: "snowflake",
    shapeColor: 0xf7fbff,
    glitter: 0xeaf6ff
  },
  ui: {
    encore: "Snowfall",
    sample: "Merry Christmas",
    vars: {
      gold: "#f3d27c",
      cta1: "#e6535d",
      cta2: "#b3202f",
      ctaInk: "#fffaf0",
      panel: "#16362d",
      panel2: "#214e41",
      line: "#497d6c",
      pill: "rgba(22,54,45,.92)",
      muted: "#cde2da",
      display: '"Abril Fatface",Georgia,serif',
      load1: "#28684d",
      load2: "#0c1718"
    }
  },
  extents: { top: 9.3, side: 7.4, sideY: 5.2 },
  env: {
    ambient: 0x0f1a1c,
    list: [
      { pos: [0, 42, 0.5], size: [16, 10], color: 0xfff2dc, k: 3.4 },
      { pos: [3, 30, -15], size: [12, 7], color: 0xffeccd, k: 5.2 },
      { pos: [-9, 24, -19], size: [5, 4], color: 0xffffff, k: 16 },
      { pos: [-14, 22, -16], size: [24, 11], color: 0xfff1dc, k: 3.8 },
      { pos: [16, 18, -10], size: [9, 14], color: 0xb8dcff, k: 2.4 },
      { pos: [0, 30, 6], size: [16, 16], color: 0xfff6ea, k: 1 },
      { pos: [-9, -11, 27], size: [6, 4], color: 0xffe0b0, k: 20 },
      { pos: [5, -14, 26], size: [4, 3], color: 0xfffaf0, k: 32 },
      { pos: [15, -9, 23], size: [4, 5], color: 0xffd6a4, k: 14 },
      { pos: [0, -19, 22], size: [14, 1.6], color: 0xffffff, k: 24 },
      { pos: [-3, -5, 32], size: [3, 2], color: 0xffffff, k: 22 },
      { pos: [0, 5, 36], size: [34, 5], color: 0xeaf4f8, k: 0.7 }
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
        fitFont(ctx, copy.flap1, 64, FONT.fat, 5, 860);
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
        ctx.fillStyle = PAL.spruce;
        ctx.fillRect(0, 0, 500, 440);
        ctx.fillStyle = "#1f473b";
        for (let r = 0; r < 6; r++) {
          for (let c = 0; c < 6; c++) {
            const x = c * 100 + (r % 2 ? 50 : 0);
            const y = r * 80 + 20;
            D.star(ctx, x, y, 22, 9, 6);
            ctx.fill();
          }
        }
      },
      foil(ctx) {
        ctx.lineWidth = 5;
        ctx.strokeRect(18, 18, 464, 404);
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 5; c++) {
            D.star(ctx, c * 100 + 50, r * 90 + 40, 10, 4, 6);
            ctx.fill();
          }
        }
      }
    }).material[0];
    return { flap, door };
  },
  printSheet(ctx, scale, maskCtx, copy = DEFAULT_COPY) {
    sheetPrint(ctx, scale, maskCtx, {
      title: copy.sheetTitle,
      sub: copy.sheetSub,
      font: FONT.fat,
      line: PAL.pineD,
      titleInk: PAL.crimson,
      accent: PAL.pine,
      ink: "#233630",
      px: 54,
      sp: 6,
      mark(c, x, y, r) {
        D.star(c, x, y, r, r * 0.4, 6);
        c.fill();
      }
    });
  },
  build(eng, opts = {}) {
    const copy = { ...DEFAULT_COPY, ...(opts.copyOverrides || {}) };
    const bulbs = createChaseBulbs(0xffcf7a, 5);
    eng._bulbs = bulbs;
    buildCover(eng, copy, bulbs);
    buildInside(eng, copy, bulbs);
    const sh = eng.sheet;
    christmasTheme.printSheet(sh.base.getContext("2d"), sh.W / 2000, sh.maskBase.getContext("2d"), copy);
    sh.commit();
  },
  tick(t, st, eng) {
    if (eng.tickTheme) eng.tickTheme(t, st);
  },
  celebrate(st, eng) {
    eng.celebrateT = st.t;
  }
};
