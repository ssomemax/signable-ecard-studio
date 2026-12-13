import * as THREE from "three";
import { D, rng, cut, glowMat, hasCJK, withCjkFont } from "./paper.js";

export const qi = {
  stock: 0x171d42,
  stockEdge: 0x2e3a78,
  stockCss: "#171d42",
  ink: "#1a1d3a",
  navy: "#1d2550",
  royal: "#2c3a7c",
  redD: "#5e0f1c",
  red: "#a51c2c",
  redL: "#cf3a44",
  cream: "#f6ead0",
  white: "#fbf5e6",
  gold: "#d9a441",
  teal: "#1f7a74",
  mint: "#9fd6c2",
  pink: "#f2a3b3",
  coral: "#ef6f5e"
};

export const Pi = {
  deco: 'Limelight, "Abril Fatface", Georgia, serif',
  fat: '"Abril Fatface", Georgia, serif',
  sans: '"Josefin Sans", "Trebuchet MS", sans-serif',
  serif: '"Playfair Display", Georgia, serif'
};

export const se = (opts) => cut({ res: 2, thick: 0.03, edge: 0xf6efe0, ...opts });

export function createChaseBulbs(color = 0xffc477, mult = 5.2) {
  return [0, 1, 2].map(() => {
    const m = glowMat(0xffd9a0, 1);
    m.userData.base = new THREE.Color(color).multiplyScalar(mult);
    return m;
  });
}

export const it = (x, y, rx, ry = rx, rot = 0) => (ctx) => D.ell(ctx, x, y, rx, ry, rot);
export const Ye = (pts, tension = 0.5) => (ctx) => D.blob(ctx, pts, true, tension);
export const An = (x, y, w, h, r) => (ctx) => D.rr(ctx, x, y, w, h, r);

export function Ht(ctx, text, x, y, sp = 0) {
  const chars = [...text];
  const gap = hasCJK(text) ? sp * 0.3 : sp;
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, chars.length - 1);
  const align = ctx.textAlign;
  let cx = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
  ctx.textAlign = "left";
  chars.forEach((c, i) => {
    ctx.fillText(c, cx, y);
    cx += widths[i] + gap;
  });
  ctx.textAlign = align;
  return total;
}

export function strokeAndFillText(ctx, text, x, y, sp = 0, px = 48) {
  const chars = [...text];
  const cjk = hasCJK(text);
  const gap = cjk ? sp * 0.3 : sp;
  const widths = chars.map((c) => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, chars.length - 1);
  const align = ctx.textAlign;
  let cx = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
  ctx.textAlign = "left";
  if (cjk) {
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(4, px * 0.18);
    ctx.strokeStyle = ctx.fillStyle;
    let sx = cx;
    chars.forEach((c, i) => {
      ctx.strokeText(c, sx, y);
      sx += widths[i] + gap;
    });
    ctx.restore();
  }
  chars.forEach((c, i) => {
    ctx.fillText(c, cx, y);
    cx += widths[i] + gap;
  });
  ctx.textAlign = align;
  return total;
}

export function f0(ctx, x0, x1, y0, y1, count, base, dark, light, seed = 1) {
  const r = rng(seed);
  ctx.fillStyle = base;
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  const step = (x1 - x0) / count;
  let x = x0;
  while (x < x1) {
    const w = step * (0.7 + r() * 0.6);
    ctx.fillStyle = dark;
    ctx.fillRect(x, y0, w * 0.2, y1 - y0);
    ctx.fillStyle = light;
    ctx.fillRect(x + w * 0.5, y0, w * 0.16, y1 - y0);
    x += w;
  }
}

export function nu(ctx, x0, x1, y0, y1, step, ratio, skew, seed = 0) {
  const r = rng(seed);
  for (let x = x0; x < x1; x += step) {
    const w = step * ratio * (0.85 + r() * 0.3);
    const ox = (r() - 0.5) * step * 0.14;
    const dx1 = (r() - 0.5) * 5;
    const dx2 = (r() - 0.5) * 5;
    const px = x + ox + skew * step;
    ctx.beginPath();
    ctx.moveTo(px, y0);
    ctx.lineTo(px + w, y0);
    ctx.lineTo(px + w + dx1, y1);
    ctx.lineTo(px + dx2, y1);
    ctx.closePath();
    ctx.fill();
  }
}

export function jl(ctx, x0, y0, x1, y1, sag, fringes = 14, len = 13) {
  ctx.save();
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.bezierCurveTo(x0 + (x1 - x0) * 0.2, y0 + sag, x1 - (x1 - x0) * 0.2, y1 + sag, x1, y1);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= fringes; i++) {
    const t = i / fringes;
    const u = 1 - t;
    const fx = u * u * u * x0 + 3 * u * u * t * (x0 + (x1 - x0) * 0.2) + 3 * u * t * t * (x1 - (x1 - x0) * 0.2) + t * t * t * x1;
    const fy = u * u * u * y0 + 3 * u * u * t * (y0 + sag) + 3 * u * t * t * (y1 + sag) + t * t * t * y1;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx, fy + len);
    ctx.stroke();
  }
  ctx.restore();
}

export function or(ctx, x, y, w, h, count, seed = 1) {
  const r = rng(seed);
  for (let i = 0; i < count; i++) {
    const px = x + r() * w;
    const py = y + r() * h;
    const s = 2 + r() * 6;
    if (r() < 0.45) {
      D.ell(ctx, px, py, 1 + r() * 1.6);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(px, py - s);
      ctx.quadraticCurveTo(px, py, px + s, py);
      ctx.quadraticCurveTo(px, py, px, py + s);
      ctx.quadraticCurveTo(px, py, px - s, py);
      ctx.quadraticCurveTo(px, py, px, py - s);
      ctx.fill();
    }
  }
}

export function oe(ctx, shapeFn, color, opts = {}) {
  shapeFn(ctx);
  ctx.fillStyle = color;
  ctx.fill();
  if (opts.flat) return;
  const box = opts.box || [0, 0, 300, 340];
  ctx.save();
  shapeFn(ctx);
  ctx.clip();
  const g = ctx.createLinearGradient(box[0], box[1], box[0] + box[2], box[1] + box[3]);
  g.addColorStop(0, `rgba(255,250,235,${(opts.hi ?? 0.2) * 0.3})`);
  g.addColorStop(0.45, "rgba(255,255,255,0)");
  g.addColorStop(1, `rgba(20,5,40,${(opts.lo ?? 0.3) * 0.35})`);
  ctx.fillStyle = g;
  ctx.fillRect(box[0] - 5, box[1] - 5, box[2] + 10, box[3] + 10);
  ctx.restore();
  if (opts.line) {
    shapeFn(ctx);
    ctx.strokeStyle = opts.line;
    ctx.lineWidth = opts.lw ?? 1.6;
    ctx.stroke();
  }
}

export function Yn(ctx, x, y, r = 5, glint = [0.25, -0.3]) {
  ctx.fillStyle = "#16121c";
  D.ell(ctx, x, y, r, r * 1.08);
  ctx.fill();
  ctx.fillStyle = "#fff";
  D.ell(ctx, x + r * glint[0] + r * 0.15, y + r * glint[1], r * 0.36);
  ctx.fill();
}

export function Mn(ctx, x, y, r) {
  ctx.fillStyle = D.rg(ctx, x, y, 0, r, ["rgba(240,110,120,.5)", "rgba(240,110,120,0)"]);
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}

export function Ot(ctx, pts, color, lw, closed = false) {
  D.blob(ctx, pts, closed, 0.5);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.stroke();
}

export function iu(ctx, x, y, w, h, fill, _dark, _light, r = 9) {
  D.rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function ba(ctx, x, y, w, fill, seed, amp = 16, base = 9) {
  const r = rng(seed);
  const segs = Math.round(w / 15);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x, y - 3);
  ctx.lineTo(x + w, y - 3);
  ctx.lineTo(x + w, y + base);
  for (let i = segs; i > 0; i--) {
    const x1 = x + (w * i) / segs;
    const x0 = x + (w * (i - 1)) / segs;
    const d = base + (r() < 0.55 ? amp * (0.4 + r() * 0.9) : 3);
    ctx.bezierCurveTo(x1 - 1, y + d, x0 + 1, y + d, x0, y + base);
  }
  ctx.closePath();
  ctx.fill();
}

export const ds = {
  flame(ctx, x, y, h) {
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.bezierCurveTo(x + h * 0.42, y - h * 0.45, x + h * 0.34, y, x, y);
    ctx.bezierCurveTo(x - h * 0.34, y, x - h * 0.42, y - h * 0.45, x, y - h);
    ctx.fill();
  },
  cakeSmall(ctx) {
    ctx.fillStyle = "#d9b25a";
    D.ell(ctx, 115, 280, 52, 8);
    ctx.fill();
    ctx.fillRect(107, 244, 16, 36);
    D.rr(ctx, 15, 236, 200, 11, 5);
    ctx.fill();
    iu(ctx, 35, 168, 160, 70, "#f2a3b3", "#c96f86", "#fbd0d8");
    ctx.fillStyle = "rgba(255,255,255,.75)";
    for (let i = 0; i < 9; i++) {
      D.ell(ctx, 48 + i * 17, 212 + (i % 2) * 9, 3.2);
      ctx.fill();
    }
    iu(ctx, 56, 108, 118, 64, "#9fd6c2", "#5fa790", "#d2f0e4");
    ctx.fillStyle = "rgba(31,122,116,.42)";
    for (let i = 0; i < 9; i++) ctx.fillRect(63 + i * 12.6, 124, 4, 46);
    iu(ctx, 79, 58, 72, 54, "#fbf0d9", "#d9c39a", "#ffffff");
    ctx.fillStyle = "#cf3a44";
    for (let i = 0; i < 4; i++) {
      D.star(ctx, 91 + i * 16, 92, 4.6);
      ctx.fill();
    }
    ba(ctx, 35, 168, 160, "#fff8ea", 4);
    ba(ctx, 56, 108, 118, "#f6ead0", 6, 13);
    ba(ctx, 79, 58, 72, "#f4a6b6", 9, 12);
    D.rr(ctx, 109, 36, 12, 26, 3);
    ctx.fillStyle = "#fbf5e6";
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = "#cf3a44";
    ctx.lineWidth = 3.4;
    for (let i = -2; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(104, 36 + i * 8);
      ctx.lineTo(126, 28 + i * 8);
      ctx.stroke();
    }
    ctx.restore();
    for (const [x, y] of [
      [90, 54],
      [140, 54]
    ]) {
      ctx.fillStyle = D.rg(ctx, x - 2, y - 2, 1, 8, ["#ff8a8a", "#b3202f"]);
      D.ell(ctx, x, y, 6.5);
      ctx.fill();
    }
  },
  cakeSmallFoil(ctx) {
    D.ell(ctx, 115, 280, 52, 8);
    ctx.fill();
    ctx.fillRect(107, 244, 16, 36);
    D.rr(ctx, 15, 236, 200, 11, 5);
    ctx.fill();
    for (let i = 0; i < 12; i++) {
      D.ell(ctx, 62 + i * 9.6, 172, 2.4);
      ctx.fill();
    }
  },
  cakeSmallGloss(ctx) {
    ba(ctx, 35, 168, 160, "#000", 4);
    ba(ctx, 56, 108, 118, "#000", 6, 13);
    ba(ctx, 79, 58, 72, "#000", 9, 12);
    for (const [x, y] of [
      [90, 54],
      [140, 54]
    ]) {
      D.ell(ctx, x, y, 6.5);
      ctx.fill();
    }
  },
  tier: iu,
  drip: ba
};

// Birthday bespoke character drawers
export function drawMouseActor(ctx, pose = "match", part = "all") {
  const fur = "#c3bdd2";
  const dark = "#8f89a8";
  const belly = "#f3ebdf";
  const pink = "#f0a0b0";
  const box = [20, 10, 90, 140];
  if (part === "all" || part === "body") {
    Ot(ctx, [[86, 136], [100, 140], [106, 130], [113, 136]], pink, 3.6);
    oe(ctx, it(54, 145, 11, 5), pink, { box });
    oe(ctx, it(79, 145, 11, 5), pink, { box });
    oe(ctx, Ye([[66, 76], [88, 94], [93, 122], [82, 142], [50, 142], [39, 122], [44, 94]]), fur, { box });
    oe(ctx, it(66, 119, 15, 19), belly, { box, lo: 0.12 });
    oe(ctx, Ye([[48, 92], [66, 100], [84, 92], [88, 118], [66, 126], [44, 118]], 0.3), "#a51c2c", { box });
    ctx.fillStyle = "#f3d27c";
    for (const y of [106, 115]) {
      D.ell(ctx, 66, y, 2);
      ctx.fill();
    }
    Ot(ctx, [[84, 98], [96, 110], [88, 122]], dark, 8);
    if (pose === "match") {
      ctx.strokeStyle = "#e8d2a0";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(34, 62);
      ctx.lineTo(13.5, 24);
      ctx.stroke();
      ctx.fillStyle = "#b3202f";
      D.ell(ctx, 12.5, 22, 3.6, 4.6, -0.5);
      ctx.fill();
      Ot(ctx, [[50, 96], [38, 82], [33, 62]], fur, 9);
      oe(ctx, it(33, 60, 6.5), pink, { box });
    } else {
      Ot(ctx, [[50, 96], [34, 86], [30, 70]], fur, 9);
      oe(ctx, it(30, 68, 6.5), pink, { box });
      Ot(ctx, [[84, 98], [98, 86], [102, 70]], fur, 9);
      oe(ctx, it(102, 68, 6.5), pink, { box });
    }
    ctx.fillStyle = "#1a1d3a";
    D.poly(ctx, [[66, 88], [54, 82], [54, 94]]);
    ctx.fill();
    D.poly(ctx, [[66, 88], [78, 82], [78, 94]]);
    ctx.fill();
    D.ell(ctx, 66, 88, 3);
    ctx.fill();
  }
  if (part === "all" || part === "head") {
    ctx.save();
    if (pose === "match") {
      ctx.translate(66, 62);
      ctx.rotate(-0.14);
      ctx.translate(-66, -62);
    }
    oe(ctx, it(43, 36, 17), fur, { box });
    oe(ctx, it(89, 36, 17), fur, { box });
    oe(ctx, it(43, 36, 10), pink, { box });
    oe(ctx, it(89, 36, 10), pink, { box });
    oe(ctx, it(66, 58, 27, 23.5), fur, { box });
    oe(ctx, it(66, 67, 11, 8), belly, { box });
    oe(ctx, it(66, 62.5, 3.8, 3), "#e2718a", { box });
    Yn(ctx, 54.5, 54, 4.2);
    Yn(ctx, 77.5, 54, 4.2);
    Mn(ctx, 47, 64, 8);
    Mn(ctx, 85, 64, 8);
    Ot(ctx, [[60, 69], [66, 73], [72, 69]], "rgba(40,30,60,.8)", 1.5);
    ctx.strokeStyle = "rgba(40,30,60,.5)";
    ctx.lineWidth = 1;
    for (const s of [-1, 1]) {
      for (const dy of [-3, 3]) {
        ctx.beginPath();
        ctx.moveTo(66 + s * 13, 66);
        ctx.lineTo(66 + s * 30, 66 + dy);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

export function drawBearRingmaster(ctx, part) {
  const fur = "#8b5a3a";
  const snout = "#d8b089";
  const dark = "#5f3a23";
  const red = "#b3202f";
  const redD = "#6d1320";
  const box = [40, 0, 200, 345];
  if (part === "tails") {
    oe(ctx, Ye([[96, 236], [164, 236], [182, 300], [150, 312], [130, 286], [110, 312], [78, 300]], 0.35), redD, { box });
  }
  if (part === "body") {
    for (const x of [100, 160]) {
      oe(ctx, An(x - 19, 262, 38, 50, 14), "#f3ead6", { box, lo: 0.2 });
      oe(
        ctx,
        Ye(
          [
            [x - 20, 300],
            [x + 20, 300],
            [x + 22, 330],
            [x + (x < 130 ? -34 : 34) * 0.9, 334],
            [x + (x < 130 ? -36 : 36), 340],
            [x - (x < 130 ? -20 : 20), 340]
          ],
          0.3
        ),
        "#1b1a24",
        { box, hi: 0.35 }
      );
      ctx.fillStyle = "#f3d27c";
      ctx.fillRect(x - 20, 300, 40, 4);
    }
    oe(
      ctx,
      Ye([[130, 142], [176, 150], [196, 190], [194, 246], [172, 276], [130, 282], [88, 276], [66, 246], [64, 190], [84, 150]], 0.5),
      red,
      { box }
    );
    oe(ctx, Ye([[130, 150], [152, 160], [150, 250], [130, 268], [110, 250], [108, 160]], 0.3), "#fbf5e6", { box, lo: 0.12 });
    oe(ctx, Ye([[111, 206], [130, 212], [149, 206], [150, 250], [130, 266], [110, 250]], 0.3), "#1d2550", { box, lo: 0.25 });
    oe(ctx, Ye([[108, 152], [122, 176], [112, 236], [92, 196]], 0.3), redD, { box });
    oe(ctx, Ye([[152, 152], [138, 176], [148, 236], [168, 196]], 0.3), redD, { box });
    Ot(ctx, [[78, 166], [50, 204], [74, 240]], red, 30);
    Ot(ctx, [[78, 166], [50, 204], [74, 240]], "rgba(60,0,10,.25)", 3);
    oe(ctx, it(78, 242, 15, 13), fur, { box });
    ctx.fillStyle = "#f3d27c";
    ctx.save();
    ctx.translate(66, 232);
    ctx.rotate(0.6);
    ctx.fillRect(-13, -4, 26, 7);
    ctx.restore();
    for (const y of [222, 236, 250]) {
      D.ell(ctx, 130, y, 3.2);
      ctx.fill();
    }
    oe(ctx, Ye([[58, 150], [96, 142], [100, 160], [62, 172]], 0.4), "#f3d27c", { box });
    ctx.fillStyle = "#1a1d3a";
    D.poly(ctx, [[130, 156], [108, 144], [108, 168]]);
    ctx.fill();
    D.poly(ctx, [[130, 156], [152, 144], [152, 168]]);
    ctx.fill();
    D.ell(ctx, 130, 156, 5.5);
    ctx.fill();
  }
  if (part === "bodyFoil") {
    ctx.fillRect(80, 300, 40, 4);
    ctx.fillRect(140, 300, 40, 4);
    D.blob(ctx, [[58, 150], [96, 142], [100, 160], [62, 172]], true, 0.4);
    ctx.fill();
    for (const y of [222, 236, 250]) {
      D.ell(ctx, 130, y, 3.2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(66, 232);
    ctx.rotate(0.6);
    ctx.fillRect(-13, -4, 26, 7);
    ctx.restore();
  }
  if (part === "head") {
    oe(ctx, it(86, 66, 19), fur, { box });
    oe(ctx, it(174, 66, 19), fur, { box });
    oe(ctx, it(86, 67, 10.5), snout, { box, lo: 0.15 });
    oe(ctx, it(174, 67, 10.5), snout, { box, lo: 0.15 });
    oe(ctx, Ye([[130, 52], [172, 66], [184, 104], [168, 140], [130, 152], [92, 140], [76, 104], [88, 66]], 0.5), fur, { box });
    oe(ctx, it(130, 122, 31, 23), snout, { box, lo: 0.14 });
    oe(ctx, it(130, 109, 12.5, 9), "#2a1a18", { box, hi: 0.4 });
    ctx.strokeStyle = "#2a1a18";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(130, 118);
    ctx.lineTo(130, 126);
    ctx.stroke();
    Ot(ctx, [[114, 127], [122, 135], [130, 127], [138, 135], [146, 127]], "#2a1a18", 2.2);
    oe(ctx, Ye([[130, 121], [144, 116], [160, 122], [170, 114], [166, 128], [150, 132], [136, 127]], 0.5), dark, { box, speck: 0 });
    oe(ctx, Ye([[130, 121], [116, 116], [100, 122], [90, 114], [94, 128], [110, 132], [124, 127]], 0.5), dark, { box, speck: 0 });
    Yn(ctx, 110, 96, 6.2);
    Yn(ctx, 150, 96, 6.2);
    Ot(ctx, [[100, 83], [110, 79], [119, 83]], dark, 3);
    Ot(ctx, [[141, 83], [150, 79], [160, 83]], dark, 3);
    Mn(ctx, 96, 114, 13);
    Mn(ctx, 164, 114, 13);
  }
  if (part === "hat") {
    ctx.save();
    ctx.translate(130, 62);
    ctx.rotate(-0.1);
    ctx.translate(-130, -62);
    oe(ctx, Ye([[98, 6], [162, 6], [160, 62], [100, 62]], 0.12), "#1c1b26", { box: [90, 0, 80, 70], hi: 0.4 });
    oe(ctx, An(99, 44, 62, 14, 2), red, { box: [90, 30, 80, 40] });
    oe(ctx, it(130, 62, 54, 9.5), "#1c1b26", { box: [70, 50, 120, 24], hi: 0.45 });
    ctx.fillStyle = "#f3d27c";
    D.star(ctx, 130, 51, 6.5);
    ctx.fill();
    ctx.restore();
  }
  if (part === "hatFoil") {
    ctx.save();
    ctx.translate(130, 62);
    ctx.rotate(-0.1);
    ctx.translate(-130, -62);
    D.star(ctx, 130, 51, 6.5);
    ctx.fill();
    ctx.fillRect(99, 43, 62, 1.6);
    ctx.fillRect(99, 57, 62, 1.6);
    ctx.restore();
  }
}

export function drawBearCane(ctx, foilOnly) {
  if (foilOnly) {
    D.ell(ctx, 131, 14, 6);
    ctx.fill();
    ctx.save();
    ctx.translate(78, 92);
    ctx.rotate(-0.98);
    ctx.fillRect(-16, -4, 32, 7);
    ctx.restore();
    return;
  }
  ctx.strokeStyle = "#1c1b26";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(86, 96);
  ctx.lineTo(130, 16);
  ctx.stroke();
  ctx.fillStyle = "#f3d27c";
  D.ell(ctx, 131, 14, 6);
  ctx.fill();
  Ot(ctx, [[26, 164], [50, 132], [84, 92]], "#b3202f", 30);
  Ot(ctx, [[32, 170], [58, 140], [90, 102]], "rgba(60,0,10,.28)", 4);
  ctx.save();
  ctx.translate(78, 92);
  ctx.rotate(-0.98);
  ctx.fillStyle = "#f3d27c";
  ctx.fillRect(-16, -4, 32, 7);
  ctx.restore();
  oe(ctx, it(90, 84, 15, 13.5), "#8b5a3a", { box: [70, 66, 40, 36] });
}

export function drawFoxJuggler(ctx, part) {
  const fur = "#e2772c";
  const cream = "#fbf0dc";
  const teal = "#1f7a74";
  const box = [30, 20, 200, 300];
  if (part === "tail") {
    oe(ctx, Ye([[150, 214], [196, 196], [236, 150], [240, 104], [214, 120], [196, 158], [164, 186]], 0.5), fur, { box });
    oe(ctx, Ye([[240, 104], [236, 146], [218, 150], [214, 120]], 0.5), cream, { box, lo: 0.1 });
  }
  if (part === "body") {
    ctx.strokeStyle = "#1c1b26";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(130, 268);
    ctx.lineTo(130, 206);
    ctx.stroke();
    ctx.strokeStyle = "#f3d27c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(130, 262);
    ctx.lineTo(130, 210);
    ctx.stroke();
    oe(ctx, An(104, 196, 52, 13, 6), "#1c1b26", { box: [100, 190, 60, 24], hi: 0.4 });
    Ot(ctx, [[118, 196], [100, 228], [112, 262]], fur, 17);
    Ot(ctx, [[142, 196], [162, 222], [150, 252]], fur, 17);
    oe(ctx, it(110, 266, 15, 8), "#3a2a26", { box });
    oe(ctx, it(152, 256, 15, 8), "#3a2a26", { box });
    oe(ctx, Ye([[130, 118], [160, 130], [166, 176], [152, 204], [108, 204], [94, 176], [100, 130]], 0.5), fur, { box });
    oe(ctx, Ye([[130, 132], [146, 140], [150, 196], [110, 196], [114, 140]], 0.4), cream, { box, lo: 0.12 });
    oe(ctx, Ye([[100, 132], [122, 150], [118, 204], [100, 200], [94, 172]], 0.35), teal, { box });
    oe(ctx, Ye([[160, 132], [138, 150], [142, 204], [160, 200], [166, 172]], 0.35), teal, { box });
    ctx.fillStyle = "#f3d27c";
    for (const y of [164, 180]) {
      D.ell(ctx, 119, y, 2.6);
      ctx.fill();
    }
    Ot(ctx, [[102, 140], [72, 136], [56, 104]], fur, 16);
    Ot(ctx, [[158, 140], [188, 136], [204, 104]], fur, 16);
    oe(ctx, it(55, 100, 10.5), "#3a2a26", { box });
    oe(ctx, it(205, 100, 10.5), "#3a2a26", { box });
    ctx.fillStyle = "#fbf5e6";
    for (let o = -3; o <= 3; o++) {
      D.ell(ctx, 130 + o * 9.5, 128 + Math.abs(o) * 1.4, 7.5, 6);
      ctx.fill();
    }
  }
  if (part === "head") {
    oe(ctx, Ye([[92, 78], [84, 28], [118, 54]], 0.2), fur, { box });
    oe(ctx, Ye([[168, 78], [176, 28], [142, 54]], 0.2), fur, { box });
    oe(ctx, Ye([[94, 62], [89, 38], [106, 54]], 0.2), "#3a2a26", { box, speck: 0 });
    oe(ctx, Ye([[166, 62], [171, 38], [154, 54]], 0.2), "#3a2a26", { box, speck: 0 });
    oe(ctx, Ye([[130, 46], [164, 62], [184, 92], [158, 108], [130, 126], [102, 108], [76, 92], [96, 62]], 0.45), fur, { box });
    oe(ctx, Ye([[76, 92], [104, 90], [122, 104], [130, 126], [102, 110]], 0.4), cream, { box, lo: 0.1 });
    oe(ctx, Ye([[184, 92], [156, 90], [138, 104], [130, 126], [158, 110]], 0.4), cream, { box, lo: 0.1 });
    oe(ctx, it(130, 121, 7.5, 6), "#221a1c", { box, hi: 0.5 });
    Ot(ctx, [[104, 84], [112, 77], [120, 84]], "#221a1c", 3.2);
    Ot(ctx, [[140, 84], [148, 77], [156, 84]], "#221a1c", 3.2);
    Mn(ctx, 98, 98, 10);
    Mn(ctx, 162, 98, 10);
    oe(ctx, Ye([[112, 54], [134, 2], [152, 50]], 0.1), "#2c3a7c", { box: [108, 0, 48, 56] });
    ctx.save();
    D.blob(ctx, [[112, 54], [134, 2], [152, 50]], true, 0.1);
    ctx.clip();
    ctx.strokeStyle = "#f3d27c";
    ctx.lineWidth = 4;
    for (let o = 0; o < 5; o++) {
      ctx.beginPath();
      ctx.moveTo(100, 50 - o * 12);
      ctx.lineTo(160, 38 - o * 12);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = "#f3d27c";
    D.ell(ctx, 134, 4, 5.5);
    ctx.fill();
  }
  if (part === "headFoil") {
    ctx.save();
    D.blob(ctx, [[112, 54], [134, 2], [152, 50]], true, 0.1);
    ctx.clip();
    ctx.lineWidth = 4;
    for (let o = 0; o < 5; o++) {
      ctx.beginPath();
      ctx.moveTo(100, 50 - o * 12);
      ctx.lineTo(160, 38 - o * 12);
      ctx.stroke();
    }
    ctx.restore();
    D.ell(ctx, 134, 4, 5.5);
    ctx.fill();
  }
}

export function drawUnicycleWheel(ctx) {
  ctx.strokeStyle = "#1c1b26";
  ctx.lineWidth = 9;
  D.ell(ctx, 55, 55, 48);
  ctx.stroke();
  ctx.strokeStyle = "#d9d2c4";
  ctx.lineWidth = 2.4;
  D.ell(ctx, 55, 55, 41.5);
  ctx.stroke();
  ctx.strokeStyle = "#8f89a8";
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 8;
    ctx.beginPath();
    ctx.moveTo(55 - Math.cos(a) * 44, 55 - Math.sin(a) * 44);
    ctx.lineTo(55 + Math.cos(a) * 44, 55 + Math.sin(a) * 44);
    ctx.stroke();
  }
  ctx.fillStyle = "#d9b25a";
  D.ell(ctx, 55, 55, 8);
  ctx.fill();
}

export function drawCupcake(ctx, idx) {
  const frost = ["#f2a3b3", "#9fd6c2", "#f6ead0"][idx % 3];
  oe(ctx, Ye([[8, 26], [36, 26], [31, 48], [13, 48]], 0.1), ["#2c3a7c", "#b3202f", "#1f7a74"][idx % 3], { box: [6, 24, 32, 26] });
  ctx.strokeStyle = "rgba(255,255,255,.35)";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(12 + i * 5, 28);
    ctx.lineTo(14 + i * 4, 47);
    ctx.stroke();
  }
  oe(ctx, Ye([[22, 6], [34, 14], [40, 24], [34, 30], [10, 30], [4, 24], [10, 14]], 0.5), frost, { box: [2, 4, 40, 28], lo: 0.2 });
  ctx.fillStyle = D.rg(ctx, 21, 4, 1, 6, ["#ff9a9a", "#b3202f"]);
  D.ell(ctx, 22, 5.5, 4.6);
  ctx.fill();
}

export function drawCrescentMoon(ctx) {
  ctx.beginPath();
  ctx.arc(82, 85, 76, 0, 6.2832);
  ctx.fillStyle = D.lg(ctx, 0, 0, 160, 170, ["#fff3c4", "#f1d27a", "#d9a441"]);
  ctx.fill();
  ctx.save();
  ctx.clip();
  D.speckle(ctx, 0, 0, 160, 170, 120, "rgba(255,255,255,.2)", 0.5, 1.6, 5);
  ctx.fillStyle = "rgba(180,120,30,.18)";
  for (const [x, y, r] of [[30, 60, 9], [24, 100, 6], [44, 130, 8], [50, 34, 5]]) {
    D.ell(ctx, x, y, r);
    ctx.fill();
  }
  ctx.restore();
  Ot(ctx, [[34, 72], [40, 76], [46, 72]], "#8a5a22", 2.2);
  Ot(ctx, [[32, 100], [40, 108], [50, 106]], "#8a5a22", 2.2);
  Mn(ctx, 28, 90, 8);
  ctx.globalCompositeOperation = "destination-out";
  ctx.fillStyle = "#000";
  ctx.beginPath();
  ctx.arc(128, 78, 70, 0, 6.2832);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
}

export function drawMoonRabbit(ctx) {
  const fur = "#fbf5e6";
  const dark = "#d8cdb8";
  const box = [10, 0, 70, 130];
  oe(ctx, Ye([[30, 46], [24, 8], [36, 4], [42, 44]], 0.4), fur, { box });
  oe(ctx, Ye([[50, 44], [58, 4], [70, 10], [60, 48]], 0.4), fur, { box });
  oe(ctx, Ye([[31, 40], [28, 14], [35, 12], [38, 40]], 0.4), "#f2a3b3", { box, lo: 0.1 });
  oe(ctx, Ye([[53, 40], [59, 12], [66, 16], [58, 42]], 0.4), "#f2a3b3", { box, lo: 0.1 });
  oe(ctx, Ye([[46, 62], [66, 72], [70, 96], [58, 106], [34, 106], [22, 96], [26, 72]], 0.5), fur, { box, lo: 0.22 });
  oe(ctx, it(34, 110, 9, 14, 0.15), fur, { box, lo: 0.25 });
  oe(ctx, it(58, 110, 9, 14, -0.15), fur, { box, lo: 0.25 });
  oe(ctx, it(34, 121, 9, 6), dark, { box });
  oe(ctx, it(58, 121, 9, 6), dark, { box });
  oe(ctx, it(45, 52, 21, 18), fur, { box, lo: 0.2 });
  Yn(ctx, 37, 50, 3.4);
  Yn(ctx, 53, 50, 3.4);
  ctx.fillStyle = "#e2718a";
  D.poly(ctx, [[42, 57], [48, 57], [45, 61]]);
  ctx.fill();
  Ot(ctx, [[41, 64], [45, 62], [49, 64]], "#8a6a5a", 1.3);
  Mn(ctx, 31, 58, 6);
  Mn(ctx, 59, 58, 6);
  oe(ctx, Ye([[28, 68], [46, 74], [64, 68], [64, 76], [46, 82], [28, 76]], 0.4), "#b3202f", { box });
  oe(ctx, Ye([[56, 76], [66, 78], [68, 96], [58, 94]], 0.3), "#b3202f", { box });
  Ot(ctx, [[28, 84], [22, 92], [30, 98]], fur, 7);
}

export function drawBoxOwl(ctx) {
  const fur = "#6a4a6e";
  const belly = "#c9a98f";
  const box = [10, 0, 130, 150];
  oe(ctx, Ye([[75, 20], [120, 40], [132, 100], [118, 150], [32, 150], [18, 100], [30, 40]], 0.5), fur, { box });
  oe(ctx, Ye([[34, 44], [28, 8], [58, 30]], 0.3), fur, { box });
  oe(ctx, Ye([[116, 44], [122, 8], [92, 30]], 0.3), fur, { box });
  oe(ctx, Ye([[75, 96], [104, 110], [104, 150], [46, 150], [46, 110]], 0.5), belly, { box, lo: 0.15 });
  ctx.fillStyle = "rgba(106,74,110,.5)";
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4 - (r % 2); c++) {
      ctx.beginPath();
      ctx.arc(56 + c * 13 + (r % 2) * 6.5, 116 + r * 12, 5, 0, Math.PI);
      ctx.fill();
    }
  }
  oe(ctx, it(52, 68, 25), "#f6ead0", { box, lo: 0.12 });
  oe(ctx, it(98, 68, 25), "#f6ead0", { box, lo: 0.12 });
  Yn(ctx, 54, 69, 10.5, [-0.2, -0.3]);
  Yn(ctx, 96, 69, 10.5, [-0.2, -0.3]);
  oe(ctx, Ye([[75, 78], [84, 90], [75, 102], [66, 90]], 0.3), "#e0a23c", { box, lo: 0.2 });
  oe(ctx, Ye([[118, 100], [140, 96], [144, 128], [124, 150], [108, 150]], 0.5), "#573a5c", { box });
}

export function drawBoxOwlFoil(ctx) {
  ctx.lineWidth = 4.5;
  D.ell(ctx, 52, 68, 27);
  ctx.stroke();
  D.ell(ctx, 98, 68, 27);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(70, 60);
  ctx.quadraticCurveTo(75, 54, 80, 60);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(122, 80);
  ctx.lineTo(136, 112);
  ctx.stroke();
}

export function drawBoxPigeons(ctx) {
  const bird = (cx, sx, col, rot) => {
    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(sx, 1);
    ctx.rotate(rot);
    oe(ctx, Ye([[0, 62], [34, 78], [42, 120], [30, 150], [-30, 150], [-40, 118], [-30, 78]], 0.5), col, { box: [-45, 20, 90, 130] });
    oe(ctx, it(0, 46, 24, 23), col, { box: [-26, 20, 52, 52] });
    ctx.save();
    D.blob(ctx, [[-22, 62], [0, 70], [22, 62], [26, 84], [0, 92], [-26, 84]], true, 0.5);
    ctx.clip();
    ctx.fillStyle = D.lg(ctx, -26, 0, 26, 0, ["#4fae9c", "#8b6fc0", "#4fae9c"]);
    ctx.globalAlpha = 0.8;
    ctx.fillRect(-30, 58, 60, 40);
    ctx.restore();
    oe(ctx, Ye([[20, 42], [42, 50], [20, 56]], 0.2), "#f0b24a", { box: [18, 40, 26, 18] });
    ctx.fillStyle = "#fbf5e6";
    D.ell(ctx, 9, 41, 7.5);
    ctx.fill();
    ctx.fillStyle = "#e06a3c";
    D.ell(ctx, 10, 41, 5.4);
    ctx.fill();
    ctx.fillStyle = "#16121c";
    D.ell(ctx, 11, 41, 2.9);
    ctx.fill();
    ctx.fillStyle = "#fff";
    D.ell(ctx, 12, 39.6, 1);
    ctx.fill();
    ctx.restore();
  };
  bird(58, 1, "#8fa3bf", -0.08);
  bird(134, -1, "#b5a8c9", -0.1);
  ctx.save();
  ctx.translate(96, 112);
  ctx.rotate(-0.06);
  oe(ctx, An(-27, -24, 54, 46, 4), "#fbf5e6", { box: [-27, -24, 54, 46], lo: 0.12 });
  ctx.fillStyle = "#b3202f";
  ctx.font = `34px ${Pi.fat}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("10", 0, 1);
  ctx.restore();
}
