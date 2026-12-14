import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {UNLOG_READING_POLICY} from "./readingPolicy";
function fingerprint(s:string){let n=2166136261;for(let i=0;i<s.length;i++)n=Math.imul(n^s.charCodeAt(i),16777619);return (n>>>0).toString(16);}
const pinned={
  "lib/fortuneCopy/voicePolicy.ts": "993ab8ac",
  "lib/fortuneCopy/voiceValidation.ts": "7ecd8061",
  "lib/fortuneCopy/readingPolicy.ts": "98c55233",
  "AGENTS.md": "ea738d20",
  "docs/unlog-reading-policy-v1.md": "76e2126d"
};
describe("owner-approved reading policy V1 lock",()=>{it("requires explicit policy revision for changes",()=>{expect(UNLOG_READING_POLICY.version).toBe("1.0.0");for(const [path,hash] of Object.entries(pinned))expect(fingerprint(readFileSync(path,"utf8")),path).toBe(hash);});});
