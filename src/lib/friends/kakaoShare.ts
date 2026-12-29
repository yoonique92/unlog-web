type KakaoShareSdk = {
  isInitialized: () => boolean;
  init: (javascriptKey: string) => void;
  Share: {
    sendDefault: (options: {
      objectType: "text";
      text: string;
      link: { mobileWebUrl: string; webUrl: string };
      buttons: Array<{ title: string; link: { mobileWebUrl: string; webUrl: string } }>;
    }) => void;
  };
};

declare global {
  interface Window {
    Kakao?: KakaoShareSdk;
  }
}

let kakaoSdkPromise: Promise<KakaoShareSdk> | null = null;

function loadKakaoSdk() {
  if (window.Kakao) return Promise.resolve(window.Kakao);
  if (kakaoSdkPromise) return kakaoSdkPromise;

  kakaoSdkPromise = new Promise<KakaoShareSdk>((resolve, reject) => {
    const fail = () => reject(new Error("카카오 SDK를 불러오지 못했습니다."));
    const script = document.createElement("script");
    script.src = "https://t1.kakaocdn.net/kakao_js_sdk/2.8.1/kakao.min.js";
    script.integrity = "sha384-OL+ylM/iuPLtW5U3XcvLSGhE8JzReKDank5InqlHGWPhb4140/yrBw0bg0y7+C9J";
    script.crossOrigin = "anonymous";
    script.onload = () => (window.Kakao ? resolve(window.Kakao) : fail());
    script.onerror = fail;
    document.head.appendChild(script);
  });

  return kakaoSdkPromise;
}

export async function shareInviteWithKakao(javascriptKey: string, inviteLink: string) {
  const kakao = await loadKakaoSdk();
  if (!kakao.isInitialized()) kakao.init(javascriptKey);

  const link = { mobileWebUrl: inviteLink, webUrl: inviteLink };
  kakao.Share.sendDefault({
    objectType: "text",
    text: "운로그에서 나만의 캐릭터를 만들고 로그 프렌즈가 되어주세요!",
    link,
    buttons: [{ title: "로그 프렌즈 참여하기", link }],
  });
}
