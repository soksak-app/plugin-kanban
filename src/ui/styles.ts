// 칸반 디자인 시스템의 스타일시트. 모든 화면은 src/ui의 컴포넌트로만 그리고, 컴포넌트는 이 클래스만 쓴다.
// 색과 글꼴은 앱 테마 토큰(--bg, --bg1, --bg2, --card, --fg, --line, --acc, --acc-soft, --font …)을 따르고, 칸반이 더하는 색은 상태 색(--s) 하나다.
// 배치는 페이지 viewport의 미디어 쿼리로 정한다: 탭, 위·아래 사이드바(가로로 넓고 낮음), 좌·우 사이드바(세로로 좁음).
export const UI_CSS = `
.kb{--kb-bg:var(--bg);--kb-panel:var(--card);--kb-sunk:var(--bg2);--kb-side:var(--bg1);--kb-ink:var(--fg);--kb-ink2:var(--fg2);--kb-ink3:var(--fg3);--kb-rule:var(--line);--kb-rule2:var(--line2);--kb-acc:var(--rail);--kb-accbg:var(--acc-soft);--kb-accfg:var(--acc-fg,#fff);--kb-mono:var(--font-mono,ui-monospace,Menlo,monospace);
  position:absolute;inset:0;display:flex;flex-direction:column;background:var(--kb-bg);color:var(--kb-ink);font:13px/1.45 var(--font,system-ui,sans-serif);overflow:hidden}
.kb *{box-sizing:border-box;min-width:0}
/* 사이드바 섹션: 앱 사이드바와 같은 바탕, 그 위에서 한 단계 낮은 면 */
.kb[data-place=sidebar]{--kb-bg:var(--card);--kb-panel:var(--card);--kb-sunk:var(--bg4);--kb-side:var(--card)}
.kb button,.kb input,.kb select,.kb textarea{font:inherit;color:inherit}
.kb ::-webkit-scrollbar{width:8px;height:8px}
.kb ::-webkit-scrollbar-thumb{background:var(--kb-rule);border-radius:8px;border:2px solid transparent;background-clip:content-box}
.kb :focus-visible{outline:2px solid var(--kb-acc);outline-offset:1px}

/* 기본 부품 */
.kb-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:26px;padding:0 10px;border-radius:6px;border:1px solid var(--kb-rule);background:var(--kb-panel);font-weight:600;font-size:12px;cursor:pointer;white-space:nowrap;flex:none}
.kb-btn:hover{border-color:var(--kb-ink3)}
.kb-btn[data-v=primary]{background:var(--kb-acc);border-color:var(--kb-acc);color:var(--kb-accfg)}
.kb-btn[data-v=primary]:hover{filter:brightness(1.08)}
.kb-btn[data-v=quiet]{background:transparent;border-color:transparent;color:var(--kb-ink2)}
.kb-btn[data-v=quiet]:hover{background:var(--kb-sunk);color:var(--kb-ink)}
.kb-btn[data-v=danger]{background:transparent;color:#e5484d;border-color:color-mix(in srgb,#e5484d 40%,transparent)}
.kb-btn:disabled{opacity:.45;cursor:not-allowed}
.kb-icon{width:26px;padding:0}
.kb-toggle{font-weight:500;color:var(--kb-ink2)}
.kb-toggle[aria-pressed=true]{border-color:var(--kb-acc);background:var(--kb-accbg);color:var(--kb-ink)}
.kb-seg{display:inline-flex;gap:2px;padding:2px;border-radius:7px;background:var(--kb-sunk);flex:none}
.kb-seg>button{height:22px;padding:0 9px;border:0;border-radius:5px;background:transparent;color:var(--kb-ink2);font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap}
.kb-seg>button[aria-pressed=true]{background:var(--kb-panel);color:var(--kb-ink);box-shadow:0 0 0 1px var(--kb-rule)}
.kb-input{height:26px;padding:0 9px;border-radius:6px;border:1px solid var(--kb-rule);background:var(--kb-bg);outline:none;font-size:12px}
.kb-input:focus{border-color:var(--kb-acc)}
textarea.kb-input{height:auto;min-height:96px;padding:8px 9px;resize:vertical;line-height:1.5}
.kb-field{display:grid;gap:4px}
.kb-field>span{font-size:11px;font-weight:600;color:var(--kb-ink3)}
.kb-key{font:600 11px var(--kb-mono);color:var(--kb-ink3);white-space:nowrap;flex:none}
.kb-type{display:inline-grid;place-items:center;width:16px;height:16px;border-radius:4px;font:700 9px var(--kb-mono);color:#fff;background:var(--t);flex:none}
.kb-pri{width:7px;height:7px;transform:rotate(45deg);border-radius:1.5px;background:var(--p);flex:none}
.kb-av{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--u);color:#fff;font:700 8.5px var(--kb-mono);flex:none}
.kb-dot{width:8px;height:8px;border-radius:50%;background:var(--s);flex:none}
.kb-sicon{flex:none;display:block}
.kb-ico{flex:none;display:block}
.kb-col-add{display:flex;align-items:center;gap:6px}
.kb-chip{display:inline-flex;align-items:center;gap:5px;height:20px;padding:0 8px;border-radius:6px;background:transparent;box-shadow:inset 0 0 0 1px var(--kb-rule2);color:var(--kb-ink2);font-size:11px;font-weight:600;white-space:nowrap;flex:none;border:0;cursor:pointer}
.kb-count{font:600 11px var(--kb-mono);color:var(--kb-ink3);font-variant-numeric:tabular-nums;flex:none}
.kb-count[data-over]{color:#e8a33d}
.kb-bar{height:3px;border-radius:2px;background:var(--kb-sunk);overflow:hidden;flex:1}
.kb-bar>i{display:block;height:100%;background:var(--s,var(--kb-acc))}
.kb-empty{display:grid;place-items:center;gap:8px;padding:24px 16px;text-align:center;color:var(--kb-ink3);font-size:12px}
.kb-muted{color:var(--kb-ink3)}

/* 머리줄과 경로 */
.kb-bar-top{display:flex;align-items:center;gap:8px;padding:0 8px;height:32px;border-bottom:1px solid var(--kb-rule2);flex:none;overflow-x:auto;scrollbar-width:none}
.kb-bar-top::-webkit-scrollbar{display:none}
.kb-bar-top>.kb-input{width:clamp(90px,24vw,200px)}
.kb-grow{flex:1}
.kb-crumbs{display:flex;align-items:center;gap:2px;overflow:hidden;white-space:nowrap}
.kb-crumbs button{border:0;background:transparent;padding:2px 5px;border-radius:5px;color:var(--kb-ink2);font-weight:600;font-size:12px;cursor:pointer;overflow:hidden;text-overflow:ellipsis}
.kb-crumbs>span:last-child>button{color:var(--kb-ink)}
.kb-crumbs>span>i{color:var(--kb-ink3);font-style:normal;opacity:.6}
.kb-scroll{flex:1;min-height:0;overflow:auto}

/* 보드: 컬럼은 상태 하나, 머리의 굵은 선이 상태 색 */
.kb-board{flex:1;min-height:0;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(132px,1fr);gap:10px;padding:10px;overflow:auto}
.kb-col{display:flex;flex-direction:column;min-height:0;border-radius:10px;background:color-mix(in srgb,var(--kb-side) 60%,transparent)}
.kb-col-head{display:flex;align-items:center;gap:7px;padding:9px 10px 7px;font-weight:550;font-size:12px;flex:none}
.kb-col-head>.kb-count{color:var(--kb-ink3);font-weight:500}
.kb-col-body{display:flex;flex-direction:column;gap:6px;padding:2px 6px 8px;overflow-y:auto;min-height:44px;flex:1}
.kb-col[data-over]{background:color-mix(in srgb,var(--s) 9%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--s) 45%,transparent)}
.kb-col-add{border:0;background:transparent;border-radius:6px;padding:5px 6px;color:var(--kb-ink3);font-size:12px;cursor:pointer;text-align:left}
.kb-col-add:hover{background:var(--kb-sunk)}
.kb-col-add:hover{color:var(--kb-ink)}

/* 이슈 카드 */
.kb-card{display:grid;gap:7px;padding:9px 10px;border-radius:8px;background:var(--kb-panel);border:1px solid var(--kb-rule);cursor:grab;user-select:none;transition:border-color .12s,opacity .12s,transform .12s}
.kb-card:hover{border-color:var(--kb-rule2)}
.kb-card:active{transform:scale(.99)}
.kb-card[data-sel]{border-color:var(--kb-acc);box-shadow:0 0 0 1px var(--kb-acc)}
.kb-card[data-drag]{opacity:.35}
.kb-card[data-stale]{box-shadow:inset 3px 0 0 #e8a33d}
.kb-card-meta{display:flex;align-items:center;gap:6px}
.kb-card-title{font-size:13px;font-weight:500;line-height:1.35;word-break:keep-all;overflow-wrap:anywhere}
.kb-card-desc{font-size:11.5px;color:var(--kb-ink2);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.kb-card-foot{display:flex;align-items:center;gap:6px;font-size:11px;color:var(--kb-ink3)}
.kb-card-foot>.kb-pts{margin-left:auto;font:600 11px var(--kb-mono)}
.kb-card-kids{display:grid;gap:3px;padding:6px 7px;border-radius:5px;background:var(--kb-sunk)}
.kb-card-kid{display:flex;align-items:center;gap:6px;font-size:11px;color:var(--kb-ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kb-card-kid>.kb-sicon{width:11px;height:11px}
.kb-card-kids>.kb-card-prog{display:flex;align-items:center;gap:6px;margin-top:2px}

/* 트리 */
.kb-tree{padding:4px}
.kb-row{display:flex;align-items:center;gap:5px;height:26px;padding:0 6px 0 calc(2px + var(--d,0) * 12px);border-radius:5px;cursor:pointer;white-space:nowrap;font-size:12.5px}
.kb-row:hover{background:var(--kb-sunk)}
.kb-row[data-sel]{background:var(--kb-accbg)}
.kb-row-title{flex:1;overflow:hidden;text-overflow:ellipsis}
.kb-row-twist{width:12px;height:18px;border:0;background:transparent;color:var(--kb-ink3);cursor:pointer;padding:0;flex:none;font-size:9px;display:grid;place-items:center;border-radius:3px}
.kb-row-twist:is(button):hover{background:var(--kb-rule);color:var(--kb-ink)}

/* 상세 */
.kb-detail{display:flex;flex-direction:column;min-height:0;flex:1}
.kb-detail-head{display:flex;align-items:center;gap:6px;padding:0 6px 0 12px;height:36px;border-bottom:1px solid var(--kb-rule);flex:none}
.kb-detail-body{flex:1;min-height:0;overflow:auto;padding:14px 12px 18px;display:grid;gap:14px;align-content:start}
.kb-detail-title{margin:0;font-size:15px;font-weight:650;line-height:1.35;letter-spacing:-.01em;word-break:keep-all;overflow-wrap:anywhere;text-wrap:pretty}
.kb-steps{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2px;padding:2px;border-radius:7px;background:var(--kb-sunk)}
.kb-steps>button{display:flex;align-items:center;justify-content:center;gap:5px;height:26px;border:0;border-radius:5px;background:transparent;color:var(--kb-ink3);font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;overflow:hidden}
.kb-steps>button:hover{color:var(--kb-ink)}
.kb-steps>button[aria-checked=true]{background:var(--kb-panel);color:var(--kb-ink);box-shadow:0 0 0 1px var(--kb-rule)}
.kb-steps>button:not([aria-checked=true])>span{display:none}
.kb-props{margin:0;display:grid;gap:2px}
.kb-props>div{display:grid;grid-template-columns:minmax(64px,34%) minmax(0,1fr);align-items:center;min-height:26px;gap:8px}
.kb-props dt{color:var(--kb-ink3);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kb-props dd{margin:0;display:flex;align-items:center;gap:6px;font-size:12px;min-width:0}
.kb-props dd>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kb-sec{padding-top:12px;border-top:1px solid var(--kb-rule)}
.kb-prose{margin:0;white-space:pre-wrap;font-size:12.5px;line-height:1.6;color:var(--kb-ink2);word-break:keep-all;overflow-wrap:anywhere}
.kb-hist{margin:0;padding:0;list-style:none;display:grid;gap:10px;position:relative}
.kb-hist::before{content:"";position:absolute;left:5.5px;top:8px;bottom:8px;width:1px;background:var(--kb-rule2)}
.kb-hist>li{display:grid;grid-template-columns:12px minmax(0,1fr);gap:8px;align-items:start;position:relative}
.kb-hist>li>svg,.kb-hist-dot{margin-top:2px;background:var(--kb-bg);border-radius:50%}
.kb-hist-dot{width:12px;height:12px;box-shadow:inset 0 0 0 1.5px var(--kb-ink3)}
.kb-hist b{display:flex;align-items:center;gap:4px;flex-wrap:wrap;font-size:12px;font-weight:550}
.kb-hist small{display:block;font-size:11px;color:var(--kb-ink3);margin-top:1px}
.kb-h{font-size:11px;font-weight:600;color:var(--kb-ink3);margin:0 0 8px}
.kb-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.kb-form>.kb-wide{grid-column:1/-1}
.kb-detail-foot{display:flex;gap:6px;justify-content:flex-end;padding:10px 12px;border-top:1px solid var(--kb-rule2);flex:none}
.kb-detail-foot>.kb-left{margin-right:auto}


/* 넓은 화면 공통 */
.kb-page{padding:12px clamp(10px,2.4vw,22px) 20px;min-height:0}
.kb-narrow{max-width:760px}
.kb-link{border:0;background:transparent;cursor:pointer;padding:0}
.kb-link:hover{color:var(--kb-ink)}
.kb-stats{display:inline-flex;gap:12px;font-size:12px;color:var(--kb-ink2);white-space:nowrap}
.kb-stats b{font:600 12px var(--kb-mono);color:var(--kb-ink)}
.kb-stats>[data-warn]{color:#e8a33d;font-weight:600}
.kb-audit{display:inline-flex;align-items:center;gap:7px;height:20px;padding:0 8px;border-radius:10px;border:1px solid var(--kb-rule);font:600 11px var(--kb-mono);flex:none}
.kb-audit[data-discard]{border-color:#e5484d;color:#e5484d}
.kb-audit>span{display:inline-flex;align-items:center;gap:3px;color:var(--s)}
.kb-audit>span>i{width:6px;height:6px;border-radius:2px;background:var(--s)}
.kb-audit>span[data-zero]{color:var(--kb-ink3);opacity:.6}

/* 아웃라인 */
.kb-outline{max-width:860px;display:grid;gap:1px}
.kb-orow{display:flex;align-items:center;gap:8px;min-height:32px;padding:0 6px 0 calc(6px + var(--d,0) * 20px);border-radius:5px}
.kb-orow:hover{background:var(--kb-sunk)}
.kb-orow:focus-within{background:var(--kb-accbg)}
.kb-orow-title{flex:1 1 auto;min-width:12ch;border:0;outline:0;background:transparent;padding:4px 0;font-size:13px}
.kb-orow[data-epic] .kb-orow-title{font-weight:650;font-size:14px}
.kb-orow-desc{flex:0 1 auto;max-width:30%;font-size:11.5px;color:var(--kb-ink3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.kb-outline>.kb-col-add{margin-top:6px;text-align:left;padding:6px 10px}

/* 간트 */
.kb-gantt{--gantt-label:clamp(140px,26%,260px);border:1px solid var(--kb-rule2);border-radius:8px;overflow:auto;min-width:0}
.kb-gantt-head{display:grid;grid-template-columns:var(--gantt-label) repeat(var(--weeks),minmax(70px,1fr));height:32px;border-bottom:1px solid var(--kb-rule2);font-size:11px;color:var(--kb-ink3);min-width:560px}
.kb-gantt-head>span{display:flex;align-items:center;gap:4px;padding:0 10px;border-right:1px solid var(--kb-rule2);white-space:nowrap}
.kb-gantt-head b{color:var(--kb-ink);font-weight:600}
.kb-gantt-body{position:relative;min-width:560px}
.kb-gantt-row{display:grid;grid-template-columns:var(--gantt-label) 1fr;height:30px;border-bottom:1px solid var(--kb-rule2);cursor:pointer}
.kb-gantt-row:hover{background:var(--kb-sunk)}
.kb-gantt-label{display:flex;align-items:center;gap:6px;padding:0 10px 0 22px;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-right:1px solid var(--kb-rule2)}
.kb-gantt-row[data-epic] .kb-gantt-label{padding-left:10px;font-weight:600}
.kb-gantt-track{position:relative}
.kb-gantt-bar{position:absolute;top:7px;height:16px;border-radius:4px;background:var(--s);color:#fff;font:600 10px var(--kb-mono);padding:0 6px;display:flex;align-items:center;overflow:hidden;white-space:nowrap}
.kb-gantt-row[data-epic] .kb-gantt-bar{top:12px;height:6px;padding:0;opacity:.8}
.kb-gantt-today{position:absolute;top:0;bottom:0;width:2px;background:#e5484d;z-index:2;pointer-events:none}

/* 타임라인 */
.kb-tl-day{margin-bottom:14px}
.kb-tl-item{display:flex;align-items:center;gap:8px;padding:7px 8px;border-radius:6px;cursor:pointer;flex-wrap:wrap}
.kb-tl-item:hover{background:var(--kb-sunk)}

/* 표 */
.kb-table-wrap{overflow-x:auto;border:1px solid var(--kb-rule2);border-radius:8px}
.kb-table{width:100%;border-collapse:collapse;font-size:12.5px}
.kb-table th{position:sticky;top:0;background:var(--kb-side);text-align:left;font-size:11px;font-weight:600;color:var(--kb-ink3);padding:8px 10px;cursor:pointer;white-space:nowrap;border-bottom:1px solid var(--kb-rule2)}
.kb-table th[aria-sort]{color:var(--kb-ink)}
.kb-table td{padding:7px 10px;border-bottom:1px solid var(--kb-rule2);white-space:nowrap}
.kb-table tbody tr{cursor:pointer}
.kb-table tbody tr:hover{background:var(--kb-sunk)}
.kb-td-title{white-space:normal!important;min-width:16ch}
.kb-num{font:500 12px var(--kb-mono);font-variant-numeric:tabular-nums}
.kb-cell{display:inline-flex;align-items:center;gap:6px}

/* 캘린더 */
.kb-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border:1px solid var(--kb-rule2);border-radius:8px;overflow:hidden}
.kb-cal-wd{padding:6px 8px;font-size:11px;font-weight:600;color:var(--kb-ink3);background:var(--kb-side);border-bottom:1px solid var(--kb-rule2)}
.kb-cal-day{min-height:88px;padding:5px 6px;display:flex;flex-direction:column;gap:3px;border-right:1px solid var(--kb-rule2);border-bottom:1px solid var(--kb-rule2)}
.kb-cal-day[data-off]{background:var(--kb-side)}
.kb-cal-n{font:600 11px var(--kb-mono);color:var(--kb-ink2)}
.kb-cal-day[data-today] .kb-cal-n{color:var(--kb-acc)}
.kb-cal-item{display:flex;align-items:center;gap:4px;border:0;border-radius:4px;background:var(--kb-sunk);padding:1px 5px;font:600 10px var(--kb-mono);color:var(--kb-ink2);cursor:pointer;overflow:hidden;white-space:nowrap}
@media (max-width:600px){.kb-cal-day{min-height:56px}.kb-cal-item{font-size:9px}.kb-orow-desc{display:none}}

/* 사이드바 폭(좁음): 키·검색처럼 덜 중요한 것을 뺀다 */
@media (max-width:300px){
  .kb-row>.kb-key,.kb-bar-top>.kb-input{display:none}
  .kb-crumbs>span:not(:last-child){display:none}
  .kb-steps>button>span{display:none}
  .kb-props>div{grid-template-columns:minmax(52px,38%) minmax(0,1fr)}
}
/* 좌·우 사이드바처럼 폭이 좁으면: 컬럼을 위에서 아래로 쌓는다(좁고 세로로 길 때만: 넓은 탭이나 낮은 위쪽 사이드바는 가로로 둔다) */
@media (max-width:420px) and (orientation:portrait){
  .kb-board{grid-auto-flow:row;grid-auto-columns:auto;grid-auto-rows:max-content;gap:8px;padding:8px}
  .kb-col-body{overflow:visible}
  .kb-form{grid-template-columns:minmax(0,1fr)}
}
/* 위·아래 사이드바처럼 낮으면: 머리줄을 숨기고 카드를 한 줄로 */
@media (orientation:landscape) and (max-height:260px){
  .kb-board{grid-auto-columns:minmax(110px,1fr);gap:6px;padding:6px}
  .kb-col-head{padding:5px 8px 3px}
  .kb-card{grid-template-columns:auto minmax(0,1fr);align-items:center;gap:6px;padding:5px 7px}
  .kb-card-title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px}
  .kb-card-desc,.kb-card-foot,.kb-card-kids,.kb-card-drill{display:none}
  .kb-card-meta>.kb-key,.kb-card-meta>.kb-pri,.kb-card-meta>.kb-stale{display:none}
  .kb-col-add{display:none}
  .kb-bar-top[data-auto-hide]{display:none}
}
/* 아주 낮은 위·아래 사이드바: 카드를 빼고 상태별 개수만 한 줄로(잘린 카드 줄을 보이지 않는다) */
@media (orientation:landscape) and (max-height:100px){
  .kb-board{grid-auto-rows:100%;padding:0;overflow:hidden}
  .kb-col-body{display:none}
  .kb .kb-col-head{height:100%;border-bottom:0;font-size:12px}
}
@media (prefers-reduced-motion:reduce){.kb *{transition:none!important}}
`;
