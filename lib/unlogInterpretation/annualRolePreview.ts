import type {AnnualRoleCandidate,AnnualRoleExtension} from "./annualRoleExtension";
import type {NarrativePlan} from "./narrativePlanTypes";
import type {CopyTrace} from "./copyResultTypes";
export const ANNUAL_ROLE_PREVIEW_VERSION="UNLOG_FREE_PREVIEW_P1P2_EXTENSION_V1" as const;
export interface AnnualRolePreview {
 version:typeof ANNUAL_ROLE_PREVIEW_VERSION;
 sourceVersion:AnnualRoleExtension["version"];
 candidates:AnnualRoleCandidate[];
 lifestyle:"approved_conditional_examples_v1";
 mandatory:("function"|"counter")[];
}
export type AnnualRoleClause={text:string;candidateIds:string[];part:"function"|"counter";groupId:string;unitIds:string[]};
export interface AnnualRoleDelivery {
 version:typeof ANNUAL_ROLE_PREVIEW_VERSION;
 deliveries:{id:string;functionSentenceIndices:number[];counterSentenceIndices:number[];status:"delivered"|"missing"}[];
 retainedForDetail:{id:string;directPaths:AnnualRoleCandidate["directPaths"];counterPaths:AnnualRoleCandidate["counterPaths"];factIds:string[];originIds:string[]}[];
}
export function makeAnnualRolePreview(e:AnnualRoleExtension):AnnualRolePreview{
 return {version:ANNUAL_ROLE_PREVIEW_VERSION,sourceVersion:e.version,candidates:structuredClone(e.candidates),lifestyle:"approved_conditional_examples_v1",mandatory:["function","counter"]};
}
export function checkAnnualRolePlan(p:NarrativePlan):string[]{
 const a=p.annualRolePreview;if(!a)return [];
 const ids=new Set(a.candidates.map(c=>c.id));
 if(a.version!==ANNUAL_ROLE_PREVIEW_VERSION||a.sourceVersion!=="UNLOG_ANNUAL_ROLE_EXTENSION_V1"||a.lifestyle!=="approved_conditional_examples_v1"||JSON.stringify(a.mandatory)!==JSON.stringify(["function","counter"])||ids.size!==a.candidates.length)return ["annual_extension_plan_contract"];
 if(a.candidates.some(c=>c.effect!=="not_determined"||c.status!=="conditional"||!["P1-S","P1-F","P2"].includes(c.kind)||!c.directPaths.length||!c.originalClaimIds.every(id=>p.allowedClaimIds.includes(id))||!c.originalReferences.length||!c.originalReferences.every(ref=>p.pathLedger.some(t=>t.findingReferences.some(x=>JSON.stringify(x)===JSON.stringify(ref))&&c.directPaths.some(x=>JSON.stringify(x)===JSON.stringify(t.path))))||!p.groups.some(g=>g.groupId===c.groupId&&c.unitIds.every(u=>g.units.some(v=>v.unitId===u)))||c.kind==="P2"&&!c.counterPaths.some(x=>x.memberIds.length===3&&x.annualAnchorIds.length>0)))return ["annual_extension_plan_scope"];
 return [];
}
export function makeAnnualRoleDelivery(p:NarrativePlan,traces:CopyTrace[]):AnnualRoleDelivery|undefined{
 const a=p.annualRolePreview;if(!a)return undefined;
 const indices=(id:string,part:AnnualRoleClause["part"])=>traces.flatMap((t,i)=>t.paragraph!==0&&(t.role==="annual_flow"||t.role==="qualification")&&t.annualRoleClauses?.some(c=>c.part===part&&c.candidateIds.includes(id))?[i]:[]);
 return {version:ANNUAL_ROLE_PREVIEW_VERSION,deliveries:a.candidates.map(c=>{const f=indices(c.id,"function"),q=indices(c.id,"counter");return {id:c.id,functionSentenceIndices:f,counterSentenceIndices:q,status:f.length===1&&q.length===1?"delivered":"missing"}}),
 retainedForDetail:a.candidates.map(c=>({id:c.id,directPaths:c.directPaths,counterPaths:c.counterPaths,factIds:c.factIds,originIds:c.originIds}))};
}
export function validateAnnualRoleDelivery(p:NarrativePlan,traces:CopyTrace[],d:AnnualRoleDelivery|undefined):string[]{
 const expected=makeAnnualRoleDelivery(p,traces),errors:string[]=[];
 if(JSON.stringify(d)!==JSON.stringify(expected))errors.push("annual_extension_delivery_integrity");
 if(expected?.deliveries.some(x=>x.status!=="delivered"))errors.push("annual_extension_missing_mandatory_meaning");
 const candidates=p.annualRolePreview?.candidates??[],seen=new Set<string>();
 for(const t of traces)for(const c of t.annualRoleClauses??[]){
  if(t.paragraph===0||!["annual_flow","qualification"].includes(t.role)||!c.text.trim()||!t.text.includes(c.text)||!c.candidateIds.length||new Set(c.candidateIds).size!==c.candidateIds.length||!c.candidateIds.every(id=>candidates.some(x=>x.id===id&&x.groupId===c.groupId&&x.unitIds.every(u=>c.unitIds.includes(u)))))errors.push("annual_extension_clause_scope");
  for(const id of c.candidateIds){const key=id+"|"+c.part;if(seen.has(key))errors.push("annual_extension_duplicate_delivery");seen.add(key);}
 }
 return [...new Set(errors)];
}
