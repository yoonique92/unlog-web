// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createHash, randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { getPostgresClient, closePostgresClient } from "../db/postgres";
import { approvedExamples } from "../prompts/yearlyReading";
import { readingSource } from "./yearlyReadingInput";
import { fitPreview, scopeIssues, copiedExamples, matchingPhrases, parsePreview, generateReading } from "./yearlyReadingAI";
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
  paragraphs: [
    "배운 것을 직접 시도해 볼 때 흥미가 커지는 해예요. 새로 익힌 내용을 응용하기 좋아하는 분이기 때문이에요. 익숙했던 분야에서 새로운 접근법을 찾는 과정이 자신의 강점을 확인하는 계기가 될 수 있어요.",
    "속도를 내고 싶은 마음과 주변의 기대가 겹치면 중요한 선택을 서두르기 쉬워요. 시간과 비용이 모두 한정돼 있다면 어떤 목표부터 따져 보는 것이 좋을까요?",
  ],
};
const [conclusion, trait, reason] = preview.paragraphs[0].split(/(?<=[.])\s+/);
const [tension, question] = preview.paragraphs[1].split(/(?<=[.])\s+/);
const sampleDraft = {trait,conclusion,reason,tension:tension.slice(4,-5),question,scene:tension.slice(0,3),detail:tension.slice(-4),hashtags:preview.hashtags};
const topic = (heading:string) => ({heading,change:"좋아요.",action:"해보세요.",reason:"편해요.",takeaway:"잘돼요."});
const rendered = (heading:string) => heading+"\n\n좋아요. **해보세요.**\n\n편해요. 잘돼요.";
const paid = {
  overview: "{{name}} 님은 마음이 깊은 분이에요. 관심이 큰 쪽부터 손이 가요.\n\n올해는 배움을 행동으로 옮기기 좋은 기운이 들어와요.", title:preview.title, health:rendered("낮에 쉬기 좋은 날"), money:rendered("함께 쓸 돈의 몫"),
  career:rendered("배운 것을 쓰는 날"), love:rendered("서로를 향한 질문"), relationships:rendered("친구에게 건네는 말"), opportunities:"기회\n\n도움을 받는 때예요.",
  months:Array.from({length:12},(_,i)=>String(i+1)),
};

function fixturePart(format: { name: string; schema: { properties: object } }) {
  if (format.name === "yearly_plan") return {titles:Array(3).fill(preview.title),theme:"주제",strength:"강점",burden:"부담"};
  if (format.name === "yearly_preview") return sampleDraft;
  const body=Object.fromEntries(Object.entries(paid).filter(([key]) => key in format.schema.properties)
    .map(([k,v])=>[k,(k==="overview"||k==="opportunities") ? {opening:String(v).split("\n\n")[0],reason:String(v).split("\n\n")[1]} : typeof v==="string" && v.includes("\n") ? topic(v.split("\n")[0]) : v]));
  if(format.name==="yearly_year")body.anchor=preview.paragraphs[0].split(". ")[0]+".";
  return body;
}

describe("yearly AI server", () => {
  it("keeps distinct day masters, target year and solar-term month order independent of labels", () => {
    const inputs = cases.map(({profile, situation}) => {
      const {input, paidPeriods} = readingSource(profile, 2027, situation);
      const periods = paidPeriods();
      expect(periods).not.toHaveProperty("previousSeyun");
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
    const examples = approvedExamples;
    expect(createHash("sha256").update(examples).digest("hex")).toBe("c46f6522cd45b61dc53b94c48a59e239a108f8ee148a24a39757f70c8aebc8ea");
  });

  it("checks format and rejects copied titles or sentences", () => {
    expect(parsePreview(preview)).toEqual(preview);
    expect(() => parsePreview({...preview,paragraphs:["첫째","둘째"]})).toThrow(/본문 6자.*물음표/);
    for (const title of approvedExamples.matchAll(/^#### (.+)$/gm)) {
      expect(() => parsePreview({...preview,title:title[1]})).toThrow();
    }
    expect(matchingPhrases("올해는 한 번 망설였던 길로 가요.")).toContain("올해는 한 번 망설였던");
    expect(copiedExamples("올해는 한 번 망설였던 분야에 다시 도전해도 좋아요.")).toHaveLength(1);
  });

  it("sends strict JSON schema, medium effort, no remote storage", async () => {
    vi.stubEnv("OPENAI_API_KEY","mock-only");
    const http = vi.fn(async (_url:unknown, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      expect(body.text.format).toMatchObject({type:"json_schema",strict:true});
      expect(body.model).toBe("gpt-5.4");
      expect(body.reasoning.effort).toBe("medium");
      expect(body.store).toBe(false);
      const data = JSON.parse(body.input);
      const result = fixturePart(body.text.format);
      if (data.preview) {
        const stage = body.text.format.name;
        expect(data.previous.result).toEqual(stage === "yearly_year" ? {} :
          {overview:paid.overview,title:preview.title,money:paid.money,health:paid.health});
        expect(data.previous.basis.length).toBe(stage==="yearly_year"?0:1);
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
        expect((await generateReading("preview",{...input,plan:{title:preview.title}})).result).toEqual(preview);
        expect((await generateReading("paid",{...input,...paidPeriods(),preview})).result).toEqual(paid);
      }
      expect(http).toHaveBeenCalledTimes(16);
    } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
  }, 90000);

  // Opt in only on a throwaway local database with migrations 001–007.
  it.skipIf(process.env.UNLOG_TEST_YEARLY_DB !== "1")("persists, isolates and reuses readings after entitlement", async () => {
    if (new URL(process.env.DATABASE_URL!).hostname !== "127.0.0.1") throw Error("Local DB required");
    const sql = getPostgresClient();
    const results = [];
    const live = process.env.UNLOG_LIVE_YEARLY === "1";
    if (live && !process.env.OPENAI_API_KEY) throw Error("Missing key");
    const http = vi.fn(async (_url:unknown, init: RequestInit) => {
      const data = JSON.parse(JSON.parse(String(init.body)).input);
      expect(data).not.toHaveProperty("previousSeyun");
      if (JSON.parse(String(init.body)).text.format.name === "yearly_plan") {
        expect(data).not.toHaveProperty("love");
        expect(data).not.toHaveProperty("career");
      } else {
        expect(data.plan.theme).toBe("주제");
      }
      if (data.preview) {
        expect(data.preview).toEqual({title:preview.title,question});
        expect(data.conclusion).toEqual(conclusion);
        expect(data.wolun).toHaveLength(12);
        expect(data.seyun.year).toBe(2027);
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
        expect(http).toHaveBeenCalledTimes(18);
        expect(await sql`select kind from public.yearly_readings where user_id in ${sql([cases[0].profile.userId,cases[2].profile.userId])} and kind='plan'`).toHaveLength(2);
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

it("retries only token truncation once and passes the larger budget", async () => {
  vi.stubEnv("OPENAI_API_KEY", "mock-only");
  const http = vi.fn(async (_url:unknown, init:RequestInit) => {
    expect(JSON.parse(String(init.body)).max_output_tokens).toBe(http.mock.calls.length === 1 ? 4600 : 6800);
    return Response.json({status:"incomplete",incomplete_details:{reason:"max_output_tokens"}});
  });
  vi.stubGlobal("fetch",http);
  try {
    await expect(generateReading("preview",{})).rejects.toThrow("Incomplete reading");
    expect(http).toHaveBeenCalledTimes(2);
  } finally { vi.unstubAllGlobals(); vi.unstubAllEnvs(); }
});

it("revises only the offending stage once and records residual styles without blocking publication", async () => {
  vi.stubEnv("OPENAI_API_KEY","mock-only");
  const calls:string[]=[];
  const warnings=vi.spyOn(console,"warn").mockImplementation(()=>{});
  const parts:object[]=[];
  vi.stubGlobal("fetch",async (_url:unknown, init:RequestInit) => {
    const body=JSON.parse(String(init.body));
    const stage=body.text.format.name;
    const data=JSON.parse(body.input);
    calls.push(stage);
    if(calls.length===4) expect(data.revision.violations).toContainEqual(expect.stringContaining("명사 기준 5회"));
    const result=fixturePart(body.text.format);
    if(stage==="yearly_year")Object.assign(result,{overview:{opening:"{{name}} 님은 마음이 강한 분이에요. 기준에 기준을 기준과 기준은.",reason:"일을 벌이기 좋은 때예요."}});
    if(stage==="yearly_life")Object.assign(result,{career:topic("나의 기준이 달라지는 날")});
    return Response.json({object:"response",status:"completed",output:[{type:"message",content:[{type:"output_text",
      text:JSON.stringify({...result,basis:["근거"]})}]}]});
  });
  try {
    const detail=await generateReading("paid",{preview},p=>parts.push(p));
    expect(calls).toEqual(["yearly_year","yearly_life","yearly_calendar","yearly_life"]);
    expect(parts).toHaveLength(2);
    expect(parts[0]).not.toHaveProperty("career");
    expect(JSON.stringify(parts)).not.toContain("basis");
    expect(detail.result).toMatchObject({career:rendered("나의 기준이 달라지는 날")});
    expect(warnings).toHaveBeenCalledWith("yearly.style.remaining","life",expect.any(Array));
  } finally {warnings.mockRestore();vi.unstubAllGlobals();vi.unstubAllEnvs();}
},40000);

it("checks current openings and guessed education or job details",async()=>{
  const { auditReading } = await import("./yearlyVoiceAudit");
  const results=await auditReading({paragraphs:["원래 교수님", "다만 팀장"]});
  expect(results).toEqual(["도입 1 원래","도입 2 다만","세부 추측 교수","세부 추측 팀장"]);
  expect(await auditReading({overview:"올해는 공부"}))
    .toEqual(["도입 1 올해는"]);
},30000);

it("keeps simultaneous noun counts isolated by reading", async () => {
  const { auditReading } = await import("./yearlyVoiceAudit");
  const [a,b,c] = await Promise.all([
    auditReading({paragraphs:["마음이 마음을 마음과 마음에",""]}),
    auditReading({money:"마음은 마음과 마음을 마음이"}),
    auditReading({months:["기준을"]},{overview:"기준이 기준과 기준은 기준도"}),
  ]);
  expect(a).toEqual(["명사 마음 4회 (앞부분 0회)"]);
  expect(b).toEqual([]);
  expect(c).toEqual(["명사 기준 5회 (앞부분 4회)"]);
}, 20000);

it("keeps grades independent of labels and reserves missing charts",async()=>{
  const { draftGrades }=await import("./yearlyGrades");
  const {profile,situation}=cases[0];
  const {input}=readingSource(profile,2027,situation);
  const p=input.pillars;
  const year={...input.seyun,stemTenGod:"정재",branchTenGod:"정관",branch:"午"};
  const decade={...input.currentDaeun!,stemTenGod:"편관",branchTenGod:"정인",branch:"未"};
  expect(draftGrades(p,year,decade)?.love).toBe("凶");
  expect(draftGrades(p,{...year,branch:"丑"},{...decade,branch:"寅"})?.love).toBe("吉");
  expect(draftGrades(p,{...year,branch:"丑"},decade)?.love).toBe("平");
  expect(draftGrades(p,year,null)).toBeNull();
  expect(()=>parsePreview({...preview,title:"吉"+preview.title})).toThrow();
});

it("keeps terminology outside the noun count and blocks it from every public field",async()=>{
  const {auditReading,publicIssues}=await import("./yearlyVoiceAudit");
  expect(await auditReading({love:"정재"},{money:"정재 정재 정재 정재"})).toEqual([]);
  for (const text of ["정재","미(未)","丙午","갑자월에는 편재가","시지의 오","축미충","2026년에는","지난해에는","작년엔"])
    expect(publicIssues({months:[text]},2027).length).toBeGreaterThan(0);
  expect(publicIssues({title:"책임의 기준을 세우는 해",love:"연애"})).toHaveLength(2);
  expect(publicIssues({money:"둘이 쓸 돈을 미리 정해요",months:["올해는 마음이 잘 맞는 해예요. 함께 세운 계획을 하나 정해 보세요."]})).toEqual([]);
});

it("keeps the title but rejects copied free sentences anywhere in the paid result",async()=>{
  const {matchesPreview}=await import("./yearlyReadingAI");
  expect(matchesPreview(preview,paid)).toBe(true);
  expect(matchesPreview(preview,{...paid,title:"다른 제목"})).toBe(false);
  expect(matchesPreview(preview,{...paid,months:["**배운 것을 직접 시도해 볼 때 흥미가 커지는 해예요**"]})).toBe(false);
});

it("returns a second valid JSON draft with residual format problems and logs the reason",async()=>{
  vi.stubEnv("OPENAI_API_KEY","mock");
  const log=vi.spyOn(console,"warn").mockImplementation(()=>{});
  const bad={...preview,title:"짧은 제목"};
  const http=vi.fn(async()=>Response.json({object:"response",status:"completed",output:[{type:"message",content:[{
    type:"output_text",text:JSON.stringify({...sampleDraft,basis:["근거"]})}]}]}));
  vi.stubGlobal("fetch",http);
  try {
    expect((await generateReading("preview",{plan:{title:bad.title}})).result).toEqual(bad);
    expect(http).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenCalledWith("yearly.format","preview","rewrite",expect.stringContaining("제목 5자"));
  } finally {log.mockRestore();vi.unstubAllGlobals();vi.unstubAllEnvs();}
});


it("drops only optional examples to fit before saving",()=>{
  const text=fitPreview({...sampleDraft,tension,scene:"가".repeat(120),detail:"나".repeat(91)});
  expect(text).toEqual(preview.paragraphs);
  expect(fitPreview({...sampleDraft,scene:"예시예요."})[1]).toContain("예시예요.");
  expect(()=>parsePreview({...preview,paragraphs:[trait.repeat(16),question]},true)).toThrow();
});
it("limits work and study to career and checks unbolded commands",()=>{
  expect(scopeIssues({overview:"일상사를 나누며 서로의 마음을 시험하기 쉬워요."},true)).toEqual([]);
  expect(scopeIssues({overview:"마음이 시험 기간에 급해요."},true)).not.toHaveLength(0);
  expect(scopeIssues({career:"회사에서"},true)).not.toHaveLength(0);
  expect(scopeIssues({overview:"일상사를 나누며 서로의 마음을 시험하기 쉬워요."},true)).toEqual([]);
  expect(scopeIssues({overview:"마음이 시험 기간에 급해요."},true)).not.toHaveLength(0);
  expect(scopeIssues({career:"회사에서"},false)).toEqual([]);
  expect(scopeIssues({overview:"일만 해요."},false)).not.toHaveLength(0);
  expect(scopeIssues({overview:"마음이 가벼워요.",career:"수업",money:"**돈을 아끼세요.**"},true)).toEqual([]);
  expect(scopeIssues({money:"**돈을 아끼세요.** 참으세요."},false)).not.toHaveLength(0);
});

it("accepts short titles, situation-aware hooks, and guards every visible field",async()=>{
  const {coreConclusion,easyCount}=await import("./yearlyReadingAI");
  expect(coreConclusion(preview)).toBe(conclusion);
  expect(parsePreview({...preview,title:"가".repeat(15)}).title).toHaveLength(15);
  expect(()=>parsePreview({...preview,title:"가".repeat(14)})).toThrow();
  expect(scopeIssues({paragraphs:["학업에 집중하는 해예요."]},true)).toEqual([]);
  expect(scopeIssues({paragraphs:["회사에 가요."]},true).length).toBeGreaterThan(0);
  for(const t of ["서윤 님의 마음","지우님","하린 님에게","{{name}}","유료에서는","볼게요?","산책","책상","메모","물건을 다시 꺼내요"])
    expect(scopeIssues({months:[t]},false).length).toBeGreaterThan(0);
  expect(easyCount({love:"쉬워요",months:Array(5).fill("하기 쉬워요")})).toBe(6);
});
