# 운로그 ✦

운로그는 오늘의 운세, 사주, 궁합, 신년운세를 양 캐릭터와 함께 보는 모바일 웹 서비스입니다. 태어난 날짜와 시간으로 네 기둥을 계산하고, 결과를 쉬운 말로 풀어 줍니다.

**[운로그 보기](https://yoonique92.github.io/unlog-web/)** · [관리자 페이지](https://unlog-test.vercel.app) (승인된 관리자만) · [지침서](#지침서)

![홈, 로그프렌즈, 사주보기, 궁합보기 화면이 나란히 놓여 있다. 홈에는 보라색 지붕 집과 양 캐릭터, 로그프렌즈에는 오늘의 찰떡 궁합과 친구 목록이 보인다](project/docs/assets/screens.webp)

## 화면 주소

| 주소 | 용도 |
|---|---|
| [공개 사이트](https://yoonique92.github.io/unlog-web/) | 누구나 보는 화면입니다. 개발 담당이 `main`에 합치면 바뀝니다. |
| [관리자 페이지](https://unlog-test.vercel.app) | 승인된 관리자가 구글로 로그인해 테스트 정보로 기능을 확인합니다. 필요할 때만 배포합니다. |

## 할 수 있는 일

| 화면 | 내용 |
|---|---|
| 홈, 오늘의 운세 | 캐릭터와 함께 하루 운세를 뽑고 풀이를 읽습니다. |
| 사주보기 | 네 기둥, 오행, 신강·신약, 합·충을 계산해 성향을 풀어 줍니다. |
| 로그프렌즈 | 친구를 초대하고 오늘 잘 맞는 친구를 확인합니다. |
| 궁합보기 | 상대의 생년월일을 넣고 두 사람의 궁합을 봅니다. |
| 신년운세 | 한 해 흐름을 봅니다. AI 풀이는 하루 횟수를 제한하고, 넘으면 기본 풀이를 보여줍니다. |
| 로그하우스 | 오늘의 기분과 짧은 기록을 남깁니다. 저장 기능은 준비 중입니다. |

대운 흐름, 월별 운세, 주제별 운세는 준비 중입니다.

## 기술 스택

| 구간 | 쓰는 것 |
|---|---|
| 화면, API | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| 사주 계산 | ssaju와 직접 만든 신강·신약, 합·충 판정 |
| 데이터 | PostgreSQL |
| AI 풀이 | OpenAI API |
| 테스트 | Vitest, Testing Library, Playwright |
| 배포 | GitHub Pages(공개 사이트), Vercel(관리자 페이지) |

## 실행

Node.js 24가 필요합니다.

```bash
git clone https://github.com/yoonique92/unlog-web
cd unlog-web
npm ci
```

폴더에 `.env.local` 파일을 만들고 아래를 넣습니다. 관리자 페이지와 같은 환경이 됩니다.

```
NEXT_PUBLIC_UNLOG_PAGES=true
NEXT_PUBLIC_UNLOG_TEST_TOOLS=true
NEXT_PUBLIC_UNLOG_STRENGTH_D_PRODUCTION_V1=true
```

```bash
npm run dev
```

http://localhost:3000 을 PC에서 열면 휴대폰 화면 왼쪽에 테스트 정보가 나옵니다. 로그인, DB, AI 없이 쓸 수 있습니다.

## 작업 순서

```mermaid
flowchart LR
    A["main에서<br/>새 브랜치"] --> B["내 컴퓨터에서<br/>AI와 수정"]
    B --> C["커밋하고<br/>GitHub에 올리기"]
    C --> D["개발 담당이<br/>확인하고 squash"]
    D --> E["main에 합치면<br/>공개 사이트 자동 배포"]
    E -.-> F["필요할 때만<br/>관리자 페이지 배포"]
```

디자인 작업은 브랜치에 올리기까지만 하고, 배포는 개발 담당이 합니다. `main`과 `gh-pages`에는 직접 올리지 않습니다. 브랜치 이름은 디자인이면 `design/날짜-작업이름`, 기능이면 `feat/날짜-작업이름`으로 짓습니다.

## 지침서

AI에게는 "작업하기 전에 AGENTS.md를 읽어 줘"라고 먼저 말합니다.

| 하려는 일 | 읽을 지침서 |
|---|---|
| 모든 작업의 공통 규칙 | [AGENTS.md](AGENTS.md) |
| 문구, 색, 그림, 배치 | [디자인 지침](project/docs/design.md) |
| 환경변수, 테스트, 배포, 관리자 잠금 | [개발 지침](project/docs/development.md) |

## 폴더 구조

화면과 서버 코드는 `src/`, 화면에 내려가는 파일은 `public/`, 개발에만 쓰는 파일은 `project/`에 둡니다. 루트에는 설정 파일만 있습니다.

| 폴더 | 내용 |
|---|---|
| `src/app/` | 화면 주소와 API(`src/app/api`). `src/app/dev`는 개발용 검증 화면 |
| `src/components/<기능>/` | 화면 부품. 공통 틀은 `layout`, 여러 화면이 쓰는 부품은 `common`, 테스트 도구는 `test` |
| `src/lib/saju`, `src/lib/myeongri` | 네 기둥 계산과 신강·신약 판정 |
| `src/lib/today`, `src/lib/yearly`, `src/lib/interpretation` | 오늘의 운세, 신년운세, 성향 풀이 문장 |
| `src/lib/friends`, `src/lib/stones`, `src/lib/user` | 친구와 궁합, 운석, 사용자 정보 |
| `src/lib/server` | 서버에서만 쓰는 로그인, DB, 데이터 연결, AI 지시문 |
| `public/` | 화면에 내려가는 이미지와 글꼴 |
| `project/docs` | 작업별 지침서와 README 그림 |
| `project/db`, `project/tests` | DB 마이그레이션, 여러 기능에 걸친 테스트 |
| `project/tools` | 관리자 잠금, 정적 빌드와 브라우저 검증, DB 이전, 글꼴·이미지 변환, 테스트 계정 |
| `project/assets` | 글꼴 원본 |

한 파일만 검사하는 테스트는 그 파일 옆에 둡니다.
