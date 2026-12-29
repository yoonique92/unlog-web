import type { UnlogUser } from "./user";

export const SAVED_USER_KEY = "unlog-user";
export const SAVED_USER_ID_KEY = "unlog-user-id";
export const SAVED_ACCOUNT_KEY = "unlog-account";
export const SAVED_USER_KEYS = [SAVED_USER_ID_KEY, SAVED_ACCOUNT_KEY, SAVED_USER_KEY];

// 저장된 값이 없거나 깨졌으면 비회원으로 다룬다.
export function parseSavedUser(saved: string | null | undefined): UnlogUser | null {
  try {
    return JSON.parse(saved ?? "null") as UnlogUser | null;
  } catch {
    return null;
  }
}

export function readSavedUser() {
  return parseSavedUser(localStorage.getItem(SAVED_USER_KEY));
}

export function saveUser(user: UnlogUser) {
  localStorage.setItem(SAVED_USER_KEY, JSON.stringify(user));
}

export function clearSavedUser() {
  SAVED_USER_KEYS.forEach((key) => localStorage.removeItem(key));
}
