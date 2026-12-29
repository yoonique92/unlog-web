import "server-only";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { savedReading } from "../db/repositories/yearlyReadingRepository";
import { previewInstructions, paidInstructions } from "../prompts/yearlyReading";
import { readingSource } from "./yearlyReadingInput";
import { sectionNames, type Situation } from "../yearlyReading";
import { reviewReading, type ReadingField, type ReadingIssue } from "../fortuneCopy/readingQuality";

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
  paid: zodTextFormat(paid.extend({ basis }), "yearly_paid"),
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

type Kind = keyof typeof formats;
type Generated = { result: unknown; basis: string[] };
type Revision = { previous: unknown; issues: string[] };

const revisionInstructions = `

### 다시 쓰기
입력의 revision.previous는 방금 쓴 결과이고, revision.issues는 그 결과에서 찾은 문제입니다.
지적된 문장만 자연스럽게 고치고 나머지 내용, 해석 방향, 형식은 그대로 유지하세요.`;

export async function generateReading(kind: Kind, data: object,
  { revision, timeout = 90000 }: { revision?: Revision; timeout?: number } = {}): Promise<Generated> {
  const client = new OpenAI({ timeout, maxRetries: 0 });
  const instructions = kind === "preview" ? previewInstructions : paidInstructions;
  const response = await client.responses.create({
    model: process.env.OPENAI_YEARLY_MODEL || "gpt-5.4",
    reasoning: { effort: "medium" }, store: false,
    instructions: revision ? instructions + revisionInstructions : instructions,
    input: JSON.stringify(revision ? { ...data, revision } : data),
    text: { format: formats[kind] },
    max_output_tokens: kind === "preview" ? 4000 : 10000,
  });
  if (response.status !== "completed") throw Error("Incomplete reading");
  const { basis: evidence, ...result } = JSON.parse(response.output_text);
  const checked = basis.parse(evidence);
  if (checked.some(s => !s.trim())) throw Error("Empty basis");
  return { result, basis: checked };
}

function previewFields({ title, paragraphs }: z.infer<typeof preview>): ReadingField[] {
  return [
    { label: "제목", text: title, contentKind: "yearly_section" },
    ...paragraphs.map((text, i): ReadingField =>
      ({ label: `${i + 1}번째 문단`, text, contentKind: "yearly_section" })),
  ];
}
function paidFields({ months, ...sections }: z.infer<typeof paid>): ReadingField[] {
  const fields = [
    ...Object.entries(sections).map(([key, text]) =>
      ({ label: sectionNames[key as keyof typeof sectionNames], text })),
    ...months.map((text, i) => ({ label: `${i + 1}월`, text })),
  ];
  return fields.flatMap(({ label, text }): ReadingField[] =>
    text === null ? [] : [{ label, text, contentKind: "yearly_section" }]);
}

function describeIssue({ label, message, excerpt }: ReadingIssue) {
  return excerpt ? `${label}: ${message} (${excerpt})` : `${label}: ${message}`;
}

// 생성 예약은 120초 뒤 풀리고 대기 중인 요청은 90초까지 기다린다.
// 다시 쓰기까지 이 시간 안에 끝내야 결과를 저장하고 함께 쓸 수 있다.
const GENERATION_BUDGET_MS = 85000;
const MIN_REVISION_MS = 20000;

// 형식이 틀리거나 어색한 문장이 있으면 문제를 알려주고 한 번만 다시 쓰게 한다.
// 다시 쓴 결과가 더 나을 때만 바꾸고, 형식이 맞는 결과가 하나도 없으면 오류로 처리한다.
export async function generateReviewedReading<T>(kind: Kind, data: object,
  parse: (value: unknown) => T, fieldsOf: (result: T) => ReadingField[]) {
  const startedAt = Date.now();
  const review = ({ result: raw, basis: evidence }: Generated) => {
    const result = parse(raw);
    return { result, basis: evidence, issues: reviewReading(fieldsOf(result)).map(describeIssue) };
  };

  const first = await generateReading(kind, data);
  let accepted: ReturnType<typeof review> | undefined;
  let formatError: unknown;
  try {
    accepted = review(first);
  } catch (error) {
    formatError = error;
  }

  const remaining = GENERATION_BUDGET_MS - (Date.now() - startedAt);
  if (accepted?.issues.length !== 0 && remaining >= MIN_REVISION_MS) {
    const issues = accepted?.issues
      ?? ["글자 수, 문단 수, 해시태그 형식이나 금지 표현 규칙을 지키지 않았습니다."];
    try {
      const revised = review(await generateReading(kind, data, {
        revision: { previous: first.result, issues }, timeout: remaining,
      }));
      if (!accepted || revised.issues.length < accepted.issues.length) accepted = revised;
    } catch (error) {
      formatError ??= error;
    }
  }

  if (!accepted) throw formatError;
  return { result: accepted.result, basis: accepted.basis };
}

export function yearlyReader(userId: string, year: number, situation: Situation,
  profile: Parameters<typeof readingSource>[0]) {
  const { input, paidPeriods, profileKey } = readingSource(profile, year, situation);
  const key = { userId, year, ...situation, profileKey };
  const readPreview = () => savedReading(key, "preview", parsePreview, () =>
    generateReviewedReading("preview", input, parsePreview, previewFields));
  return {
    readPreview,
    readPaid: () => savedReading(key, "paid", parsePaid, async () => {
      const storedPreview = await readPreview();
      return generateReviewedReading("paid", {
        ...input, ...paidPeriods(), preview: storedPreview,
      }, parsePaid, paidFields);
    }),
  };
}
