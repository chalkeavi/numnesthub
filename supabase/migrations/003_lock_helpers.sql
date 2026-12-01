-- =========================================================
-- 003: internal helpers are not part of the public API
-- Only the database's own functions use these; signed-in users had no reason
-- to call them directly (found in the live security test, 1 Dec 2026).
-- =========================================================
revoke execute on function public.gen_bhishi_code()                 from public, anon, authenticated;
revoke execute on function public.draw_date(date, int, int)         from public, anon, authenticated;
revoke execute on function public.clean_label(text, text)           from public, anon, authenticated;
