import "server-only";

import { randomBytes } from "node:crypto";

// 링크만 알면 친구로 등록할 수 있으므로 추측할 수 없는 길이로 만든다.
export function createInviteCode() {
  return randomBytes(16).toString("hex");
}
