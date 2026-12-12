This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

### 운로그 Production 필수 설정

운로그의 사용자용 신강·신약 공식은 Candidate D (`D_FROZEN_V1`)를 사용한다.

Production 배포 전에 반드시 Production 환경변수에 다음 값을 설정한다.

```env
NEXT_PUBLIC_UNLOG_STRENGTH_D_PRODUCTION_V1=true
```

이 변수는 `NEXT_PUBLIC` 환경변수이므로 설정을 변경한 뒤에는 반드시 새로운 production build와 재배포가 필요하다. 기존 빌드의 런타임 환경변수만 변경해서는 적용되지 않는다.

배포 체크리스트:

1. Production 환경변수 `NEXT_PUBLIC_UNLOG_STRENGTH_D_PRODUCTION_V1=true` 확인
2. 새로운 production build 실행
3. 새 빌드 재배포
4. 배포 후 `advanced.dayStrength`가 Candidate D (`D_FROZEN_V1`) 결과를 사용하는지 smoke test

이 설정이 누락되거나 `true`가 아니면 기존 ssaju 신강·신약 값으로 동작한다. Candidate D 계산 오류 시 기존 ssaju `dayStrength`로 복귀하는 fallback은 별도로 유지된다.

## GitHub Pages 정적 버전

Node.js 24에서 아래 명령을 실행하면 '/unlog-web/' 경로용 정적 파일이 'out/'에 생성됩니다.

    npm ci
    node scripts/build-pages.mjs

이 빌드는 홈에서 운세 뽑기, 오늘의 운세, 사주와 궁합을 제공합니다. MY에서 입력한 사주 정보는 브라우저에 저장됩니다. 로그인, 친구 초대, 결제, 신년운세 등은 서버가 필요합니다.

'out/'의 내용 전체와 '.nojekyll'을 'gh-pages' 브랜치 루트에 올린 후 GitHub 저장소의 Settings → Pages에서 Deploy from a branch, gh-pages, /(root)를 선택합니다.

DB 마이그레이션은 소스에 포함됩니다. 실행 환경의 비밀값과 사용자 데이터는 별도로 설정합니다.


## 원본 브랜치 및 안전한 빌드·배포 절차 (2026-12-12)

현재 최신 화면 원본은 `restore-pages-screens`에 있으며, `main`은 아직 통합 검증을 통과한 상태가 아니다. `integration/2026-12-12-build-stability`는 검증용이며 운영 배포 대상이 아니다. 검증 및 회귀 테스트가 완료된 이후에만 이력을 보존하여 `main`에 통합하고, 그 시점부터 `main`을 기준 원본으로 사용한다. 그 전에는 기존 최신 원본에서 별도 작업 브랜치를 만든다. `feat/saju-reading-v1`은 별도 개발 브랜치로 유지한다.

### 작업 전
- 로컬에서 git status --short 및 git diff를 확인하고 미커밋 작업을 안전하게 보존한다. 사용자 데이터나 .env.local, 토큰, 비밀값은 공개 저장소에 커밋하지 않는다.
- 원본 브랜치와 gh-pages의 최신 커밋을 기록하고 필요 시 백업 브랜치를 만든다.
- 변경은 원본 app/components/lib/public 또는 공식 빌드 스크립트에만 적용한다. gh-pages의 생성 HTML, CSS, JS를 직접 패치하지 않는다.
- 기존 기능과 설정을 무단 변경하거나 강제 푸시하지 않는다.

### 검증 및 정적 빌드
Node.js 24 환경의 깨끗한 검증용 체크아웃에서 다음을 실행한다.

    npm ci
    npm run test:run
    node scripts/build-pages.mjs

Pages 빌드 스크립트는 NEXT_PUBLIC_UNLOG_PAGES=true 및 NEXT_PUBLIC_UNLOG_STRENGTH_D_PRODUCTION_V1=true를 빌드에 설정하며, out/을 새로 생성한다. 원본 서버용 빌드는 별도의 npm run build와 안전하게 설정된 기존 실행 환경에서 검증한다. 서버 인증, DB, 운석 등은 실제 계정 연결이 필요한 별도의 서버 테스트 대상이다. 공개 Pages 테스트 모드와 혼동하지 않는다.

통합 검증용 GitHub Actions는 기존 테스트 및 정적 빌드와 생성 파일 점검만 실행한다. 배포 권한이나 비밀값이 필요하지 않으며 자동 배포하지 않는다.

빌드 이후 홈(눈 깜빡임, 말풍선, 운세 팝업), 로그하우스(기록/감정/탭/달력), 로그프렌즈(5종 캐릭터, 배치, 초대, 궁합), 사주보기(카드 여백, 20px 라운드, 16px 상단 여백, 상세 이동), 궁합, 로그상점, 공통 헤더/내비게이션을 모바일·PC에서 확인한다. 정적 에셋 로딩, 페이지 이동, 콘솔 오류 및 기존 배포본과의 차이도 확인한다. 기록 UI는 docs/diary-pending.md의 기존 테스트 모드 제한을 유지한다.

### 배포 및 복구
- 테스트 실패 또는 중요한 검증 불가 시 main 및 gh-pages를 갱신하지 않는다.
- 검증 완료 시 main에 이력 보존 방식으로 통합하고 검증된 동일 원본 커밋의 out/ 전체(.nojekyll 포함)를 기존 gh-pages 루트에 정상 커밋한다. 실제 Pages 설정과 배포 성공 여부를 확인한 후 운영 사이트를 재검증한다.
- 배포 문제가 발견되면 백업 브랜치의 정상 산출물 전체를 별도 복구 작업 브랜치에서 복원·검증 후 gh-pages에 새 복구 커밋으로 반영한다. 강제 푸시/이력 삭제/산출물 부분 패치는 하지 않는다.
- 원본 문제는 별도 브랜치에서 수정 또는 revert하고 정상 재빌드한다. DB나 회원 데이터의 복구는 이 절차와 별개다.
- 2026-12-12 백업: backup/2026-12-12-main (601885c16a016e393e90f39a1013f35dbacefcb5), backup/2026-12-12-restore-pages-screens (d14139626746b0490361dad6b69ea7cbc842655c), backup/2026-12-12-gh-pages (26639149a44cf6cc97bcb35eee258fd9c4883f8c), backup/2026-12-12-saju-reading-v1 (1a163cd116e71ae8a1c7dfd0c22405575080ad2e). 백업 브랜치는 유지한다.
- 위 백업은 GitHub에 커밋된 파일의 스냅샷이며 로컬 미커밋 파일·환경변수·운영 데이터베이스의 백업을 의미하지 않는다.
