// 탭과 사이드바 섹션(트리·상세)이 같이 보는 화면 상태. 각 페이지는 따로 뜨므로 앱의 project data(runtime.data)에
// 두고, 바뀌면 data 이벤트로 서로 따라간다. 카드 파일에는 쓰지 않는다(화면 상태는 git 이력에 남길 것이 아니다).
import type { StatusId } from "@/types";

/** 상세 섹션이 보여 주는 것: 카드 하나, 또는 새 카드 작성(create = 처음 상태, parent = 넣을 자리). 빈 객체는 선택 없음. */
export interface Selected {
  id?: string;
  create?: StatusId;
  parent?: string;
}

export interface SharedUi {
  focus(): string | null;
  selected(): Selected;
  setFocus(id: string | null): void;
  select(s: Selected): void;
  /** 값이 바뀌면(이 페이지의 쓰기 포함) 부른다. 반환 = 해제. */
  subscribe(fn: () => void): () => void;
}

/** plugin.json의 data 선언 — manifest 테스트가 이것과 맞는지 본다. */
export const DATA = {
  focus: { schema: { type: "string" }, default: "" },
  selected: {
    schema: { type: "object", properties: { id: { type: "string" }, create: { type: "string" }, parent: { type: "string" } } },
    default: {},
  },
} as const;

export interface DataRuntime {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<unknown>;
  on(listener: (e: { key: string }) => void): unknown;
}

export function sharedUi(data: DataRuntime, report: (t: string) => void): SharedUi {
  let focus: string | null = null;
  let selected: Selected = {};
  const subs = new Set<() => void>();
  const notify = () => subs.forEach((fn) => fn());
  const fail = (what: string) => (e: unknown) => report(`kanban ui state ${what}: ${e instanceof Error ? e.message : String(e)}`);
  const read = (key: string) =>
    data.get(key).then((v) => {
      if (key === "focus") focus = typeof v === "string" && v !== "" ? v : null;
      else selected = v && typeof v === "object" ? (v as Selected) : {};
      notify();
    }, fail(`read ${key}`));

  data.on(({ key }) => {
    if (key === "focus" || key === "selected") void read(key);
  });
  void read("focus");
  void read("selected");

  return {
    focus: () => focus,
    selected: () => selected,
    setFocus(id) {
      focus = id;
      notify();
      data.set("focus", id ?? "").catch(fail("write focus"));
    },
    select(s) {
      selected = s;
      notify();
      data.set("selected", s).catch(fail("write selected"));
    },
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
}

/** The screen state of one page alone, which no other page reads: the design sheet and the tests use it. */
export function localUi(selected: Selected = {}, focus: string | null = null): SharedUi {
  const subs = new Set<() => void>();
  const notify = () => subs.forEach((fn) => fn());
  return {
    focus: () => focus,
    selected: () => selected,
    setFocus(id) {
      focus = id;
      notify();
    },
    select(s) {
      selected = s;
      notify();
    },
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
}
