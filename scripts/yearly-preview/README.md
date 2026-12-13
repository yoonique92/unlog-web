# 신년운세 화면 검수 전용 정적 사이트

운영 gh-pages와 분리된 가상 프로필 테스트입니다. 실제 인증, 지갑, 결제, DB에 접근하지 않습니다.
기존 상황 선택 미리보기의 비활성 해금 버튼은 원본 그대로 유지합니다.
상단의 "기존 해금 화면 (테스트)" 링크는 원래 연도 단독 경로를 확인하는 별도 검수 링크입니다.
가상 운석은 새로고침 시 초기화됩니다. 실제 사용자 데이터는 사용하지 않습니다.
현재 기존 서버 미리보기와 동일한 구형 신년운세 계산/해설을 사용합니다. 상황별 라벨은 표시하지만 실제 구형 미리보기 API와 동일하게 상황별 문장 차이는 아직 연결되지 않았습니다.

## 소스에서 빌드
npm ci
node scripts/build-pages.mjs --yearly-preview

별도 결과물: out-yearly-preview (basePath: /unlog-yearly-preview)
기본 node scripts/build-pages.mjs 는 기존 out/ 및 기존 안내 화면을 유지합니다.

## 다운로드한 테스트 사이트 실행
ZIP 전체를 풀고, unlog-yearly-preview 폴더가 들어있는 상위 디렉터리에서:
python -m http.server 4173 --bind 127.0.0.1
브라우저에서 http://127.0.0.1:4173/unlog-yearly-preview/saju/ 열기.
파일을 직접 더블클릭하지 말고 HTTP 서버를 사용하세요.
운영 gh-pages에는 배포하지 마세요.
