"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  SAVED_ACCOUNT_KEY,
  SAVED_USER_ID_KEY,
  SAVED_USER_KEY,
  saveUser,
} from "../../../lib/user/savedUser";

type Notice = { message: string; label: string; href: string };

export default function SocialLoginCompletePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    async function completeLogin() {
      try {
        const response = await fetch("/api/auth/me", { cache: "no-store" });
        const data = await response.json();
        const user = data?.user;

        if (!response.ok || !user?.id) throw new Error("login not confirmed");

        // 같은 기기를 쓰던 다른 회원의 사주 정보가 이어지지 않게 지운다.
        if (localStorage.getItem(SAVED_USER_ID_KEY) !== user.id) {
          localStorage.removeItem(SAVED_USER_KEY);
        }
        localStorage.setItem(SAVED_USER_ID_KEY, user.id);
        localStorage.setItem(
          SAVED_ACCOUNT_KEY,
          JSON.stringify({ id: user.id, name: user.name, provider: user.provider })
        );
        if (user.sajuProfile) {
          saveUser({ name: user.name, ...user.sajuProfile });
        }

        const nextPath = user.sajuProfile ? "/" : "/onboarding/saju";
        const connectionId = searchParams.get("connectionId");
        if (connectionId) {
          const connected = await fetch("/api/friends/connect-user", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ connectionId }),
          })
            .then((result) => result.ok)
            .catch(() => false);

          if (!connected) {
            setNotice({
              message: "로그인은 됐지만 친구와 연결하지 못했어요.",
              label: "연결 없이 계속하기",
              href: nextPath,
            });
            return;
          }
        }

        router.replace(nextPath);
      } catch (error) {
        console.error("로그인 완료 처리 실패:", error);
        setNotice({
          message: "로그인을 마치지 못했어요.",
          label: "다시 로그인하기",
          href: "/login?error=failed",
        });
      }
    }

    void completeLogin();
  }, [router, searchParams]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F2FF] px-5">
      <div className="rounded-[24px] bg-white px-8 py-10 text-center shadow-[0_10px_30px_rgba(77,60,138,0.08)]">
        <p
          role={notice ? "alert" : "status"}
          className="break-keep text-[15px] font-bold text-[#6048C8]"
        >
          {notice?.message ?? "로그인 중입니다. 잠시만 기다려주세요."}
        </p>
        {notice && (
          <button
            type="button"
            onClick={() => router.replace(notice.href)}
            className="mt-5 w-full rounded-[15px] bg-[#654AE7] px-4 py-[14px] text-[15px] font-extrabold text-white transition active:scale-[0.98]"
          >
            {notice.label}
          </button>
        )}
      </div>
    </main>
  );
}
