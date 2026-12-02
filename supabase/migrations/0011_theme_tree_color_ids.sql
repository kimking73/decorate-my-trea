-- =========================================================
-- 0011 — 트리 색·배경 테마 id 확정 (D3 다시 그린 그림, 2026-12-02, spec.md 4.7 · 5.3)
--   theme      : 새 id forest · magenta · charcoal (classic · chalkboard 유지, 예전 snow · pink · night · postech 도 허용)
--   tree_color : 새 id beige · cream · gray (green 유지, 예전 red · snow · gold · pink · navy 도 허용)
-- 예전 id 는 앱에서 retired(선택지에서만 뺌)라 DB 에서는 계속 받는다 — 이미 저장된 트리를 지키기 위해.
--
-- 순서: 0010(PR #33)이 같은 이름의 제약을 처음 만든다. 0010 을 적용할 거면 그 **다음에** 이 파일을 적용하고,
-- 이 파일 뒤에 0010 을 다시 돌리지 않는다 (0010 은 자기 목록에 없는 값을 classic · null 로 되돌린다).
-- 0010 이 없어도 이 파일만으로 같은 제약이 생긴다. 재실행해도 안전하다.
-- id 를 늘릴 때는 lib/constants.ts(THEMES · TREE_COLORS)와 이 제약을 함께 고친다.
-- =========================================================

-- 목록에 없는 값(예: REST 로 직접 넣은 "constructor")은 지우지 않고 기본값으로 되돌린 뒤 제약을 건다 (0010 과 같은 방식)
update public.trees set theme = 'classic'
  where theme not in ('classic', 'forest', 'magenta', 'charcoal', 'chalkboard', 'snow', 'pink', 'night', 'postech');
update public.trees set tree_color = null
  where tree_color is not null
    and tree_color not in ('green', 'beige', 'cream', 'gray', 'red', 'snow', 'gold', 'pink', 'navy');

alter table public.trees drop constraint if exists trees_theme_known;
alter table public.trees add constraint trees_theme_known
  check (theme in ('classic', 'forest', 'magenta', 'charcoal', 'chalkboard', 'snow', 'pink', 'night', 'postech'));

alter table public.trees drop constraint if exists trees_tree_color_known;
alter table public.trees add constraint trees_tree_color_known
  check (tree_color is null or tree_color in ('green', 'beige', 'cream', 'gray', 'red', 'snow', 'gold', 'pink', 'navy'));
