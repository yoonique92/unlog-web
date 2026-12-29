"use client";

import { useEffect, useState } from "react";

import SajuDashboard from "../../components/saju/SajuDashboard";
import { readSavedUser } from "../../lib/user/savedUser";
import type { UnlogUser } from "../../lib/user/user";

const dashboardPreviewUser: UnlogUser = {
  name: "나",
  birthDate: "2000-01-01",
  birthHour: 12,
  birthMinute: 0,
  calendarType: "solar",
  gender: "female",
};

export default function SajuPage() {
  const [savedUser, setSavedUser] = useState<UnlogUser>(dashboardPreviewUser);

  useEffect(() => {
    const user = readSavedUser();
    if (user) queueMicrotask(() => setSavedUser(user));
  }, []);

  return (
    <SajuDashboard
      user={savedUser}
      bannerImage="/image/saju/saju-story-banner-v9.webp"
    />
  );
}
