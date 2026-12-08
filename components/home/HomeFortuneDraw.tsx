"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { House, MoonStar } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { getSaju } from "../../lib/saju";
import type { UnlogUser } from "../../lib/user";
import styles from "./HomeFortuneDraw.module.css";
import HomeCharacterDialogue from "./HomeCharacterDialogue";
import HomeCharacterBlink from "./HomeCharacterBlink";
import HomeFortuneResult from "./HomeFortuneResult";

type DrawState = "idle" | "drawing" | "result";

type SupportedDayPillar = "갑자" | "갑오" | "갑진" | "갑술" | "경자" | "경오" | "경신" | "경술" | "경진" | "경인" | "을미" | "을유" | "을축" | "을해" | "신미" | "신묘" | "신유" | "신축" | "신해" | "신사";

const characterByDayPillar: Record<SupportedDayPillar, Record<DrawState, string>> = {
  갑자: {
    idle: "/image/home/gapja-idle.png",
    drawing: "/image/home/gapja-drawing-v2.png",
    result: "/image/home/gapja-result-v2.png",
  },
  갑오: {
    idle: "/image/home/gapo-idle.png",
    drawing: "/image/home/gapo-drawing-v2.png",
    result: "/image/home/gapo-result-v2.png",
  },
  갑진: {
    idle: "/image/home/gapjin-idle-v2.png",
    drawing: "/image/home/gapjin-drawing-v2.png",
    result: "/image/home/gapjin-result-v2.png",
  },
  갑술: {
    idle: "/image/home/gapsul-idle.png",
    drawing: "/image/home/gapsul-drawing.png",
    result: "/image/home/gapsul-result.png",
  },
  경자: {
    idle: "/image/home/gyeongja-idle.png",
    drawing: "/image/home/gyeongja-drawing-v2.png",
    result: "/image/home/gyeongja-result.png",
  },
  경오: {
    idle: "/image/home/gyeongo-idle-v2.png",
    drawing: "/image/home/gyeongo-drawing.png",
    result: "/image/home/gyeongo-result.png",
  },
  경신: {
    idle: "/image/home/gyeongsin-idle-v3.png",
    drawing: "/image/home/gyeongsin-drawing-v2.png",
    result: "/image/home/gyeongsin-result-v2.png",
  },
  경술: {
    idle: "/image/home/gyeongsul-idle.png",
    drawing: "/image/home/gyeongsul-drawing.png",
    result: "/image/home/gyeongsul-result.png",
  },
  경진: {
    idle: "/image/home/gyeongjin-idle-v2.png",
    drawing: "/image/home/gyeongjin-drawing.png",
    result: "/image/home/gyeongjin-result-v2.png",
  },
  경인: {
    idle: "/image/home/gyeongin-idle.png",
    drawing: "/image/home/gyeongin-drawing.png",
    result: "/image/home/gyeongin-result.png",
  },
  을미: {
    idle: "/image/home/eulmi-idle.png",
    drawing: "/image/home/eulmi-drawing.png",
    result: "/image/home/eulmi-result.png",
  },
  을유: {
    idle: "/image/home/eulyu-idle.png",
    drawing: "/image/home/eulyu-drawing.png",
    result: "/image/home/eulyu-result.png",
  },
  을축: {
    idle: "/image/home/eulchuk-idle.png",
    drawing: "/image/home/eulchuk-drawing.png",
    result: "/image/home/eulchuk-result.png",
  },
  을해: {
    idle: "/image/home/eulhae-idle.png",
    drawing: "/image/home/eulhae-drawing.png",
    result: "/image/home/eulhae-result-v3.png",
  },
  신미: {
    idle: "/image/home/shinmi-outdoor.png",
    drawing: "/image/home/shinmi-drawing-v2.png",
    result: "/image/home/shinmi-result.png",
  },
  신묘: {
    idle: "/image/home/sinmyo-idle.png",
    drawing: "/image/home/sinmyo-drawing.png",
    result: "/image/home/sinmyo-result.png",
  },
  신유: {
    idle: "/image/home/shinyu-idle.png",
    drawing: "/image/home/shinyu-drawing.png",
    result: "/image/home/shinyu-result.png",
  },
  신축: {
    idle: "/image/home/sinchuk-idle.png",
    drawing: "/image/home/sinchuk-drawing.png",
    result: "/image/home/sinchuk-result.png",
  },
  신해: {
    idle: "/image/home/sinhae-idle.png",
    drawing: "/image/home/sinhae-drawing.png",
    result: "/image/home/sinhae-result-v2.png",
  },
  신사: {
    idle: "/image/home/sinsa-idle.png",
    drawing: "/image/home/sinsa-drawing-v2.png",
    result: "/image/home/sinsa-result.png",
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

    const dayPillar = `${saju.dayStem}${saju.dayBranch}`;
    return dayPillar === "갑자" ||
      dayPillar === "갑오" ||
      dayPillar === "갑진" ||
      dayPillar === "갑술" ||
      dayPillar === "경자" ||
      dayPillar === "경오" ||
      dayPillar === "경신" ||
      dayPillar === "경술" ||
      dayPillar === "경진" ||
      dayPillar === "경인" ||
      dayPillar === "을미" ||
      dayPillar === "을유" ||
      dayPillar === "을축" ||
      dayPillar === "을해" ||
      dayPillar === "신미" ||
      dayPillar === "신묘" ||
      dayPillar === "신유" ||
      dayPillar === "신축" ||
      dayPillar === "신해" ||
      dayPillar === "신사"
      ? dayPillar
      : null;
  } catch {
    return null;
  }
}

// All percentages use the same 864 × 1536 background coordinate system.
// Adjust character width/center and orb coordinates in the module CSS.
export default function HomeFortuneDraw() {
  const router = useRouter();
  const [drawState, setDrawState] = useState<DrawState>("idle");
  const [characterDayPillar, setCharacterDayPillar] = useState<SupportedDayPillar | null>(null);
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

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const scene = sceneRef.current;
    if (!viewport || !scene) return;
    const resize = () => {
      const { width, height } = viewport.getBoundingClientRect();
      if (!width || !height) return;
      // Cover the content area without stretching the artwork. Keep the house
      // and crystal ball in view when a short container crops the scenery.
      const sceneWidth = Math.max(width, height * 864 / 1536);
      const sceneHeight = sceneWidth * 1536 / 864;
      scene.style.width = `${sceneWidth}px`;
      scene.style.height = `${sceneHeight}px`;
      scene.style.left = `${(width - sceneWidth) / 2}px`;
      scene.style.top = `${-Math.min((sceneHeight - height) / 2, sceneHeight * 0.10)}px`;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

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

  return (
    <section ref={viewportRef} className={styles.viewport} aria-label="운로그 야외 홈">
      <div ref={sceneRef} className={styles.scene}>
        <Image
          src="/image/home/home-outdoor.webp"
          alt=""
          fill
          preload
          unoptimized
          sizes="(max-width: 639px) 100vw, 430px"
          className={styles.background}
        />
        <div className={styles.character} data-day-pillar={activeCharacterDayPillar}>
          <span className={styles.shadow} aria-hidden="true" />
          <Image
            src={characterByDayPillar[activeCharacterDayPillar].idle}
            alt={`${activeCharacterDayPillar}일주 캐릭터`}
            width={1254}
            height={1254}
            preload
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
        <div
          className={`${styles.facilityLabel} ${styles.houseLabel}`}
          aria-hidden={drawState === "result" || undefined}
        >
          <House aria-hidden="true" strokeWidth={1.7} />
          <span>로그하우스</span>
        </div>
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
          내가 아는 것을 정리하고 설명할수록<br />이해가 깊어져요.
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
