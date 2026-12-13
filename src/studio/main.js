import { THEMES, THEME_ORDER } from "../themes/index.js";
import { createCardEngine } from "../engine/cardEngine.js";
import { hasCJK, setActiveCjkFont } from "../engine/paper.js";
import { loadFontForText } from "./fonts.js";
import { createStudioEditor } from "./editor.js";
import { createStudioUI } from "./studioUI.js";
import { exportCardToHtml } from "./exporter.js";

const STUDIO_STATE_KEY = "ecard.studio.state.v2";

function loadStudioState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STUDIO_STATE_KEY) || "null");
    if (raw && typeof raw === "object") {
      return {
        themeId: THEMES[raw.themeId] ? raw.themeId : "birthday",
        cjkFont: typeof raw.cjkFont === "string" && raw.cjkFont ? raw.cjkFont : "Ma Shan Zheng",
        copyByTheme: raw.copyByTheme && typeof raw.copyByTheme === "object" ? raw.copyByTheme : {}
      };
    }
  } catch {}
  return { themeId: "birthday", cjkFont: "Ma Shan Zheng", copyByTheme: {} };
}

function saveStudioState(state) {
  try {
    localStorage.setItem(STUDIO_STATE_KEY, JSON.stringify(state));
  } catch {}
}

function hasWebGL(canvas) {
  try {
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false });
    return !!gl;
  } catch {
    return false;
  }
}

async function waitThemeFonts(theme, copyOverrides, cjkFont) {
  const jobs = [];
  for (const spec of theme.fonts || []) {
    jobs.push(document.fonts.load(spec).catch(() => {}));
  }
  const cjkText = Object.values(copyOverrides || {})
    .filter((v) => typeof v === "string" && hasCJK(v))
    .join("");
  if (cjkText && cjkFont) {
    jobs.push(loadFontForText(cjkFont, cjkText));
  }
  await Promise.race([Promise.all(jobs), new Promise((res) => setTimeout(res, 2500))]);
}

let appliedCssVars = [];
function applyThemeVars(theme) {
  const root = document.documentElement;
  for (const k of appliedCssVars) root.style.removeProperty(k);
  appliedCssVars = [];

  const bgHex = "#" + (typeof theme.bg === "number" ? theme.bg : 0x150f0d).toString(16).padStart(6, "0");
  root.style.setProperty("--bg", bgHex);
  appliedCssVars.push("--bg");

  for (const [k, v] of Object.entries(theme.ui?.vars || {})) {
    const cssKey = k.startsWith("--") ? k : `--${k}`;
    root.style.setProperty(cssKey, String(v));
    appliedCssVars.push(cssKey);
    if (k === "cta2") {
      root.style.setProperty("--accent", String(v));
      appliedCssVars.push("--accent");
    } else if (k === "ctaInk") {
      root.style.setProperty("--cta-ink", String(v));
      appliedCssVars.push("--cta-ink");
    } else if (k === "pill") {
      root.style.setProperty("--glass", String(v));
      appliedCssVars.push("--glass");
    }
  }
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

async function boot() {
  let canvas = document.getElementById("gl");
  const loading = document.getElementById("loading");
  const flatcard = document.getElementById("flatcard");
  const toastEl = document.getElementById("toast");

  if (!hasWebGL(canvas)) {
    loading.hidden = true;
    flatcard.hidden = false;
    document.getElementById("ui").hidden = true;
    return;
  }

  const dom = {
    ink: document.getElementById("ink"),
    ui: document.getElementById("uiCanvas"),
    ta: document.getElementById("ta"),
    bar: document.getElementById("bar"),
    hint: document.getElementById("hint"),
    drawer: document.getElementById("studioDrawer"),
    drawerClose: document.getElementById("bDrawerClose"),
    studioBtn: document.getElementById("bStudioToggle"),
    previewBtn: document.getElementById("bPreviewToggle"),
    exportBtn: document.getElementById("bExportHtml"),
    themeGrid: document.getElementById("themeGrid"),
    copyForm: document.getElementById("copyForm"),
    panelThemes: document.getElementById("panelThemes"),
    panelText: document.getElementById("panelText")
  };

  const bOpen = document.getElementById("bOpen");
  const bClose = document.getElementById("bClose");
  const bSign = document.getElementById("bSign");
  const bEncore = document.getElementById("bEncore");
  const bReset = document.getElementById("bReset");
  const bReduced = document.getElementById("bReduced");
  const brandEl = document.querySelector("#top .brand");
  const subEl = document.querySelector("#top .sub");

  let toastTimer = 0;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("on"), 2800);
  }

  const state = loadStudioState();
  const urlTheme = new URLSearchParams(location.search).get("theme");
  if (urlTheme && THEMES[urlTheme]) state.themeId = urlTheme;

  setActiveCjkFont(state.cjkFont);

  let currentTheme = THEMES[state.themeId] || THEMES.birthday;
  let previewOn = false;
  let drawerOpen = matchMedia("(min-width: 960px)").matches;
  let eng = null;
  let editor = null;
  let switching = false;

  const currentCopy = () => state.copyByTheme[currentTheme.id] || {};

  function updateHeaderText() {
    const customTitle = currentCopy().title;
    const title = customTitle && customTitle.trim() ? customTitle.trim() : currentTheme.title;
    brandEl.textContent = title;
    subEl.textContent = currentTheme.blurb || "";
    bEncore.textContent = currentTheme.ui?.encore || "Celebrate";
    document.title = `${title} — E-Card Studio`;
  }

  function updateEngineInsets() {
    if (!eng) return;
    const desktopDrawer = drawerOpen && !previewOn && innerWidth >= 960;
    eng.setInsets({
      l: desktopDrawer ? 0.02 : 0,
      r: desktopDrawer ? Math.min(0.36, 336 / Math.max(innerWidth, 1)) : 0,
      t: 0.05,
      b: 0.12
    });
  }

  function syncDock(st) {
    if (!st) return;
    const isOpen = st.target > 0;
    const inSign = editor ? editor.active : false;
    bOpen.hidden = isOpen || inSign;
    bSign.hidden = !isOpen || inSign;
    bEncore.hidden = !isOpen || inSign;
    bClose.hidden = !isOpen || inSign;
    bReset.hidden = !isOpen || inSign;
    if (bReduced) {
      bReduced.classList.toggle("on", !!st.reduced);
      bReduced.textContent = st.reduced ? "Motion: Off" : "Motion";
    }
    if (previewOn) {
      bSign.textContent = "Read notes";
    } else {
      const cnt = editor ? editor.count : 0;
      bSign.textContent = cnt ? `Sign · ${cnt}` : "Sign the card";
    }
    document.body.classList.toggle("signing", inSign);
  }

  function wireEngineEvents(targetEngine) {
    targetEngine.on("state", (st) => {
      syncDock(st);
      if (st.sign === 1 && editor && editor.active) {
        editor.arrived();
      }
    });
  }

  applyThemeVars(currentTheme);
  updateHeaderText();
  await waitThemeFonts(currentTheme, currentCopy(), state.cjkFont);

  eng = createCardEngine(canvas, currentTheme, {
    copyOverrides: currentCopy(),
    cjkFont: state.cjkFont
  });
  wireEngineEvents(eng);

  editor = createStudioEditor({
    eng,
    dom,
    themeId: currentTheme.id,
    sample: currentTheme.ui?.sample || "Happy birthday",
    onExit() {
      document.body.classList.remove("signing");
      syncDock(eng.st);
      updateEngineInsets();
    },
    onCountChange() {
      syncDock(eng.st);
    },
    toast
  });

  editor.paint3D();
  updateEngineInsets();
  syncDock(eng.st);
  loading.hidden = true;

  async function rebuildCurrentEngine({ preserveOpen = true, nextThemeId = currentTheme.id } = {}) {
    if (switching) return;
    switching = true;
    try {
      const wasOpen = preserveOpen && eng ? eng.st.target > 0 : false;
      if (editor && editor.active) {
        editor.exit();
      }
      currentTheme = THEMES[nextThemeId] || THEMES.birthday;
      state.themeId = currentTheme.id;
      saveStudioState(state);
      setActiveCjkFont(state.cjkFont);

      applyThemeVars(currentTheme);
      updateHeaderText();
      editor.setSampleText(currentTheme.ui?.sample || "Happy birthday");
      studioUI.setTheme(currentTheme, currentCopy(), state.cjkFont);

      await waitThemeFonts(currentTheme, currentCopy(), state.cjkFont);

      if (eng) {
        eng.dispose();
        eng = null;
      }

      const fresh = document.createElement("canvas");
      fresh.id = "gl";
      fresh.tabIndex = 0;
      fresh.setAttribute("aria-label", "Interactive 3D greeting card");
      canvas.replaceWith(fresh);
      canvas = fresh;

      eng = createCardEngine(canvas, currentTheme, {
        copyOverrides: currentCopy(),
        cjkFont: state.cjkFont
      });
      wireEngineEvents(eng);
      editor.attachEngine(eng);
      editor.setTheme(currentTheme.id);
      updateEngineInsets();

      if (wasOpen) {
        eng.jump(1, 0);
      }
      syncDock(eng.st);
    } finally {
      switching = false;
    }
  }

  const studioUI = createStudioUI({
    dom,
    themes: THEMES,
    themeOrder: THEME_ORDER,
    initialState: {
      themeId: currentTheme.id,
      copyOverrides: currentCopy(),
      cjkFont: state.cjkFont
    },
    async onSelectTheme(id) {
      if (id === currentTheme.id) return;
      await rebuildCurrentEngine({ preserveOpen: eng ? eng.st.target > 0 : true, nextThemeId: id });
      if (eng && eng.st.target === 0) eng.open();
      toast(`Switched to ${THEMES[id].label}`);
    },
    async onApplyCopy(nextCopy) {
      state.copyByTheme[currentTheme.id] = nextCopy;
      saveStudioState(state);
      await rebuildCurrentEngine({ preserveOpen: eng ? eng.st.target > 0 : true });
      toast("Updated card text");
    },
    async onResetCopy() {
      delete state.copyByTheme[currentTheme.id];
      saveStudioState(state);
      await rebuildCurrentEngine({ preserveOpen: eng ? eng.st.target > 0 : true });
      toast("Reset theme text to defaults");
    },
    async onSelectCjkFont(fontName) {
      state.cjkFont = fontName;
      setActiveCjkFont(fontName);
      saveStudioState(state);
      const cjkText = Object.values(currentCopy())
        .filter((v) => typeof v === "string" && hasCJK(v))
        .join("");
      if (cjkText) {
        await rebuildCurrentEngine({ preserveOpen: eng ? eng.st.target > 0 : true });
      }
      toast(`Chinese art font: ${fontName}`);
    },
    onTogglePreview(nextPreview) {
      previewOn = !!nextPreview;
      if (editor.active && !previewOn) {
        editor.setReadOnly(false);
      } else {
        editor.setReadOnly(previewOn);
      }
      studioUI.setPreview(previewOn);
      updateEngineInsets();
      syncDock(eng.st);
      toast(previewOn ? "Preview mode (read-only)" : "Studio editing restored");
    },
    async onExport() {
      try {
        studioUI.setExporting(true);
        const isMobile = matchMedia("(pointer:coarse)").matches && innerWidth < 768;
        const res = await exportCardToHtml({
          theme: currentTheme,
          editor,
          copyOverrides: currentCopy(),
          cjkFont: state.cjkFont,
          shareOnMobile: isMobile
        });
        toast(
          res.shared
            ? `Shared ${res.fileName} (${formatBytes(res.sizeBytes)})`
            : `Exported ${res.fileName} (${formatBytes(res.sizeBytes)})`
        );
      } catch (err) {
        toast(err?.message || "Export failed");
      } finally {
        studioUI.setExporting(false);
      }
    },
    onDrawerToggle(open) {
      drawerOpen = !!open;
      updateEngineInsets();
    }
  });

  window.addEventListener("resize", updateEngineInsets);

  bOpen.addEventListener("click", () => {
    if (eng) eng.open();
  });

  bClose.addEventListener("click", () => {
    if (eng) eng.close();
  });

  bSign.addEventListener("click", () => {
    if (!eng || switching) return;
    if (eng.st.target === 0) eng.open();
    editor.setReadOnly(previewOn);
    document.body.classList.add("signing");
    editor.enter();
    syncDock(eng.st);
  });

  bEncore.addEventListener("click", () => {
    if (eng) eng.celebrate();
  });

  bReset.addEventListener("click", () => {
    if (!eng) return;
    eng.orbit(0, 0, 1);
  });

  bReduced.addEventListener("click", () => {
    if (!eng) return;
    eng.setReduced(!eng.st.reduced);
  });

  window.addEventListener("keydown", (ev) => {
    if (ev.target && /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName)) return;
    if (editor && editor.active) return;
    if (ev.key === " " || ev.key === "Enter") {
      ev.preventDefault();
      if (eng) eng.toggle();
    } else if (ev.key === "Escape" && eng && eng.st.target > 0) {
      eng.close();
    }
  });

  // Expose light test hook for automated checks if needed
  window.__STUDIO__ = {
    get themeId() {
      return currentTheme.id;
    },
    get engine() {
      return eng;
    },
    get editor() {
      return editor;
    },
    switchTheme: (id) => rebuildCurrentEngine({ preserveOpen: eng ? eng.st.target > 0 : true, nextThemeId: id }),
    exportHtml: () => exportCardToHtml({ theme: currentTheme, editor, copyOverrides: currentCopy(), cjkFont: state.cjkFont })
  };
}

boot();
