import "server-only";

import type { NextRequest, NextResponse } from "next/server";
import { isLoginProvider, type LoginProvider } from "../../auth/providers";

const FLOW_COOKIE = "unlog-oauth";
const FLOW_PATH = "/api/auth";
const FLOW_MAX_AGE = 60 * 10;
const MAX_CONNECTION_ID_LENGTH = 200;

// 로그인 한 번의 정보를 쿠키 하나에 담아, 앞서 하다 만 로그인의 값이 섞이지 않게 한다.
export type OAuthFlow = {
  provider: LoginProvider;
  state: string;
  connectionId?: string;
  linkUserId?: string;
};

export function readConnectionId(request: NextRequest) {
  const connectionId = request.nextUrl.searchParams.get("connectionId");
  return connectionId && connectionId.length <= MAX_CONNECTION_ID_LENGTH
    ? connectionId
    : undefined;
}

export function saveOAuthFlow(response: NextResponse, flow: OAuthFlow) {
  response.cookies.set(FLOW_COOKIE, JSON.stringify(flow), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: FLOW_MAX_AGE,
    path: FLOW_PATH,
  });
}

export function readOAuthFlow(request: NextRequest): OAuthFlow | null {
  try {
    const flow = JSON.parse(request.cookies.get(FLOW_COOKIE)?.value ?? "null");
    return isLoginProvider(flow?.provider) && typeof flow.state === "string"
      ? (flow as OAuthFlow)
      : null;
  } catch {
    return null;
  }
}

export function clearOAuthFlow(response: NextResponse) {
  response.cookies.set(FLOW_COOKIE, "", { maxAge: 0, path: FLOW_PATH });
}
