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
const topic = z.strictObject({ heading:field, change:field, action:field, reason:field, takeaway:field });
const paid = z.strictObject({
  overview: z.string(), title: field, health: z.string(), money: z.string(),
  career: z.string(), love: z.string(), relationships: z.string(),
  opportunities: optionalSection, months: z.array(optionalSection).length(12),
});
const basis = z.array(z.string()).min(1);
const plan = z.strictObject({
  theme: z.string().min(1), strength: z.string().min(1), burden: z.string().min(1), basis,
});
const twoParagraphs = z.strictObject({opening:field,reason:field});
const formats = {
  plan: zodTextFormat(plan, "yearly_plan"),
  preview: zodTextFormat(preview.extend({ basis }), "yearly_preview"),
  year: zodTextFormat(z.strictObject({ overview:twoParagraphs, anchor:field, money:topic, health:topic, basis }), "yearly_year"),
  life: zodTextFormat(z.strictObject({ career:topic, love:topic, relationships:topic, opportunities:twoParagraphs, basis }), "yearly_life"),
  calendar: zodTextFormat(z.strictObject({months:z.array(field).length(12),basis}), "yearly_calendar"),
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
  const length = [...paragraphs.join("\n\n")].length;
  validateVoice([title, ...hashtags, ...paragraphs]);
  const errors: string[] = [];
  const n = [...title].length;
  if (n < 25 || n > 40) errors.push(`제목 ${n}자 → 25~40자`);
  if (length < 180 || length > 250) errors.push(`본문 ${length}자 → 180~250자 (두 문단 사이 두 글자 포함)`);
  if ([title,...paragraphs].some(p => /[\r\n]/.test(p) || p.trim() !== p)) errors.push("각 필드 내부 줄바꿈, 앞뒤 공백 제거");
  if (!paragraphs[1].endsWith("?")) errors.push("둘째 문단 마지막은 물음표");
  if (new Set(hashtags).size !== 3 || hashtags.some(tag=>!/^#[^#\s]+$/.test(tag))) errors.push("서로 다른 #태그 세 개, 공백 없이");
  if (!stored && errors.length) throw Error("Invalid preview " + errors.join(", "));
  return result;
}
function parsePaid(value: unknown) {
  const result = paid.parse(value);
  const { months, ...sections } = result;
  validateVoice([...Object.values(sections), ...months]);
  return result;
}

export function coreConclusion(value:unknown) {
  const {paragraphs}=preview.parse(value);
  const core=paragraphs[0].split(/(?<=[.!?])\s+/u)[1]?.trim();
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

type Stage = keyof typeof formats;
type Progress = (detail: Partial<Detail>) => void;
const clientForReading = () => new OpenAI({ timeout: 90000, maxRetries: 0 });

async function requestPart(client: OpenAI, kind: Stage, data: object, prior: Record<string, unknown> = {}, budget = {left:1}, pending?: Promise<Record<string,unknown>>) {
  const instructions = kind === "plan" ? planInstructions : kind === "preview" ? previewInstructions :
    [paidInstructions, paidStages[kind], "basis는 이 부분의 핵심 근거와 제약만 항목마다 한 줄로 압축한다."].join("\n");
  const timeout = kind === "preview" || kind === "plan" ? 90000 : 59000;
  let limit = kind === "preview" ? 4600 : 4900;
  let expanded = false;
  let revision: { draft: object; violations: string[] } | undefined;
  for (;;) {
    const response = await client.responses.create({
      model: process.env.OPENAI_YEARLY_MODEL || "gpt-5.4",
      reasoning: { effort: "medium" }, store: false, instructions,
      input: JSON.stringify({ ...data, revision }),
      text: { format: formats[kind] }, max_output_tokens: limit,
    }, { timeout, signal: AbortSignal.timeout(timeout + 500) });
    if (response.status === "incomplete" && response.incomplete_details?.reason === "max_output_tokens" && !expanded) {
      limit += 2200;
      expanded = true;
      continue;
    }
    if (response.status !== "completed") throw Error("Incomplete reading");
    const { basis: evidence, ...result } = formats[kind].$parseRaw(response.output_text);
    if (evidence.some(s => !s.trim())) throw Error("Empty basis");
    if (kind === "plan") return { result, basis: evidence };

    const visible = Object.fromEntries(Object.entries(result).filter(([key])=>key!=="anchor").map(([key,v]) => {
      if (key==="overview" || key==="opportunities") {
        const part=twoParagraphs.parse(v);
        return [key,part.opening+"\n\n"+part.reason];
      }
      if (v && typeof v === "object" && !Array.isArray(v)) {
        const t = topic.parse(v);
        return [key, [t.heading, t.change+" **"+t.action+"**", t.reason+" **"+t.takeaway+"**"].join("\n\n")];
      }
      return [key,v];
    })) as Record<string,string|string[]>;
    const violations = await auditReading(visible, pending ? await pending : prior);
    const source=data as {year?:number;preview?:unknown};
    const required=publicIssues(visible,source.year);
    if (kind==="preview") {
      try { coreConclusion(visible); } catch { required.push("첫 문단 두 번째에 핵심 결론을 온전한 한 문장으로 쓰기"); }
    }
    if (kind==="year" && (!("anchor" in result) || result.anchor!==coreConclusion(source.preview)))
      required.push("내부 anchor만 입력 conclusion과 정확히 일치시킨다");
    if (kind!=="preview" && repeatsFree(source.preview,visible))
      required.push("무료 문장 복사 없이 같은 결론의 이유를 새로 풀어 쓴다");
    violations.push(...required);
    const start = kind === "preview" ? visible.paragraphs[0] : kind === "year" ? visible.overview : null;
    if (typeof start === "string" && !/^\{\{name\}\} 님은 [^.!?]+분이에요[.!]/.test(start))
      violations.push("성향부터 시작: {{name}} 님은 …한 분이에요.");
    // Existing format and safety constraints still apply after a style revision.
    try {
      if (kind === "preview") parsePreview(result);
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
  const key = { userId, year, ...situation, profileKey: "v6:" + profileKey };
  const readPlan = () => savedReading(key, "plan", value => plan.parse(value), async () => {
    const part = await requestPart(clientForReading(), "plan", chart);
    return { result: plan.parse({ ...part.result, basis: part.basis }), basis: part.basis };
  });
  const readPreview = async () => {
    const fixed = await readPlan();
    return savedReading(key, "preview", value=>parsePreview(value,true), async () => {
      const part = await generateReading("preview", { ...chart, love, career, plan: fixed });
      return { result: parsePreview(part.result,true), basis: part.basis };
    });
  };
  return {
    readPreview: async () => {
      const p = await readPreview();
      return {...p, paragraphs:p.paragraphs.map(personalize)};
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
