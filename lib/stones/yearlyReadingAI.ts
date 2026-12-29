import "server-only";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { savedReading } from "../db/repositories/yearlyReadingRepository";
import { auditReading, publicIssues } from "./yearlyVoiceAudit";
import { approvedExamples, planInstructions, previewInstructions, paidInstructions, paidStages } from "../prompts/yearlyReading";
import { readingSource } from "./yearlyReadingInput";
import type { Detail, Situation } from "../yearlyReading";

const preview = z.strictObject({
  title: z.string(), hashtags: z.array(z.string()).length(3),
  paragraphs: z.array(z.string()).length(2),
});
const optionalSection = z.string().nullable();
const field = z.string().trim().min(1).regex(/^[^\r\n*]+$/);
// Only action takes an imperative. Keep headings and explanations declarative.
const statement = field;
const topic = z.strictObject({
  heading:z.string().regex(/^[가-힣][^\r\n*]{5,26}[가-힣]$/), change:statement,
  action:z.string().regex(/^[^\r\n*.!?,，]{2,36}세요[.!]?$/), reason:statement, takeaway:statement
});
const paid = z.strictObject({
  overview: z.string(), title: field, health: z.string(), money: z.string(),
  career: z.string(), love: z.string(), relationships: z.string(),
  opportunities: optionalSection, months: z.array(optionalSection).length(12),
});
const basis = z.array(z.string()).min(1);
const plan = z.strictObject({
  title: field,
  theme: z.string().min(1), strength: z.string().min(1), burden: z.string().min(1), basis,
});
const introduction=z.string().regex(/^\{\{name\}\} 님은 [^\r\n*.!?]+분이에요\./);
const twoParagraphs = z.strictObject({opening:field,reason:field});
const formats = {
  plan: zodTextFormat(plan.omit({title:true}).extend({titles:z.array(field).length(3)}), "yearly_plan"),
  preview: zodTextFormat(z.strictObject({hashtags:z.array(field).length(3),trait:field,conclusion:field,reason:field,scene:field,tension:field,detail:field,question:z.string().regex(/^[^\n*.!?]+\?$/),basis}), "yearly_preview"),
  year: zodTextFormat(z.strictObject({ overview:twoParagraphs.extend({opening:introduction}), anchor:field, money:topic, health:topic, basis }), "yearly_year"),
  life: zodTextFormat(z.strictObject({ career:topic, love:topic, relationships:topic, basis }), "yearly_life"),
  calendar: zodTextFormat(z.strictObject({opportunities:twoParagraphs,months:z.array(field).length(12),basis}), "yearly_calendar"),
};

const sampleLines = approvedExamples.replace(/[*\x60]/g,"").split("\n")
  .filter(s=>s.startsWith("#### ") || /^[가-힣0-9]/.test(s))
  .flatMap(s=>s.replace(/^#### /,"").split(/(?<=[.!?])\s+/));
export function copiedExamples(text: string) {
  return sampleLines.filter(s => s.length >= 12 && text.replaceAll("**","").includes(s));
}

// Report shorter matching phrases separately, including common wording for human review.
export function matchingPhrases(text: string) {
  const words = (s: string) => s.replace(/[^가-힣0-9 ]/g," ").split(/\s+/).filter(Boolean);
  const normalized = " " + words(text).join(" ") + " ";
  const matches = new Set<string>();
  for (const line of sampleLines) {
    const tokens = words(line);
    for (let i = 0; i + 4 <= tokens.length; i++) {
      const phrase = tokens.slice(i, i + 4).join(" ");
      if (normalized.includes(" " + phrase + " ")) matches.add(phrase);
    }
  }
  return [...matches];
}

// The only generated address is the server-rendered placeholder in overview.
const exampleNames = [...approvedExamples.matchAll(/^## [①②③] ([가-힣]+)\s*님/gm)].map(m=>m[1]);
function sampleAddress(text:string){
  return exampleNames.some(name=>text.replace(/\s/g,"").includes(name+"님"));
}

function validateVoice(lines: (string | null)[]) {
  for (const line of lines) {
    if (line === null) continue;
    if (!line.trim() || /[吉平凶]/u.test(line)
      || copiedExamples(line).length) throw Error("Reading voice validation");
  }
}

export function parsePreview(value: unknown, stored = false) {
  const result = preview.parse(value);
  const { title, hashtags, paragraphs } = result;
  if (sampleAddress(JSON.stringify(result))) throw Error("Unexpected sample address");
  const length = [...paragraphs.join("\n\n")].length;
  validateVoice([title, ...hashtags, ...paragraphs]);
  const errors: string[] = [];
  const n = [...title].length;
  if (n < 15 || n > 40) errors.push(`제목 ${n}자 → 15~40자`);
  if (length < 180 || length > 250) errors.push(`본문 ${length}자 → 180~250자 (두 문단 사이 두 글자 포함)`);
  if ([title,...paragraphs].some(p => /[\r\n]/.test(p) || p.trim() !== p)) errors.push("각 필드 내부 줄바꿈, 앞뒤 공백 제거");
  if (!paragraphs[1].endsWith("?")) errors.push("둘째 문단 마지막은 물음표");
  if (new Set(hashtags).size !== 3 || hashtags.some(tag=>!/^#[^#\s]+$/.test(tag))) errors.push("서로 다른 #태그 세 개, 공백 없이");
  if (length>250 || (!stored && errors.length)) throw Error("Invalid preview " + errors.join(", "));
  return result;
}
function parsePaid(value: unknown) {
  const result = paid.parse(value);
  const { months, ...sections } = result;
  if (sampleAddress(JSON.stringify(result))) throw Error("Unexpected sample address");
  if(easyCount(result)>5) throw Error("Repeated endings");
  validateVoice([...Object.values(sections), ...months]);
  return result;
}

export function coreConclusion(value:unknown) {
  const {paragraphs}=preview.parse(value);
  const core=paragraphs[0].split(/(?<=[.!?])\s+/u)[0]?.trim();
  if (!core || core.length<8 || !core.endsWith(".")) throw Error("Missing yearly conclusion");
  return core;
}
// Compare complete free sentences across all paid sections, including headings and months.
// Ignore markdown, spacing, name placeholders and punctuation. The shared title is intentional.
export function repeatsFree(value:unknown, detail:Record<string,unknown>) {
  const normalize=(s:string)=>s.normalize("NFC").replace(/\{\{name\}\}\s*님은\s*/g,"").replace(/[^\p{L}\p{N}]/gu,"");
  const free=preview.parse(value).paragraphs.flatMap(s=>s.split(/[.!?。！？]+/)).map(normalize).filter(Boolean);
  return Object.entries(detail).some(([key,v])=>key!=="title" && [v].flat().some(line=>
    typeof line==="string" && free.some(sentence=>normalize(line).includes(sentence))));
}

export function matchesPreview(value:unknown, detail:Record<string,unknown>) {
  const first=preview.parse(value);
  return detail.title===first.title && typeof detail.overview==="string"
    && detail.overview.split("\n\n").length===2 && !repeatsFree(first,detail);
}

const company = /회사|업무|직장|직원|출근|퇴근|야근|동료|(?<![가-힣])상사|(?<![가-힣])회의|직급|팀장|부서(?!지|져)|보고서|거래처|입사|이직|인사평가|승진|사무실|연봉|급여|근무|직무|직책|프로젝트|직속|상급자|사내|사원|발주|고객사/;
const studies = /학업|시험(?!하|해|삼)|(?<![가-힣])과제|수업|학교|진학|학기|학점|공부|교재|복습|전공/;
const directive = /(?:세요|십시오|합시다|해야 해요|해야 합니다|해 봐요|해봐요)[.!?]?(?:\s|$)/;
export function easyCount(fields:Record<string,unknown>){
  return JSON.stringify(fields).match(/쉬워요/g)?.length ?? 0;
}
export function scopeIssues(fields:Record<string,string|string[]>, student:boolean) {
  const issues:string[]=[];
  for(const [key,value] of Object.entries(fields)){
    const text=Array.isArray(value)?value.join(" "):value;
    const clean=key==="overview"?text.replace(/^\{\{name\}\} 님은 /,""):text;
    if (sampleAddress(clean) || /\{|\}|유료|볼게요\s*\?|책상|메모|산책|물건.{0,10}꺼내|서랍|옷장|방 청소/.test(clean))
      issues.push(key+" 이름 변수, 서비스 안내, 사소한 장면을 빼기");
    if (/물기운|불기운|흙기운|금기운|나무기운|수기운|화기운/.test(text)) issues.push(key+" 오행 대신 운의 뜻만 설명");
    if ((student || !["career","paragraphs","hashtags"].includes(key)) && company.test(text)) issues.push(key+" 회사 표현 삭제");
    if (!["career","paragraphs","hashtags"].includes(key) && studies.test(text)) issues.push(key+" 학업 표현 삭제");
    if(key==="overview" && !/마음|사람|사이|관계|감정|친구|가족|생활|일상|기분|여유|연인|약속|휴식|혼자|가까운/.test(text))
      issues.push("종합운에 관계와 마음, 일상 풀이 필요");
    if(!["title","hashtags","paragraphs"].includes(key) && directive.test(text.replace(/\*\*[^*]+\*\*/g,"")))
      issues.push(key+" action 외의 권유는 운세 풀이로 바꾸기");
  }
  return issues;
}

type Draft = ReturnType<typeof formats.preview.$parseRaw>;
// Preserve the trait, conclusion, cause, caution and closing question. Only examples can drop.
export function fitPreview(d:Pick<Draft,"trait"|"conclusion"|"reason"|"scene"|"tension"|"detail"|"question">,extra=0) {
  const options=[[d.scene,d.detail],[d.scene,""],["",d.detail],["",""]].map(([scene,detail])=>
    [[d.conclusion,d.trait,d.reason].join(" "),[scene,d.tension,detail,d.question].filter(Boolean).join(" ")]);
  const length=(ps:string[])=>[...ps.join("\n\n")].length;
  return options.filter(ps=>length(ps)+extra<=250).sort((a,b)=>length(b)-length(a))[0] ?? options[3];
}

type Stage = keyof typeof formats;
type Progress = (detail: Partial<Detail>) => void;
const clientForReading = () => new OpenAI({ timeout: 90000, maxRetries: 0 });

async function requestPart(client: OpenAI, kind: Stage, data: object, prior: Record<string, unknown> = {}, budget = {left:1}, pending?: Promise<Record<string,unknown>>) {
  const context=data as {career?:string;plan?:{title:string};nameExtra?:number};
  const student=context.career==="학생이에요";
  const promptData={...data} as Record<string,unknown>;
  delete promptData.nameExtra;
  if(kind!=="life" && kind!=="preview") delete promptData.career;
  if(kind!=="plan" && context.plan) {
    // The annual plan already carries the chart judgment. Do not reinterpret raw pillars.
    for(const key of ["pillars","periodLinks","relations","hiddenStems","tenGods","elements","dayMaster","strength","currentDaeun"]) delete promptData[key];
  }
  if(kind==="plan") delete promptData.love;
  if(kind!=="plan" && kind!=="preview"){
    const free=preview.parse(promptData.preview);
    // Only the canonical conclusion, title and final question are needed to continue.
    promptData.preview={title:free.title,question:free.paragraphs[1].split(/(?<=[.!?])\s+/u).at(-1)};
  }
  const instructions = kind === "plan" ? planInstructions : kind === "preview" ? previewInstructions :
    [paidInstructions, paidStages[kind], "basis는 이 부분의 핵심 근거와 제약만 항목마다 한 줄로 압축한다."].join("\n");
  const timeout = kind === "preview" || kind === "plan" ? 90000 : 59000;
  let limit = kind === "plan" ? 11000 : kind === "preview" ? 4600 : 4900;
  let expanded = false;
  let revision: { draft: object; violations: string[] } | undefined;
  for (;;) {
    const response = await client.responses.create({
      model: "gpt-5.4",
      reasoning: { effort: "medium" }, store: false, instructions,
      input: JSON.stringify({ ...promptData, revision }),
      text: { format: formats[kind] }, max_output_tokens: limit,
    }, { timeout, signal: AbortSignal.timeout(timeout + 500) });
    if (response.status === "incomplete" && response.incomplete_details?.reason === "max_output_tokens" && !expanded) {
      limit += 2200;
      expanded = true;
      continue;
    }
    if (response.status !== "completed") throw Error("Incomplete reading");
    const { basis: evidence, ...result } = formats[kind].$parseRaw(response.output_text.replace(/\\u000[bBcC]|\\f/g," "));
    if (evidence.some(s => !s.trim())) throw Error("Empty basis");
    if (kind === "plan" && "titles" in result) {
      const {titles,...judgment}=result;
      const title=titles.find(t=>[...t].length>=15 && [...t].length<=40 &&
        !publicIssues({title:t}).length && !scopeIssues({title:t},false).length && !copiedExamples(t).length);
      if(!title){
        if(!budget.left--) throw Error("Invalid annual title");
        revision={draft:result,violations:["제목 세 개를 15~40자로 구체적으로 다시 작성"]};
        continue;
      }
      return {result:{...judgment,title},basis:evidence};
    }
    const output="trait" in result ? {title:context.plan?.title,hashtags:result.hashtags,
      paragraphs:fitPreview(result,context.nameExtra)} : result;

    const visible = Object.fromEntries(Object.entries(output).filter(([key])=>key!=="anchor").map(([key,v]) => {
      if (key==="overview" || key==="opportunities") {
        const part=twoParagraphs.parse(v);
        return [key,part.opening+"\n\n"+part.reason];
      }
      if (v && typeof v === "object" && !Array.isArray(v)) {
        const t = topic.parse(v);
        return [key, [t.heading, t.change+" **"+t.action+"**", t.reason+" "+t.takeaway].join("\n\n")];
      }
      return [key,v];
    })) as Record<string,string|string[]>;
    const preceding = pending ? await pending : prior;
    const violations = await auditReading(visible, preceding);
    const source=data as {year?:number;preview?:unknown};
    const required=[...publicIssues(visible,source.year),...scopeIssues(visible,student)];
    if(kind!=="preview" && easyCount({...preceding,...visible})>5)
      required.push("이번 묶음의 쉬워요를 모두 자연스러운 서술로 변경");
    if(kind==="preview" && ([...(visible.paragraphs as string[]).join("\n\n")].length+(context.nameExtra??0)>250))
      required.push("예시를 제외한 다섯 문장 각각 30자로 줄이기");
    if (kind==="preview") {
      try { coreConclusion(visible); } catch { required.push("첫 문단 첫 번째에 핵심 결론을 온전한 한 문장으로 쓰기"); }
    }
    if (kind==="year" && (!("anchor" in result) || result.anchor!==coreConclusion(source.preview)))
      required.push("내부 anchor만 입력 conclusion과 정확히 일치시킨다");
    if (kind!=="preview" && repeatsFree(source.preview,visible))
      required.push("무료 문장 복사 없이 같은 결론의 이유를 새로 풀어 쓴다");
    violations.push(...required);
    const start = kind === "year" ? visible.overview : null;
    if (typeof start === "string" && !/^\{\{name\}\} 님은 [^.!?]+분이에요[.!]/.test(start))
      violations.push("성향부터 시작: {{name}} 님은 …한 분이에요.");
    // Existing format and safety constraints still apply after a style revision.
    try {
      if (kind === "preview") parsePreview(output);
      else validateVoice(Object.values(visible).flat());
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("Invalid preview ")) {
        violations.push(error.message);
        console.warn("yearly.format",kind,revision ? "rewrite":"first",error.message);
      } else {
        if (!budget.left) throw error;
        violations.push("등급·빈 문장·예시 복사 확인");
      }
    }
    if (violations.length && budget.left > 0) {
      budget.left--;
      revision = { draft: result, violations };
      continue;
    }
    if (required.length) { console.warn("yearly.rejected",kind,required); throw Error("Invalid yearly content"); }
    if (violations.length) console.warn("yearly.style.remaining", kind, violations);
    return { result:visible, basis: evidence };
  }
}

export async function generateReading(kind: "paid" | "preview", data: object, publish?: Progress) {
  const client = clientForReading();
  if (kind === "preview") return requestPart(client, kind, data);
  const free=preview.parse((data as {preview:unknown}).preview);
  data={...data,conclusion:coreConclusion(free)};
  const result: Record<string, unknown> = {title:free.title};
  const evidence: string[] = [];
  const budget = {left:1};
  const first = await requestPart(client,"year",{...data,previous:{result:{},basis:[]}},result,budget);
  Object.assign(result,first.result);
  evidence.push(...first.basis);
  publish?.({...result});
  // Both continuations use the same plan and opening. Audit months last, in display order.
  const previous = {result:{...result},basis:[...evidence]};
  const life = requestPart(client,"life",{...data,previous},previous.result,budget)
    .then(part=>{
      Object.assign(result,part.result);
      evidence.push(...part.basis);
      publish?.({...result});
      return {...result};
    });
  const calendar = requestPart(client,"calendar",{...data,previous},previous.result,budget,life);
  const [topics,months] = await Promise.allSettled([life,calendar]);
  if (topics.status==="rejected") throw topics.reason;
  if (months.status==="rejected") throw months.reason;
  Object.assign(result,months.value.result);
  evidence.push(...months.value.basis);
  const final=parsePaid(result);
  if (!matchesPreview(free,final)) throw Error("Yearly conclusion changed");
  return { result: final, basis: evidence };
}

export function yearlyReader(userId: string, year: number, situation: Situation,
  profile: Parameters<typeof readingSource>[0]) {
  const { input, paidPeriods, profileKey } = readingSource(profile, year, situation);
  const { love, career, ...chart } = input;
  const greeting = (profile.name?.trim() || "").replace(/[{}*\r\n]/g,"");
  function personalize(text:string) {
    return text.replace(/\{\{name\}\}\s*님은\s*/g,()=>greeting ? greeting+" 님은 " : "").replace(/\{\{name\}\}\s*님[,，]?\s*/g,()=>greeting ? greeting+" 님, " : "");
  }
  const forDisplay = (detail:Partial<Detail>) => detail.overview
    ? {...detail,overview:personalize(detail.overview)} : detail;
  const nameExtra=Math.max(0,[...greeting].length-8);
  const key = { userId, year, ...situation, profileKey: "v8:" + profileKey };
  const readPlan = () => savedReading(key, "plan", value => plan.parse(value), async () => {
    const part = await requestPart(clientForReading(), "plan", chart);
    return { result: plan.parse({ ...part.result, basis: part.basis }), basis: part.basis };
  });
  const readPreview = async () => {
    const fixed = await readPlan();
    return savedReading(key, "preview", value=>parsePreview(value,true), async () => {
      const part = await generateReading("preview", { ...chart, love, career, nameExtra, plan: fixed });
      const clean=parsePreview(part.result,true);
      parsePreview({...clean,paragraphs:clean.paragraphs.map(personalize)},true);
      return {result:clean,basis:part.basis};
    });
  };
  return {
    readPreview: async () => {
      const p = await readPreview();
      return parsePreview({...p, paragraphs:p.paragraphs.map(personalize)},true);
    },
    readPaid: async (publish?: Progress) => {
      const storedPreview = await readPreview();
      const stored = await savedReading(key, "paid", parsePaid, async () => {
        const part = await generateReading("paid", {
          ...input, plan: await readPlan(), ...paidPeriods(), preview: storedPreview,
        }, part=>publish?.(forDisplay(part)));
        return { result: parsePaid(part.result), basis: part.basis };
      });
      if (!matchesPreview(storedPreview,stored)) throw Error("Cached conclusion changed");
      return {...stored,overview:personalize(stored.overview ?? "")};
    },
  };
}
