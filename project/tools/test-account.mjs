// 테스트 계정을 만들고 브라우저에 붙여 넣을 로그인 쿠키를 출력한다.
// 웹 주소로 열어두면 누구나 로그인할 수 있으므로 DB 접속 정보를 가진 사람만 명령으로 실행한다.
//
// 발급: node --env-file=.env.local project/tools/test-account.mjs issue 1 --host localhost --stones 5
// 삭제: node --env-file=.env.local project/tools/test-account.mjs remove 1 --host localhost
import { createHash, randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import postgres from "postgres";

const SESSION_HOURS = 24;

// 계정 번호마다 확인하려는 상황이 다르다.
const PROFILES = {
  1: { name: "양력", birthDate: "1995-09-18", hour: 13, minute: 0, unknown: false, calendar: "solar", gender: "male" },
  2: { name: "음력", birthDate: "1990-03-01", hour: 0, minute: 10, unknown: false, calendar: "lunar", gender: "female" },
  3: { name: "시간모름", birthDate: "2002-05-10", hour: 12, minute: 0, unknown: true, calendar: "solar", gender: "female" },
  4: { name: "신규" },
};

function fail(message) {
  console.error(message);
  process.exit(1);
}

const { positionals: [action, number], values } = parseArgs({
  allowPositionals: true,
  options: { host: { type: "string" }, stones: { type: "string", default: "0" } },
});
const profile = PROFILES[number];
const stones = Number(values.stones);
const { DATABASE_URL, NODE_ENV, VERCEL_ENV } = process.env;

if (!["issue", "remove"].includes(action) || !profile) {
  fail("사용법: test-account.mjs <issue|remove> <1|2|3|4> --host <DB 호스트> [--stones 개수]");
}
if (NODE_ENV === "production" || VERCEL_ENV === "production") fail("운영 환경에서는 실행할 수 없습니다.");
if (!DATABASE_URL) fail("DATABASE_URL이 필요합니다.");
if (!Number.isInteger(stones) || stones < 0 || stones > 100) fail("--stones는 0부터 100까지의 정수입니다.");

// 운영 DB에 실수로 실행하지 않도록 접속할 호스트를 직접 적게 한다.
const { hostname } = new URL(DATABASE_URL);
if (values.host !== hostname) fail(`--host 값이 DATABASE_URL의 호스트(${hostname})와 다릅니다.`);

// 고정된 ID만 만들고 지우므로 실제 사용자와 섞이지 않는다.
const userId = `7e577e57-0000-4000-8000-00000000000${number}`;
const token = randomBytes(32).toString("base64url");
const sql = postgres(DATABASE_URL, { prepare: false, max: 1 });

async function remove(tx) {
  await tx`DELETE FROM public.yearly_readings WHERE user_id=${userId}`;
  await tx`DELETE FROM public.content_unlocks WHERE user_id=${userId}`;
  await tx`DELETE FROM public.stone_ledger_entries WHERE user_id=${userId}`;
  await tx`DELETE FROM public.user_stone_wallets WHERE user_id=${userId}`;
  await tx`DELETE FROM public.friend_connection_profiles WHERE connection_id IN (
    SELECT id FROM public.friend_connections WHERE owner_user_id=${userId} OR friend_user_id=${userId})`;
  await tx`DELETE FROM public.friend_connections WHERE owner_user_id=${userId} OR friend_user_id=${userId}`;
  await tx`DELETE FROM public.friend_invites WHERE owner_user_id=${userId}`;
  await tx`DELETE FROM public.saju_profiles WHERE user_id=${userId}`;
  await tx`DELETE FROM public.auth_identities WHERE user_id=${userId}`;
  await tx`DELETE FROM public.users WHERE id=${userId}`;
}

try {
  await sql.begin(async (tx) => {
    await remove(tx);
    if (action === "remove") return;
    await tx`INSERT INTO public.users(id, display_name, created_at) VALUES (${userId}, ${profile.name}, now())`;
    if (profile.birthDate) {
      await tx`INSERT INTO public.saju_profiles
        (user_id, profile_name, birth_date, birth_hour, birth_minute, birth_time_unknown, calendar_type, gender, updated_at)
        VALUES (${userId}, ${profile.name}, ${profile.birthDate}, ${profile.hour}, ${profile.minute},
          ${profile.unknown}, ${profile.calendar}, ${profile.gender}, now())`;
    }
    // DB에는 앱과 같은 방식으로 토큰의 해시만 저장한다.
    await tx`INSERT INTO public.auth_identities(id, user_id, provider, provider_user_id, created_at)
      VALUES (gen_random_uuid(), ${userId}, 'kakao', ${`test-account-${number}`}, now())`;
    await tx`INSERT INTO public.auth_sessions(token_hash, user_id, provider, expires_at)
      VALUES (${createHash("sha256").update(token).digest("hex")}, ${userId}, 'kakao',
        now() + make_interval(hours => ${SESSION_HOURS}))`;
    if (stones > 0) {
      const key = `test-account-${number}-${Date.now()}`;
      await tx`SELECT * FROM public.grant_stones(${userId}, ${stones}, 'test', ${key}, 'test-account')`;
    }
  });
} catch (error) {
  await sql.end();
  fail(`실패해서 아무것도 바꾸지 않았습니다: ${error.message}`);
}
await sql.end();

if (action === "remove") {
  console.log(`테스트 계정 ${number}번을 삭제했습니다.`);
} else {
  console.log(`테스트 계정 ${number}번(${profile.name}) 준비 완료, ${SESSION_HOURS}시간 동안 유효합니다.`);
  console.log("테스트 사이트의 개발자 도구 콘솔에 아래 한 줄을 붙여 넣고 새로고침하세요.\n");
  console.log(`document.cookie="unlog-session=${token}; path=/; max-age=${SESSION_HOURS * 60 * 60}; samesite=lax"`);
}
