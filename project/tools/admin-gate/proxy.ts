import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

// 테스트 배포 전용 잠금이다. 배포할 때 이 파일을 src 폴더로 복사해야 켜진다.
// 운영 배포에 두면 모든 요청마다 실행되어 비용이 늘기 때문에 src에 커밋하지 않는다.
// matcher를 두지 않아 이미지와 스크립트까지 모두 막는다.
const CALLBACK_PATH = "/admin-gate/callback";
const LOGIN_PATH = "/admin-gate/login";
const SESSION_COOKIE = "__Host-unlog-admin";
const STATE_COOKIE = "__Host-unlog-admin-state";
const SESSION_SECONDS = 60 * 60 * 24 * 7;
const STATE_SECONDS = 60 * 10;
const cookieOptions = { httpOnly: true, secure: true, sameSite: "lax", path: "/" } as const;

type Config = { clientId: string; clientSecret: string; secret: string; admins: string[]; origin: string };

function readConfig(request: NextRequest): Config | null {
  const clientId = process.env.ADMIN_GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.ADMIN_GOOGLE_CLIENT_SECRET?.trim();
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",")
    .map((email) => email.trim().toLowerCase()).filter(Boolean);
  if (!clientId || !clientSecret || !secret || secret.length < 32 || !admins.length) return null;
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return { clientId, clientSecret, secret, admins, origin: host ? `https://${host}` : request.nextUrl.origin };
}

function sign(value: string, secret: string) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}

function isSame(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function createAdminSession(email: string, secret: string, now = Date.now()) {
  const body = Buffer.from(JSON.stringify({ email, expiresAt: now + SESSION_SECONDS * 1000 })).toString("base64url");
  return `${body}.${sign(body, secret)}`;
}

// 목록에서 뺀 관리자는 로그인 기간이 남아 있어도 바로 막는다.
function isAdminSession(value: string | undefined, { secret, admins }: Config) {
  const [body, signature] = (value ?? "").split(".");
  if (!body || !signature || !isSame(signature, sign(body, secret))) return false;
  const { email, expiresAt } = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  return admins.includes(email) && expiresAt > Date.now();
}

function page(status: number, message: string, showLogin = true) {
  const link = showLogin ? `<p><a href="${LOGIN_PATH}">Google 계정으로 로그인</a></p>` : "";
  return new NextResponse(`<!doctype html><html lang="ko"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>운로그 테스트</title><body style="font-family:sans-serif;padding:24px"><h1>운로그 테스트</h1><p>${message}</p>${link}</body></html>`, {
    status,
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function startLogin({ clientId, origin }: Config) {
  const state = randomBytes(32).toString("base64url");
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: origin + CALLBACK_PATH,
    response_type: "code",
    scope: "openid email",
    state,
    prompt: "select_account",
  }).toString();
  const response = NextResponse.redirect(url);
  response.cookies.set(STATE_COOKIE, state, { ...cookieOptions, maxAge: STATE_SECONDS });
  return response;
}

async function readVerifiedEmail(code: string, { clientId, clientSecret, origin }: Config) {
  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: origin + CALLBACK_PATH,
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });
  if (!tokenResponse.ok) throw new Error(`Google token request failed (${tokenResponse.status})`);
  const { access_token: token } = await tokenResponse.json();
  const profileResponse = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!profileResponse.ok) throw new Error(`Google profile request failed (${profileResponse.status})`);
  const { email, email_verified: isVerified } = await profileResponse.json();
  return isVerified === true && typeof email === "string" ? email.toLowerCase() : null;
}

async function finishLogin(request: NextRequest, config: Config) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const savedState = request.cookies.get(STATE_COOKIE)?.value;
  if (!code || !state || !savedState || !isSame(state, savedState)) {
    return page(400, "로그인을 마치지 못했어요. 다시 시도해주세요.");
  }
  let email: string | null;
  try {
    email = await readVerifiedEmail(code, config);
  } catch (error) {
    console.error("관리자 로그인 실패:", error instanceof Error ? error.message : "unknown");
    return page(502, "Google 로그인 확인에 실패했어요. 다시 시도해주세요.");
  }
  if (!email || !config.admins.includes(email)) {
    return page(403, "승인된 관리자 계정이 아니에요. 다른 계정으로 로그인해주세요.");
  }
  const response = NextResponse.redirect(new URL("/", config.origin));
  response.cookies.set(SESSION_COOKIE, createAdminSession(email, config.secret), {
    ...cookieOptions, maxAge: SESSION_SECONDS,
  });
  response.cookies.delete({ name: STATE_COOKIE, ...cookieOptions });
  return response;
}

export async function proxy(request: NextRequest) {
  const config = readConfig(request);
  if (!config) return page(503, "관리자 로그인 설정이 아직 끝나지 않았어요.", false);

  const { pathname } = request.nextUrl;
  if (pathname === CALLBACK_PATH) return finishLogin(request, config);
  // 로그인 주소는 Google에 등록한 주소와 같아야 하므로 다른 배포 주소에서는 대표 주소로 보낸다.
  if (request.nextUrl.host !== new URL(config.origin).host) {
    return NextResponse.redirect(new URL(pathname, config.origin));
  }
  if (pathname === LOGIN_PATH) return startLogin(config);
  if (isAdminSession(request.cookies.get(SESSION_COOKIE)?.value, config)) return NextResponse.next();
  return page(401, "승인된 관리자만 볼 수 있어요.");
}
