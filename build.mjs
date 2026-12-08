// 칸반 플러그인 빌드 — 페이지 다섯 개(탭 보드, 섹션 셋, service)를 ESM으로 묶고, 페이지가 같이 쓰는 코드는 ui/chunks/로 나눈다
// (scripts/build-options.mjs).
import { build, context } from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildOptions } from "./scripts/build-options.mjs";

const opts = buildOptions(path.dirname(fileURLToPath(import.meta.url)));

if (process.argv.includes("--watch")) {
  await (await context(opts)).watch();
} else {
  await build(opts);
}
