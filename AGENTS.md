<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# 운로그 개발 원칙

모든 페이지와 기능에 적용한다. 특정 기기에서 보고된 문제는 전체 반응형 구조에서 드러난 증상으로 보고 공통 원인을 고친다.

## 레이아웃

- 기기 모델명이나 특정 화면 크기 하나만을 위한 분기, 좌표, 보정값을 추가하지 않는다.
- container 크기, aspect-ratio, Grid/Flex, `clamp()`, container query, 공통 token 순으로 해결한다. breakpoint는 레이아웃이 실제로 바뀌는 경계에만 둔다.
- 의도적으로 나눈 PC와 모바일 디자인은 유지한다. 한 장면에 속한 요소는 같은 container 좌표계를 쓴다.

## 기능과 애니메이션

- 기능 코드와 결과는 모든 환경에서 같아야 한다. 플랫폼별 차이가 꼭 필요하면 영향 범위를 먼저 알린다.
- 애니메이션의 시간, easing, 순서도 공통으로 쓴다. 느리면 timing을 바꾸지 말고 preload, rerender, repaint, 이미지 크기를 먼저 확인한다. `prefers-reduced-motion`은 예외로 지원한다.

## 이미지

- AppShell, Scene, Canvas 전체에 `transform: scale()`, `zoom`, `translateZ(0)`을 쓰지 않고, `will-change`를 오래 켜두지 않는다.
- 투명 이미지는 원본 해상도, alpha 영역, 실제 표시 크기를 확인한다.

## 변경 범위

- 요청한 요소와 꼭 필요한 코드만 고치고, 기존 미커밋 변경을 보존한다. 요청하지 않은 디자인 통일이나 리팩터링을 넣지 않는다.
- Header, BottomNavigation, 버튼 같은 공통 UI는 복제하지 않는다. 고칠 때는 영향받는 페이지를 먼저 알리고 함께 확인한다.

## 검증과 보고

- 고치기 전에 실제 적용된 스타일과 원인을 확인한다.
- 고친 뒤 작은·중간·큰 모바일 container와 노트북·데스크톱·큰 PC 화면을 확인하고 TypeScript, ESLint, 관련 테스트를 실행한다.
- 변경 파일, 규칙, 영향 범위, 검증 결과, 일부러 바꾸지 않은 영역을 보고한다.

## 커밋

- 역할별로 나누고 `feat:`, `fix:`, `perf:`, `refactor:`, `docs:`, `test:`, `chore:` 접두어를 붙인다.
- 본문에는 `* 000 추가`, `* 000 개선 (110 line to 80)`처럼 바뀐 내용을 적는다.
