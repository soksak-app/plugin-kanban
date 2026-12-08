// 넓은 화면 부품: 아웃라인, 간트, 타임라인, 표, 캘린더, 진행 요약, 검증 배지. 모양은 styles.ts의 클래스가 정한다.
import type { CSSProperties, KeyboardEvent, ReactNode } from "react";
import type { Badge } from "@/types";
import type { CalendarVM, GanttVM, OutlineRowVM, Stats, SubValidation, TableRowVM, TimelineGroupVM } from "@/core/projections";
import type { SortKey } from "@/core/algebra";
import { BADGES, PRIORITY, resolveLabel } from "@/refs";
import { userName } from "@/view/ui";
import { t } from "@/view/i18n";
import { auditNodePath, badgeNodePath, rowNodePath } from "@/view/nodePaths";
import { Icon, Avatar, Button, Key, PriorityMark, StatusChip, StatusDot, Tag, TypeMark, Count, statusColor } from "./parts";

const vars = (v: Record<string, string>) => v as CSSProperties;
const md = (d: string) => (d ? d.split("-").slice(1).map(Number).join("/") : "");
const bMeta = (id: Badge) => BADGES.find((b) => b.id === id)!;

export function ItemBadge({ badge, lang, nodeKey }: { badge: Badge; lang: string; nodeKey?: string }) {
  const m = bMeta(badge);
  return <Tag color={m.color} title={t("draftItemTitle", lang)} nodePath={nodeKey ? badgeNodePath(nodeKey, badge) : undefined}>{resolveLabel(m.label, lang)}</Tag>;
}
export function AuditBadge({ v, lang, nodeKey }: { v: SubValidation; lang: string; nodeKey?: string }) {
  return (
    <span className="kb-audit" {...(v.discard ? { "data-discard": "" } : {})} title={t("draftAuditTitle", lang)} {...(nodeKey ? { "data-node": auditNodePath(nodeKey, v) } : {})}>
      {(["o", "x", "f", "검수전"] as Badge[]).map((id) => {
        const n = id === "o" ? v.o : id === "x" ? v.x : id === "f" ? v.f : v.pending;
        return <span key={id} style={vars({ "--s": bMeta(id).color })} {...(n === 0 ? { "data-zero": "" } : {})}><i />{n}</span>;
      })}
      {v.discard && <b>{t("draftDiscard", lang)}</b>}
    </span>
  );
}

export function ScopeStats({ st }: { st: Stats }) {
  return (
    <span className="kb-stats">
      <span>완료 <b>{st.done}</b>/{st.total}</span>
      <span>진행 <b>{st.inProgress}</b></span>
      {(st.bottlenecks > 0 || st.stale > 0) && <span data-warn="">병목 {st.bottlenecks} · 지연 {st.stale}</span>}
    </span>
  );
}

/** 아웃라인 행. 제목은 바로 고치는 입력칸이고, 키 조작은 onKey가 받는다. */
export function OutlineRow({ row, lang, onTitle, onKey, onStatus, onOpen, onDrill }: { row: OutlineRowVM; lang: string; onTitle: (v: string) => void; onKey: (e: KeyboardEvent<HTMLInputElement>) => void; onStatus: () => void; onOpen: () => void; onDrill: () => void }) {
  return (
    <div className="kb-orow" data-node={rowNodePath(row.key || row.id)} style={vars({ "--d": String(row.depth) })} {...(row.isEpic ? { "data-epic": "" } : {})}>
      {row.isEpic ? <TypeMark type="epic" /> : <StatusDot status={row.status} />}
      <input key={`${row.id}:${row.title}`} className="kb-orow-title" defaultValue={row.title} placeholder={row.isEpic ? t("titlePlaceholderEpic", lang) : t("titlePlaceholder", lang)} data-outline-id={row.id} onBlur={(e) => onTitle(e.target.value)} onKeyDown={onKey} />
      {row.description && <span className="kb-orow-desc" title={row.description}>{row.description}</span>}
      {row.validation ? <AuditBadge v={row.validation} lang={lang} nodeKey={row.key || row.id} /> : row.badge ? <ItemBadge badge={row.badge} lang={lang} nodeKey={row.key || row.id} /> : !row.isEpic ? <StatusChip status={row.status} lang={lang} onClick={onStatus} title={t("statusChangeTitle", lang)} /> : null}
      {row.hasChildren && <Button variant="quiet" onClick={onDrill} title={t("drillInTitle", lang)}><Count value={row.doneCount} limit={row.childCount} /><Icon name="arrow" size={12} /></Button>}
      <button type="button" className="kb-key kb-link" onClick={onOpen}>{row.key}</button>
      <Avatar user={row.assignee} />
    </div>
  );
}
export const OutlineList = ({ children, onAdd, addLabel, listRef }: { children: ReactNode; onAdd: () => void; addLabel: string; listRef?: React.Ref<HTMLDivElement> }) => (
  <div className="kb-page"><div className="kb-outline" ref={listRef}>{children}<button type="button" className="kb-col-add" onClick={onAdd}><Icon name="plus" size={12} />{addLabel.replace(/^\+\s*/, "")}</button></div></div>
);

export function GanttChart({ g, lang, onOpen }: { g: GanttVM; lang: string; onOpen: (id: string) => void }) {
  return (
    <div className="kb-page">
      <div className="kb-gantt" style={vars({ "--weeks": String(g.weeks.length) })}>
        <div className="kb-gantt-head"><span>{t("ganttIssue", lang)}</span>{g.weeks.map((w, i) => <span key={i}><b>{resolveLabel(w.label, lang)}</b> {w.range}</span>)}</div>
        <div className="kb-gantt-body">
          <i className="kb-gantt-today" style={{ left: `calc(var(--gantt-label) + (100% - var(--gantt-label)) * ${g.todayPct / 100})` }} />
          {g.rows.map((r) => (
            <div key={r.id} className="kb-gantt-row" onClick={() => onOpen(r.id)} {...(r.isEpic ? { "data-epic": "" } : {})}>
              <span className="kb-gantt-label"><StatusDot status={r.status} />{r.title}</span>
              <span className="kb-gantt-track"><span className="kb-gantt-bar" title={r.key} style={vars({ "--s": statusColor(r.status), left: `${r.leftPct}%`, width: `${r.widthPct}%` })}>{r.isEpic ? "" : r.key}</span></span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TimelineList({ groups, lang, onOpen }: { groups: TimelineGroupVM[]; lang: string; onOpen: (id: string) => void }) {
  return (
    <div className="kb-page kb-narrow">
      {groups.map((g) => (
        <section key={g.dateLabel} className="kb-tl-day">
          <h4 className="kb-h">{g.dateLabel}</h4>
          {g.items.map((ev, i) => (
            <div key={i} className="kb-tl-item" onClick={() => onOpen(ev.id)}>
              <Avatar user={ev.by} />
              <Key>{ev.key}</Key>
              <span className="kb-row-title">{ev.title}</span>
              <StatusChip status={ev.from} lang={lang} /><span className="kb-muted"><Icon name="arrow" size={12} /></span><StatusChip status={ev.to} lang={lang} />
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

const COLS: [SortKey, { en: string; ko: string }][] = [
  ["key", { en: "Key", ko: "키" }], ["title", { en: "Title", ko: "제목" }], ["status", { en: "Status", ko: "상태" }], ["assignee", { en: "Assignee", ko: "담당" }], ["priority", { en: "Priority", ko: "우선" }], ["points", { en: "SP", ko: "SP" }], ["due", { en: "Due", ko: "마감" }],
];
export function IssueTable({ rows, lang, sortKey, sortDir, onSort, onOpen }: { rows: TableRowVM[]; lang: string; sortKey: SortKey; sortDir: "asc" | "desc"; onSort: (k: SortKey) => void; onOpen: (id: string) => void }) {
  return (
    <div className="kb-page">
      <div className="kb-table-wrap">
        <table className="kb-table">
          <thead><tr>{COLS.map(([k, l]) => <th key={k} onClick={() => onSort(k)} aria-sort={sortKey === k ? (sortDir === "asc" ? "ascending" : "descending") : undefined}>{lang === "ko" ? l.ko : l.en}{sortKey === k ? (sortDir === "asc" ? " ↑" : " ↓") : ""}</th>)}</tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} onClick={() => onOpen(r.id)}>
                <td><span className="kb-cell"><TypeMark type={r.type} /><Key>{r.key}</Key></span></td>
                <td className="kb-td-title">{r.title}</td>
                <td><StatusChip status={r.status} lang={lang} /></td>
                <td><span className="kb-cell"><Avatar user={r.assignee} />{userName(r.assignee)}</span></td>
                <td><span className="kb-cell"><PriorityMark priority={r.priority} lang={lang} />{resolveLabel(PRIORITY[r.priority].label, lang)}</span></td>
                <td className="kb-num">{r.points}</td>
                <td className="kb-num">{md(r.due)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function MonthCalendar({ c, lang, onOpen }: { c: CalendarVM; lang: string; onOpen: (id: string) => void }) {
  return (
    <div className="kb-page">
      <h4 className="kb-h">{resolveLabel(c.monthLabel, lang)} · {t("byDueLabel", lang)}</h4>
      <div className="kb-cal">
        {c.weekdays.map((w) => <div key={w.en} className="kb-cal-wd">{lang === "ko" ? w.ko : w.en}</div>)}
        {c.weeks.flatMap((week, wi) => week.days.map((d, di) => (
          <div key={`${wi}-${di}`} className="kb-cal-day" {...(d.show ? {} : { "data-off": "" })} {...(d.isToday ? { "data-today": "" } : {})}>
            {d.show && <span className="kb-cal-n">{d.day}</span>}
            {(d.items ?? []).map((it) => (
              <button type="button" key={it.id} className="kb-cal-item" onClick={() => onOpen(it.id)}><StatusDot status={it.status} />{it.key}</button>
            ))}
          </div>
        )))}
      </div>
    </div>
  );
}
