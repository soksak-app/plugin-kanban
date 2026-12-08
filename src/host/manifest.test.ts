// plugin.json의 exposes.commands는 명령 카탈로그에서, exposes.status는 statuses.ts에서 만든다. 어긋나면 실패하고, UPDATE_MANIFEST=1이면 다시 쓴다.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { createMarkdownStore } from "@/flowmark/store";
import { DATA } from "./shared";
import { collectCommands, commandDeclarations, PLUGIN_ID } from "./exposes";
import { STATUS_DECLARATIONS } from "./statuses";

const FILE = path.resolve(__dirname, "../../plugin.json");

describe("plugin.json", () => {
  const manifest = JSON.parse(fs.readFileSync(FILE, "utf8"));
  const store = createMarkdownStore({ call: async () => ({}), onChanged: () => () => {} });
  const declared = commandDeclarations(collectCommands(store));

  it("exposes.commands는 명령 카탈로그와 같다", () => {
    if (process.env.UPDATE_MANIFEST === "1") {
      manifest.exposes.commands = declared;
      // The statuses are the projections of the service and the view of the tab, which statuses.test.ts checks.
      manifest.exposes.status = STATUS_DECLARATIONS;
      fs.writeFileSync(FILE, JSON.stringify(manifest, null, 2) + "\n");
    }
    expect(manifest.exposes.commands).toEqual(declared);
  });

  it("명령 이름은 kanban.<소문자·숫자·점·하이픈>", () => {
    expect(manifest.id).toBe(PLUGIN_ID);
    for (const c of declared) expect(c.name).toMatch(/^kanban\.[a-z0-9.-]+$/);
  });
});

it("plugin.json data matches the shared ui state", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, "../../plugin.json"), "utf8"));
  expect(manifest.data).toEqual(DATA);
});
