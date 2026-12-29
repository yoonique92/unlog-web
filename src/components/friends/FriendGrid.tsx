import { ArrowUpDown, Search, X } from "../common/icons";
import Image from "next/image";
import { useRef, useState } from "react";

type Entry = {
  friend: { id: string | number; name: string; image: string };
  relationship: { todayChemistryScore: number };
};

export default function FriendGrid<T extends Entry>({ matches, best, onSelect }: {
  matches: T[];
  best: T | null;
  onSelect: (match: T) => void;
}) {
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState("default");
  const thumb = useRef<HTMLDivElement>(null);
  const visible = matches.filter(({ friend }) => friend.name.includes(query.trim()));
  if (order === "name") visible.sort((a, b) => a.friend.name.localeCompare(b.friend.name, "ko"));
  if (order === "score") visible.sort((a, b) => b.relationship.todayChemistryScore - a.relationship.todayChemistryScore);
  const rows = Math.ceil(visible.length / 4);
  const thumbHeight = rows > 2 ? 200 / rows : 0;
  const icon = "grid size-[8.5cqw] place-items-center text-[#9078b5]";
  function toggleSearch() {
    setQuery("");
    setSearching(!searching);
  }

  return (
    <section aria-label="친구 목록" className="relative z-30 mt-[4%] flex flex-[0.11_0_auto] flex-col pb-[calc(15px_-_3cqw)] rounded-t-[8cqw] border-t border-white bg-[#fff9fc] text-(--friends-ink) [container-type:inline-size]">
      <div className="flex h-[13cqw] min-h-[44px] shrink-0 items-center gap-1 px-[5cqw]">
        {searching ? (
          <input autoFocus type="search" aria-label="친구 이름 검색" placeholder="친구 이름 검색"
            className="min-w-0 flex-1 rounded-full bg-white px-3 py-1 text-base outline-[#c799ed]"
            value={query} onChange={e => setQuery(e.target.value)}
            onKeyDown={e => { if (e.key === "Escape") toggleSearch(); }} />
        ) : (
          <h2 className="flex-1 text-[4.6cqw] font-extrabold tracking-tight">
            친구 <span className="text-[#7e65a2]">{matches.length}</span>
          </h2>
        )}
        <button type="button" aria-label={searching ? "검색 닫기" : "친구 검색"} onClick={toggleSearch} className="grid size-[max(44px,11cqw)] place-items-center">
          <span className={icon}>{searching ? <X size="58%" /> : <Search size="58%" strokeWidth={2.4} />}</span>
        </button>
        <label className="relative grid size-[max(44px,11cqw)] place-items-center rounded-full focus-within:ring-2 focus-within:ring-purple-300">
          <span className={icon}><ArrowUpDown size="58%" strokeWidth={2.4} /></span>
          <select aria-label="친구 정렬" value={order} onChange={e => setOrder(e.target.value)} className="absolute inset-0 w-full cursor-pointer text-base opacity-0">
            <option value="default">기본 순</option>
            <option value="name">이름 순</option>
            <option value="score">오늘 궁합 높은 순</option>
          </select>
        </label>
      </div>
      <div key={JSON.stringify([query, order, matches.length])} className="relative min-h-[60cqw] flex-1">
        {/* 다음 버튼의 상단 여백 2cqw까지 합쳐 닉네임과 다음 프로필 사이를 23px로 유지한다. */}
        <div className={`absolute inset-0 grid grid-cols-4 content-start overflow-y-auto px-[3.5cqw] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          visible.length ? "auto-rows-max gap-y-[calc(23px_-_2cqw)] pb-[2cqw]" : "grid-rows-[50%]"
        }`}
          onScroll={({ currentTarget: el }) => {
            if (!thumb.current) return;
            const range = el.scrollHeight - el.clientHeight;
            const progress = range > 0 ? Math.max(0, Math.min(1, el.scrollTop / range)) : 0;
            thumb.current.style.top = (100 - thumbHeight) * progress + "%";
          }}>
          {visible.map(match => (
            <button key={match.friend.id} type="button" onClick={() => onSelect(match)}
              aria-label={match.friend.name + (match === best ? ", 오늘의 찰떡 친구" : "")}
              className="flex min-w-0 flex-col items-center pt-[2cqw] focus-visible:outline-offset-[-3px] active:scale-95">
              <span className="relative size-[17.5cqw]">
                <span className="block size-full overflow-hidden rounded-full border border-white/70 bg-[#fffafd] shadow-[0_2px_4px_#96607018]">
                  <Image src={match.friend.image} alt={match.friend.name} width={160} height={160} draggable={false}
                    className="size-full translate-y-[12%] scale-[1.24] object-contain" />
                </span>
              </span>
              <span className="mt-[1cqw] max-w-full truncate px-1 text-[3.75cqw] leading-[5cqw] font-bold">{match.friend.name}</span>
            </button>
          ))}
          {!visible.length && <p role="status" className="col-span-4 self-center text-center text-sm">{matches.length ? "검색 결과가 없어요." : "친구를 초대해 보세요."}</p>}
        </div>
        {rows > 2 && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-[3%] right-[2%] w-[1.6cqw] rounded-full bg-[#ebd6fa]">
            <div ref={thumb} className="absolute top-0 w-full rounded-full bg-[#ac7be6]" style={{ height: thumbHeight + "%" }} />
          </div>
        )}
      </div>
    </section>
  );
}
