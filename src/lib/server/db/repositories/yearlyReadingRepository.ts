import "server-only";
import { randomUUID } from "node:crypto";
import { getPostgresClient } from "../postgres";
import type { Situation } from "../../../yearly/yearlyReading";

type Key = Situation & { userId: string; year: number; profileKey: string };
type Row = { result: unknown; lease_id: string | null };

// 무료 미리보기도 만들 때마다 AI 비용이 든다. 한 사람과 서비스 전체의 하루 생성 횟수를 제한하고,
// 넘으면 호출한 쪽이 비용이 없는 기본 풀이를 보여준다. 0으로 두면 무료 생성을 끈다.
const DAILY_PREVIEWS_PER_USER = 5;
const DEFAULT_DAILY_PREVIEWS = 30;

function dailyPreviewLimit() {
  const limit = Number(process.env.UNLOG_DAILY_PREVIEW_LIMIT || DEFAULT_DAILY_PREVIEWS);
  return Number.isFinite(limit) ? limit : DEFAULT_DAILY_PREVIEWS;
}

// Reserve a generation across server instances without holding a connection during inference.
export async function savedReading<T>(
  key: Key, kind: "preview" | "paid",
  parse: (value: unknown) => T,
  generate: () => Promise<{ result: T; basis: string[] }>,
  isFree = false,
) {
  const sql = getPostgresClient();
  const { userId, year, love, career, profileKey } = key;
  const where = sql`user_id=${userId} AND year=${year} AND love=${love}
    AND career=${career} AND profile_key=${profileKey} AND kind=${kind}`;
  const lookup = async () => (await sql<Row[]>`
    SELECT result, lease_id FROM public.yearly_readings WHERE ${where}
  `)[0];
  const cached = await lookup();
  if (cached?.result) return parse(cached.result);
  if (!process.env.OPENAI_API_KEY) throw Error("Missing generation configuration");
  if (isFree) {
    const [{ mine, total }] = await sql<{ mine: number; total: number }[]>`
      SELECT count(*) FILTER (WHERE user_id=${userId})::int AS mine, count(*)::int AS total
      FROM public.yearly_readings
      WHERE kind='preview' AND updated_at > now()-interval '1 day'`;
    if (mine >= DAILY_PREVIEWS_PER_USER || total >= dailyPreviewLimit()) {
      throw Error("Daily preview limit reached");
    }
  }
  const id = randomUUID();
  const reserved = await sql`
    INSERT INTO public.yearly_readings AS r
      (user_id, year, love, career, profile_key, kind, lease_id, lease_until)
    VALUES (${userId},${year},${love},${career},${profileKey},${kind},${id},now()+interval '120 seconds')
    ON CONFLICT (user_id,year,love,career,profile_key,kind) DO UPDATE
    SET lease_id=excluded.lease_id, lease_until=excluded.lease_until, updated_at=now()
    WHERE r.result IS NULL AND (r.lease_until <= now() OR (r.lease_id IS NULL AND NOT ${isFree}))
    RETURNING lease_id`;
  if (!reserved.length) {
    for (let n = 0; n < 90; n++) {
      const row = await lookup();
      if (row?.result) return parse(row.result);
      if (!row?.lease_id) break;
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    throw Error("Reading unavailable");
  }
  try {
    const { result, basis } = await generate();
    const saved = await sql`
      UPDATE public.yearly_readings
      SET result=${JSON.stringify(result)}::text::jsonb, basis=${JSON.stringify(basis)}::text::jsonb,
          lease_id=NULL,lease_until=NULL,updated_at=now()
      WHERE ${where} AND lease_id=${id} RETURNING result`;
    return parse(saved[0]?.result);
  } catch (error) {
    // 실패한 무료 생성은 하루 동안 다시 시도하지 않는다. 결제한 풀이는 바로 다시 만들 수 있다.
    if (isFree) await sql`
      UPDATE public.yearly_readings
      SET lease_id=NULL, lease_until=now()+interval '1 day'
      WHERE ${where} AND lease_id=${id} AND result IS NULL`;
    else await sql`DELETE FROM public.yearly_readings WHERE ${where} AND lease_id=${id} AND result IS NULL`;
    throw error;
  }
}
