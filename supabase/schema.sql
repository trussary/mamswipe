-- Optional Supabase schema for MămSwipe (ĂnGìNay)
-- The app runs 100% out-of-the-box with zero config via in-memory fallback,
-- and automatically uses these tables when NEXT_PUBLIC_SUPABASE_URL + key are set.

create table if not exists public.rooms (
  code text primary key,
  title text not null,
  context_summary text not null,
  weather_label text not null,
  budget_label text not null,
  city_label text not null,
  dish_ids jsonb not null default '[]'::jsonb,
  created_by text not null default 'Host',
  status text not null default 'open',
  blind_mode boolean not null default false,
  winner_dish_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.room_votes (
  id bigint generated always as identity primary key,
  room_code text not null references public.rooms(code) on delete cascade,
  dish_id text not null,
  voter_name text not null,
  vote_type text not null check (vote_type in ('like', 'skip')),
  created_at timestamptz not null default now(),
  unique (room_code, dish_id, voter_name)
);

create table if not exists public.sponsored_clicks (
  id bigint generated always as identity primary key,
  dish_id text not null,
  merchant_name text not null,
  action_type text not null,
  city_label text,
  created_at timestamptz not null default now()
);
