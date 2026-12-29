"use client";

import { createPortal } from "react-dom";
import { CONSISTENCY_PRESETS } from "../../lib/saju/consistency";
import type { UnlogUser } from "../../lib/user/user";
import { TEST_PARTNER_SLOT_ID, toTestUser } from "./testUser";
import styles from "./TestProfilePanel.module.css";

// 상대 입력창이 열려 있는 동안 휴대폰 화면 오른쪽 자리에 나온다. 자리가 없는 좁은 창에서는 나오지 않는다.
export default function TestPartnerPanel({ onSelect }: { onSelect: (partner: UnlogUser) => void }) {
  const slot = document.getElementById(TEST_PARTNER_SLOT_ID);
  if (!slot) return null;

  return createPortal(
    <aside className={styles.panel} aria-label="상대방 테스트 정보">
      <h2>상대방 테스트 정보</h2>
      <p>누르면 상대 입력창에 채워져요.</p>
      <ul>
        {CONSISTENCY_PRESETS.map((preset) => (
          <li key={preset.label}>
            <button type="button" onClick={() => onSelect(toTestUser(preset))}>{preset.label}</button>
          </li>
        ))}
      </ul>
    </aside>,
    slot,
  );
}
