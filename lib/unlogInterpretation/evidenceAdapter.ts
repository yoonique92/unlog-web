import type { EvidenceBundle,EvidenceFact,EvidenceInput,EvidenceIssue,EvidenceMember,SignalAlias } from "./types";
import type { HiddenStemInfo,NormalizedSaju } from "../saju/types";
import { getTenGodForStem,getTenGodForBranch } from "../tenGodUtils";
import { analyzeWithFrozenCandidateDAnalysis,FROZEN_CANDIDATE_D_VERSION } from "../myeongri/strengthCandidateD";
import { EVIDENCE_SCHEMA_VERSION,RULEBOOK_VERSION,CALCULATION_BASE_COMMIT } from "./version";
import { STRUCTURAL_RULE_IDS,ACTIVE_SEMANTIC_RULE_IDS } from "./rules/registry";
import { POSITIONS,validStem,validPair,stemElement,branchElement,stemYinYang } from "./rules/constraints";
import { selectTiming } from "./rules/temporal";
import { CANONICAL_HIDDEN_STEMS,HIDDEN_ROLES,canonicalSeason } from "./rules/canonicalIntegrity";
import { collectRelations } from "./rules/relations";
import { buildElementEdges,buildRootAndExposureMatches } from "./rules/natal";

const TEN_GODS=new Set(["비견","겁재","식신","상관","편재","정재","편관","정관","편인","정인"]);
const sortById=<T extends {id:string}>(a:T,b:T)=>a.id<b.id?-1:a.id>b.id?1:0;
const sortedUnique=(xs:string[])=>[...new Set(xs)].sort();

/** Evidence only; this module has no production caller or reading generation. */
export function buildEvidenceBundle(input:EvidenceInput):EvidenceBundle{
 const {normalized,snapshot}=input,targetYear=snapshot.targetYear;
 const missingEvidence:EvidenceIssue[]=[],invalidEvidence:EvidenceIssue[]=[],ambiguousEvidence:EvidenceIssue[]=[];
 const limitations=["structural_only","no_semantic_rules_active","raw_distribution_and_relations_not_used","no_monthly_or_auxiliary_interpretation"];
 const members:EvidenceMember[]=[],facts:EvidenceFact[]=[];
 const unknown=normalized.birth.birthTimeUnknown,positions=POSITIONS.filter(p=>!unknown||p!=="hour");
 if(unknown)limitations.push("unknown_hour_excluded");
 const day=normalized.pillars.day,dm=normalized.dayMaster;
 const dayMaster=day&&validPair(day.stem,day.branch)&&validStem(dm.stem)&&dm.stem===day.stem&&dm.element===stemElement(dm.stem)&&dm.yinYang===stemYinYang(dm.stem)?{...dm}:null;
 if(!dayMaster)invalidEvidence.push({field:"normalized.dayMaster",code:"invalid_or_mismatched_day_master"});
 const visible:Partial<NormalizedSaju["pillars"]>={};
 let strengthInputComplete=!!dayMaster,snapshotMismatch=false;
 const count={wood:0,fire:0,earth:0,metal:0,water:0};
 for(const position of positions){
   const p=normalized.pillars[position],q=snapshot.natal?.pillars[position];
   if(snapshot.natal&&(!p||!q||p.stem!==q.stem||p.branch!==q.branch))snapshotMismatch=true;
   if(!p){missingEvidence.push({field:"pillars."+position,code:"missing_pillar"});strengthInputComplete=false;continue;}
   if(p.position!==position||!validPair(p.stem,p.branch)||p.stemElement!==stemElement(p.stem)||p.branchElement!==branchElement(p.branch)){invalidEvidence.push({field:"pillars."+position,code:"invalid_pillar"});strengthInputComplete=false;continue;}
   Object.assign(visible,{[position]:p});count[p.stemElement]++;count[p.branchElement]++;
   for(const kind of ["stem","branch"] as const){
     const id="natal."+position+"."+kind;
     const expected=dayMaster?(kind==="stem"?getTenGodForStem(dayMaster.stem,p.stem):getTenGodForBranch(dayMaster.stem,p.branch)):null;
     const entries=normalized.tenGods.filter(t=>t.pillar===position&&t.target===kind);
     let tenGod:string|null=null;
     if(position!=="day"||kind!=="stem"){
       if(entries.length===1&&TEN_GODS.has(entries[0].name)&&entries[0].name===expected)tenGod=entries[0].name;
       else (entries.length?invalidEvidence:missingEvidence).push({field:id+".tenGod",code:"missing_or_inconsistent_natal_ten_god"});
     }
     members.push({id,originId:id,sourceField:"normalized.pillars."+position+"."+kind,scope:"natal",position,kind,symbol:p[kind],element:kind==="stem"?p.stemElement:p.branchElement,tenGod});
   }
 }
 if(snapshot.natal&&(!dayMaster||snapshot.natal.dayMaster.stem!==dayMaster.stem))snapshotMismatch=true;
 const hidden:HiddenStemInfo[]=[],hiddenKeys=new Set<string>();
 let hiddenInvalid=false,hiddenMissing=false;
 const hiddenCounts=new Map<string,number>();
 for(const h of normalized.hiddenStems){
   if(unknown&&h.pillar==="hour")continue;
   const key=h.pillar+"."+h.role;hiddenCounts.set(key,(hiddenCounts.get(key)??0)+1);
 }
 for(const h of normalized.hiddenStems){
   if(unknown&&h.pillar==="hour")continue;
   const p=visible[h.pillar],key=h.pillar+"."+h.role,id="natal."+h.pillar+".hidden."+h.role+":"+h.stem;
   if(!p||h.branch!==p.branch||!validStem(h.stem)||h.element!==stemElement(h.stem)||!HIDDEN_ROLES.includes(h.role)||hiddenCounts.get(key)!==1){invalidEvidence.push({field:"normalized.hiddenStems."+key,code:"invalid_or_duplicate_hidden_stem"});strengthInputComplete=false;hiddenInvalid=true;continue;}
   if(CANONICAL_HIDDEN_STEMS[p.branch]?.[h.role]!==h.stem){invalidEvidence.push({field:"normalized.hiddenStems."+key,code:"noncanonical_hidden_stem"});strengthInputComplete=false;hiddenInvalid=true;continue;}
   hiddenKeys.add(key);hidden.push({...h});
   members.push({id,originId:id,sourceField:"normalized.hiddenStems."+key,scope:"natal",position:h.pillar,kind:"hidden",symbol:h.stem,element:h.element,role:h.role,tenGod:dayMaster?getTenGodForStem(dayMaster.stem,h.stem):null});
 }
 for(const p of positions){
   const pillar=visible[p];if(!pillar)continue;
   for(const role of HIDDEN_ROLES){
     if(CANONICAL_HIDDEN_STEMS[pillar.branch]?.[role]&&!hiddenKeys.has(p+"."+role)){
       missingEvidence.push({field:"hiddenStems."+p+"."+role,code:role==="main"?"missing_main_hidden_stem":"missing_required_hidden_stem"});
       strengthInputComplete=false;hiddenMissing=true;
     }
   }
 }
 if(hiddenInvalid)limitations.push("invalid_hidden_stems_excluded");
 if(hiddenMissing)limitations.push("incomplete_hidden_stems_no_confirmed_strength");
 const month=visible.month;
 const season=month&&normalized.seasonal.monthBranch===month.branch&&canonicalSeason(month.branch)===normalized.seasonal.season?{...normalized.seasonal}:null;
 if(!season){invalidEvidence.push({field:"normalized.seasonal",code:"missing_or_mismatched_month_season"});limitations.push("invalid_season_no_confirmed_strength");strengthInputComplete=false;}
 let temporal=selectTiming(input,missingEvidence,invalidEvidence,ambiguousEvidence);
 if(snapshotMismatch){invalidEvidence.push({field:"snapshot.natal",code:"snapshot_natal_mismatch"});temporal={annual:null,targetDaeun:null};}
 for(const [scope,period] of [["annual",temporal.annual],["daeun",temporal.targetDaeun]] as const){
   if(!period)continue;
   const source=scope==="annual"?"snapshot.timing.annual":"snapshot.timing.targetDaeun";
   if(!dayMaster||period.stemTenGod!==getTenGodForStem(dayMaster.stem,period.stem)||period.branchTenGod!==getTenGodForBranch(dayMaster.stem,period.branch)){
     invalidEvidence.push({field:source,code:"inconsistent_transit_ten_god"});
     if(scope==="annual")temporal.annual=null;else temporal.targetDaeun=null;
     continue;
   }
   for(const kind of ["stem","branch"] as const){
     const symbol=period[kind],id=scope+"."+kind,tenGod=kind==="stem"?period.stemTenGod:period.branchTenGod;
     const expected=dayMaster?(kind==="stem"?getTenGodForStem(dayMaster.stem,symbol):getTenGodForBranch(dayMaster.stem,symbol)):null;
     const checked=TEN_GODS.has(tenGod)&&tenGod===expected?tenGod:null;
     if(!checked)invalidEvidence.push({field:source+"."+kind+"TenGod",code:"inconsistent_transit_ten_god"});
     members.push({id,originId:id,sourceField:source+"."+kind,scope,kind,symbol,element:kind==="stem"?stemElement(symbol):branchElement(symbol),tenGod:checked});
   }
 }
 members.sort(sortById);
 for(const m of members){
   facts.push({id:m.id,sourceField:m.sourceField,memberIds:[m.id],originIds:[m.originId],ruleIds:m.scope==="natal"?["R01",m.kind==="hidden"?"R08":"R06"]:m.scope==="annual"?["R12"]:["R11"],status:"known",sourceSignalIds:[],value:m.symbol});
   if(m.tenGod!==null)facts.push({id:m.id+".tenGod",sourceField:m.scope==="natal"?(m.kind==="hidden"?"getTenGodForStem(normalized.dayMaster.stem,"+m.sourceField+".stem)":"normalized.tenGods["+m.position+","+m.kind+"].name"):(m.scope==="annual"?"snapshot.timing.annual.":"snapshot.timing.targetDaeun.")+(m.kind==="stem"?"stemTenGod":"branchTenGod"),memberIds:[m.id],originIds:[m.originId,"natal.day.stem"],ruleIds:["R07"],status:"known",sourceSignalIds:[],value:m.tenGod});
 }
 if(season)facts.push({id:"natal.month.season",sourceField:"normalized.seasonal",memberIds:["natal.month.branch"],originIds:["natal.month.branch"],ruleIds:["R02"],status:"known",sourceSignalIds:[],value:season.season});
 let strength:ReturnType<typeof analyzeWithFrozenCandidateDAnalysis>|null=null;
 if(strengthInputComplete&&visible.year&&visible.month&&visible.day&&dayMaster){
   const pillars={year:visible.year,month:visible.month,day:visible.day,...(visible.hour?{hour:visible.hour}:{})};
   strength=analyzeWithFrozenCandidateDAnalysis({...normalized,pillars,hiddenStems:hidden,dayMaster});
   const ids=members.filter(m=>m.scope==="natal").map(m=>m.id);
   facts.push({id:"natal.strength",sourceField:"analyzeWithFrozenCandidateDAnalysis",memberIds:ids,originIds:ids,ruleIds:["R05"],status:"known",sourceSignalIds:[],value:strength.score});
 }else missingEvidence.push({field:"strength",code:"incomplete_strength_input"});
 const {rootMatches,exposureMatches}=buildRootAndExposureMatches(members),relations=collectRelations(members);
 for(const r of relations)if(r.status==="ambiguous_membership")ambiguousEvidence.push({field:r.id,code:"ambiguous_membership"});
 const sourceSignalAliases:SignalAlias[]=[],aliasKeys=new Set<string>();
 const aliasMap:Record<string,string>={annual_stem_ten_god:"annual.stem.tenGod",annual_branch_ten_god:"annual.branch.tenGod",target_daeun_stem_ten_god:"daeun.stem.tenGod",target_daeun_branch_ten_god:"daeun.branch.tenGod"};
 const factMismatch=!!input.facts&&(input.facts.targetYear!==targetYear||input.facts.annual.period.ganzhi!==snapshot.timing.annual?.ganzhi||input.facts.daeun.period?.ganzhi!==snapshot.timing.targetDaeun?.ganzhi);
 if(factMismatch)invalidEvidence.push({field:"facts",code:"facts_snapshot_mismatch"});
 for(const signal of input.signals??[])for(const e of signal.evidence){
   const id=Object.hasOwn(aliasMap,e.source)?aliasMap[e.source]:undefined;
   const fact=!factMismatch&&id?facts.find(f=>f.id===id&&f.value===e.value):undefined;
   const alias:SignalAlias={signalId:signal.id,section:signal.section,source:e.source,value:e.value,factId:fact?.id??null,status:fact?"linked":id?"unresolved":"not_in_phase_1a"};
   const key=JSON.stringify(alias);if(aliasKeys.has(key))continue;
   aliasKeys.add(key);sourceSignalAliases.push(alias);if(fact)fact.sourceSignalIds.push(signal.id);
 }
 for(const f of facts)f.sourceSignalIds=sortedUnique(f.sourceSignalIds);
 sourceSignalAliases.sort((a,b)=>JSON.stringify(a)<JSON.stringify(b)?-1:JSON.stringify(a)>JSON.stringify(b)?1:0);
 return {schemaVersion:EVIDENCE_SCHEMA_VERSION,calculationBaseCommit:CALCULATION_BASE_COMMIT,rulebookVersion:RULEBOOK_VERSION,strengthVersion:FROZEN_CANDIDATE_D_VERSION,targetYear,structuralRuleIds:STRUCTURAL_RULE_IDS,activeSemanticRuleIds:ACTIVE_SEMANTIC_RULE_IDS,members,facts:facts.sort(sortById),natal:{birthTimeUnknown:unknown,dayMaster,season,visibleElements:count},temporal,strength,elementEdges:buildElementEdges(members),rootMatches,exposureMatches,relations,sourceSignalAliases,missingEvidence,invalidEvidence,ambiguousEvidence,limitations};
}
