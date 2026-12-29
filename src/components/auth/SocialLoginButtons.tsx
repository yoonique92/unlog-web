"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  AUTH_PROVIDERS,
  getLoginErrorMessage,
  type LoginProvider,
} from "../../lib/auth/providers";

const BUTTONS: Record<LoginProvider, { name: string; className: string }> = {
  kakao: { name: "카카오톡으로", className: "bg-[#FEE500] text-[#191919]" },
  naver: { name: "네이버로", className: "mt-3 bg-[#03C75A] text-white" },
  google: {
    name: "Google로",
    className: "mt-3 border border-[#E6E1EC] bg-white text-[#393344]",
  },
};

const PREVIEW_MESSAGE = "미리보기 화면에서는 로그인할 수 없어요.";

// 로그인과 가입 화면이 함께 쓰는 버튼. 실패한 까닭도 여기서 알려준다.
export default function SocialLoginButtons({ action }: { action: string }) {
  const searchParams = useSearchParams();
  const errorCode = searchParams.get("error");
  const connectionId = searchParams.get("connectionId");
  const [message, setMessage] = useState(
    errorCode ? getLoginErrorMessage(errorCode) : ""
  );

  const start = (provider: LoginProvider) => {
    if (process.env.NEXT_PUBLIC_UNLOG_PAGES === "true") {
      setMessage(PREVIEW_MESSAGE);
      return;
    }
    const query = connectionId
      ? `?${new URLSearchParams({ connectionId })}`
      : "";
    // 화면이 아니라 서버 주소로 가서 로그인 사이트로 넘어가므로 라우터를 쓰지 않는다.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/api/auth/${provider}${query}`);
  };

  return (
    <>
      {message && (
        <p
          role="alert"
          className="mb-4 break-keep rounded-[15px] bg-[#FFF1F1] px-4 py-3 text-center text-[13px] font-medium leading-[1.6] text-[#B3404A]"
        >
          {message}
        </p>
      )}
      {AUTH_PROVIDERS.map((provider) => (
        <button
          key={provider}
          type="button"
          onClick={() => start(provider)}
          className={`flex w-full items-center justify-center rounded-[15px] px-4 py-[14px] text-[15px] font-extrabold tracking-[-0.02em] transition active:scale-[0.98] ${BUTTONS[provider].className}`}
        >
          {BUTTONS[provider].name} {action}
        </button>
      ))}
    </>
  );
}
