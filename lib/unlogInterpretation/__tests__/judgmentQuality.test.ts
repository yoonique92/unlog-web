import {describe,it,expect} from "vitest";
import {fixture,original} from "./phase1bFixtures";
import {buildEvidenceBundle} from "../evidenceAdapter";
import {interpretEvidence} from "../interpretationEngine";
import {EvidenceIndex} from "../interpretationEvidence";
import {buildJudgmentHandoff} from "../judgmentHandoff";
import {resolveConflicts} from "../conflictResolver";
import {selectPrimary} from "../themeSelector";
import {validateInterpretation} from "../interpretationValidation";
import type {YearlyCalculationProfile} from "../../yearly/types";
import type {FindingConflict} from "../interpretationTypes";
const bundle=(i=0,year=2027)=>buildEvidenceBundle(original(fixture.profiles[i].profile as YearlyCalculationProfile,year));
describe("Phase 1B quality contracts fixed before execution",()=>{
 it("control directions stay visible without claiming a semantic contradiction",()=>{
  const r=interpretEvidence(bundle());
  expect(r.conflicts.some(c=>c.kind==="structural_tension")).toBe(true);
  for(const c of r.conflicts.filter(c=>c.kind==="structural_tension")){
   expect(c.status).toBe("coexisting");expect(c.structuralCounterPaths?.length).toBeGreaterThan(0);
  }
  expect(r.handoff.structuralTensions.length).toBeGreaterThan(0);
  expect(r.handoff.unresolvedSemanticConflicts).toEqual([]);
  expect(r.findings.every(f=>f.interpretation.effect==="not_determined")).toBe(true);
  expect(r.primary.status).toBe("co_primary");
  expect(r.unresolved.some(s=>s.endsWith(":structural_effect_unresolved"))).toBe(true);
 });
 it("an actual unresolved semantic contract still blocks the handoff and selector",()=>{
  const b=bundle(),r=interpretEvidence(b),a=r.findings[0],c=r.findings[1];
  const conflict:FindingConflict={ruleId:"R22",findingIds:[a.id,c.id],kind:"opposing_directions",status:"unresolved",sharedCarrierIds:[],reason:"explicit_unresolved_contract"};
  const p=selectPrimary(r.findings,[conflict],true);
  expect(p.status).toBe("unresolved");
  const h=buildJudgmentHandoff(new EvidenceIndex(b),r.natal,r.temporal,r.findings,[conflict],p);
  expect(h.readiness).toBe("blocked");expect(h.ranking).toBe("none");expect(h.unresolvedSemanticConflicts).toEqual([conflict]);
 });
 it("same annual wealth and actual wealth carrier groups R15 and R17 without erasing facets",()=>{
  const r=interpretEvidence(bundle(2)),u=r.handoff.units.find(u=>u.focusMemberId==="annual.stem"&&u.annualAnchorIds.join(",")==="annual.stem")!;
  expect(u.findingIds).toEqual(expect.arrayContaining(["R15","R17","R18"]));
  expect(u.facets.map(f=>f.code)).toEqual(expect.arrayContaining(["resource_commitment_and_capacity","activity_to_resource_path","shared_resource_allocation"]));
  expect(u.carrierIds.length).toBe(new Set(u.carrierIds).size);
  expect(u.originIds.length).toBe(new Set(u.originIds).size);
  expect(u.effect).toBe("not_determined");
  expect(r.handoff.ranking).toBe("not_established");
 });
 it("all paths belong to exactly one unit and grouping never collapses distinct wealth carriers",()=>{
  for(const i of [0,2,4]){const r=interpretEvidence(bundle(i));
   const refs=r.handoff.units.flatMap(u=>u.pathReferences.map(p=>p.findingId+"|"+p.pathKey));
   expect(refs.sort()).toEqual(r.findings.flatMap(f=>f.paths.map(p=>f.id+"|"+p.memberIds.join(">"))).sort());
   expect(new Set(refs).size).toBe(refs.length);
   for(const u of r.handoff.units){
    expect(u.annualAnchorIds.length).toBeGreaterThan(0);
    for(const ref of u.pathReferences){const p=r.findings.find(f=>f.id===ref.findingId)!.paths.find(p=>p.memberIds.join(">")===ref.pathKey)!;expect(p.annualAnchorIds).toEqual(u.annualAnchorIds);if(u.focusMemberId)expect(p.memberIds).toContain(u.focusMemberId);}
   }
  }
 });
 it("A C E preserve actual support layer and peer kind, not just opaque IDs",()=>{
  const a=interpretEvidence(bundle(0)),c=interpretEvidence(bundle(2)),e=interpretEvidence(bundle(4));
  const support=(r:typeof a)=>r.handoff.units.filter(u=>u.family==="requirements_and_support").flatMap(u=>u.members).filter(m=>m.tenGod==="정인"||m.tenGod==="편인");
  expect(support(a).some(m=>m.scope==="daeun"&&m.tenGod==="편인")).toBe(true);
  expect(support(c).some(m=>m.scope==="natal"&&m.tenGod==="정인")).toBe(true);
  expect(support(e).some(m=>m.scope==="natal"&&m.tenGod==="편인")).toBe(true);
  expect(support(e).some(m=>m.scope==="daeun")).toBe(false);
  expect(c.handoff.units.some(u=>u.focusMemberId==="annual.stem"&&u.members.some(m=>m.scope==="daeun"&&m.kind==="stem"&&m.tenGod==="비견"))).toBe(true);
  expect(e.handoff.units.some(u=>u.focusMemberId==="annual.stem"&&u.members.some(m=>m.scope==="daeun"&&m.kind==="branch"&&m.tenGod==="겁재"))).toBe(true);
  expect([a.handoff.context?.strengthScore,c.handoff.context?.strengthScore,e.handoff.context?.strengthScore]).toEqual([26,57,35]);
  expect([a.handoff.context?.strengthLevel,c.handoff.context?.strengthLevel,e.handoff.context?.strengthLevel]).toEqual(["weak","balanced_strong","balanced_weak"]);
 });
 it("separate annual and background counterpaths and never promote natal-only paths",()=>{
  const r=interpretEvidence(bundle());
  for(const u of r.handoff.units){
   expect(u.annualCounterPaths.every(p=>p.annualAnchorIds.length>0)).toBe(true);
   expect(u.backgroundCounterPaths.every(p=>!p.annualAnchorIds.length)).toBe(true);
   expect(u.pathReferences.every(ref=>r.findings.find(f=>f.id===ref.findingId)!.paths.find(p=>p.memberIds.join(">")===ref.pathKey)!.annualAnchorIds.length)).toBe(true);
   expect(u.members.filter(m=>m.scope==="natal").map(m=>m.id)).toEqual(u.natalMemberIds);
   expect(u.members.filter(m=>m.scope==="daeun").map(m=>m.id)).toEqual(u.daeunMemberIds);
  }
 });
 it("missing hour limits handoff, missing strength blocks it, no unsupported fallback",()=>{
  const d=interpretEvidence(bundle(3));expect(d.handoff.readiness).toBe("limited");expect(d.handoff.ranking).toBe("none");
  const i=original(fixture.profiles[0].profile as YearlyCalculationProfile,2027);
  i.normalized.hiddenStems=i.normalized.hiddenStems.filter(h=>!(h.pillar==="day"&&h.role==="middle"));
  const r=interpretEvidence(buildEvidenceBundle(i));expect(r.handoff.readiness).toBe("blocked");expect(r.handoff.units).toEqual([]);expect(r.handoff.context).toBeNull();
 });
 it("no annual path is no supported finding even when natal and daeun have roles",()=>{
  const i=original(fixture.profiles[0].profile as YearlyCalculationProfile,2027);i.normalized.seyun=[];
  const r=interpretEvidence(buildEvidenceBundle(i));expect(r.primary.status).toBe("no_supported_finding");expect(r.handoff.units).toEqual([]);expect(r.handoff.readiness).toBe("blocked");
 });
 it("R20 opportunity and burden coexist as descriptions while effect stays unresolved",()=>{
  const r=interpretEvidence(bundle());expect(r.coexistence.length).toBeGreaterThan(0);
  expect(r.coexistence.every(c=>c.status==="coexisting"&&c.opportunityFactIds.length&&c.burdenFactIds.length)).toBe(true);
  expect(resolveConflicts(r.findings).coexistence).toEqual(r.coexistence);
 });
 it("validator detects handoff provenance tampering, missing references and ranking invention",()=>{
  const b=bundle(),r=interpretEvidence(b),bad=structuredClone(r);
  bad.handoff.units[0].pathReferences.pop();bad.handoff.units[0].factIds.push("fake");
  bad.handoff.ranking="only_eligible_unit";
  expect(validateInterpretation(b,bad)).toEqual(expect.arrayContaining(["handoff_integrity","handoff_path_coverage","handoff_fact"]));
 });
});
