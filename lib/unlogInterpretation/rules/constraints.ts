import { STEM_ELEMENT, BRANCH_ELEMENT } from "../../saju/normalize";
import type { DaeunPeriod, FiveElement, PillarPosition, SeyunPeriod } from "../../saju/types";
export const POSITIONS:readonly PillarPosition[]=["year","month","day","hour"];
const STEMS="甲乙丙丁戊己庚辛壬癸",BRANCHES="子丑寅卯辰巳午未申酉戌亥";
export const validStem=(s:unknown):s is string=>typeof s==="string"&&s.length===1&&Object.hasOwn(STEM_ELEMENT,s);
export const validBranch=(s:unknown):s is string=>typeof s==="string"&&s.length===1&&Object.hasOwn(BRANCH_ELEMENT,s);
export const validPair=(s:unknown,b:unknown)=>validStem(s)&&validBranch(b)&&STEMS.indexOf(s)%2===BRANCHES.indexOf(b)%2;
export const stemElement=(s:string):FiveElement=>STEM_ELEMENT[s];
export const branchElement=(s:string):FiveElement=>BRANCH_ELEMENT[s];
export const stemYinYang=(s:string)=>STEMS.indexOf(s)%2===0?"yang" as const:"yin" as const;
export const branchYinYang=(s:string)=>BRANCHES.indexOf(s)%2===0?"yang" as const:"yin" as const;
export const validDaeunInterval=(p:DaeunPeriod)=>[p.startYear,p.startAge,p.endAge].every(Number.isInteger)&&p.endAge>=p.startAge;
export const containsTargetYear=(p:DaeunPeriod,y:number)=>validDaeunInterval(p)&&y>=p.startYear&&y<=p.startYear+p.endAge-p.startAge;
export const validPeriod=(p:DaeunPeriod|SeyunPeriod)=>validPair(p.stem,p.branch)&&p.ganzhi===p.stem+p.branch;
export const equalPeriod=(a:DaeunPeriod|SeyunPeriod,b:DaeunPeriod|SeyunPeriod)=>
 a.stem===b.stem&&a.branch===b.branch&&a.ganzhi===b.ganzhi&&a.stemTenGod===b.stemTenGod&&a.branchTenGod===b.branchTenGod&&a.stage12===b.stage12&&
 ("startYear" in a&&"startYear" in b?a.startYear===b.startYear&&a.startAge===b.startAge&&a.endAge===b.endAge:"year" in a&&"year" in b&&a.year===b.year);
