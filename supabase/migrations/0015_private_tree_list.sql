-- =========================================================
-- 0015 — 학생 트리 목록 숨기기 · 장식 닉네임 숨기기 (2026-12-07, spec.md 4.2 · 5.3)
--   anon 키로 `GET /rest/v1/trees?select=slug,owner_name` 한 번이면 모든 학생의 이름·트리 주소가 나왔다.
--   학생 트리는 주소(slug)를 아는 사람만 열 수 있게: 테이블 직접 조회는 내 트리·관리자·열린 교수님/특별 트리만,
--   주소로 트리 하나를 여는 것은 get_tree_by_slug() 로.
-- 배포 순서: 이 파일을 운영 DB 에 먼저 적용한 뒤 앱을 배포한다
--   (예전 앱은 trees 를 slug 로 직접 읽으므로, 이 파일만 적용되고 앱이 예전이면 남의 학생 트리가 404 가 된다 — 바로 이어서 배포).
-- 재실행해도 안전하다.
-- =========================================================

drop policy if exists "trees readable" on public.trees;
create policy "trees readable" on public.trees for select
  using (
    (kind <> 'user' and is_open)
    or owner_id = (select auth.uid())
    or (select public.is_admin())
  );

-- 주소로 트리 하나 열기. 보이는 범위는 예전 정책(0006)과 같다: 학생 트리 · 열린 트리 · 내 트리 · 관리자.
-- 정확한 slug 한 개만 받으므로 목록을 긁을 수 없다. read_key·claim_code 는 돌려주지 않는다.
create or replace function public.get_tree_by_slug(p_slug text)
returns table (
  id uuid, owner_id uuid, slug text, title text, owner_name text, theme text, department text,
  kind text, description text, is_open boolean, tree_color text, created_at timestamptz
)
language sql stable security definer set search_path = public as $$
  select t.id, t.owner_id, t.slug, t.title, t.owner_name, t.theme, t.department,
         t.kind, t.description, t.is_open, t.tree_color, t.created_at
  from public.trees t
  where t.slug = p_slug
    and (t.kind = 'user' or t.is_open or t.owner_id = auth.uid() or public.is_admin());
$$;
revoke all on function public.get_tree_by_slug(text) from public, anon, authenticated, service_role;
grant execute on function public.get_tree_by_slug(text) to anon, authenticated, service_role;

-- 장식 목록(get_ornaments)은 누구나 부를 수 있어 공개 전에도 보낸 사람 닉네임이 보였다 (고백 편지에 실명을 쓰면 드러남).
-- 화면은 트리 위에 닉네임을 그리지 않고, 편지 창의 "From. 닉네임"은 편지 목록(본문과 함께, 공개 뒤)에서 온다.
-- 그래서 닉네임은 늘 빈 문자열로 돌려준다. 반환 모양은 그대로라 예전 앱도 동작한다.
create or replace function public.get_ornaments(p_tree_id uuid)
returns table (id uuid, ornament_type text, nickname text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select l.id, l.ornament_type, ''::text, l.created_at
  from public.letters l
  where l.tree_id = p_tree_id and not l.hidden and (select public.can_view_tree(p_tree_id))
  order by l.created_at asc;
$$;
