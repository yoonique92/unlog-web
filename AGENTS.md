<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# 운로그 개발 원칙

모든 페이지와 기능에 적용한다. 특정 기기에서 보고된 문제는 전체 반응형 구조에서 드러난 증상으로 보고 공통 원인을 고친다.

## 지침서 안내

작업을 시작하기 전에 해당하는 지침서를 읽는다. 지침끼리 다르면 이 문서가 우선한다.

| 하려는 일 | 읽을 지침서 |
|---|---|
| 모든 작업 | 이 문서 |
| 문구, 색, 그림, 배치 | [project/docs/design.md](project/docs/design.md) |
| 처음 실행, 폴더 위치 | [README.md](README.md)의 실행, 폴더 구조 |
| 환경변수, 테스트, 배포, 관리자 잠금 | [project/docs/development.md](project/docs/development.md) |
| Next.js 코드 | `node_modules/next/dist/docs/`에서 해당 기능 문서 |

새 문서는 `project/docs`에만 만든다. `README.md`, `AGENTS.md`, `CLAUDE.md`와 설정용 JSON은 도구가 루트에서 찾으므로 옮기지 않는다.

## 작업 순서

여러 사람이 각자 AI로 작업한다. 기획·디자인 담당은 개발자가 아닐 수 있으니 쉬운 말로 설명하고, 명령은 대신 실행한다.

- 최신 `main`에서 `design/날짜-작업이름`(디자인) 또는 `feat/날짜-작업이름`(기능) 브랜치를 새로 만들어 작업한다. 이미 합쳐진 브랜치는 다시 쓰지 않는다.
- `main`과 `gh-pages`에는 직접 올리지 않는다. 올린 뒤 브랜치 이름과 바뀐 화면을 사용자에게 알려 개발 담당에게 전하게 한다. 배포는 개발 담당만 한다. 개발 담당이 모아서 squash-merge하면 공개 사이트(`gh-pages`)가 자동으로 바뀐다. 관리자 페이지(Vercel)는 요청받았을 때만 배포한다.
- 디자인 작업은 `src/components`, `src/app`의 화면과 `public/image`만 고친다. 사주 계산(`src/lib/saju`, `src/lib/myeongri`), API, 로그인, 결제, DB, 새 패키지가 필요하면 멈추고 개발 담당과 상의하라고 알린다.
- `.env.local`과 비밀값은 커밋하지 않는다.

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
