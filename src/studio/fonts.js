import { hasCJK } from "../engine/paper.js";

export const FONTS = [
  { n: "Caveat", k: 1.18, lh: 1.02, group: "en" },
  { n: "Kalam", k: 0.92, lh: 1.28, group: "en" },
  { n: "Patrick Hand", k: 1, lh: 1.14, group: "en" },
  { n: "Shadows Into Light", k: 1, lh: 1.26, group: "en" },
  { n: "Indie Flower", k: 0.95, lh: 1.2, group: "en" },
  { n: "Gloria Hallelujah", k: 0.78, lh: 1.5, group: "en" },
  { n: "Permanent Marker", k: 0.85, lh: 1.2, group: "en" },
  { n: "Homemade Apple", k: 0.7, lh: 1.66, group: "en" },
  { n: "Reenie Beanie", k: 1.32, lh: 0.96, group: "en" },
  { n: "Covered By Your Grace", k: 1.12, lh: 1.04, group: "en" },
  { n: "Rock Salt", k: 0.64, lh: 1.78, group: "en" },
  { n: "Nothing You Could Do", k: 0.86, lh: 1.32, group: "en" },
  { n: "Just Another Hand", k: 1.36, lh: 0.92, group: "en" },
  { n: "Sacramento", k: 1.12, lh: 1.12, group: "en" },
  // 6 Chinese Artistic Fonts
  { n: "Ma Shan Zheng", label: "马善政楷书", k: 1.05, lh: 1.25, group: "zh", sample: "顺遂安康" },
  { n: "Long Cang", label: "龙藏行草", k: 1.12, lh: 1.2, group: "zh", sample: "喜乐常伴" },
  { n: "ZCOOL KuaiLe", label: "站酷快乐", k: 0.95, lh: 1.25, group: "zh", sample: "开心每一天" },
  { n: "ZCOOL XiaoWei", label: "站酷小薇", k: 0.92, lh: 1.3, group: "zh", sample: "岁岁平安" },
  { n: "ZCOOL QingKe HuangYou", label: "庆科黄油", k: 0.94, lh: 1.2, group: "zh", sample: "万事胜意" },
  { n: "Liu Jian Mao Cao", label: "刘建毛草", k: 1.15, lh: 1.15, group: "zh", sample: "祝福满满" }
];

export const CJK_DISPLAY_FONTS = FONTS.filter((f) => f.group === "zh");

export const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Limelight&family=Abril+Fatface&family=Alfa+Slab+One&family=Baloo+2:wght@700;800&family=Josefin+Sans:wght@400;500;600&family=Playfair+Display:ital,wght@1,500&family=Caveat&family=Kalam&family=Patrick+Hand&family=Shadows+Into+Light&family=Indie+Flower&family=Gloria+Hallelujah&family=Permanent+Marker&family=Homemade+Apple&family=Reenie+Beanie&family=Covered+By+Your+Grace&family=Rock+Salt&family=Nothing+You+Could+Do&family=Just+Another+Hand&family=Sacramento&family=Ma+Shan+Zheng&family=Long+Cang&family=ZCOOL+KuaiLe&family=ZCOOL+XiaoWei&family=ZCOOL+QingKe+HuangYou&family=Liu+Jian+Mao+Cao&display=swap";

export const VIEWER_DISPLAY_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Limelight&family=Abril+Fatface&family=Alfa+Slab+One&family=Baloo+2:wght@700;800&family=Josefin+Sans:wght@400;500;600&family=Playfair+Display:ital,wght@1,500&display=swap";

export const INKS = [
  { n: "Navy", c: "#1b2550" },
  { n: "Black", c: "#26222c" },
  { n: "Red", c: "#b3202f" },
  { n: "Teal", c: "#17726c" },
  { n: "Purple", c: "#6b3fa0" },
  { n: "Orange", c: "#d9662b" },
  { n: "Gold", c: "#b98a2e", m: 1 },
  { n: "Silver", c: "#8b93a6", m: 1 }
];

export const SHEET_W = 2000;
export const SHEET_H = 880;
export const MAX_NOTE_W = 480;
export const MAX_NOTE_H = 300;
export const BASE_PX = 40;
export const TITLE_ZONE = { x0: 560, y0: 0, x1: 1440, y1: 170 };
export const PEN_SIZES = [2.6, 5, 9];

const measureCtx = document.createElement("canvas").getContext("2d");

export function fontStack(idx) {
  const f = FONTS[idx] || FONTS[0];
  if (f.group === "zh") {
    return `"${f.n}", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", serif`;
  }
  return `"${f.n}", "Ma Shan Zheng", "PingFang SC", "Microsoft YaHei", cursive`;
}

export async function loadFontForText(fontName, text = "Aa测试") {
  try {
    await Promise.race([
      document.fonts.load(`40px "${fontName}"`, text || "Aa测试"),
      new Promise((res) => setTimeout(res, 4000))
    ]);
  } catch {}
}

const NO_LINE_START = new Set([..."，。！？、；：》”」】）,.!?;:)"]);

function wrapLine(ctx, line, maxW) {
  if (!maxW) return [line];
  if (!hasCJK(line)) {
    const out = [];
    let cur = "";
    for (const tok of line.split(/(\s+)/)) {
      if (!tok) continue;
      if (cur && ctx.measureText((cur + tok).trimEnd()).width > maxW) {
        out.push(cur.trimEnd());
        cur = tok.trimStart();
      } else {
        cur += tok;
      }
      while (ctx.measureText(cur).width > maxW && cur.length > 1) {
        let cut = cur.length - 1;
        while (cut > 1 && ctx.measureText(cur.slice(0, cut)).width > maxW) cut--;
        out.push(cur.slice(0, cut));
        cur = cur.slice(cut);
      }
    }
    out.push(cur);
    return out;
  }

  // Mixed CJK + Latin wrapping
  const out = [];
  let cur = "";
  const tokens = line.match(/[A-Za-z0-9_]+|[\s]+|./gu) || [];
  for (const tok of tokens) {
    const next = cur + tok;
    if (cur && ctx.measureText(next.trimEnd()).width > maxW) {
      if (tok.length === 1 && NO_LINE_START.has(tok) && cur.length > 1) {
        out.push(cur + tok);
        cur = "";
      } else {
        out.push(cur.trimEnd());
        cur = tok.trimStart();
      }
    } else {
      cur = next;
    }
    while (ctx.measureText(cur).width > maxW && cur.length > 1) {
      let cut = cur.length - 1;
      while (cut > 1 && ctx.measureText(cur.slice(0, cut)).width > maxW) cut--;
      out.push(cur.slice(0, cut));
      cur = cur.slice(cut);
    }
  }
  out.push(cur);
  return out;
}

export function decodePoints(str) {
  const parts = str.split(" ");
  const pts = [];
  let x = 0;
  let y = 0;
  const dz = (n) => (n >>> 1) ^ -(n & 1);
  for (let i = 0; i + 1 < parts.length && pts.length < 1200; i += 2) {
    const a = parseInt(parts[i], 36);
    const b = parseInt(parts[i + 1], 36);
    if (!isFinite(a) || !isFinite(b)) break;
    x += dz(a);
    y += dz(b);
    pts.push([x / 2, y / 2]);
  }
  return pts;
}

export function encodePoints(pts) {
  const out = [];
  let lx = 0;
  let ly = 0;
  const ez = (n) => (n << 1) ^ (n >> 31);
  for (const p of pts) {
    const x = Math.round(p[0] * 2);
    const y = Math.round(p[1] * 2);
    out.push(ez(x - lx).toString(36), ez(y - ly).toString(36));
    lx = x;
    ly = y;
  }
  return out.join(" ");
}

export function measureNote(item) {
  if (item._ok) return item;
  if (item.k === "t") {
    const f = FONTS[item.f] || FONTS[0];
    const px = BASE_PX * f.k;
    const lh = px * f.lh;
    measureCtx.font = `${px}px ${fontStack(item.f)}`;
    let wrapW = item.w || 0;
    if (wrapW) {
      if (hasCJK(item.t)) {
        wrapW = Math.max(wrapW, Math.min(460, px * 1.4));
      } else {
        for (const w of item.t.split(/\s+/)) {
          if (w) wrapW = Math.max(wrapW, Math.min(460, measureCtx.measureText(w).width + 1));
        }
      }
    }
    const lines = [];
    for (const para of item.t.split("\n")) {
      lines.push(...wrapLine(measureCtx, para, wrapW));
    }
    const metrics = measureCtx.measureText("Hg");
    const asc = metrics.fontBoundingBoxAscent ?? px * 0.9;
    const desc = metrics.fontBoundingBoxDescent ?? px * 0.3;
    let maxLineW = wrapW;
    if (!item.w) {
      for (const l of lines) maxLineW = Math.max(maxLineW, measureCtx.measureText(l).width);
    }
    item._lines = lines;
    item._w = Math.max(24, maxLineW) + 10;
    item._h = Math.max(1, lines.length) * lh + 8;
    item._lh = lh;
    item._px = px;
    item._base = (lh - (asc + desc)) / 2 + asc;
    item._ox = 0;
    item._oy = 0;
  } else {
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    for (const st of item.q) {
      const pts = st.p || (st.p = decodePoints(st.e));
      for (const p of pts) {
        if (p[0] < x0) x0 = p[0];
        if (p[0] > x1) x1 = p[0];
        if (p[1] < y0) y0 = p[1];
        if (p[1] > y1) y1 = p[1];
      }
    }
    const pad = 8;
    item._w = Math.max(16, x1 - x0) + pad * 2;
    item._h = Math.max(16, y1 - y0) + pad * 2;
    item._ox = (x0 + x1) / 2;
    item._oy = (y0 + y1) / 2;
  }
  item._ok = true;
  return item;
}
