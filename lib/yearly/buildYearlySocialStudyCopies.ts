import { buildYearlyPreviewEvidence } from "./buildYearlyPreviewEvidence";
import { selectSocialStudyEvidence } from "./yearlySocialStudyEvidence";
import { renderSocialStudy } from "./yearlySocialStudyNarratives";
import type { CareerSituationKey } from "../yearlyReadingContext";
import type { YearlyCalculationProfile, YearlyCalculationSnapshot, YearlyInterpretationSignal, MonthlyCompositeFacts, MonthlyCompositeSignals } from "./types";

export function buildYearlySocialStudyCopies(input:{profile:YearlyCalculationProfile;snapshot:YearlyCalculationSnapshot;annualSignals:readonly YearlyInterpretationSignal[];monthlyFacts:MonthlyCompositeFacts[];monthlySignals:MonthlyCompositeSignals;career:CareerSituationKey}){
 const natal=buildYearlyPreviewEvidence(input.profile,input.snapshot,input.annualSignals);
 const evidence=selectSocialStudyEvidence(natal,input.snapshot,input.monthlyFacts,input.monthlySignals);
 return {...renderSocialStudy(evidence,input.career),evidence};
}
