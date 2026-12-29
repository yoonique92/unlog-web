import { NextResponse } from "next/server";

import { getSessionUser } from "../../../../lib/server/auth/session";
import { findStoneContentStateForUser } from "../../../../lib/server/db/repositories/stoneReadRepository";
import {
  resolveStoneContentPolicy,
  type StoneUnlockContent,
} from "../../../../lib/stones/stoneContentPolicy";
import { UUID_PATTERN } from "../../../../lib/uuid";
import { errorResponse, loginRequiredResponse } from "../../../../lib/server/api/responses";
import { getFriendAccessError } from "../../../../lib/server/friendAccess";

function hasExactlyQueryKeys(
  searchParams: URLSearchParams,
  expectedKeys: readonly string[]
) {
  const actualKeys = [...searchParams.keys()].sort();
  return (
    actualKeys.length === expectedKeys.length &&
    expectedKeys.every((key, index) => key === actualKeys[index])
  );
}

function parseContent(searchParams: URLSearchParams): StoneUnlockContent | null {
  const kind = searchParams.get("kind");
  if (kind === "yearlyFortune") {
    const year = searchParams.get("year");
    if (!hasExactlyQueryKeys(searchParams, ["kind", "year"]) || !year) {
      return null;
    }
    const numericYear = Number(year);
    return /^\d{4}$/.test(year) && Number.isInteger(numericYear)
      ? { kind, year: numericYear }
      : null;
  }

  if (kind === "friendCompatibility") {
    const connectionId = searchParams.get("connectionId");
    if (
      !hasExactlyQueryKeys(searchParams, ["connectionId", "kind"]) ||
      !connectionId ||
      !UUID_PATTERN.test(connectionId)
    ) {
      return null;
    }
    return { kind, connectionId };
  }

  return null;
}

export async function GET(request: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return loginRequiredResponse();
  }

  const content = parseContent(new URL(request.url).searchParams);
  const policy = content ? resolveStoneContentPolicy(content) : null;
  if (!content || !policy) {
    return errorResponse(400, "콘텐츠 정보가 올바르지 않아요.", "INVALID_CONTENT");
  }

  try {
    if (content.kind === "friendCompatibility") {
      const accessError = await getFriendAccessError(content.connectionId, sessionUser.id);
      if (accessError) return accessError;
    }

    const state = await findStoneContentStateForUser(sessionUser.id, {
      contentType: policy.contentType,
      contentKey: policy.contentKey,
    });
    if (!state) {
      return loginRequiredResponse();
    }

    return NextResponse.json({ success: true, ...state });
  } catch (error) {
    console.error("운석 콘텐츠 상태 조회 실패:", error);
    return errorResponse(500, "콘텐츠 상태를 불러오지 못했어요.");
  }
}
