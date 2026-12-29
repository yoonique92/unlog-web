import type { FortuneCopyContentKind } from "./voicePolicy";
import { findDuplicateFortuneSentences, validateFortuneVoice } from "./voiceValidation";

export type ReadingField = {
  readonly label: string;
  readonly text: string;
  readonly contentKind: FortuneCopyContentKind;
};

export type ReadingIssue = {
  readonly label: string;
  readonly code: string;
  readonly message: string;
  readonly excerpt?: string;
};

type AwkwardRule = {
  readonly code: string;
  readonly message: string;
  readonly find: (text: string) => string | undefined;
};

const HANGUL_START = 0xac00;
const FINAL_COUNT = 28;
const FINAL_RIEUL = 8;

// 조사처럼 보이지만 낱말의 일부인 경우
const EUL_WORDS = /(?:마을|가을|노을|모을|고을|너울)$/u;
const EUN_WORDS = /[나지이그부]은$/u;

function finalConsonant(syllable: string) {
  return (syllable.charCodeAt(0) - HANGUL_START) % FINAL_COUNT;
}

function findParticleMismatch(text: string) {
  for (const word of text.match(/[가-힣]{2,}/gu) ?? []) {
    const particle = word.at(-1);
    const hasFinal = finalConsonant(word.at(-2)!) !== 0;
    if (particle === "를" && hasFinal) return word;
    if (particle === "을" && !hasFinal && !EUL_WORDS.test(word)) return word;
    if (particle === "은" && !hasFinal && !EUN_WORDS.test(word)) return word;
    if (word.endsWith("으로") && word.length > 2) {
      const final = finalConsonant(word.at(-3)!);
      if (final === 0 || final === FINAL_RIEUL) return word;
    }
  }
  return undefined;
}

function findRepeatedOpening(text: string) {
  const openings = text
    .split(/(?<=[.!?])\s+/u)
    .map((sentence) => sentence.trim().split(/\s+/u)[0])
    .filter(Boolean);
  return openings.find(
    (opening) => openings.filter((candidate) => candidate === opening).length >= 3,
  );
}

function byPattern(pattern: RegExp) {
  return (text: string) => text.match(pattern)?.[0];
}

const AWKWARD_RULES: readonly AwkwardRule[] = [
  {
    code: "particle_mismatch",
    message: "앞 글자의 받침과 조사가 맞지 않습니다.",
    find: findParticleMismatch,
  },
  {
    code: "double_passive",
    message: "이중 피동을 자연스러운 표현으로 바꿉니다.",
    find: byPattern(/[가-힣]*(?:되어지|되어졌|보여지|보여졌|잊혀지|잊혀졌|쓰여지|쓰여졌|나뉘어지|나뉘어졌)[가-힣]*/u),
  },
  {
    code: "translationese",
    message: "번역투 표현을 평소 말하는 문장으로 바꿉니다.",
    find: byPattern(/(?<!(?:집|곁|옆|안|밖|곳|자리|앞|뒤|속))에 있어서|[가-힣]+(?:함|됨)에 따라|[가-힣]+(?:을|를) 필요로 (?:하|해|합)/u),
  },
  {
    code: "repeated_word",
    message: "같은 낱말이 바로 이어서 반복됩니다.",
    find: byPattern(/(?<![가-힣])([가-힣]{2,}) \1(?![가-힣])/u),
  },
  {
    code: "repeated_opening",
    message: "세 문장 이상이 같은 말로 시작합니다.",
    find: findRepeatedOpening,
  },
  {
    code: "broken_spacing",
    message: "문장 사이 띄어쓰기를 바로잡습니다.",
    find: byPattern(/[가-힣][.!?][가-힣]|[가-힣] {2,}[가-힣]/u),
  },
];

// 문장을 고치지 않고 문제만 찾는다. 수정은 문구를 만든 쪽이 맡는다.
export function reviewReading(fields: readonly ReadingField[]): ReadingIssue[] {
  const issues: ReadingIssue[] = fields.flatMap(({ label, text, contentKind }) => [
    ...validateFortuneVoice(text, { contentKind, checkAbstractLanguage: true })
      .map(({ code, message, excerpt }) => ({ label, code, message, excerpt })),
    ...AWKWARD_RULES.flatMap(({ code, message, find }) => {
      const excerpt = find(text);
      return excerpt ? [{ label, code, message, excerpt }] : [];
    }),
  ]);

  const duplicates = findDuplicateFortuneSentences(fields.map(({ text }) => text));
  return [
    ...issues,
    ...duplicates.map((excerpt) => ({
      label: "전체",
      code: "duplicate_sentence",
      message: "같은 문장이 여러 항목에 반복됩니다.",
      excerpt,
    })),
  ];
}
