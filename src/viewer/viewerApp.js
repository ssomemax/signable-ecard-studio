import { setActiveCjkFont, hasCJK, clamp } from "../engine/paper.js";
import { createCardEngine } from "../engine/cardEngine.js";
import { getCardTheme } from "./viewerCore.js";

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function hasWebGL(canvas) {
  try {
    return !!(
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false })
    );
  } catch {
    return false;
  }
}

export async function bootCardViewer() {
  const dataEl = document.getElementById("card-data");
  const loading = document.getElementById("loading");
  const flatcard = document.getElementById("flatcard");
  const ui = document.getElementById("ui");
  const canvas = document.getElementById("gl");

  let data = {};
  try {
    data = JSON.parse(dataEl ? dataEl.textContent || "{}" : "{}");
  } catch {}

  const theme = getCardTheme(data.themeId);
  if (!theme || !hasWebGL(canvas)) {
    if (loading) loading.hidden = true;
    if (ui) ui.hidden = true;
    if (flatcard) flatcard.hidden = false;
    return;
  }

  if (data.cjkFont) setActiveCjkFont(data.cjkFont);

  // Wait for Google Fonts (with short timeout so offline playback still starts immediately)
  const fontJobs = [];
  for (const spec of theme.fonts || []) {
    fontJobs.push(document.fonts.load(spec).catch(() => {}));
  }
  const cjkCopyText = Object.values(data.copyOverrides || {})
    .filter((v) => typeof v === "string" && hasCJK(v))
    .join("");
  if (cjkCopyText && data.cjkFont) {
    fontJobs.push(document.fonts.load(`40px "${data.cjkFont}"`, cjkCopyText).catch(() => {}));
  }
  await Promise.race([Promise.all(fontJobs), new Promise((res) => setTimeout(res, 2200))]);

  const rawPages = Array.isArray(data.pages) ? data.pages : [];
  const decodedPages = await Promise.all(
    rawPages.map(async (p) => ({
      diffuse: await loadImage(p?.diffuse),
      mask: await loadImage(p?.mask)
    }))
  );

  const eng = createCardEngine(canvas, theme, {
    copyOverrides: data.copyOverrides || {},
    cjkFont: data.cjkFont
  });
  eng.setInsets({ l: 0, r: 0, t: 0.05, b: 0.12 });

  let curPage = 0;
  let readMode = false;
  const pageCount = Math.max(1, decodedPages.length);

  function applyPage(idx) {
    curPage = clamp(idx, 0, pageCount - 1);
    const pg = decodedPages[curPage];
    if (pg && pg.diffuse) {
      eng.sheet.setBaked(pg.diffuse, pg.mask);
    } else {
      eng.sheet.commit();
    }
    if (pageLabel) {
      pageLabel.textContent = `Page ${curPage + 1} / ${pageCount}`;
    }
    if (bPrevPage) bPrevPage.disabled = curPage <= 0;
    if (bNextPage) bNextPage.disabled = curPage >= pageCount - 1;
  }

  const bOpen = document.getElementById("bOpen");
  const bRead = document.getElementById("bRead");
  const bEncore = document.getElementById("bEncore");
  const bClose = document.getElementById("bClose");
  const bReset = document.getElementById("bReset");
  const bReduced = document.getElementById("bReduced");
  const bPrevPage = document.getElementById("bPrevPage");
  const bNextPage = document.getElementById("bNextPage");
  const pageLabel = document.getElementById("pageLabel");
  const bExitRead = document.getElementById("bExitRead");

  function fitSignZoom() {
    const padX = Math.max(24, innerWidth * 0.06);
    const padY = Math.max(110, innerHeight * 0.18);
    return clamp(Math.min((innerWidth - padX) / 2000, (innerHeight - padY) / 880), 0.14, 1.2);
  }

  function clampView(cx, cy, z) {
    const minZ = fitSignZoom() * 0.85;
    const nz = clamp(z, minZ, 2.0);
    return {
      cx: clamp(cx, 180, 1820),
      cy: clamp(cy, 120, 760),
      z: nz
    };
  }

  function enterReadMode() {
    readMode = true;
    const fz = fitSignZoom();
    eng.setSignView(1000, 440, fz);
    eng.enterSign();
    syncUi(eng.st);
  }

  function exitReadMode() {
    readMode = false;
    eng.exitSign();
    syncUi(eng.st);
  }

  function syncUi(st) {
    const isOpen = st.target > 0;
    if (bOpen) bOpen.hidden = isOpen || readMode;
    if (bRead) bRead.hidden = !isOpen || readMode;
    if (bEncore) bEncore.hidden = !isOpen || readMode;
    if (bClose) bClose.hidden = !isOpen;
    if (bReset) bReset.hidden = !isOpen || readMode;
    if (bReduced) {
      bReduced.classList.toggle("on", !!st.reduced);
      bReduced.textContent = st.reduced ? "Motion: Off" : "Motion";
    }
    const multiPage = pageCount > 1;
    if (bPrevPage) bPrevPage.hidden = !readMode || !multiPage;
    if (bNextPage) bNextPage.hidden = !readMode || !multiPage;
    if (pageLabel) pageLabel.hidden = !readMode || !multiPage;
    if (bExitRead) bExitRead.hidden = !readMode;
  }

  applyPage(0);
  syncUi(eng.st);
  eng.on("state", (st) => {
    if (st.signTarget === 0 && readMode && st.sign === 0) readMode = false;
    syncUi(st);
  });

  if (bOpen) bOpen.addEventListener("click", () => eng.open());
  if (bClose) {
    bClose.addEventListener("click", () => {
      readMode = false;
      eng.close();
    });
  }
  if (bRead) bRead.addEventListener("click", enterReadMode);
  if (bExitRead) bExitRead.addEventListener("click", exitReadMode);
  if (bEncore) bEncore.addEventListener("click", () => eng.celebrate());
  if (bReset) bReset.addEventListener("click", () => eng.orbit(0, 0, 1));
  if (bReduced) bReduced.addEventListener("click", () => eng.setReduced(!eng.st.reduced));

  if (bPrevPage) {
    bPrevPage.addEventListener("click", () => {
      if (curPage <= 0) return;
      const target = curPage - 1;
      eng.flipDoors(() => applyPage(target));
      if (readMode) applyPage(target);
    });
  }
  if (bNextPage) {
    bNextPage.addEventListener("click", () => {
      if (curPage >= pageCount - 1) return;
      const target = curPage + 1;
      eng.flipDoors(() => applyPage(target));
      if (readMode) applyPage(target);
    });
  }

  // Overhead pan / pinch-zoom / wheel zoom / double-tap zoom when in readMode
  const ptrs = new Map();
  let pinchDist0 = 0;
  let pinchZoom0 = 1;
  let lastTapAt = 0;

  canvas.addEventListener("pointerdown", (ev) => {
    if (!readMode) return;
    ptrs.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (ptrs.size === 2) {
      const vals = [...ptrs.values()];
      pinchDist0 = Math.max(1, Math.hypot(vals[0][0] - vals[1][0], vals[0][1] - vals[1][1]));
      pinchZoom0 = eng.signView.z;
    } else if (ptrs.size === 1) {
      const now = performance.now();
      if (now - lastTapAt < 300) {
        const fit = fitSignZoom();
        const zoomingIn = eng.signView.z < fit * 1.45;
        const next = clampView(eng.signView.cx, eng.signView.cy, zoomingIn ? fit * 1.85 : fit);
        eng.setSignView(next.cx, next.cy, next.z);
        lastTapAt = 0;
      } else {
        lastTapAt = now;
      }
    }
    try {
      canvas.setPointerCapture(ev.pointerId);
    } catch {}
  });

  canvas.addEventListener("pointermove", (ev) => {
    if (!readMode || !ptrs.has(ev.pointerId)) return;
    const prev = ptrs.get(ev.pointerId);
    const dx = ev.clientX - prev[0];
    const dy = ev.clientY - prev[1];
    ptrs.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (ptrs.size === 2) {
      const vals = [...ptrs.values()];
      const d = Math.hypot(vals[0][0] - vals[1][0], vals[0][1] - vals[1][1]);
      const next = clampView(eng.signView.cx, eng.signView.cy, (pinchZoom0 * d) / pinchDist0);
      eng.setSignView(next.cx, next.cy, next.z);
    } else if (ptrs.size === 1) {
      const next = clampView(
        eng.signView.cx - dx / eng.signView.z,
        eng.signView.cy - dy / eng.signView.z,
        eng.signView.z
      );
      eng.setSignView(next.cx, next.cy, next.z);
    }
  });

  const endPtr = (ev) => {
    ptrs.delete(ev.pointerId);
  };
  canvas.addEventListener("pointerup", endPtr);
  canvas.addEventListener("pointercancel", endPtr);

  canvas.addEventListener(
    "wheel",
    (ev) => {
      if (!readMode) return;
      ev.preventDefault();
      const next = clampView(
        eng.signView.cx,
        eng.signView.cy,
        eng.signView.z * Math.exp(-ev.deltaY * 0.0014)
      );
      eng.setSignView(next.cx, next.cy, next.z);
    },
    { passive: false }
  );

  window.addEventListener("resize", () => {
    if (readMode) {
      const next = clampView(eng.signView.cx, eng.signView.cy, Math.max(eng.signView.z, fitSignZoom()));
      eng.setSignView(next.cx, next.cy, next.z);
    }
  });

  window.addEventListener("keydown", (ev) => {
    if (ev.key === " " || ev.key === "Enter") {
      ev.preventDefault();
      if (readMode) exitReadMode();
      else eng.toggle();
    } else if (ev.key === "Escape") {
      if (readMode) exitReadMode();
      else if (eng.st.target > 0) eng.close();
    }
  });

  if (loading) loading.hidden = true;
}
