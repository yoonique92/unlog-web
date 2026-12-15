import {describe,it,expect} from "vitest";
import {calculateSajuWithBoundaryPolicies} from "../../saju/policyAdapter";
import {buildYearlyCalculationSnapshot} from "../../yearly/buildYearlyCalculationSnapshot";
import {analyzeWithFrozenCandidateDAnalysis} from "../../myeongri/strengthCandidateD";
import {buildEvidenceBundle} from "../evidenceAdapter";
import {CANONICAL_HIDDEN_STEMS,canonicalSeason} from "../rules/canonicalIntegrity";
import type {YearlyCalculationProfile} from "../../yearly/types";
import fixture from "./golden-structural-fixture.json";
function original(index=0){
 const row=fixture.profiles[index],profile=row.profile as YearlyCalculationProfile,targetYear=row.targetYear;
 const normalized=calculateSajuWithBoundaryPolicies({birthDate:profile.birthDate,birthHour:profile.birthHour,birthMinute:profile.birthMinute,birthTimeUnknown:profile.birthTimeUnknown,calendar:profile.calendarType,gender:profile.gender,targetYear}).normalized;
 return {normalized,snapshot:buildYearlyCalculationSnapshot({profile,targetYear})};
}
function assertNoHidden(bundle:ReturnType<typeof buildEvidenceBundle>,id:string){
 expect(bundle.members.some(m=>m.id===id)).toBe(false);
 expect(bundle.facts.some(f=>f.memberIds.includes(id)||f.originIds.includes(id))).toBe(false);
 expect(bundle.rootMatches.some(f=>f.memberIds.includes(id))).toBe(false);
 expect(bundle.exposureMatches.some(f=>f.memberIds.includes(id))).toBe(false);
 expect(bundle.elementEdges.some(e=>e.from===id||e.to===id)).toBe(false);
 expect(bundle.strength).toBeNull();expect(bundle.facts.some(f=>f.id==="natal.strength")).toBe(false);
}
describe("Phase 1A input integrity, unchanged Canonical reference",()=>{
 it("all 12 branch role tables agree with actual locked Canonical output",()=>{
  const seen=new Set<string>();
  for(let i=0;i<fixture.profiles.length;i++){
   const {normalized}=original(i);
   for(const p of Object.values(normalized.pillars)){
    const h=normalized.hiddenStems.filter(x=>x.pillar===p.position);
    expect(Object.fromEntries(h.map(x=>[x.role,x.stem]))).toEqual(CANONICAL_HIDDEN_STEMS[p.branch]);
    seen.add(p.branch);
   }
   expect(canonicalSeason(normalized.pillars.month.branch)).toBe(normalized.seasonal.season);
   expect(buildEvidenceBundle(original(i)).strength).toEqual(analyzeWithFrozenCandidateDAnalysis(normalized));
  }
  expect([...seen].sort()).toEqual(Object.keys(CANONICAL_HIDDEN_STEMS).sort());
 });
 it("rejects wrong season for same valid month without generating new evidence",()=>{
  const i=original();i.normalized.seasonal.season="summer";
  const b=buildEvidenceBundle(i);expect(b.natal.season).toBeNull();
  expect(b.invalidEvidence).toContainEqual({field:"normalized.seasonal",code:"missing_or_mismatched_month_season"});
  expect(b.limitations).toContain("invalid_season_no_confirmed_strength");expect(b.strength).toBeNull();
  expect(b.facts.some(f=>f.id==="natal.month.season"||f.id==="natal.strength")).toBe(false);
 });
 it("rejects a valid stem forged into the wrong branch and role",()=>{
  const i=original();i.normalized.hiddenStems=i.normalized.hiddenStems.map(h=>h.pillar==="month"&&h.role==="main"?{...h,stem:"甲",element:"wood"}:h);
  const b=buildEvidenceBundle(i);assertNoHidden(b,"natal.month.hidden.main:甲");
  expect(b.invalidEvidence).toContainEqual({field:"normalized.hiddenStems.month.main",code:"noncanonical_hidden_stem"});
  expect(b.missingEvidence).toContainEqual({field:"hiddenStems.month.main",code:"missing_main_hidden_stem"});
  expect(b.limitations).toContain("invalid_hidden_stems_excluded");
 });
 it("A missing middle root reproduces raw D 26 to 21 but is never confirmed by Adapter",()=>{
  const i=original();expect(buildEvidenceBundle(i).strength?.score).toBe(26);
  i.normalized.hiddenStems=i.normalized.hiddenStems.filter(h=>!(h.pillar==="day"&&h.role==="middle"));
  expect(analyzeWithFrozenCandidateDAnalysis(i.normalized).score).toBe(21);
  const b=buildEvidenceBundle(i);assertNoHidden(b,"natal.day.hidden.middle:壬");
  expect(b.missingEvidence).toContainEqual({field:"hiddenStems.day.middle",code:"missing_required_hidden_stem"});
  expect(b.limitations).toContain("incomplete_hidden_stems_no_confirmed_strength");
 });
 it("missing residual is not treated as complete",()=>{
  const i=original();i.normalized.hiddenStems=i.normalized.hiddenStems.filter(h=>!(h.pillar==="day"&&h.role==="residual"));
  const b=buildEvidenceBundle(i);assertNoHidden(b,"natal.day.hidden.residual:戊");
  expect(b.missingEvidence).toContainEqual({field:"hiddenStems.day.residual",code:"missing_required_hidden_stem"});
 });
 it("duplicate roles are quarantined rather than accepting first entry",()=>{
  const i=original();i.normalized.hiddenStems.push({...i.normalized.hiddenStems.find(h=>h.pillar==="day"&&h.role==="middle")!});
  const b=buildEvidenceBundle(i);assertNoHidden(b,"natal.day.hidden.middle:壬");
  expect(b.invalidEvidence.some(e=>e.code==="invalid_or_duplicate_hidden_stem")).toBe(true);
 });
 it("single-layer branches are complete without fabricated middle/residual",()=>{
  const b=buildEvidenceBundle(original());
  expect(b.missingEvidence).toEqual([]);expect(b.invalidEvidence).toEqual([]);
  expect(b.members.filter(m=>m.kind==="hidden"&&m.position==="year")).toHaveLength(1);
  expect(b.strength?.score).toBe(26);
 });
});
