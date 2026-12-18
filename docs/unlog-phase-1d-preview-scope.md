# Phase 1D — B안 무료 전달 범위
- 승인 기준 원본: 7bb01754170e612dd6d8b341cde7f38bc8588443.
- UNLOG_SEMANTIC_JUDGMENT_V1, UNLOG_NARRATIVE_PLAN_V1, Canonical, Reading/Voice Policy 및 기존 서비스 호출 경로 무변경.
- UNLOG_FREE_PREVIEW_SCOPE_V1은 별도 출판 범위 계약. generateYearlyCopy의 PreviewCopyResult에 포함되며 원본 CopyResult V1 필드 및 모든 허용 claim 참조 유지.
- 조건, 세부 관점, 주요 지원·활동·부담·배분, 신규/기존 연간 참여, 반대 방향은 모두 무료 필수. 오직 daeun_mediated 중 해당 연간 주체에 직접 연결되며 그 경로의 설명만 추가하는 의미를 상세 이관할 수 있다. 실제 원본 MeaningBinding 전체와 provenance 보존. 분량이나 점수·개수·순서로 의미 이관을 결정하지 않는다.
- 문장별 deliveryMeaningIds와 참조 meaningIds를 분리한다. 같은 문장에 여러 내용이 들어가더라도 그룹·단위·직접 경로·원본 claim·원국 배경·반대 증거와 originLedger는 유지한다. 연결된 판단과 독립 판단의 지위를 수정하지 않는다. 실제 동일 경로 기회·부담의 동시 전달을 검증한다.
- 제목/본문은 기존 정책, 조건부 생활 언어, 두 문단. 예시 장면은 기존 ScenePermission만 사용. 의미 부족/blocked는 미생성. 출판 분량이 맞지 않으면 needs_review로 원문·사유 유지. 실제 구체적 미래 사건은 추가하지 않는다.
- 기존 full scope reference generator 및 기존 테스트는 비교 기준으로 보존. 새로운 preview renderer 및 테스트는 별도 모듈로 실제 실행. 기존 서비스·유료 상세·결제·배포는 이번 작업에서 연결하지 않는다.
- 정성 검수와 독립 명리학 전문가/미래 예측 검증은 자동 검사와 별개.
