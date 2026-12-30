import Link from "next/link";

export const MISSING_PROFILE_TITLE = "내 정보가 아직 없어요";
export const MISSING_PROFILE_DESCRIPTION = "생년월일을 입력하면 두 사람의 오늘 궁합을 볼 수 있어요.";

// 공개 사이트는 바로 입력하고, 서버가 있는 곳은 로그인한 뒤 입력 화면으로 이어진다.
const PROFILE_HREF = process.env.NEXT_PUBLIC_UNLOG_PAGES === "true" ? "/onboarding/saju" : "/login";

const GUIDES = {
  profile: {
    title: MISSING_PROFILE_TITLE,
    description: MISSING_PROFILE_DESCRIPTION,
    href: PROFILE_HREF,
    action: "내 정보 입력하기",
  },
  target: {
    title: "궁합을 볼 상대가 없어요",
    description: "상대를 추가하면 두 사람의 오늘 궁합을 볼 수 있어요.",
    href: "/compatibility",
    action: "상대 추가하러 가기",
  },
};

export default function RelationshipGuide({ missing }: { missing: keyof typeof GUIDES }) {
  const { title, description, href, action } = GUIDES[missing];

  return (
    <section className="rounded-[28px] bg-white px-5 py-10 text-center shadow-sm">
      <h2 className="text-[17px] font-extrabold text-[#18145B]">{title}</h2>
      <p className="mt-2 break-keep text-[14px] font-medium leading-[1.7] text-[#77727F]">
        {description}
      </p>
      <Link
        href={href}
        className="mx-auto mt-6 flex h-12 w-full max-w-[280px] items-center justify-center rounded-full bg-[#7354E8]/15 text-[15px] font-extrabold text-[#7354E8]"
      >
        {action}
      </Link>
    </section>
  );
}
