import "server-only";
import { execFile } from "node:child_process";

type Fields = Record<string, unknown>;
const analyzer = `
import json, sys
from collections import Counter
from kiwipiepy import Kiwi
k = Kiwi(num_workers=1)
print(json.dumps([Counter(t.form for s in fields for t in k.tokenize(s)
    if t.tag in ("NNG", "NNP")) for fields in json.load(sys.stdin)]))
`;

// Text travels over stdin only. Do not pass API keys or DB credentials to Python.
function counts(groups: string[][]): Promise<Record<string,number>[]> {
  return new Promise((resolve, reject) => {
    const child = execFile("python3", ["-c", analyzer], {
      timeout: 15000, env: { NODE_ENV: process.env.NODE_ENV, PATH: process.env.PATH, PYTHONUTF8: "1" },
    }, (error, output) => {
      if (error) return reject(new Error("Yearly noun analyzer unavailable"));
      try { resolve(JSON.parse(output)); } catch { reject(new Error("Invalid noun analysis")); }
    });
    child.stdin?.on("error", reject);
    child.stdin?.end(JSON.stringify(groups));
  });
}
const lines = (fields: Fields) => Object.values(fields).flat().filter((s): s is string => typeof s === "string");
const guesses = /초등학교|중학교|고등학교|대학교|대학원|전문대|대학생|고등학생|중학생|교수|지도교사|담임|학과|학점|새내기|팀장|부장|과장님|대리님|차장|사원|직급|인턴|승진|영업직|광고주|거래처|매출 목표|보고서|기획안|시안|견적서|고객 응대|코딩|마케팅|디자인 업무|논문|수강 신청/gu;

export async function auditReading(now: Fields, prior: Fields = {}) {
  const issues: string[] = [];
  const text = lines(now);
  const starts = Array.isArray(now.paragraphs) ? now.paragraphs : [now.overview,now.comparison];
  starts.forEach((s, i) => {
    const first = typeof s === "string" && s.match(/^[^가-힣A-Za-z0-9]*(원래|다만|올해는|지난해가)(?![가-힣])/u);
    if (first) issues.push("도입 " + (i+1) + " " + first[1]);
  });
  for (const word of new Set(text.join("\n").match(guesses))) issues.push("세부 추측 " + word);
  const [before, added] = await counts([lines(prior), text]);
  for (const [word,n] of Object.entries(added)) {
    const total = (before[word] ?? 0) + n;
    if (total >= 4) issues.push("명사 " + word + " " + total + "회 (앞부분 " + (before[word] ?? 0) + "회)");
  }
  return issues;
}
