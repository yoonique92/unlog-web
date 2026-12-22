// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createHash, randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { getPostgresClient, closePostgresClient } from "../db/postgres";
import { previewInstructions } from "../prompts/yearlyReading";
import { readingSource } from "./yearlyReadingInput";
import { copiedExamples, matchingPhrases, parsePreview, generateReading } from "./yearlyReadingAI";
import { getYearlyFortunePreviewForUser } from "./yearlyFortunePreviewService";
import { getYearlyFortuneForUser } from "./yearlyFortuneReadService";

const cases = ["1995-09-18", "2002-05-10"].flatMap((birthDate, i) =>
  ([{love:"prefer_single",career:"student"},{love:"dating",career:"employed"}] as const)
    .map(situation => ({
      profile: { userId:randomUUID(), name:null, updatedAt:null, birthDate,
        birthHour:13, birthMinute:0, birthTimeUnknown:false,
        calendarType:"solar" as const, gender:i ? "female" as const : "male" as const },
      situation,
    }))
);

const preview = {
  title: "올해의 질문을 확인하기 위해 만든 테스트 전용 제목",
  hashtags: ["#점검","#테스트","#형식"],
  paragraphs: ["미리보기 첫 문단입니다. ".repeat(8).trim(),
    "둘째 문단을 점검합니다. ".repeat(6)+"어떤 점을 먼저 확인할까요?"],
};
const paid = {
  overview: "질문의 답을 확인합니다.", comparison:"연도 비교", money:"재물",
  career:"진로", love:"연애", relationships:"관계", opportunities:"기회",
  months:Array.from({length:12},(_,i)=>`${i+1}월 점검`),
};

function fixturePart(format: { name: string; schema: { properties: object } }) {
  if (format.name === "yearly_preview") return preview;
  return Object.fromEntries(Object.entries(paid).filter(([key]) => key in format.schema.properties));
}

describe("yearly AI server", () => {
  it("keeps distinct day masters, prior year and solar-term month order independent of labels", () => {
    const inputs = cases.map(({profile, situation}) => {
      const {input, paidPeriods} = readingSource(profile, 2027, situation);
      const periods = paidPeriods();
      expect(periods.previousSeyun?.year).toBe(2026);
      expect(periods.wolun.map(m => m.branch).join("")).toBe("丑寅卯辰巳午未申酉戌亥子");
      expect(periods.wolun[0].ganzhi).toBe("辛丑");
      expect(periods.wolun[1].ganzhi).toBe("壬寅");
      expect(JSON.stringify(input)).not.toMatch(/birthDate|userId|profileName|solarDate/);
      console.log(input.dayMaster.stem,input.love,input.career,input.seyun.ganzhi);
      return {...input,love:null,career:null};
    });
    expect(inputs[0].dayMaster.stem).toBe("壬");
    expect(inputs[2].dayMaster.stem).not.toBe("壬");
    expect(inputs[0]).toEqual(inputs[1]);
    expect(inputs[2]).toEqual(inputs[3]);
  });

  it("preserves the three approved input/output pairs verbatim", () => {
    const examples = previewInstructions.slice(previewInstructions.indexOf("### ① 입력"));
    expect(createHash("sha256").update(examples).digest("hex")).toBe("4286f0d8957d25890c460484396b28e4f980577c1fd5d31697f8750608e085a0");
  });

  it("checks format and rejects copied titles or sentences", () => {
    expect(parsePreview(preview)).toEqual(preview);
    expect(() => parsePreview({...preview,paragraphs:["첫째","둘째"]})).toThrow();
    for (const title of previewInstructions.matchAll(/^#### (.+)$/gm)) {
      expect(() => parsePreview({...preview,title:title[1]})).toThrow();
    }
    expect(matchingPhrases("올해 어떤 기회를 잡고 나아갈까요?")).toContain("올해 어떤 기회를 잡고");
    expect(copiedExamples("올해 어떤 기회를 잡고, 어떤 제안에는 신중해야 할까요?")).toHaveLength(1);
  });

  it("sends strict JSON schema, medium effort, no remote storage", async () => {
    vi.stubEnv("OPENAI_API_KEY","mock-only");
    const http = vi.fn(async (_url:unknown, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      expect(body.text.format).toMatchObject({type:"json_schema",strict:true});
      expect(body.reasoning.effort).toBe("medium");
      expect(body.store).toBe(false);
      const data = JSON.parse(body.input);
      const result = fixturePart(body.text.format);
      if (data.preview) {
        const stage = body.text.format.name;
        expect(data.previous.result).toEqual(stage === "yearly_year" ? {} :
          stage === "yearly_life" ? {overview:paid.overview,comparison:paid.comparison,money:paid.money} :
          {...paid,months:undefined});
        expect(data.previous.basis.length).toBe(["yearly_year","yearly_life","yearly_calendar"].indexOf(stage));
        expect(init.signal).toBeDefined();
      }
      return new Response(JSON.stringify({object:"response",status:"completed",output:[{type:"message",
        content:[{type:"output_text",text:JSON.stringify({...result,basis:["검증 근거"]})}]}]}),
        {headers:{"content-type":"application/json"}});
    });
    vi.stubGlobal("fetch",http);
    try {
      for (const {profile,situation} of cases) {
        const {input,paidPeriods} = readingSource(profile,2027,situation);
        expect((await generateReading("preview",input)).result).toEqual(preview);
        expect((await generateReading("paid",{...input,...paidPeriods(),preview})).result).toEqual(paid);
      }
      expect(http).toHaveBeenCalledTimes(16);
    } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
  });

  // Opt in only on a throwaway local database with migrations 001–006.
  it.skipIf(process.env.UNLOG_TEST_YEARLY_DB !== "1")("persists, isolates and reuses readings after entitlement", async () => {
    if (new URL(process.env.DATABASE_URL!).hostname !== "127.0.0.1") throw Error("Local DB required");
    const sql = getPostgresClient();
    const results = [];
    const live = process.env.UNLOG_LIVE_YEARLY === "1";
    if (live && !process.env.OPENAI_API_KEY) throw Error("Missing key");
    const http = vi.fn(async (_url:unknown, init: RequestInit) => {
      const data = JSON.parse(JSON.parse(String(init.body)).input);
      if (data.preview) {
        expect(data.preview).toEqual(preview);
        expect(data.wolun).toHaveLength(12);
        expect(data.previousSeyun.year).toBe(2026);
      }
      return Response.json({object:"response",status:"completed",output:[{type:"message",content:[{type:"output_text",
        text:JSON.stringify({...fixturePart(JSON.parse(String(init.body)).text.format),basis:["내부 근거"]})}]}]});
    });
    if (!live) {
      vi.stubEnv("OPENAI_API_KEY","mock-only");
      vi.stubGlobal("fetch",http);
    }
    try {
      for (let i=0;i<cases.length;i++) {
        const {profile,situation} = cases[i];
        const id = cases[i-i%2].profile.userId;
        const free = () => getYearlyFortunePreviewForUser(id,2027,situation);
        const read = () => getYearlyFortuneForUser(id,2027,situation);
        if (!(i%2)) {
          await sql`insert into public.users(id,created_at) values(${id},now())`;
          await sql`insert into public.saju_profiles(user_id,birth_date,birth_hour,birth_minute,calendar_type,gender)
            values(${id},${profile.birthDate},13,0,'solar',${profile.gender})`;
          expect(await read()).toMatchObject({unlocked:false,interpretation:null});
          expect(await sql`select * from public.yearly_readings where user_id=${id}`).toHaveLength(0);
          await sql`select * from public.grant_stones(${id},1,'test',${randomUUID()},'grant')`;
          await sql`select * from public.unlock_content_with_stones(${id},'yearly_fortune','2027',1,${randomUUID()},'unlock')`;
        }
        const [a,b] = await Promise.all([free(),free()]);
        expect(a).toEqual(b);
        const detail = await read();
        expect(detail).toEqual(await read());
        expect(JSON.stringify([a,detail])).not.toMatch(/basis|내부 근거/);
        expect(detail).toMatchObject({walletBalance:0,unlocked:true});
        if (!a.profileReady || !a.preview.ai || !detail.found || !detail.profileReady || !detail.detail)
          throw Error("Expected AI result");
        const text = JSON.stringify([a.preview.ai,detail.detail]);
        results.push({dayMaster:readingSource(profile,2027,situation).input.dayMaster,
          situation,preview:a.preview.ai,paid:detail.detail,
          copiedSentences:copiedExamples(text),matchingPhrases:matchingPhrases(text)});
        if (live) writeFileSync("yearly-live.json",JSON.stringify(results,null,2),{mode:0o600});
        expect(await sql`select basis from public.yearly_readings where user_id=${id} and love=${situation.love} and basis is not null`).toHaveLength(2);
      }
      if (!live) {
        expect(http).toHaveBeenCalledTimes(16);
        vi.stubGlobal("fetch",async()=>new Response("unavailable",{status:503}));
        const id=cases[0].profile.userId;
        const other={love:"engaged",career:"homemaker"} as const;
        expect(await getYearlyFortunePreviewForUser(id,2027,other)).toMatchObject({preview:{text:expect.any(String)}});
        expect(await getYearlyFortuneForUser(id,2027,other)).toMatchObject({interpretation:expect.any(Object)});
        expect(await sql`select * from public.yearly_readings where user_id=${id} and love='engaged'`).toHaveLength(0);
      }
    } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); await closePostgresClient(); }
  }, 900000);
});
