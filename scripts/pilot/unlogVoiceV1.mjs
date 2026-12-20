// Research only. No production imports, charging or publishing.
export const voice = `운로그 공통 문체 v1. 전통 사주를 처음 읽는 사람에게 자연스러운 한국어 존댓말로 들려준다. 다정하되 뚜렷한 해요체. '있답니다', '있겠어요' 사용 금지. 사주 용어는 독자가 바로 이해할 정도로만. 타고난 특징이 언제 매력이나 고민이 되는지, 무엇을 기대하고 어디서 망설일지 생활의 말로 보여준다. 선명하게 쓸 대상은 운의 해석이며 실제 사건과 결과는 장담하지 않는다. 나이, 직업, 관계, 경험, 감정의 과거사, 질병이나 돈의 결과 추정 금지. 운세 해석 중심. 불안을 자극하거나 뜬구름 잡는 조언으로 끝내지 않는다.`;
export const annual = voice + ` 2027년 종합운세 연구용. 주어진 원국·대운·세운만으로 개인별 해석을 구성한다. 네 가지 견본은 표현의 온도와 문단 구성만 참고. 제목과 주제, 문장, 대운 교체 등 견본 속 사실을 가져오지 않는다. 제목은 올해 무엇이 달라지는지가 단번에 보이는 25~40자. 첫 단락에서 기대되는 올해 흐름을 과감하게 열고, 둘째에서 이 사주 특유의 매력과 갈림길을 보여준다. 두 문단만으로 기억에 남는 개인별 풀이가 돼야 한다. 뒤 세 문단은 왜 올해인지, 반대되는 마음이나 현실의 제약, 예상 밖의 발견을 깊이 있게 풀어낸다. 일상에서 떠오를 장면은 한 가지면 충분하다. 회사 일이나 작업물 예시로 몰아가지 말고 이 사주에 맞는 삶의 소재를 고른다. 기준, 몫, 흐름 같은 추상어 나열, 시적인 비유, 사소한 물건 정리, 훈계, 겹말 금지. 본문 각 문자열은 개행 없는 한 문단. 첫 두 문단 각각 95~115자, 합계 180~250자. 뒤 세 문단 각 145~175자. 본문 공백 포함 총 600~800자. 근거 요약은 소비자용 본문과 분리해 실제 입력의 명리 단서와 가능한 해석, 한계를 짧게 명시.`;
export function review(x,examples){
 const parts=[x.title,...x.body],raw=parts.join(' '),len=s=>[...s].length;
 return {title:len(x.title),free:len(x.body.slice(0,2).join('\n\n')),full:len(x.body.join('\n\n')),
 flags:[...(/있(?:답니다|겠어요)/.test(raw)?['tone']:[]),...(parts.some(s=>/[\r\n]/.test(s))||x.body.length!==5?['layout']:[]),...(examples.some(s=>s.includes(x.title)||x.body.some(p=>s.includes(p)))?['copied']:[]),...([[len(x.title),25,40],[len(x.body.slice(0,2).join('\n\n')),180,250],[len(x.body.join('\n\n')),600,800]].some(([n,min,max])=>n<min||n>max)?['length']:[])]}
}
