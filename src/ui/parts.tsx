// 디자인 시스템의 기본 부품. 화면은 이 부품과 issue.tsx의 칸반 부품으로만 그리고, 모양은 styles.ts의 클래스가 정한다.
// 색이 값에 따라 달라지는 곳(상태·타입·우선순위·사람)은 CSS 변수 하나(--s, --t, --p, --u)만 넘긴다.
import type { CSSProperties, ReactNode, ButtonHTMLAttributes, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import type { NodeType, PriorityId, StatusId } from "@/types";
import { PRIORITY, STATUSES, TYPES, resolveLabel } from "@/refs";
import { userMeta } from "@/view/ui";

const vars = (v: Record<string, string>) => v as CSSProperties;
export const statusColor = (s: StatusId) => STATUSES.find((m) => m.id === s)?.color ?? "#8a93a4";
export const statusLabel = (s: StatusId, lang: string) => {
  const m = STATUSES.find((x) => x.id === s);
  return m ? resolveLabel(m.label, lang) : s;
};

/** 아이콘: 16 격자, 1.5 선, 끝 둥글게. 글자 기호(▸ ✕ → +)는 쓰지 않는다. */
const ICONS = {
  chevron: "M6 4l4 4-4 4",
  close: "M4.5 4.5l7 7M11.5 4.5l-7 7",
  plus: "M8 3.5v9M3.5 8h9",
  arrow: "M3.5 8h9M9 4.5 12.5 8 9 11.5",
  search: "M7 11.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM10.3 10.3 13 13",
  edit: "M10.5 3.5l2 2L6 12H4v-2l6.5-6.5Z",
} as const;
export type IconName = keyof typeof ICONS;
export function Icon({ name, size = 14 }: { name: IconName; size?: number }) {
  return (
    <svg className="kb-ico" width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

/** 화면의 뿌리. place="sidebar"면 앱 사이드바의 바탕(--card)을 그대로 쓴다: 캡션과 섹션이 한 면으로 이어진다. */
export function Shell({ children, place }: { children: ReactNode; place?: "sidebar" }) {
  return <div className="kb" {...(place ? { "data-place": place } : {})}>{children}</div>;
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "quiet" | "danger"; icon?: boolean };
export function Button({ variant, icon, className, ...rest }: BtnProps) {
  return <button type="button" {...rest} data-v={variant} className={`kb-btn${icon ? " kb-icon" : ""}${className ? ` ${className}` : ""}`} />;
}

export function Segmented<T extends string>({ value, options, onChange, nodePath }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; nodePath?: (id: T) => string }) {
  return (
    <div className="kb-seg" role="group">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)} {...(nodePath ? { "data-node": nodePath(o.id) } : {})}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** 켜고 끄는 버튼. 켜지면 강조색 테두리. */
export function Toggle({ on, onChange, children, title }: { on: boolean; onChange: (on: boolean) => void; children: ReactNode; title?: string }) {
  return <button type="button" className="kb-btn kb-toggle" aria-pressed={on} title={title} onClick={() => onChange(!on)}>{children}</button>;
}

export const TextInput = (p: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className="kb-input" />;
export const TextArea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className="kb-input" />;
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => <select {...p} className="kb-input" />;

export function Field({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <label className={`kb-field${wide ? " kb-wide" : ""}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export const Key = ({ children }: { children: ReactNode }) => <span className="kb-key">{children}</span>;
export const TypeMark = ({ type }: { type: NodeType }) => <span className="kb-type" style={vars({ "--t": TYPES[type].color })} title={type}>{TYPES[type].letter}</span>;
export const PriorityMark = ({ priority, lang }: { priority: PriorityId; lang: string }) => <span className="kb-pri" style={vars({ "--p": PRIORITY[priority].color })} title={resolveLabel(PRIORITY[priority].label, lang)} />;
export function Avatar({ user }: { user: string }) {
  const u = userMeta(user);
  return <span className="kb-av" style={vars({ "--u": u.color })} title={u.name}>{u.initials}</span>;
}
/** 상태 아이콘: 점선 원(백로그), 빈 원(예정), 반(진행), 3/4(리뷰), 체크(완료). 색은 상태 색 하나. */
const FILL: Record<StatusId, number> = { backlog: 0, todo: 0, inprogress: 0.5, review: 0.75, done: 1 };
export function StatusIcon({ status, size = 14 }: { status: StatusId; size?: number }) {
  const f = FILL[status] ?? 0;
  const r = 3.2;
  const a = f * 2 * Math.PI;
  const x = 7 + r * Math.sin(a);
  const y = 7 - r * Math.cos(a);
  return (
    <svg className="kb-sicon" width={size} height={size} viewBox="0 0 14 14" style={vars({ "--s": statusColor(status) })} aria-hidden="true">
      {status === "done" ? (
        <>
          <circle cx="7" cy="7" r="6" fill="var(--s)" />
          <path d="M4.3 7.2 6.2 9l3.5-3.8" fill="none" stroke="var(--kb-bg)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <circle cx="7" cy="7" r="5.6" fill="none" stroke="var(--s)" strokeWidth="1.5" {...(status === "backlog" ? { strokeDasharray: "1.8 1.6" } : {})} />
          {f > 0 && <path d={`M7 7V${7 - r}A${r} ${r} 0 ${f > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}Z`} fill="var(--s)" />}
        </>
      )}
    </svg>
  );
}
export const StatusDot = StatusIcon;
export function StatusChip({ status, lang, onClick, title }: { status: StatusId; lang: string; onClick?: () => void; title?: string }) {
  return (
    <button type="button" className="kb-chip" style={vars({ "--s": statusColor(status) })} onClick={onClick} title={title} disabled={!onClick}>
      <StatusIcon status={status} size={12} />
      {statusLabel(status, lang)}
    </button>
  );
}
/** 색이 정해진 작은 표(검증 배지 등). */
export function Tag({ color, children, title, nodePath }: { color: string; children: ReactNode; title?: string; nodePath?: string }) {
  return <span className="kb-chip" style={vars({ "--s": color })} title={title} {...(nodePath ? { "data-node": nodePath } : {})}>{children}</span>;
}
export const Count = ({ value, limit }: { value: number; limit?: number }) => (
  <span className="kb-count" {...(limit != null && value > limit ? { "data-over": "" } : {})}>{limit != null ? `${value}/${limit}` : value}</span>
);
export const Progress = ({ pct, color }: { pct: number; color?: string }) => (
  <span className="kb-bar" style={color ? vars({ "--s": color }) : undefined}><i style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} /></span>
);
export const Empty = ({ children }: { children: ReactNode }) => <div className="kb-empty">{children}</div>;

export function TopBar({ children, autoHide }: { children: ReactNode; autoHide?: boolean }) {
  return <header className="kb-bar-top" {...(autoHide ? { "data-auto-hide": "" } : {})}>{children}</header>;
}
export const Grow = () => <span className="kb-grow" />;

export function Crumbs({ items, onPick }: { items: { id: string | null; label: string }[]; onPick: (id: string | null) => void }) {
  return (
    <nav className="kb-crumbs">
      {items.map((c, i) => (
        <span key={`${c.id}:${i}`} style={{ display: "contents" }}>
          {i > 0 && <i>/</i>}
          <button type="button" onClick={() => onPick(c.id)}>{c.label}</button>
        </span>
      ))}
    </nav>
  );
}
