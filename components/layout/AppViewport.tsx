"use client";

import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { Fragment, useLayoutEffect, useState, type ReactNode } from "react";
import BottomNavigation from "../home/BottomNavigation";
import MobileHeader from "../home/MobileHeader";

const unframedPrefixes = ["/api", "/auth", "/dev", "/test"];
const desktopBreakpoint = 640;
const designWidth = 430;
const designHeight = 900;
// 테스트 배포에서 휴대폰 화면 옆에 정보 목록을 둘 최소 폭과 그 목록이 차지하는 폭
const testPanelBreakpoint = 768;
const testPanelWidth = 292;
const TestProfilePanel = process.env.NEXT_PUBLIC_UNLOG_TEST_TOOLS === "true"
  ? dynamic(() => import("../test/TestProfilePanel"), { ssr: false })
  : null;
const chromePaths = new Set(["/", "/house", "/friends", "/saju", "/compatibility", "/charge", "/my", "/today"]);

export default function AppViewport({ children }: { children: ReactNode }) {
  const pathname = usePathname().replace(/\/$/, "") || "/";
  const [desktopScale, setDesktopScale] = useState<number | null>(null);
  const [hasTestPanel, setHasTestPanel] = useState(false);
  const [profileVersion, setProfileVersion] = useState(0);
  const isUnframed = unframedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const hasAppChrome = chromePaths.has(pathname);
  const contentMode = (pathname === "/" || pathname === "/house") ? "fixed" : "scrollable";

  useLayoutEffect(() => {
    function updateScale() {
      const showsTestPanel = TestProfilePanel !== null && window.innerWidth >= testPanelBreakpoint;
      setHasTestPanel(showsTestPanel);
      if (window.innerWidth < desktopBreakpoint) {
        setDesktopScale(null);
        return;
      }

      setDesktopScale(
        Math.min(
          window.innerHeight / designHeight,
          (window.innerWidth - (showsTestPanel ? testPanelWidth : 0)) / designWidth
        )
      );
    }

    updateScale();
    window.addEventListener("resize", updateScale);

    return () => window.removeEventListener("resize", updateScale);
  }, []);

  if (isUnframed) return <div className="app-unframed">{children}</div>;

  const frameStyle = desktopScale
    ? {
        width: designWidth * desktopScale,
        height: designHeight * desktopScale,
      }
    : undefined;

  return (
    <div className="app-viewport">
      {TestProfilePanel && hasTestPanel && (
        <TestProfilePanel onApply={() => setProfileVersion((version) => version + 1)} />
      )}
      <div className="app-frame" style={frameStyle}>
        <div className="app-shell">
          {hasAppChrome && <MobileHeader />}
          <div
            className={`app-scroll${contentMode === "fixed" ? " app-scroll-fixed" : ""}`}
          >
            {/* 테스트 정보가 바뀌면 화면을 새로 그려 저장된 정보를 다시 읽는다. */}
            <Fragment key={profileVersion}>{children}</Fragment>
          </div>
          {hasAppChrome && <BottomNavigation />}
        </div>
      </div>
    </div>
  );
}
