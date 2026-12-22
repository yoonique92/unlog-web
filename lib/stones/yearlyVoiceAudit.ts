import "server-only";
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createInterface } from "node:readline";

type Fields = Record<string, unknown>;
type Counts = Record<string, number>[];
const analyzer = `
import json, sys
from collections import Counter
from kiwipiepy import Kiwi
k = Kiwi(num_workers=1)
for line in sys.stdin:
    print(json.dumps([Counter(t.form for s in fields for t in k.tokenize(s)
        if t.tag in ("NNG", "NNP")) for fields in json.loads(line)]), flush=True)
`;

// Keep one model warm for adjacent stages. No user text or noun maps are cached.
type Pending = { resolve: (value: Counts) => void; reject: (reason: Error) => void };
let worker: ReturnType<typeof startWorker> | undefined;
function startWorker() {
  const child: ChildProcessWithoutNullStreams = spawn("python3", ["-c", analyzer], {
    env: { NODE_ENV: process.env.NODE_ENV, PATH: process.env.PATH, PYTHONUTF8: "1" },
  });
  const pending: Pending[] = [];
  let timer: NodeJS.Timeout;
  function stop() {
    clearTimeout(timer);
    if (worker?.child === child) worker = undefined;
    for (const item of pending.splice(0)) item.reject(new Error("Yearly noun analyzer unavailable"));
    child.kill();
  }
  function schedule(ms: number) {
    clearTimeout(timer);
    timer = setTimeout(stop, ms);
    timer.unref();
  }
  child.stderr.resume();
  child.once("error", stop);
  child.once("exit", stop);
  child.stdin.on("error", stop);
  const output = createInterface({ input: child.stdout });
  output.on("line", line => {
    try {
      const data = JSON.parse(line);
      if (!Array.isArray(data) || data.length !== 2) throw Error();
      pending.shift()?.resolve(data);
      schedule(pending.length ? 15000 : 60000);
    } catch { stop(); }
  });
  return { child, count(groups: string[][]) {
    return new Promise<Counts>((resolve, reject) => {
      pending.push({resolve, reject});
      if (pending.length === 1) schedule(15000);
      child.stdin.write(JSON.stringify(groups) + "\n");
    });
  }};
}
function counts(groups: string[][]) {
  worker ??= startWorker();
  return worker.count(groups);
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
