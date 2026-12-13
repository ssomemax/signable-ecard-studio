import * as THREE from "three";
import { D, rng, tint, paperMat, hasCJK, withCjkFont } from "./paper.js";
import { se, oe, it, Ye, Ot, Yn, Mn, Ht, strokeAndFillText } from "./artHelpers.js";

export const sag = (p0, p1, amount, steps = 7) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    return [
      p0[0] + (p1[0] - p0[0]) * t,
      p0[1] + (p1[1] - p0[1]) * t - amount * 4 * t * (1 - t),
      (p0[2] || 0) + ((p1[2] || 0) - (p0[2] || 0)) * t
    ];
  });

export function critter(ctx, opts = {}) {
  const sp = opts.sp || "bear";
  const fur = opts.fur || "#8b5a3a";
  const belly = opts.belly || "#ecd6b4";
  const dark = opts.dark || "#3a2a26";
  const pink = "#f2a3b3";
  const part = opts.part || "all";
  const arms = opts.arms || "down";
  const box = [8, 0, 144, 240];
  const paw = opts.paw || (sp === "penguin" || sp === "goose" || sp === "chick" || sp === "stork" ? fur : dark);

  if (part !== "head") {
    if (sp === "fox") {
      oe(ctx, Ye([[104, 196], [140, 186], [154, 148], [146, 118], [130, 142], [118, 172]]), fur, { box });
      oe(ctx, Ye([[146, 118], [152, 146], [138, 150], [132, 136]]), "#fbf0dc", { box });
    }
    if (sp === "squirrel") {
      oe(ctx, Ye([[104, 204], [142, 196], [156, 150], [144, 108], [118, 104], [112, 126], [130, 134], [128, 164], [110, 184]]), fur, { box });
    }
    if (sp === "cat") Ot(ctx, [[110, 204], [136, 200], [142, 172], [132, 158]], fur, 9);
    if (sp === "mouse") Ot(ctx, [[108, 212], [128, 216], [136, 204], [146, 210]], pink, 4);
    if (sp === "rabbit") oe(ctx, it(114, 198, 11), "#ffffff", { box });

    const footCol = sp === "penguin" || sp === "goose" || sp === "chick" || sp === "stork" ? "#f0a23a" : dark;
    if (sp === "stork") {
      ctx.strokeStyle = footCol;
      ctx.lineWidth = 5;
      for (const x of [68, 92]) {
        ctx.beginPath();
        ctx.moveTo(x, 196);
        ctx.lineTo(x, 228);
        ctx.stroke();
      }
    }
    oe(ctx, it(62, 226, 17, 8), footCol, { box });
    oe(ctx, it(98, 226, 17, 8), footCol, { box });

    const dy = sp === "stork" ? -22 : 0;
    oe(ctx, Ye([[80, 112], [112, 126], [121, 172], [108, 216 + dy], [52, 216 + dy], [39, 172], [48, 126]]), fur, { box });
    if (sp === "hedgehog") {
      ctx.fillStyle = dark;
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (1.05 + i * 0.11);
        const cx = 80 + Math.cos(a) * 44;
        const cy = 168 + Math.sin(a) * 56;
        D.poly(ctx, [[cx - 9, cy + 8], [cx + Math.cos(a) * 16, cy + Math.sin(a) * 16], [cx + 9, cy + 8]]);
        ctx.fill();
      }
    }
    oe(ctx, it(80, 174 + dy / 2, sp === "penguin" ? 31 : 25, sp === "penguin" ? 38 : 31 + dy / 2), belly, { box, lo: 0.12 });

    if (opts.vest) {
      oe(ctx, Ye([[50, 126], [74, 146], [70, 206], [50, 200], [41, 172]], 0.35), opts.vest, { box });
      oe(ctx, Ye([[110, 126], [86, 146], [90, 206], [110, 200], [119, 172]], 0.35), opts.vest, { box });
      ctx.fillStyle = "#ffe3a0";
      for (const y of [166, 184]) {
        D.ell(ctx, 72, y, 3);
        ctx.fill();
      }
    }

    const drawArm = (pts) => {
      Ot(ctx, pts, fur, 18);
      const end = pts[pts.length - 1];
      oe(ctx, it(end[0], end[1], 10.5), paw, { box: [end[0] - 11, end[1] - 11, 22, 22] });
    };
    const leftPts = {
      down: [[52, 132], [36, 158], [42, 184]],
      up: [[52, 132], [28, 110], [22, 80]],
      hold: [[52, 134], [46, 160], [66, 170]],
      hip: [[52, 132], [30, 152], [46, 174]],
      wave: [[52, 132], [36, 158], [42, 184]]
    }[arms];
    const rightPts = {
      down: [[108, 132], [124, 158], [118, 184]],
      up: [[108, 132], [132, 110], [138, 80]],
      hold: [[108, 134], [114, 160], [94, 170]],
      hip: [[108, 132], [130, 152], [114, 174]],
      wave: [[108, 132], [134, 112], [142, 78]]
    }[arms];
    drawArm(leftPts);
    drawArm(rightPts);

    if (opts.scarf) {
      oe(ctx, Ye([[50, 116], [80, 128], [110, 116], [112, 130], [80, 142], [48, 130]], 0.4), opts.scarf, { box });
      oe(ctx, Ye([[98, 132], [112, 134], [116, 166], [102, 164]], 0.3), opts.scarf, { box });
    }
  }

  if (part !== "body") {
    const triEar = (x, y, w, h, col, tilt = 0) =>
      oe(ctx, Ye([[x - w / 2, y], [x + tilt, y - h], [x + w / 2, y]], 0.15), col, { box });

    if (sp === "bear" || sp === "hedgehog" || sp === "squirrel") {
      const r = sp === "bear" ? 16 : 11;
      for (const s of [-1, 1]) {
        oe(ctx, it(80 + s * 32, 56, r), fur, { box });
        oe(ctx, it(80 + s * 32, 57, r * 0.55), sp === "bear" ? belly : pink, { box });
      }
    }
    if (sp === "squirrel") for (const s of [-1, 1]) triEar(80 + s * 32, 50, 10, 14, fur);
    if (sp === "mouse") {
      for (const s of [-1, 1]) {
        oe(ctx, it(80 + s * 36, 60, 22), fur, { box });
        oe(ctx, it(80 + s * 36, 60, 13), pink, { box });
      }
    }
    if (sp === "rabbit") {
      for (const s of [-1, 1]) {
        oe(ctx, Ye([[80 + s * 10, 60], [80 + s * 14, 2], [80 + s * 30, 4], [80 + s * 30, 62]], 0.5), fur, { box });
        oe(ctx, Ye([[80 + s * 15, 56], [80 + s * 18, 14], [80 + s * 26, 16], [80 + s * 26, 56]], 0.5), pink, { box });
      }
    }
    if (sp === "cat" || sp === "fox") {
      for (const s of [-1, 1]) {
        triEar(80 + s * 26, 66, 30, 36, fur, s * 6);
        triEar(80 + s * 26, 64, 16, 22, sp === "fox" ? dark : pink, s * 5);
      }
    }
    if (sp === "dog") for (const s of [-1, 1]) oe(ctx, it(80 + s * 38, 82, 12, 26, s * 0.25), dark, { box });
    if (sp === "goat") {
      for (const s of [-1, 1]) {
        Ot(ctx, [[80 + s * 14, 56], [80 + s * 26, 30], [80 + s * 44, 28]], "#e9dcc0", 9);
        oe(ctx, it(80 + s * 42, 78, 16, 8, s * -0.3), fur, { box });
      }
    }
    if (sp === "owl") for (const s of [-1, 1]) triEar(80 + s * 26, 62, 22, 26, fur, s * 8);
    if (sp === "yeti") {
      ctx.fillStyle = fur;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.283;
        D.ell(ctx, 80 + Math.cos(a) * 36, 86 + Math.sin(a) * 33, 12);
        ctx.fill();
      }
    }
    if (sp === "chick") Ot(ctx, [[76, 52], [80, 38], [86, 50]], fur, 5);

    oe(ctx, it(80, 86, sp === "mouse" ? 34 : 38, sp === "rabbit" ? 33 : 35), fur, { box });

    if (sp === "hedgehog") {
      ctx.fillStyle = dark;
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (1.08 + i * 0.105);
        const cx = 80 + Math.cos(a) * 34;
        const cy = 86 + Math.sin(a) * 31;
        D.poly(ctx, [[cx - 8, cy + 6], [cx + Math.cos(a) * 15, cy + Math.sin(a) * 15], [cx + 8, cy + 6]]);
        ctx.fill();
      }
      oe(ctx, it(80, 90, 30, 27), belly, { box, lo: 0.1 });
    }
    if (sp === "penguin") {
      oe(ctx, Ye([[80, 74], [96, 62], [110, 80], [104, 108], [80, 116], [56, 108], [50, 80], [64, 62]], 0.5), "#ffffff", { box, lo: 0.08 });
    }
    if (sp === "fox") {
      for (const s of [-1, 1]) {
        oe(ctx, Ye([[80 + s * 38, 88], [80 + s * 14, 88], [80 + s * 2, 104], [80, 120], [80 + s * 22, 112]], 0.4), "#fbf0dc", { box, lo: 0.08 });
      }
    }
    if (sp === "yeti") oe(ctx, it(80, 90, 26, 24), "#a8c4dc", { box, lo: 0.1 });
    if (sp === "owl") for (const s of [-1, 1]) oe(ctx, it(80 + s * 15, 84, 16), belly, { box, lo: 0.08 });

    if (["bear", "dog", "cat", "mouse", "rabbit", "squirrel", "goat"].includes(sp)) {
      oe(ctx, it(80, 100, sp === "goat" ? 17 : 15, sp === "goat" ? 14 : 11), sp === "goat" ? "#f3e7d2" : belly, { box, lo: 0.08 });
    }
    if (sp === "goat") oe(ctx, Ye([[72, 114], [88, 114], [80, 136]], 0.3), "#f3e7d2", { box });

    const ey = 83;
    const ex = 15;
    if (opts.face === "happy") {
      for (const s of [-1, 1]) Ot(ctx, [[80 + s * ex - 6, ey + 2], [80 + s * ex, ey - 4], [80 + s * ex + 6, ey + 2]], "#221a1c", 3);
    } else {
      for (const s of [-1, 1]) Yn(ctx, 80 + s * ex, ey, opts.face === "wow" ? 6.4 : sp === "owl" ? 7 : 5.2);
    }

    if (sp === "penguin" || sp === "chick" || sp === "owl") {
      oe(ctx, Ye([[72, 94], [88, 94], [80, 106]], 0.2), "#f0a23a", { box, lo: 0.1 });
    } else if (sp === "goose") {
      oe(ctx, Ye([[65, 94], [80, 88], [95, 94], [90, 106], [70, 106]], 0.5), "#f0a23a", { box, lo: 0.1 });
    } else if (sp === "stork") {
      oe(ctx, Ye([[72, 92], [88, 92], [82, 148], [78, 148]], 0.1), "#e8792e", { box, lo: 0.1 });
    } else {
      const ny = sp === "fox" ? 112 : 95;
      oe(
        ctx,
        it(80, ny, sp === "bear" || sp === "dog" ? 7 : 4.6, sp === "bear" || sp === "dog" ? 5 : 3.6),
        sp === "rabbit" || sp === "mouse" ? "#e2718a" : "#2a1a18",
        { box, hi: 0.5 }
      );
      if (sp !== "fox") {
        if (opts.face === "wow") oe(ctx, it(80, ny + 11, 4, 5), "#2a1a18", { box });
        else Ot(ctx, [[73, ny + 8], [80, ny + 12], [87, ny + 8]], "#2a1a18", 1.9);
      }
      if (sp === "cat" || sp === "mouse" || sp === "rabbit") {
        ctx.strokeStyle = "rgba(40,30,40,.45)";
        ctx.lineWidth = 1;
        for (const s of [-1, 1]) {
          for (const dy of [-3, 3]) {
            ctx.beginPath();
            ctx.moveTo(80 + s * 14, ny + 4);
            ctx.lineTo(80 + s * 34, ny + 4 + dy);
            ctx.stroke();
          }
        }
      }
      if (sp === "squirrel" || sp === "rabbit") {
        ctx.fillStyle = "#fff";
        ctx.fillRect(80 - 3.5, ny + 9, 7, 6);
      }
    }
    Mn(ctx, 55, 98, 9);
    Mn(ctx, 105, 98, 9);
  }
}

export function castPiece(opts, scale = 1) {
  const root = new THREE.Group();
  const thick = opts.thick ?? 0.045;
  const bw = opts.bw ?? 1;
  const bh = opts.bh ?? 1;
  const hs = opts.hs ?? 1;
  const body = se({
    w: 1.6,
    h: 2.4,
    res: opts.res ?? 2.2,
    thick,
    edge: "#fff6e6",
    draw: (ctx) => {
      critter(ctx, { ...opts, part: "body" });
      if (opts.extra) opts.extra(ctx, "body");
    }
  });
  const head = se({
    w: 1.6,
    h: 2.4,
    res: opts.res ?? 2.2,
    thick,
    edge: "#fff6e6",
    draw: (ctx) => {
      critter(ctx, { ...opts, part: "head" });
      if (opts.extra) opts.extra(ctx, "head");
    },
    foil: opts.foil
  });
  body.scale.set(bw, bh, 1);
  body.position.set(0, -0.08 * bh, 0);
  head.position.set(0, -0.08 - 1.2, thick + 0.05);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.2 + (bh - 1) * 1.12, 0);
  headPivot.scale.set(hs, hs, 1);
  headPivot.add(head);
  root.add(body, headPivot);
  root.scale.setScalar(scale);
  root.userData.head = headPivot;
  root.userData.body = body;
  return root;
}

export function rope(parent, pts, color = 0x8a6a48, radius = 0.012, segs = 20) {
  const geo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2] || 0))),
    segs,
    radius,
    5,
    false
  );
  geo.setAttribute("guv", new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
  const mesh = new THREE.Mesh(geo, paperMat({ color }));
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

export function puffFrame({ w = 10, h = 7, cx, cy, rx, ry, puff = 50, n = 16, seed = 1, face, thick = 0.05, res = 1.25, edge, out = 0.3 }) {
  return se({
    w,
    h,
    anchor: "center",
    res,
    thick,
    face,
    edge: edge ?? tint(face, 0.5),
    draw(ctx, cw, ch) {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = "destination-out";
      D.ell(ctx, cx, cy, rx, ry);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
      const r = rng(seed);
      for (let i = 0; i < n; i++) {
        const a = ((i + r() * 0.4) / n) * 6.2832;
        const rad = puff * (0.8 + r() * 0.5);
        D.ell(ctx, cx + Math.cos(a) * (rx + rad * out), cy + Math.sin(a) * (ry + rad * out), rad);
        ctx.fill();
      }
    }
  });
}

export function bank({ w, h, color, kind = "cloud", seed = 1, thick = 0.03, res = 1.4, edge, n, skew = 0, print, foil }) {
  return se({
    w,
    h,
    res,
    thick,
    edge: edge ?? tint(color, 0.6),
    ...(print ? {} : { face: color }),
    foil,
    draw(ctx, cw, ch) {
      ctx.fillStyle = print ? color : "#000";
      const r = rng(seed);
      if (kind === "hill") {
        ctx.beginPath();
        ctx.moveTo(4, ch);
        ctx.bezierCurveTo(cw * (0.12 + skew), ch * 0.1, cw * (0.3 + skew), 4, cw * (0.5 + skew), 6);
        ctx.bezierCurveTo(cw * (0.74 + skew), 8, cw * 0.9, ch * 0.3, cw - 4, ch);
        ctx.closePath();
        ctx.fill();
      } else if (kind === "crown") {
        const cnt = n ?? 12;
        ctx.beginPath();
        ctx.ellipse(cw / 2, ch / 2, cw * 0.36, ch * 0.36, 0, 0, 7);
        ctx.fill();
        for (let i = 0; i < cnt; i++) {
          const a = (6.2832 * (i + r() * 0.3)) / cnt;
          const rad = Math.min(cw, ch) * (0.17 + r() * 0.07);
          D.ell(ctx, cw / 2 + Math.cos(a) * (cw / 2 - rad - 3), ch / 2 + Math.sin(a) * (ch / 2 - rad - 3), rad);
          ctx.fill();
        }
      } else {
        const cnt = n ?? Math.max(6, Math.round(w * 2.6));
        const ratio = kind === "bush" ? 0.13 : 0.17;
        ctx.beginPath();
        ctx.ellipse(cw / 2, ch, cw / 2 - cw * ratio * 0.8, ch - cw * ratio * 0.8, 0, Math.PI, 0);
        ctx.fill();
        for (let i = 0; i <= cnt; i++) {
          const a = (Math.PI * i) / cnt;
          const rad = Math.min(ch * 0.46, cw * ratio * (0.7 + r() * 0.5));
          D.ell(
            ctx,
            cw / 2 - Math.cos(a) * (cw / 2 - rad - 3),
            ch - Math.sin(a) * (ch - rad - 3) + (i === 0 || i === cnt ? -rad * 0.1 : 0),
            rad
          );
          ctx.fill();
        }
        ctx.fillRect(cw * 0.08, ch - 6, cw * 0.84, 6);
      }
      if (print) {
        ctx.save();
        ctx.globalCompositeOperation = "source-atop";
        print(ctx, cw, ch);
        ctx.restore();
      }
    }
  });
}

export function fitFont(ctx, text, px, font, sp, maxW, pre = "") {
  const cjk = hasCJK(text);
  const f = cjk ? withCjkFont(font) : font;
  const gap = cjk ? sp * 0.3 : sp;
  ctx.font = `${pre}${px}px ${f}`;
  const chars = [...text];
  const total = chars.reduce((a, c) => a + ctx.measureText(c).width, 0) + gap * Math.max(0, chars.length - 1);
  if (total > maxW) ctx.font = `${pre}${(px * maxW) / total}px ${f}`;
}

export function pathLetters({ w, h, text, px, font, sp = 4, max, x0, yOf, mat, face, thick = 0.05, res = 2.6, edge = "gilt", rot = true }) {
  const cjk = hasCJK(text);
  return se({
    w,
    h,
    res,
    thick,
    face: face ?? 0,
    mat,
    edge,
    tol: 0.25,
    minArea: cjk ? 2 * res * res : undefined,
    draw(ctx) {
      ctx.fillStyle = "#000";
      ctx.textBaseline = "alphabetic";
      ctx.textAlign = "center";
      fitFont(ctx, text, px, font, sp, max ?? w * 100 - 20);
      const gap = cjk ? sp * 0.3 : sp;
      const chars = [...text];
      const widths = chars.map((c) => ctx.measureText(c).width);
      const total = widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, chars.length - 1);
      let cx = (x0 ?? w * 50) - total / 2;
      if (cjk) {
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.lineWidth = Math.max(4, px * 0.2);
        ctx.strokeStyle = "#000";
      }
      chars.forEach((c, i) => {
        const mx = cx + widths[i] / 2;
        const my = yOf(mx);
        const ang = rot ? Math.atan((yOf(mx + 4) - yOf(mx - 4)) / 8) : 0;
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(ang);
        if (cjk) ctx.strokeText(c, 0, 0);
        ctx.fillText(c, 0, 0);
        ctx.restore();
        cx += widths[i] + gap;
      });
    }
  });
}

export function dieLetters({ w, h, lines, font, mat, thick = 0.07, res = 2.6, edge = "gilt" }) {
  const anyCjk = lines.some((l) => hasCJK(l.t));
  return se({
    w,
    h,
    res,
    thick,
    face: 0,
    mat,
    edge,
    tol: 0.25,
    minArea: anyCjk ? 2 * res * res : undefined,
    draw(ctx) {
      ctx.fillStyle = "#000";
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      for (const line of lines) {
        fitFont(ctx, line.t, line.px, line.font || font, line.sp ?? 4, line.max ?? w * 100 - 20, line.pre || "");
        strokeAndFillText(ctx, line.t, line.x ?? w * 50, line.y, line.sp ?? 4, line.px);
      }
    }
  });
}

export function ribbon({ text, w = 5.6, fill = "#fbf2dc", dark = "#d9c39a", ink = "#a51c2c", font = '600 15px "Josefin Sans", sans-serif', sp = 2.3, sag: sagAmt = 26 }) {
  const cw = w * 100;
  const mid = cw / 2;
  return se({
    w,
    h: 0.78,
    res: 2.6,
    thick: 0.02,
    edge: "#fff9ea",
    draw(ctx) {
      const yFn = (x) => 10 + Math.pow((x - mid) / mid, 2) * sagAmt;
      ctx.fillStyle = dark;
      D.poly(ctx, [[0, yFn(0) + 12], [44, yFn(44) + 8], [44, yFn(44) + 44], [0, yFn(0) + 50], [16, yFn(0) + 30]]);
      ctx.fill();
      D.poly(ctx, [[cw, yFn(cw) + 12], [cw - 44, yFn(cw - 44) + 8], [cw - 44, yFn(cw - 44) + 44], [cw, yFn(cw) + 50], [cw - 16, yFn(cw) + 30]]);
      ctx.fill();
      ctx.beginPath();
      for (let x = 30; x <= cw - 30; x += 14) {
        if (x === 30) ctx.moveTo(x, yFn(x));
        else ctx.lineTo(x, yFn(x));
      }
      for (let x = cw - 30; x >= 30; x -= 14) ctx.lineTo(x, yFn(x) + 38);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();

      const cjk = hasCJK(text);
      const gap = cjk ? sp * 0.3 : sp;
      ctx.fillStyle = ink;
      ctx.font = cjk ? withCjkFont(font) : font;
      ctx.textBaseline = "middle";
      const chars = [...text];
      const widths = chars.map((c) => ctx.measureText(c).width);
      const total = widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, chars.length - 1);
      const scale = Math.min(1, (cw - 110) / Math.max(1, total));
      let cx = mid - (total * scale) / 2;
      chars.forEach((c, i) => {
        const mx = cx + (widths[i] * scale) / 2;
        const slope = (2 * (mx - mid) / (mid * mid)) * sagAmt;
        ctx.save();
        ctx.translate(mx, yFn(mx) + 20.5);
        ctx.rotate(Math.atan(slope));
        ctx.scale(scale, 1);
        ctx.textAlign = "center";
        ctx.fillText(c, 0, 0);
        ctx.restore();
        cx += (widths[i] + gap) * scale;
      });
    }
  });
}

export function row({ w, h, color, seed = 1, dip = 0.4, kind = "cloud", thick = 0.045, res = 1.2, edge, foil, print }) {
  return se({
    w,
    h,
    res,
    thick,
    edge: edge ?? tint(color, 0.6),
    ...(print ? {} : { face: color }),
    draw(ctx, cw, ch) {
      const r = rng(seed);
      const yBase = (x) => {
        const u = Math.abs(x / cw - 0.5) * 2;
        return ch - ch * (dip + (1 - dip) * Math.pow(u, 1.5)) + 30;
      };
      ctx.beginPath();
      ctx.moveTo(-20, ch);
      ctx.lineTo(-20, yBase(0));
      let x = -20;
      if (kind === "cloud" || kind === "bush") {
        while (x < cw + 20) {
          const rad = (kind === "bush" ? 22 : 34) + r() * (kind === "bush" ? 26 : 44);
          const cx = x + rad;
          ctx.arc(cx, yBase(cx) + rad * 0.25, rad, Math.PI, 0);
          x += rad * 2 * (0.72 + r() * 0.1);
          ctx.lineTo(x, yBase(x) + 20);
        }
      } else if (kind === "hill") {
        const p1 = r() * 6;
        const p2 = r() * 6;
        for (x = -20; x <= cw + 20; x += 12) {
          ctx.lineTo(x, yBase(x) + Math.sin(x * 0.011 + p1) * ch * 0.12 + Math.sin(x * 0.027 + p2) * ch * 0.05);
        }
      } else if (kind === "peak") {
        while (x < cw + 20) {
          const pw = 70 + r() * 110;
          const ph = 30 + r() * 80;
          ctx.lineTo(x + pw * 0.5, yBase(x + pw * 0.5) - ph);
          ctx.lineTo(x + pw * 0.62, yBase(x + pw * 0.5) - ph * 0.7);
          ctx.lineTo(x + pw, yBase(x + pw) + 10);
          x += pw;
        }
      } else if (kind === "pine") {
        while (x < cw + 20) {
          const pw = 34 + r() * 30;
          const ph = 50 + r() * 70;
          const by = yBase(x + pw / 2) + 30;
          ctx.lineTo(x, by);
          for (let k = 0; k < 3; k++) {
            ctx.lineTo(x + pw * (0.5 - 0.5 * (1 - k / 3) + 0.12), by - (ph * (k + 1)) / 3 + 8);
            ctx.lineTo(x + pw * (0.5 - 0.32 * (1 - (k + 1) / 3)), by - (ph * (k + 1)) / 3);
          }
          ctx.lineTo(x + pw / 2, by - ph - 12);
          for (let k = 2; k >= 0; k--) {
            ctx.lineTo(x + pw * (0.5 + 0.32 * (1 - (k + 1) / 3)), by - (ph * (k + 1)) / 3);
            ctx.lineTo(x + pw * (0.5 + 0.5 * (1 - k / 3) - 0.12), by - (ph * (k + 1)) / 3 + 8);
          }
          ctx.lineTo(x + pw, by);
          x += pw * 0.9;
        }
      }
      ctx.lineTo(cw + 20, ch);
      ctx.closePath();
      ctx.fillStyle = print ? color : "#000";
      ctx.fill();
      if (print) {
        ctx.save();
        ctx.clip();
        print(ctx, cw, ch);
        ctx.restore();
      }
    },
    foil
  });
}

export function hang(parent, x, y0, y1, z, color = 0xe9e0cc) {
  const geo = new THREE.CylinderGeometry(0.007, 0.007, y1 - y0, 5);
  geo.setAttribute("guv", new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
  const mesh = new THREE.Mesh(geo, paperMat({ color }));
  mesh.position.set(x, (y0 + y1) / 2, z);
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

export function sheetPrint(ctx, scale, maskCtx, cfg) {
  ctx.save();
  ctx.scale(scale, scale);
  ctx.fillStyle = cfg.paper || "#fcf6e8";
  ctx.fillRect(0, 0, 2000, 880);
  const crease = (x0, y0, x1, y1) => {
    ctx.strokeStyle = "rgba(90,60,30,.14)";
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
  ctx.strokeStyle = cfg.line;
  ctx.lineWidth = 3;
  D.rr(ctx, 20, 20, 1960, 840, 16);
  ctx.stroke();
  ctx.lineWidth = 1;
  D.rr(ctx, 29, 29, 1942, 822, 11);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = cfg.titleInk || cfg.line;
  const titleFont = hasCJK(cfg.title) ? withCjkFont(cfg.font) : cfg.font;
  fitFont(ctx, cfg.title, cfg.px || 54, titleFont, cfg.sp ?? 8, 1300, cfg.pre || "");
  const tw = Ht(ctx, cfg.title, 1000, 84, cfg.sp ?? 8);

  ctx.fillStyle = cfg.accent || cfg.line;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const fn =
        cfg.mark ||
        ((c, x, y, r) => {
          D.star(c, x, y, r);
          c.fill();
        });
      fn(ctx, 1000 + s * (tw / 2 + 44 + i * 36), 82, 13 - i * 3, s);
    }
  }
  ctx.fillStyle = cfg.ink || "#3a3050";
  const subFont = hasCJK(cfg.sub)
    ? withCjkFont('italic 500 22px "Playfair Display", Georgia, serif')
    : 'italic 500 22px "Playfair Display", Georgia, serif';
  ctx.font = subFont;
  ctx.fillText(cfg.sub, 1000, 134);
  if (cfg.extra) cfg.extra(ctx);
  ctx.restore();

  if (maskCtx) {
    maskCtx.save();
    maskCtx.scale(scale / 2, scale / 2);
    maskCtx.fillStyle = "rgb(128,226,0)";
    maskCtx.fillRect(0, 0, 2000, 880);
    maskCtx.restore();
  }
}

export function holeFrame({ w = 10, h = 7, hole, face, edge = 0xf6efe0, thick = 0.045, res = 1.25, print, foil, deboss, bump }) {
  return se({
    w,
    h,
    anchor: "center",
    res,
    thick,
    edge,
    bump,
    ...(print ? {} : { face }),
    draw(ctx, cw, ch) {
      ctx.beginPath();
      ctx.rect(0, 0, cw, ch);
      hole(ctx);
      if (print) {
        ctx.save();
        ctx.clip("evenodd");
        print(ctx, cw, ch);
        ctx.restore();
      } else {
        ctx.fillStyle = "#000";
        ctx.fill("evenodd");
      }
    },
    foil,
    deboss
  });
}
