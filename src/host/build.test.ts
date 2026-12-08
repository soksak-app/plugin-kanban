// The pages share one copy of the code that more than one of them imports, React above all: esbuild splits it into chunks that each page
// imports as an ES module, so the web content process of the plugin loads each shared module once.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildOptions } from "../../scripts/build-options.mjs";

const root = path.resolve(__dirname, "../..");

describe("the build of the pages", () => {
  const opts = buildOptions(root);

  it("splits the code that the pages share into chunks of ES modules", () => {
    expect(opts.format).toBe("esm");
    expect(opts.splitting).toBe(true);
    expect(opts.chunkNames).toBe("chunks/[name]-[hash]");
    expect(opts.outdir).toBe(path.join(root, "ui"));
  });

  it("builds one entry for each page that loads it as a module", () => {
    const pages = fs.readdirSync(path.join(root, "ui")).filter((f) => f.endsWith(".html"));
    const loaded = pages.map((p) => /<script type="module" src="\.\/([\w-]+)\.js"><\/script>/.exec(fs.readFileSync(path.join(root, "ui", p), "utf8"))?.[1]).sort();
    expect(Object.keys(opts.entryPoints).sort()).toEqual(loaded);
  });

  it("keeps the chunks out of git as the entries", () => {
    expect(fs.readFileSync(path.join(root, ".gitignore"), "utf8")).toMatch(/^ui\/chunks\/$/m);
  });
});
