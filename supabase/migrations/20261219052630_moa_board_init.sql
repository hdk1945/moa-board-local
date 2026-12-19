-- 모아보드: 보드·카드 테이블, 권한 규칙(RLS), 사진 버킷, 실시간
-- 규칙
--   보드 만들기: 로그인한 본인만 (owner = 본인)
--   보드 읽기: 누구나 (링크를 받은 사람)
--   카드 읽기·붙이기: 가입 없이 누구나
--   카드 지우기: 그 보드 주인만
--   보드·카드 고치기: 아무도 (정책 없음)

-- ---------- 테이블 ----------

create table public.boards (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  description text check (char_length(description) <= 500),
  created_at timestamptz not null default now()
);

create table public.cards (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards (id) on delete cascade,
  author_name text not null check (char_length(btrim(author_name)) between 1 and 20),
  content text not null check (char_length(content) between 1 and 1000),
  color text not null default 'paper'
    check (color in ('butter', 'peach', 'mint', 'sky', 'lilac', 'paper')),
  -- 사진은 이 프로젝트의 card-images 버킷 주소만 받는다
  image_url text check (
    image_url like 'https://dakrbjmdfoseywpyfryu.supabase.co/storage/v1/object/public/card-images/%'
  ),
  created_at timestamptz not null default now()
);

-- 내 보드 목록(owner, 최신순)과 보드의 카드 목록(board_id, 최신순)
create index boards_owner_created_at_idx on public.boards (owner, created_at desc);
create index cards_board_id_created_at_idx on public.cards (board_id, created_at desc);

-- ---------- 권한 규칙 (RLS) ----------

alter table public.boards enable row level security;
alter table public.cards enable row level security;

create policy "보드 읽기: 누구나"
  on public.boards for select
  to anon, authenticated
  using (true);

create policy "보드 만들기: 로그인한 본인만"
  on public.boards for insert
  to authenticated
  with check ((select auth.uid()) = owner);

create policy "카드 읽기: 누구나"
  on public.cards for select
  to anon, authenticated
  using (true);

create policy "카드 붙이기: 가입 없이 누구나"
  on public.cards for insert
  to anon, authenticated
  with check (true);

create policy "카드 지우기: 보드 주인만"
  on public.cards for delete
  to authenticated
  using (
    exists (
      select 1 from public.boards b
      where b.id = cards.board_id
        and b.owner = (select auth.uid())
    )
  );

-- 테이블 접근 권한도 필요한 것만 남긴다 (RLS 위에 한 겹 더)
revoke all on public.boards, public.cards from anon, authenticated;
grant select on public.boards to anon, authenticated;
grant insert (owner, title, description) on public.boards to authenticated;
grant select on public.cards to anon, authenticated;
grant insert (board_id, author_name, content, color, image_url) on public.cards to anon, authenticated;
grant delete on public.cards to authenticated;

-- ---------- 실시간 ----------

alter publication supabase_realtime add table public.cards;

-- ---------- 사진 버킷 ----------

-- 공개 읽기, 2MB 이하, 이미지 형식만
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'card-images', 'card-images', true, 2097152,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
);

-- 올리기만 누구나 (카드를 가입 없이 붙이므로). 목록 보기·고치기·지우기 정책은 두지 않는다.
-- 공개 버킷이라 파일 주소로 보는 것은 정책 없이 된다.
create policy "사진 올리기: 누구나 card-images에만"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'card-images');
