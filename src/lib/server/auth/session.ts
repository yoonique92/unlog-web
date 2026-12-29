import "server-only";

import { createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import {
  findSession,
  insertSession,
  removeSession,
} from "../db/repositories/sessionRepository";
import type { AuthProvider } from "../db/repositories/userRepository";

const SESSION_COOKIE = "unlog-session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 7;
// 32바이트 무작위 값을 base64url로 적은 길이. 형식이 다르면 DB를 조회하지 않는다.
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export type SessionUser = {
  id: string;
  name: string;
  provider: AuthProvider;
};

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function readTokenHash() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token && TOKEN_PATTERN.test(token) ? hashToken(token) : null;
}

export async function createSession(user: Pick<SessionUser, "id" | "provider">) {
  const previousHash = await readTokenHash();
  const token = randomBytes(32).toString("base64url");

  await insertSession({
    tokenHash: hashToken(token),
    userId: user.id,
    provider: user.provider,
    maxAgeSeconds: SESSION_MAX_AGE,
  });
  if (previousHash) await removeSession(previousHash);

  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const tokenHash = await readTokenHash();
  if (!tokenHash) return null;

  const session = await findSession(tokenHash);
  return session
    ? {
        id: session.userId,
        name: session.displayName,
        provider: session.provider,
      }
    : null;
}

export async function deleteSession() {
  const tokenHash = await readTokenHash();
  // 기록을 먼저 지워, 실패하면 로그아웃된 것처럼 보이지 않게 한다.
  if (tokenHash) await removeSession(tokenHash);
  (await cookies()).delete(SESSION_COOKIE);
}
