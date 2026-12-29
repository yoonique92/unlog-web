import "server-only";

import { NextResponse } from "next/server";

type ServiceResult =
  | { ok: true; response: object }
  | { ok: false; error: { status: number; body: object } };

export function errorResponse(status: number, error: string, code?: string) {
  return NextResponse.json(
    { success: false as const, error, ...(code ? { code } : {}) },
    { status }
  );
}

export function loginRequiredResponse() {
  return errorResponse(401, "로그인이 필요합니다.");
}

// 서비스가 돌려준 성공 또는 공개 오류를 그대로 응답으로 바꾼다.
export function serviceResponse(result: ServiceResult) {
  return result.ok
    ? NextResponse.json(result.response)
    : NextResponse.json(result.error.body, { status: result.error.status });
}
