"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, LockKeyhole, X } from "../common/icons";
import fortune from "../home/HomeFortuneResult.module.css";
import styles from "./DiaryDialog.module.css";
import { calendarDays, characters, dayLabel, examples, kstDay, kstQuestion, limitStory, moods, shiftMonth, type Entries, type Entry } from "./model";

type Props = { entries: Entries; onSave: (date: string, entry: Entry) => void; onDelete: (date: string) => void; onExamples: (entries: Entries) => void; onClose: () => void; opener: RefObject<HTMLButtonElement | null> };
export default function DiaryDialog({ entries, onSave, onDelete, onExamples, onClose, opener }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const composing = useRef(false);
  const title = useId();
  const baseId = useId();
  const [today, setToday] = useState(kstDay);
  const [question, setQuestion] = useState(kstQuestion);
  const [tab, setTab] = useState<"write" | "history">(() => entries[kstDay()] ? "history" : "write");
  const [month, setMonth] = useState(() => kstDay().slice(0, 7));
  const [selected, setSelected] = useState(kstDay);
  const [editing, setEditing] = useState<string | null>(null);
  const [mood, setMood] = useState<number | null>(() => entries[kstDay()]?.mood ?? null);
  const [story, setStory] = useState(() => entries[kstDay()]?.story ?? "");
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);
  const body = useRef<HTMLDivElement>(null);
  const resizeDialog = useRef<(() => void) | null>(null);
  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    const trigger = opener.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    d.dataset.keyboardFocus = String(trigger?.matches(":focus-visible") ?? false);
    const frame = trigger?.closest(".app-frame");
    const resize = () => {
      const r = frame?.getBoundingClientRect();
      const v = window.visualViewport;
      const height = v?.height ?? window.innerHeight;
      d.style.setProperty("--log-width", `${Math.min((r?.width ?? window.innerWidth) * .84, 360)}px`);
      const header = d.querySelector<HTMLElement>("header");
      // The tabs are 4.75px shorter visually; retain the original header height for panel sizing only.
      const headerHeight = header ? Math.round(parseFloat(getComputedStyle(header).height) + 4.75) : 0;
      const artwork = d.querySelector<HTMLElement>("[data-asset-slot]");
      const artworkHeight = artwork?.offsetHeight ?? 0;
      const overhang = artworkHeight * .5;
      const naturalHeight = headerHeight + (body.current?.scrollHeight ?? 0) + overhang + 2;
      // Reconstruct the previous rendering with the 10% larger book, then reduce only its panel to 2/3.
      const previousArtworkHeight = artworkHeight / .9;
      const previousNaturalHeight = naturalHeight + previousArtworkHeight - artworkHeight;
      const availableHeight = Math.max(0, height - 24);
      const previousHeight = Math.min(previousNaturalHeight, 780, availableHeight) * .91;
      const targetPanelHeight = Math.max(0, previousHeight - previousArtworkHeight * .5) * 2 / 3;
      // Keep a usable scroll window below the fixed header when a keyboard leaves very little space.
      const minimumPanelHeight = headerHeight + 2 + 46;
      const panelHeight = Math.min(Math.max(targetPanelHeight, minimumPanelHeight), Math.max(0, availableHeight - overhang));
      d.style.setProperty("--log-panel-height", `${panelHeight}px`);
      d.style.setProperty("--log-height", `${panelHeight + overhang}px`);
      d.style.left = `${r ? r.left + r.width / 2 : window.innerWidth / 2}px`;
      d.style.top = `${(v?.offsetTop ?? 0) + height / 2}px`;
    };
    resizeDialog.current = resize;
    d.showModal(); resize();
    const observer = new ResizeObserver(resize);
    if (frame) observer.observe(frame);
    const header = d.querySelector("header");
    if (header) observer.observe(header);
    // 글꼴이 늦게 도착하면 글 높이가 달라지므로 팝업 크기를 다시 잰다.
    document.fonts?.addEventListener("loadingdone", resize);
    window.addEventListener("resize", resize);
    window.visualViewport?.addEventListener("resize", resize);
    window.visualViewport?.addEventListener("scroll", resize);
    const refreshDay = () => { const now = new Date(); setToday(kstDay(now)); setQuestion(kstQuestion(now)); };
    let timer: number;
    const tick = () => { refreshDay(); timer = window.setTimeout(tick, 60000 - Date.now() % 60000); };
    timer = window.setTimeout(tick, 60000 - Date.now() % 60000);
    window.addEventListener("focus", refreshDay);
    document.addEventListener("visibilitychange", refreshDay);
    return () => {
      resizeDialog.current = null;
      d.close(); observer.disconnect(); document.body.style.overflow = overflow; trigger?.focus();
      document.fonts?.removeEventListener("loadingdone", resize);
      window.removeEventListener("resize", resize);
      window.visualViewport?.removeEventListener("resize", resize);
      window.visualViewport?.removeEventListener("scroll", resize);
      window.clearTimeout(timer); window.removeEventListener("focus", refreshDay);
      document.removeEventListener("visibilitychange", refreshDay);
    };
  }, [opener]);
  useLayoutEffect(() => { resizeDialog.current?.(); });
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  useLayoutEffect(() => {
    // Reset only after a tab/editor transition has committed, never on date selection.
    if (body.current) body.current.scrollTop = 0;
  }, [tab, editing]);
  const changeTab = (next: "write" | "history") => {
    setTab(next); setEditing(null); setConfirmDelete(false); setError("");
    if (next === "write") {
      setEditing(null); setMood(entries[today]?.mood ?? null); setStory(entries[today]?.story ?? "");
    }
  };
  const save = async () => {
    if (mood === null || busy.current || composing.current) return;
    busy.current = true; setSaving(true); setError("");
    const date = editing ?? today;
    try {
      if (!editing && date !== kstDay()) throw new Error("날짜가 바뀌었어. 팝업을 다시 열어 줘.");
      if (date > kstDay()) throw new Error("미래 날짜에는 기록할 수 없어.");
      await Promise.resolve(onSave(date, { mood, story: limitStory(story), sample: entries[date]?.sample }));
      setMonth(date.slice(0, 7)); setSelected(date); setTab("history"); setEditing(null); setConfirmDelete(false);
      setNotice("오늘의 소중한 하루를 기록했어!");
    } catch (e) { setError(e instanceof Error ? e.message : "기록하지 못했어. 작성한 내용은 그대로야. 다시 시도해 줘."); }
    finally { busy.current = false; setSaving(false); }
  };
  const selectedEntry = entries[selected];
  const privacy = <p className={styles.privacy}><LockKeyhole size={12} aria-hidden="true" />나만 볼 수 있는 소중한 기록이에요.</p>;
  const writing = tab === "write" || editing !== null;
  return (
    <dialog ref={dialog} className={`${fortune.modal} ${styles.modal}`} aria-labelledby={title}
      onCancel={e => { e.preventDefault(); onClose(); }}
      onKeyDownCapture={e => { if (e.key === "Tab") e.currentTarget.dataset.keyboardFocus = "true"; }}
      onPointerDownCapture={e => { e.currentTarget.dataset.keyboardFocus = "false"; }}>
      <div className={`${fortune.composition} ${styles.shell}`}>
        <div className={styles.artwork} aria-hidden="true" data-asset-slot="diary">
          <Image src="/image/home/diary-popup.webp" alt="" width={1237} height={772} unoptimized loading="eager" className={styles.diaryImage} />
        </div>
        <div className={styles.panel}>
        <header className={styles.header}>
          <button type="button" className={fortune.close} onClick={onClose} aria-label="기록 팝업 닫기" autoFocus><X size={20} strokeWidth={1.8} /></button>
          <p className={fortune.eyebrow}>TODAY&apos;S LOG</p>
          <h2 id={title} className={styles.title}>오늘의 기록</h2>
          <div className={styles.tabs} role="tablist" aria-label="기록 메뉴" onKeyDown={e => {
            if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
              e.preventDefault(); const next = e.key === "Home" ? "write" : e.key === "End" ? "history" : tab === "write" ? "history" : "write";
              changeTab(next); dialog.current?.querySelector<HTMLButtonElement>(`#${CSS.escape(`${baseId}-${next}`)}`)?.focus();
            }
          }}>
            {(["write", "history"] as const).map((name, i) => <button type="button" role="tab" key={name} id={`${baseId}-${name}`} aria-selected={tab === name} aria-controls={`${baseId}-panel`} tabIndex={tab === name ? 0 : -1} onClick={() => changeTab(name)}>{i === 0 ? "오늘의 기록" : "지난 기록"}</button>)}
          </div>
        </header>
        <div ref={body} className={styles.body} role="tabpanel" id={`${baseId}-panel`} aria-labelledby={`${baseId}-${tab}`}>
          <p className={styles.demo}>UI 테스트 모드 · 이 화면을 떠나거나 새로고침하면 기록이 사라져요. 실제 개인정보는 입력하지 마세요. 서버·브라우저 저장소에 저장되지 않아요.</p>
          <p role="status" className={styles.notice}>{notice}</p>
          {writing ? <>
            <p className={styles.date}>{dayLabel(editing ?? today)}</p>
            <h3 className={styles.question}>{editing ? "이날의 기록 수정" : question}</h3>
            <div className={styles.moods} ref={strip} role="radiogroup" aria-label="오늘의 기분 (필수)" aria-required="true" onScroll={e => {
              const el = e.currentTarget; setProgress(el.scrollLeft / Math.max(1, el.scrollWidth - el.clientWidth));
            }}>
              {moods.map((m, i) => <label className={styles.mood} key={m.label} data-selected={mood === i}>
                <input type="radio" name={`${baseId}-mood`} value={i} checked={mood === i} onChange={() => setMood(i)} onFocus={e => e.currentTarget.parentElement?.scrollIntoView?.({ block: "nearest", inline: "nearest" })} />
                <span className={styles.emoji} aria-hidden="true">{m.emoji}</span><span>{m.label}</span>
              </label>)}
            </div>
            <div className={styles.scrollTools}>
              <button type="button" aria-label="이전 감정 보기" onClick={() => strip.current?.scrollBy({ left: -(strip.current?.clientWidth ?? 0) * .75, behavior: "auto" })}><ChevronLeft size={16} /></button>
              <span className={styles.track} aria-hidden="true"><span style={{ left: `${progress * 60}%` }} /></span>
              <button type="button" aria-label="다음 감정 보기" onClick={() => strip.current?.scrollBy({ left: (strip.current?.clientWidth ?? 0) * .75, behavior: "auto" })}><ChevronRight size={16} /></button>
            </div>
            <label className={styles.storyLabel} htmlFor={`${baseId}-story`}>오늘의 이야기 <small>선택 입력</small></label>
            <div className={styles.inputBox}>
              <textarea id={`${baseId}-story`} rows={4} value={story} placeholder="오늘은 어떤 하루였어? 특별하지 않은 하루도 좋아. 너만의 이야기를 남겨 봐!"
                onCompositionStart={() => { composing.current = true; }} onCompositionEnd={e => { composing.current = false; setStory(limitStory(e.currentTarget.value)); }}
                onChange={e => setStory(composing.current ? e.target.value : limitStory(e.target.value))} aria-describedby={`${baseId}-count`} />
              <span id={`${baseId}-count`}>{characters(story).length}/300</span>
            </div>
            {error && <p role="alert">{error}</p>}
            <button type="button" className={`${fortune.details} ${styles.save}`} disabled={mood === null || saving} onClick={() => void save()}>{saving ? "기록 중…" : editing ? "수정 저장" : "기록하기"}</button>
            {editing && <button type="button" className={styles.textButton} onClick={() => { setEditing(null); setError(""); }}>수정 취소</button>}
            {privacy}
          </> : <>
            <div className={styles.monthBar}>
              <button type="button" aria-label="이전 달" onClick={() => { setMonth(shiftMonth(month, -1)); setSelected(`${shiftMonth(month, -1)}-01`); setConfirmDelete(false); }}><ChevronLeft size={20} /></button>
              <h3>{Number(month.slice(0, 4))}년 {Number(month.slice(5))}월</h3>
              <button type="button" aria-label="다음 달" disabled={month >= today.slice(0, 7)} onClick={() => { setMonth(shiftMonth(month, 1)); setSelected(`${shiftMonth(month, 1)}-01`); setConfirmDelete(false); }}><ChevronRight size={20} /></button>
            </div>
            <div className={styles.weekdays} aria-hidden="true">{"일월화수목금토".split("").map(d => <span key={d}>{d}</span>)}</div>
            <div className={styles.calendar} aria-label={`${Number(month.slice(0, 4))}년 ${Number(month.slice(5))}월 기록 캘린더`}>
              {calendarDays(month).map((date, i) => date ? <button type="button" key={date} disabled={date > today} aria-label={`${dayLabel(date)}${entries[date] ? ` ${moods[entries[date].mood].label} 기록 있음` : " 기록 없음"}`} aria-pressed={selected === date} aria-current={date === today ? "date" : undefined} onClick={() => { setSelected(date); setConfirmDelete(false); }}>
                <span>{Number(date.slice(-2))}</span><span aria-hidden="true">{entries[date] ? moods[entries[date].mood].emoji : ""}</span>
              </button> : <span key={`blank-${i}`} />)}
            </div>
            <p className={styles.count}>이번 달 {Object.keys(entries).filter(d => d.startsWith(month)).length}개의 소중한 하루를 기록했어!</p>
            <section className={styles.entry} aria-label="선택한 날짜의 기록">
              <div className={styles.entryHeader}>
                <h4>{dayLabel(selected)}</h4>
                {selectedEntry && <span className={styles.entryMood}>{moods[selectedEntry.mood].emoji} {moods[selectedEntry.mood].label}</span>}
              </div>
              {selectedEntry ? <>
                {selectedEntry.sample && <small>가상 예시</small>}
                <h5>이날의 이야기</h5><p className={styles.story}>{selectedEntry.story.trim() ? selectedEntry.story : "감정만 기록해둔 상태야"}</p>
                {confirmDelete ? <div className={styles.deleteConfirm}>
                  <p>이 기록을 삭제할까?</p>
                  <button type="button" onClick={() => { onDelete(selected); setConfirmDelete(false); }}>삭제하기</button>
                  <button type="button" onClick={() => setConfirmDelete(false)}>취소</button>
                </div> : <div className={styles.entryActions}>
                  <button type="button" onClick={() => { setEditing(selected); setMood(selectedEntry.mood); setStory(selectedEntry.story); setError(""); }}>수정</button>
                  <button type="button" onClick={() => setConfirmDelete(true)}>삭제</button>
                </div>}
              </> : <p>아직 기록되지 않은 하루야</p>}
            </section>
            {privacy}
            <button type="button" className={styles.textButton} onClick={() => onExamples(examples(today))}>가상 예시 불러오기</button>
          </>}
        </div>
        </div>
      </div>
    </dialog>
  );
}
