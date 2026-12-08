// The changes of the pages as commands of the plugin, which the service answers (docs/spec/pages.md#changes). A page holds no
// board: each edit is a list of commands that run in order.
import type { Node, StatusId } from "@/types";
import { STATUS_IDS } from "@/refs";
import type { Draft } from "@/ui/issue";

/** One command of the plugin, named without the `kanban.` prefix. */
export interface Edit {
  name: string;
  params: Record<string, unknown>;
}

const edit = (name: string, params: Record<string, unknown>): Edit => ({ name, params });
/** The title that the outline input holds, kept before a change of structure when it differs. */
const keepTitle = (node: Node, title: string): Edit[] => (title === node.title ? [] : [edit("node.edit", { node: node.id, title })]);

export const outlineTitle = (id: string, title: string): Edit[] => [edit("node.edit", { node: id, title })];

/** Enter: keeps the title and adds an empty card after the card, with its status and assignee. */
export const outlineEnter = (node: Node, title: string): Edit[] => [
  ...keepTitle(node, title),
  edit("node.add", { parentId: node.parentId ?? undefined, after: node.id, title: "", type: "task", status: node.status, assignee: node.assignee, priority: "medium", points: 3 }),
];

/** Tab: keeps the title and nests the card under the card above it. */
export const outlineIndent = (node: Node, title: string): Edit[] => [...keepTitle(node, title), edit("outline.indent", { node: node.id })];

/** Shift+Tab: keeps the title and moves the card up one level. */
export const outlineOutdent = (node: Node, title: string): Edit[] => [...keepTitle(node, title), edit("outline.outdent", { node: node.id })];

/** An empty card at the end of the parent; the command gives a card at the top an epic type and no points. */
export const outlineAdd = (parentId: string | null): Edit[] => [edit("node.add", { parentId: parentId ?? undefined, title: "", status: "todo" })];

export const outlineRemove = (id: string): Edit[] => [edit("node.remove", { node: id })];

/** The next status of the card, after done the first. */
export const outlineCycle = (node: Node): Edit[] => [edit("node.edit", { node: node.id, status: STATUS_IDS[(STATUS_IDS.indexOf(node.status) + 1) % STATUS_IDS.length] })];

/** A drop of the card on another column. */
export const boardDrop = (id: string, status: StatusId): Edit[] => [edit("board.move", { node: id, status })];

const fields = (d: Draft) => ({ ...d, title: d.title.trim(), description: d.description.trim() });

/** A new card with every field of the draft under parent. */
export const detailCreate = (d: Draft, parent: string | null): Edit[] => [edit("node.add", { ...fields(d), parentId: parent ?? undefined })];

/** The fields of the draft; a change of status appends to the history of the card. */
export const detailSave = (node: Node, d: Draft): Edit[] => [edit("node.edit", { ...fields(d), node: node.id })];

export const detailRemove = (id: string): Edit[] => [edit("node.remove", { node: id })];

export const detailStatus = (id: string, status: StatusId): Edit[] => [edit("node.edit", { node: id, status })];
