-- Enable pgvector extension (used in later modules)
create extension if not exists vector;

-- Profiles table (mirrors auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz default now() not null
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Threads table
create table public.threads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'New Chat',
  openai_thread_id text,
  created_at timestamptz default now() not null
);

alter table public.threads enable row level security;

create policy "Users can manage own threads"
  on public.threads for all
  using (auth.uid() = user_id);

-- Messages table
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.threads(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz default now() not null
);

alter table public.messages enable row level security;

create policy "Users can manage messages in own threads"
  on public.messages for all
  using (
    exists (
      select 1 from public.threads
      where threads.id = messages.thread_id
        and threads.user_id = auth.uid()
    )
  );

-- OpenAI files table (for Module 1 file_search)
create table public.openai_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  openai_file_id text not null,
  filename text not null,
  created_at timestamptz default now() not null
);

alter table public.openai_files enable row level security;

create policy "Users can manage own openai files"
  on public.openai_files for all
  using (auth.uid() = user_id);
