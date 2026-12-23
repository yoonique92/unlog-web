import { evaluateCanonicalRelations } from "../saju/canonicalRelationEvaluator";
import type { DaeunPeriod, SeyunPeriod, Pillar } from "../saju/types";

type Natal = Record<"year"|"month"|"day", Pillar> & {hour?: Pillar};
type Period = DaeunPeriod | SeyunPeriod;
export function links(pillars: Natal, period: Period) {
  return Object.entries(pillars).flatMap(([position,p]) => {
    if (!p) return [];
    const r = evaluateCanonicalRelations({stems:[], branches:[
      {key:position,symbol:p.branch},{key:"period",symbol:period.branch},
    ]});
    return [...r.clashes,...r.harms,...r.combinations.filter(x=>x.name==="육합")]
      .map(x=>({position,natal:p.branch,period:period.branch,relation:x.name}));
  });
}
const groups = {
  재성:["정재","편재"], 관성:["정관","편관"], 식상:["식신","상관"],
  비겁:["비견","겁재"], 인성:["정인","편인"],
};
const domains: Record<string,[Array<keyof typeof groups>,string[]]> = {
  love:[["재성","관성"],["day"]],
  money:[["재성","식상"],["month","day"]],
  career:[["관성","인성","식상"],["month"]],
  health:[["인성","비겁","관성"],["month","day"]],
  relationships:[["비겁","인성"],["year","day"]],
};
// Draft only. Not included in prompts, API responses or UI.
export function draftGrades(pillars:Natal, annual:SeyunPeriod, decade?:DaeunPeriod|null) {
  const periods = [annual,decade];
  const valid = (s:string)=>/^[子丑寅卯辰巳午未申酉戌亥]$/.test(s);
  if (!decade || periods.some(p=>!p || !valid(p.branch) ||
    ![p.stemTenGod,p.branchTenGod].every(g=>Object.values(groups).flat().includes(g)))
    || ![pillars.year,pillars.month,pillars.day,pillars.hour].every(p=>p && valid(p.branch))) return null;
  return Object.fromEntries(Object.entries(domains).map(([domain,[roles,places]])=>{
    const accepted = roles.flatMap(r=>groups[r]);
    const both = [annual,decade].every(p=>[p.stemTenGod,p.branchTenGod].some(g=>accepted.includes(g)));
    const hits = [...links(pillars,annual),...links(pillars,decade)].filter(x=>places.includes(x.position));
    const joined = hits.some(x=>x.relation==="육합");
    const adverse = hits.some(x=>x.relation==="해"||x.relation==="충");
    const double = places.some(pos=>["해","충"].every(rel=>hits.some(x=>x.position===pos&&x.relation===rel)));
    return [domain,!both?"平":joined&&!adverse?"吉":!joined&&double?"凶":"平"];
  }));
}
