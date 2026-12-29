export default function InviteDrawing() {
  return (
    <main className="flex min-h-full items-center justify-center bg-[#F5F2FF] px-5">
      <div className="w-full max-w-[390px] text-center">
        <div className="mx-auto flex h-[190px] w-[190px] animate-pulse items-center justify-center rounded-full bg-white/80 shadow-[0_0_50px_rgba(117,87,230,0.22)]">
          <div className="flex h-[145px] w-[145px] items-center justify-center rounded-full bg-[#EEE8FF]">
            <span className="text-[62px] font-extrabold text-[#7A5FE5]">?</span>
          </div>
        </div>
        <div className="mt-7 flex items-center justify-center gap-[6px]">
          <span className="animate-pulse text-[22px] font-extrabold tracking-[-0.04em] text-[#241B63]">
            내 캐릭터 뽑는 중
          </span>
          <span className="flex h-[20px] items-end gap-[4px] pb-[3px]">
            {["0ms", "150ms", "300ms"].map((animationDelay) => (
              <span
                key={animationDelay}
                className="inline-block h-[5px] w-[5px] animate-bounce rounded-full bg-[#7A5FE5]"
                style={{ animationDelay, animationDuration: "900ms" }}
              />
            ))}
          </span>
        </div>
        <p className="mt-3 text-[14px] font-medium leading-[1.7] text-[#918B99]">
          태어난 날의 기운을 따라
          <br />
          나만의 로그 캐릭터를 찾고 있어요
        </p>
      </div>
    </main>
  );
}
