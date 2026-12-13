import getStroke from "perfect-freehand";
import { mkCanvas } from "../engine/paper.js";
import {
  FONTS,
  INKS,
  SHEET_W,
  SHEET_H,
  MAX_NOTE_W,
  MAX_NOTE_H,
  TITLE_ZONE,
  PEN_SIZES,
  fontStack,
  loadFontForText,
  decodePoints,
  encodePoints,
  measureNote
} from "./fonts.js";

const LIMITS = { items: 12, chars: 400 };
const STORAGE_KEY_PREFIX = "ecard.studio.notes.v3.";
const LEGACY_STORAGE_KEY = "ecard.studio.notes.v2";
const PREFS_KEY = "ecard.studio.prefs.v2";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const clampNum = (v, a, b, d) => (typeof v === "number" && isFinite(v) ? clamp(v, a, b) : d);
const randId = () => Math.random().toString(36).slice(2, 10);
const rectsOverlap = (a, b, pad = 0) =>
  a[0] < b[2] + pad && a[2] > b[0] - pad && a[1] < b[3] + pad && a[3] > b[1] - pad;

export function serializeNote(item) {
  if (item.k === "t") {
    return {
      i: item.id,
      k: "t",
      x: Math.round(item.x * 10) / 10,
      y: Math.round(item.y * 10) / 10,
      s: Math.round(item.s * 1000) / 1000,
      r: Math.round(item.r * 1000) / 1000,
      z: item.z,
      g: item.g,
      t: item.t,
      f: item.f,
      c: item.c,
      w: Math.round(item.w)
    };
  }
  return {
    i: item.id,
    k: "d",
    x: Math.round(item.x * 10) / 10,
    y: Math.round(item.y * 10) / 10,
    s: Math.round(item.s * 1000) / 1000,
    r: Math.round(item.r * 1000) / 1000,
    z: item.z,
    g: item.g,
    q: item.q.map((st) => ({
      c: st.c,
      w: Math.round(st.w * 10) / 10,
      p: st.e || (st.e = encodePoints(st.p))
    }))
  };
}

export function hydrateNote(raw) {
  if (!raw || typeof raw !== "object") return null;
  const item = {
    id: (typeof raw.i === "string" && raw.i.slice(0, 16)) || randId(),
    k: raw.k === "d" ? "d" : "t",
    x: clampNum(raw.x, -200, SHEET_W + 200, 1000),
    y: clampNum(raw.y, -200, SHEET_H + 200, 440),
    s: clampNum(raw.s, 0.25, 5, 1),
    r: clampNum(raw.r, -7, 7, 0),
    z: clampNum(raw.z, 0, 1e15, 0),
    g: Math.floor(clampNum(raw.g, 0, 999, 0))
  };
  if (item.k === "t") {
    item.t = String(raw.t ?? "").slice(0, LIMITS.chars);
    if (!item.t.trim()) return null;
    item.f = Math.floor(clampNum(raw.f, 0, FONTS.length - 1, 0));
    item.c = Math.floor(clampNum(raw.c, 0, INKS.length - 1, 0));
    item.w = clampNum(raw.w, 0, 480, 0);
  } else {
    if (!Array.isArray(raw.q)) return null;
    item.q = raw.q
      .slice(0, 60)
      .map((st) =>
        st && typeof st.p === "string" && st.p.length < 16000
          ? {
              c: Math.floor(clampNum(st.c, 0, INKS.length - 1, 0)),
              w: clampNum(st.w, 0.8, 30, 4),
              e: st.p,
              p: null,
              pr: !!st.r
            }
          : null
      )
      .filter(Boolean);
    if (!item.q.length) return null;
  }
  return item;
}

function strokePath(st) {
  if (st._path) return st._path;
  const pts = st.p || (st.p = decodePoints(st.e));
  const outline = getStroke(pts, {
    size: st.w * 2,
    thinning: st.pr ? 0.7 : 0.55,
    smoothing: 0.6,
    streamline: 0.35,
    simulatePressure: !st.pr,
    last: true
  });
  const path = new Path2D();
  if (outline.length) {
    path.moveTo(outline[0][0], outline[0][1]);
    for (let i = 1; i < outline.length; i++) {
      const a = outline[i];
      const b = outline[(i + 1) % outline.length];
      path.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    path.closePath();
  }
  st._path = path;
  return path;
}

export function drawNoteItem(ctx, item, maskOnly = false) {
  measureNote(item);
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.r);
  ctx.scale(item.s, item.s);
  if (item.k === "t") {
    const ink = INKS[item.c] || INKS[0];
    if (maskOnly && !ink.m) {
      ctx.restore();
      return;
    }
    ctx.fillStyle = maskOnly ? "rgb(112,74,255)" : ink.c;
    ctx.font = `${item._px}px ${fontStack(item.f)}`;
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    item._lines.forEach((line, idx) => {
      ctx.fillText(line, -item._w / 2 + 5, -item._h / 2 + 4 + idx * item._lh + item._base);
    });
  } else {
    for (const st of item.q) {
      const ink = INKS[st.c] || INKS[0];
      if (maskOnly && !ink.m) continue;
      ctx.fillStyle = maskOnly ? "rgb(112,74,255)" : ink.c;
      ctx.fill(strokePath(st));
    }
  }
  ctx.restore();
}

function noteBounds(item) {
  measureNote(item);
  const c = Math.abs(Math.cos(item.r));
  const s = Math.abs(Math.sin(item.r));
  const w = item._w * item.s;
  const h = item._h * item.s;
  const hw = (w * c + h * s) / 2;
  const hh = (w * s + h * c) / 2;
  const cx = item.x + (item._ox * Math.cos(item.r) - item._oy * Math.sin(item.r)) * item.s;
  const cy = item.y + (item._ox * Math.sin(item.r) + item._oy * Math.cos(item.r)) * item.s;
  return [cx - hw, cy - hh, cx + hw, cy + hh];
}

export function createStudioEditor({ eng, dom, themeId = "birthday", onExit, onCountChange, toast, sample }) {
  let engine = eng;
  let currentThemeId = themeId || "birthday";
  const inkCanvas = dom.ink;
  const uiCanvas = dom.ui;
  const ta = dom.ta;
  const bar = dom.bar;
  const hint = dom.hint;
  const inkCtx = inkCanvas.getContext("2d");
  const uiCtx = uiCanvas.getContext("2d");

  const coarse = matchMedia("(pointer:coarse)").matches;
  const compact = coarse && Math.min(innerWidth, innerHeight) < 700;

  let items = [];
  let page = 0;
  let tool = "move";
  let sel = null;
  let editing = null;
  let drawItem = null;
  let activeStroke = null;
  let drawBox = null;
  let active = false;
  let arrived = false;
  let readOnly = false;
  let winW = innerWidth;
  let winH = innerHeight;

  let fontIdx = 0;
  let inkIdx = 0;
  let sizeIdx = 1;
  let ghost = null;
  let fontsOpen = false;
  let spacePan = false;
  const view = { cx: SHEET_W / 2, cy: SHEET_H / 2, z: 0.4 };
  const undo = { stack: ["[]"], i: 0 };

  const storageKey = () => `${STORAGE_KEY_PREFIX}${currentThemeId}`;

  try {
    // Wipe legacy global notes key so an old note does not appear on every theme
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {}

  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
    fontIdx = clamp(p.f | 0, 0, FONTS.length - 1);
    inkIdx = clamp(p.c | 0, 0, INKS.length - 1);
    sizeIdx = clamp(p.s ?? 1, 0, 2);
  } catch {}

  const savePrefs = () => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ f: fontIdx, c: inkIdx, s: sizeIdx }));
    } catch {}
  };

  const persistLocal = (list) => {
    try {
      if (list.length) localStorage.setItem(storageKey(), JSON.stringify(list));
      else localStorage.removeItem(storageKey());
    } catch {}
  };

  function loadThemeNotes(nextThemeId) {
    currentThemeId = nextThemeId || "birthday";
    if (editing) finishTyping(true);
    if (drawItem) {
      drawItem = null;
      drawBox = null;
      activeStroke = null;
    }
    items = [];
    page = 0;
    sel = null;
    ghost = null;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey()) || "null");
      if (Array.isArray(saved)) {
        items = saved.slice(0, LIMITS.items).map(hydrateNote).filter(Boolean);
      }
    } catch {}
    undo.stack = [JSON.stringify(items.map(serializeNote))];
    undo.i = 0;
    if (onCountChange) onCountChange(items.length);
  }

  loadThemeNotes(currentThemeId);

  const pageItems = (pg) => items.filter((n) => n.g === pg).sort((a, b) => a.z - b.z);

  function pagesUsed() {
    let maxP = 0;
    for (const n of items) maxP = Math.max(maxP, n.g + 1);
    return Math.max(1, maxP);
  }

  const totalPages = () => {
    const used = pagesUsed();
    return active && !readOnly && pageItems(used - 1).length ? used + 1 : used;
  };

  function commitChange() {
    const ser = items.map(serializeNote);
    const json = JSON.stringify(ser);
    if (json !== undo.stack[undo.i]) {
      undo.stack.length = undo.i + 1;
      undo.stack.push(json);
      if (undo.stack.length > 60) undo.stack.shift();
      undo.i = undo.stack.length - 1;
    }
    persistLocal(ser);
    updateBar();
    if (onCountChange) onCountChange(items.length);
  }

  function applyHistory(json) {
    const prevId = sel ? sel.id : null;
    items = JSON.parse(json).map(hydrateNote).filter(Boolean);
    sel = items.find((n) => n.id === prevId) || null;
    drawItem = null;
    persistLocal(items.map(serializeNote));
    scheduleDraw();
    updateBar();
    if (onCountChange) onCountChange(items.length);
  }

  function findFreeSpot(pg, w = 270, h = 150) {
    const boxes = pageItems(pg).map(noteBounds);
    boxes.push([TITLE_ZONE.x0, TITLE_ZONE.y0, TITLE_ZONE.x1, TITLE_ZONE.y1]);
    for (let i = 0; i < 400; i++) {
      const x = 60 + w / 2 + Math.random() * (SHEET_W - w - 120);
      const y = 60 + h / 2 + Math.random() * (SHEET_H - h - 120);
      const box = [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
      if (
        Math.abs(x - 500) < w / 2 + 14 ||
        Math.abs(x - 1500) < w / 2 + 14 ||
        Math.abs(y - 440) < h / 2 + 10
      ) {
        continue;
      }
      if (!boxes.some((b) => rectsOverlap(box, b, 8))) return [x, y];
    }
    return null;
  }

  const getInsets = () => ({
    t: compact ? 54 : 58,
    b: bar.offsetHeight ? bar.offsetHeight + 34 : 150
  });

  const fitZoom = () => {
    const ins = getInsets();
    return Math.min((winW - 24) / SHEET_W, (winH - ins.t - ins.b) / SHEET_H);
  };

  function fitSheet() {
    const ins = getInsets();
    view.z = fitZoom();
    view.cx = SHEET_W / 2;
    view.cy = SHEET_H / 2 + (ins.b - ins.t) / 2 / view.z;
    syncView();
  }

  function focusOn(x, y, z) {
    const ins = getInsets();
    view.z = clamp(z, fitZoom() * 0.8, 5);
    view.cx = x;
    view.cy = y + (ins.b - ins.t) / 2 / view.z;
    syncView();
  }

  function syncView() {
    const fz = fitZoom();
    view.z = clamp(view.z, fz * 0.8, Math.max(4, fz * 8));
    const hw = winW / 2 / view.z;
    const hh = winH / 2 / view.z;
    view.cx = clamp(view.cx, Math.min(SHEET_W / 2, hw * 0.5), Math.max(SHEET_W / 2, SHEET_W - hw * 0.5));
    view.cy = clamp(view.cy, Math.min(SHEET_H / 2, hh * 0.25), Math.max(SHEET_H / 2, SHEET_H + hh * 0.5));
    engine.setSignView(view.cx, view.cy, view.z);
    scheduleDraw();
    if (editing) positionTextarea();
  }

  const toSheet = (sx, sy) => [view.cx + (sx - winW / 2) / view.z, view.cy + (sy - winH / 2) / view.z];
  const toScreen = (x, y) => [winW / 2 + (x - view.cx) * view.z, winH / 2 + (y - view.cy) * view.z];

  function ensureInView() {
    if (!sel || sel.g !== page) return;
    const g = getGeom(sel);
    const pts = [...g.c, g.rot];
    const ins = getInsets();
    const pad = compact ? 30 : 22;
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    for (const p of pts) {
      x0 = Math.min(x0, p[0]);
      x1 = Math.max(x1, p[0]);
      y0 = Math.min(y0, p[1]);
      y1 = Math.max(y1, p[1]);
    }
    const availW = winW - 2 * pad;
    const availH = winH - ins.t - ins.b - 2 * pad;
    if (availW < 40 || availH < 40 || (x0 >= pad && x1 <= winW - pad && y0 >= ins.t + pad && y1 <= winH - ins.b - pad)) {
      return;
    }
    const sc = Math.min(1, availW / (x1 - x0), availH / (y1 - y0));
    const mid = toSheet((x0 + x1) / 2, (y0 + y1) / 2);
    view.z *= sc;
    const tx = clamp((x0 + x1) / 2, pad + ((x1 - x0) * sc) / 2, winW - pad - ((x1 - x0) * sc) / 2);
    const ty = clamp((y0 + y1) / 2, ins.t + pad + ((y1 - y0) * sc) / 2, winH - ins.b - pad - ((y1 - y0) * sc) / 2);
    view.cx = mid[0] - (tx - winW / 2) / view.z;
    view.cy = mid[1] - (ty - winH / 2) / view.z;
    syncView();
  }

  function zoomAt(sx, sy, mult) {
    const [wx, wy] = toSheet(sx, sy);
    const fz = fitZoom();
    view.z = clamp(view.z * mult, fz * 0.8, Math.max(4, fz * 8));
    view.cx = wx - (sx - winW / 2) / view.z;
    view.cy = wy - (sy - winH / 2) / view.z;
    syncView();
  }

  let rafPending = 0;
  function scheduleDraw() {
    if (!rafPending) {
      rafPending = requestAnimationFrame(() => {
        rafPending = 0;
        drawOverlay();
      });
    }
  }

  function sizeCanvas(c) {
    const dpr = Math.min(3, devicePixelRatio || 1);
    const w = Math.round(winW * dpr);
    const h = Math.round(winH * dpr);
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    return dpr;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawOverlay() {
    if (!active || !arrived) return;
    const dpr = sizeCanvas(inkCanvas);
    sizeCanvas(uiCanvas);
    inkCtx.setTransform(1, 0, 0, 1, 0, 0);
    inkCtx.clearRect(0, 0, inkCanvas.width, inkCanvas.height);
    inkCtx.setTransform(dpr * view.z, 0, 0, dpr * view.z, dpr * (winW / 2 - view.cx * view.z), dpr * (winH / 2 - view.cy * view.z));
    inkCtx.save();
    inkCtx.beginPath();
    inkCtx.rect(0, 0, SHEET_W, SHEET_H);
    inkCtx.clip();
    for (const item of pageItems(page)) {
      if (item !== editing) drawNoteItem(inkCtx, item);
    }
    if (drawItem && !items.includes(drawItem)) drawNoteItem(inkCtx, drawItem);
    if (activeStroke) {
      inkCtx.fillStyle = (INKS[activeStroke.c] || INKS[0]).c;
      inkCtx.fill(strokePath({ p: activeStroke.p, w: activeStroke.w, pr: activeStroke.pr }));
    }
    inkCtx.restore();

    uiCtx.setTransform(1, 0, 0, 1, 0, 0);
    uiCtx.clearRect(0, 0, uiCanvas.width, uiCanvas.height);
    uiCtx.fillStyle = "rgba(0,0,0,0.004)";
    uiCtx.fillRect(0, 0, 1, 1);
    uiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (ghost && ghost.g === page && !editing && !items.length && !readOnly) {
      const [gx, gy] = toScreen(ghost.x, ghost.y);
      const gw = 250 * view.z;
      const gh = 110 * view.z;
      uiCtx.setLineDash([6, 5]);
      uiCtx.strokeStyle = "rgba(40,50,90,.55)";
      uiCtx.lineWidth = 1.5;
      roundRect(uiCtx, gx - gw / 2, gy - gh / 2, gw, gh, 10);
      uiCtx.stroke();
      uiCtx.setLineDash([]);
      uiCtx.fillStyle = "rgba(40,50,90,.7)";
      uiCtx.font = `${Math.max(12, 30 * view.z)}px ${fontStack(fontIdx)}`;
      uiCtx.textAlign = "center";
      uiCtx.textBaseline = "middle";
      uiCtx.fillText(coarse ? "Tap to write here" : "Click to write here", gx, gy);
    }

    if (drawBox && tool === "draw" && !readOnly) {
      const [x0, y0] = toScreen(drawBox[0], drawBox[1]);
      const [x1, y1] = toScreen(drawBox[2], drawBox[3]);
      uiCtx.setLineDash([5, 5]);
      uiCtx.strokeStyle = "rgba(40,50,90,.4)";
      uiCtx.lineWidth = 1;
      uiCtx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      uiCtx.setLineDash([]);
    }

    if (sel && sel.g === page && !editing && !readOnly) {
      const g = getGeom(sel);
      uiCtx.strokeStyle = "#2f6fed";
      uiCtx.lineWidth = 1.5;
      uiCtx.beginPath();
      g.c.forEach((p, idx) => (idx ? uiCtx.lineTo(p[0], p[1]) : uiCtx.moveTo(p[0], p[1])));
      uiCtx.closePath();
      uiCtx.stroke();

      uiCtx.beginPath();
      uiCtx.moveTo(g.top[0], g.top[1]);
      uiCtx.lineTo(g.rot[0], g.rot[1]);
      uiCtx.stroke();
      uiCtx.fillStyle = "#fff";
      for (const p of g.c) {
        uiCtx.beginPath();
        uiCtx.rect(p[0] - 5, p[1] - 5, 10, 10);
        uiCtx.fill();
        uiCtx.stroke();
      }
      uiCtx.beginPath();
      uiCtx.arc(g.rot[0], g.rot[1], 6.5, 0, 7);
      uiCtx.fill();
      uiCtx.stroke();
      if (sel.k === "t") {
        for (const p of [g.l, g.r]) {
          uiCtx.beginPath();
          roundRect(uiCtx, p[0] - 4, p[1] - 9, 8, 18, 4);
          uiCtx.fill();
          uiCtx.stroke();
        }
      }
    }
  }

  function getGeom(item) {
    measureNote(item);
    const c = Math.cos(item.r);
    const s = Math.sin(item.r);
    const sc = item.s;
    const pt = (lx, ly) =>
      toScreen(item.x + ((lx + item._ox) * c - (ly + item._oy) * s) * sc, item.y + ((lx + item._ox) * s + (ly + item._oy) * c) * sc);
    const hw = item._w / 2;
    const hh = item._h / 2;
    const top = pt(0, -hh);
    return {
      c: [pt(-hw, -hh), pt(hw, -hh), pt(hw, hh), pt(-hw, hh)],
      l: pt(-hw, 0),
      r: pt(hw, 0),
      top,
      rot: [top[0] + Math.sin(item.r) * 30, top[1] - Math.cos(item.r) * 30],
      ctr: pt(0, 0)
    };
  }

  function hitTest(x, y, pad = 0) {
    const list = pageItems(page);
    for (let i = list.length - 1; i >= 0; i--) {
      const it = list[i];
      measureNote(it);
      const dx = x - it.x;
      const dy = y - it.y;
      const c = Math.cos(-it.r);
      const s = Math.sin(-it.r);
      const lx = (dx * c - dy * s) / it.s - it._ox;
      const ly = (dx * s + dy * c) / it.s - it._oy;
      if (Math.abs(lx) <= it._w / 2 + pad / it.s && Math.abs(ly) <= it._h / 2 + pad / it.s) return it;
    }
    return null;
  }

  function paint3D() {
    const list = pageItems(page);
    engine.sheet.commit(
      (ctx) => {
        for (const it of list) drawNoteItem(ctx, it, false);
      },
      (mctx) => {
        for (const it of list) drawNoteItem(mctx, it, true);
      }
    );
  }

  function clampItemBounds(item) {
    item._ok = false;
    measureNote(item);
    if (item.k === "t" && !item.w && item._w > 470) {
      item.w = 460;
      item._ok = false;
      measureNote(item);
    }
    const maxS = Math.min(MAX_NOTE_W / item._w, MAX_NOTE_H / item._h);
    if (item.s > maxS) item.s = Math.max(0.25, maxS);
    const b = noteBounds(item);
    const hw = (b[2] - b[0]) / 2;
    const hh = (b[3] - b[1]) / 2;
    const cx = (b[0] + b[2]) / 2;
    const cy = (b[1] + b[3]) / 2;
    const nx = clamp(cx, Math.min(hw + 6, SHEET_W / 2), Math.max(SHEET_W - hw - 6, SHEET_W / 2));
    const ny = clamp(cy, Math.min(hh + 6, SHEET_H / 2), Math.max(SHEET_H - hh - 6, SHEET_H / 2));
    item.x += nx - cx;
    item.y += ny - cy;
  }

  const topLeftOf = (item) => {
    measureNote(item);
    const c = Math.cos(item.r);
    const s = Math.sin(item.r);
    const hw = (item._w / 2) * item.s;
    const hh = (item._h / 2) * item.s;
    return [item.x - hw * c + hh * s, item.y - hw * s - hh * c];
  };

  function anchorTopLeft(item, tl) {
    const cur = topLeftOf(item);
    item.x += tl[0] - cur[0];
    item.y += tl[1] - cur[1];
  }

  function positionTextarea() {
    if (!editing) return;
    measureNote(editing);
    const tl = topLeftOf(editing);
    const [sx, sy] = toScreen(tl[0], tl[1]);
    const sc = editing.s * view.z;
    ta.style.font = `${editing._px}px ${fontStack(editing.f)}`;
    ta.style.lineHeight = editing._lh + "px";
    ta.style.color = (INKS[editing.c] || INKS[0]).c;
    ta.style.width = (editing.w ? editing.w + 10 : Math.max(editing._w + 60, 180)) + "px";
    ta.style.height = editing._h + 4 + "px";
    ta.style.whiteSpace = editing.w ? "pre-wrap" : "pre";
    ta.style.transform = `translate(${sx}px,${sy}px) rotate(${editing.r}rad) scale(${sc})`;
    ta.style.outlineWidth = 1.5 / sc + "px";
  }

  function centerTypingMobile() {
    if (!editing || !compact) return;
    const tl = topLeftOf(editing);
    const barBot = bar.getBoundingClientRect().bottom + 14;
    view.cx = tl[0] + (editing._w * editing.s) / 2;
    view.cy = tl[1] + (winH / 2 - barBot) / view.z;
    engine.setSignView(view.cx, view.cy, view.z);
    scheduleDraw();
    positionTextarea();
  }

  function startTyping(item, isNew) {
    if (editing) finishTyping();
    setTool("type", true);
    editing = item;
    sel = item;
    item._new = isNew;
    item._tl = topLeftOf(item);
    ta.value = item.t;
    ta.hidden = false;
    bar.classList.toggle("typing", compact);
    positionTextarea();
    if (compact) {
      view.z = clamp((winW - 28) / ((item.w || 300) + 24), 0.6, 1.3);
      engine.setSignView(view.cx, view.cy, view.z);
      centerTypingMobile();
    }
    scheduleDraw();
    updateBar();
  }

  function focusTa() {
    try {
      ta.focus({ preventScroll: true });
      const len = ta.value.length;
      ta.setSelectionRange(len, len);
    } catch {}
  }

  function finishTyping(silent) {
    const item = editing;
    if (!item) return;
    editing = null;
    ta.hidden = true;
    ta.blur();
    bar.classList.remove("typing");
    item.t = item.t.replace(/\s+$/, "");
    if (item.t.trim()) {
      item._ok = false;
      clampItemBounds(item);
    } else {
      items = items.filter((x) => x !== item);
      if (sel === item) sel = null;
    }
    delete item._new;
    if (!silent) {
      commitChange();
      scheduleDraw();
      updateBar();
      setTimeout(() => {
        if (sel === item && !editing) ensureInView();
      }, 80);
    }
  }

  ta.addEventListener("input", () => {
    const item = editing;
    if (!item) return;
    if (ta.value.length > LIMITS.chars) ta.value = ta.value.slice(0, LIMITS.chars);
    item.t = ta.value;
    item._ok = false;
    measureNote(item);
    if (!item.w && item._w > 470) {
      item.w = 460;
      item._ok = false;
      measureNote(item);
    }
    anchorTopLeft(item, item._tl);
    const b = noteBounds(item);
    let dx = 0,
      dy = 0;
    if (b[2] > SHEET_W - 8) dx = SHEET_W - 8 - b[2];
    if (b[0] + dx < 8) dx = 8 - b[0];
    if (b[3] > SHEET_H - 8) dy = SHEET_H - 8 - b[3];
    if (b[1] + dy < 8) dy = 8 - b[1];
    if (dx || dy) {
      item.x += dx;
      item.y += dy;
      item._tl = topLeftOf(item);
    }
    if (item.t.trim() && !items.includes(item)) {
      if (items.length >= LIMITS.items) toast(`You can leave up to ${LIMITS.items} notes.`);
      else items.push(item);
    }
    positionTextarea();
    if (items.includes(item)) persistLocal(items.map(serializeNote));
    updateHint();
  });

  ta.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      ev.preventDefault();
      finishTyping();
      setTool("move");
    }
    ev.stopPropagation();
  });

  function createTextAt(x, y) {
    if (items.length >= LIMITS.items) {
      toast(`You can leave up to ${LIMITS.items} notes. Edit or delete one.`);
      return;
    }
    const item = {
      id: randId(),
      k: "t",
      x,
      y,
      s: 1,
      r: 0,
      z: Date.now(),
      g: page,
      t: "",
      f: fontIdx,
      c: inkIdx,
      w: compact ? 300 : 0
    };
    measureNote(item);
    item.x = clamp(x + (compact ? 0 : item._w / 2 - 12), item._w / 2 + 12, SHEET_W - item._w / 2 - 12);
    item.y = clamp(y, 40, SHEET_H - 40);
    ghost = null;
    startTyping(item, true);
  }

  function finishDrawing() {
    const item = drawItem;
    drawItem = null;
    drawBox = null;
    activeStroke = null;
    if (item && item.q.length) {
      item._ok = false;
      measureNote(item);
      const ox = item._ox;
      const oy = item._oy;
      if (ox || oy) {
        for (const st of item.q) {
          for (const p of st.p) {
            p[0] -= ox;
            p[1] -= oy;
          }
          st.e = null;
          st._path = null;
        }
        const c = Math.cos(item.r);
        const s = Math.sin(item.r);
        item.x += (ox * c - oy * s) * item.s;
        item.y += (ox * s + oy * c) * item.s;
        item._ok = false;
        measureNote(item);
      }
      clampItemBounds(item);
      sel = item;
      commitChange();
    }
    scheduleDraw();
  }

  const activePointers = new Map();
  let dragOp = null;
  let pinchOp = null;
  const handleHitR = (ev) => (ev.pointerType === "touch" ? 22 : 11);

  function pickHandle(sx, sy, r) {
    if (!sel || sel.g !== page || readOnly) return null;
    const g = getGeom(sel);
    const near = (p, k = 1) => Math.hypot(p[0] - sx, p[1] - sy) <= r * k;
    if (near(g.rot, 1.1)) return { kind: "rot" };
    for (let i = 0; i < 4; i++) if (near(g.c[i])) return { kind: "scale", i };
    if (sel.k === "t") {
      if (near(g.l)) return { kind: "wrap", side: -1 };
      if (near(g.r)) return { kind: "wrap", side: 1 };
    }
    return null;
  }

  const clampDrawPt = (x, y) => [clamp(x, drawBox[0], drawBox[2]), clamp(y, drawBox[1], drawBox[3])];

  uiCanvas.addEventListener("pointerdown", (ev) => {
    if (!active || !arrived) return;
    ev.preventDefault();
    if (ev.isPrimary) activePointers.clear();
    activePointers.set(ev.pointerId, [ev.clientX, ev.clientY]);
    try {
      uiCanvas.setPointerCapture(ev.pointerId);
    } catch {}
    closeFontMenu();

    if (activePointers.size === 2) {
      activeStroke = null;
      if (dragOp && dragOp.undo) dragOp.undo();
      dragOp = null;
      const pts = [...activePointers.values()];
      pinchOp = {
        d: Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]),
        mx: (pts[0][0] + pts[1][0]) / 2,
        my: (pts[0][1] + pts[1][1]) / 2
      };
      scheduleDraw();
      return;
    }
    if (activePointers.size > 2) return;

    const sx = ev.clientX;
    const sy = ev.clientY;
    const [wx, wy] = toSheet(sx, sy);
    const makePan = () => ({ kind: "pan", px: sx, py: sy, cx: view.cx, cy: view.cy });

    if (spacePan || ev.button === 1 || readOnly) {
      dragOp = makePan();
      return;
    }

    if (tool === "draw") {
      if (wx < 0 || wy < 0 || wx > SHEET_W || wy > SHEET_H) {
        dragOp = makePan();
        return;
      }
      if (!drawItem) {
        if (items.length >= LIMITS.items) {
          toast(`You can leave up to ${LIMITS.items} notes. Edit or delete one.`);
          dragOp = makePan();
          return;
        }
        drawItem = { id: randId(), k: "d", x: 0, y: 0, s: 1, r: 0, z: Date.now(), g: page, q: [] };
        const x0 = clamp(wx - MAX_NOTE_W / 2, 8, SHEET_W - MAX_NOTE_W - 8);
        const y0 = clamp(wy - MAX_NOTE_H / 2, 8, SHEET_H - MAX_NOTE_H - 8);
        drawBox = [x0, y0, x0 + MAX_NOTE_W, y0 + MAX_NOTE_H];
      }
      if (drawItem.q.length >= 60) {
        toast("This drawing is full. Tap Finish drawing and start another.");
        return;
      }
      const hasPressure = ev.pointerType === "pen" && ev.pressure > 0 && ev.pressure !== 0.5;
      const pt = clampDrawPt(wx, wy);
      activeStroke = {
        c: inkIdx,
        w: clamp(PEN_SIZES[sizeIdx] / view.z, 0.8, 30),
        p: [[pt[0], pt[1], hasPressure ? ev.pressure : 0.5]],
        pr: hasPressure
      };
      dragOp = { kind: "stroke" };
      ghost = null;
      scheduleDraw();
      return;
    }

    const handle = pickHandle(sx, sy, handleHitR(ev));
    if (handle) {
      const target = sel;
      const g = getGeom(target);
      const snap = { x: target.x, y: target.y, s: target.s, r: target.r, w: target.w };
      dragOp = {
        ...handle,
        it: target,
        s0: snap,
        px: sx,
        py: sy,
        moved: false,
        undo() {
          Object.assign(target, snap);
          target._ok = false;
        }
      };
      if (handle.kind === "scale") {
        const opp = toSheet(...g.c[(handle.i + 2) % 4]);
        dragOp.opp = opp;
        dragOp.d0 = Math.hypot(wx - opp[0], wy - opp[1]) || 1;
        dragOp.ctr0 = toSheet(...g.ctr);
      }
      if (handle.kind === "rot") {
        dragOp.ctr = toSheet(...g.ctr);
        dragOp.a0 = Math.atan2(wy - dragOp.ctr[1], wx - dragOp.ctr[0]) - target.r;
      }
      if (handle.kind === "wrap") {
        dragOp.w0 = target.w || target._w - 10;
        dragOp.tl = topLeftOf(target);
        const c = Math.cos(target.r);
        const s = Math.sin(target.r);
        dragOp.tr = [dragOp.tl[0] + target._w * target.s * c, dragOp.tl[1] + target._w * target.s * s];
      }
      return;
    }

    const hit = hitTest(wx, wy, ev.pointerType === "touch" ? 10 : 4);
    if (tool === "type") {
      if (hit && hit.k === "t") {
        if (editing !== hit) startTyping(hit);
        dragOp = { kind: "focus" };
        return;
      }
      if (wx < 0 || wy < 0 || wx > SHEET_W || wy > SHEET_H) {
        dragOp = makePan();
        return;
      }
      dragOp = { kind: "place", px: sx, py: sy, sx: wx, sy: wy };
      return;
    }

    if (editing) finishTyping();
    if (hit) {
      const wasSel = sel === hit;
      sel = hit;
      const snap = { x: hit.x, y: hit.y };
      dragOp = {
        kind: "move",
        it: hit,
        px: sx,
        py: sy,
        sx: wx,
        sy: wy,
        s0: snap,
        was: wasSel,
        moved: false,
        undo() {
          hit.x = snap.x;
          hit.y = snap.y;
        }
      };
    } else {
      dragOp = makePan();
      dragOp.deselect = true;
      dragOp.sx = wx;
      dragOp.sy = wy;
      dragOp.inSheet = wx > 0 && wy > 0 && wx < SHEET_W && wy < SHEET_H;
    }
    scheduleDraw();
    updateBar();
  });

  uiCanvas.addEventListener("pointermove", (ev) => {
    if (!active) return;
    if (!activePointers.has(ev.pointerId)) {
      if (ev.pointerType === "mouse" && !readOnly) {
        const [wx, wy] = toSheet(ev.clientX, ev.clientY);
        const h = tool === "move" ? pickHandle(ev.clientX, ev.clientY, 11) : null;
        const hit = hitTest(wx, wy, 3);
        uiCanvas.style.cursor = spacePan
          ? "grab"
          : h
          ? h.kind === "rot"
            ? "crosshair"
            : h.kind === "wrap"
            ? "ew-resize"
            : "nwse-resize"
          : tool === "draw"
          ? "crosshair"
          : tool === "type"
          ? "text"
          : hit
          ? "move"
          : "default";
      } else if (readOnly) {
        uiCanvas.style.cursor = "grab";
      }
      return;
    }

    activePointers.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (pinchOp && activePointers.size >= 2) {
      const pts = [...activePointers.values()];
      const d = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
      const mx = (pts[0][0] + pts[1][0]) / 2;
      const my = (pts[0][1] + pts[1][1]) / 2;
      const [wx, wy] = toSheet(pinchOp.mx, pinchOp.my);
      const fz = fitZoom();
      view.z = clamp((view.z * d) / (pinchOp.d || 1), fz * 0.8, Math.max(4, fz * 8));
      view.cx = wx - (mx - winW / 2) / view.z;
      view.cy = wy - (my - winH / 2) / view.z;
      pinchOp.d = d;
      pinchOp.mx = mx;
      pinchOp.my = my;
      syncView();
      return;
    }

    const op = dragOp;
    if (!op) return;
    const sx = ev.clientX;
    const sy = ev.clientY;
    const [wx, wy] = toSheet(sx, sy);
    const thresh = ev.pointerType === "touch" ? 22 : 8;

    if (op.kind === "stroke" && activeStroke) {
      const list = ev.getCoalescedEvents ? ev.getCoalescedEvents() : [ev];
      for (const cev of list.length ? list : [ev]) {
        const [cx, cy] = toSheet(cev.clientX, cev.clientY);
        const pt = clampDrawPt(cx, cy);
        const last = activeStroke.p[activeStroke.p.length - 1];
        if (Math.hypot(pt[0] - last[0], pt[1] - last[1]) > 0.9 / view.z && activeStroke.p.length < 900) {
          activeStroke.p.push([pt[0], pt[1], (activeStroke.pr && cev.pressure) || 0.5]);
        }
      }
      scheduleDraw();
      return;
    }

    if (op.kind === "pan") {
      if (Math.hypot(sx - op.px, sy - op.py) > thresh) op.moved = true;
      if (op.moved) {
        view.cx = op.cx - (sx - op.px) / view.z;
        view.cy = op.cy - (sy - op.py) / view.z;
        syncView();
      }
      return;
    }

    if (op.kind === "place") {
      if (Math.hypot(sx - op.px, sy - op.py) > thresh) {
        dragOp = { kind: "pan", px: op.px, py: op.py, cx: view.cx, cy: view.cy, moved: true };
      }
      return;
    }

    if (!op.moved && Math.hypot(sx - op.px, sy - op.py) < (op.kind === "move" ? thresh : 3)) return;
    op.moved = true;
    const target = op.it;

    if (op.kind === "move") {
      target.x = op.s0.x + (wx - op.sx);
      target.y = op.s0.y + (wy - op.sy);
      target._ok = true;
    } else if (op.kind === "scale") {
      measureNote(target);
      const d = Math.hypot(wx - op.opp[0], wy - op.opp[1]);
      const sc = clamp((op.s0.s * d) / op.d0, 0.25, Math.min(MAX_NOTE_W / target._w, MAX_NOTE_H / target._h, 5));
      target.s = sc;
      const ratio = sc / op.s0.s;
      const cx = op.opp[0] + (op.ctr0[0] - op.opp[0]) * ratio;
      const cy = op.opp[1] + (op.ctr0[1] - op.opp[1]) * ratio;
      target.x = op.s0.x + (cx - op.ctr0[0]);
      target.y = op.s0.y + (cy - op.ctr0[1]);
    } else if (op.kind === "rot") {
      let a = Math.atan2(wy - op.ctr[1], wx - op.ctr[0]) - op.a0;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(a) < 0.07) a = 0;
      const prevCtr = toSheet(...getGeom(target).ctr);
      target.r = a;
      const nextCtr = toSheet(...getGeom(target).ctr);
      target.x += prevCtr[0] - nextCtr[0];
      target.y += prevCtr[1] - nextCtr[1];
    } else if (op.kind === "wrap") {
      const c = Math.cos(target.r);
      const s = Math.sin(target.r);
      if (op.side > 0) {
        const w = ((wx - op.tl[0]) * c + (wy - op.tl[1]) * s) / target.s;
        target.w = clamp(w - 10, 50, Math.min(470, MAX_NOTE_W / target.s - 10));
        target._ok = false;
        measureNote(target);
        anchorTopLeft(target, op.tl);
      } else {
        const w = ((op.tr[0] - wx) * c + (op.tr[1] - wy) * s) / target.s;
        target.w = clamp(w - 10, 50, Math.min(470, MAX_NOTE_W / target.s - 10));
        target._ok = false;
        measureNote(target);
        anchorTopLeft(target, [op.tr[0] - target._w * target.s * c, op.tr[1] - target._w * target.s * s]);
      }
    }
    scheduleDraw();
    updateHint();
  });

  const endPointer = (ev) => {
    if (!activePointers.has(ev.pointerId)) return;
    activePointers.delete(ev.pointerId);
    if (pinchOp) {
      if (activePointers.size < 2) {
        pinchOp = null;
        activePointers.clear();
      }
      return;
    }
    const op = dragOp;
    dragOp = null;
    if (!op) return;
    if (ev.type === "pointercancel") {
      if (op.undo) op.undo();
      activeStroke = null;
      scheduleDraw();
      return;
    }
    if (op.kind === "stroke") {
      if (activeStroke) {
        if (activeStroke.p.length === 1) {
          activeStroke.p.push([activeStroke.p[0][0] + 0.3, activeStroke.p[0][1] + 0.3, activeStroke.p[0][2]]);
        }
        const st = {
          c: activeStroke.c,
          w: activeStroke.w,
          p: activeStroke.p.map((p) => [p[0], p[1], p[2]]),
          e: null,
          pr: activeStroke.pr
        };
        drawItem.q.push(st);
        drawItem._ok = false;
        if (!items.includes(drawItem)) items.push(drawItem);
        activeStroke = null;
        commitChange();
      }
    } else if (op.kind === "focus") {
      focusTa();
    } else if (op.kind === "place") {
      if (editing && !editing.t.trim()) {
        editing.x = clamp(op.sx + editing._w / 2 - 12, 40, SHEET_W - 40);
        editing.y = clamp(op.sy, 40, SHEET_H - 40);
        editing._tl = topLeftOf(editing);
        positionTextarea();
        if (compact) centerTypingMobile();
        focusTa();
      } else {
        if (editing) finishTyping();
        createTextAt(op.sx, op.sy);
        focusTa();
      }
    } else if (op.kind === "pan") {
      if (!op.moved && op.deselect) {
        const autoStart = !items.length && op.inSheet && !readOnly;
        sel = null;
        if (autoStart) {
          createTextAt(op.sx, op.sy);
          focusTa();
        }
      }
    } else if (op.kind === "move") {
      if (op.moved) {
        clampItemBounds(op.it);
        commitChange();
      } else if (op.was && op.it.k === "t") {
        startTyping(op.it);
        focusTa();
      }
    } else if (op.moved) {
      clampItemBounds(op.it);
      commitChange();
    }
    if (["move", "scale", "rot", "wrap"].includes(op.kind)) ensureInView();
    scheduleDraw();
    updateBar();
  };

  uiCanvas.addEventListener("pointerup", endPointer);
  uiCanvas.addEventListener("pointercancel", endPointer);
  uiCanvas.addEventListener("mousedown", (ev) => ev.preventDefault());
  uiCanvas.addEventListener(
    "wheel",
    (ev) => {
      if (!active) return;
      ev.preventDefault();
      if (ev.ctrlKey || ev.metaKey) zoomAt(ev.clientX, ev.clientY, Math.exp(-ev.deltaY * 0.01));
      else {
        view.cx += ev.deltaX / view.z;
        view.cy += ev.deltaY / view.z;
        syncView();
      }
    },
    { passive: false }
  );

  addEventListener("keydown", (ev) => {
    if (!active) return;
    if (ev.key === " " && !editing) {
      spacePan = true;
      ev.preventDefault();
    }
    if (editing) return;
    const mod = ev.metaKey || ev.ctrlKey;
    if (mod && ev.key.toLowerCase() === "z") {
      ev.preventDefault();
      if (ev.shiftKey) redoStep();
      else undoStep();
    } else if (mod && ev.key.toLowerCase() === "y") {
      ev.preventDefault();
      redoStep();
    } else if ((ev.key === "Delete" || ev.key === "Backspace") && sel && !readOnly) {
      ev.preventDefault();
      deleteSelected();
    } else if (ev.key === "Escape") {
      if (drawItem) finishDrawing();
      else if (sel) {
        sel = null;
        scheduleDraw();
        updateBar();
      } else {
        exit();
      }
    } else if (sel && !readOnly && ev.key.startsWith("Arrow")) {
      ev.preventDefault();
      const step = ev.shiftKey ? 10 : 2;
      sel.x += ev.key === "ArrowLeft" ? -step : ev.key === "ArrowRight" ? step : 0;
      sel.y += ev.key === "ArrowUp" ? -step : ev.key === "ArrowDown" ? step : 0;
      clampItemBounds(sel);
      commitChange();
      scheduleDraw();
    } else if (!readOnly) {
      if (ev.key === "v") setTool("move");
      else if (ev.key === "d" || ev.key === "p") setTool("draw");
      else if (ev.key === "t") setTool("type");
    }
  });
  addEventListener("keyup", (ev) => {
    if (ev.key === " ") spacePan = false;
  });

  function undoStep() {
    if (editing) finishTyping();
    if (undo.i > 0) {
      undo.i--;
      applyHistory(undo.stack[undo.i]);
    }
  }
  function redoStep() {
    if (undo.i < undo.stack.length - 1) {
      undo.i++;
      applyHistory(undo.stack[undo.i]);
    }
  }

  function deleteSelected() {
    if (!sel || readOnly) return;
    if (editing === sel) {
      editing = null;
      ta.hidden = true;
      bar.classList.remove("typing");
    }
    if (drawItem === sel) {
      drawItem = null;
      drawBox = null;
    }
    items = items.filter((x) => x !== sel);
    sel = null;
    commitChange();
    scheduleDraw();
    updateBar();
  }

  function setTool(next, skipEdit) {
    if (readOnly) return;
    if (tool === "draw" && next !== "draw") finishDrawing();
    if (next !== "type" && editing) finishTyping();
    tool = next;
    closeFontMenu();
    if ((next === "draw" || next === "type") && pageItems(page).length >= 40) {
      const nextPg = totalPages() - 1;
      if (nextPg !== page) setPage(nextPg);
    }
    if (next === "type" && !skipEdit && sel && sel.k === "t") {
      startTyping(sel);
      setTimeout(focusTa, 0);
    }
    if (next === "draw") sel = null;
    updateBar();
    scheduleDraw();
  }

  function setPage(next) {
    if (editing) finishTyping();
    if (drawItem) finishDrawing();
    page = clamp(next, 0, totalPages() - 1);
    sel = null;
    ghost = null;
    scheduleDraw();
    updateBar();
  }

  function pickInk(idx) {
    inkIdx = idx;
    savePrefs();
    if (editing) {
      editing.c = idx;
      positionTextarea();
      persistLocal(items.map(serializeNote));
    } else if (sel && sel.k === "t") {
      sel.c = idx;
      commitChange();
    }
    updateBar();
    scheduleDraw();
  }

  async function pickFont(idx) {
    fontIdx = idx;
    savePrefs();
    closeFontMenu();
    const f = FONTS[idx];
    const target = editing || (sel && sel.k === "t" ? sel : null);
    await loadFontForText(f.n, (target && target.t) || f.sample || sample || "Happy birthday");
    if (target) {
      const tl = topLeftOf(target);
      target.f = idx;
      target._ok = false;
      measureNote(target);
      anchorTopLeft(target, tl);
      if (editing) {
        target._tl = topLeftOf(target);
        positionTextarea();
        focusTa();
        persistLocal(items.map(serializeNote));
      } else {
        clampItemBounds(target);
        commitChange();
      }
    }
    updateBar();
    scheduleDraw();
  }

  // Render toolbar UI
  const icons = {
    move: '<path d="M5 3l14 7-6 2-2 6z"/>',
    draw: '<path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 6l3 3"/>',
    type: '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>',
    undo: '<path d="M9 7L4 12l5 5"/><path d="M4 12h10a5 5 0 010 10h-2"/>',
    redo: '<path d="M15 7l5 5-5 5"/><path d="M20 12H10a5 5 0 000 10h2"/>',
    del: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
    prev: '<path d="M14 6l-6 6 6 6"/>',
    next: '<path d="M10 6l6 6-6 6"/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'
  };
  const svg = (k) =>
    `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[k]}</svg>`;

  const enFontsHtml = FONTS.map((f, idx) => ({ f, idx }))
    .filter((x) => x.f.group === "en")
    .map(
      ({ f, idx }) =>
        `<button data-font="${idx}" style="font-family:'${f.n}',cursive;font-size:${Math.round(21 * f.k)}px">${sample || "Happy birthday"}<small>${f.n}</small></button>`
    )
    .join("");
  const zhFontsHtml = FONTS.map((f, idx) => ({ f, idx }))
    .filter((x) => x.f.group === "zh")
    .map(
      ({ f, idx }) =>
        `<button data-font="${idx}" style="font-family:'${f.n}',serif;font-size:${Math.round(21 * f.k)}px">${f.sample}<small>${f.label}</small></button>`
    )
    .join("");

  bar.innerHTML = `
    <div class="row main">
      <div class="seg" role="group" aria-label="Tool">
        <button id="t-move" data-tool="move" title="Move (V)">${svg("move")}<span>Move</span></button>
        <button id="t-draw" data-tool="draw" title="Draw (D)">${svg("draw")}<span>Draw</span></button>
        <button id="t-type" data-tool="type" title="Type (T)">${svg("type")}<span>Type</span></button>
      </div>
      <button id="b-undo" class="icon" title="Undo" aria-label="Undo">${svg("undo")}</button>
      <button id="b-redo" class="icon" title="Redo" aria-label="Redo">${svg("redo")}</button>
      <button id="b-del" class="icon" title="Delete note" aria-label="Delete note">${svg("del")}</button>
      <span class="grow"></span>
      <div class="pager" id="pager"><button id="b-prev" class="icon" aria-label="Previous page">${svg("prev")}</button><span id="pg-label">Page 1</span><button id="b-next" class="icon" aria-label="Next page">${svg("next")}</button></div>
      <button id="b-fit" class="icon" title="Fit the sheet" aria-label="Fit the sheet">${svg("fit")}</button>
      <button id="b-done" class="primary">Done</button>
    </div>
    <div class="row sub" id="sub">
      <button id="b-font" class="fontbtn" aria-haspopup="true"></button>
      <div class="sizes" id="sizes" role="group" aria-label="Pen size">${PEN_SIZES.map((_, i) => `<button data-size="${i}" aria-label="Pen size ${i + 1}"><i style="width:${5 + i * 5}px;height:${5 + i * 5}px"></i></button>`).join("")}</div>
      <div class="inks" id="inks" role="group" aria-label="Ink">${INKS.map((ink, i) => `<button data-ink="${i}" title="${ink.n}" aria-label="${ink.n} ink" class="${ink.m ? "metal" : ""}" style="--c:${ink.c}"></button>`).join("")}</div>
      <button id="b-finish" class="ghost">Finish drawing</button>
    </div>
    <div class="fonts" id="fonts" hidden>
      <div class="font-sec">English Handwritten</div>
      <div class="font-grid">${enFontsHtml}</div>
      <div class="font-sec">中文艺术字体 · Chinese Art</div>
      <div class="font-grid">${zhFontsHtml}</div>
    </div>`;

  const $ = (id) => bar.querySelector("#" + id);
  bar.addEventListener("pointerdown", (ev) => {
    if (editing && ev.target.closest("button")) ev.preventDefault();
  });
  bar.addEventListener("click", (ev) => {
    const btn = ev.target.closest("button");
    if (!btn) return;
    if (btn.dataset.tool) setTool(btn.dataset.tool);
    else if (btn.dataset.ink !== undefined) pickInk(+btn.dataset.ink);
    else if (btn.dataset.size !== undefined) {
      sizeIdx = +btn.dataset.size;
      savePrefs();
      updateBar();
    } else if (btn.dataset.font !== undefined) pickFont(+btn.dataset.font);
    else if (btn.id === "b-font") {
      fontsOpen = !fontsOpen;
      $("fonts").hidden = !fontsOpen;
      if (fontsOpen) {
        FONTS.forEach((f) => loadFontForText(f.n, f.sample || sample || "Happy birthday"));
      }
    } else if (btn.id === "b-undo") undoStep();
    else if (btn.id === "b-redo") redoStep();
    else if (btn.id === "b-del") deleteSelected();
    else if (btn.id === "b-prev") setPage(page - 1);
    else if (btn.id === "b-next") setPage(page + 1);
    else if (btn.id === "b-fit") fitSheet();
    else if (btn.id === "b-finish") {
      finishDrawing();
      setTool("move");
    } else if (btn.id === "b-done") {
      if (editing) {
        finishTyping();
        setTool("move");
      } else if (drawItem) {
        finishDrawing();
        setTool("move");
      } else {
        exit();
      }
    }
  });

  function closeFontMenu() {
    if (fontsOpen) {
      fontsOpen = false;
      $("fonts").hidden = true;
    }
  }

  function updateBar() {
    if (!active) return;
    bar.classList.toggle("readonly", readOnly);
    for (const t of ["move", "draw", "type"]) $("t-" + t).classList.toggle("on", tool === t);
    $("b-undo").disabled = undo.i <= 0;
    $("b-redo").disabled = undo.i >= undo.stack.length - 1;
    $("b-del").disabled = !sel;
    const tp = totalPages();
    $("pager").hidden = tp < 2;
    $("pg-label").textContent = `Page ${page + 1} of ${tp}`;
    $("b-prev").disabled = page <= 0;
    $("b-next").disabled = page >= tp - 1;

    const showFont = tool === "type" || (sel && sel.k === "t" && tool === "move");
    $("sub").hidden = readOnly || !(tool === "draw" || showFont);
    $("b-font").hidden = !showFont;
    $("sizes").hidden = tool !== "draw";
    $("b-finish").hidden = !(tool === "draw" && drawItem && drawItem.q.length);

    const curFont = editing ? editing.f : sel && sel.k === "t" ? sel.f : fontIdx;
    const curInk = editing ? editing.c : sel && sel.k === "t" && tool !== "draw" ? sel.c : inkIdx;
    const fObj = FONTS[curFont] || FONTS[0];
    $("b-font").innerHTML = "";
    const span = document.createElement("span");
    span.textContent = fObj.label ? `${fObj.label}` : fObj.n;
    span.style.fontFamily = fontStack(curFont);
    span.style.fontSize = Math.round(18 * fObj.k) + "px";
    $("b-font").append(span, Object.assign(document.createElement("i"), { textContent: "\u25BE" }));

    bar.querySelectorAll("[data-ink]").forEach((el) => el.classList.toggle("on", +el.dataset.ink === curInk));
    bar.querySelectorAll("[data-size]").forEach((el) => el.classList.toggle("on", +el.dataset.size === sizeIdx));
    bar.querySelectorAll("[data-font]").forEach((el) => el.classList.toggle("on", +el.dataset.font === curFont));
    document.documentElement.style.setProperty("--barh", bar.offsetHeight + "px");
    hint.style.visibility = bar.classList.contains("typing") ? "hidden" : "";
    $("b-done").textContent = readOnly ? "Back to Card" : editing || (drawItem && drawItem.q.length) ? "Done" : "Back to Card";
    updateHint();
  }

  function updateHint() {
    let msg = "";
    if (readOnly) msg = "Previewing read-only view. Drag to pan, pinch or scroll to zoom.";
    else if (editing) msg = editing.t.length >= LIMITS.chars ? `That is the ${LIMITS.chars}-character limit.` : "Type in English or Chinese. Pick a font or ink below, then Done.";
    else if (tool === "draw") msg = drawItem && drawItem.q.length ? "Keep drawing inside the dashed box, or Finish drawing." : coarse ? "Draw with your finger. Two fingers pan and zoom." : "Draw with the mouse or a pen.";
    else if (tool === "type") msg = coarse ? "Tap the paper where your note should go." : "Click the paper where your note should go.";
    else if (sel) msg = sel.k === "t" ? "Drag to move. Corners resize, top circle turns, side handles wrap. Click again to edit." : "Drag to move. Corners resize, top circle turns.";
    else if (items.length) msg = "Pick a note to move it, or add another with Draw or Type.";
    else msg = coarse ? "Tap the paper to write, or pick Draw." : "Click the paper to write, or pick Draw.";
    hint.textContent = msg;
  }

  const onResize = () => {
    winW = innerWidth;
    winH = innerHeight;
    if (active) {
      if (editing && compact) centerTypingMobile();
      else syncView();
    }
  };
  addEventListener("resize", onResize);
  if (window.visualViewport) {
    visualViewport.addEventListener("resize", () => {
      if (active && editing && compact) centerTypingMobile();
    });
  }

  function enter() {
    if (active) return;
    active = true;
    arrived = false;
    winW = innerWidth;
    winH = innerHeight;
    tool = "move";
    sel = null;
    ghost = null;
    bar.hidden = false;
    hint.hidden = false;
    updateBar();

    if (!readOnly && items.length) {
      const latest = items.reduce((a, b) => (b.z > a.z ? b : a));
      page = latest.g;
      sel = latest;
      if (compact) focusOn(latest.x, latest.y, Math.min(1.1, (winW - 40) / 380));
      else fitSheet();
    } else if (!readOnly) {
      const spot = findFreeSpot(0) || [SHEET_W / 2, 560];
      page = 0;
      ghost = { g: 0, x: spot[0], y: spot[1] };
      if (compact) focusOn(spot[0], spot[1], Math.min(1, (winW - 40) / 380));
      else fitSheet();
    } else {
      page = 0;
      fitSheet();
    }
    engine.enterSign();
    updateBar();
  }

  function onArrived() {
    if (!active) return;
    arrived = true;
    // Clear baked user notes off the 3D sheet while the 2D overlay owns rendering,
    // so deleting/moving/editing never leaves a frozen copy on the WebGL canvas underneath.
    engine.sheet.commit();
    inkCanvas.hidden = false;
    uiCanvas.hidden = false;
    syncView();
    updateBar();
  }

  function exit() {
    if (!active) return;
    if (editing) finishTyping();
    if (drawItem) finishDrawing();
    active = false;
    arrived = false;
    inkCanvas.hidden = true;
    uiCanvas.hidden = true;
    bar.hidden = true;
    hint.hidden = true;
    closeFontMenu();
    ta.hidden = true;
    paint3D();
    engine.exitSign();
    if (onExit) onExit();
  }

  async function ensureNoteFontsLoaded() {
    const jobs = [];
    for (const it of items) {
      if (it.k === "t") {
        const f = FONTS[it.f] || FONTS[0];
        jobs.push(loadFontForText(f.n, it.t));
      }
    }
    await Promise.all(jobs);
    for (const it of items) it._ok = false;
  }

  async function bakeAllPages() {
    await ensureNoteFontsLoaded();
    const count = pagesUsed();
    const pages = [];
    for (let pg = 0; pg < count; pg++) {
      const list = pageItems(pg);
      const c = mkCanvas(SHEET_W, SHEET_H);
      const ctx = c.getContext("2d");
      for (const it of list) drawNoteItem(ctx, it, false);
      let diffuse = c.toDataURL("image/webp", 0.86);
      if (!diffuse.startsWith("data:image/webp")) diffuse = c.toDataURL("image/png");
      c.width = c.height = 0;

      const hasMetal = list.some((it) =>
        it.k === "t" ? INKS[it.c]?.m : it.q.some((st) => INKS[st.c]?.m)
      );
      let mask = null;
      if (hasMetal) {
        const mc = mkCanvas(SHEET_W / 2, SHEET_H / 2);
        const mctx = mc.getContext("2d");
        mctx.scale(0.5, 0.5);
        for (const it of list) drawNoteItem(mctx, it, true);
        mask = mc.toDataURL("image/png");
        mc.width = mc.height = 0;
      }
      pages.push({ diffuse, mask });
    }
    const flatFallbackNotes = items
      .filter((it) => it.k === "t" && it.t.trim())
      .map((it) => ({ page: it.g + 1, text: it.t }));
    return { pages, flatFallbackNotes };
  }

  function attachEngine(nextEngine) {
    engine = nextEngine;
    if (!active || !arrived) paint3D();
    else engine.sheet.commit();
  }

  function setTheme(nextThemeId) {
    loadThemeNotes(nextThemeId);
    if (!active || !arrived) paint3D();
    else {
      engine.sheet.commit();
      scheduleDraw();
      updateBar();
    }
  }

  function setReadOnly(val) {
    readOnly = !!val;
    if (readOnly) {
      if (editing) finishTyping();
      if (drawItem) finishDrawing();
      sel = null;
      tool = "move";
    }
    updateBar();
    scheduleDraw();
  }

  function setSampleText(txt) {
    bar.querySelectorAll(".fonts .font-grid:first-of-type button").forEach((b) => {
      const small = b.querySelector("small");
      if (b.firstChild && b.firstChild.nodeType === 3) b.firstChild.textContent = txt || "Happy birthday";
      else if (small) b.insertBefore(document.createTextNode(txt || "Happy birthday"), small);
    });
  }

  return {
    enter,
    exit,
    arrived: onArrived,
    paint3D,
    attachEngine,
    setTheme,
    setReadOnly,
    setSampleText,
    ensureNoteFontsLoaded,
    bakeAllPages,
    get active() {
      return active;
    },
    get page() {
      return page;
    },
    pagesUsed,
    setPage(p) {
      page = clamp(p, 0, pagesUsed() - 1);
    },
    get count() {
      return items.length;
    }
  };
}
