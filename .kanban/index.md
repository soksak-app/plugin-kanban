# 칸반 보드

이 폴더는 칸반 보드다. 카드 하나가 `nodes/` 아래 마크다운 파일 하나이고, 아래 그림이 카드의 필드와 상태 전이다.
파일을 직접 고쳐도 되고, 보드는 바뀐 파일을 바로 다시 읽는다.

```mermaid
erDiagram
    node {
        %% file nodes/{id}.md
        key id PK
        enum status
        enum type "one of epic | story | task | bug"
        enum priority "one of highest | high | medium | low"
        text assignee "optional"
        int points "optional"
        date start "optional"
        date due "optional"
        rank rank
        text badge "optional"
        text origin "optional"
        text category "optional"
        text kind "optional"
        bool locked "optional"
        bool is_draft "optional"
        int created "optional"
        int updated "optional"
        text title "heading"
        text description "optional, section Description"
        text body "optional, body"
        text result "optional, section Result"
        text history "optional, section History"
    }
    prompt {
        %% file prompts/{id}.md
        key id PK
        text value "section Value"
    }
    node |o--o{ node : parent
    node }o--o{ node : blocked_by
    node |o--o{ node : parent_draft
```

```mermaid
---
title: node.status
---
stateDiagram-v2
    [*] --> backlog
    [*] --> todo
    [*] --> inprogress
    [*] --> review
    [*] --> done
    backlog --> todo
    backlog --> inprogress
    backlog --> review
    backlog --> done
    todo --> backlog
    todo --> inprogress
    todo --> review
    todo --> done
    inprogress --> backlog
    inprogress --> todo
    inprogress --> review
    inprogress --> done
    review --> backlog
    review --> todo
    review --> inprogress
    review --> done
    done --> backlog
    done --> todo
    done --> inprogress
    done --> review
```
