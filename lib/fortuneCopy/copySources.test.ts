// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { expect, it } from "vitest";
import { reviewReading } from "./readingQuality";

// 프롬프트는 금지 예시를 담고 있고, 검사기는 스스로를 검사하지 않는다.
const SKIPPED = /\.test\.tsx?$|\/prompts\/|\/fortuneCopy\/|interpretationTone/;

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(file);
    return /\.tsx?$/.test(file) && !SKIPPED.test(file) ? [file] : [];
  });
}

function koreanCopy(file: string) {
  const source = ts.createSourceFile(
    file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true,
    file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const found: { text: string; line: number }[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isStringLiteralLike(node) || ts.isJsxText(node)) {
      const text = ts.isJsxText(node) ? node.text.replace(/\s+/g, " ").trim() : node.text;
      if (/[가-힣] ?[가-힣].*[.!?]$/u.test(text)) {
        found.push({ text, line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1 });
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

it("코드에 적힌 모든 안내·풀이 문장이 어색한 표현 검사를 통과한다", () => {
  const root = process.cwd();
  const problems = ["app", "components", "lib"]
    .flatMap((directory) => sourceFiles(path.join(root, directory)))
    .flatMap((file) => koreanCopy(file).flatMap(({ text, line }) =>
      reviewReading([{ label: "문구", text, contentKind: "today_fortune" }])
        .map(({ code, excerpt }) => `${path.relative(root, file)}:${line} ${code} ${excerpt ?? ""} | ${text}`)));
  expect(problems).toEqual([]);
});
