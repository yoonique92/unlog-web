import "server-only";

import { getPostgresClient } from "../postgres";
import type { AuthProvider } from "./userRepository";

export type SessionRecord = {
  userId: string;
  displayName: string;
  provider: AuthProvider;
};

type SessionRow = {
  user_id: string;
  display_name: string;
  provider: AuthProvider;
};

export async function insertSession(input: {
  tokenHash: string;
  userId: string;
  provider: AuthProvider;
  maxAgeSeconds: number;
}) {
  const sql = getPostgresClient();

  // 기한이 지난 기록은 새로 로그인할 때 함께 지워 따로 정리 작업을 돌리지 않는다.
  await sql`DELETE FROM public.auth_sessions WHERE expires_at <= now()`;
  await sql`
    INSERT INTO public.auth_sessions (token_hash, user_id, provider, expires_at)
    VALUES (
      ${input.tokenHash},
      ${input.userId},
      ${input.provider},
      now() + make_interval(secs => ${input.maxAgeSeconds})
    )
  `;
}

export async function findSession(
  tokenHash: string
): Promise<SessionRecord | null> {
  const sql = getPostgresClient();
  const rows = await sql<SessionRow[]>`
    SELECT u.id::text AS user_id, u.display_name, s.provider
    FROM public.auth_sessions AS s
    JOIN public.users AS u ON u.id = s.user_id
    WHERE s.token_hash = ${tokenHash} AND s.expires_at > now()
  `;
  const row = rows[0];

  return row
    ? {
        userId: row.user_id,
        displayName: row.display_name,
        provider: row.provider,
      }
    : null;
}

export async function removeSession(tokenHash: string) {
  const sql = getPostgresClient();
  await sql`DELETE FROM public.auth_sessions WHERE token_hash = ${tokenHash}`;
}
