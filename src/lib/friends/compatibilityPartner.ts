import { parseSavedUser } from "../user/savedUser";
import type { UnlogUser } from "../user/user";

// 결과를 보고 돌아왔을 때 다시 입력하지 않도록 탭을 닫을 때까지만 보관한다.
export const PARTNER_STORAGE_KEY = "unlog-compatibility-partner";

export function parsePartner(saved: string | null): UnlogUser | null {
  const partner = parseSavedUser(saved);
  return partner?.birthDate ? partner : null;
}
