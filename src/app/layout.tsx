import type { Metadata, Viewport } from "next";
import AppViewport from "../components/layout/AppViewport";
import "./globals.css";

export const metadata: Metadata = {
  title: "운로그",
  description: "오늘의 운세와 사주, 궁합",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

// 첫 화면에 쓰지 않는 글꼴 조각은 화면이 다 뜬 뒤 한가할 때 미리 받아 둔다.
const NEXT_SCREEN_FONTS = [
  "/font/NanumSquareR-menu.woff2",
  "/font/NanumSquareB-menu.woff2",
  "/font/NanumSquareEB-menu.woff2",
  "/font/NanumSquareR-core.woff2",
  "/font/NanumSquareB-core.woff2",
  "/font/NanumSquareEB-core.woff2",
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <body suppressHydrationWarning>
        {NEXT_SCREEN_FONTS.map((href) => (
          <link key={href} rel="prefetch" as="font" type="font/woff2" href={href} crossOrigin="" />
        ))}
        <AppViewport>{children}</AppViewport>
      </body>
    </html>
  );
}
