// The event catalog of the plugin (core docs/spec/logging.md#catalog, docs/spec/plugins.md#pluginjson `events`): plugin.json names
// events.json, the release holds it, and every record that a page stores through runtime.log.<level>(name, fields) is a declared event
// plugin.kanban.<name> of that level, whose declared fields the record carries; every declared event has such a record.
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(__dirname, "../..");
const read = (file: string) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));

const LEVELS = ["error", "warn", "info", "debug", "trace"];
const CLASSES = ["lifecycle", "input", "call", "io", "frame"];

/** The source files of the pages: every .ts and .tsx under src that is not a test. */
function sources(dir = path.join(root, "src")): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return sources(file);
    return /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) && !entry.name.endsWith(".d.ts") ? [file] : [];
  });
}

/** Each record site runtime.log.<level>("<name>", { <fields> ... }) of the sources, with the names of its literal fields. */
function records(): { level: string; name: string; fields: string[]; at: string }[] {
  const out: { level: string; name: string; fields: string[]; at: string }[] = [];
  for (const file of sources()) {
    const text = fs.readFileSync(file, "utf8");
    for (const m of text.matchAll(/runtime\.log\.(\w+)\("([^"]+)",\s*\{([^}]*)\}/g)) {
      const fields = m[3]
        .split(",")
        .map((part) => part.trim())
        .filter((part) => part !== "" && !part.startsWith("..."))
        .map((part) => part.split(":")[0].trim());
      out.push({ level: m[1], name: m[2], fields, at: path.relative(root, file) });
    }
  }
  return out;
}

describe("event catalog", () => {
  it("is named by plugin.json and held by the release", () => {
    expect(read("plugin.json").events).toBe("events.json");
    expect(read("package.json").files).toContain("events.json");
  });

  it("declares events of the layer plugin of the form plugin.kanban.<name>", () => {
    const catalog = read("events.json");
    expect(catalog.schema).toBe(3);
    expect(catalog.layers).toEqual(["plugin"]);
    for (const [name, event] of Object.entries(catalog.events as Record<string, Record<string, any>>)) {
      expect(name).toMatch(/^plugin\.kanban\.[a-z_]+(\.[a-z_]+)*$/);
      expect(event.layer).toBe("plugin");
      expect(CLASSES).toContain(event.class);
      for (const level of [event.level].flat()) expect(LEVELS).toContain(level);
      expect(event.description.length).toBeGreaterThan(0);
      expect(event.fields.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
      expect(event.fields.type).toBe("object");
      for (const field of event.fields.required) expect(Object.keys(event.fields.properties)).toContain(field);
    }
  });

  it("declares each record of the pages with its level and fields, and each declared event is recorded", () => {
    const catalog = read("events.json").events as Record<string, Record<string, any>>;
    const sites = records();
    expect(sites.map((s) => s.name).sort()).toEqual(["board.held", "report"]);
    for (const site of sites) {
      const event = catalog[`plugin.kanban.${site.name}`];
      expect(event, `${site.at}: ${site.name}`).toBeDefined();
      expect([event.level].flat(), `${site.at}: ${site.name}`).toContain(site.level);
      for (const field of site.fields) expect(Object.keys(event.fields.properties), `${site.at}: ${site.name}.${field}`).toContain(field);
    }
    for (const name of Object.keys(catalog)) expect(sites.map((s) => `plugin.kanban.${s.name}`)).toContain(name);
  });

  it("names the fields of board.held as the store holds them", () => {
    const held = read("events.json").events["plugin.kanban.board.held"].fields;
    expect(held.required).toEqual(["page", "cards", "bytes"]);
    expect(held.properties.bytes.required).toEqual(["nodes", "known"]);
  });
});
