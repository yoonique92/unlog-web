import { notFound } from "next/navigation";
import SajuConsistencyTool from "../../../components/test/SajuConsistencyTool";

export const metadata = { title: "사주 일관성 확인", robots: { index: false } };

// 개발 환경과 NEXT_PUBLIC_UNLOG_TEST_TOOLS=true로 만든 테스트 배포에서만 열린다.
export default function SajuConsistencyPage() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PUBLIC_UNLOG_TEST_TOOLS !== "true"
  ) {
    notFound();
  }
  return <SajuConsistencyTool />;
}
