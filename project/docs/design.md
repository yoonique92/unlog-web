# 디자인 작업 지침

화면의 문구, 색, 그림, 배치를 AI로 고칠 때 따른다. 공통 규칙은 [AGENTS.md](../../AGENTS.md)가 우선한다.

## 화면과 파일

| 화면 | 주소 | 고칠 파일 |
|---|---|---|
| 홈, 운세 뽑기 | `/` | `src/components/home/HomeFortuneDraw.tsx`, `HomeFortuneResult.tsx`, `HomeCharacterDialogue.tsx` |
| 오늘의 운세 | `/today` | `src/components/today/TodayContent.tsx` |
| 사주보기 | `/saju` | `src/components/saju/SajuDashboard.tsx` |
| 사주 풀이 | `/saju/detail` | `src/components/saju/SajuManse.tsx` |
| 신년운세 | `/saju/yearly` | `src/app/saju/yearly/page.tsx`, `src/components/saju/Yearly*.tsx` |
| 로그프렌즈 | `/friends` | `src/components/friends/FriendsWorld.tsx`, `FriendGrid.tsx` |
| 궁합보기 | `/compatibility` | `src/app/compatibility/page.tsx` |
| 로그하우스, 오늘의 기록 | `/house` | `src/components/home/LogHouse.tsx`, `src/components/diary/DiaryDialog.tsx` |
| 로그 상점 | `/charge` | `src/app/charge/page.tsx` |
| 위쪽 메뉴, 아래쪽 메뉴, 글꼴 | 모든 화면 | `src/components/layout`. 전체에 영향이 있으므로 먼저 알린다 |

사주와 운세 풀이 문장은 `src/lib/today`, `src/lib/interpretation`, `src/lib/yearly`, `src/lib/saju/interpretationTone.ts`에 있다. 뜻이 바뀌는 수정은 개발 담당과 상의한다.

## 요청을 받으면

1. 어느 화면의, 무엇을, 어떻게, 왜 바꾸는지 확인한다. 빠진 것이 결과를 바꿀 때만 한 번 묻는다.
2. 요청한 곳만 고친다. 같은 버튼이나 메뉴가 다른 화면에도 쓰이면 함께 바꿀지 묻는다.
3. `npm run dev`로 http://localhost:3000 을 열어 휴대폰 폭(340, 390, 430px)과 PC 폭(1440px)에서 글자 잘림과 겹침을 확인한다.
4. 바뀐 화면을 보여주고 "이대로 좋아요"를 받은 뒤 커밋한다.

## 그림

| 그림 | 크기 (가로 x 세로) | 배경 |
|---|---|---|
| 캐릭터 | 1254 x 1254 | 투명 |
| 홈 배경 | 864 x 1536 | 있음 |
| 로그프렌즈 배경 | 1036 x 1518 | 있음 |
| 궁합보기 배너 | 1454 x 1082 | 있음 |
| 신년운세 카드 | 1560 x 508 | 있음 |

- 같은 비율로 만들고 WebP로 바꿔 `public/image/<화면>/`에 넣는다. 그림을 바꿀 때는 파일 이름도 바꾸고, 쓰지 않게 된 이전 파일은 지운다.
- 홈 캐릭터는 `idle`(기본), `drawing`(뽑는 중), `result`(결과) 세 장의 크기와 발 위치를 맞춘다.
- 그림 안에 글자를 넣지 않는다. 글자는 코드에 둔다.
- 출처와 상업적 사용 가능 여부를 커밋 본문에 적는다.

## 커밋하기 전

```bash
npm run test:run
npm run build
```

문구 검사에서 실패하면 어색한 표현이 있다는 뜻이므로 검사를 끄지 말고 문장을 고친다.
