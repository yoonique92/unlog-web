import type { YearlyFortuneReadResult } from "../../../../lib/stones/yearlyFortuneReadService";
import { parseYearlyReadingContext } from "../../../../lib/yearlyReadingContext";
import { NextResponse } from "next/server";

import { getSessionUser } from "../../../../lib/auth/session";
import { getYearlyFortuneForUser } from "../../../../lib/stones/yearlyFortuneReadService";

function errorResponse(status: number, error: string, code?: string) {
  return NextResponse.json(
    { success: false as const, error, ...(code ? { code } : {}) },
    { status }
  );
}

function parseYear(searchParams: URLSearchParams) {
  const keys = [...searchParams.keys()];
  const year = searchParams.get("year");
  if (keys.length !== 1 || keys[0] !== "year" || !year || !/^\d{4}$/.test(year)) {
    return null;
  }

  const numericYear = Number(year);
  return numericYear >= 1000 && numericYear <= 9999 ? numericYear : null;
}

export async function GET(request: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return errorResponse(401, "로그인이 필요합니다.");
  }

  const params = new URL(request.url).searchParams;
  const current = new Date().getFullYear();
  const context = parseYearlyReadingContext(params, current - 30, current + 30);
  const year = context?.year ?? parseYear(params);
  if (year === null) {
    return errorResponse(400, "조회 연도가 올바르지 않아요.", "INVALID_CONTENT");
  }

  if (context && request.headers.get("accept") === "application/x-ndjson") {
    let open = true;
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        function send(event: object) {
          if (open && !request.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
        }
        try {
          const result = await getYearlyFortuneForUser(sessionUser.id, year,
            { love: context.love, career: context.career }, partial => send({ partial }));
          const response = publicResponse(result);
          send({ final: await response.json(), status: response.status });
        } catch {
          send({ final: { success: false }, status: 500 });
        } finally {
          if (open) controller.close();
        }
      },
      cancel() { open = false; },
    });
    return new Response(stream, { headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "private, no-store, no-transform", "X-Accel-Buffering": "no",
    } });
  }

  try {
    const result = context
      ? await getYearlyFortuneForUser(sessionUser.id, year, { love: context.love, career: context.career })
      : await getYearlyFortuneForUser(sessionUser.id, year);
    return publicResponse(result);
  } catch {
    return errorResponse(500, "신년운세를 불러오지 못했어요.");
  }
}

function publicResponse(result: YearlyFortuneReadResult) {
  if (!result.found) {
    return errorResponse(401, "로그인이 필요합니다.");
  }
  if (!result.profileReady) {
    return NextResponse.json({ success: true, profileReady: false });
  }

  return NextResponse.json({
    success: true,
    profileReady: true,
    walletBalance: result.walletBalance,
    unlocked: result.unlocked,
    unlockId: result.unlockId,
    interpretation: result.interpretation,
    ...(result.unlocked && result.detail ? { detail: result.detail } : {}),
  });
}
