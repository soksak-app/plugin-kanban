# Pages and the board

[한국어](pages.ko.md)

The plugin runs five pages in a window that holds a project: the tab (`ui/index.html`), the three sections board, tree and detail, and the service (`ui/service.html`). Each page is a view of its own, and the views of the plugin share one web content process.

## One owner of the board

The service is the only page that holds the board. It opens the markdown store over the flowmark engine sidecar, reads every card, writes every change and follows the changes of the files. A tab or a section holds no store: it shows the projection that it needs, and it changes the board only through the commands of the plugin, which the service answers.

Reason: each page used to open its own store and read every card, and each store kept the cards twice, as the cards that the views read (`nodes`) and as the written fields that a write compares (`known`). Five pages held ten copies of the board in one process. The service is the one page that every window of a project runs for as long as the plugin is enabled, so it is the place of the one copy.

## Projections

The service publishes one status per kind of page. Each status is a value that the page draws without the other cards:

| Status | Page | Value |
|---|---|---|
| `kanban.feed.nodes` | tab | every card, which the seven views of the tab project themselves |
| `kanban.feed.board` | board section | the board of the cards under the focus, `toBoard(nodes, focus, "direct", "")` |
| `kanban.feed.tree` | tree section | `{breadcrumb, rows}`: the breadcrumb of the focus and the outline rows under it |
| `kanban.feed.detail` | detail section | `{node}`: the selected card, or null |

The focus and the selected card are the shared screen state of the project data (`focus`, `selected`), which the service reads as the pages do, so a change of either changes the projections that depend on it. The search of the board section filters the cards of its projection in the page, with the same match as `toBoard`: the key or the title holds the search text.

A page watches its status without naming a surface, so the request takes the service of the plugin (core `docs/spec/exposure.md#choosing-a-surface`).

## Changes

A page runs the commands of the plugin for each change: `node.add`, `node.edit`, `node.remove`, `outline.indent`, `outline.outdent` and `board.move`. A command that refuses answers `{ok: false, code, message}`, which the page reports as an error. The commands refuse to drag, detach or delete a card of a locked workflow tree (`LOCKED`), so the pages refuse it too. A page shows a change when the service publishes the projection that holds it.

## Measure

The store records `plugin.kanban.board.held {page, cards, bytes}` after each read of the files, with the UTF-8 bytes of the JSON of each copy that it keeps. With one owner, only the service records it.

## Unload

The tab and each section declare `unload` `{format: 1, maxBytes: 65536}`, so the memory saver of core may unload a hidden one (core `docs/spec/plugins.md#memory-saver`). The service holds the board and the project data holds the focus and the selection, so a page writes to its tab state only what lives in it alone, at each change, and reads it when it is restored:

| Page | Tab state |
|---|---|
| tab | `{view, scope, search}`: the shown view, the scope of the board and the search |
| board section | `{search}` |
| tree section | nothing |
| detail section | `{selection, editing, draft}`: the open form of the card or of the new card that the selection names, with its draft |

A restored detail section shows the draft only for the selection that it was written for. An unloaded page gives up everything else: the scroll position, the input focus and an outline title that the person typed and did not commit, which the outline commits when the input loses the focus. A draft larger than `maxBytes` is refused by core, which reports the error of the page.
