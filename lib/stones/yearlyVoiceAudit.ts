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

const gods = /(?<![가-힣])(?:비견|겁재|식신|상관(?!없|하)|편재|정재|편관|정관|편인|정인)(?!데|지|듯)/g;
const jargon = /(?<![가-힣])(?:사주|원국|세운|대운|월운|일간|일지|월지|연지|시지|육합|삼합|반합|정미년|병오년|십성|재성|관성|인성|식상|비겁|천간|지지|간지|신강|신약)/g;
const signs = "甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥";
const sounds = "갑을병정무기경신임계자축인묘진사오미신유술해";
const ganji = new RegExp("(?<![가-힣])(?:" + Array.from({length:60},(_,i)=>
  sounds[i%10]+sounds[10+i%12]).join("|") + ")(?=[년월일운]|[은는이가의과와에로]|[^가-힣]|$)","g");
const annotated = /([가-힣])\(([甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥])\)/gu;
const plain = (s:string)=>s.replace(annotated," ").replace(gods," ").replace(jargon," ").replace(ganji," ");
function checkTerms(now:Fields,prior:Fields,issues:string[]) {
  const all=lines(now).join(" ");
  const han=(s:string)=>s.match(/\p{Script=Han}/gu)?.length??0;
  if (han(all) && (han(all)+han(lines(prior).join(" "))>1 ||
    han(all.replace(annotated, (full,k,h)=>sounds[signs.indexOf(h)]===k ? "" : full)))) {
    issues.push("한자 간지를 빼고 한글 옆 괄호 한자만 전체 한 번까지");
  }
  for (const [key,value] of Object.entries(now)) {
    const s=Array.isArray(value)?value.join(" "):String(value);
    const terms=s.match(gods)??[];
    if(key==="months" && (terms.length || han(s) || s.match(ganji) || s.match(jargon))) {
      issues.push("월별은 간지와 십성 없이 생활 언어로");
    } else if(terms.length>1) issues.push(key+" 십성은 하나만 남겨 쉽게 설명");
  }
  if(typeof now.title==="string" && /직장|회사|일에선|학업/.test(now.title) && /연애|사랑|연인/.test(now.title))
    issues.push("제목은 한 가지 결론만");
}

export async function auditReading(now: Fields, prior: Fields = {}) {
  const issues: string[] = [];
  const text = lines(now);
  checkTerms(now,prior,issues);
  if (text.some(line=>/사주예요|있답니다|있겠어요|할 여지가 보여요|흐름이 연결돼요|감당할 범위가 따릅니다|결과를 단정하기 어려워요/u.test(line))) issues.push("예시의 자연스러운 종결 표현으로 수정");
  const starts = Array.isArray(now.paragraphs) ? now.paragraphs : [now.overview,now.comparison];
  starts.forEach((s, i) => {
    const first = typeof s === "string" && s.match(/^[^가-힣A-Za-z0-9]*(원래|다만|올해는|지난해가)(?![가-힣])/u);
    if (first) issues.push("도입 " + (i+1) + " " + first[1]);
  });
  for (const word of new Set(text.join("\n").match(guesses))) issues.push("세부 추측 " + word);
  const [before, added] = await counts([lines(prior).map(plain), text.map(plain)]);
  for (const [word,n] of Object.entries(added)) {
    const total = (before[word] ?? 0) + n;
    if (total >= (Array.isArray(now.paragraphs) ? 4 : 5)) issues.push("명사 " + word + " " + total + "회 (앞부분 " + (before[word] ?? 0) + "회)");
  }
  return issues;
}
