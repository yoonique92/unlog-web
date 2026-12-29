-- 로그인 기록. 쿠키에는 무작위 토큰만 있고 여기에는 그 해시만 저장한다.
-- 로그아웃하면 행을 지워 같은 쿠키를 다시 쓸 수 없게 한다.

BEGIN;
CREATE TABLE public.auth_sessions (
  token_hash text PRIMARY KEY CHECK (length(token_hash) = 64),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('kakao', 'naver', 'google')),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  CHECK (expires_at > created_at)
);
CREATE INDEX auth_sessions_user_idx ON public.auth_sessions (user_id);
CREATE INDEX auth_sessions_expires_idx ON public.auth_sessions (expires_at);
ALTER TABLE public.auth_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.auth_sessions FROM PUBLIC;
COMMIT;
