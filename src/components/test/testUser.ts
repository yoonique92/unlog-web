import type { ConsistencyPreset } from "../../lib/saju/consistency";
import type { UnlogUser } from "../../lib/user/user";

export const TEST_PARTNER_SLOT_ID = "test-partner-slot";

export function toTestUser({ label, input }: ConsistencyPreset): UnlogUser {
  return { ...input, name: label.split(" ").slice(0, 2).join(" ").slice(0, 6) };
}
