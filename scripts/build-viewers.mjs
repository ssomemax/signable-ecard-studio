import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const outDir = path.join(rootDir, "public", "runtime");

fs.mkdirSync(outDir, { recursive: true });

const THEMES = [
  { id: "birthday", sym: "birthdayTheme" },
  { id: "farewell", sym: "farewellTheme" },
  { id: "anniversary", sym: "anniversaryTheme" },
  { id: "baby", sym: "babyTheme" },
  { id: "christmas", sym: "christmasTheme" },
  { id: "newyear", sym: "newyearTheme" }
];

const sharedCoreShimPlugin = {
  name: "shared-core-shim",
  setup(build) {
    build.onResolve({ filter: /^three$/ }, () => ({ path: "three", namespace: "core-shim" }));
    build.onResolve({ filter: /^\.\.\/engine\/(paper|artHelpers|critters)\.js$/ }, (args) => {
      const mod = args.path.match(/\/([^/]+)\.js$/)[1];
      return { path: mod, namespace: "core-shim" };
    });
    build.onLoad({ filter: /.*/, namespace: "core-shim" }, (args) => {
      const prop = args.path === "three" ? "THREE" : args.path;
      return {
        contents: `module.exports = window.__CARD_CORE__.${prop};`,
        loader: "js"
      };
    });
  }
};

function fmtKB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

async function main() {
  const coreOut = path.join(outDir, "viewer-core.js");
  await esbuild.build({
    entryPoints: [path.join(rootDir, "src", "viewer", "viewerCore.js")],
    outfile: coreOut,
    bundle: true,
    minify: true,
    format: "iife",
    target: ["es2020"],
    platform: "browser",
    logLevel: "silent"
  });
  const coreSize = fs.statSync(coreOut).size;
  console.log(`built runtime/viewer-core.js (${fmtKB(coreSize)})`);

  for (const t of THEMES) {
    const themeOut = path.join(outDir, `theme-${t.id}.js`);
    const entrySrc = `import { ${t.sym} } from "./src/themes/${t.id}.js"; window.__CARD_CORE__.registerCardTheme(${t.sym});`;
    await esbuild.build({
      stdin: {
        contents: entrySrc,
        resolveDir: rootDir,
        loader: "js"
      },
      outfile: themeOut,
      bundle: true,
      minify: true,
      format: "iife",
      target: ["es2020"],
      platform: "browser",
      plugins: [sharedCoreShimPlugin],
      logLevel: "silent"
    });
    const tSize = fs.statSync(themeOut).size;
    console.log(`built runtime/theme-${t.id}.js (${fmtKB(tSize)})`);
  }

  const cssOut = path.join(outDir, "viewer.css");
  await esbuild.build({
    entryPoints: [path.join(rootDir, "src", "viewer", "viewer.css")],
    outfile: cssOut,
    minify: true,
    logLevel: "silent"
  });
  const cssSize = fs.statSync(cssOut).size;
  console.log(`built runtime/viewer.css (${fmtKB(cssSize)})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
