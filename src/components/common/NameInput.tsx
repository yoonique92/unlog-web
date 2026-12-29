type NameInputProps = { value: string; onChange: (name: string) => void };

const MAX_NAME_LENGTH = 6;

export default function NameInput({ value, onChange }: NameInputProps) {
  return (
    <>
      <label className="text-[13px] font-bold text-[#393344]">이름</label>
      <input
        type="text"
        value={value}
        onChange={(event) =>
          onChange(Array.from(event.target.value).slice(0, MAX_NAME_LENGTH).join(""))
        }
        maxLength={MAX_NAME_LENGTH}
        placeholder="이름을 입력해주세요"
        className="mt-2 w-full rounded-[14px] border border-[#E5E0F2] bg-[#FAF9FD] px-4 py-[12px] text-[15px] outline-none focus:border-[#8068E7]"
      />
    </>
  );
}
