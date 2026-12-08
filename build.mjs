// 칸반 플러그인 빌드 — 페이지 두 개(ui/board.js 탭 보드, ui/service.js 명령)를 ESM으로 묶는다.
// @soksak/plugin-api는 앱이 페이지의 import map으로 주므로 번들에서 뺀다.
import { build, context } from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

const opts = {
  entryPoints: { board: "src/host/board.tsx", service: "src/host/service.ts", tree: "src/host/tree.tsx", "board-section": "src/host/board-section.tsx", detail: "src/host/detail.tsx" },
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  jsx: "automatic",
  alias: { "@": path.resolve(root, "src") },
  external: ["@soksak/plugin-api", "@soksak/plugin-api/*"],
  define: { "process.env.NODE_ENV": '"production"' },
  outdir: "ui",
  legalComments: "none",
  logLevel: "info",
};

if (process.argv.includes("--watch")) {
  await (await context(opts)).watch();
} else {
  await build(opts);
}
