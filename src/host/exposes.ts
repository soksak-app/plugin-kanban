// 명령 카탈로그(commands.ts)를 현재 앱의 형식으로: exposes.commands 선언과, 페이지에서의 등록.
// 선언은 plugin.json에 들어가고(test가 어긋남을 잡는다), 등록은 service·tab 페이지가 한다.
import { registerCommands } from "@/commands";
import type { Node } from "@/types";
import type { KanbanStore } from "@/store";

export const PLUGIN_ID = "kanban";

interface ParamSpec {
  type: string;
  description: string;
  required?: boolean;
  enum?: readonly string[];
}
export interface CommandSpec {
  description: string;
  params?: Record<string, ParamSpec>;
  handler: (params: Record<string, unknown>, ctx?: unknown) => Promise<object> | object;
}

/** commands.ts의 명령들을 이름 → spec으로 모은다(등록 없이). emit은 명령이 보내는 화면 이동 알림. */
export function collectCommands(store: KanbanStore, emit?: (topic: string, payload: unknown) => void): Map<string, CommandSpec> {
  const out = new Map<string, CommandSpec>();
  registerCommands(
    {
      app: {
        commands: {
          register(name: string, spec: CommandSpec) {
            out.set(name, spec);
            return () => out.delete(name);
          },
        },
        bus: { emit },
      },
      subscriptions: [],
    } as never,
    store,
  );
  return out;
}

const ANY = ["string", "number", "boolean", "object", "array"];

function paramSchema(p: ParamSpec): Record<string, unknown> {
  const s: Record<string, unknown> = {};
  switch (p.type) {
    case "json":
      s.type = ANY;
      break;
    case "string[]":
      s.type = "array";
      s.items = { type: "string" };
      break;
    case "number[]":
      s.type = "array";
      s.items = { type: "number" };
      break;
    default:
      s.type = p.type;
  }
  if (p.enum) s.enum = [...p.enum];
  return s;
}

/** exposes.commands 항목: 이름은 `kanban.<명령>`. */
export function commandDeclarations(specs: Map<string, CommandSpec>): Record<string, unknown>[] {
  return [...specs].map(([name, spec]) => {
    const props = Object.fromEntries(Object.entries(spec.params ?? {}).map(([k, p]) => [k, paramSchema(p)]));
    const required = Object.entries(spec.params ?? {})
      .filter(([, p]) => p.required)
      .map(([k]) => k);
    const params: Record<string, unknown> = { type: "object", properties: props };
    if (required.length) params.required = required;
    return { name: `${PLUGIN_ID}.${name}`, description: firstSentence(spec.description), params, result: { type: "object" } };
  });
}

/** 선언의 description은 한 문장이다. */
function firstSentence(s: string): string {
  const m = /^(.+?[.。!?])(\s|$)/.exec(s.trim());
  return (m ? m[1] : s.trim()).slice(0, 200);
}

/** 탭 페이지만 등록하는 명령(열린 보드 화면을 움직인다). 나머지는 service가 등록한다. */
export const TAB_ONLY = new Set(["focus.set"]);

/** The store of the tab page for its own command focus.set, which only reads the cards that the tab watches: the tab holds no board, so a
 * change is a command of the service (docs/spec/pages.md). */
export function readStore(get: () => Node[]): KanbanStore {
  const refuse = (): never => {
    throw new Error("the tab holds no board: the service of the plugin answers the changes");
  };
  return {
    get,
    held: () => ({ cards: 0, bytes: { nodes: 0, known: 0 } }),
    apply: async () => refuse(),
    subscribe: () => () => {},
    nextKey: refuse,
    genId: refuse,
    init: async () => {},
    dispose() {},
    putPrompt: async () => refuse(),
    getPrompt: async () => refuse(),
  };
}
