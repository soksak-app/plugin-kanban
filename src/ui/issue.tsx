// 칸반 부품: 이슈 카드, 상태 컬럼 보드, 이슈 트리, 이슈 상세. 탭과 사이드바 섹션이 같은 부품을 쓰고,
// 탭인지 위·아래·좌·우 사이드바인지에 따른 모양은 styles.ts의 미디어 쿼리가 바꾼다.
import { useState } from "react";
import type { CSSProperties } from "react";
import type { Node, NodeType, PriorityId, StatusId } from "@/types";
import type { BoardColumnVM, CardVM, OutlineRowVM } from "@/core/projections";
import { PRIORITY, STATUSES, TYPES, USERS, resolveLabel } from "@/refs";
import { userName } from "@/view/ui";
import { t } from "@/view/i18n";
import { cardNodePath, rowNodePath } from "@/view/nodePaths";
import { ItemBadge, AuditBadge } from "@/ui/views";
import { Icon, StatusIcon, Avatar, Button, Count, Empty, Field, Key, PriorityMark, Progress, Select, StatusDot, TextArea, TextInput, TypeMark, statusColor, statusLabel } from "./parts";

const vars = (v: Record<string, string>) => v as CSSProperties;
const md = (d: string) => (d ? d.split("-").slice(1).map(Number).join("/") : "");

export function IssueCard({ card, lang, selected, dragging, onPick, onDrill, onDragStart, onDragEnd }: { card: CardVM; lang: string; selected?: boolean; dragging?: boolean; onPick: () => void; onDrill: () => void; onDragStart: () => void; onDragEnd: () => void }) {
  return (
    <article
      className="kb-card"
      data-node={cardNodePath(card.key)}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("text/plain", card.id);
        e.dataTransfer.effectAllowed = "move";
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      onClick={onPick}
      {...(selected ? { "data-sel": "" } : {})}
      {...(dragging ? { "data-drag": "" } : {})}
      {...(card.stale ? { "data-stale": "" } : {})}
    >
      <div className="kb-card-meta">
        <TypeMark type={card.type} />
        <Key>{card.key}</Key>
        <PriorityMark priority={card.priority} lang={lang} />
        {card.stale && <span className="kb-count kb-stale" data-over="">{card.staleDays}{t("staleDays", lang)}</span>}
      </div>
      <div className="kb-card-title">{card.title || t("noTitle", lang)}</div>
      {card.description && <div className="kb-card-desc">{card.description}</div>}
      {(card.validation || card.badge) && <div>{card.validation ? <AuditBadge v={card.validation} lang={lang} nodeKey={card.key} /> : <ItemBadge badge={card.badge!} lang={lang} nodeKey={card.key} />}</div>}
      {card.hasChildren && (
        <div className="kb-card-kids">
          {card.preview.map((p, i) => (
            <div key={i} className="kb-card-kid"><StatusDot status={p.status} />{p.title}</div>
          ))}
          <div className="kb-card-prog">
            <Progress pct={card.progress?.pct ?? 0} />
            <button type="button" className="kb-btn kb-card-drill" data-v="quiet" onClick={(e) => { e.stopPropagation(); onDrill(); }} title={t("drillInTitle", lang)}>
              {card.progress ? `${card.progress.done}/${card.progress.total}` : ""} <Icon name="arrow" size={12} />
            </button>
          </div>
        </div>
      )}
      <div className="kb-card-foot">
        <Avatar user={card.assignee} />
        {card.due && <span>{md(card.due)}</span>}
        {card.showPath && <span className="kb-muted">↳ {card.parentLabel}</span>}
        <span className="kb-pts">{card.points}</span>
      </div>
    </article>
  );
}

/** 상태 컬럼 보드. 카드를 다른 컬럼에 놓으면 onMove. 컬럼마다 머리 선이 상태 색이다. */
export function BoardColumns({ columns, lang, selectedId, onPick, onDrill, onMove, onCreate }: { columns: BoardColumnVM[]; lang: string; selectedId?: string | null; onPick: (card: CardVM) => void; onDrill: (id: string) => void; onMove: (id: string, status: StatusId) => void; onCreate?: (status: StatusId) => void }) {
  const [drag, setDrag] = useState<string | null>(null);
  const [over, setOver] = useState<StatusId | null>(null);
  const end = () => {
    setDrag(null);
    setOver(null);
  };
  return (
    <div className="kb-board">
      {columns.map((col) => (
        <section
          key={col.id}
          className="kb-col"
          style={vars({ "--s": col.color })}
          {...(over === col.id ? { "data-over": "" } : {})}
          onDragOver={(e) => {
            e.preventDefault();
            if (over !== col.id) setOver(col.id);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as globalThis.Node | null)) setOver(null);
          }}
          onDrop={(e) => {
            e.preventDefault();
            const id = drag ?? e.dataTransfer.getData("text/plain");
            if (id) onMove(id, col.id);
            end();
          }}
        >
          <header className="kb-col-head">
            <StatusIcon status={col.id} />
            <span>{resolveLabel(col.label, lang)}</span>
            <Count value={col.count} limit={col.wip ?? undefined} />
          </header>
          <div className="kb-col-body">
            {col.cards.map((card) => (
              <IssueCard key={card.id} card={card} lang={lang} selected={card.id === selectedId} dragging={drag === card.id} onPick={() => onPick(card)} onDrill={() => onDrill(card.id)} onDragStart={() => setDrag(card.id)} onDragEnd={end} />
            ))}
            {onCreate && <button type="button" className="kb-col-add" onClick={() => onCreate(col.id)}><Icon name="plus" size={12} />{t("addCard", lang).replace(/^\+\s*/, "")}</button>}
          </div>
        </section>
      ))}
    </div>
  );
}

/** 이슈 트리. 행을 누르면 고르고, 자식이 있는 행의 화살표는 그 아래로 들어간다. */
export function IssueTree({ rows, lang, selectedId, onPick, onDrill }: { rows: OutlineRowVM[]; lang: string; selectedId?: string | null; onPick: (id: string) => void; onDrill: (id: string) => void }) {
  if (rows.length === 0) return <Empty>{t("emptyTree", lang)}</Empty>;
  return (
    <div className="kb-tree" role="tree">
      {rows.map((r) => (
        <div key={r.id} role="treeitem" className="kb-row" data-node={rowNodePath(r.key || r.id)} style={vars({ "--d": String(r.depth) })} onClick={() => onPick(r.id)} {...(r.id === selectedId ? { "data-sel": "" } : {})}>
          {r.hasChildren ? (
            <button type="button" className="kb-row-twist" onClick={(e) => { e.stopPropagation(); onDrill(r.id); }} title={t("drillInTitle", lang)}><Icon name="chevron" size={12} /></button>
          ) : (
            <span className="kb-row-twist" />
          )}
          <StatusDot status={r.status} />
          <span className="kb-row-title">{r.title || t("noTitle", lang)}</span>
          {r.progress && <Count value={r.progress.done} limit={r.progress.total} />}
          <Key>{r.key}</Key>
        </div>
      ))}
    </div>
  );
}

export interface Draft {
  title: string;
  description: string;
  body: string;
  type: NodeType;
  status: StatusId;
  assignee: string;
  priority: PriorityId;
  points: number;
  start: string;
  due: string;
}
export const draftOf = (n: Node): Draft => ({ title: n.title, description: n.description ?? "", body: n.body, type: n.type, status: n.status, assignee: n.assignee, priority: n.priority, points: n.points, start: n.start, due: n.due });

/** 이슈 상세 보기: 제목, 상태 전환 줄, 속성, 설명, 상태 이력(타임라인). */
export function IssueView({ node, lang, onEdit, onClose, onStatus }: { node: Node; lang: string; onEdit: () => void; onClose: () => void; onStatus: (s: StatusId) => void }) {
  return (
    <div className="kb-detail">
      <header className="kb-detail-head">
        <TypeMark type={node.type} />
        <Key>{node.key}</Key>
        <span className="kb-grow" />
        <Button variant="quiet" icon onClick={onEdit} title={t("btnEdit", lang)}><Icon name="edit" size={13} /></Button>
        <Button variant="quiet" icon onClick={onClose} title={t("btnClose", lang)}><Icon name="close" /></Button>
      </header>
      <div className="kb-detail-body">
        <h2 className="kb-detail-title">{node.title || t("noTitle", lang)}</h2>
        <div className="kb-steps" role="radiogroup" aria-label={t("fieldStatus", lang)}>
          {STATUSES.map((s) => (
            <button key={s.id} type="button" role="radio" aria-checked={s.id === node.status} title={resolveLabel(s.label, lang)} onClick={() => s.id !== node.status && onStatus(s.id)}>
              <StatusIcon status={s.id} size={13} />
              <span>{resolveLabel(s.label, lang)}</span>
            </button>
          ))}
        </div>
        <dl className="kb-props">
          <div><dt>{t("fieldAssignee", lang)}</dt><dd><Avatar user={node.assignee} /><span>{userName(node.assignee)}</span></dd></div>
          <div><dt>{t("fieldPriority", lang)}</dt><dd><PriorityMark priority={node.priority} lang={lang} /><span>{resolveLabel(PRIORITY[node.priority].label, lang)}</span></dd></div>
          <div><dt>{t("fieldPoints", lang)}</dt><dd className="kb-num">{node.points}</dd></div>
          <div><dt>{t("fieldDates", lang)}</dt><dd className="kb-num">{md(node.start)}<Icon name="arrow" size={11} />{md(node.due)}</dd></div>
        </dl>
        <section className="kb-sec">
          <h4 className="kb-h">{t("fieldDescription", lang)}</h4>
          {node.description ? <p className="kb-prose">{node.description}</p> : <button type="button" className="kb-col-add" onClick={onEdit}><Icon name="plus" size={12} />{t("fieldDescription", lang)}</button>}
        </section>
        {node.body && (<section className="kb-sec"><h4 className="kb-h">{t("fieldBody", lang)}</h4><p className="kb-prose">{node.body}</p></section>)}
        <section className="kb-sec">
          <h4 className="kb-h">{t("historyTitle", lang)}</h4>
          <ol className="kb-hist">
            {[...node.history].reverse().map((h, i) => (
              <li key={i}>
                <StatusIcon status={h.to} size={12} />
                <div><b>{statusLabel(h.from, lang)} <Icon name="arrow" size={10} /> {statusLabel(h.to, lang)}</b><small>{userName(h.by)} · {md(h.at)}</small></div>
              </li>
            ))}
            <li data-created="">
              <span className="kb-hist-dot" />
              <div><b>{t("histCreated", lang)}</b><small>{userName(node.assignee)} · {md(node.start)}</small></div>
            </li>
          </ol>
        </section>
      </div>
    </div>
  );
}

/** 이슈 작성·편집 양식. */
export function IssueForm({ draft, lang, creating, onChange, onSubmit, onCancel, onDelete }: { draft: Draft; lang: string; creating: boolean; onChange: (d: Draft) => void; onSubmit: () => void; onCancel: () => void; onDelete?: () => void }) {
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => onChange({ ...draft, [k]: v });
  const ok = draft.title.trim() !== "";
  return (
    <form className="kb-detail" onSubmit={(e) => { e.preventDefault(); if (ok) onSubmit(); }}>
      <header className="kb-detail-head">
        <strong>{creating ? t("modalTitleCreate", lang) : t("modalTitleEdit", lang)}</strong>
        <span className="kb-grow" />
        <Button variant="quiet" icon onClick={onCancel} title={t("btnCancel", lang)}><Icon name="close" /></Button>
      </header>
      <div className="kb-detail-body">
        <div className="kb-form">
          <Field label={t("fieldTitle", lang)} wide><TextInput autoFocus value={draft.title} onChange={(e) => set("title", e.target.value)} /></Field>
          <Field label={t("fieldStatus", lang)}><Select value={draft.status} onChange={(e) => set("status", e.target.value as StatusId)}>{STATUSES.map((s) => <option key={s.id} value={s.id}>{resolveLabel(s.label, lang)}</option>)}</Select></Field>
          <Field label={t("fieldType", lang)}><Select value={draft.type} onChange={(e) => set("type", e.target.value as NodeType)}>{(Object.keys(TYPES) as NodeType[]).map((k) => <option key={k} value={k}>{k}</option>)}</Select></Field>
          <Field label={t("fieldAssignee", lang)}><Select value={draft.assignee} onChange={(e) => set("assignee", e.target.value)}>{Object.entries(USERS).map(([id, u]) => <option key={id} value={id}>{u.name}</option>)}</Select></Field>
          <Field label={t("fieldPriority", lang)}><Select value={draft.priority} onChange={(e) => set("priority", e.target.value as PriorityId)}>{(Object.keys(PRIORITY) as PriorityId[]).map((k) => <option key={k} value={k}>{resolveLabel(PRIORITY[k].label, lang)}</option>)}</Select></Field>
          <Field label={t("fieldStart", lang)}><TextInput type="date" value={draft.start} onChange={(e) => set("start", e.target.value)} /></Field>
          <Field label={t("fieldDue", lang)}><TextInput type="date" value={draft.due} onChange={(e) => set("due", e.target.value)} /></Field>
          <Field label={t("fieldPoints", lang)}><TextInput type="number" min={0} value={draft.points} onChange={(e) => set("points", Number(e.target.value) || 0)} /></Field>
          <Field label={t("fieldDescription", lang)} wide><TextArea value={draft.description} onChange={(e) => set("description", e.target.value)} /></Field>
        </div>
      </div>
      <footer className="kb-detail-foot">
        {onDelete && <Button variant="danger" className="kb-left" onClick={onDelete}>{t("btnDelete", lang)}</Button>}
        <Button onClick={onCancel}>{t("btnCancel", lang)}</Button>
        <Button type="submit" variant="primary" disabled={!ok}>{creating ? t("btnCreate", lang) : t("btnSave", lang)}</Button>
      </footer>
    </form>
  );
}

export { statusColor };
