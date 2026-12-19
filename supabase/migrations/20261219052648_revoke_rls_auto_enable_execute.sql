-- 보안 점검(advisors) 경고 처리: Supabase가 만든 RLS 자동 적용 함수(이벤트 트리거용)를
-- 브라우저 API(/rest/v1/rpc)에서 부를 수 없게 한다. 이벤트 트리거 자체는 계속 동작한다.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
