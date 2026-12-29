import { randomBytes } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { isLoginProvider } from "../../../../lib/auth/providers";
import { createAuthorizeUrl, getOAuthConfig } from "../../../../lib/server/auth/oauth";
import { readConnectionId, saveOAuthFlow } from "../../../../lib/server/auth/oauthFlow";
import { getSessionUser } from "../../../../lib/server/auth/session";

type Context = { params: Promise<{ provider: string }> };

function createState() {
  return randomBytes(32).toString("base64url");
}

// 로그인 시작
export async function GET(request: NextRequest, { params }: Context) {
  const { provider } = await params;
  if (!isLoginProvider(provider)) return new NextResponse(null, { status: 404 });

  const connectionId = readConnectionId(request);
  const config = getOAuthConfig(provider);
  if (!config) {
    const url = new URL("/login?error=unavailable", request.url);
    if (connectionId) url.searchParams.set("connectionId", connectionId);
    return NextResponse.redirect(url);
  }

  const state = createState();
  const response = NextResponse.redirect(createAuthorizeUrl(provider, config, state));
  saveOAuthFlow(response, { provider, state, connectionId });
  return response;
}

// 로그인한 회원에게 다른 로그인 방법 연결.
// 다른 사이트가 몰래 시작하지 못하도록 로그인 쿠키가 함께 오는 POST로만 받는다.
export async function POST(_request: NextRequest, { params }: Context) {
  const { provider } = await params;
  if (!isLoginProvider(provider)) return new NextResponse(null, { status: 404 });

  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ success: false, code: "expired" }, { status: 401 });
    }

    const config = getOAuthConfig(provider);
    if (!config) {
      return NextResponse.json({ success: false, code: "unavailable" }, { status: 503 });
    }

    const state = createState();
    const response = NextResponse.json({
      success: true,
      url: createAuthorizeUrl(provider, config, state).toString(),
    });
    saveOAuthFlow(response, { provider, state, linkUserId: user.id });
    return response;
  } catch (error) {
    console.error("로그인 방법 연결 시작 실패:", error);
    return NextResponse.json({ success: false, code: "failed" }, { status: 500 });
  }
}
