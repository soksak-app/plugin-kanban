---
status: done
type: task
priority: medium
rank: zw
parent: WMP-4
blocked_by: [WMP-6]
---

# 트리·상세 rail을 sections로

섹션 세 개(kanban.board, kanban.tree, kanban.detail)와 기본 사이드바 세트. 섹션은 따로 뜬 페이지이고 탭과는 카드 파일과 runtime.data(focus, selected)로 이어진다. 배치는 미디어 쿼리: 위·아래 사이드바는 가로 컬럼과 한 줄 카드, 좌·우는 세로로 쌓는다. 앱 0.0.77에서 위쪽 보드, 카드 좌·우 트리·상세가 뜨고, CLI로 만든 이슈와 이동이 바로 반영되는 것을 확인.
