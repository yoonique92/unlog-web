"use client";

import Image from "next/image";
import { ArrowRight, X } from "../common/icons";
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
    // showModal/autofocus can inherit :focus-visible on touch browsers.
    // Preserve opening via keyboard, and track Tab/pointer input in this modal only.
    dialog.dataset.keyboardFocus = String(opener?.matches(":focus-visible") ?? false);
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
      onKeyDownCapture={(event) => {
        if (event.key === "Tab") event.currentTarget.dataset.keyboardFocus = "true";
      }}
      onPointerDownCapture={(event) => { event.currentTarget.dataset.keyboardFocus = "false"; }}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
    >
      <div className={styles.composition}>
        <div className={styles.artwork} aria-hidden="true">
          <span className={styles.glow} />
          <Image
            src="/image/home/fortune-result-orb.webp"
            alt=""
            width={1254}
            height={1254}
            unoptimized
            loading="eager"
            className={styles.orbImage}
          />
          {[styles.starOne, styles.starTwo, styles.starThree, styles.starFour].map((position) => (
            <svg
              key={position}
              className={`${styles.star} ${position}`}
              viewBox="0 0 24 24"
              focusable="false"
            >
              <path d="M12 1.5C13.2 1.5 13.2 7.8 15.4 9.1S22.5 10.8 22.5 12s-5 1.7-7.1 2.9S13.2 22.5 12 22.5s-1.2-6.3-3.4-7.6S1.5 13.2 1.5 12s5-1.7 7.1-2.9S10.8 1.5 12 1.5Z" />
            </svg>
          ))}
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
