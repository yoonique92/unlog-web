import { existsSync } from "node:fs";
import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'",
  },
];

const isTestBuild = process.env.NEXT_PUBLIC_UNLOG_TEST_TOOLS === "true";

// 잠금 파일을 빠뜨린 채 테스트 화면이 공개되지 않도록 빌드를 멈춘다.
if (process.env.VERCEL && isTestBuild && !existsSync("src/proxy.ts")) {
  throw new Error("테스트 배포에는 관리자 잠금이 필요해요. project/tools/admin-gate/proxy.ts를 src/로 복사해주세요.");
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // 변환한 이미지를 31일 동안 다시 써서 이미지 최적화 사용량을 줄인다. 그림을 바꿀 때는 파일 이름도 바꾼다.
  // 관리자 잠금은 이미지 변환 서버의 요청도 막으므로 테스트 배포에서는 원본을 그대로 보낸다.
  images: { minimumCacheTTL: 60 * 60 * 24 * 31, unoptimized: isTestBuild },
  allowedDevOrigins: [
    "172.30.1.52",
    "172.30.1.53",
    "172.30.1.21",
    "127.0.0.1",
    "localhost",
  ],
  // 테스트 배포는 관리자 로그인으로 들어오므로 앱의 로그인 화면 대신 홈을 보여준다.
  async redirects() {
    if (!isTestBuild) return [];
    return ["/login", "/signup", "/signup/email", "/my"].map((source) => ({
      source, destination: "/", permanent: false,
    }));
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
