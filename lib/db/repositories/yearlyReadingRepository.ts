import "server-only";
import { randomUUID } from "node:crypto";
import { getPostgresClient } from "../postgres";
import type { Situation } from "../../yearlyReading";

type Key = Situation & { userId: string; year: number; profileKey: string };
type Row = { result: unknown; lease_id: string | null };

// Reserve a generation across server instances without holding a connection during inference.
export async function savedReading<T>(
  key: Key, kind: "preview" | "paid" | "plan",
  parse: (value: unknown) => T,
  generate: () => Promise<{ result: T; basis: string[] }>,
) {
  const sql = getPostgresClient();
  const { userId, year, profileKey } = key;
  const love = kind === "plan" ? "" : key.love;
  const career = kind === "plan" ? "" : key.career;
  const where = sql`user_id=${userId} AND year=${year} AND love=${love}
    AND career=${career} AND profile_key=${profileKey} AND kind=${kind}`;
  const lookup = async () => (await sql<Row[]>`
    SELECT result, lease_id FROM public.yearly_readings WHERE ${where}
  `)[0];
  const cached = await lookup();
  if (cached?.result) return parse(cached.result);
  if (!process.env.OPENAI_API_KEY) throw Error("Missing generation configuration");
  const id = randomUUID();
  // Independent leases: up to one length retry and one revision per stage.
  const leaseSeconds = { plan: 210, preview: 330, paid: 660 }[kind];
  const reserved = await sql`
    INSERT INTO public.yearly_readings AS r
      (user_id, year, love, career, profile_key, kind, lease_id, lease_until)
    VALUES (${userId},${year},${love},${career},${profileKey},${kind},${id},now()+make_interval(secs => ${leaseSeconds}::int))
    ON CONFLICT (user_id,year,love,career,profile_key,kind) DO UPDATE
    SET lease_id=excluded.lease_id, lease_until=excluded.lease_until
    WHERE r.result IS NULL AND r.lease_until <= now()
    RETURNING lease_id`;
  if (!reserved.length) {
    for (let n = 0; n < leaseSeconds - 30; n++) {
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
