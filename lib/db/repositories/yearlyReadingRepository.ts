import "server-only";
import { randomUUID } from "node:crypto";
import { getPostgresClient } from "../postgres";
import type { Situation } from "../../yearlyReading";

type Key = Situation & { userId: string; year: number; profileKey: string };
type Row = { result: unknown; lease_id: string | null };

// 미리보기는 무료라서 연도와 상황을 바꿔가며 계속 생성할 수 있다.
// 하루에 새로 만드는 횟수를 제한하고, 넘으면 호출한 쪽이 기본 풀이를 보여준다.
const DAILY_PREVIEW_LIMIT = 20;

// Reserve a generation across server instances without holding a connection during inference.
export async function savedReading<T>(
  key: Key, kind: "preview" | "paid",
  parse: (value: unknown) => T,
  generate: () => Promise<{ result: T; basis: string[] }>,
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
  if (kind === "preview") {
    const [{ count }] = await sql<{ count: number }[]>`
      SELECT count(*)::int AS count FROM public.yearly_readings
      WHERE user_id=${userId} AND kind='preview' AND updated_at > now()-interval '1 day'`;
    if (count >= DAILY_PREVIEW_LIMIT) throw Error("Daily preview limit reached");
  }
  const id = randomUUID();
  const reserved = await sql`
    INSERT INTO public.yearly_readings AS r
      (user_id, year, love, career, profile_key, kind, lease_id, lease_until)
    VALUES (${userId},${year},${love},${career},${profileKey},${kind},${id},now()+interval '120 seconds')
    ON CONFLICT (user_id,year,love,career,profile_key,kind) DO UPDATE
    SET lease_id=excluded.lease_id, lease_until=excluded.lease_until
    WHERE r.result IS NULL AND r.lease_until <= now()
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
    await sql`DELETE FROM public.yearly_readings WHERE ${where} AND lease_id=${id} AND result IS NULL`;
    throw error;
  }
}
