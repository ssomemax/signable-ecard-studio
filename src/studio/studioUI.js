import { CJK_DISPLAY_FONTS } from "./fonts.js";
import { getThemeThumb } from "./thumbnails.js";

export function createStudioUI({
  dom,
  themes,
  themeOrder,
  initialState,
  onSelectTheme,
  onApplyCopy,
  onResetCopy,
  onSelectCjkFont,
  onTogglePreview,
  onExport,
  onDrawerToggle
}) {
  const drawer = dom.drawer;
  const toggleBtn = dom.studioBtn;
  const previewBtn = dom.previewBtn;
  const exportBtn = dom.exportBtn;
  const closeDrawerBtn = dom.drawerClose;
  const themeGrid = dom.themeGrid;
  const copyForm = dom.copyForm;
  const tabBtns = drawer.querySelectorAll(".st-tab");
  const panelThemes = dom.panelThemes;
  const panelText = dom.panelText;

  let currentTheme = themes[initialState.themeId] || themes[themeOrder[0]];
  let currentCopy = { ...(initialState.copyOverrides || {}) };
  let currentCjkFont = initialState.cjkFont || CJK_DISPLAY_FONTS[0].n;
  let previewOn = false;
  let drawerOpen = matchMedia("(min-width: 960px)").matches;
  let activeTab = "themes";

  function syncDrawerVis() {
    const show = drawerOpen && !previewOn;
    drawer.hidden = !show;
    document.body.classList.toggle("drawer-open", show);
    if (toggleBtn) toggleBtn.classList.toggle("on", show);
    if (onDrawerToggle) onDrawerToggle(show);
  }

  function setTab(tab) {
    activeTab = tab;
    tabBtns.forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    panelThemes.hidden = tab !== "themes";
    panelText.hidden = tab !== "text";
  }

  tabBtns.forEach((b) => {
    b.addEventListener("click", () => setTab(b.dataset.tab));
  });

  if (toggleBtn) {
    toggleBtn.addEventListener("click", () => {
      if (previewOn) return;
      drawerOpen = !drawerOpen;
      syncDrawerVis();
    });
  }

  if (closeDrawerBtn) {
    closeDrawerBtn.addEventListener("click", () => {
      drawerOpen = false;
      syncDrawerVis();
    });
  }

  if (previewBtn) {
    previewBtn.addEventListener("click", () => {
      if (onTogglePreview) onTogglePreview(!previewOn);
    });
  }

  if (exportBtn) {
    exportBtn.addEventListener("click", () => {
      if (onExport) onExport();
    });
  }

  function renderThemeGrid() {
    themeGrid.innerHTML = "";
    for (const id of themeOrder) {
      const t = themes[id];
      if (!t) continue;
      const card = document.createElement("button");
      card.type = "button";
      card.className = "st-theme-card" + (t.id === currentTheme.id ? " on" : "");
      card.dataset.themeId = t.id;

      const thumbWrap = document.createElement("div");
      thumbWrap.className = "st-thumb";
      const img = document.createElement("img");
      img.src = getThemeThumb(t.id);
      img.alt = t.label;
      img.loading = "lazy";
      thumbWrap.appendChild(img);

      const badge = document.createElement("span");
      badge.className = "st-tag";
      badge.textContent = t.id === "christmas" || t.id === "newyear" ? "New" : "3D";
      if (t.id === "christmas" || t.id === "newyear") thumbWrap.appendChild(badge);

      const meta = document.createElement("div");
      meta.className = "st-theme-meta";
      const nameEl = document.createElement("strong");
      nameEl.textContent = t.label;
      const blurbEl = document.createElement("span");
      blurbEl.textContent = t.blurb;
      meta.append(nameEl, blurbEl);

      card.append(thumbWrap, meta);
      card.addEventListener("click", () => {
        if (onSelectTheme) onSelectTheme(t.id);
      });
      themeGrid.appendChild(card);
    }
  }

  function renderCopyForm() {
    copyForm.innerHTML = "";

    // Chinese Art Font picker for custom CJK cover / stage text
    const fontSec = document.createElement("div");
    fontSec.className = "st-field";
    const fontLbl = document.createElement("label");
    fontLbl.textContent = "Chinese Art Font (for CJK custom text)";
    const fontPills = document.createElement("div");
    fontPills.className = "st-cjk-grid";

    for (const f of CJK_DISPLAY_FONTS) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "st-cjk-btn" + (f.n === currentCjkFont ? " on" : "");
      b.dataset.font = f.n;
      const sample = document.createElement("span");
      sample.className = "st-cjk-sample";
      sample.style.fontFamily = `"${f.n}", serif`;
      sample.textContent = f.sample || "福";
      const sub = document.createElement("small");
      sub.textContent = `${f.n} (${f.label})`;
      b.append(sample, sub);
      b.addEventListener("click", () => {
        currentCjkFont = f.n;
        fontPills.querySelectorAll(".st-cjk-btn").forEach((el) => el.classList.toggle("on", el.dataset.font === f.n));
        if (onSelectCjkFont) onSelectCjkFont(f.n);
      });
      fontPills.appendChild(b);
    }
    fontSec.append(fontLbl, fontPills);
    copyForm.appendChild(fontSec);

    const fields = currentTheme.editableFields || [];
    const inputs = new Map();

    for (const fld of fields) {
      const wrap = document.createElement("div");
      wrap.className = "st-field";
      const lbl = document.createElement("label");
      lbl.htmlFor = `st-fld-${fld.key}`;
      lbl.textContent = fld.label;

      const inp = document.createElement("input");
      inp.id = `st-fld-${fld.key}`;
      inp.type = "text";
      inp.maxLength = fld.max || 48;
      inp.placeholder = currentTheme.copy?.[fld.key] || "";
      inp.value = currentCopy[fld.key] ?? "";
      inputs.set(fld.key, inp);

      wrap.append(lbl, inp);
      copyForm.appendChild(wrap);
    }

    const actions = document.createElement("div");
    actions.className = "st-copy-actions";

    const applyBtn = document.createElement("button");
    applyBtn.type = "submit";
    applyBtn.className = "cta";
    applyBtn.textContent = "Apply to Card";

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "pill";
    resetBtn.textContent = "Reset Copy";
    resetBtn.addEventListener("click", () => {
      for (const [, inp] of inputs) inp.value = "";
      currentCopy = {};
      if (onResetCopy) onResetCopy();
    });

    actions.append(applyBtn, resetBtn);
    copyForm.appendChild(actions);

    copyForm.onsubmit = (ev) => {
      ev.preventDefault();
      const next = {};
      for (const [key, inp] of inputs) {
        const val = inp.value.trim();
        if (val && val !== currentTheme.copy?.[key]) {
          next[key] = val;
        }
      }
      currentCopy = next;
      if (onApplyCopy) onApplyCopy(next);
    };
  }

  renderThemeGrid();
  renderCopyForm();
  setTab(activeTab);
  syncDrawerVis();

  return {
    setTheme(theme, copyOverrides = {}, cjkFont) {
      currentTheme = theme;
      currentCopy = { ...(copyOverrides || {}) };
      if (cjkFont) currentCjkFont = cjkFont;
      renderThemeGrid();
      renderCopyForm();
    },
    setPreview(on) {
      previewOn = !!on;
      document.body.classList.toggle("preview-mode", previewOn);
      if (previewBtn) {
        previewBtn.textContent = previewOn ? "Exit Preview" : "Preview";
        previewBtn.classList.toggle("on", previewOn);
      }
      if (toggleBtn) toggleBtn.hidden = previewOn;
      syncDrawerVis();
    },
    setExporting(on) {
      if (!exportBtn) return;
      exportBtn.disabled = !!on;
      exportBtn.textContent = on ? "Exporting..." : "Export HTML";
    },
    setOpen(open) {
      drawerOpen = !!open;
      syncDrawerVis();
    },
    isOpen() {
      return drawerOpen && !previewOn;
    }
  };
}
