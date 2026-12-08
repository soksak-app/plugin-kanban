// The esbuild options of the pages: one ES module entry per page in ui/, and the code that more than one page imports, React above all,
// in shared chunks under ui/chunks/ that the entries import. @soksak/plugin-api는 앱이 페이지의 import map으로 주므로 번들에서 뺀다.
import path from "node:path";

/** The options for the plugin folder root. */
export function buildOptions(root) {
  return {
    entryPoints: {
      board: path.join(root, "src/host/board.tsx"),
      service: path.join(root, "src/host/service.ts"),
      tree: path.join(root, "src/host/tree.tsx"),
      "board-section": path.join(root, "src/host/board-section.tsx"),
      detail: path.join(root, "src/host/detail.tsx"),
    },
    bundle: true,
    format: "esm",
    splitting: true,
    chunkNames: "chunks/[name]-[hash]",
    platform: "browser",
    target: "es2022",
    jsx: "automatic",
    alias: { "@": path.resolve(root, "src") },
    external: ["@soksak/plugin-api", "@soksak/plugin-api/*"],
    define: { "process.env.NODE_ENV": '"production"' },
    outdir: path.join(root, "ui"),
    legalComments: "none",
    logLevel: "info",
  };
}
