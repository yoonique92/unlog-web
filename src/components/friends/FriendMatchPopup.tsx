import Image from "next/image";

import type { FriendRelationshipResult } from "../../lib/friends/friendRelationship";
import type { FriendCharacter } from "../../lib/friends/sampleFriends";
import { getDayPillarCharacterName } from "../../lib/saju/dayPillarCharacter";
import Popup from "../common/Popup";
import { MISSING_PROFILE_DESCRIPTION, MISSING_PROFILE_TITLE } from "./RelationshipGuide";

type FriendMatchPopupProps = {
  friend: FriendCharacter;
  relationship: FriendRelationshipResult | null;
  onClose: () => void;
  onOpenDetail: (friend: FriendCharacter) => void;
  onDelete: (friend: FriendCharacter) => void;
};

export default function FriendMatchPopup({
  friend,
  relationship,
  onClose,
  onOpenDetail,
  onDelete,
}: FriendMatchPopupProps) {
  return (
    <Popup
      layerClassName="z-[9999]"
      backdropClassName="bg-[#17113A]/30 backdrop-blur-[1px]"
      panelClassName="max-w-[360px] rounded-[24px] bg-white/95 px-5 pb-4 pt-5 shadow-xl"
      onClose={onClose}
      showCloseButton
    >
      <div className="flex items-center justify-between pr-6">
        <div className="flex items-center gap-[11px]">
          <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-[17px] bg-[#F1EDFF]">
            <Image
              src={friend.image}
              alt={friend.name}
              width={48}
              height={48}
              draggable={false}
              className="h-[48px] w-[48px] object-contain"
            />
          </div>
          <div className="flex h-[52px] flex-col justify-center">
            <p className="whitespace-nowrap text-[11px] font-bold leading-none text-[#7861D9]">
              {getDayPillarCharacterName(friend.dayPillar)}
            </p>
            <p className="mt-[4px] whitespace-nowrap text-[21px] font-extrabold leading-none text-[#18145B]">
              {friend.name}
            </p>
          </div>
        </div>
        {relationship && <div className="mr-[10px] flex h-[52px] shrink-0 flex-col items-end justify-center">
          <p className="whitespace-nowrap text-[11px] font-bold leading-none text-[#EC5C94]">
            오늘 궁합
          </p>
          <div className="mt-[4px] flex items-end">
            <span className="text-[26px] font-extrabold leading-none text-[#EC5C94]">
              {relationship.todayChemistryScore}
            </span>
            <span className="mb-[1px] ml-[2px] text-[13px] font-bold text-[#EC5C94]">점</span>
          </div>
        </div>}
      </div>
      <div className="my-4 h-px bg-[#EEEAF5]" />
      <div className="px-3">
        <p className="break-keep text-[15px] font-extrabold text-[#302B64]">
          {relationship ? relationship.friendRoleTitle : MISSING_PROFILE_TITLE}
        </p>
        <p className="mt-[3px] break-keep text-[15px] font-medium leading-[1.65] text-[#5F5A68]">
          {relationship ? relationship.friendRoleDescription : MISSING_PROFILE_DESCRIPTION}
        </p>
      </div>
      <div aria-hidden="true" className="mb-5 mt-3 h-px bg-[#EEEAF5]" />
      <button
        type="button"
        onClick={() => onOpenDetail(friend)}
        className="flex mx-auto w-[86%] max-w-[280px] items-center justify-center rounded-[24px] bg-[#F1EDFF] px-3 py-[11px] transition active:scale-[0.98] active:bg-[#E9E3FF]"
      >
        <span className="text-[14px] font-extrabold tracking-[-0.02em] text-[#51408F]">
          오늘의 궁합 확인하기
        </span>
      </button>
      <button
        type="button"
        onClick={() => onDelete(friend)}
        className="mt-[7px] w-full py-[7px] text-center text-[12px] font-medium text-[#AAA5B0]"
      >
        친구 삭제하기
      </button>
    </Popup>
  );
}
