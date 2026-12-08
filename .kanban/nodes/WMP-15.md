---
status: todo
type: task
priority: medium
rank: zzz
parent: WMP-4
---

# 조작 요소를 exposes.element로(data-node → data-expose)

옛 런타임의 contributes.nodes/data-node 검사(src/view/nodes.test.ts)를 지웠다. 현재 계약은 exposes.element 선언과 data-expose 속성이다. nodePaths 원장을 그쪽으로 옮기고 같은 종류의 검사를 다시 둔다.
