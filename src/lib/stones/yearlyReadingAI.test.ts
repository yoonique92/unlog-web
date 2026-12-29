// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createHash, randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { getPostgresClient, closePostgresClient } from "../server/db/postgres";
import { previewInstructions } from "../server/prompts/yearlyReading";
import { readingSource } from "./yearlyReadingInput";
import { copiedExamples, matchingPhrases, parsePreview, generateReading, generateReviewedReading } from "./yearlyReadingAI";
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
  paragraphs: ["새로 맡은 일이 조금씩 자리를 잡는 해예요. 처음에는 순서를 정하는 데 시간이 걸릴 수 있습니다. 급한 일과 중요한 일을 따로 나눠두면 마음이 한결 가벼워져요.",
    "주변에서 건네는 제안도 전보다 늘어날 수 있어요. 바로 답하기보다 지금 가진 시간을 먼저 살펴보면 좋습니다. 오래 이어갈 일과 잠시 쉬어갈 일은 어떻게 나눌까요?"],
};
const paid = {
  overview: "질문의 답을 확인합니다.", comparison:"연도 비교", money:"재물",
  career:"진로", love:"연애", relationships:"관계", opportunities:"기회",
  months:Array.from({length:12},(_,i)=>`${i+1}월 점검`),
};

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
      const result = data.preview ? paid : preview;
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
      expect(http).toHaveBeenCalledTimes(8);
    } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
  });

  describe("어색한 문장 다시 쓰기", () => {
    const parse = (value: unknown) => {
      const { text } = value as { text: string };
      if (!text) throw Error("Invalid");
      return text;
    };
    const fields = (text: string) =>
      [{ label: "본문", text, contentKind: "yearly_section" as const }];
    const clean = "일을 하나씩 정리해보세요.";
    const awkward = "기회을 살펴보세요.";

    async function run(outputs: (string | null)[], kind: "preview" | "paid" = "paid") {
      const bodies: { instructions: string; input: string }[] = [];
      vi.stubEnv("OPENAI_API_KEY", "mock-only");
      vi.stubGlobal("fetch", async (_url: unknown, init: RequestInit) => {
        bodies.push(JSON.parse(String(init.body)));
        const text = outputs[bodies.length - 1];
        if (text === null) return new Response("unavailable", { status: 503 });
        return Response.json({ object: "response", status: "completed", output: [{ type: "message",
          content: [{ type: "output_text", text: JSON.stringify({ text, basis: ["근거"] }) }] }] });
      });
      try {
        const outcome = await generateReviewedReading(kind, { year: 2027 }, parse, fields)
          .then(({ result }) => result, () => "실패");
        return { outcome, bodies };
      } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
    }

    it("문제가 없으면 한 번만 생성한다", async () => {
      const { outcome, bodies } = await run([clean]);
      expect(outcome).toBe(clean);
      expect(bodies).toHaveLength(1);
    });

    it("문제를 알려주고 고친 결과를 쓴다", async () => {
      const { outcome, bodies } = await run([awkward, clean]);
      expect(outcome).toBe(clean);
      expect(bodies[1].instructions).toContain("### 다시 쓰기");
      expect(JSON.parse(bodies[1].input).revision).toMatchObject({
        previous: { text: awkward }, issues: [expect.stringContaining("기회을")],
      });
    });

    it("무료 미리보기는 형식이 틀렸을 때만 다시 쓴다", async () => {
      expect((await run([awkward, clean], "preview")).bodies).toHaveLength(1);
      expect((await run(["", clean], "preview")).outcome).toBe(clean);
    });

    it("다시 쓰기가 실패하거나 나아지지 않으면 첫 결과를 쓴다", async () => {
      expect((await run([awkward, null])).outcome).toBe(awkward);
      expect((await run([awkward, "선택를 해보세요."])).outcome).toBe(awkward);
    });

    it("형식이 틀린 결과도 한 번 더 기회를 주고, 또 틀리면 실패로 처리한다", async () => {
      expect((await run(["", clean])).outcome).toBe(clean);
      const { outcome, bodies } = await run(["", ""]);
      expect(outcome).toBe("실패");
      expect(bodies).toHaveLength(2);
    });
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
        text:JSON.stringify({...(data.preview ? paid : preview),basis:["내부 근거"]})}]}]});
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
        expect(http).toHaveBeenCalledTimes(8);
        vi.stubGlobal("fetch",async()=>new Response("unavailable",{status:503}));
        const id=cases[0].profile.userId;
        const other={love:"engaged",career:"homemaker"} as const;
        expect(await getYearlyFortunePreviewForUser(id,2027,other)).toMatchObject({preview:{text:expect.any(String)}});
        expect(await getYearlyFortuneForUser(id,2027,other)).toMatchObject({interpretation:expect.any(Object)});
        expect(await sql`select * from public.yearly_readings where user_id=${id} and love='engaged'`).toHaveLength(0);

        // 실패한 무료 생성은 다시 요청하지 않고, 하루 한도를 넘으면 유료 풀이만 만든다.
        http.mockClear();
        const failing = vi.fn(async()=>new Response("unavailable",{status:503}));
        vi.stubGlobal("fetch",failing);
        await getYearlyFortunePreviewForUser(id,2027,other);
        await getYearlyFortunePreviewForUser(id,2027,other);
        expect(failing).toHaveBeenCalledTimes(1);
        vi.stubGlobal("fetch",http);
        vi.stubEnv("UNLOG_DAILY_PREVIEW_LIMIT","0");
        const limited={love:"married",career:"homemaker"} as const;
        const fallback=await getYearlyFortunePreviewForUser(id,2027,limited);
        expect(fallback).not.toHaveProperty("preview.ai");
        expect(http).not.toHaveBeenCalled();
        expect(await getYearlyFortuneForUser(id,2027,limited)).toHaveProperty("detail");
        expect(http).toHaveBeenCalledTimes(2);
      }
    } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); await closePostgresClient(); }
  }, 900000);
});
