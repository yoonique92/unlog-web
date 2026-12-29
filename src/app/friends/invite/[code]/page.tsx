"use client";

import { useParams } from "next/navigation";
import { useState } from "react";

import BirthDateInput, { isValidBirthDate } from "../../../../components/common/BirthDateInput";
import NameInput from "../../../../components/common/NameInput";
import OptionButtons, {
  CALENDAR_OPTIONS,
  GENDER_OPTIONS,
} from "../../../../components/common/OptionButtons";
import InviteDrawing from "../../../../components/friends/InviteDrawing";
import InviteResult, { type InviteCharacter } from "../../../../components/friends/InviteResult";
import { getCharacterImage } from "../../../../lib/friends/inviteCharacter";
import {
  FRIEND_LIMIT_REACHED_CODE,
  FRIEND_LIMIT_REACHED_MESSAGE,
} from "../../../../lib/friends/limit";
import { getSaju } from "../../../../lib/saju";
import { getDayPillarCharacterName } from "../../../../lib/saju/dayPillarCharacter";

type Gender = "male" | "female";

const DRAWING_MS = 3000;

function getRegisterErrorMessage(status: number, code?: string) {
  if (status === 429 || code === FRIEND_LIMIT_REACHED_CODE) return FRIEND_LIMIT_REACHED_MESSAGE;
  if (status === 409 || code === "ALREADY_REGISTERED") {
    return "이미 이 로그 프렌즈에 등록된 캐릭터예요.";
  }
  if (status === 404 || code === "INVALID_INVITE") return "유효하지 않은 초대 링크예요.";
  return null;
}

export default function FriendInvitePage() {
  const params = useParams();
  const code = String(params.code ?? "");
  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [birthHour, setBirthHour] = useState("");
  const [birthMinute, setBirthMinute] = useState("");
  const [timeUnknown, setTimeUnknown] = useState(false);
  const [calendarType, setCalendarType] = useState<"solar" | "lunar">("solar");
  const [gender, setGender] = useState<Gender | "">("");
  const [loading, setLoading] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [character, setCharacter] = useState<InviteCharacter | null>(null);
  const toggleTimeUnknown = () => {
    if (!timeUnknown) {
      setBirthHour("");
      setBirthMinute("");
    }
    setTimeUnknown(!timeUnknown);
  };

  const drawCharacter = async () => {
    if (!name || !isValidBirthDate(birthDate) || !gender) {
      alert("이름, 생년월일, 성별을 입력해주세요.");
      return;
    }
    if (!timeUnknown && Boolean(birthHour) !== Boolean(birthMinute)) {
      alert("태어난 시간을 모두 입력하거나 '모름'을 선택해주세요.");
      return;
    }

    try {
      setLoading(true);

      const hour = birthHour || "12";
      const minute = birthMinute || "0";
      const saju = getSaju(birthDate, hour, minute, calendarType, gender, timeUnknown);
      const dayPillar = `${saju.dayStem}${saju.dayBranch}`;
      const characterName = getDayPillarCharacterName(dayPillar) ?? "";
      const image = getCharacterImage(dayPillar, gender);
      const response = await fetch("/api/friends/invite/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          friend: {
            name,
            birthDate,
            birthHour: hour,
            birthMinute: minute,
            birthTimeUnknown: timeUnknown,
            calendarType,
            gender,
            dayPillar,
            characterName,
            image,
          },
        }),
      });
      const data = await response.json();
      const errorMessage = getRegisterErrorMessage(response.status, data?.code);
      if (errorMessage) {
        alert(errorMessage);
        return;
      }
      // 회원가입 화면까지 넘길 친구 관계 ID가 있어야 등록이 끝난 것으로 본다.
      if (!response.ok || !data?.success || !data.connectionId) {
        throw new Error(data?.error || "친구 등록 실패");
      }

      setCharacter({ connectionId: data.connectionId, dayPillar, characterName, image });
      setDrawing(true);
      setTimeout(() => setDrawing(false), DRAWING_MS);
    } catch (error) {
      console.error("캐릭터 생성 오류:", error);
      alert("캐릭터를 뽑지 못했어요.");
    } finally {
      setLoading(false);
    }
  };

  if (drawing) return <InviteDrawing />;
  if (character) return <InviteResult name={name} {...character} />;

  return (
    <main className="min-h-full bg-[#F5F2FF] px-5 py-10">
      <div className="mx-auto w-full max-w-[390px]">
        {/* 상단 */}
        <div className="text-center">
          <p className="text-[13px] font-bold text-[#8A7BBC]">운로그</p>
          <h1 className="mt-2 text-[25px] font-extrabold tracking-[-0.04em] text-[#241B63]">
            나의 로그 캐릭터는?
          </h1>
          <p className="mt-3 break-keep text-[14px] font-medium leading-[1.7] text-[#706A77]">
            태어난 날의 기운으로
            <br />
            나만의 캐릭터를 뽑아보세요
          </p>
        </div>
        {/* 입력 카드 */}
        <div className="mt-8 rounded-[28px] bg-white px-5 py-6 shadow-[0_10px_30px_rgba(77,60,138,0.08)]">
          {/* 이름 */}
          <NameInput value={name} onChange={setName} />
          {/* 생년월일 */}
          <label className="mt-5 block text-[13px] font-bold text-[#393344]">생년월일</label>
          <BirthDateInput className="mt-2" onChange={setBirthDate} />
          {/* 태어난 시간 */}
          <div className="mt-5 flex items-center justify-between">
            <label className="text-[13px] font-bold text-[#393344]">태어난 시간</label>
            <button
              type="button"
              onClick={toggleTimeUnknown}
              className={`rounded-full border px-[11px] py-[4px] text-[11px] font-bold transition ${
                timeUnknown
                  ? "border-[#7659E6] bg-[#F0EBFF] text-[#6045D0]"
                  : "border-[#DED8EA] bg-white text-[#918B99]"
              }`}
            >
              모름
            </button>
          </div>
          {/* 시간 */}
          <div className="mt-2 grid grid-cols-2 gap-2">
            {[
              { placeholder: "시", max: 23, value: birthHour, onChange: setBirthHour },
              { placeholder: "분", max: 59, value: birthMinute, onChange: setBirthMinute },
            ].map(({ placeholder, max, value, onChange }) => (
              <input
                key={placeholder}
                type="number"
                min="0"
                max={max}
                disabled={timeUnknown}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                className={`rounded-[14px] border px-4 py-[12px] text-center text-[15px] outline-none transition ${
                  timeUnknown
                    ? "cursor-not-allowed border-[#ECE8F1] bg-[#F3F1F5] text-[#BBB6C0]"
                    : "border-[#E5E0F2] bg-[#FAF9FD] text-[#393344] focus:border-[#8068E7]"
                }`}
              />
            ))}
          </div>

          {timeUnknown && (
            <p className="mt-[6px] text-[11px] font-medium text-[#918B99]">
              태어난 시간을 몰라도 캐릭터를 뽑을 수 있어요.
            </p>
          )}

          {/* 달력 기준 */}
          <p className="mt-5 text-[13px] font-bold text-[#393344]">달력 기준</p>
          <OptionButtons
            options={CALENDAR_OPTIONS}
            selected={calendarType}
            onSelect={setCalendarType}
          />
          {/* 성별 */}
          <label className="mt-5 block text-[13px] font-bold text-[#393344]">성별</label>
          <OptionButtons options={GENDER_OPTIONS} selected={gender} onSelect={setGender} />
          {/* 캐릭터 뽑기 */}
          <button
            type="button"
            disabled={loading}
            onClick={drawCharacter}
            className="mt-7 w-full rounded-[16px] bg-[#654AE7] px-4 py-[14px] text-[15px] font-extrabold text-white shadow-[0_6px_18px_rgba(101,74,231,0.20)] disabled:opacity-50"
          >
            {loading ? "내 캐릭터를 준비하고 있어요..." : "내 캐릭터 뽑아보기"}
          </button>
        </div>
      </div>
    </main>
  );
}
