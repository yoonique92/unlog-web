import "server-only";

import { randomUUID } from "node:crypto";
import { getPostgresClient } from "../postgres";
import type { AuthProvider } from "./userRepository";

// taken: 다른 회원이 이미 쓰는 계정, occupied: 같은 방법의 다른 계정이 이미 연결됨
export type LinkIdentityResult = "linked" | "taken" | "occupied";

export async function linkAuthIdentity(input: {
  userId: string;
  provider: AuthProvider;
  providerUserId: string;
}): Promise<LinkIdentityResult> {
  const sql = getPostgresClient();

  // 동시에 눌러도 표의 고유 조건이 하나만 남긴다.
  await sql`
    INSERT INTO public.auth_identities
      (id, user_id, provider, provider_user_id, created_at)
    VALUES
      (${randomUUID()}, ${input.userId}, ${input.provider}, ${input.providerUserId}, now())
    ON CONFLICT DO NOTHING
  `;
  const rows = await sql<{ user_id: string }[]>`
    SELECT user_id::text AS user_id
    FROM public.auth_identities
    WHERE provider = ${input.provider}
      AND provider_user_id = ${input.providerUserId}
  `;

  if (!rows[0]) return "occupied";
  return rows[0].user_id === input.userId ? "linked" : "taken";
}
