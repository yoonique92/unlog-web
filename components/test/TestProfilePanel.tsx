"use client";

import Link from "next/link";
import { useState } from "react";
import { PARTNER_STORAGE_KEY } from "../../lib/friends/compatibilityPartner";
import { CONSISTENCY_PRESETS, checkConsistency, type ConsistencyPreset } from "../../lib/saju/consistency";
import styles from "./TestProfilePanel.module.css";

const PAGES = [
  ["/", "홈"],
  ["/today", "오늘의 운세"],
  ["/saju/detail", "사주 풀이"],
  ["/compatibility", "궁합보기"],
] as const;

type Applied = { label: string; pillars: string; failed: string[] };

function toUser({ label, input }: ConsistencyPreset) {
  return { ...input, name: label.split(" ").slice(0, 2).join(" ").slice(0, 6) };
}

// 테스트 배포에서만 휴대폰 화면 옆에 놓인다. 누른 정보를 앱이 읽는 저장소에 그대로 넣는다.
export default function TestProfilePanel({ onApply }: { onApply: () => void }) {
  const [applied, setApplied] = useState<Applied | null>(null);
  const [partner, setPartner] = useState("");

  const applyMine = (preset: ConsistencyPreset) => {
    localStorage.setItem("unlog-user", JSON.stringify(toUser(preset)));
    const { result, checks } = checkConsistency(preset.input, { expected: preset.expected });
    setApplied({
      label: preset.label,
      pillars: Object.values(result.네기둥).filter(Boolean).join(" "),
      failed: checks.filter(({ status }) => status === "fail").map(({ label }) => label),
    });
    onApply();
  };

  const applyPartner = (preset: ConsistencyPreset) => {
    sessionStorage.setItem(PARTNER_STORAGE_KEY, JSON.stringify(toUser(preset)));
    setPartner(preset.label);
    onApply();
  };

  const clear = () => {
    localStorage.removeItem("unlog-user");
    sessionStorage.removeItem(PARTNER_STORAGE_KEY);
    setApplied(null);
    setPartner("");
    onApply();
  };

  return (
    <aside className={styles.panel} aria-label="테스트 정보">
      <h2>테스트 정보</h2>
      <p>누르면 옆 화면에 바로 입력돼요.</p>
      <ul>
        {CONSISTENCY_PRESETS.map((preset) => (
          <li key={preset.label}>
            <button
              type="button"
              aria-pressed={applied?.label === preset.label}
              onClick={() => applyMine(preset)}
            >
              {preset.label}
            </button>
            <button
              type="button"
              aria-pressed={partner === preset.label}
              aria-label={`${preset.label} 정보를 궁합 상대로 넣기`}
              onClick={() => applyPartner(preset)}
            >
              상대
            </button>
          </li>
        ))}
      </ul>
      <div role="status">
        {applied && (
          <p>
            <strong>{applied.pillars}</strong><br />
            {applied.failed.length
              ? `결과가 달라요: ${applied.failed.join(", ")}`
              : "100번 계산해도 같은 결과예요."}
          </p>
        )}
      </div>
      <nav aria-label="테스트 화면 이동">
        {PAGES.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
      </nav>
      <Link href="/onboarding/saju">직접 입력하기</Link>
      <button type="button" onClick={clear}>입력한 정보 지우기</button>
    </aside>
  );
}
