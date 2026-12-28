import { ArrowUpDown, Search, X } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";

type Entry = {
  friend: { id: string | number; name: string; image: string };
  relationship: { todayChemistryScore: number };
};

function Crown() {
  return (
    <svg aria-hidden="true" viewBox="0 0 36 26" className="absolute -top-[19%] left-1/2 z-10 w-[43%] -translate-x-1/2 drop-shadow-sm">
      <linearGradient id="friend-gold" x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#ffb732"/><stop offset=".52" stopColor="#ffec86"/><stop offset="1" stopColor="#ef920e"/>
      </linearGradient>
      <g fill="url(#friend-gold)" stroke="#e69719" strokeWidth=".45">
        <path d="M4 7Q14 18 18 3Q22 18 32 7L29 21H7Z"/>
        <rect x="6" y="19" width="24" height="5" rx="2.5"/>
        <circle cx="4" cy="7" r="3"/><circle cx="18" cy="4" r="3"/><circle cx="32" cy="7" r="3"/>
      </g>
    </svg>
  );
}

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
  const icon = "grid size-[8.5cqw] place-items-center rounded-full bg-gradient-to-b from-white to-[#faecf7] text-[#a476db] shadow-[0_2px_4px_#81567130]";
  function toggleSearch() {
    setQuery("");
    setSearching(!searching);
  }

  return (
    <section aria-label="친구 목록" className="relative z-30 mt-[4%] flex-1 rounded-t-[7cqw] border-t border-white bg-linear-to-b from-[#fff6fc] to-[#fceef8] pb-3 text-[#5e382b] [container-type:inline-size]">
      <div className="flex h-[14cqw] items-center gap-1 px-[5cqw]">
        {searching ? (
          <input autoFocus type="search" aria-label="친구 이름 검색" placeholder="친구 이름 검색"
            className="min-w-0 flex-1 rounded-full bg-white px-3 py-1 text-base outline-[#c799ed]"
            value={query} onChange={e => setQuery(e.target.value)}
            onKeyDown={e => { if (e.key === "Escape") toggleSearch(); }} />
        ) : (
          <h2 className="flex-1 text-[5.2cqw] font-extrabold tracking-tight">
            친구 <span className="text-[#a77adf]">{matches.length}</span>
          </h2>
        )}
        <button type="button" aria-label={searching ? "검색 닫기" : "친구 검색"} onClick={toggleSearch} className="grid size-[11cqw] place-items-center">
          <span className={icon}>{searching ? <X size="58%" /> : <Search size="58%" strokeWidth={3} />}</span>
        </button>
        <label className="relative grid size-[11cqw] place-items-center rounded-full focus-within:ring-2 focus-within:ring-purple-300">
          <span className={icon}><ArrowUpDown size="58%" strokeWidth={3} /></span>
          <select aria-label="친구 정렬" value={order} onChange={e => setOrder(e.target.value)} className="absolute inset-0 w-full cursor-pointer text-base opacity-0">
            <option value="default">기본 순</option>
            <option value="name">이름 순</option>
            <option value="score">오늘 궁합 높은 순</option>
          </select>
        </label>
      </div>
      <div key={JSON.stringify([query, order, matches.length])} className="relative">
        <div className="grid h-[60cqw] auto-rows-[30cqw] grid-cols-4 overflow-y-auto px-[3.5cqw] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onScroll={({ currentTarget: el }) => {
            if (!thumb.current) return;
            const offset = Math.max(0, Math.min(el.scrollTop, el.scrollHeight - el.clientHeight));
            thumb.current.style.top = (100 * offset / el.scrollHeight) + "%";
          }}>
          {visible.map(match => (
            <button key={match.friend.id} type="button" onClick={() => onSelect(match)}
              aria-label={match.friend.name + (match === best ? ", 오늘의 찰떡 친구" : "")}
              className="flex min-w-0 flex-col items-center pt-[3.4cqw] focus-visible:outline-offset-[-3px] active:scale-95">
              <span className="relative size-[19cqw]">
                {match === best && <Crown />}
                <span className="block size-full overflow-hidden rounded-full border-2 border-white bg-[#fffafd] shadow-[0_3px_5px_#96607030,inset_0_-3px_8px_#f6deed]">
                  <Image src={match.friend.image} alt={match.friend.name} width={160} height={160} draggable={false}
                    className="size-full translate-y-[12%] scale-[1.24] object-contain" />
                </span>
              </span>
              <span className="mt-[1cqw] max-w-full truncate px-1 text-[4cqw] leading-tight font-extrabold">{match.friend.name}</span>
            </button>
          ))}
          {!visible.length && <p role="status" className="col-span-4 self-center text-center text-sm">{matches.length ? "검색 결과가 없어요." : "친구를 초대해 보세요."}</p>}
        </div>
        {rows > 2 && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-[3%] right-[2%] w-[1.6cqw] rounded-full bg-[#ebd6fa]">
            <div ref={thumb} className="absolute top-0 w-full rounded-full bg-[#ac7be6]" style={{ height: 200 / rows + "%" }} />
          </div>
        )}
      </div>
    </section>
  );
}
