"use client";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import type { YearlyResultReviewFree, YearlyResultReviewPaid } from "../../lib/yearly/buildYearlyResultReview";

function Paragraphs({ body }: { body: string }) {
  return <div className="space-y-3 break-keep text-[16px] font-medium leading-[31.5px] text-[#30286D]">
    {body.split(/\n\s*\n/).filter(Boolean).map((text, index) => <p key={index}>{text}</p>)}
  </div>;
}
function Advice({ tip }: { tip: string }) {
  return <aside className="mt-4 rounded-[14px] bg-[#F5F0FF] px-4 py-3">
    <p className="text-[15px] font-bold text-[#6656C9]">실생활 조언</p>
    <p className="mt-1 break-keep text-[17px] leading-[1.65] text-[#514A68]">{tip}</p>
  </aside>;
}
export function YearlyReviewFreeCard({ data }: { data: YearlyResultReviewFree }) {
  return <section data-testid="yearly-review-free" className="mt-6 rounded-[22px] border border-white/80 bg-white/75 px-5 py-5 shadow-[0_8px_24px_rgba(76,119,163,0.08)] backdrop-blur-[3px]">
    <p className="text-[16px] font-bold text-[#6656C9]">✦ {data.year}년 미리보기</p>
    <h2 className="mt-3 break-keep text-[20px] font-extrabold leading-[30.45px] tracking-[-0.525px] text-[#6656C9]">{data.headline}</h2>
    <div className="mt-3"><Paragraphs body={data.body} /></div>
    <p className="mt-4 text-[11px] leading-5 text-[#817A92]">TEST · 기존 연간 해석 V1. 종합 원국·상황 기반 요약은 추가 개발 대상이에요.</p>
  </section>;
}
export function YearlyReviewPaidCards({ data }: { data: YearlyResultReviewPaid }) {
  const [openMonths, setOpenMonths] = useState<number[]>([]);
  return <div data-testid="yearly-review-paid" className="mt-6 space-y-5">
    <section aria-labelledby="yearly-review-detail-title">
      <h2 id="yearly-review-detail-title" className="text-[21px] font-extrabold text-[#30286D]">{data.year}년 운세</h2>
      <p className="mt-2 break-keep text-[12px] leading-5 text-[#817A92]">TEST · 기존 해석 엔진의 4개 분야와 월별 운세를 검수하는 화면이에요. 대인운·독립 학업운은 아직 미구현이에요.</p>
      <div className="mt-4 space-y-4">
        {data.sections.map(({ key, label, copy }) => <article key={key} data-testid={`yearly-review-section-${key}`} className="rounded-[22px] border border-white/80 bg-white/80 px-5 py-5 shadow-[0_8px_24px_rgba(76,119,163,0.08)]">
          <h3 className="text-[16px] leading-[27px] font-bold text-[#6656C9]">{label}</h3>
          {copy ? <>
            <h4 className="mt-2 break-keep text-[19px] font-extrabold leading-snug text-[#30286D]">{copy.headline}</h4>
            <div className="mt-3"><Paragraphs body={copy.body} /></div>
            <Advice tip={copy.tip} />
            {key === "condition" && <p className="mt-3 text-[11px] leading-5 text-[#817A92]">생활 리듬에 관한 전통적 해석이며 의료적 판단이 아니에요.</p>}
          </> : <p className="mt-3 text-[13px] leading-6 text-[#817A92]">독립적인 해석 규칙이 아직 구현되지 않았어요. 기존 다른 분야의 문장을 대신 표시하지 않아요.</p>}
        </article>)}
      </div>
    </section>
    <section aria-labelledby="yearly-review-month-title">
      <h2 id="yearly-review-month-title" className="text-[21px] font-extrabold text-[#30286D]">{data.year}년 월별 운세</h2>
      <p className="mt-2 break-keep text-[12px] leading-5 text-[#817A92]">각 양력 월의 절기 시작 이후를 대표하는 기존 월운 해석이에요. 월초 절기 전에는 직전 절기 월의 흐름이 이어져요. 대운은 연도 단위 기준이에요.</p>
      <div className="mt-4 overflow-hidden rounded-[22px] border border-[#E8E2F3] bg-white/85">
        {data.monthly.map(copy => {
          const month = copy.displayMonth;
          const open = openMonths.includes(month);
          return <article key={month} className="border-b border-[#EEEAF5] last:border-b-0">
            <button type="button" aria-expanded={open} aria-controls={`yearly-review-month-${month}`} onClick={() => setOpenMonths(previous => previous.includes(month) ? previous.filter(value => value !== month) : [...previous, month])} className="flex w-full items-center gap-3 px-5 py-4 text-left">
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-bold text-[#6656C9]">{month}월</span>
                <span className="mt-1 block break-keep text-[15px] font-bold leading-6 text-[#30286D]">{copy.headline}</span>
              </span>
              <ChevronDown aria-hidden="true" size={18} className={`shrink-0 text-[#6656C9] transition-transform ${open ? "rotate-180" : ""}`}/>
            </button>
            {open && <div id={`yearly-review-month-${month}`} className="border-t border-[#EEEAF5] px-5 pb-5 pt-4"><Paragraphs body={copy.body}/><Advice tip={copy.tip}/></div>}
          </article>;
        })}
      </div>
    </section>
  </div>;
}
