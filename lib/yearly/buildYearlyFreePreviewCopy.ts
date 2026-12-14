import type { YearlyCalculationProfile, YearlyCalculationSnapshot, YearlyInterpretationSignal } from "./types";
import type { CareerSituationKey, LoveSituationKey } from "../yearlyReadingContext";
import { buildYearlyPreviewEvidence } from "./buildYearlyPreviewEvidence";
import { choosePreviewStory } from "./yearlyPreviewNarratives";
export function buildYearlyFreePreviewCopy(snapshot:YearlyCalculationSnapshot,signals:readonly YearlyInterpretationSignal[],love:LoveSituationKey,career:CareerSituationKey,profile:YearlyCalculationProfile){
 const evidence=buildYearlyPreviewEvidence(profile,snapshot,signals);
 const narrative=choosePreviewStory(evidence,love,career);
 return {headline:narrative.headline,body:narrative.body,sourceSignalIds:evidence.sourceSignalIds,diagnostics:{evidence,decision:narrative.decision}};
}
