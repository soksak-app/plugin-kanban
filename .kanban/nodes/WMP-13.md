---
status: inprogress
type: task
priority: high
rank: zzw
parent: WMP-1
blocked_by: [WMP-6, WMP-11]
---

# 앱에서 검증: 추가·드래그·직접 수정·동시 수정·git diff

scripts/check-app/install.mjs: plugin·sidecar release를 로컬 registry로 버리는 설정 폴더에 설치. 확인됨: 설치, 명령, 파일 생성·History, 직접 수정 반영(탭·service), git diff 1파일. 남음: UI 조작(드래그, 들여쓰기 키)은 exposes.element(WMP-15) 뒤에 검사로.
