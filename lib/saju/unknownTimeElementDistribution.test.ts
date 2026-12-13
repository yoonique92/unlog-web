import { describe, expect, it } from "vitest";
import { getSaju } from "../saju";
import { buildSajuReading } from "../sajuReading";
import { STEM_ELEMENT, BRANCH_ELEMENT } from "./normalize";
import type { CalendarType, FiveElement } from "./types";

const fixtures = [
  ...Array.from({length:12}, (_,i)=>({date:new Date(Date.UTC(2001,i,15)).toISOString().slice(0,10),time:"12:00",calendar:"solar" as const})),
  ...["00:10","00:30","13:29","13:30","23:29","23:30"].map(time=>({date:"2000-02-04",time,calendar:"solar" as const})),
  {date:"2000-01-15",time:"14:00",calendar:"lunar" as const},
];
describe("canonical visible element distribution",()=>{
  it.each(fixtures.flatMap(f=>[false,true].map(unknown=>({...f,unknown}))))("counts only visible stems and branches: $date $time $calendar unknown=$unknown", ({date,time,calendar,unknown}: {date:string,time:string,calendar:CalendarType,unknown:boolean})=>{
    const [hour,minute]=time.split(":");
    const result=getSaju(date,hour,minute,calendar,"female",unknown);
    const normalized=result.normalizedSaju;
    const counts:Record<FiveElement,number>={wood:0,fire:0,earth:0,metal:0,water:0};
    for(const pillar of Object.values(normalized.pillars)){
      if(!pillar) continue;
      counts[STEM_ELEMENT[pillar.stem]]++;
      counts[BRANCH_ELEMENT[pillar.branch]]++;
    }
    expect(normalized.elementDistribution).toEqual(counts);
    expect(Object.values(counts).reduce((a,b)=>a+b,0)).toBe(unknown?6:8);
    expect(Boolean(normalized.pillars.hour)).toBe(!unknown);
    if(unknown){
      expect(normalized.hiddenStems.every(s=>s.pillar!=="hour")).toBe(true);
      expect(normalized.tenGods.every(s=>s.pillar!=="hour")).toBe(true);
    }
    expect(result.fiveElements).toEqual({목:counts.wood,화:counts.fire,토:counts.earth,금:counts.metal,수:counts.water});
    const reading=buildSajuReading(result);
    expect(reading.facts.fiveElements).toEqual(result.fiveElements);
    expect(reading.facts.tenGods.occurrences).toHaveLength(unknown?5:7);
  });
});
