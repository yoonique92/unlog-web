import "server-only";

import type { LoginProvider } from "../../auth/providers";

const REQUEST_TIMEOUT_MS = 10_000;

type OAuthConfig = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
};

type ProviderDefinition = {
  authorizeUrl: string;
  authorizeParams?: Record<string, string>;
  tokenUrl: string;
  // 네이버는 토큰을 받을 때 state도 함께 보낸다.
  sendStateWithToken?: boolean;
  profileUrl: string;
  readUserId: (profile: unknown) => unknown;
  env: { clientId: string; clientSecret: string; redirectUri: string };
};

const PROVIDERS: Record<LoginProvider, ProviderDefinition> = {
  kakao: {
    authorizeUrl: "https://kauth.kakao.com/oauth/authorize",
    tokenUrl: "https://kauth.kakao.com/oauth/token",
    profileUrl: "https://kapi.kakao.com/v2/user/me",
    readUserId: (profile) => (profile as { id?: number } | null)?.id,
    env: {
      clientId: "KAKAO_REST_API_KEY",
      clientSecret: "KAKAO_CLIENT_SECRET",
      redirectUri: "KAKAO_REDIRECT_URI",
    },
  },
  naver: {
    authorizeUrl: "https://nid.naver.com/oauth2.0/authorize",
    tokenUrl: "https://nid.naver.com/oauth2.0/token",
    sendStateWithToken: true,
    profileUrl: "https://openapi.naver.com/v1/nid/me",
    readUserId: (profile) => {
      const body = profile as {
        resultcode?: string;
        response?: { id?: string };
      } | null;
      return body?.resultcode === "00" ? body.response?.id : undefined;
    },
    env: {
      clientId: "NAVER_CLIENT_ID",
      clientSecret: "NAVER_CLIENT_SECRET",
      redirectUri: "NAVER_REDIRECT_URI",
    },
  },
  google: {
    authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    authorizeParams: { scope: "openid", prompt: "select_account" },
    tokenUrl: "https://oauth2.googleapis.com/token",
    profileUrl: "https://openidconnect.googleapis.com/v1/userinfo",
    readUserId: (profile) => (profile as { sub?: string } | null)?.sub,
    env: {
      clientId: "GOOGLE_CLIENT_ID",
      clientSecret: "GOOGLE_CLIENT_SECRET",
      redirectUri: "GOOGLE_REDIRECT_URI",
    },
  },
};

// 키나 DB 주소가 하나라도 없으면 로그인을 끝낼 수 없으므로 시작하지 않는다.
export function getOAuthConfig(provider: LoginProvider): OAuthConfig | null {
  const { env } = PROVIDERS[provider];
  const clientId = process.env[env.clientId];
  const clientSecret = process.env[env.clientSecret];
  const redirectUri = process.env[env.redirectUri];

  if (!clientId || !clientSecret || !redirectUri || !process.env.DATABASE_URL) {
    return null;
  }
  return { clientId, clientSecret, redirectUri };
}

export function createAuthorizeUrl(
  provider: LoginProvider,
  config: OAuthConfig,
  state: string
) {
  const { authorizeUrl, authorizeParams } = PROVIDERS[provider];
  const url = new URL(authorizeUrl);
  url.search = new URLSearchParams({
    response_type: "code",
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    state,
    ...authorizeParams,
  }).toString();
  return url;
}

export async function fetchProviderUserId(
  provider: LoginProvider,
  config: OAuthConfig,
  code: string,
  state: string
) {
  const definition = PROVIDERS[provider];
  const tokenResponse = await fetch(definition.tokenUrl, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      code,
      ...(definition.sendStateWithToken ? { state } : {}),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const token = (await tokenResponse.json()) as {
    access_token?: string;
    error?: string;
  } | null;

  if (!tokenResponse.ok || !token?.access_token) {
    throw new Error(`${provider} token request failed: ${token?.error ?? tokenResponse.status}`);
  }

  const profileResponse = await fetch(definition.profileUrl, {
    headers: { Authorization: `Bearer ${token.access_token}` },
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const userId = definition.readUserId(await profileResponse.json());

  if (!profileResponse.ok || (typeof userId !== "string" && typeof userId !== "number") || userId === "") {
    throw new Error(`${provider} profile request failed: ${profileResponse.status}`);
  }
  return String(userId);
}
