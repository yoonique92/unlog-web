import { NextRequest, NextResponse } from "next/server";
import {
  isLoginProvider,
  type LinkErrorCode,
  type LoginErrorCode,
} from "../../../../../lib/auth/providers";
import { fetchProviderUserId, getOAuthConfig } from "../../../../../lib/server/auth/oauth";
import {
  clearOAuthFlow,
  readOAuthFlow,
  type OAuthFlow,
} from "../../../../../lib/server/auth/oauthFlow";
import { createSession, getSessionUser } from "../../../../../lib/server/auth/session";
import {
  findOrCreateOAuthUserForSession,
  linkOAuthIdentity,
} from "../../../../../lib/server/dataSource/postgresUserService";

function redirectTo(request: NextRequest, path: string, params: Record<string, string | undefined>) {
  const url = new URL(path, request.url);
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
  }
  const response = NextResponse.redirect(url);
  clearOAuthFlow(response);
  return response;
}

function fail(request: NextRequest, flow: OAuthFlow | null, code: LoginErrorCode | LinkErrorCode) {
  return flow?.linkUserId
    ? redirectTo(request, "/my", { linkError: code })
    : redirectTo(request, "/login", { error: code, connectionId: flow?.connectionId });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const { provider } = await params;
  if (!isLoginProvider(provider)) return new NextResponse(null, { status: 404 });

  const flow = readOAuthFlow(request);
  const query = request.nextUrl.searchParams;
  const error = query.get("error");
  if (error) return fail(request, flow, error === "access_denied" ? "cancelled" : "failed");

  const code = query.get("code");
  if (!code || !flow || flow.provider !== provider || query.get("state") !== flow.state) {
    return fail(request, flow, "expired");
  }

  const config = getOAuthConfig(provider);
  if (!config) return fail(request, flow, "unavailable");

  try {
    if (flow.linkUserId) {
      // 연결을 시작한 회원과 지금 로그인한 회원이 같을 때만 연결한다.
      const user = await getSessionUser();
      if (user?.id !== flow.linkUserId) return fail(request, flow, "expired");

      const providerUserId = await fetchProviderUserId(provider, config, code, flow.state);
      const result = await linkOAuthIdentity(user.id, provider, providerUserId);
      return result === "linked"
        ? redirectTo(request, "/my", { linked: provider })
        : fail(request, flow, result);
    }

    const providerUserId = await fetchProviderUserId(provider, config, code, flow.state);
    await createSession(await findOrCreateOAuthUserForSession(provider, providerUserId));
    return redirectTo(request, "/auth/complete", { connectionId: flow.connectionId });
  } catch (caughtError) {
    console.error(`${provider} 로그인 처리 실패:`, caughtError);
    return fail(request, flow, "failed");
  }
}
