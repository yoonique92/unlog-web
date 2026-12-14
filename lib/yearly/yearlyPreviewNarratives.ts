import type { Family, PreviewEvidence } from "./buildYearlyPreviewEvidence";
import type { CareerSituationKey, LoveSituationKey } from "../yearlyReadingContext";

// Editorial narrative rules: full sentences, not adjective/noun concatenation.
// Each card represents a named conjunction of traditional themes. The
// contextual examples are possibilities, not predictions of specific events.
type Story={headline:string;intro:string;scene:string;close:string;pressure:string;career?:Partial<Record<CareerSituationKey,string>>};
const STORIES:Record<string,Story>={
 responsibility:{
 headline:"쌓아온 경험이 새로운 역할로 이어지며 일상의 틀도 달라질 수 있어요",
 intro:"올해는 해오던 일에서 얻은 경험을 다른 역할에 활용할 기회가 눈에 들어와요. 단순히 일을 더 많이 하는 것보다 책임의 범위나 일하는 방식이 달라지는 데 의미가 있답니다.",
 scene:"지금 맡은 일을 이어가면서도 다른 형태의 역할을 경험하는 일이 올해의 중요한 변화가 될 수 있어요.",
 close:"익숙한 경험을 어디에 활용하느냐에 따라 앞으로 이어갈 일의 모습도 달라질 거예요.",
 pressure:"새로운 일을 고를 때는 경험을 살리면서도 감당할 수 있는 책임인지가 중요한 기준이 될 거예요.",
 career:{career_transition:"이직을 고려한다면 기존 경력에서 자신 있게 맡았던 업무를 다른 직무에서도 수행할 수 있는지 살펴보세요.",employed:"기존 업무를 처리하는 능력이 다른 종류의 책임이나 새로운 업무 방식으로 이어질 수 있어요.",freelance_self_employed:"기존 작업 경험을 바탕으로 다른 종류의 의뢰를 검토하거나 협업에서 맡는 부분을 바꿔볼 수 있어요.",job_seeking:"지원하던 직무와 다른 공고에서도 이미 익힌 기술을 요구하는지 살펴볼 만합니다.",student:"배워 온 내용을 과제나 공동 작업에서 직접 활용하며 자신의 역할을 발견할 수 있어요."}},
 craft:{
 headline:"만들고 표현해 온 것이 새로운 쓰임과 기회를 만날 수 있는 한 해",
 intro:"올해는 생각을 실제 결과로 보여주는 일에 힘이 실려요. 그 결과가 다른 사람에게 어떻게 쓰이는지 확인하는 과정에서, 그동안 몰랐던 자신의 능력이나 활동의 가능성이 드러날 수 있답니다.",
 scene:"작은 결과물도 누군가의 필요와 맞닿으면 앞으로 이어갈 활동의 단서가 될 수 있어요.",
 close:"무엇을 더 많이 만드느냐보다 내 결과물이 어디에 쓰이는지 발견하는 것이 올해의 의미예요.",
 pressure:"결과에 대한 기대가 커져도 부담까지 늘리지 않을 때, 만들어 온 것이 다음 기회의 바탕이 되겠지요.",
 career:{career_transition:"기존 업무에서 익힌 기술을 다른 분야의 작은 결과물로 보여주며 새 일의 가능성을 발견할 수 있어요.",freelance_self_employed:"기존 결과물을 다른 고객층이나 용도에 맞게 만들어 보면서 새로운 쓰임을 확인할 수 있어요.",student:"배운 내용을 직접 만든 결과물에 담으면서 흥미가 실제 능력으로 이어질 수 있어요.",job_seeking:"준비한 내용을 눈에 보이는 결과물로 정리하는 과정이 자신의 강점을 발견하는 계기가 될 수 있어요."}},
 learning_apply:{
 headline:"배워 온 내용을 직접 펼치면서 새로운 능력을 발견하는 시간이 찾아와요",
 intro:"올해는 읽거나 들었던 지식을 글, 작업물, 실습처럼 직접 확인할 수 있는 형태로 옮기는 데 의미가 있어요. 이전에 흥미를 느꼈던 분야가 실제 작업이나 활동으로 연결되면, 생각과 경험의 간격이 좁아질 수 있답니다.",
 scene:"익히기만 했던 기술을 직접 사용해 보는 과정에서 더 깊이 배우고 싶은 분야가 선명해질 수 있어요.",
 close:"올해의 배움은 많이 아는 것보다 혼자서 다시 해낼 수 있는 능력으로 남기는 데 의미가 있어요.",
 pressure:"배움과 실행을 한꺼번에 늘리기보다 둘을 연결할 수 있을 때 올해의 경험이 더 알차게 남을 거예요.",
 career:{student:"과제나 프로젝트에서 배운 내용을 활용하면서 이전에는 생각하지 못한 관심 분야를 발견할 수 있어요.",career_transition:"관심 직무의 작은 과제를 직접 해보면 배울 내용과 이미 익숙한 작업을 구분할 수 있어요.",freelance_self_employed:"새로 익힌 기술을 기존 작업에 접목하면서 자신만의 작업 방식이 만들어질 수 있어요."}},
 autonomy:{
 headline:"정해진 역할 속에서도 스스로 선택할 수 있는 자리를 찾게 되는 해",
 intro:"올해는 스스로 결정하고 싶은 마음과 맡은 역할에서 요구되는 기준이 함께 두드러져요. 익숙한 방식이 답답하게 느껴질 때도 있겠지만, 어떤 부분을 직접 결정할 수 있는지 알아가는 것이 중요한 변화랍니다.",
 scene:"함께 정한 기준과 내 방식 사이에서 역할의 경계를 다시 정하는 일이 생길 수 있어요.",
 close:"올해는 책임에서 벗어나는 것보다 자신의 판단으로 맡을 수 있는 일을 발견하는 것이 중요합니다.",
 pressure:"맡은 몫과 스스로 선택할 몫을 구분하는 일이 올해 나만의 자리를 만드는 중요한 기준이 될 거예요.",
 career:{employed:"정해진 업무 안에서도 자신의 방법을 적용할 수 있는 범위가 어디까지인지 확인하는 일이 중요해질 수 있어요.",career_transition:"현재 맡은 역할보다 직접 결정할 수 있는 범위가 넓은 일에 관심이 옮겨갈 수 있어요.",freelance_self_employed:"의뢰인이 원하는 방식과 자신의 작업 방식이 만나는 지점에서 새로운 작업 기준을 찾을 수 있어요."}},
 resources:{
 headline:"새로운 제안 속에서 시간과 비용을 들일 만한 일을 가려내요",
 intro:"올해는 시간이나 비용을 들여 시작한 활동에서 실제로 얻는 것이 무엇인지 돌아보게 될 수 있어요. 눈앞의 제안뿐 아니라 이미 해오던 일의 쓰임을 다시 확인하면서, 오래 가져갈 활동과 잠시 시도할 활동을 구분하게 될 수 있답니다.",
 scene:"활동을 늘리는 과정에서 시간이나 비용을 배분하는 방식에도 변화가 생길 수 있어요.",
 close:"올해 발견한 기회 중 실제로 시간과 비용을 들여 지속할 수 있는 것을 남기는 데 의미가 있어요.",
 pressure:"활동의 규모보다 감당할 수 있는 조건이 분명할 때, 새 제안도 오래 이어갈 경험이 될 수 있어요.",
 career:{freelance_self_employed:"새로운 의뢰나 작업 형태를 고려할 때 실제 투입하는 시간과 작업 조건이 이전보다 중요하게 느껴질 수 있어요.",career_transition:"새 분야의 매력뿐 아니라 기존 기술을 어느 정도 활용할 수 있는지도 새로운 일의 조건으로 떠오를 수 있어요.",homemaker:"가정에서 해오던 활동 외에도 시간을 내어 시험해 볼 만한 관심사가 생길 수 있어요."}},
 obligations:{
 headline:"맡아 온 역할이 달라지며 자신의 책임과 권한을 다시 정할 수 있어요",
 intro:"올해는 함께 맡는 일에서 자신의 책임과 다른 사람의 책임을 구분해야 할 일이 생길 수 있어요. 이전과 같은 방식으로 책임을 이어가기보다 맡은 역할을 정리하거나 다른 기준으로 일하게 되는 변화에 주목할 만하답니다.",
 scene:"함께하는 일에서 책임의 범위와 결정권이 서로 어긋나는 부분이 드러날 수 있어요.",
 close:"올해는 일의 양을 늘리기보다 책임과 결정권이 함께 주어지는 역할을 찾는 데 의미가 있어요.",
 pressure:"책임의 무게와 실제로 쓸 수 있는 힘을 함께 고려할 때, 앞으로의 역할도 한결 명확해질 거예요.",
 career:{employed:"업무가 겹치는 상황에서 기존에 맡던 일과 새롭게 요구받는 일을 구분해야 하는 장면이 생길 수 있어요.",career_transition:"새 일을 고를 때 직무 이름보다 실제 맡게 될 책임과 결정할 수 있는 범위가 더 중요하게 다가올 수 있어요.",student:"공동 과제나 활동에서 맡는 역할이 달라지면서 자신의 몫을 분명히 정할 필요가 생길 수 있어요."}},
 preparation:{
 headline:"경험과 배움을 차곡차곡 쌓으며 앞으로 맡을 역할을 준비하는 한 해",
 intro:"올해는 준비해 온 지식이나 경험이 실제 역할과 맞닿는 지점에 주목할 만해요. 새로운 책임을 앞두고 부족한 부분을 배우거나 이미 알고 있는 내용을 다듬는 과정에서, 앞으로 어떤 일을 이어갈지 구체적인 그림이 생길 수 있답니다.",
 scene:"기존 경험을 활용할 수 있는 일과 추가로 익혀야 할 일이 구분되는 계기가 생길 수 있어요.",
 close:"배움이 실제 역할에 연결될 때 지금까지 준비한 시간이 자신의 든든한 바탕이 되어줄 거예요.",
 pressure:"이미 익힌 기술과 새로 배울 내용을 구분하면 앞으로 어떤 역할을 준비해야 할지 분명해집니다.",
 career:{student:"배운 내용을 어떤 활동이나 역할에서 활용할지 생각하면서 학습의 방향이 달라질 수 있어요.",job_seeking:"준비해 온 역량이 어떤 직무의 요구와 맞닿는지 확인하면서 배움의 우선순위가 달라질 수 있어요.",career_transition:"기존 경력에 필요한 기술을 더하는 과정에서 새 역할을 구체적으로 그려 볼 수 있어요."}},
 sharing:{
 headline:"함께하는 일의 기회가 넓어지는 만큼 내 몫의 기준도 중요해져요",
 intro:"올해는 다른 사람과 일을 나누거나 함께 활용할 자원이 늘어나는 흐름에 주목할 만해요. 공동의 기회가 생겼을 때 각자 맡는 역할과 실제 돌아오는 몫이 어떻게 연결되는지 이전보다 선명하게 보일 수 있답니다.",
 scene:"함께 시작하는 활동에서는 시간과 비용, 결과물을 나누는 기준이 새로운 과제가 될 수 있어요.",
 close:"서로의 몫이 분명할수록 함께 얻은 경험도 내게 오래 남는 기회가 될 거예요.",
 pressure:"공동의 기회를 모두 내 책임으로 가져오지 않을 때, 함께하는 일의 의미도 더 분명해질 거예요.",
 career:{freelance_self_employed:"공동 작업을 고려할 때 담당하는 작업과 실제 비용·보상을 나누는 조건이 중요하게 느껴질 수 있어요.",employed:"동료와 업무를 함께 맡는 과정에서 결과를 내는 방식뿐 아니라 각자의 기여가 드러나는 방식도 달라질 수 있어요."}},
 expression:{
 headline:"내 생각을 직접 표현하며 함께하는 일에서 새로운 역할을 찾아가요",
 intro:"올해는 자신의 생각이나 방식이 다른 사람과 만날 때 어떤 결과가 나오는지 직접 경험하기 좋은 흐름이에요. 익숙한 활동에서도 새로운 의견을 내거나 직접 만든 것을 보여주면서, 혼자서는 발견하기 어려웠던 가능성이 드러날 수 있답니다.",
 scene:"같은 활동을 하더라도 누군가와 생각을 주고받는 과정에서 결과물의 방향이 달라질 수 있어요.",
 close:"다른 사람의 의견을 듣되 자신의 생각이 실제 결과에 어떻게 반영되는지 알아가는 것이 올해의 의미예요.",
 pressure:"의견을 내는 일과 그 결과를 감당하는 일이 균형을 이룰 때, 올해의 경험도 더 단단해질 거예요."},
 research:{
 headline:"익숙한 지식과 새로운 관심사가 만나 배움의 방향이 달라질 수 있어요",
 intro:"올해는 이전에 배웠던 내용을 새로운 정보와 비교하며 더 깊게 이해하고 싶은 주제를 발견할 수 있어요. 관심사가 늘어나는 것 자체보다 새로운 정보가 지금까지의 경험과 연결되면서, 더 깊이 알아보고 싶은 주제가 구체적으로 드러나는 데 의미가 있답니다.",
 scene:"낯선 분야를 접하는 과정에서 지금까지 익힌 지식을 다른 방식으로 활용할 단서가 생길 수 있어요.",
 close:"새로운 것을 얼마나 많이 배우느냐보다 오래 탐구하고 싶은 주제를 발견하는 것이 올해의 의미예요.",
 pressure:"배울 것을 무작정 늘리기보다 지금까지의 경험과 연결할 때 새 관심사도 오래 남을 거예요."},
 independence:{
 headline:"함께하는 사람들 속에서 나만의 방식과 역할이 한층 뚜렷해질 수 있어요",
 intro:"올해는 주변과 비교하거나 함께 움직이는 과정에서 내 방식이 무엇인지 선명해질 수 있어요. 같은 목표를 가진 사람과도 선택하는 방법이 다를 수 있고, 그 차이가 자신의 능력과 역할을 새롭게 확인하는 계기가 될 수 있답니다.",
 scene:"함께하는 활동에서도 누구와 어떤 부분을 나누고 무엇을 직접 맡을지 중요해지는 흐름이에요.",
 close:"올해는 주변과 같은 결과를 내는 것보다 스스로 맡아 해낼 수 있는 일을 찾는 데 의미가 있어요.",
 pressure:"다른 사람의 몫까지 자신의 책임으로 받아들이지 않을 때 내 역할도 더 분명해질 거예요."},
 result_support:{
 headline:"새로운 배움이 해오던 일의 쓰임을 넓히고 실제 경험으로 이어져요",
 intro:"올해는 이미 알고 있던 것을 새로운 정보와 연결하면서 실제 활용 방법을 발견하는 데 의미가 있어요. 관심 있는 것을 더 알아보는 일과 시간이나 비용을 들여 직접 경험하는 일이 맞물리면서, 막연했던 계획도 조금씩 구체화될 수 있답니다.",
 scene:"기존에 익힌 내용이 다른 활동에 활용될 수 있는지 직접 확인하는 경험에 주목할 만해요.",
 close:"알게 된 것을 실제로 써 볼 수 있는 기회가 올해의 배움을 오래 남게 해줄 거예요.",
 pressure:"배움에 들이는 시간과 비용이 실제 활용으로 이어질 때 새로운 경험의 가치도 선명해질 거예요."}
};
const PAIRS:Record<string,string>={"officer+wealth":"responsibility","output+wealth":"craft","output+resource":"learning_apply","officer+peer":"autonomy","wealth+wealth":"resources","officer+officer":"obligations","officer+resource":"preparation","peer+wealth":"sharing","output+peer":"expression","resource+resource":"research","peer+peer":"independence","resource+wealth":"result_support","officer+output":"autonomy","peer+resource":"research","output+output":"craft"};
const SINGLE:Record<Family,string>={wealth:"resources",officer:"obligations",output:"craft",resource:"research",peer:"independence"};
export function choosePreviewStory(e:PreviewEvidence,love:LoveSituationKey,career:CareerSituationKey){
 const primary=e.annualFamilies[0]??"resource",secondary=e.annualFamilies[1]??primary;
 const key=[primary,secondary].sort().join("+");
 let id=PAIRS[key]??SINGLE[primary];
 // When both annual themes are identical, use a corroborating longer-cycle
 // theme only if it is present in the visible natal structure or month/hidden roots.
 // This is editorial theme selection, never a numerical fortune score.
 if(primary===secondary){
  const support=e.daeunFamilies.find(f=>f!==primary&&(e.counts[f]>0||e.monthFamily===f||e.activeHidden.some(h=>h.family===f)));
  if(support)id=PAIRS[[primary,support].sort().join("+")]??id;
 }
 const s=STORIES[id];
 const demand=e.annualFamilies.some(f=>f==="officer"||f==="wealth"||f==="output");
 const weak=e.strength.level==="weak"||e.strength.level==="very_weak";
 const pressured=demand&&(weak||e.annualDaeunTension||e.daeunFamilies.includes("officer")||e.phase==="contracting");
 let scene=s.scene,context="none";
 // Only use a career example when the narrative concerns work/learning and
 // a relevant annual/natal/long-cycle interaction supports that framing.
 const workRelevant=(e.monthTension||e.monthConnection||e.counts[primary]>0||e.monthFamily===primary||e.activeHidden.some(h=>h.family===primary))&&(demand||e.annualFamilies.includes("resource"));
 if(workRelevant&&s.career?.[career]){scene=s.career[career]!;context="career";}
 // Day-branch contact is evidence for a personal-life example, not a
 // prediction of meeting, separation or a partner's behavior.
 if(e.dayTension&&["married","dating","engaged"].includes(love)&&["responsibility","obligations","autonomy","resources"].includes(id)&&(!workRelevant||!s.career?.[career])){
  scene="새 역할이나 활동에 시간을 쓰는 방식이 달라지면서 가까운 사람과 함께 보내는 일상에도 조정할 부분이 생길 수 있어요.";context="love";
 }else if(e.dayConnection&&["new_connection","interested_person","dating"].includes(love)&&["sharing","expression","independence"].includes(id)){
  scene="함께하는 활동에서 서로의 방식이나 관심사를 직접 알아가는 과정이 가까운 관계에도 의미 있는 경험이 될 수 있어요.";context="love";
 }
 // Do not insert independent personality descriptions. The phase and natal
 // recurrence determine the relevant form of the same year's story.
 const recurrence=e.counts[primary]>0||e.activeHidden.some(h=>h.family===primary);
 let intro=s.intro;
 if(id==="responsibility"&&e.monthTension&&e.phase==="expanding"){
  intro="올해는 지금까지 익힌 기술을 다른 업무에서 써볼 기회에 주목해 보세요. 익숙한 일이라도 담당 범위나 협업 방식이 달라지면 이전과 같은 방법으로 처리하기 어려울 수 있습니다.";
 }else if(id==="research"&&e.phase==="contracting"){
  intro="올해는 새 관심사를 계속 늘리기보다 이미 익혀 온 내용을 깊이 들여다보게 되는 흐름이에요. 예전에는 흩어져 있던 지식이 하나의 주제로 모이면서, 앞으로 더 집중하고 싶은 배움이 뚜렷해질 수 있답니다.";
 }else if(id==="craft"&&!recurrence){
  intro="올해는 아직 익숙하지 않은 일도 직접 만들어 보면서 자신의 능력을 확인하는 흐름이에요. 완성된 결과를 처음부터 기대하기보다, 실제로 해본 경험이 다른 활동으로 이어질 가능성에 주목할 만하답니다.";
 }
 // These are alternative complete opening paragraphs, not inserted personality facts.
 const alternatives:Partial<Record<string,{headline:string;intro:string}>>={
  responsibility:{headline:"새로운 역할을 맡는 과정에서 그동안의 경험이 다시 힘을 발휘해요",intro:"올해는 익숙한 기술을 다른 업무에 사용하면서 맡을 수 있는 일의 범위를 알아가는 시기예요. 같은 일을 반복하기보다 그동안 익힌 방법을 새로운 과제에 적용해 보는 데 의미가 있습니다."},
  craft:{headline:"관심만 두었던 일을 직접 만들며 내 능력의 새로운 쓰임을 발견해요",intro:"올해는 아직 익숙하지 않은 일도 직접 만들어 보면서 자신의 능력을 확인하는 흐름이에요. 완성된 결과를 처음부터 기대하기보다, 실제로 해본 경험이 다른 활동으로 이어질 가능성에 주목할 만하답니다."},
  learning_apply:{headline:"새로 익힌 지식을 직접 써 보며 앞으로 집중할 분야가 또렷해져요",intro:"올해는 익숙한 지식을 다른 과제에 적용해 보면서 아직 경험하지 못한 분야를 탐색하는 데 의미가 있어요. 새로 익힌 내용을 작은 작업에 사용해 보면 어떤 배움이 자신의 활동과 맞닿는지 선명해질 수 있답니다."},
  autonomy:{headline:"기존 역할과 나만의 방식이 부딪히면서 새로운 일의 기준이 생겨요",intro:"올해는 이전부터 맡아 온 역할과 자신이 직접 선택하고 싶은 방식이 맞지 않는 부분이 드러날 수 있어요. 그 차이가 커질수록 정해진 기준 안에서 어디까지 자신의 판단을 발휘할지 생각하게 되는 흐름이랍니다."},
  resources:{headline:"이미 해오던 활동의 쓰임을 다시 발견하며 오래갈 기회를 가려내요",intro:"올해는 이미 시간과 노력을 들인 일이 다른 조건에서도 쓸모가 있는지 살펴볼 만해요. 새 제안이 들어온다면 활동을 늘리기 전에 지금 가진 기술로 해결할 수 있는 일이 무엇인지 비교해 보세요."},
  obligations:{headline:"익숙한 책임이 재편되면서 앞으로 맡을 역할의 기준이 달라져요",intro:"올해는 익숙하게 맡아 왔던 일에서도 담당자나 결정권을 다시 정해야 할 상황이 생길 수 있어요. 예전에는 자연스럽게 맡았던 일이라도 실제 결정할 수 있는 범위가 어디까지인지 다시 보게 된답니다."},
  preparation:{headline:"이미 쌓은 지식을 다듬으며 앞으로 맡을 역할에 한 걸음 가까워져요",intro:"올해는 새로운 준비를 늘리기보다 이미 배워 온 것을 실제 역할과 연결하는 데 의미가 있어요. 자신이 익힌 내용 중 어떤 것이 앞으로 맡을 일에 쓰이는지 알아가는 과정이 배움의 방향을 정해줄 수 있답니다."},
  sharing:{headline:"함께해 온 일의 역할과 보상을 다시 살피며 내 몫을 분명히 해요",intro:"올해는 사람들과 이미 함께해 온 활동에서 각자 맡는 일과 얻는 결과의 관계가 더 뚜렷해질 수 있어요. 익숙한 협업이라도 시간이나 자원을 나누는 방식이 달라지는 부분에 주목할 만하답니다."},
  expression:{headline:"새로운 사람과 의견을 나누며 내 생각을 실제 결과로 발전시켜요",intro:"올해는 혼자 구상하던 내용을 다른 사람에게 보여주고 구체적인 의견을 듣는 과정에 주목할 만해요. 서로 다른 관점이 만났을 때 기존에 생각했던 방법과는 다른 결과물이 만들어질 가능성에 주목할 만하답니다."},
  research:{headline:"이미 배워 온 지식을 한곳에 모으며 깊이 탐구할 주제를 발견해요",intro:"올해는 새 관심사를 계속 늘리기보다 이미 익혀 온 내용을 깊이 들여다보게 되는 흐름이에요. 예전에는 흩어져 있던 지식이 하나의 주제로 모이면서, 앞으로 더 집중하고 싶은 배움이 뚜렷해질 수 있답니다."},
  independence:{headline:"익숙한 사람들과 함께하더라도 자신의 역할이 새롭게 드러나요",intro:"올해는 이미 함께해 온 사람들과 같은 목표를 향해 움직이더라도 각자의 방식에 차이가 나타날 수 있어요. 이전처럼 주변에 맞추기보다 자신이 직접 맡을 수 있는 일을 발견하는 과정이 의미 있답니다."},
  result_support:{headline:"해오던 일에 배움을 더하며 새로운 활용 방법을 발견할 수 있어요",intro:"올해는 지금까지 익혀 온 기술이나 지식을 다른 방식으로 활용하는 데 의미가 있어요. 새로운 정보를 찾아보는 과정에서 이미 해오던 활동의 쓰임을 넓힐 단서가 드러날 수 있답니다."}
 };
 let headline=s.headline,variant="base";
 const alternative=alternatives[id];
 if(id==="responsibility"&&e.monthTension&&e.phase==="expanding"){
  headline="쌓아온 경험을 다른 업무에 펼치며 일의 방향을 다시 찾는 한 해";variant="annual-month-tension";
 }else if(alternative&&(e.monthTension||e.phase==="resetting"||e.phase==="contracting"||!recurrence)){
  headline=alternative.headline;intro=alternative.intro;variant=e.monthTension?"annual-month-contact":!recurrence?"new-theme":"annual-phase";
 }
 const close=pressured?s.pressure:s.close;
 return {headline,body:intro+"\n\n"+scene+" "+close,decision:{story:id,variant,primary,secondary,recurrence,workRelevant,context,pressured,monthTension:e.monthTension,dayTension:e.dayTension,dayConnection:e.dayConnection,phase:e.phase}};
}
