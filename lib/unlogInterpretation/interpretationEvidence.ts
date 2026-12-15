import type { EvidenceBundle,EvidenceMember } from "./types";
import type { Role,EvidencePath,StructureMember } from "./interpretationTypes";
import type { ElementEffect } from "../myeongri/elements";
export const unique=(xs:readonly string[])=>[...new Set(xs)].sort();
const roles:Readonly<Record<string,Role>>={"정재":"wealth","편재":"wealth","정관":"officer","편관":"officer","정인":"resource","편인":"resource","식신":"output","상관":"output","비견":"peer","겁재":"peer"};
export function roleOf(m:EvidenceMember):Role|null{return m.id==="natal.day.stem"||!m.tenGod?null:roles[m.tenGod]??null;}
// A branch and its main hidden stem are two views of one carrier, not two votes.
export function carrier(m:EvidenceMember):string{return m.scope==="natal"&&m.kind==="hidden"&&m.role==="main"?"natal."+m.position+".branch":m.originId;}
export class EvidenceIndex{
 readonly members:Map<string,EvidenceMember>;readonly facts:Map<string,EvidenceBundle["facts"][number]>;
 readonly edges:Map<string,EvidenceBundle["elementEdges"][number]>;
 constructor(readonly bundle:EvidenceBundle){
  this.members=new Map(bundle.members.map(m=>[m.id,m]));this.facts=new Map(bundle.facts.filter(f=>f.status==="known").map(f=>[f.id,f]));
  this.edges=new Map(bundle.elementEdges.map(e=>[e.from+"|"+e.to,e]));
 }
 known(m:EvidenceMember){const f=this.facts.get(m.id),t=this.facts.get(m.id+".tenGod");return f?.value===m.symbol&&f.memberIds.includes(m.id)&&(m.id==="natal.day.stem"||!!m.tenGod&&t?.value===m.tenGod&&t.memberIds.includes(m.id));}
 edge(from:string,to:string,effect?:ElementEffect){const e=this.edges.get(from+"|"+to);return e&&(!effect||e.effect===effect)?e:null;}
 factIds(m:EvidenceMember){return [m.id,m.id+".tenGod"].filter(id=>this.facts.has(id));}
 of(role:Role,visibleOnly=true){return this.bundle.members.filter(m=>this.known(m)&&roleOf(m)===role&&(!visibleOnly||m.kind!=="hidden"));}
 describe(m:EvidenceMember):StructureMember{return {id:m.id,scope:m.scope,position:m.position,kind:m.kind,symbol:m.symbol,element:m.element,role:m.role,tenGod:m.tenGod,dayEffect:this.edge("natal.day.stem",m.id)?.effect??null,carrierId:carrier(m),factIds:this.factIds(m)};}
 path(ids:string[],edges:{from:string;to:string;effect:ElementEffect}[]):EvidencePath|null{
  const members=ids.map(id=>this.members.get(id));
  if(members.some(m=>!m||!this.known(m)))return null;
  const ms=members.filter((m):m is EvidenceMember=>!!m);
  if(new Set(ms.map(carrier)).size!==ms.length||edges.some(e=>!this.edge(e.from,e.to,e.effect)))return null;
  const factIds=unique(ms.flatMap(m=>this.factIds(m)));
  return {memberIds:ids,factIds,originIds:unique(factIds.flatMap(id=>this.facts.get(id)?.originIds??[])),carrierIds:unique(ms.filter(m=>m.id!=="natal.day.stem").map(carrier)),edges,annualAnchorIds:unique(ms.filter(m=>m.scope==="annual"&&m.kind!=="hidden").map(m=>m.id)),scopes:[...new Set(ms.map(m=>m.scope))].sort()};
 }
}
