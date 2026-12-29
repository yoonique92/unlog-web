"use client";

import Image from "next/image";
import Link from "next/link";
import { preload } from "react-dom";
import { useHomeSceneLayout } from "./useHomeSceneLayout";
import { useRouter } from "next/navigation";
import { House, MoonStar } from "../common/icons";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { getSaju } from "../../lib/saju";
import { toKoreanDayPillar } from "../../lib/saju/dayPillarCharacter";
import { getHomeFortuneHeadline } from "../../lib/today/homeFortuneHeadline";
import { getTodayFortuneForUser, GUEST_TODAY_HEADLINE } from "../../lib/today/todayFortuneForUser";
import type { UnlogUser } from "../../lib/user/user";
import styles from "./HomeFortuneDraw.module.css";
import HomeCharacterDialogue from "./HomeCharacterDialogue";
import HomeCharacterBlink from "./HomeCharacterBlink";
import HomeFortuneResult from "./HomeFortuneResult";

type DrawState = "idle" | "drawing" | "result";

type SupportedDayPillar = "갑자" | "갑오" | "갑진" | "갑술" | "경자" | "경오" | "경신" | "경술" | "경진" | "경인" | "을미" | "을유" | "을축" | "을해" | "신미" | "신묘" | "신유" | "신축" | "신해" | "신사";

const characterByDayPillar: Record<SupportedDayPillar, Record<DrawState, string>> = {
  갑자: {
    idle: "/image/home/gapja-idle.webp",
    drawing: "/image/home/gapja-drawing-v2.webp",
    result: "/image/home/gapja-result-v2.webp",
  },
  갑오: {
    idle: "/image/home/gapo-idle.webp",
    drawing: "/image/home/gapo-drawing-v2.webp",
    result: "/image/home/gapo-result-v2.webp",
  },
  갑진: {
    idle: "/image/home/gapjin-idle-v2.webp",
    drawing: "/image/home/gapjin-drawing-v2.webp",
    result: "/image/home/gapjin-result-v2.webp",
  },
  갑술: {
    idle: "/image/home/gapsul-idle.webp",
    drawing: "/image/home/gapsul-drawing.webp",
    result: "/image/home/gapsul-result.webp",
  },
  경자: {
    idle: "/image/home/gyeongja-idle.webp",
    drawing: "/image/home/gyeongja-drawing-v2.webp",
    result: "/image/home/gyeongja-result.webp",
  },
  경오: {
    idle: "/image/home/gyeongo-idle-v2.webp",
    drawing: "/image/home/gyeongo-drawing.webp",
    result: "/image/home/gyeongo-result.webp",
  },
  경신: {
    idle: "/image/home/gyeongsin-idle-v3.webp",
    drawing: "/image/home/gyeongsin-drawing-v2.webp",
    result: "/image/home/gyeongsin-result-v2.webp",
  },
  경술: {
    idle: "/image/home/gyeongsul-idle.webp",
    drawing: "/image/home/gyeongsul-drawing.webp",
    result: "/image/home/gyeongsul-result.webp",
  },
  경진: {
    idle: "/image/home/gyeongjin-idle-v2.webp",
    drawing: "/image/home/gyeongjin-drawing.webp",
    result: "/image/home/gyeongjin-result-v2.webp",
  },
  경인: {
    idle: "/image/home/gyeongin-idle.webp",
    drawing: "/image/home/gyeongin-drawing.webp",
    result: "/image/home/gyeongin-result.webp",
  },
  을미: {
    idle: "/image/home/eulmi-idle.webp",
    drawing: "/image/home/eulmi-drawing.webp",
    result: "/image/home/eulmi-result.webp",
  },
  을유: {
    idle: "/image/home/eulyu-idle.webp",
    drawing: "/image/home/eulyu-drawing.webp",
    result: "/image/home/eulyu-result.webp",
  },
  을축: {
    idle: "/image/home/eulchuk-idle.webp",
    drawing: "/image/home/eulchuk-drawing.webp",
    result: "/image/home/eulchuk-result.webp",
  },
  을해: {
    idle: "/image/home/eulhae-idle.webp",
    drawing: "/image/home/eulhae-drawing.webp",
    result: "/image/home/eulhae-result-v3.webp",
  },
  신미: {
    idle: "/image/home/shinmi-outdoor.webp",
    drawing: "/image/home/shinmi-drawing-v2.webp",
    result: "/image/home/shinmi-result.webp",
  },
  신묘: {
    idle: "/image/home/sinmyo-idle.webp",
    drawing: "/image/home/sinmyo-drawing.webp",
    result: "/image/home/sinmyo-result.webp",
  },
  신유: {
    idle: "/image/home/shinyu-idle.webp",
    drawing: "/image/home/shinyu-drawing.webp",
    result: "/image/home/shinyu-result.webp",
  },
  신축: {
    idle: "/image/home/sinchuk-idle.webp",
    drawing: "/image/home/sinchuk-drawing.webp",
    result: "/image/home/sinchuk-result.webp",
  },
  신해: {
    idle: "/image/home/sinhae-idle.webp",
    drawing: "/image/home/sinhae-drawing.webp",
    result: "/image/home/sinhae-result-v2.webp",
  },
  신사: {
    idle: "/image/home/sinsa-idle.webp",
    drawing: "/image/home/sinsa-drawing-v2.webp",
    result: "/image/home/sinsa-result.webp",
  },
};

function getSupportedDayPillar(profile: Partial<UnlogUser>): SupportedDayPillar | null {
  if (
    !profile.birthDate ||
    profile.birthHour === undefined ||
    profile.birthMinute === undefined ||
    !profile.calendarType ||
    !profile.gender
  ) {
    return null;
  }

  try {
    const saju = getSaju(
      profile.birthDate,
      String(profile.birthHour),
      String(profile.birthMinute),
      profile.calendarType,
      profile.gender,
      Boolean(profile.birthTimeUnknown)
    );

    const dayPillar = toKoreanDayPillar(saju.dayStem, saju.dayBranch);
    return dayPillar in characterByDayPillar ? (dayPillar as SupportedDayPillar) : null;
  } catch {
    return null;
  }
}

// 팝업과 상세 페이지가 같은 한 줄 운세를 보여준다.
function getTodayHeadline(profile: Partial<UnlogUser> | null) {
  try {
    const result = profile && getTodayFortuneForUser(profile);
    return getHomeFortuneHeadline(result ? result.fortune.headline : GUEST_TODAY_HEADLINE);
  } catch {
    return getHomeFortuneHeadline(GUEST_TODAY_HEADLINE);
  }
}

// All percentages use the same 864 × 1536 background coordinate system.
// Adjust character width/center and orb coordinates in the module CSS.
export default function HomeFortuneDraw() {
  const router = useRouter();
  const [drawState, setDrawState] = useState<DrawState>("idle");
  const [characterDayPillar, setCharacterDayPillar] = useState<SupportedDayPillar | null>(null);
  const [fortuneProfile, setFortuneProfile] = useState<Partial<UnlogUser> | null>(null);
  const [nickname, setNickname] = useState("");
  const sceneRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLElement>(null);
  const drawInProgress = useRef(false);
  const resultOpener = useRef<HTMLButtonElement | null>(null);
  const activeCharacterDayPillar = characterDayPillar ?? "신미";
  useEffect(() => {
    let isCancelled = false;
    let requestVersion = 0;

    async function loadProfile() {
      const version = ++requestVersion;
      await Promise.resolve();

      const savedUser = localStorage.getItem("unlog-user");
      let savedProfile: Partial<UnlogUser> | null = null;
      if (savedUser && !isCancelled) {
        try {
          savedProfile = JSON.parse(savedUser) as Partial<UnlogUser>;
          setCharacterDayPillar(getSupportedDayPillar(savedProfile));
          setFortuneProfile(savedProfile);
        } catch {
          setCharacterDayPillar(null);
        }
      }

      if (process.env.NEXT_PUBLIC_UNLOG_PAGES === "true") {
        setNickname(typeof savedProfile?.name === "string" ? savedProfile.name.trim() : "");
        return;
      }

      try {
        const response = await fetch("/api/auth/me", { cache: "no-store" });
        if (!response.ok) {
          if (!isCancelled && version === requestVersion && response.status === 401) {
            setNickname("");
          }
          return;
        }

        const data = await response.json();
        if (isCancelled || version !== requestVersion) return;
        setNickname(typeof data?.user?.name === "string" ? data.user.name.trim() : "");
        if (data?.user?.sajuProfile) {
          setCharacterDayPillar(getSupportedDayPillar(data.user.sajuProfile));
          setFortuneProfile(data.user.sajuProfile);
        }
      } catch {
        // 로그인 프로필을 불러오지 못하면 로컬 사주 정보를 유지한다.
      }
    }

    const refreshProfile = () => { void loadProfile(); };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") refreshProfile();
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || ["unlog-user", "unlog-account", "unlog-user-id"].includes(event.key)) {
        refreshProfile();
      }
    };
    refreshProfile();
    window.addEventListener("focus", refreshProfile);
    window.addEventListener("storage", handleStorage);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      isCancelled = true;
      window.removeEventListener("focus", refreshProfile);
      window.removeEventListener("storage", handleStorage);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  useHomeSceneLayout(viewportRef, sceneRef);

  useEffect(() => {
    if (drawState !== "drawing") return;
    const timer = window.setTimeout(() => {
      drawInProgress.current = false;
      setDrawState("result");
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [drawState]);

  function handleButtonClick(event?: MouseEvent<HTMLButtonElement>) {
    if (drawInProgress.current) return;
    if (drawState === "result") {
      router.push("/today");
      return;
    }
    resultOpener.current = event?.currentTarget ?? null;
    drawInProgress.current = true;
    setDrawState("drawing");
  }

  const dialogue = drawState === "drawing"
    ? "오늘의 운세를 확인 중이에요..."
    : "오늘은 어떤 운이 기다리고 있을까?";
  const [typedDialogue, setTypedDialogue] = useState("");
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let length = reducedMotion ? dialogue.length : 0;
    const start = window.setTimeout(() => setTypedDialogue(dialogue.slice(0, length)), 0);
    if (reducedMotion) return () => window.clearTimeout(start);
    const interval = window.setInterval(() => {
      length += 1;
      setTypedDialogue(dialogue.slice(0, length));
      if (length >= dialogue.length) window.clearInterval(interval);
    }, 45);
    return () => {
      window.clearTimeout(start);
      window.clearInterval(interval);
    };
  }, [dialogue]);

  // 화면에서 가장 큰 배경을 먼저 받는다. AVIF를 모르는 브라우저는 이 요청을 건너뛴다.
  preload("/image/home/home-outdoor.avif", { as: "image", type: "image/avif", fetchPriority: "high" });

  return (
    <section ref={viewportRef} className={styles.viewport} aria-label="운로그 야외 홈">
      <div ref={sceneRef} className={styles.scene}>
        <picture>
          <source srcSet="/image/home/home-outdoor.avif" type="image/avif" />
          <Image
            src="/image/home/home-outdoor.webp"
            alt=""
            fill
            loading="eager"
            fetchPriority="high"
            unoptimized
            sizes="(max-width: 639px) 100vw, 430px"
            className={styles.background}
          />
        </picture>
        <div className={styles.character} data-day-pillar={activeCharacterDayPillar}>
          <span className={styles.shadow} aria-hidden="true" />
          <Image
            src={characterByDayPillar[activeCharacterDayPillar].idle}
            alt={`${activeCharacterDayPillar}일주 캐릭터`}
            width={1254}
            height={1254}
            loading="eager"
            fetchPriority="low"
            unoptimized
            className={styles.characterImage}
          />
          <HomeCharacterBlink
            key={activeCharacterDayPillar}
            src={characterByDayPillar[activeCharacterDayPillar].idle}
          />
        </div>
        <button
          type="button"
          className={styles.orb}
          onClick={handleButtonClick}
          disabled={drawState === "drawing"}
          aria-label={drawState === "result" ? "오늘의 운세 자세히 보기" : "오늘의 운세 뽑기"}
          aria-busy={drawState === "drawing"}
        >
          <span className={styles.orbGlow} aria-hidden="true" />
          <span className={styles.sparkle} aria-hidden="true">✦</span>
        </button>
        <Link
          href="/house"
          tabIndex={drawState === "result" ? -1 : undefined}
          className={`${styles.facilityLabel} ${styles.houseLabel}`}
          aria-hidden={drawState === "result" || undefined}
        >
          <House aria-hidden="true" strokeWidth={1.7} />
          <span>로그하우스</span>
        </Link>
        <button
          type="button"
          className={`${styles.facilityLabel} ${styles.fortuneLabel}`}
          aria-hidden={drawState === "result" || undefined}
          onClick={handleButtonClick}
          disabled={drawState === "drawing"}
          aria-busy={drawState === "drawing"}
        >
          <MoonStar aria-hidden="true" strokeWidth={1.7} />
          <span>오늘의 운세</span>
        </button>
        {drawState === "drawing" && (
          <p className={styles.srOnly} role="status">오늘의 운세를 확인 중이에요...</p>
        )}

      </div>
      {drawState === "result" && (
        <HomeFortuneResult
          onClose={() => setDrawState("idle")}
          onDetails={handleButtonClick}
          returnFocusRef={resultOpener}
        >
          {getTodayHeadline(fortuneProfile)}
        </HomeFortuneResult>
      )}
      {drawState !== "result" && (
        <HomeCharacterDialogue
          nickname={process.env.NEXT_PUBLIC_UNLOG_PAGES === "true" ? "TEST 버전" : nickname}
          dialogue={dialogue}
          typedDialogue={typedDialogue}
        />
      )}
    </section>
  );
}
