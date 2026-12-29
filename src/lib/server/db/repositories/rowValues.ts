// DB 드라이버가 날짜를 문자열이나 Date로 돌려주므로 한 형식으로 맞춘다.
export function toIsoTimestamp(value: string | Date) {
  return new Date(value).toISOString();
}

export function toNullableIsoTimestamp(value: string | Date | null) {
  return value === null ? null : toIsoTimestamp(value);
}

export function toDateString(value: string | Date) {
  return value instanceof Date ? value.toISOString().slice(0, 10) : value.slice(0, 10);
}

type SajuProfileValues = {
  user_id: string;
  birth_date: string | Date;
  birth_hour: number;
  birth_minute: number;
  birth_time_unknown: boolean;
  calendar_type: "solar" | "lunar";
  gender: "male" | "female";
};

export function mapSajuProfile<
  Name extends string | null,
  UpdatedAt extends string | Date | null,
>(row: SajuProfileValues & { profile_name: Name; updated_at: UpdatedAt }) {
  return {
    userId: row.user_id,
    name: row.profile_name,
    birthDate: toDateString(row.birth_date),
    birthHour: row.birth_hour,
    birthMinute: row.birth_minute,
    birthTimeUnknown: row.birth_time_unknown,
    calendarType: row.calendar_type,
    gender: row.gender,
    updatedAt: toNullableIsoTimestamp(row.updated_at) as UpdatedAt extends null ? null : string,
  };
}
