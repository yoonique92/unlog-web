"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import SocialLoginButtons from "./SocialLoginButtons";

type SocialLoginScreenProps = {
  title: string;
  description: ReactNode;
  action: string;
  other: { question: string; label: string; href: "/login" | "/signup" };
};

export default function SocialLoginScreen({
  title,
  description,
  action,
  other,
}: SocialLoginScreenProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const connectionId = searchParams.get("connectionId");
  // 초대 연결은 사용자가 버튼을 눌렀을 때만 하고, 실패 안내는 읽을 수 있게 남겨 둔다.
  const canSkip = !connectionId && !searchParams.get("error");

  useEffect(() => {
    if (!canSkip || process.env.NEXT_PUBLIC_UNLOG_PAGES === "true") return;

    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((response) => {
        if (active && response.ok) router.replace("/auth/complete");
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [canSkip, router]);

  return (
    <main className="flex min-h-full items-center justify-center bg-[#F5F2FF] px-5 py-10">
      <div className="w-full max-w-[390px]">
        <div className="text-center">
          <p className="text-[13px] font-bold text-[#8A7BBC]">운로그</p>
          <h1 className="mt-2 text-[26px] font-extrabold tracking-[-0.04em] text-[#241B63]">
            {title}
          </h1>
          <p className="mt-3 break-keep text-[14px] font-medium leading-[1.7] text-[#918B99]">
            {description}
          </p>
        </div>

        <div className="mt-8 rounded-[28px] bg-white px-5 pb-6 pt-6 shadow-[0_10px_30px_rgba(77,60,138,0.08)]">
          <SocialLoginButtons action={action} />
          <Link
            href={
              connectionId
                ? `${other.href}?${new URLSearchParams({ connectionId })}`
                : other.href
            }
            className="mt-5 block w-full py-2 text-center text-[13px] font-medium text-[#918B99]"
          >
            {other.question}{" "}
            <span className="font-bold text-[#654AE7]">{other.label}</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
