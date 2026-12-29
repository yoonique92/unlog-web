export const AUTH_PROVIDERS = ["kakao", "naver", "google"] as const;

export type LoginProvider = (typeof AUTH_PROVIDERS)[number];

export const PROVIDER_NAMES: Record<LoginProvider, string> = {
  kakao: "카카오",
  naver: "네이버",
  google: "Google",
};

export function isLoginProvider(value: unknown): value is LoginProvider {
  return AUTH_PROVIDERS.includes(value as LoginProvider);
}

const LOGIN_ERROR_MESSAGES = {
  cancelled: "로그인을 취소했어요. 다시 시도해 주세요.",
  expired: "시간이 지나 로그인이 끊겼어요. 다시 시도해 주세요.",
  unavailable: "지금은 이 방법으로 로그인할 수 없어요. 다른 방법을 골라 주세요.",
  failed: "로그인하지 못했어요. 잠시 후 다시 시도해 주세요.",
} as const;

const LINK_ERROR_MESSAGES = {
  cancelled: "연결을 취소했어요.",
  expired: "시간이 지나 연결이 끊겼어요. 다시 시도해 주세요.",
  unavailable: "지금은 이 방법을 연결할 수 없어요.",
  failed: "연결하지 못했어요. 잠시 후 다시 시도해 주세요.",
  taken: "이미 다른 운로그 회원이 쓰는 계정이라 연결할 수 없어요.",
  occupied: "같은 방법의 다른 계정이 이미 연결되어 있어요.",
} as const;

export type LoginErrorCode = keyof typeof LOGIN_ERROR_MESSAGES;
export type LinkErrorCode = keyof typeof LINK_ERROR_MESSAGES;

function pick<T extends Record<string, string>>(messages: T, code: string) {
  return Object.hasOwn(messages, code) ? messages[code] : messages.failed;
}

export function getLoginErrorMessage(code: string) {
  return pick(LOGIN_ERROR_MESSAGES, code);
}

export function getLinkErrorMessage(code: string) {
  return pick(LINK_ERROR_MESSAGES, code);
}
