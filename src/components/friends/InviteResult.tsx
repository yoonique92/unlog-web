import Image from "next/image";
import { useRouter } from "next/navigation";

import { getCharacterDescription, getCharacterTraits } from "../../lib/friends/inviteCharacter";
import { toKoreanPillar } from "../../lib/saju/dayPillarCharacter";

export type InviteCharacter = {
  connectionId: string;
  dayPillar: string;
  characterName: string;
  image: string;
};

export default function InviteResult({
  name,
  connectionId,
  dayPillar,
  characterName,
  image,
}: InviteCharacter & { name: string }) {
  const router = useRouter();
  const traits = getCharacterTraits(dayPillar);

  return (
    <main className="flex min-h-full items-center justify-center bg-[#F5F2FF] px-5 py-8">
      <div className="w-full max-w-[390px] rounded-[30px] bg-white px-5 pb-7 pt-8 text-center shadow-[0_12px_36px_rgba(77,60,138,0.10)]">
        {/* 이름 */}
        <p className="text-[20px] font-extrabold tracking-[-0.035em] text-[#241B63]">
          <span className="text-[#654AE7]">{name}</span>
          님의 캐릭터
        </p>
        {/* 캐릭터 */}
        <div className="mt-5 flex justify-center">
          <Image
            src={image}
            alt={characterName}
            width={230}
            height={230}
            priority
            draggable={false}
            className="h-[230px] w-[230px] select-none object-contain drop-shadow-[0_12px_20px_rgba(70,55,130,0.12)]"
          />
        </div>
        {/* 태그 5개 */}
        <div className="mt-2 flex w-full flex-nowrap items-center justify-center gap-[4px]">
          {[
            `${toKoreanPillar(dayPillar)}일주`,
            characterName,
            traits.coreType,
            traits.relationshipStyle,
            traits.strength,
          ].map((tag, index) => (
            <span
              key={`${tag}-${index}`}
              className="shrink-0 whitespace-nowrap rounded-full border border-[#E8E2F7] bg-[#F8F6FF] px-[6px] py-[4px] text-[11px] font-bold tracking-[-0.035em] text-[#6E667B]"
            >
              {tag}
            </span>
          ))}
        </div>
        {/* 캐릭터 설명 */}
        <p className="mx-auto mt-3 max-w-[330px] break-keep text-[15px] font-semibold leading-[1.7] tracking-[-0.02em] text-[#494451]">
          {getCharacterDescription(dayPillar).split(",").map((text, index) => (
            <span key={index} className="block">
              {text.trim()}

              {index === 0 && ","}
            </span>
          ))}
        </p>
        {/* 가입 CTA */}
        <div className="mt-15">
          {/* 핑크 말풍선 */}
          <div className="relative mx-auto mb-3 w-fit animate-[bounce_2.2s_ease-in-out_infinite] rounded-full bg-[#FF5C9A] px-4 py-[9px] shadow-[0_6px_16px_rgba(255,92,154,0.25)]">
            <p className="whitespace-nowrap text-[12px] font-bold tracking-[-0.025em] text-white">
              내 캐릭터 저장하고 친구들 모아보기
            </p>
            <div className="absolute -bottom-[6px] left-1/2 h-0 w-0 -translate-x-1/2 border-l-[7px] border-r-[7px] border-t-[7px] border-l-transparent border-r-transparent border-t-[#FF5C9A]" />
          </div>
          {/* 운로그 시작하기 */}
          <button
            type="button"
            onClick={() => router.push(`/signup?${new URLSearchParams({ connectionId })}`)}
            className="mx-auto block w-[230px] rounded-full bg-[#654AE7] px-4 py-[13px] text-[15px] font-extrabold text-white shadow-[0_6px_18px_rgba(101,74,231,0.18)] transition active:scale-[0.98]"
          >
            운로그 시작하기
          </button>
        </div>
        {/* 다음에 */}
        <button
          type="button"
          onClick={() => router.push("/friends")}
          className="mt-2 w-full py-2 text-[13px] font-medium text-[#918B99]"
        >
          다음에 할게요
        </button>
      </div>
    </main>
  );
}
