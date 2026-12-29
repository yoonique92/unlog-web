"use client";

import { useState } from "react";
import {
  CONSISTENCY_PRESETS,
  checkConsistency,
  type BirthInput,
  type BirthResult,
  type ExpectedPillars,
} from "../../lib/saju/consistency";
import { isValidDate } from "../../lib/saju/birthDate";

const STATUS_LABEL = { pass: "통과", fail: "실패", skip: "건너뜀" } as const;
const fieldClass = "mt-1 block w-full rounded border border-gray-400 bg-white p-2 text-black";

function storageKey(input: BirthInput) {
  return `unlog-consistency:${JSON.stringify(input)}`;
}

function readPrevious(key: string): BirthResult | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") as BirthResult | null;
  } catch {
    return null;
  }
}

function sameInput(left: BirthInput, right: BirthInput) {
  return (Object.keys(left) as (keyof BirthInput)[]).every((key) => left[key] === right[key]);
}

type Report = ReturnType<typeof checkConsistency> & { label: string };

export default function SajuConsistencyTool() {
  const [input, setInput] = useState<BirthInput>(CONSISTENCY_PRESETS[0].input);
  const [reports, setReports] = useState<Report[]>([]);
  const [error, setError] = useState("");

  const change = (patch: Partial<BirthInput>) => setInput((current) => ({ ...current, ...patch }));

  const run = (label: string, target: BirthInput, expected?: ExpectedPillars): Report => {
    const key = storageKey(target);
    const report = checkConsistency(target, { expected, previous: readPrevious(key) });
    // 처음 결과를 기준으로 남겨야 나중에 계산이 바뀌었는지 알 수 있다.
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(report.result));
    return { label, ...report };
  };

  const show = (makeReports: () => Report[]) => {
    try {
      setReports(makeReports());
      setError("");
    } catch (caught) {
      setReports([]);
      setError(caught instanceof Error ? caught.message : "계산하지 못했어요.");
    }
  };

  const runCurrent = () => show(() => {
    if (!isValidDate(input.birthDate)) throw new Error("생년월일을 확인해 주세요.");
    const preset = CONSISTENCY_PRESETS.find((item) => sameInput(item.input, input));
    return [run(preset?.label ?? "직접 입력", input, preset?.expected)];
  });

  const runAll = () => show(() =>
    CONSISTENCY_PRESETS.map((preset) => run(preset.label, preset.input, preset.expected)));

  const checks = reports.flatMap((report) => report.checks);
  const failed = checks.filter(({ status }) => status === "fail").length;
  const passed = checks.filter(({ status }) => status === "pass").length;

  return (
    <main className="min-h-full bg-white p-5 text-[14px] text-black">
      <h1 className="text-xl font-bold">사주 일관성 확인</h1>
      <p className="mt-2">같은 정보로 여러 번 계산해 항상 같은 결과가 나오는지 확인합니다.</p>

      <button type="button" onClick={runAll} className="mt-4 w-full rounded bg-black p-3 font-bold text-white">
        준비된 사례 {CONSISTENCY_PRESETS.length}개 모두 확인
      </button>

      <h2 className="mt-6 font-bold">입력 정보</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        {CONSISTENCY_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => setInput(preset.input)}
            className="rounded border border-gray-400 px-2 py-1"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <form
        className="mt-3 grid grid-cols-2 gap-3"
        onSubmit={(event) => { event.preventDefault(); runCurrent(); }}
      >
        <label>생년월일
          <input className={fieldClass} value={input.birthDate} placeholder="1992-01-14"
            onChange={(event) => change({ birthDate: event.target.value })} />
        </label>
        <label>태어난 시각
          <input className={fieldClass} type="time" required disabled={input.birthTimeUnknown}
            value={`${String(input.birthHour).padStart(2, "0")}:${String(input.birthMinute).padStart(2, "0")}`}
            onChange={(event) => {
              const [birthHour, birthMinute] = event.target.value.split(":").map(Number);
              if (Number.isInteger(birthHour) && Number.isInteger(birthMinute)) change({ birthHour, birthMinute });
            }} />
        </label>
        <label>달력
          <select className={fieldClass} value={input.calendarType}
            onChange={(event) => change({ calendarType: event.target.value as BirthInput["calendarType"] })}>
            <option value="solar">양력</option>
            <option value="lunar">음력</option>
          </select>
        </label>
        <label>성별
          <select className={fieldClass} value={input.gender}
            onChange={(event) => change({ gender: event.target.value as BirthInput["gender"] })}>
            <option value="female">여성</option>
            <option value="male">남성</option>
          </select>
        </label>
        <label className="col-span-2">
          <input type="checkbox" checked={Boolean(input.birthTimeUnknown)}
            onChange={(event) => change({ birthTimeUnknown: event.target.checked })} /> 태어난 시각 모름
        </label>
        <button type="submit" className="col-span-2 rounded border-2 border-black p-3 font-bold">
          이 정보로 확인
        </button>
      </form>

      <div role="status" className="mt-6">
        {error && <p className="font-bold text-red-700">{error}</p>}
        {reports.length > 0 && (
          <p className={`text-lg font-bold ${failed ? "text-red-700" : "text-green-700"}`}>
            {failed ? `실패 ${failed}건이 있어요` : `모두 일관돼요 (통과 ${passed}건)`}
          </p>
        )}
      </div>

      {reports.map((report) => (
        <section key={report.label} className="mt-4 border-t border-gray-300 pt-3">
          <h2 className="font-bold">{report.label}</h2>
          <p className="mt-1">
            네 기둥: {Object.values(report.result.네기둥).filter(Boolean).join(" ")}
          </p>
          <ul className="mt-2 space-y-1">
            {report.checks.map(({ label, status, detail }) => (
              <li key={label}>
                <b className={status === "fail" ? "text-red-700" : ""}>[{STATUS_LABEL[status]}]</b> {label}: {detail}
              </li>
            ))}
          </ul>
          <details className="mt-2">
            <summary>계산 결과 전체</summary>
            <pre className="mt-1 overflow-x-auto bg-gray-100 p-2 text-[11px]">
              {JSON.stringify(report.result, null, 2)}
            </pre>
          </details>
        </section>
      ))}

      <p className="mt-6 border-t border-gray-300 pt-3 text-gray-700">
        AI가 쓰는 신년운세는 호출할 때마다 비용이 들어 여기서 확인하지 않습니다.
        한 번 만들어진 글은 저장되어 같은 정보에는 같은 글이 나옵니다.
      </p>
    </main>
  );
}
