type OptionButtonsProps<T extends string> = {
  options: ReadonlyArray<{ value: T; label: string }>;
  selected: T | "";
  onSelect: (value: T) => void;
};

export const CALENDAR_OPTIONS = [
  { value: "solar", label: "양력" },
  { value: "lunar", label: "음력" },
] as const;

export const GENDER_OPTIONS = [
  { value: "female", label: "여성" },
  { value: "male", label: "남성" },
] as const;

export default function OptionButtons<T extends string>({
  options,
  selected,
  onSelect,
}: OptionButtonsProps<T>) {
  return (
    <div className="mt-2 grid grid-cols-2 gap-2">
      {options.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          onClick={() => onSelect(value)}
          className={`rounded-[14px] border py-[11px] text-[14px] font-bold transition ${
            selected === value
              ? "border-[#7659E6] bg-[#F0EBFF] text-[#6045D0]"
              : "border-[#E5E0F2] bg-[#FAF9FD] text-[#77717E]"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
