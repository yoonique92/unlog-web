# 운로그

오늘의 운세, 사주, 궁합, 신년운세를 보여주는 Next.js 웹 서비스입니다.

AI로 작업할 때는 [AGENTS.md](AGENTS.md)의 지침서 안내부터 읽습니다. 디자인 작업은 [project/docs/design.md](project/docs/design.md)를 함께 봅니다.

## 실행

Node.js 24가 필요합니다.

```bash
npm ci
npm run dev
```

## 환경변수

`.env.local`에 넣고 저장소에는 커밋하지 않습니다. 사용자 데이터와 토큰도 마찬가지입니다.

| 이름 | 용도 |
|---|---|
| `SESSION_SECRET` | 로그인 세션 서명. 32자 이상 |
| `DATABASE_URL`, `UNLOG_POSTGRES_SOURCE_V1=true` | PostgreSQL 연결과 사용 |
| `KAKAO_*`, `NAVER_*`, `GOOGLE_*` | 소셜 로그인 |
| `NEXT_PUBLIC_KAKAO_JAVASCRIPT_KEY` | 카카오톡 친구 초대 |
| `OPENAI_API_KEY` | AI 신년운세. 없으면 기본 풀이로 동작 |
| `UNLOG_DAILY_PREVIEW_LIMIT` | 무료 AI 미리보기를 서비스 전체에서 하루에 만드는 횟수. 기본 30, `0`이면 끔 |
| `OPENAI_PREVIEW_MODEL` | 무료 미리보기에만 쓸 모델. 비우면 유료 풀이와 같은 모델 |
| `NEXT_PUBLIC_UNLOG_STRENGTH_D_PRODUCTION_V1=true` | 신강·신약 공식 `D_FROZEN_V1`. 운영 필수 |
| `NEXT_PUBLIC_UNLOG_TEST_TOOLS=true` | `/test/saju`와 테스트 정보 목록 공개. 테스트 배포 전용 |

`NEXT_PUBLIC_` 값은 빌드할 때 들어가므로 바꾼 뒤 다시 빌드하고 배포합니다. 신강·신약 값이 빠지면 기존 ssaju 공식으로 계산됩니다.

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
| `project/docs` | 작업별 지침서 |
| `project/db`, `project/tests` | DB 마이그레이션, 여러 기능에 걸친 테스트 |
| `project/tools` | 관리자 잠금, 정적 빌드와 브라우저 검증, DB 이전, 글꼴·이미지 변환, 테스트 계정 |
| `project/pages` | GitHub Pages에 올리는 관리자 입구 화면 |
| `project/assets` | 글꼴 원본 |

한 파일만 검사하는 테스트는 그 파일 옆에 둡니다.

## 테스트

```bash
npm run test:run
npm run lint
npm run build
```

- **테스트 정보 목록**: 테스트 배포를 PC에서 열면 휴대폰 화면 왼쪽에 나옵니다. 누른 정보가 앱에 들어가 로그인, DB, AI 없이 무료 화면을 확인할 수 있습니다. 궁합보기에서 상대 추가하기를 누르면 오른쪽에 상대방 정보도 나옵니다(폭 1024px 이상). 이 배포에서는 앱 로그인 화면과 MY 메뉴를 숨깁니다.
- **사주 일관성**: `/test/saju`에서 버튼을 누르면 같은 정보로 100번 계산해 결과를 비교합니다.
- **테스트 계정**: 테스트 DB에 `project/db/migrations`를 번호순으로 적용한 뒤 발급합니다. 1번 양력, 2번 음력, 3번 시간 모름, 4번 신규 사용자입니다. 끝나면 `issue`를 `remove`로 바꿔 지웁니다.

```bash
node --env-file=.env.local project/tools/test-account.mjs issue 1 --host localhost --stones 5
```

### 테스트 배포 잠금

`project/tools/admin-gate/proxy.ts`를 `src/`로 복사해 배포하면 승인된 Google 계정만 볼 수 있습니다. 설정이 빠지면 모두 막고, Vercel 테스트 배포에서 파일이 빠지면 빌드를 멈춥니다. 운영 배포에는 넣지 않습니다.

| 이름 | 용도 |
|---|---|
| `ADMIN_GOOGLE_CLIENT_ID`, `ADMIN_GOOGLE_CLIENT_SECRET` | Google OAuth 클라이언트. 승인된 리디렉션 주소는 `https://<테스트 주소>/admin-gate/callback` |
| `ADMIN_EMAILS` | 승인할 Google 이메일. 쉼표로 구분 |
| `ADMIN_SESSION_SECRET` | 로그인 유지 서명. 32자 이상 |

## GitHub Pages

https://yoonique92.github.io/unlog-web/ 은 테스트 배포로 가는 관리자 로그인 버튼만 보여줍니다. 실제 잠금은 테스트 배포가 맡습니다.

화면을 바꿀 때는 `project/pages/index.html`을 고친 뒤 `gh-pages` 루트의 `index.html`과 `404.html`에 같은 내용을 커밋합니다. 강제 푸시하지 않습니다. GitHub Actions의 화면 비교가 `gh-pages`의 이전 커밋을 기준으로 씁니다.

`node project/tools/pages/build-pages.mjs`는 앱 전체를 정적 파일로 만들어 GitHub Actions에서 검증할 때 씁니다.

## 아직 연결하지 않은 기능

로그하우스의 오늘의 기록은 화면 메모리에만 남고 새로고침하면 사라집니다. 저장을 연결하기 전에 다음을 정해야 합니다.

- 서버에서 본인 확인, 최대 300자와 감정 값 검증
- 사용자와 한국 날짜마다 기록 하나, 같은 날은 갱신
- 저장 실패, 중복 요청, 동시 편집 처리
- 보관 기간, 삭제, 개인정보 안내
- 가상 예시 기능 제거
