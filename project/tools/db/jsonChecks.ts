import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { isRecord } from "../../../src/lib/isRecord.ts";
import { UUID_PATTERN } from "../../../src/lib/uuid.ts";

type JsonValue = boolean | number | string | null | JsonValue[] | JsonObject;
type JsonObject = { [key: string]: JsonValue };

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export const ALLOWED_PROVIDERS = new Set(["kakao", "naver", "google"]);
export const ALLOWED_CALENDAR_TYPES = new Set(["solar", "lunar"]);
export const ALLOWED_GENDERS = new Set(["male", "female"]);

export function isObject(value: JsonValue | undefined): value is JsonObject {
  return isRecord(value);
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

export function isTimestamp(value: unknown): value is string {
  return isNonEmptyString(value) && Number.isFinite(Date.parse(value));
}

export function isDate(value: unknown): value is string {
  const match = typeof value === "string" ? DATE_PATTERN.exec(value) : null;
  if (!match) return false;

  const [year, month, day] = match.slice(1).map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function isIntegerInRange(
  value: unknown,
  minimum: number,
  maximum: number,
): value is number {
  return Number.isInteger(value) && (value as number) >= minimum && (value as number) <= maximum;
}

export function addReason(reasons: string[], condition: boolean, reason: string) {
  if (condition) reasons.push(reason);
}

export function countStatuses(statuses: Array<"migrated_candidate" | "needs_review">) {
  const counts = { migrated_candidate: 0, needs_review: 0 };
  for (const status of statuses) counts[status] += 1;
  return counts;
}

export function sha256(value: string | Buffer) {
  return createHash("sha256").update(value).digest("hex");
}

export async function readJsonArray<T>(fileName: string): Promise<T[]> {
  const parsed: unknown = JSON.parse(
    await readFile(path.join(process.cwd(), "data", fileName), "utf8"),
  );
  if (!Array.isArray(parsed)) throw new Error(`${fileName}: root value is not an array`);
  return parsed as T[];
}
