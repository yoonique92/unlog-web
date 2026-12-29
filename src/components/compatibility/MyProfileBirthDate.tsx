"use client";

import { useEffect, useMemo, useState } from "react";

import { parseSavedUser, SAVED_USER_KEY } from "../../lib/user/savedUser";

export default function MyProfileBirthDate() {
  const [savedProfile, setSavedProfile] = useState<string | null>(null);

  useEffect(() => {
    const updateProfile = () => {
      setSavedProfile(localStorage.getItem(SAVED_USER_KEY));
    };

    updateProfile();
    window.addEventListener("storage", updateProfile);
    return () => window.removeEventListener("storage", updateProfile);
  }, []);

  const birthDate = useMemo(() => {
    const user = parseSavedUser(savedProfile);
    if (typeof user?.birthDate !== "string") return null;

    const [year, month, day] = user.birthDate.split("-").map(Number);
    if (!year || !month || !day) return null;

    const calendarLabel = user.calendarType === "lunar" ? "음력" : "양력";
    const timeLabel = user.birthTimeUnknown
      ? "시간 모름"
      : `${user.birthHour}시 ${String(user.birthMinute).padStart(2, "0")}분`;

    return `${year}. ${month}. ${day} (${calendarLabel})\n${timeLabel}`;
  }, [savedProfile]);

  const profileLabel = birthDate ?? (process.env.NEXT_PUBLIC_UNLOG_TEST_TOOLS === "true"
    ? "테스트 정보를\n골라주세요"
    : "로그인 후\n내 정보 불러오기");

  return (
    <span className={`mt-[26px] block whitespace-pre text-center font-medium leading-[1.45] tracking-[-0.03em] text-[#A6A3AC] ${birthDate ? "text-[10px]" : "text-[11px] sm:text-[10px]"}`}>
      {profileLabel}
    </span>
  );
}
