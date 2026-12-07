"use client";

import Image from "next/image";
import { ArrowRight, X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import styles from "./HomeFortuneResult.module.css";

type Props = {
  children: ReactNode;
  onClose: () => void;
  onDetails: () => void;
  returnFocusRef: RefObject<HTMLButtonElement | null>;
};

export default function HomeFortuneResult({ children, onClose, onDetails, returnFocusRef }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const resultId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const overflow = document.body.style.overflow;
    const opener = returnFocusRef.current;
    document.body.style.overflow = "hidden";
    // Native modal dialogs make the entire page inert, trap focus, and restore
    // focus to the opener on close, including when rendered in the app frame.
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, [returnFocusRef]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby={titleId}
      aria-describedby={resultId}
      aria-modal="true"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
    >
      <div className={styles.composition}>
        <div className={styles.artwork} aria-hidden="true">
          <Image
            src="/image/home/fortune-result-orb.png"
            alt=""
            width={1254}
            height={1254}
            unoptimized
            loading="eager"
            className={styles.orbImage}
          />
          <span className={styles.star}>✦</span>
          <span className={styles.star}>✦</span>
          <span className={styles.star}>✦</span>
        </div>
        <div className={styles.card}>
          <button type="button" className={styles.close} onClick={onClose} aria-label="운세 결과 닫기" autoFocus>
            <X size={20} strokeWidth={1.8} aria-hidden="true" />
          </button>
          <p className={styles.eyebrow}>TODAY&apos;S LUCK</p>
          <h2 id={titleId} className={styles.title}>오늘의 운세</h2>
          <div id={resultId} className={styles.result}>{children}</div>
          <button type="button" className={styles.details} onClick={onDetails}>
            자세히 보기 <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
    </dialog>
  );
}
