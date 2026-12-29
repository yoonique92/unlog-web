import Popup from "../common/Popup";

type FriendDeletePopupProps = { name: string; onClose: () => void; onConfirm: () => void };

export default function FriendDeletePopup({ name, onClose, onConfirm }: FriendDeletePopupProps) {
  return (
    <Popup
      layerClassName="z-[11000]"
      backdropClassName="bg-[#17113A]/35 backdrop-blur-[2px]"
      panelClassName="max-w-[330px] rounded-[24px] bg-white px-5 pb-5 pt-6 text-center shadow-[0_15px_40px_rgba(55,42,105,0.20)]"
      onClose={onClose}
    >
      <h3 className="break-keep text-[18px] font-extrabold leading-[1.45] tracking-[-0.03em] text-[#241B63]">
        {name}
        님을
        <br />
        로그 프렌즈 목록에서 삭제할까요?
      </h3>
      <p className="mt-3 break-keep text-[13px] font-medium leading-[1.65] tracking-[-0.02em] text-[#827C89]">
        삭제하면 친구 목록에서 사라져요.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-[8px]">
        <button
          type="button"
          onClick={onClose}
          className="rounded-full bg-[#F4F2F7] py-[11px] text-[13px] font-bold text-[#77717E]"
        >
          취소
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="rounded-full bg-[#EEE9FF] py-[11px] text-[13px] font-extrabold text-[#7354E8]"
        >
          삭제하기
        </button>
      </div>
    </Popup>
  );
}
