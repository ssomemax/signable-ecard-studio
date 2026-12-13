import { VIEWER_DISPLAY_FONTS_HREF, loadFontForText } from "./fonts.js";
import { hasCJK } from "../engine/paper.js";

const runtimeCache = new Map();

async function fetchRuntimeText(url) {
  if (runtimeCache.has(url)) return runtimeCache.get(url);
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Missing standalone runtime asset (${url}). Run "npm run build:viewers" first.`);
  }
  const text = await res.text();
  runtimeCache.set(url, text);
  return text;
}

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeJsonForScript(obj) {
  return JSON.stringify(obj).replace(/<\//g, "<\\/");
}

function hexBg(theme) {
  const n = typeof theme.bg === "number" ? theme.bg : 0x150f0d;
  return "#" + n.toString(16).padStart(6, "0");
}

function buildVarStyle(theme) {
  const vars = theme.ui?.vars || {};
  const parts = [`--bg:${hexBg(theme)}`];
  for (const [k, v] of Object.entries(vars)) {
    const cssKey = k.startsWith("--") ? k : `--${k}`;
    parts.push(`${cssKey}:${v}`);
    if (k === "cta2") parts.push(`--accent:${v}`);
    else if (k === "ctaInk") parts.push(`--cta-ink:${v}`);
    else if (k === "pill") parts.push(`--glass:${v}`);
  }
  return parts.join(";");
}

export async function exportCardToHtml({ theme, editor, copyOverrides = {}, cjkFont = "Ma Shan Zheng", shareOnMobile = false }) {
  // Ensure any CJK characters in custom cover/banner text are loaded before standalone capture/packaging
  const cjkCopyChars = Object.values(copyOverrides || {})
    .filter((v) => typeof v === "string" && hasCJK(v))
    .join("");
  if (cjkCopyChars && cjkFont) {
    await loadFontForText(cjkFont, cjkCopyChars);
  }

  const [viewerCoreJs, themeJs, viewerCss, baked] = await Promise.all([
    fetchRuntimeText("./runtime/viewer-core.js"),
    fetchRuntimeText(`./runtime/theme-${theme.id}.js`),
    fetchRuntimeText("./runtime/viewer.css"),
    editor.bakeAllPages()
  ]);

  const cardTitle = (copyOverrides?.title || theme.title || "Interactive E-Card").trim();
  const payload = {
    version: 1,
    readOnly: true,
    themeId: theme.id,
    title: cardTitle,
    blurb: theme.blurb || "",
    encore: theme.ui?.encore || "Celebrate",
    cjkFont: cjkFont || "Ma Shan Zheng",
    copyOverrides: copyOverrides || {},
    pages: baked.pages,
    flatFallbackNotes: baked.flatFallbackNotes
  };

  const safeJson = escapeJsonForScript(payload);
  const inlineVars = buildVarStyle(theme);
  const fallbackListHtml = baked.flatFallbackNotes.length
    ? baked.flatFallbackNotes
        .map(
          (n) =>
            `<li><span class="fc-pg">Page ${n.page}</span>${escapeHtml(n.text)}</li>`
        )
        .join("")
    : `<li><span class="fc-pg">Card</span>${escapeHtml(theme.blurb || cardTitle)}</li>`;

  const cjkFontLink =
    cjkCopyChars && cjkFont
      ? `\n<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(cjkFont).replace(/%20/g, "+")}&display=swap">`
      : "";

  const html = `<!doctype html>
<html lang="en" style="${escapeHtml(inlineVars)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${escapeHtml(cardTitle)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${VIEWER_DISPLAY_FONTS_HREF}">${cjkFontLink}
<style>${viewerCss}</style>
</head>
<body>
<canvas id="gl" aria-label="Interactive 3D greeting card" tabindex="0"></canvas>
<div id="ui">
  <header id="top">
    <span class="brand">${escapeHtml(cardTitle)}</span>
    <span class="sub">${escapeHtml(theme.blurb || "")}</span>
    <span class="sep"></span>
    <button id="bReset" class="pill" hidden>Reset view</button>
    <button id="bReduced" class="pill" title="Reduce motion">Motion</button>
    <button id="bClose" class="pill" hidden>Close card</button>
  </header>
  <nav id="dock" aria-label="Card controls">
    <button id="bOpen" class="cta">Open the card</button>
    <button id="bRead" hidden>Read notes</button>
    <button id="bEncore" hidden>${escapeHtml(theme.ui?.encore || "Celebrate")}</button>
    <button id="bPrevPage" hidden aria-label="Previous note page">&lsaquo;</button>
    <span id="pageLabel" hidden>Page 1 / 1</span>
    <button id="bNextPage" hidden aria-label="Next note page">&rsaquo;</button>
    <button id="bExitRead" class="cta" hidden>Back to card</button>
  </nav>
</div>
<main id="flatcard" hidden>
  <h1>${escapeHtml(cardTitle)}</h1>
  <p class="fc-note">This device has WebGL unavailable, so here are the notes saved inside this card:</p>
  <ul class="fc-list">${fallbackListHtml}</ul>
</main>
<div id="loading"><div>Unfolding your card...</div></div>
<script id="card-data" type="application/json">${safeJson}<\/script>
<script>${viewerCoreJs}<\/script>
<script>${themeJs}<\/script>
<script>window.__CARD_CORE__&&window.__CARD_CORE__.bootCardViewer();<\/script>
</body>
</html>`;

  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const fileName = `ecard-${theme.id}-${stamp}.html`;
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });

  let shared = false;
  if (shareOnMobile && navigator.share && navigator.canShare) {
    try {
      const file = new File([blob], fileName, { type: "text/html" });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: cardTitle });
        shared = true;
      }
    } catch (err) {
      if (err && err.name === "AbortError") {
        return { html, fileName, sizeBytes: blob.size, pageCount: baked.pages.length, shared: false };
      }
    }
  }

  if (!shared) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 5000);
  }

  return { html, fileName, sizeBytes: blob.size, pageCount: baked.pages.length, shared };
}
