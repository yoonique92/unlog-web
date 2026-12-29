"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import {
  getDevelopmentSampleFriends,
  parseDevelopmentMockFriendCount,
} from "../../lib/friends/developmentPreview";
import {
  getFriendRelationship,
  type FourPillars,
  type FriendRelationshipResult,
} from "../../lib/friends/friendRelationship";
import { FRIEND_LIMIT_REACHED_MESSAGE, MAX_STORED_FRIENDS } from "../../lib/friends/limit";
import {
  createDevelopmentMockFriends,
  fiveElementSampleFriends,
  type FriendCharacter,
} from "../../lib/friends/sampleFriends";
import { getTodaySaju } from "../../lib/today/today";
import { readSavedUser } from "../../lib/user/savedUser";
import { getUserSaju } from "../../lib/user/userSaju";
import { ChevronRight } from "../common/icons";
import FriendDeletePopup from "./FriendDeletePopup";
import FriendGrid from "./FriendGrid";
import FriendInvitePopup from "./FriendInvitePopup";
import FriendMatchPopup from "./FriendMatchPopup";

type ApiFriend = FriendCharacter & { connectionId: string };
type FriendMatch = { friend: FriendCharacter; relationship: FriendRelationshipResult };
type MySaju = { dayPillar: string; pillars?: FourPillars };

const isDevelopmentEnvironment = process.env.NODE_ENV === "development";
const isPagesPreview = process.env.NEXT_PUBLIC_UNLOG_PAGES === "true";

const sampleFriends = getDevelopmentSampleFriends({
  isDevelopment: isDevelopmentEnvironment || isPagesPreview,
  sampleFriends: fiveElementSampleFriends,
});

// 내 사주 정보가 없을 때 궁합 계산에 쓰는 기본 일주
const DEFAULT_MY_SAJU: MySaju = { dayPillar: "갑자" };

export default function FriendsWorld() {
  const router = useRouter();
  const [mySaju, setMySaju] = useState(DEFAULT_MY_SAJU);
  const [friends, setFriends] = useState<FriendCharacter[]>(sampleFriends);
  const [storedFriendCount, setStoredFriendCount] = useState(0);
  const [selectedFriend, setSelectedFriend] = useState<FriendMatch | null>(null);
  const [deleteTargetFriend, setDeleteTargetFriend] = useState<FriendCharacter | null>(null);
  const [inviteLink, setInviteLink] = useState("");
  const [creatingInvite, setCreatingInvite] = useState(false);

  useEffect(() => {
    try {
      const saju = getUserSaju(readSavedUser());
      if (!saju) return;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저에 저장된 정보는 첫 화면을 그린 뒤에만 읽을 수 있다
      setMySaju({ dayPillar: `${saju.dayStem}${saju.dayBranch}`, pillars: saju.pillars });
    } catch (error) {
      console.error("로그 프렌즈 사용자 사주 계산 오류:", error);
    }
  }, []);

  // 처음 들어왔을 때와 다른 화면에서 돌아왔을 때 친구 목록을 불러온다.
  useEffect(() => {
    if (isPagesPreview) return;

    const mockCount = parseDevelopmentMockFriendCount(
      window.location.search,
      isDevelopmentEnvironment,
    );

    const loadFriends = async () => {
      if (mockCount !== null) {
        setStoredFriendCount(0);
        setFriends(createDevelopmentMockFriends(mockCount));
        return;
      }

      try {
        const response = await fetch("/api/friends", { cache: "no-store" });

        // 비로그인 사용자는 서버에 저장된 친구가 없는 정상 상태다.
        // 401을 console.error로 기록하면 Next.js 개발 오류 오버레이가 뜬다.
        if (response.status === 401) {
          setStoredFriendCount(0);
          setFriends(sampleFriends);
          return;
        }
        if (!response.ok) {
          console.error("친구 목록을 불러오지 못했어요.");
          return;
        }

        const data: { friends: ApiFriend[] } = await response.json();
        setStoredFriendCount(data.friends.length);
        setFriends([
          ...sampleFriends,
          ...data.friends.filter((friend) => friend.dayPillar && friend.image),
        ]);
      } catch (error) {
        console.error("친구 목록 로딩 오류:", error);
      }
    };

    queueMicrotask(loadFriends);
    window.addEventListener("focus", loadFriends);
    return () => window.removeEventListener("focus", loadFriends);
  }, []);

  const today = getTodaySaju();
  const matches = useMemo<FriendMatch[]>(
    () =>
      friends.map((friend) => ({
        friend,
        relationship: getFriendRelationship({
          myDayPillar: mySaju.dayPillar,
          friendDayPillar: friend.dayPillar,
          myPillars: mySaju.pillars,
          friendPillars: friend.pillars,
          todayStem: today.stem,
          todayBranch: today.branch,
        }),
      })),
    [friends, mySaju, today.stem, today.branch],
  );
  const bestMatch = matches.reduce<FriendMatch | null>(
    (best, match) =>
      !best || match.relationship.todayChemistryScore > best.relationship.todayChemistryScore
        ? match
        : best,
    null,
  );

  const deleteFriend = async () => {
    if (!deleteTargetFriend) return;

    if (deleteTargetFriend.connectionId) {
      const response = await fetch(
        `/api/friends?connectionId=${encodeURIComponent(deleteTargetFriend.connectionId)}`,
        { method: "DELETE" },
      );

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        alert(data?.error || "친구를 삭제하지 못했어요.");
        return;
      }
      setStoredFriendCount((count) => Math.max(0, count - 1));
    }

    setFriends((current) => current.filter((friend) => friend.id !== deleteTargetFriend.id));
    setDeleteTargetFriend(null);
    setSelectedFriend(null);
  };

  const createInvite = async () => {
    if (isPagesPreview) {
      alert("친구 초대는 계정 연결 후 이용할 수 있어요. 지금은 예시 친구 목록을 둘러보세요.");
      return;
    }
    if (storedFriendCount >= MAX_STORED_FRIENDS) {
      alert(FRIEND_LIMIT_REACHED_MESSAGE);
      return;
    }

    try {
      setCreatingInvite(true);
      const response = await fetch("/api/friends/invite", { method: "POST" });

      if (response.status === 401) {
        alert("로그인이 필요해요.");
        router.push("/login");
        return;
      }
      if (!response.ok) throw new Error("초대 링크 생성 실패");

      const { code } = await response.json();
      setInviteLink(`${window.location.origin}/friends/invite/${code}`);
    } catch (error) {
      console.error("초대 링크 생성 오류:", error);
      alert("초대 링크를 만들지 못했어요.");
    } finally {
      setCreatingInvite(false);
    }
  };

  const goToRelationshipDetail = (friend: FriendCharacter) => {
    const params = new URLSearchParams({
      name: friend.name,
      dayPillar: friend.dayPillar,
      image: friend.image,
      ...(friend.pillars ? { pillars: JSON.stringify(friend.pillars) } : {}),
    });

    router.push(`/friends/relationship?${params}`);
  };

  return (
    <main className="relative flex flex-col justify-between [container-type:inline-size]">
      {/* 단상 중심(1096/1518)을 기준으로 배경과 캐릭터를 하단에 정렬합니다. */}
      <section className="relative min-h-[max(82cqw,calc(73.8cqw_+_50px))] max-h-[115cqw] w-full flex-[0.89_0_0px] [container-type:inline-size]">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <Image
            src="/image/friends/logfriends-sunlight.webp"
            alt=""
            width={1036}
            height={1518}
            unoptimized
            loading="eager"
            draggable={false}
            className="pointer-events-none absolute bottom-[-18.2cqw] left-0 h-auto w-full select-none"
            style={{
              maskImage:
                "linear-gradient(to bottom, black 78%, rgba(0,0,0,0.94) 79.5%, rgba(0,0,0,0.52) 82.3%, rgba(0,0,0,0.1) 85%, transparent 87%)",
            }}
          />
        </div>
        {/* 신미 원본의 발끝(1217/1254)을 단상 윗면 중앙에 맞춥니다. */}
        <div className="pointer-events-none absolute bottom-[21.4cqw] left-1/2 aspect-square w-[38%] -translate-x-1/2 select-none">
          <div
            aria-hidden="true"
            className="absolute bottom-[1%] left-1/2 h-[6%] w-[54%] -translate-x-1/2 rounded-full bg-[#995930]/25 blur-[0.7cqw]"
          />
          <Image
            src="/image/home/shinmi-outdoor.webp"
            alt="신미 캐릭터"
            width={1254}
            height={1254}
            unoptimized
            loading="eager"
            draggable={false}
            className="relative size-full object-contain"
          />
        </div>
        <div className="absolute right-4 top-[6px] z-40">
          <button
            type="button"
            onClick={createInvite}
            disabled={creatingInvite}
            className="flex min-h-[44px] items-center justify-center px-1 disabled:opacity-60"
          >
            <span className="rounded-full bg-linear-to-b from-[#a585e0] to-[#9776d5] px-[11px] py-2 text-[10.5px] leading-[15px] font-bold whitespace-nowrap text-white shadow-[0_2px_4px_#6847a31a] active:brightness-95">
              {creatingInvite ? "링크 만드는 중..." : "+ 친구 초대"}
            </span>
          </button>
        </div>
        <div className="absolute bottom-[60cqw] flex w-full flex-col items-center gap-[2.2cqw] text-[#542E20]">
          <h1 className="text-[5.76cqw] leading-none font-bold tracking-[-0.04em]">
            오늘의 찰떡 궁합
          </h1>
          {bestMatch && (
            <span
              className="max-w-[65%] truncate rounded-full bg-[#fffaf0]/90 px-[13px] text-[11px] leading-[clamp(19px,5.8cqw,24px)] font-semibold text-[#542E20] shadow-[0_1px_3px_#79594312]"
              title={bestMatch.friend.name}
            >
              {bestMatch.friend.name}
            </span>
          )}
        </div>
        {bestMatch && (
          <button
            type="button"
            onClick={() => goToRelationshipDetail(bestMatch.friend)}
            className="absolute left-1/2 top-[calc(100%_-_10cqw)] z-40 flex h-[9.5cqw] min-h-[34px] w-[41.4%] -translate-x-1/2 items-center justify-center gap-[0.32em] rounded-full bg-linear-to-b from-[#a481e5] to-[#9069d1] px-2 text-[clamp(12.5px,4.05cqw,17.6px)] leading-none font-bold whitespace-nowrap text-white shadow-[0_3px_7px_#67419d26] active:brightness-95"
          >
            <span>궁합 확인하기</span>
            <ChevronRight aria-hidden="true" className="size-[1em] shrink-0" strokeWidth={2.5} />
          </button>
        )}
      </section>
      <FriendGrid matches={matches} best={bestMatch} onSelect={setSelectedFriend} />
      {inviteLink && (
        <FriendInvitePopup inviteLink={inviteLink} onClose={() => setInviteLink("")} />
      )}
      {selectedFriend && (
        <FriendMatchPopup
          {...selectedFriend}
          onClose={() => setSelectedFriend(null)}
          onOpenDetail={goToRelationshipDetail}
          onDelete={setDeleteTargetFriend}
        />
      )}
      {deleteTargetFriend && (
        <FriendDeletePopup
          name={deleteTargetFriend.name}
          onClose={() => setDeleteTargetFriend(null)}
          onConfirm={deleteFriend}
        />
      )}
    </main>
  );
}
