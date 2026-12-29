-- P0-04: initial schema (docs/ARCHITECTURE.md). Every table is user-scoped with RLS.
create extension if not exists vector;

-- ───────────── user profiles (progressive privacy tiers: docs/TRD.md §5) ─────────────
create table public.user_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  profile_tier text not null default 'closet_only'
    check (profile_tier in ('closet_only', 'metadata', 'face_analysis', 'full_body')),
  mannequin_preset jsonb not null default '{"style":"tailor_form","frame":"average","tone":"neutral"}'::jsonb,
  colour_profile jsonb,
  fit_profile jsonb,
  personalisation_enabled boolean not null default true,
  consents jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ───────────── items ─────────────
create table public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'tagged', 'needs_review', 'failed')),
  image_hash text not null,
  image_original_path text,
  image_cutout_path text,
  category text not null,
  subcategory text not null default 'other',
  colors text[] not null default '{}',
  pattern text not null default 'solid',
  material text not null default 'unknown',
  warmth smallint not null default 2 check (warmth between 1 and 5),
  formality smallint not null default 2 check (formality between 1 and 5),
  seasons text[] not null default '{}',
  fit text not null default 'unknown',
  photo_type text not null default 'flat_lay',
  metadata jsonb not null default '{}'::jsonb,
  name text not null default '',
  confidence real not null default 0,
  user_edited boolean not null default false,
  embedding vector(768),
  wear_count integer not null default 0,
  last_worn date,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (user_id, image_hash)
);
create index items_user_category_idx on public.items (user_id, category);
create index items_user_deleted_idx on public.items (user_id, deleted_at);
create index items_embedding_idx on public.items using hnsw (embedding vector_cosine_ops);

-- ───────────── outfits ─────────────
create table public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text,
  archetype text not null default 'separates',
  source text not null default 'generated' check (source in ('generated', 'manual')),
  context jsonb not null default '{}'::jsonb,
  score real,
  saved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index outfits_user_saved_idx on public.outfits (user_id, saved);

create table public.outfit_items (
  outfit_id uuid not null references public.outfits (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  slot text not null check (slot in (
    'base_top', 'top', 'bottom', 'dress', 'layer', 'outerwear',
    'shoes', 'bag', 'belt', 'jewellery', 'scarf_drape', 'accessory'
  )),
  locked boolean not null default false,
  primary key (outfit_id, item_id)
);

-- ───────────── wear log + planner ─────────────
create table public.wear_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  outfit_id uuid references public.outfits (id) on delete set null,
  item_ids uuid[] not null default '{}',
  worn_on date not null default current_date
);
create index wear_log_user_date_idx on public.wear_log (user_id, worn_on desc);

create table public.planner (
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  outfit_id uuid not null references public.outfits (id) on delete cascade,
  primary key (user_id, date)
);

-- ───────────── learning ─────────────
create table public.feedback_events (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null,
  outfit_id uuid,
  item_id uuid,
  context jsonb not null default '{}'::jsonb,
  weight real not null default 0,
  created_at timestamptz not null default now()
);
create index feedback_user_created_idx on public.feedback_events (user_id, created_at desc);

create table public.user_taste (
  user_id uuid primary key references auth.users (id) on delete cascade,
  taste_vec vector(768),
  params jsonb not null default '{}'::jsonb,
  n_events integer not null default 0,
  model_version text,
  updated_at timestamptz not null default now()
);

create table public.style_profile (
  user_id uuid primary key references auth.users (id) on delete cascade,
  summary text not null default '',
  updated_at timestamptz not null default now()
);

-- ───────────── AI bookkeeping ─────────────
create table public.ai_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  model text not null,
  provider text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cost_micros bigint not null default 0,
  cache_hit boolean not null default false,
  latency_ms integer,
  status text not null default 'ok',
  created_at timestamptz not null default now()
);
create index ai_jobs_user_created_idx on public.ai_jobs (user_id, created_at desc);

-- Shared AI prior: attribute-signature pair scores. Contains NO user data, so it is global.
create table public.pair_scores (
  signature text primary key,
  score real not null check (score between 0 and 1),
  reason text not null default '',
  model text not null,
  created_at timestamptz not null default now()
);

-- Cached photorealistic Virtual Try-On renders (keyed by model_id + sorted item_ids; docs/TRD.md §6).
create table public.tryon_renders (
  cache_key text not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  model_id text not null,
  item_ids uuid[] not null,
  image_path text not null,
  model text not null,
  saved boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, cache_key)
);

-- ───────────── updated_at trigger ─────────────
create function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger items_touch before update on public.items
  for each row execute function public.touch_updated_at();
create trigger outfits_touch before update on public.outfits
  for each row execute function public.touch_updated_at();

-- ───────────── Row Level Security ─────────────
alter table public.user_profiles enable row level security;
alter table public.items enable row level security;
alter table public.outfits enable row level security;
alter table public.outfit_items enable row level security;
alter table public.wear_log enable row level security;
alter table public.planner enable row level security;
alter table public.feedback_events enable row level security;
alter table public.user_taste enable row level security;
alter table public.style_profile enable row level security;
alter table public.ai_jobs enable row level security;
alter table public.tryon_renders enable row level security;
alter table public.pair_scores enable row level security;

-- Owner-only access for user-scoped tables.
do $$
declare t text;
begin
  foreach t in array array[
    'user_profiles', 'items', 'outfits', 'outfit_items', 'wear_log', 'planner',
    'feedback_events', 'user_taste', 'style_profile', 'tryon_renders'
  ] loop
    execute format(
      'create policy %I on public.%I for all to authenticated
         using (user_id = (select auth.uid()))
         with check (user_id = (select auth.uid()))',
      t || '_owner', t);
  end loop;
end $$;

-- ai_jobs: users may read their own usage; only the service role writes.
create policy ai_jobs_read_own on public.ai_jobs for select to authenticated
  using (user_id = (select auth.uid()));

-- pair_scores: readable by any signed-in user; only the service role writes.
create policy pair_scores_read on public.pair_scores for select to authenticated using (true);

-- ───────────── Storage buckets (private) ─────────────
insert into storage.buckets (id, name, public)
values ('items', 'items', false)
on conflict (id) do nothing;

-- Object paths are `<user_id>/<file>`; users can only touch their own folder.
create policy items_objects_owner on storage.objects for all to authenticated
  using (bucket_id = 'items' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'items' and (storage.foldername(name))[1] = (select auth.uid())::text);
