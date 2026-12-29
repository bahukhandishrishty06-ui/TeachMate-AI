-- TeachMate AI — Initial Multi-Teacher Schema (No Sign-In Ready)
-- Safe by default: RLS enabled on EVERY table with NO anonymous public policies.
-- Currently operated via server-side DEFAULT_TEACHER_ID in /api/*.
-- When Supabase Auth is enabled later, swap workspace.ts to use the user's JWT auth.uid().

create extension if not exists pgcrypto;

-- Shared updated_at trigger function (immutable empty search_path for security)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Teacher Profiles
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  full_name text not null default 'Teacher',
  school_name text,
  default_language text not null default 'en'
    check (default_language in ('en', 'hi', 'bilingual')),
  preferred_classes text[] not null default array['Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5'],
  role text not null default 'teacher'
    check (role in ('teacher', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 2. Study Materials (uploaded PDFs, notes, reference text)
create table if not exists public.study_materials (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  class_level text
    check (class_level is null or class_level in ('Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5')),
  subject text,
  language text not null default 'en'
    check (language in ('en', 'hi', 'bilingual')),
  file_path text not null,
  file_name text not null,
  mime_type text not null,
  file_size_bytes integer not null check (file_size_bytes >= 0),
  extracted_text text,
  extraction_status text not null default 'pending'
    check (extraction_status in ('pending', 'ready', 'failed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_study_materials_teacher
  on public.study_materials (teacher_id, created_at desc);
create index if not exists idx_study_materials_filter
  on public.study_materials (teacher_id, class_level, subject);

create trigger study_materials_set_updated_at
  before update on public.study_materials
  for each row execute function public.set_updated_at();

-- 3. Teaching Documents (worksheets, exam papers, quizzes)
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  parent_document_id uuid references public.documents(id) on delete set null,
  set_label text check (set_label is null or set_label in ('A', 'B', 'C')),
  title text not null,
  doc_type text not null
    check (doc_type in ('worksheet', 'exam_paper', 'quiz')),
  class_level text not null
    check (class_level in ('Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5')),
  subject text not null,
  topic text,
  language text not null default 'en'
    check (language in ('en', 'hi', 'bilingual')),
  difficulty text not null default 'mixed'
    check (difficulty in ('easy', 'medium', 'hard', 'mixed')),
  school_name text,
  duration_minutes integer check (duration_minutes is null or duration_minutes > 0),
  instructions_en text,
  instructions_hi text,
  total_marks numeric(6,2) not null default 0 check (total_marks >= 0),
  show_curriculum_disclaimer boolean not null default true,
  status text not null default 'draft'
    check (status in ('draft', 'final')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_documents_teacher_created
  on public.documents (teacher_id, created_at desc);
create index if not exists idx_documents_filter
  on public.documents (teacher_id, class_level, subject, doc_type);
create index if not exists idx_documents_parent
  on public.documents (parent_document_id)
  where parent_document_id is not null;

create trigger documents_set_updated_at
  before update on public.documents
  for each row execute function public.set_updated_at();

-- 4. Document Sections
create table if not exists public.document_sections (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  sort_order integer not null default 0,
  title_en text not null,
  title_hi text,
  instructions_en text,
  instructions_hi text,
  section_marks numeric(6,2) not null default 0 check (section_marks >= 0)
);

create index if not exists idx_document_sections_doc
  on public.document_sections (document_id, sort_order);
create index if not exists idx_document_sections_teacher
  on public.document_sections (teacher_id);

-- 5. Reusable Question Bank
create table if not exists public.question_bank (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  class_level text not null
    check (class_level in ('Nursery', 'LKG', 'UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5')),
  subject text not null,
  topic text,
  language text not null default 'en'
    check (language in ('en', 'hi', 'bilingual')),
  question_type text not null,
  difficulty text not null default 'medium'
    check (difficulty in ('easy', 'medium', 'hard')),
  prompt_en text not null,
  prompt_hi text,
  payload jsonb not null default '{}'::jsonb,
  answer_en text,
  answer_hi text,
  marking_scheme jsonb not null default '[]'::jsonb,
  default_marks numeric(5,2) not null default 1 check (default_marks >= 0),
  tags text[] not null default '{}',
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_question_bank_teacher_filter
  on public.question_bank (teacher_id, class_level, subject, question_type);

create trigger question_bank_set_updated_at
  before update on public.question_bank
  for each row execute function public.set_updated_at();

-- 6. Document Questions
create table if not exists public.document_questions (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.document_sections(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  source_bank_id uuid references public.question_bank(id) on delete set null,
  sort_order integer not null default 0,
  question_type text not null,
  prompt_en text not null,
  prompt_hi text,
  payload jsonb not null default '{}'::jsonb,
  answer_en text,
  answer_hi text,
  marking_scheme jsonb not null default '[]'::jsonb,
  marks numeric(5,2) not null default 1 check (marks >= 0),
  difficulty text not null default 'medium'
    check (difficulty in ('easy', 'medium', 'hard')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_document_questions_section
  on public.document_questions (section_id, sort_order);
create index if not exists idx_document_questions_doc
  on public.document_questions (document_id);
create index if not exists idx_document_questions_teacher
  on public.document_questions (teacher_id);
create index if not exists idx_document_questions_source_bank
  on public.document_questions (source_bank_id)
  where source_bank_id is not null;

create trigger document_questions_set_updated_at
  before update on public.document_questions
  for each row execute function public.set_updated_at();

-- 7. Join table: Documents <-> Study Materials
create table if not exists public.document_materials (
  document_id uuid not null references public.documents(id) on delete cascade,
  material_id uuid not null references public.study_materials(id) on delete cascade,
  primary key (document_id, material_id)
);

create index if not exists idx_document_materials_material
  on public.document_materials (material_id);

-- 8. AI Generation Audit & Rate-Limit Logs
create table if not exists public.generation_logs (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  action text not null
    check (action in ('generate', 'regenerate_question', 'generate_sets', 'parse_material')),
  model text,
  status text not null check (status in ('success', 'error')),
  input_tokens integer,
  output_tokens integer,
  created_at timestamptz not null default now()
);

create index if not exists idx_generation_logs_teacher_created
  on public.generation_logs (teacher_id, created_at desc);

-- ============================================================================
-- Row Level Security (RLS) — Enabled on EVERY table
-- Uses (select auth.uid()) so future multi-teacher JWT auth runs fast & safely.
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.study_materials enable row level security;
alter table public.documents enable row level security;
alter table public.document_sections enable row level security;
alter table public.document_questions enable row level security;
alter table public.question_bank enable row level security;
alter table public.document_materials enable row level security;
alter table public.generation_logs enable row level security;

-- Profiles
create policy "profiles_owner_all" on public.profiles
  for all to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Study Materials
create policy "study_materials_owner_all" on public.study_materials
  for all to authenticated
  using ((select auth.uid()) = teacher_id)
  with check ((select auth.uid()) = teacher_id);

-- Documents
create policy "documents_owner_all" on public.documents
  for all to authenticated
  using ((select auth.uid()) = teacher_id)
  with check ((select auth.uid()) = teacher_id);

-- Document Sections
create policy "document_sections_owner_all" on public.document_sections
  for all to authenticated
  using ((select auth.uid()) = teacher_id)
  with check ((select auth.uid()) = teacher_id);

-- Document Questions
create policy "document_questions_owner_all" on public.document_questions
  for all to authenticated
  using ((select auth.uid()) = teacher_id)
  with check ((select auth.uid()) = teacher_id);

-- Question Bank
create policy "question_bank_owner_all" on public.question_bank
  for all to authenticated
  using ((select auth.uid()) = teacher_id)
  with check ((select auth.uid()) = teacher_id);

-- Document Materials (scoped via owning document)
create policy "document_materials_owner_all" on public.document_materials
  for all to authenticated
  using (
    exists (
      select 1 from public.documents d
      where d.id = document_materials.document_id
        and d.teacher_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.documents d
      where d.id = document_materials.document_id
        and d.teacher_id = (select auth.uid())
    )
  );

-- Generation Logs
create policy "generation_logs_owner_select" on public.generation_logs
  for select to authenticated
  using ((select auth.uid()) = teacher_id);

-- ============================================================================
-- Private Storage Bucket for Study Materials
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('study-materials', 'study-materials', false)
on conflict (id) do nothing;

create policy "study_materials_storage_owner" on storage.objects
  for all to authenticated
  using (
    bucket_id = 'study-materials'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'study-materials'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- ============================================================================
-- Seed default single-teacher workspace profile (matches DEFAULT_TEACHER_ID)
-- ============================================================================
insert into public.profiles (id, full_name, default_language)
values ('00000000-0000-4000-8000-000000000001', 'Teacher', 'en')
on conflict (id) do nothing;
