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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <body suppressHydrationWarning>
        <AppViewport>{children}</AppViewport>
      </body>
    </html>
  );
}
