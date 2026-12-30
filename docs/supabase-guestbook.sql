-- Supabase SQL Editor에 그대로 붙여넣고 Run 하면 무기명 방명록 테이블이 생성됩니다.

create table if not exists public.guestbook (
  id uuid primary key default gen_random_uuid(),
  nickname text not null default '익명의 모몽가',
  message text not null check (char_length(message) between 1 and 200),
  created_at timestamptz not null default now()
);

create index if not exists guestbook_created_at_idx
  on public.guestbook (created_at desc);

alter table public.guestbook enable row level security;

-- 서버리스 API(/api/guestbook)에서 ANON_KEY 사용 시에도 동작하도록 공개 읽기/쓰기 허용
drop policy if exists "Allow public read guestbook" on public.guestbook;
create policy "Allow public read guestbook"
  on public.guestbook for select
  using (true);

drop policy if exists "Allow public insert guestbook" on public.guestbook;
create policy "Allow public insert guestbook"
  on public.guestbook for insert
  with check (char_length(message) between 1 and 200);
