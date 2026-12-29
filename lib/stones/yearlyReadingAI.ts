import "server-only";
import { savedReading } from "../server/db/repositories/yearlyReadingRepository";
import { previewInstructions, paidInstructions } from "../server/prompts/yearlyReading";
import { readingSource } from "./yearlyReadingInput";
import { sectionNames, type Situation } from "../yearly/yearlyReading";
import { reviewReading, type ReadingField, type ReadingIssue } from "../fortuneCopy/readingQuality";

type PreviewReading = { title: string; hashtags: string[]; paragraphs: string[] };
type PaidReading = Record<typeof paidSections[number], string | null>
  & { overview: string; months: (string | null)[] };

const paidSections = ["comparison", "money", "career", "love", "relationships", "opportunities"] as const;

// OpenAI에 보내는 형식이자 받은 결과를 검사하는 기준이다.
const text = { type: "string" } as const;
const optionalText = { type: ["string", "null"] } as const;
const list = (items: typeof text | typeof optionalText, length: number) =>
  ({ type: "array", items, minItems: length, maxItems: length }) as const;
type Shape = typeof text | typeof optionalText | ReturnType<typeof list>;

const shapes = {
  preview: { title: text, hashtags: list(text, 3), paragraphs: list(text, 2) },
  paid: {
    overview: text,
    ...Object.fromEntries(paidSections.map(name => [name, optionalText])),
    months: list(optionalText, 12),
  },
} satisfies Record<string, Record<string, Shape>>;

function responseFormat(kind: Kind) {
  const properties = { ...shapes[kind], basis: { type: "array", items: text, minItems: 1 } };
  return {
    type: "json_schema", name: `yearly_${kind}`, strict: true,
    schema: { type: "object", properties, required: Object.keys(properties), additionalProperties: false },
  };
}

function matches(shape: Shape, value: unknown): boolean {
  if (shape.type === "array") {
    return Array.isArray(value) && value.length === shape.minItems
      && value.every(item => matches(shape.items, item));
  }
  return typeof value === "string" || value === null && Array.isArray(shape.type);
}

function checkShape<T>(kind: Kind, value: unknown): T {
  const shape: Record<string, Shape> = shapes[kind];
  const isValid = typeof value === "object" && value !== null
    && Object.keys(value).length === Object.keys(shape).length
    && Object.entries(shape).every(([name, item]) => matches(item, (value as Record<string, unknown>)[name]));
  if (!isValid) throw Error("Invalid reading shape");
  return value as T;
}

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
  const result = checkShape<PreviewReading>("preview", value);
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
  const result = checkShape<PaidReading>("paid", value);
  const { months, ...sections } = result;
  validateVoice([...Object.values(sections), ...months]);
  return result;
}

type Kind = keyof typeof shapes;
type Generated = { result: unknown; basis: string[] };
type ResponseBody = {
  status?: string;
  output?: { content?: { type: string; text?: string }[] }[];
};
type Revision = { previous: unknown; issues: string[] };

const revisionInstructions = `

### 다시 쓰기
입력의 revision.previous는 방금 쓴 결과이고, revision.issues는 그 결과에서 찾은 문제입니다.
지적된 문장만 자연스럽게 고치고 나머지 내용, 해석 방향, 형식은 그대로 유지하세요.`;

export async function generateReading(kind: Kind, data: object,
  { revision, timeout = 90000 }: { revision?: Revision; timeout?: number } = {}): Promise<Generated> {
  const instructions = kind === "preview" ? previewInstructions : paidInstructions;
  const paidModel = process.env.OPENAI_YEARLY_MODEL || "gpt-5.4";
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(timeout),
    body: JSON.stringify({
      // 무료 미리보기만 더 저렴한 모델로 바꿀 수 있다.
      model: kind === "preview" ? process.env.OPENAI_PREVIEW_MODEL || paidModel : paidModel,
      reasoning: { effort: "medium" }, store: false,
      instructions: revision ? instructions + revisionInstructions : instructions,
      input: JSON.stringify(revision ? { ...data, revision } : data),
      text: { format: responseFormat(kind) },
      max_output_tokens: kind === "preview" ? 4000 : 10000,
    }),
  });
  if (!response.ok) throw Error(`Reading request failed (${response.status})`);
  const body = await response.json() as ResponseBody;
  if (body.status !== "completed") throw Error("Incomplete reading");
  const output = (body.output ?? []).flatMap(item => item.content ?? [])
    .map(part => part.type === "output_text" ? part.text ?? "" : "").join("");
  const { basis: checked, ...result } = JSON.parse(output);
  if (!Array.isArray(checked) || !checked.length
    || checked.some(item => typeof item !== "string" || !item.trim())) throw Error("Empty basis");
  return { result, basis: checked };
}

function previewFields({ title, paragraphs }: PreviewReading): ReadingField[] {
  return [
    { label: "제목", text: title, contentKind: "yearly_section" },
    ...paragraphs.map((text, i): ReadingField =>
      ({ label: `${i + 1}번째 문단`, text, contentKind: "yearly_section" })),
  ];
}
function paidFields({ months, ...sections }: PaidReading): ReadingField[] {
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

// 형식이 틀리거나 유료 풀이에 어색한 문장이 있으면 문제를 알려주고 한 번만 다시 쓰게 한다.
// 무료 미리보기는 비용을 아끼려고 형식이 틀렸을 때만 다시 쓴다.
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
  const needsRevision = !accepted || kind === "paid" && accepted.issues.length > 0;
  if (needsRevision && remaining >= MIN_REVISION_MS) {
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
  const readPreview = ({ isFree = true } = {}) => savedReading(key, "preview", parsePreview, () =>
    generateReviewedReading("preview", input, parsePreview, previewFields), isFree);
  return {
    readPreview: () => readPreview(),
    readPaid: () => savedReading(key, "paid", parsePaid, async () => {
      const storedPreview = await readPreview({ isFree: false });
      return generateReviewedReading("paid", {
        ...input, ...paidPeriods(), preview: storedPreview,
      }, parsePaid, paidFields);
    }),
  };
}
