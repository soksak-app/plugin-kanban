// The form of the detail section: a blank draft for a new card, and whether the form holds input that is not saved, which the section
// reports as modified so the memory saver keeps it (docs/spec/pages.md#unload).
import type { Node, StatusId } from "@/types";
import type { Selected } from "@/host/shared";
import { TODAY, RANGE_END } from "@/refs";
import { draftOf, type Draft } from "@/ui/issue";

export const blankDraft = (status: StatusId): Draft => ({ title: "", description: "", body: "", type: "task", status, assignee: "me", priority: "medium", points: 3, start: TODAY, due: RANGE_END });

const same = (a: Draft, b: Draft) => (Object.keys(a) as (keyof Draft)[]).every((k) => a[k] === b[k]);

/** Whether the open form holds input that is not saved: a new card whose draft differs from the blank one, or an edit of node that differs from it. */
export function formModified(selected: Selected, editing: boolean, draft: Draft, node: Node | null): boolean {
  if (selected.create) return !same(draft, blankDraft(selected.create));
  if (editing && node && node.id === selected.id) return !same(draft, draftOf(node));
  return false;
}

/** Sends each change of the modified state once; the form starts clean. */
export function modifiedReporter(send: (modified: boolean) => void): (modified: boolean) => void {
  let last = false;
  return (modified) => {
    if (modified === last) return;
    last = modified;
    send(modified);
  };
}
