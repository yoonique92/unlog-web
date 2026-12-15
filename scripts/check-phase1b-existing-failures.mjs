import fs from "node:fs";
import assert from "node:assert/strict";
const file="stabilization-results/full-tests.json",report=JSON.parse(fs.readFileSync(file,"utf8"));
const failed=report.testResults.flatMap(t=>t.assertionResults.filter(a=>a.status==="failed").map(a=>({file:t.name.split("/lib/").pop(),name:a.fullName,message:a.failureMessages[0].split("\n")[0],location:a.failureMessages[0].match(/buildYearlyOverallCopy\.test\.ts:(\d+:\d+)/)?.[1]})));
const expected=[
{file:"yearly/buildYearlyOverallCopy.test.ts",name:"buildYearlyOverallCopy selects the 'change' combination",message:"AssertionError: expected '익숙한 방법 밖에서 찾는 실마리' to be '익숙한 방식에서 한 걸음 벗어나 보는 해' // Object.is equality",location:"107:27"},
{file:"yearly/buildYearlyOverallCopy.test.ts",name:"buildYearlyOverallCopy turns caution into safe pacing guidance",message:"AssertionError: expected '다음 방향은 직접 확인한 뒤에' to be '서두르지 않고 다음 방향을 확인하는 해' // Object.is equality",location:"117:27"},
{file:"yearly/buildYearlyOverallCopy.test.ts",name:"buildYearlyOverallCopy uses a deterministic fallback for an unexpected empty combination",message:"AssertionError: expected { version: 'yearly-copy-v1', …(5) } to deeply equal { version: 'yearly-copy-v1', …(5) }",location:"131:40"}];
const sorted=a=>[...a].sort((a,b)=>a.name.localeCompare(b.name));
const skipped=report.testResults.flatMap(t=>t.assertionResults.filter(a=>["skipped","pending"].includes(a.status)).map(a=>a.fullName));
const result={total:report.numTotalTests,passed:report.numPassedTests,failed:report.numFailedTests,skipped,existingFailures:failed};
fs.writeFileSync("stabilization-results/phase1b-test-summary.json",JSON.stringify(result,null,2));console.log("PHASE1B_TEST_SUMMARY "+JSON.stringify(result));
assert.deepEqual(sorted(failed),sorted(expected));assert.deepEqual(skipped,["stoneWriteRepository PostgreSQL integration calls the installed stone functions and removes all test data"]);
assert.equal(report.numFailedTests,3);assert.equal(report.numPendingTests,1);assert.ok(report.numPassedTests>1320);
