import {it,expect} from "vitest";
import {renderToStaticMarkup} from "react-dom/server";
import {mkdirSync,writeFileSync} from "node:fs";
import SajuManse from "./SajuManse";
import type {UnlogUser} from "../../lib/user";
it("renders the original yearly manse component for isolated real-browser layout checks",()=>{
 const user:UnlogUser={name:"검증 프로필",birthDate:"2000-01-15",birthHour:13,birthMinute:0,calendarType:"solar",gender:"female"};
 const known=renderToStaticMarkup(<SajuManse user={user} variant="yearly" yearlyContext={{loveLabel:"연애 중이에요",careerLabel:"프리랜서·자영업 중이에요"}}/>);
 const unknown=renderToStaticMarkup(<SajuManse user={{...user,birthTimeUnknown:true}} variant="yearly"/>);
 expect(known.match(/text-\[14px\] font-bold leading-5 text-\[#514A70\]/g)).toHaveLength(8);
 expect(unknown.match(/text-\[14px\] font-bold leading-5 text-\[#514A70\]/g)).toHaveLength(8);
 const dir=process.env.UNLOG_FINAL_REVIEW_DIR;
 if(dir){mkdirSync(dir,{recursive:true});writeFileSync(dir+"/manse-fixtures.json",JSON.stringify({known,unknown}));}
});
