// 고른 디자인 "원장": styles.ts의 기본 부품 위에 덮는 규칙. 세로 구분선 컬럼, 상자 없는 행 카드, 고밀도.
export const SKIN_CSS = `
/* C 원장: 세로 구분선으로 나눈 컬럼, 상자 없는 행 카드, 고밀도 */
.kb .kb-board{gap:0;padding:0}
.kb .kb-col{background:transparent;border-radius:0;border-right:1px solid var(--kb-rule)}
.kb .kb-col:last-child{border-right:0}
.kb .kb-col[data-over]{box-shadow:inset 0 0 0 1px var(--s)}
.kb .kb-col-head{height:30px;padding:0 10px;border-bottom:1px solid var(--kb-rule);font-size:11.5px;text-transform:none}
.kb .kb-col-head>.kb-count{margin-left:auto}
.kb .kb-col-body{gap:0;padding:0}
.kb .kb-card{border:0;border-bottom:1px solid var(--kb-rule);border-radius:0;background:transparent;padding:7px 10px;gap:4px}
.kb .kb-card:hover{background:var(--kb-sunk)}
.kb .kb-card[data-sel]{background:var(--kb-accbg);box-shadow:inset 2px 0 0 var(--kb-acc)}
.kb .kb-card-title{font-size:12.5px}
.kb .kb-card-desc{display:none}
.kb .kb-card-kids{background:transparent;padding:0}
.kb .kb-col-add{border-radius:0;padding:7px 10px}
.kb .kb-tree{padding:0}
.kb .kb-row{border-radius:0;border-bottom:1px solid var(--kb-rule2);height:27px}
.kb .kb-row[data-sel]{background:var(--kb-accbg);box-shadow:inset 2px 0 0 var(--kb-acc)}
.kb .kb-steps{background:transparent;border:1px solid var(--kb-rule);border-radius:0;padding:0;gap:0}
.kb .kb-steps>button{border-radius:0;border-right:1px solid var(--kb-rule)}
.kb .kb-steps>button:last-child{border-right:0}
.kb .kb-steps>button[aria-checked=true]{box-shadow:none;background:var(--kb-sunk)}
.kb .kb-props>div{border-bottom:1px dashed var(--kb-rule)}
.kb .kb-btn,.kb .kb-input,.kb .kb-seg,.kb .kb-seg>button,.kb .kb-chip{border-radius:0}
.kb .kb-av{border-radius:3px}
@media (max-width:420px) and (orientation:portrait){
  .kb .kb-col{border-right:0;border-bottom:1px solid var(--kb-rule)}
}
`;
