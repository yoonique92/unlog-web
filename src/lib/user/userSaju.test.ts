import { afterEach, describe, expect, it } from "vitest";
import { getSaju } from "../saju";
import { clearSavedUser, readSavedUser, SAVED_USER_KEY, SAVED_USER_KEYS, saveUser } from "./savedUser";
import { getUserSaju } from "./userSaju";
import type { UnlogUser } from "./user";

const user: UnlogUser = {
  name: "가나",
  birthDate: "1995-09-18",
  birthHour: 0,
  birthMinute: 0,
  calendarType: "solar",
  gender: "male",
};

afterEach(() => localStorage.clear());

describe("저장된 회원 정보", () => {
  it("저장한 값을 그대로 읽고, 지우면 관련 값이 모두 사라진다", () => {
    saveUser(user);
    expect(readSavedUser()).toEqual(user);

    clearSavedUser();
    expect(SAVED_USER_KEYS.map((key) => localStorage.getItem(key))).toEqual([null, null, null]);
  });

  it("값이 없거나 깨졌으면 비회원으로 본다", () => {
    expect(readSavedUser()).toBeNull();
    localStorage.setItem(SAVED_USER_KEY, "{깨진 값");
    expect(readSavedUser()).toBeNull();
  });
});

describe("회원 정보로 사주 계산", () => {
  it("0시 0분도 입력한 시간으로 계산한다", () => {
    expect(getUserSaju(user)?.pillars).toEqual(
      getSaju("1995-09-18", "0", "0", "solar", "male").pillars,
    );
  });

  it("필요한 값이 하나라도 없으면 계산하지 않는다", () => {
    expect(getUserSaju(null)).toBeNull();
    for (const key of ["birthDate", "birthHour", "birthMinute", "calendarType", "gender"]) {
      expect(getUserSaju({ ...user, [key]: undefined })).toBeNull();
    }
  });
});
