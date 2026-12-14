-- =========================================================
-- 0019 — 배경 테마 exam(시험기간 불꽃) 허용 (2026-12-11, spec.md 4.3 · 4.7 · 5.3)
--   학생 트리(kind = 'user')가 고르는 새 테마. 짝 트리 색은 기존 gray (tree_color 제약은 그대로).
--   0011 다음에 적용한다. 재실행해도 안전하다.
-- =========================================================
alter table public.trees drop constraint if exists trees_theme_known;
alter table public.trees add constraint trees_theme_known
  check (theme in ('classic', 'forest', 'magenta', 'charcoal', 'chalkboard',
                   'snow', 'pink', 'night', 'postech', 'exam'));
