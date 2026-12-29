"use client";

import YearlyFortuneUnlock from "./YearlyFortuneUnlock";
import type { Preview } from "../../lib/yearly/yearlyReading";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import type { UnlogUser } from "../../lib/user/user";
import type {
  CareerSituationKey,
  LoveSituationKey,
} from "../../lib/yearly/yearlyReadingContext";
import {
  CAREER_SITUATIONS,
  LOVE_SITUATIONS,
} from "../../lib/yearly/yearlyReadingContext";
import SajuManse from "./SajuManse";

type PreviewResponse =
  | { success: true; profileReady: false }
  | {
      success: true;
      profileReady: true;
      preview: { year: number; text: string; ai?: Preview };
    };

type PreviewPhase = "loading" | "ready" | "missing" | "error";

export default function YearlyFortunePreview({
  year,
  love,
  career,
  user,
}: {
  year: number;
  love: LoveSituationKey;
  career: CareerSituationKey;
  user: UnlogUser;
}) {
  const router = useRouter();
  const [phase, setPhase] = useState<PreviewPhase>("loading");
  const [ai, setAi] = useState<Preview>();
  const [previewText, setPreviewText] = useState("");
  const loveLabel = LOVE_SITUATIONS.find((option) => option.key === love)!.label;
  const careerLabel = CAREER_SITUATIONS.find(
    (option) => option.key === career
  )!.label;

  useEffect(() => {
    const controller = new AbortController();

    async function loadPreview() {
      try {
        const params = new URLSearchParams({
          year: String(year),
          love,
          career,
        });
        const response = await fetch(`/api/saju/yearly/preview?${params}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = (await response.json()) as PreviewResponse;

        if (response.status === 401) {
          router.replace("/login");
          return;
        }
        if (!response.ok || data.success !== true) throw new Error();
        if (!data.profileReady) {
          setPhase("missing");
          return;
        }

        if (controller.signal.aborted) return;
        setAi(data.preview.ai);
        setPreviewText(data.preview.text);
        setPhase("ready");
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setPhase("error");
      }
    }

    void loadPreview();
    return () => controller.abort();
  }, [career, love, router, year]);

  if (phase === "loading") {
    return (
      <section role="status" className="rounded-[22px] bg-white/80 px-5 py-12 text-center">
        <p className="text-[13px] font-medium text-[#817A92]">
          {year}년의 신년운세를 살펴보고 있어요.
        </p>
      </section>
    );
  }

  if (phase === "missing") {
    return (
      <section className="rounded-[22px] bg-white/80 px-5 py-8 text-center">
        <p className="text-[13px] font-medium text-[#6E6879]">
          신년운세를 보려면 먼저 사주 정보를 저장해 주세요.
        </p>
        <button
          type="button"
          onClick={() => router.push("/onboarding/saju")}
          className="mt-4 h-11 rounded-[16px] bg-[#6656C9] px-5 text-[13px] font-bold text-white"
        >
          사주 정보 입력하기
        </button>
      </section>
    );
  }

  if (phase === "error") {
    return (
      <section role="alert" className="rounded-[22px] bg-white/80 px-5 py-8 text-center">
        <p className="text-[13px] font-medium text-[#6E6879]">
          신년운세를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.
        </p>
      </section>
    );
  }

  return (
    <>
      <div>
        <SajuManse
          user={user}
          variant="yearly"
          yearlyContext={{ loveLabel, careerLabel }}
        />
      </div>

      <section className="mt-6 rounded-[22px] border border-white/80 bg-white/75 px-5 py-5 shadow-[0_8px_24px_rgba(76,119,163,0.08)] backdrop-blur-[3px]">
        <p className="text-[13px] font-bold text-[#6656C9]">
          ✦ {year}년 미리보기
        </p>
        {ai && (
          <>
            <h2 className="mt-3 break-keep text-xl font-bold text-[#30286D]">{ai.title}</h2>
            <div className="mt-3 flex flex-wrap gap-2 text-sm text-[#6656C9]">
              {ai.hashtags.map(tag => <span key={tag}>{tag}</span>)}
            </div>
          </>
        )}
        <p className="mt-3 whitespace-pre-line break-keep text-[15px] font-medium leading-[1.8] text-[#30286D]">
          {previewText}
        </p>
      </section>
      <YearlyFortuneUnlock year={year} situation={{ love, career }} />
    </>
  );
}
