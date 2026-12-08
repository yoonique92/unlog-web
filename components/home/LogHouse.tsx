"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, NotebookPen } from "lucide-react";
import { useRef } from "react";
import { useHomeSceneLayout } from "./useHomeSceneLayout";
import scene from "./HomeFortuneDraw.module.css";
import styles from "./LogHouse.module.css";

export default function LogHouse() {
  const viewportRef = useRef<HTMLElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  useHomeSceneLayout(viewportRef, sceneRef);

  return (
    <section ref={viewportRef} className={`${scene.viewport} ${styles.interior}`} aria-label="로그하우스 내부">
      <div ref={sceneRef} className={scene.scene}>
        <Image src="/image/home/loghouse-interior.webp" alt="" fill preload unoptimized
          sizes="(max-width: 639px) 100vw, 430px" className={scene.background} />
        <div className={`${scene.facilityLabel} ${styles.record}`}>
          <NotebookPen aria-hidden="true" strokeWidth={1.7} />
          <span>오늘의 기록</span>
        </div>
      </div>
      <Link href="/" className={styles.back} aria-label="야외 홈으로 돌아가기">
        <ArrowLeft size={20} strokeWidth={1.8} aria-hidden="true" />
      </Link>
    </section>
  );
}
