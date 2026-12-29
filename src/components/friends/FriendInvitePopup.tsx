import { useState } from "react";

import { shareInviteWithKakao } from "../../lib/friends/kakaoShare";
import Popup from "../common/Popup";

type FriendInvitePopupProps = { inviteLink: string; onClose: () => void };

const COPIED_MESSAGE_MS = 2000;

export default function FriendInvitePopup({ inviteLink, onClose }: FriendInvitePopupProps) {
  const [copied, setCopied] = useState(false);
  const copyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), COPIED_MESSAGE_MS);
    } catch {
      alert("링크를 복사하지 못했어요.");
    }
  };

  const shareInviteLink = async () => {
    const javascriptKey = process.env.NEXT_PUBLIC_KAKAO_JAVASCRIPT_KEY;
    if (!javascriptKey) {
      alert("카카오톡 공유 설정이 필요해요.");
      return;
    }

    try {
      await shareInviteWithKakao(javascriptKey, inviteLink);
    } catch (error) {
      console.error("카카오톡 공유 실패:", error);
      alert("카카오톡 공유창을 열지 못했어요. 잠시 후 다시 시도해주세요.");
    }
  };

  return (
    <Popup
      layerClassName="z-[10000]"
      backdropClassName="bg-[#17113A]/30 backdrop-blur-[2px]"
      panelClassName="max-w-[350px] rounded-[26px] bg-white/95 px-5 pb-5 pt-6 shadow-xl"
      onClose={onClose}
      showCloseButton
    >
      <div className="text-center">
        <p className="text-[22px]">✨</p>
        <h2 className="mt-1 text-[20px] font-extrabold text-[#241B63]">친구 초대하기</h2>
        <p className="mt-3 text-[14px] font-medium leading-[1.7] text-[#696371]">
          친구가 생년월일을 입력하면
          <br />
          나의 로그 프렌즈에
          <br />
          캐릭터가 만들어져요.
        </p>
      </div>
      <div className="mt-5 rounded-[14px] bg-[#F7F5FC] px-3 py-3">
        <p className="overflow-hidden text-ellipsis whitespace-nowrap text-[12px] text-[#746E7D]">
          {inviteLink}
        </p>
      </div>
      <button
        type="button"
        onClick={shareInviteLink}
        className="mt-3 w-full rounded-[15px] bg-[#654AE7] py-[12px] text-[14px] font-extrabold text-white"
      >
        친구에게 공유하기
      </button>
      <button
        type="button"
        onClick={copyInviteLink}
        className="mt-2 w-full rounded-[15px] bg-[#F2EEFF] py-[12px] text-[14px] font-extrabold text-[#6048C8]"
      >
        초대 링크 복사
      </button>

      {copied && (
        <p className="mt-3 text-center text-[12px] font-semibold text-[#7057D8]">
          초대 링크가 복사되었어요! ✨
        </p>
      )}
    </Popup>
  );
}
