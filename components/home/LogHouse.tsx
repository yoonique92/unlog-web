"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, NotebookPen } from "lucide-react";
import { useRef, useState } from "react";
import { useHomeSceneLayout } from "./useHomeSceneLayout";
import scene from "./HomeFortuneDraw.module.css";
import styles from "./LogHouse.module.css";
import DiaryDialog from "../diary/DiaryDialog";
import type { Entries } from "../diary/model";

export default function LogHouse() {
  // Deliberately ephemeral UI test data: no storage, API or account association.
  const [entries, setEntries] = useState<Entries>({});
  const [open, setOpen] = useState(false);
  const recordRef = useRef<HTMLButtonElement>(null);
  const viewportRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  useHomeSceneLayout(viewportRef, sceneRef);

  return (
    <section ref={viewportRef} className={`${scene.viewport} ${styles.interior}`} aria-label="로그하우스 내부">
      <div ref={sceneRef} className={scene.scene}>
        <Image src="/image/home/loghouse-interior.webp" alt="" fill preload unoptimized
          sizes="(max-width: 639px) 100vw, 430px" className={scene.background} />
        <button type="button" ref={recordRef} className={`${scene.facilityLabel} ${styles.record}`} onClick={() => setOpen(true)}>
          <NotebookPen aria-hidden="true" strokeWidth={1.7} />
          <span>오늘의 기록</span>
        </button>
      </div>
      <Link href="/" className={styles.back} aria-label="야외 홈으로 돌아가기">
        <ArrowLeft size={20} strokeWidth={1.8} aria-hidden="true" />
      </Link>
      {open && <DiaryDialog entries={entries} opener={recordRef} onClose={() => setOpen(false)}
        onSave={(date, entry) => setEntries(current => ({ ...current, [date]: entry }))}
        onDelete={date => setEntries(current => { const next = { ...current }; delete next[date]; return next; })}
        onExamples={samples => setEntries(current => ({ ...samples, ...current }))} />}
    </section>
  );
}
