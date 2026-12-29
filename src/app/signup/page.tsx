import SocialLoginScreen from "../../components/auth/SocialLoginScreen";

export default function SignupPage() {
  return (
    <SocialLoginScreen
      title="운로그 시작하기"
      description={
        <>
          내 캐릭터를 저장하고
          <br />
          나만의 로그 프렌즈를 만들어보세요
        </>
      }
      action="시작하기"
      other={{ question: "이미 계정이 있나요?", label: "로그인", href: "/login" }}
    />
  );
}
