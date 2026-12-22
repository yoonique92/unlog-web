import "server-only";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { savedReading } from "../db/repositories/yearlyReadingRepository";
import { previewInstructions, paidInstructions, paidStages } from "../prompts/yearlyReading";
import { readingSource } from "./yearlyReadingInput";
import type { Situation } from "../yearlyReading";

const preview = z.strictObject({
  title: z.string(), hashtags: z.array(z.string()).length(3),
  paragraphs: z.array(z.string()).length(2),
});
const optionalSection = z.string().nullable();
const paid = z.strictObject({
  overview: z.string(), comparison: optionalSection, money: optionalSection,
  career: optionalSection, love: optionalSection, relationships: optionalSection,
  opportunities: optionalSection, months: z.array(optionalSection).length(12),
});
const basis = z.array(z.string()).min(1);
const formats = {
  preview: zodTextFormat(preview.extend({ basis }), "yearly_preview"),
  year: zodTextFormat(paid.pick({ overview: true, comparison: true, money: true }).extend({ basis }), "yearly_year"),
  life: zodTextFormat(paid.pick({ career: true, love: true, relationships: true, opportunities: true }).extend({ basis }), "yearly_life"),
  calendar: zodTextFormat(paid.pick({ months: true }).extend({ basis }), "yearly_calendar"),
};

const examples = previewInstructions.split("### ① 입력")[1];
const sampleLines = examples.split(/### [①②③] 출력/).slice(1)
  .map(part => part.split(/### [②③] 입력/)[0]).join("\n").replace(/[*\x60]/g, "").split("\n")
  .filter(s => s.startsWith("#### ") || /^[가-힣0-9]/.test(s) && !s.includes("·"))
  .flatMap(s => s.replace(/^#### /, "").split(/(?<=[.!?])\s+/));
export function copiedExamples(text: string) {
  return sampleLines.filter(s => s.length >= 12 && text.includes(s));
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
    if (!line.trim() || /[\p{Script=Han}]|관인상생|축미충|식신생재|지장간|사주예요|있답니다|있겠어요|할 여지가 보여요|흐름이 연결돼요|감당할 범위가 따릅니다|결과를 단정하기 어려워요|대운|세운이|월운|일간이|식신제살|편관|정관이|원국|신강|신약|십성|\*\*/u.test(line)
      || copiedExamples(line).length) throw Error("Reading voice validation");
  }
}

export function parsePreview(value: unknown) {
  const result = preview.parse(value);
  const { title, hashtags, paragraphs } = result;
  const length = [...paragraphs.join("\n\n")].length;
  validateVoice([title, ...hashtags, ...paragraphs]);
  if ([...title].length < 25 || [...title].length > 40 || length < 180 || length > 250
    || [title,...paragraphs].some(p => /[\r\n]/.test(p) || p.trim() !== p)
    || !paragraphs[1].endsWith("?") || new Set(hashtags).size !== 3
    || hashtags.some(tag => !/^#[^#\s]+$/.test(tag))) throw Error("Invalid preview");
  return result;
}
function parsePaid(value: unknown) {
  const result = paid.parse(value);
  const { months, ...sections } = result;
  validateVoice([...Object.values(sections), ...months]);
  return result;
}

async function requestPart(client: OpenAI, kind: keyof typeof formats, data: object) {
  const free = kind === "preview";
  const response = await client.responses.create({
    model: process.env.OPENAI_YEARLY_MODEL || "gpt-5.4",
    reasoning: { effort: "medium" }, store: false,
    instructions: free ? previewInstructions : [
      paidInstructions, paidStages[kind], "basis는 이 부분의 핵심 근거와 제약만 항목마다 한 줄로 압축한다.",
    ].join("\n"),
    input: JSON.stringify(data),
    text: { format: formats[kind] },
    max_output_tokens: free ? 4000 : 3200,
  }, free ? {} : { timeout: 59000, signal: AbortSignal.timeout(59500) });
  if (response.status !== "completed") throw Error("Incomplete reading");
  const { basis: evidence, ...result } = formats[kind].$parseRaw(response.output_text);
  const checked = basis.parse(evidence);
  if (checked.some(s => !s.trim())) throw Error("Empty basis");
  return { result, basis: checked };
}

export async function generateReading(kind: "paid" | "preview", data: object) {
  const client = new OpenAI({ timeout: 90000, maxRetries: 0 });
  if (kind === "preview") return requestPart(client, kind, data);

  const result: Record<string, unknown> = {};
  const evidence: string[] = [];
  for (const stage of ["year", "life", "calendar"] as const) {
    const part = await requestPart(client, stage, {
      ...data, previous: { result, basis: evidence },
    });
    validateVoice(Object.values(part.result).flat());
    Object.assign(result, part.result);
    evidence.push(...part.basis);
  }
  return { result: parsePaid(result), basis: evidence };
}

export function yearlyReader(userId: string, year: number, situation: Situation,
  profile: Parameters<typeof readingSource>[0]) {
  const { input, paidPeriods, profileKey } = readingSource(profile, year, situation);
  const key = { userId, year, ...situation, profileKey };
  const readPreview = () => savedReading(key, "preview", parsePreview, async () => {
    const generated = await generateReading("preview", input);
    return { result: parsePreview(generated.result), basis: generated.basis };
  });
  return {
    readPreview,
    readPaid: () => savedReading(key, "paid", parsePaid, async () => {
      const storedPreview = await readPreview();
      const generated = await generateReading("paid", {
        ...input, ...paidPeriods(), preview: storedPreview,
      });
      return { result: parsePaid(generated.result), basis: generated.basis };
    }),
  };
}
