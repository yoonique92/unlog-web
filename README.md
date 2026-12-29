# 운로그

오늘의 운세, 사주, 궁합, 신년운세를 보여주는 Next.js 웹 서비스입니다.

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

## 테스트

```bash
npm run test:run
npm run lint
npm run build
```

- **테스트 정보 목록**: 테스트 배포를 PC에서 열면 휴대폰 화면 왼쪽에 나옵니다. 누른 정보가 앱에 들어가 로그인, DB, AI 없이 무료 화면을 확인할 수 있습니다.
- **사주 일관성**: `/test/saju`에서 버튼을 누르면 같은 정보로 100번 계산해 결과를 비교합니다.
- **테스트 계정**: 테스트 DB에 `db/migrations`를 번호순으로 적용한 뒤 발급합니다. 1번 양력, 2번 음력, 3번 시간 모름, 4번 신규 사용자입니다. 끝나면 `issue`를 `remove`로 바꿔 지웁니다.

```bash
node --env-file=.env.local scripts/test-account.mjs issue 1 --host localhost --stones 5
```

## GitHub Pages 배포

`node scripts/build-pages.mjs`가 `/unlog-web/` 경로용 정적 파일을 `out/`에 만듭니다. 사주 정보는 브라우저에 저장되고, 로그인, 친구 초대, 결제, 신년운세는 서버가 있어야 동작합니다.

1. 테스트와 정적 빌드를 통과한 커밋의 `out/` 전체를 `.nojekyll`까지 `gh-pages` 루트에 커밋합니다.
2. 배포된 사이트에서 이미지, 페이지 이동, 콘솔 오류를 확인합니다.
3. 문제가 있으면 정상 산출물을 새 커밋으로 되돌립니다. 생성된 파일을 직접 고치거나 강제 푸시하지 않습니다.

`backup/2026-12-12-*` 브랜치는 복구용이므로 지우지 않습니다.

## 아직 연결하지 않은 기능

로그하우스의 오늘의 기록은 화면 메모리에만 남고 새로고침하면 사라집니다. 저장을 연결하기 전에 다음을 정해야 합니다.

- 서버에서 본인 확인, 최대 300자와 감정 값 검증
- 사용자와 한국 날짜마다 기록 하나, 같은 날은 갱신
- 저장 실패, 중복 요청, 동시 편집 처리
- 보관 기간, 삭제, 개인정보 안내
- 가상 예시 기능 제거
