import SocialLoginScreen from "../../components/auth/SocialLoginScreen";

export default function LoginPage() {
  return (
    <SocialLoginScreen
      title="다시 만나서 반가워요"
      description={
        <>
          사용하던 계정으로 로그인하고
          <br />
          나의 운로그를 이어가세요
        </>
      }
      action="로그인"
      other={{ question: "처음 방문하셨나요?", label: "가입하기", href: "/signup" }}
    />
  );
}
