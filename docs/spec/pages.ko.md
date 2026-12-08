# 페이지와 보드

[English](pages.md)

프로젝트를 가진 창에서 plugin은 페이지 다섯 개를 띄운다. 탭(`ui/index.html`), 보드·트리·상세 section 셋, service(`ui/service.html`)다. 페이지마다 따로 된 view이고, plugin의 view들은 web content process 하나를 같이 쓴다.

## 보드의 주인은 하나

service만 보드를 가진다. service는 flowmark engine sidecar 위에서 markdown store를 열고, 모든 카드를 읽고, 모든 변경을 쓰고, 파일의 변경을 따른다. 탭과 section은 store를 갖지 않는다. 필요한 투영만 보이고, 보드는 plugin의 명령으로만 바꾼다. 명령은 service가 답한다.

이유: 전에는 페이지마다 store를 열어 모든 카드를 읽었고, store 하나가 카드를 두 벌 가졌다. view가 읽는 카드(`nodes`)와 쓰기가 비교하는 파일 필드(`known`)다. 페이지 다섯 개가 한 process에 보드를 열 벌 가졌다. service는 plugin이 켜져 있는 동안 프로젝트의 창마다 하나씩 도는 페이지이므로, 한 벌이 있을 자리다.

## 투영

service는 페이지 종류마다 status 하나를 낸다. status의 값은 그 페이지가 다른 카드 없이 그리는 값이다.

| Status | 페이지 | 값 |
|---|---|---|
| `kanban.feed.nodes` | 탭 | 모든 카드. 탭의 일곱 view가 스스로 투영한다 |
| `kanban.feed.board` | 보드 section | focus 아래 카드의 보드, `toBoard(nodes, focus, "direct", "")` |
| `kanban.feed.tree` | 트리 section | `{breadcrumb, rows}`: focus의 breadcrumb와 그 아래 outline 행 |
| `kanban.feed.detail` | 상세 section | `{node}`: 선택한 카드, 없으면 null |

focus와 선택한 카드는 project data의 공유 화면 상태(`focus`, `selected`)이고, service도 페이지처럼 읽는다. 그래서 둘 중 하나가 바뀌면 그것에 기대는 투영이 바뀐다. 보드 section의 검색은 페이지 안에서 투영의 카드를 `toBoard`와 같은 조건으로 거른다. key나 제목이 검색어를 가지면 맞는다.

페이지는 surface를 이름하지 않고 status를 지켜본다. 그래서 요청은 plugin의 service로 간다(core `docs/spec/exposure.md#choosing-a-surface`).

## 변경

페이지는 변경마다 plugin의 명령을 실행한다. `node.add`, `node.edit`, `node.remove`, `outline.indent`, `outline.outdent`, `board.move`다. 거부한 명령은 `{ok: false, code, message}`로 답하고, 페이지는 그것을 오류로 알린다. 명령은 잠긴 workflow tree의 카드를 끌기·떼기·지우기를 거부하므로(`LOCKED`) 페이지도 거부한다. 페이지는 변경을 담은 투영을 service가 낼 때 그 변경을 보인다.

## 측정

store는 파일을 읽을 때마다 `plugin.kanban.board.held {page, cards, bytes}`를 기록한다. 가진 copy마다 JSON의 UTF-8 byte 수다. 주인이 하나이면 service만 기록한다.

## Unload

탭과 각 section은 `unload` `{format: 1, maxBytes: 256}`을 선언한다. 그래서 core의 memory saver가 숨은 페이지를 내릴 수 있다(core `docs/spec/plugins.md#memory-saver`). 보드는 service가, focus와 선택은 project data가 가지므로, 탭은 tab state에 `{view, scope}`(보이는 view와 보드의 scope)만 바뀔 때마다 쓴다. `focus.set`이 바꾼 경우도 같다. 다시 열릴 때는 그리기 전에 읽는다. 저장 위치는 core의 tab state store(`tab-state.json`)다. section은 아무것도 쓰지 않는다. 탭마다 status `kanban.tab.view` `{view, scope}`를 등록한다. 그래서 `sok` 같은 읽는 쪽이 unload 전과 restore 뒤에 탭의 view와 scope를 읽는다. 창에 탭이 둘 이상이면 요청이 `surface`로 탭을 이름한다.

내려진 페이지는 나머지를 잃는다. 탭과 보드 section의 검색어, 스크롤 위치, 입력 focus, 그리고 사람이 쳤지만 아직 반영하지 않은 outline 제목이다. outline은 입력이 focus를 잃을 때 제목을 반영한다.

상세 section도 `unload`를 선언하고 아무것도 쓰지 않는다. 그 양식의 초안은 페이지 안에만 있고, core의 `form` 보호는 document region을 읽을 뿐 view의 페이지는 덮지 않는다. 그래서 양식에 저장하지 않은 입력이 있는 동안(빈 초안과 다른 새 카드, 또는 카드와 다른 편집) section은 view call `tab.modified`로 수정됨을 알린다. core는 그 section surface에 보호 `keep:modified`를 준다(core `docs/spec/plugins.md#memory-saver`의 탭과 같은 규칙, `#tab-reports`). 양식이 닫히거나 바뀐 것이 없으면 깨끗하다고 알린다.
