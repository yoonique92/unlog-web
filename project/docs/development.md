# 개발 지침

환경변수, 테스트, 배포 방법을 모았습니다. 처음 실행하는 방법은 [README.md](../../README.md)에 있습니다.

## 환경변수

`.env.local`에 넣고 저장소에는 커밋하지 않습니다. 사용자 데이터와 토큰도 마찬가지입니다.

| 이름 | 용도 |
|---|---|
| `DATABASE_URL` | PostgreSQL 연결. 회원, 로그인 기록, 친구를 저장 |
| `KAKAO_REST_API_KEY`, `KAKAO_CLIENT_SECRET`, `KAKAO_REDIRECT_URI` | 카카오 로그인 |
| `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET`, `NAVER_REDIRECT_URI` | 네이버 로그인 |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Google 로그인 |
| `NEXT_PUBLIC_KAKAO_JAVASCRIPT_KEY` | 카카오톡 친구 초대 |
| `OPENAI_API_KEY` | AI 신년운세. 없으면 기본 풀이로 동작 |
| `UNLOG_DAILY_PREVIEW_LIMIT` | 무료 AI 미리보기를 서비스 전체에서 하루에 만드는 횟수. 기본 30, `0`이면 끔 |
| `OPENAI_PREVIEW_MODEL` | 무료 미리보기에만 쓸 모델. 비우면 유료 풀이와 같은 모델 |
| `NEXT_PUBLIC_UNLOG_STRENGTH_D_PRODUCTION_V1=true` | 신강·신약 공식 `D_FROZEN_V1`. 운영 필수 |
| `NEXT_PUBLIC_UNLOG_TEST_TOOLS=true` | `/test/saju`와 테스트 정보 목록 공개. 테스트 배포 전용 |

`NEXT_PUBLIC_` 값은 빌드할 때 들어가므로 바꾼 뒤 다시 빌드하고 배포합니다. 신강·신약 값이 빠지면 기존 ssaju 공식으로 계산됩니다.

로그인 돌아올 주소(`*_REDIRECT_URI`)는 `https://<주소>/api/auth/kakao/callback`처럼 적고 각 개발자 사이트에도 똑같이 등록합니다. 키나 `DATABASE_URL`이 없는 방법은 누르면 사용할 수 없다고 안내합니다. DB에는 `project/db/migrations`를 번호순으로 모두 적용해야 합니다.

## 로그인

- 쿠키에는 무작위 토큰만 있고 `auth_sessions`에는 그 해시를 7일 동안 저장합니다. 로그아웃하면 기록을 지워 바로 끊깁니다.
- 한 회원이 MY에서 카카오, 네이버, Google을 함께 연결할 수 있습니다. 이미 다른 회원이 쓰는 계정은 연결하지 않으며 회원끼리 합치지 않습니다.
- 로그인 방법의 주소와 키 이름은 `src/lib/server/auth/oauth.ts` 한곳에 있습니다.

## 테스트

```bash
npm run test:run
npm run lint
npm run build
```

- **테스트 정보 목록**: 관리자 페이지나 로컬 화면을 PC에서 열면 휴대폰 화면 왼쪽에 나옵니다. 누른 정보가 앱에 들어가 로그인, DB, AI 없이 무료 화면을 확인할 수 있습니다. 궁합보기에서 상대 추가하기를 누르면 오른쪽에 상대방 정보도 나옵니다(폭 1024px 이상). 이 배포에서는 앱 로그인 화면과 MY 메뉴를 숨깁니다.
- **사주 일관성**: `/test/saju`에서 버튼을 누르면 같은 정보로 100번 계산해 결과를 비교합니다.
- **테스트 계정**: 테스트 DB에 `project/db/migrations`를 번호순으로 적용한 뒤 발급합니다. 1번 양력, 2번 음력, 3번 시간 모름, 4번 신규 사용자입니다. 끝나면 `issue`를 `remove`로 바꿔 지웁니다.

```bash
node --env-file=.env.local project/tools/test-account.mjs issue 1 --host localhost --stones 5
```

### 관리자 페이지 잠금

`project/tools/admin-gate/proxy.ts`를 `src/`로 복사해 배포하면 승인된 Google 계정만 볼 수 있습니다. 설정이 빠지면 모두 막고, Vercel 테스트 배포에서 파일이 빠지면 빌드를 멈춥니다. 공개 사이트에는 넣지 않습니다.

| 이름 | 용도 |
|---|---|
| `ADMIN_GOOGLE_CLIENT_ID`, `ADMIN_GOOGLE_CLIENT_SECRET` | Google OAuth 클라이언트. 승인된 리디렉션 주소는 `https://<테스트 주소>/admin-gate/callback` |
| `ADMIN_EMAILS` | 승인할 Google 이메일. 쉼표로 구분 |
| `ADMIN_SESSION_SECRET` | 로그인 유지 서명. 32자 이상 |

## 배포

| 주소 | 브랜치 | 배포 방법 |
|---|---|---|
| [공개 사이트](https://yoonique92.github.io/unlog-web/) | `gh-pages` | 개발 담당이 `main`에 화면이나 패키지 변경을 합치면 자동 배포 |
| [관리자 페이지](https://unlog-test.vercel.app) | `main` | 요청할 때만 Vercel에 배포해 하루 배포 횟수를 아낌 |

공개 사이트는 `.github/workflows/publish-pages.yml`이 테스트와 정적 빌드를 통과한 `out/`을 `gh-pages`에 새 커밋으로 올립니다. 개발 담당(`MinsangKwak`) 계정으로 합치거나 실행했을 때만 배포하며, 다른 사람이 올린 작업은 배포되지 않습니다. 다시 배포하려면 GitHub의 Actions에서 **Publish public site**를 골라 **Run workflow**를 누릅니다.

- 사주 정보는 방문자의 브라우저에 저장합니다. 로그인, 친구 초대, 결제, 신년운세는 서버가 있어야 해서 공개 사이트에서는 동작하지 않습니다.
- 테스트 정보 목록은 공개 사이트에 나오지 않습니다.
- `gh-pages`의 파일을 직접 고치거나 강제 푸시하지 않습니다. 문제가 생기면 `main`에서 되돌려 다시 배포합니다. 자동 검사의 화면 비교가 `gh-pages`의 이전 커밋을 기준으로 씁니다.

로컬에서 공개용 파일을 만들 때는 `node project/tools/pages/build-pages.mjs`를 실행합니다. 결과는 `out/`에 생깁니다.

## 아직 연결하지 않은 기능

로그하우스의 오늘의 기록은 화면 메모리에만 남고 새로고침하면 사라집니다. 저장을 연결하기 전에 다음을 정해야 합니다.

- 서버에서 본인 확인, 최대 300자와 감정 값 검증
- 사용자와 한국 날짜마다 기록 하나, 같은 날은 갱신
- 저장 실패, 중복 요청, 동시 편집 처리
- 보관 기간, 삭제, 개인정보 안내
- 가상 예시 기능 제거

## 새로 만들기 전에 다시 쓸 함수

같은 일을 하는 함수를 또 만들지 않는다. 아래에 있으면 가져다 쓴다.

| 하려는 일 | 가져올 곳 |
|---|---|
| 저장된 내 정보 읽기, 저장, 지우기 | `src/lib/user/savedUser.ts` |
| 회원 정보로 사주 계산 | `src/lib/user/userSaju.ts`의 `getUserSaju` |
| 한자 간지를 한글로, 일주 캐릭터 이름 | `src/lib/saju/dayPillarCharacter.ts` |
| 오행 관계표, 네 기둥 순서 | `src/lib/saju/elements.ts` |
| API 오류 응답, 로그인 필요 응답 | `src/lib/server/api/responses.ts` |
| DB 날짜와 사주 정보 변환 | `src/lib/server/db/repositories/rowValues.ts` |
| 팝업, 이름 입력, 양력·음력·성별 버튼 | `src/components/common`의 `Popup`, `NameInput`, `OptionButtons` |

그림은 화면에 보이는 크기의 2~3배 너비면 충분하다. 글꼴 조각은 `project/tools/assets/build-fonts.py`가 만들며, 홈 화면 문구가 크게 바뀌면 다시 실행한다.
