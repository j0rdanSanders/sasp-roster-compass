
-- ============ ROLES & PERMISSIONS ============
create type public.app_role as enum ('admin','high_command','supervisor','viewer');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
create index user_roles_user_idx on public.user_roles(user_id);

create table public.role_permissions (
  role public.app_role not null,
  permission text not null,
  primary key (role, permission)
);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.has_any_role(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id)
$$;

create or replace function public.role_level(_user_id uuid)
returns int language sql stable security definer set search_path = public as $$
  select coalesce(max(case role when 'admin' then 3 when 'high_command' then 2 when 'supervisor' then 1 else 0 end), -1)
  from public.user_roles where user_id = _user_id
$$;

create or replace function public.has_permission(_user_id uuid, _perm text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.user_roles ur
    where ur.user_id = _user_id
      and (ur.role = 'admin' or exists (
        select 1 from public.role_permissions rp where rp.role = ur.role and rp.permission = _perm))
  )
$$;

-- ============ REFERENCE TABLES ============
create table public.ranks (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order int not null,
  division text,
  is_cadet boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.import_batches (
  id uuid primary key default gen_random_uuid(),
  source_file text not null,
  status text not null default 'pending_review' check (status in ('pending_review','finalized')),
  summary jsonb not null default '{}'::jsonb,
  imported_at timestamptz not null default now(),
  finalized_by uuid,
  finalized_at timestamptz
);

create table public.import_rows (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.import_batches(id) on delete cascade,
  row_number int not null,
  raw jsonb not null,
  classification text not null check (classification in ('personnel','vacant','skipped')),
  issues text[] not null default '{}',
  personnel_id uuid,
  callsign text
);
create index import_rows_batch_idx on public.import_rows(batch_id, row_number);

-- ============ PERSONNEL ============
create table public.personnel (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  callsign text,
  kind text not null default 'officer' check (kind in ('officer','cadet')),
  rank_id uuid references public.ranks(id),
  division text,
  employment_status text not null default 'active'
    check (employment_status in ('active','loa','inactive','suspended','resigned','terminated')),
  join_date date,
  last_rank_change_date date,
  discord text,
  contact_email text,
  contact_phone text,
  photo_path text,
  supervisor_id uuid references public.personnel(id) on delete set null,
  current_assignment text,
  loa_start date,
  loa_end date,
  departure_date date,
  departure_reason text,
  internal_notes text,
  source_notes text,
  import_batch_id uuid references public.import_batches(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index personnel_rank_idx on public.personnel(rank_id);
create index personnel_status_idx on public.personnel(employment_status);
create index personnel_kind_idx on public.personnel(kind);
create index personnel_supervisor_idx on public.personnel(supervisor_id);
create index personnel_name_idx on public.personnel(lower(full_name));
create index personnel_callsign_idx on public.personnel(callsign);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  personnel_id uuid references public.personnel(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index profiles_personnel_idx on public.profiles(personnel_id);

create or replace function public.my_personnel_id()
returns uuid language sql stable security definer set search_path = public as $$
  select personnel_id from public.profiles where id = auth.uid()
$$;

create table public.roster_positions (
  id uuid primary key default gen_random_uuid(),
  callsign text not null unique,
  rank_id uuid not null references public.ranks(id),
  division text,
  personnel_id uuid unique references public.personnel(id) on delete set null,
  notes text,
  source_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index roster_positions_rank_idx on public.roster_positions(rank_id);

create table public.cadet_records (
  id uuid primary key default gen_random_uuid(),
  personnel_id uuid not null unique references public.personnel(id) on delete cascade,
  training_date date,
  assigned_fto_id uuid references public.personnel(id) on delete set null,
  training_progress int check (training_progress between 0 and 100),
  graduation_status text not null default 'in_training' check (graduation_status in ('in_training','graduated','withdrawn')),
  graduation_date date,
  department text,
  training_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index cadet_records_fto_idx on public.cadet_records(assigned_fto_id);

create table public.training_records (
  id uuid primary key default gen_random_uuid(),
  personnel_id uuid not null references public.personnel(id) on delete cascade,
  kind text not null default 'training' check (kind in ('training','evaluation','certification')),
  title text not null,
  record_date date not null default current_date,
  result text,
  instructor text,
  notes text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index training_records_personnel_idx on public.training_records(personnel_id);

-- ============ SUBDIVISIONS ============
create table public.subdivisions (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  min_rank_id uuid references public.ranks(id) on delete set null,
  status text not null default 'active' check (status in ('active','inactive')),
  established_date date,
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.subdivision_memberships (
  id uuid primary key default gen_random_uuid(),
  subdivision_id uuid not null references public.subdivisions(id) on delete cascade,
  personnel_id uuid not null references public.personnel(id) on delete cascade,
  joined_on date,
  left_on date,
  notes text,
  added_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index sub_mem_sub_idx on public.subdivision_memberships(subdivision_id);
create index sub_mem_personnel_idx on public.subdivision_memberships(personnel_id);
create unique index sub_mem_active_uq on public.subdivision_memberships(subdivision_id, personnel_id) where left_on is null;

create table public.subdivision_leadership (
  id uuid primary key default gen_random_uuid(),
  subdivision_id uuid not null references public.subdivisions(id) on delete cascade,
  personnel_id uuid not null references public.personnel(id) on delete cascade,
  title text not null default 'Division Lead',
  appointed_on date,
  ended_on date,
  notes text,
  added_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index sub_lead_sub_idx on public.subdivision_leadership(subdivision_id);
create index sub_lead_personnel_idx on public.subdivision_leadership(personnel_id);
create unique index sub_lead_active_uq on public.subdivision_leadership(subdivision_id, personnel_id) where ended_on is null;

-- ============ PAR ============
create table public.par_types (
  key text primary key,
  label text not null,
  description text,
  effect text not null default 'none' check (effect in ('loa','transfer','resignation','promotion','demotion','termination','none')),
  min_approval_level int not null default 1 check (min_approval_level between 1 and 3),
  independent_review boolean not null default true,
  restricted boolean not null default false,
  custom_fields jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  is_system boolean not null default false,
  sort_order int not null default 100,
  created_at timestamptz not null default now()
);

create sequence public.par_ref_seq;
create sequence public.disc_ref_seq;

create table public.personnel_action_requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  type_key text not null references public.par_types(key),
  subject_personnel_id uuid not null references public.personnel(id) on delete cascade,
  submitted_by uuid not null,
  status text not null default 'draft'
    check (status in ('draft','submitted','under_review','awaiting_info','approved','rejected','withdrawn','completed')),
  summary text,
  details jsonb not null default '{}'::jsonb,
  submitted_at timestamptz,
  decided_by uuid,
  decided_at timestamptz,
  decision_comment text,
  completed_by uuid,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index par_subject_idx on public.personnel_action_requests(subject_personnel_id);
create index par_submitter_idx on public.personnel_action_requests(submitted_by);
create index par_status_idx on public.personnel_action_requests(status);
create index par_type_idx on public.personnel_action_requests(type_key);

create table public.par_approvals (
  id uuid primary key default gen_random_uuid(),
  par_id uuid not null references public.personnel_action_requests(id) on delete cascade,
  actor_id uuid,
  action text not null,
  from_status text,
  to_status text,
  comment text,
  created_at timestamptz not null default now()
);
create index par_approvals_par_idx on public.par_approvals(par_id, created_at);

create table public.par_attachments (
  id uuid primary key default gen_random_uuid(),
  par_id uuid not null references public.personnel_action_requests(id) on delete cascade,
  file_path text not null,
  file_name text not null,
  uploaded_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
create index par_attachments_par_idx on public.par_attachments(par_id);

create or replace function public.can_view_par(_par uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.personnel_action_requests r
    where r.id = _par and (
      r.submitted_by = auth.uid()
      or public.has_permission(auth.uid(), 'par.review')
      or r.subject_personnel_id = public.my_personnel_id())
  )
$$;

-- ============ CAREER / DISCIPLINE / DOCUMENTS ============
create table public.career_events (
  id uuid primary key default gen_random_uuid(),
  personnel_id uuid not null references public.personnel(id) on delete cascade,
  event_type text not null check (event_type in (
    'appointment','promotion','demotion','transfer','subdivision_appointment','subdivision_removal',
    'leadership_appointment','leadership_ended','loa','return_from_loa','resignation','termination',
    'graduation','status_change','other')),
  event_date date not null default current_date,
  title text not null,
  description text,
  from_value text,
  to_value text,
  par_id uuid references public.personnel_action_requests(id) on delete set null,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index career_events_personnel_idx on public.career_events(personnel_id, event_date desc);
create index career_events_par_idx on public.career_events(par_id);
create index career_events_date_idx on public.career_events(event_date desc);

create table public.disciplinary_records (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  personnel_id uuid not null references public.personnel(id) on delete cascade,
  action_type text not null,
  action_date date not null default current_date,
  issuing_authority text,
  description text not null,
  status text not null default 'active' check (status in ('active','under_review','appealed','overturned','expired','closed')),
  resolution text,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index disc_personnel_idx on public.disciplinary_records(personnel_id);
create index disc_date_idx on public.disciplinary_records(action_date desc);

create table public.disciplinary_appeals (
  id uuid primary key default gen_random_uuid(),
  record_id uuid not null references public.disciplinary_records(id) on delete cascade,
  filed_on date not null default current_date,
  grounds text not null,
  status text not null default 'pending' check (status in ('pending','upheld','overturned','modified','withdrawn')),
  outcome text,
  decided_by text,
  decided_on date,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index disc_appeals_record_idx on public.disciplinary_appeals(record_id);

create table public.personnel_documents (
  id uuid primary key default gen_random_uuid(),
  personnel_id uuid not null references public.personnel(id) on delete cascade,
  category text not null default 'other' check (category in ('performance_review','training','personnel_action','evidence','other')),
  title text not null,
  file_path text not null,
  file_name text not null,
  disciplinary_record_id uuid references public.disciplinary_records(id) on delete cascade,
  uploaded_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index pdocs_personnel_idx on public.personnel_documents(personnel_id);
create index pdocs_disc_idx on public.personnel_documents(disciplinary_record_id);

-- ============ AUDIT / SETTINGS ============
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  table_name text not null,
  record_id text,
  personnel_id uuid,
  par_id uuid,
  old_values jsonb,
  new_values jsonb,
  created_at timestamptz not null default now()
);
create index audit_created_idx on public.audit_logs(created_at desc);
create index audit_personnel_idx on public.audit_logs(personnel_id, created_at desc);
create index audit_par_idx on public.audit_logs(par_id);
create index audit_table_idx on public.audit_logs(table_name);

create table public.system_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid,
  updated_at timestamptz not null default now()
);

-- ============ GRANTS ============
grant select on public.user_roles, public.role_permissions, public.ranks, public.import_batches, public.import_rows,
  public.personnel, public.profiles, public.roster_positions, public.cadet_records, public.training_records,
  public.subdivisions, public.subdivision_memberships, public.subdivision_leadership, public.par_types,
  public.personnel_action_requests, public.par_approvals, public.par_attachments, public.career_events,
  public.disciplinary_records, public.disciplinary_appeals, public.personnel_documents, public.audit_logs,
  public.system_settings to authenticated;
grant insert, update, delete on public.user_roles, public.role_permissions, public.ranks, public.roster_positions,
  public.personnel, public.cadet_records, public.training_records, public.subdivisions, public.subdivision_memberships,
  public.subdivision_leadership, public.par_types, public.disciplinary_records, public.disciplinary_appeals,
  public.personnel_documents, public.system_settings to authenticated;
grant update on public.profiles to authenticated;
grant insert, delete on public.par_attachments to authenticated;
grant insert on public.career_events to authenticated;
grant all on all tables in schema public to service_role;
grant usage on all sequences in schema public to service_role;

-- ============ RLS ============
alter table public.user_roles enable row level security;
alter table public.role_permissions enable row level security;
alter table public.ranks enable row level security;
alter table public.import_batches enable row level security;
alter table public.import_rows enable row level security;
alter table public.personnel enable row level security;
alter table public.profiles enable row level security;
alter table public.roster_positions enable row level security;
alter table public.cadet_records enable row level security;
alter table public.training_records enable row level security;
alter table public.subdivisions enable row level security;
alter table public.subdivision_memberships enable row level security;
alter table public.subdivision_leadership enable row level security;
alter table public.par_types enable row level security;
alter table public.personnel_action_requests enable row level security;
alter table public.par_approvals enable row level security;
alter table public.par_attachments enable row level security;
alter table public.career_events enable row level security;
alter table public.disciplinary_records enable row level security;
alter table public.disciplinary_appeals enable row level security;
alter table public.personnel_documents enable row level security;
alter table public.audit_logs enable row level security;
alter table public.system_settings enable row level security;

-- user_roles: see own, admins manage
create policy "roles: read own or user managers" on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.has_permission(auth.uid(), 'users.manage'));
create policy "roles: admins insert" on public.user_roles for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin'));
create policy "roles: admins delete" on public.user_roles for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "role_permissions: read" on public.role_permissions for select to authenticated using (true);
create policy "role_permissions: admins insert" on public.role_permissions for insert to authenticated
  with check (public.has_role(auth.uid(), 'admin'));
create policy "role_permissions: admins delete" on public.role_permissions for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "profiles: read own or members" on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_any_role(auth.uid()));
create policy "profiles: user managers update" on public.profiles for update to authenticated
  using (public.has_permission(auth.uid(), 'users.manage'))
  with check (public.has_permission(auth.uid(), 'users.manage'));

create policy "ranks: read" on public.ranks for select to authenticated using (public.has_any_role(auth.uid()));
create policy "ranks: manage insert" on public.ranks for insert to authenticated with check (public.has_permission(auth.uid(), 'ranks.manage'));
create policy "ranks: manage update" on public.ranks for update to authenticated using (public.has_permission(auth.uid(), 'ranks.manage')) with check (public.has_permission(auth.uid(), 'ranks.manage'));
create policy "ranks: manage delete" on public.ranks for delete to authenticated using (public.has_permission(auth.uid(), 'ranks.manage'));

create policy "positions: read" on public.roster_positions for select to authenticated using (public.has_permission(auth.uid(), 'personnel.view'));
create policy "positions: manage insert" on public.roster_positions for insert to authenticated with check (public.has_permission(auth.uid(), 'ranks.manage') and personnel_id is null);
create policy "positions: manage update" on public.roster_positions for update to authenticated using (public.has_permission(auth.uid(), 'ranks.manage')) with check (public.has_permission(auth.uid(), 'ranks.manage'));
create policy "positions: manage delete" on public.roster_positions for delete to authenticated using (public.has_permission(auth.uid(), 'ranks.manage') and personnel_id is null);

create policy "personnel: read" on public.personnel for select to authenticated
  using (public.has_permission(auth.uid(), 'personnel.view') or id = public.my_personnel_id());
create policy "personnel: edit update" on public.personnel for update to authenticated
  using (public.has_permission(auth.uid(), 'personnel.edit')) with check (public.has_permission(auth.uid(), 'personnel.edit'));
create policy "personnel: admin delete" on public.personnel for delete to authenticated
  using (public.has_role(auth.uid(), 'admin'));

create policy "cadets: read" on public.cadet_records for select to authenticated
  using (public.has_permission(auth.uid(), 'personnel.view') or personnel_id = public.my_personnel_id());
create policy "cadets: edit update" on public.cadet_records for update to authenticated
  using (public.has_permission(auth.uid(), 'personnel.edit')) with check (public.has_permission(auth.uid(), 'personnel.edit'));

create policy "training: read" on public.training_records for select to authenticated
  using (public.has_permission(auth.uid(), 'personnel.view') or personnel_id = public.my_personnel_id());
create policy "training: insert" on public.training_records for insert to authenticated with check (public.has_permission(auth.uid(), 'personnel.edit'));
create policy "training: update" on public.training_records for update to authenticated using (public.has_permission(auth.uid(), 'personnel.edit')) with check (public.has_permission(auth.uid(), 'personnel.edit'));
create policy "training: delete" on public.training_records for delete to authenticated using (public.has_permission(auth.uid(), 'personnel.edit'));

create policy "subdivisions: read" on public.subdivisions for select to authenticated using (public.has_permission(auth.uid(), 'personnel.view'));
create policy "subdivisions: insert" on public.subdivisions for insert to authenticated with check (public.has_permission(auth.uid(), 'subdivisions.manage'));
create policy "subdivisions: update" on public.subdivisions for update to authenticated using (public.has_permission(auth.uid(), 'subdivisions.manage')) with check (public.has_permission(auth.uid(), 'subdivisions.manage'));
create policy "subdivisions: delete" on public.subdivisions for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

create policy "memberships: read" on public.subdivision_memberships for select to authenticated using (public.has_permission(auth.uid(), 'personnel.view') or personnel_id = public.my_personnel_id());
create policy "memberships: insert" on public.subdivision_memberships for insert to authenticated with check (public.has_permission(auth.uid(), 'subdivisions.manage'));
create policy "memberships: update" on public.subdivision_memberships for update to authenticated using (public.has_permission(auth.uid(), 'subdivisions.manage')) with check (public.has_permission(auth.uid(), 'subdivisions.manage'));

create policy "leadership: read" on public.subdivision_leadership for select to authenticated using (public.has_permission(auth.uid(), 'personnel.view') or personnel_id = public.my_personnel_id());
create policy "leadership: insert" on public.subdivision_leadership for insert to authenticated with check (public.has_permission(auth.uid(), 'subdivisions.manage'));
create policy "leadership: update" on public.subdivision_leadership for update to authenticated using (public.has_permission(auth.uid(), 'subdivisions.manage')) with check (public.has_permission(auth.uid(), 'subdivisions.manage'));

create policy "par_types: read" on public.par_types for select to authenticated using (public.has_any_role(auth.uid()));
create policy "par_types: insert" on public.par_types for insert to authenticated with check (public.has_permission(auth.uid(), 'settings.manage') and effect = 'none' and is_system = false);
create policy "par_types: update" on public.par_types for update to authenticated using (public.has_permission(auth.uid(), 'settings.manage')) with check (public.has_permission(auth.uid(), 'settings.manage'));
create policy "par_types: delete" on public.par_types for delete to authenticated using (public.has_permission(auth.uid(), 'settings.manage') and is_system = false);

create policy "par: read" on public.personnel_action_requests for select to authenticated
  using (submitted_by = auth.uid() or public.has_permission(auth.uid(), 'par.review') or subject_personnel_id = public.my_personnel_id());
create policy "par_approvals: read" on public.par_approvals for select to authenticated using (public.can_view_par(par_id));
create policy "par_attachments: read" on public.par_attachments for select to authenticated using (public.can_view_par(par_id));
create policy "par_attachments: insert" on public.par_attachments for insert to authenticated
  with check (uploaded_by = auth.uid() and public.can_view_par(par_id) and public.has_permission(auth.uid(), 'par.submit'));
create policy "par_attachments: delete own" on public.par_attachments for delete to authenticated
  using (uploaded_by = auth.uid() or public.has_role(auth.uid(), 'admin'));

create policy "career: read" on public.career_events for select to authenticated
  using (public.has_permission(auth.uid(), 'personnel.view') or personnel_id = public.my_personnel_id());
create policy "career: insert manual" on public.career_events for insert to authenticated
  with check (public.has_permission(auth.uid(), 'personnel.edit') and event_type = 'other' and par_id is null and created_by = auth.uid());

create policy "discipline: read" on public.disciplinary_records for select to authenticated
  using (public.has_permission(auth.uid(), 'discipline.view') or personnel_id = public.my_personnel_id());
create policy "discipline: insert" on public.disciplinary_records for insert to authenticated with check (public.has_permission(auth.uid(), 'discipline.create'));
create policy "discipline: update" on public.disciplinary_records for update to authenticated using (public.has_permission(auth.uid(), 'discipline.create')) with check (public.has_permission(auth.uid(), 'discipline.create'));
create policy "discipline: admin delete" on public.disciplinary_records for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

create policy "appeals: read" on public.disciplinary_appeals for select to authenticated
  using (exists (select 1 from public.disciplinary_records d where d.id = record_id
    and (public.has_permission(auth.uid(), 'discipline.view') or d.personnel_id = public.my_personnel_id())));
create policy "appeals: insert" on public.disciplinary_appeals for insert to authenticated with check (public.has_permission(auth.uid(), 'discipline.create'));
create policy "appeals: update" on public.disciplinary_appeals for update to authenticated using (public.has_permission(auth.uid(), 'discipline.create')) with check (public.has_permission(auth.uid(), 'discipline.create'));

create policy "documents: read" on public.personnel_documents for select to authenticated
  using ((disciplinary_record_id is null and (public.has_permission(auth.uid(), 'personnel.view') or personnel_id = public.my_personnel_id()))
      or (disciplinary_record_id is not null and public.has_permission(auth.uid(), 'discipline.view')));
create policy "documents: insert" on public.personnel_documents for insert to authenticated
  with check ((disciplinary_record_id is null and public.has_permission(auth.uid(), 'personnel.edit'))
      or (disciplinary_record_id is not null and public.has_permission(auth.uid(), 'discipline.create')));
create policy "documents: delete" on public.personnel_documents for delete to authenticated
  using ((disciplinary_record_id is null and public.has_permission(auth.uid(), 'personnel.edit'))
      or (disciplinary_record_id is not null and public.has_permission(auth.uid(), 'discipline.create')));

create policy "audit: read" on public.audit_logs for select to authenticated using (public.has_permission(auth.uid(), 'audit.view'));

create policy "settings: read" on public.system_settings for select to authenticated using (public.has_any_role(auth.uid()));
create policy "settings: insert" on public.system_settings for insert to authenticated with check (public.has_permission(auth.uid(), 'settings.manage'));
create policy "settings: update" on public.system_settings for update to authenticated using (public.has_permission(auth.uid(), 'settings.manage')) with check (public.has_permission(auth.uid(), 'settings.manage'));

create policy "import_batches: read" on public.import_batches for select to authenticated using (public.has_any_role(auth.uid()));
create policy "import_rows: read" on public.import_rows for select to authenticated using (public.has_permission(auth.uid(), 'settings.manage'));

-- ============ TRIGGERS: timestamps, references ============
create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;

create trigger personnel_touch before update on public.personnel for each row execute function public.touch_updated_at();
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger positions_touch before update on public.roster_positions for each row execute function public.touch_updated_at();
create trigger cadets_touch before update on public.cadet_records for each row execute function public.touch_updated_at();
create trigger subdivisions_touch before update on public.subdivisions for each row execute function public.touch_updated_at();
create trigger par_touch before update on public.personnel_action_requests for each row execute function public.touch_updated_at();
create trigger disc_touch before update on public.disciplinary_records for each row execute function public.touch_updated_at();
create trigger appeals_touch before update on public.disciplinary_appeals for each row execute function public.touch_updated_at();

create or replace function public.set_disc_reference() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.reference := 'DR-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.disc_ref_seq')::text, 4, '0');
  new.created_by := auth.uid();
  return new;
end $$;
create trigger disc_reference before insert on public.disciplinary_records for each row execute function public.set_disc_reference();

-- Rank, status and record type only change through controlled actions.
create or replace function public.guard_personnel_controlled() returns trigger language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null and coalesce(current_setting('app.controlled', true), '') <> 'on'
     and (new.rank_id is distinct from old.rank_id
       or new.employment_status is distinct from old.employment_status
       or new.kind is distinct from old.kind
       or new.callsign is distinct from old.callsign
       or new.departure_date is distinct from old.departure_date) then
    raise exception 'Rank, status and callsign changes must go through a personnel action';
  end if;
  return new;
end $$;
create trigger personnel_guard before update on public.personnel for each row execute function public.guard_personnel_controlled();

create or replace function public.guard_position_occupant() returns trigger language plpgsql set search_path = public as $$
begin
  if auth.uid() is not null and coalesce(current_setting('app.controlled', true), '') <> 'on'
     and new.personnel_id is distinct from old.personnel_id then
    raise exception 'Callsign assignments must go through a personnel action';
  end if;
  return new;
end $$;
create trigger position_guard before update on public.roster_positions for each row execute function public.guard_position_occupant();

create or replace function public.sync_callsign() returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform set_config('app.controlled', 'on', true);
  if tg_op = 'UPDATE' and old.personnel_id is not null and old.personnel_id is distinct from new.personnel_id then
    update public.personnel set callsign = null
      where id = old.personnel_id and callsign = old.callsign and employment_status not in ('resigned','terminated');
  end if;
  if new.personnel_id is not null then
    update public.personnel set callsign = new.callsign where id = new.personnel_id and callsign is distinct from new.callsign;
  end if;
  return new;
end $$;
create trigger position_sync after insert or update of personnel_id, callsign on public.roster_positions
  for each row execute function public.sync_callsign();

create or replace function public.guard_last_admin() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if old.role = 'admin' and not exists (select 1 from public.user_roles where role = 'admin' and id <> old.id)
     and exists (select 1 from auth.users where id = old.user_id) and auth.uid() is not null then
    raise exception 'The system must keep at least one Administrator';
  end if;
  return old;
end $$;
create trigger user_roles_last_admin before delete on public.user_roles for each row execute function public.guard_last_admin();

-- ============ AUDIT ============
create or replace function public.audit_row() returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_old jsonb; v_new jsonb; v_row jsonb; v_pid uuid; v_par uuid; v_co jsonb; v_cn jsonb;
begin
  if coalesce(current_setting('app.importing', true), '') = 'on' then return coalesce(new, old); end if;
  if tg_op <> 'INSERT' then v_old := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then v_new := to_jsonb(new); end if;
  v_row := coalesce(v_new, v_old);
  if tg_op = 'UPDATE' then
    select jsonb_object_agg(e.key, e.value) into v_cn from jsonb_each(v_new) e
      where e.key <> 'updated_at' and (v_old -> e.key) is distinct from e.value;
    if v_cn is null then return new; end if;
    select jsonb_object_agg(e.key, e.value) into v_co from jsonb_each(v_old) e where v_cn ? e.key;
  else
    v_co := v_old; v_cn := v_new;
  end if;
  v_pid := case
    when tg_table_name = 'personnel' then (v_row->>'id')::uuid
    when v_row ? 'personnel_id' then coalesce(nullif(v_new->>'personnel_id',''), nullif(v_old->>'personnel_id',''))::uuid
    when v_row ? 'subject_personnel_id' then (v_row->>'subject_personnel_id')::uuid
    else null end;
  v_par := case
    when tg_table_name = 'personnel_action_requests' then (v_row->>'id')::uuid
    when v_row ? 'par_id' and nullif(v_row->>'par_id','') is not null then (v_row->>'par_id')::uuid
    else nullif(current_setting('app.par_id', true), '')::uuid end;
  insert into public.audit_logs(actor_id, action, table_name, record_id, personnel_id, par_id, old_values, new_values)
  values (auth.uid(), tg_op, tg_table_name, coalesce(v_row->>'id', v_row->>'key', v_row->>'role'), v_pid, v_par, v_co, v_cn);
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['personnel','cadet_records','training_records','roster_positions','ranks','subdivisions',
    'subdivision_memberships','subdivision_leadership','personnel_action_requests','par_approvals','par_attachments',
    'par_types','career_events','disciplinary_records','disciplinary_appeals','personnel_documents','user_roles',
    'role_permissions','profiles','system_settings','import_batches']
  loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.audit_row()', t || '_audit', t);
  end loop;
end $$;

create or replace function public.audit_immutable() returns trigger language plpgsql set search_path = public as $$
begin raise exception 'Audit log entries cannot be changed or removed'; end $$;
create trigger audit_no_change before update or delete on public.audit_logs for each row execute function public.audit_immutable();

-- ============ SUBDIVISION -> CAREER TIMELINE ============
create or replace function public.subdivision_career_event() returns trigger language plpgsql security definer set search_path = public as $$
declare v_name text; v_par uuid := nullif(current_setting('app.par_id', true), '')::uuid;
begin
  if coalesce(current_setting('app.importing', true), '') = 'on'
     or coalesce(current_setting('app.skip_sub_event', true), '') = 'on' then return new; end if;
  select name into v_name from public.subdivisions where id = new.subdivision_id;
  if tg_table_name = 'subdivision_memberships' then
    if tg_op = 'INSERT' then
      insert into public.career_events(personnel_id, event_type, event_date, title, to_value, par_id, created_by)
      values (new.personnel_id, 'subdivision_appointment', coalesce(new.joined_on, current_date), 'Joined ' || v_name, v_name, v_par, auth.uid());
    elsif new.left_on is not null and old.left_on is null then
      insert into public.career_events(personnel_id, event_type, event_date, title, from_value, par_id, created_by)
      values (new.personnel_id, 'subdivision_removal', new.left_on, 'Left ' || v_name, v_name, v_par, auth.uid());
    end if;
  else
    if tg_op = 'INSERT' then
      insert into public.career_events(personnel_id, event_type, event_date, title, to_value, par_id, created_by)
      values (new.personnel_id, 'leadership_appointment', coalesce(new.appointed_on, current_date), 'Appointed ' || new.title || ' — ' || v_name, v_name, v_par, auth.uid());
    elsif new.ended_on is not null and old.ended_on is null then
      insert into public.career_events(personnel_id, event_type, event_date, title, from_value, par_id, created_by)
      values (new.personnel_id, 'leadership_ended', new.ended_on, 'Ended as ' || new.title || ' — ' || v_name, v_name, v_par, auth.uid());
    end if;
  end if;
  return new;
end $$;
create trigger sub_mem_career after insert or update on public.subdivision_memberships for each row execute function public.subdivision_career_event();
create trigger sub_lead_career after insert or update on public.subdivision_leadership for each row execute function public.subdivision_career_event();

-- ============ CONTROLLED PERSONNEL ACTIONS ============
create or replace function public._assign_position(p_position uuid, p_personnel uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_pos public.roster_positions%rowtype;
begin
  perform set_config('app.controlled', 'on', true);
  select * into v_pos from public.roster_positions where id = p_position for update;
  if not found then raise exception 'Roster position not found'; end if;
  if v_pos.personnel_id is not null and v_pos.personnel_id <> p_personnel then
    raise exception 'Callsign % is already occupied', v_pos.callsign;
  end if;
  update public.roster_positions set personnel_id = null where personnel_id = p_personnel and id <> p_position;
  update public.roster_positions set personnel_id = p_personnel where id = p_position;
end $$;

create or replace function public._apply_personnel_action(p_personnel uuid, p_effect text, p_details jsonb, p_par uuid, p_position uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_p public.personnel%rowtype;
  v_rank public.ranks%rowtype;
  v_sub public.subdivisions%rowtype;
  v_date date;
  v_from text; v_to text;
  v_actor uuid := auth.uid();
  d jsonb := coalesce(p_details, '{}'::jsonb);
begin
  select * into v_p from public.personnel where id = p_personnel for update;
  if not found then raise exception 'Personnel record not found'; end if;
  perform set_config('app.controlled', 'on', true);
  perform set_config('app.par_id', coalesce(p_par::text, ''), true);

  if p_effect = 'loa' then
    v_date := coalesce(nullif(d->>'start_date','')::date, current_date);
    update public.personnel set employment_status = 'loa', loa_start = v_date, loa_end = nullif(d->>'end_date','')::date where id = p_personnel;
    insert into public.career_events(personnel_id, event_type, event_date, title, description, from_value, to_value, par_id, created_by)
    values (p_personnel, 'loa', v_date, 'Leave of absence',
      concat_ws(' — ', 'Expected return ' || nullif(d->>'end_date',''), nullif(d->>'reason','')), v_p.employment_status, 'loa', p_par, v_actor);

  elsif p_effect = 'return_from_loa' then
    if v_p.employment_status <> 'loa' then raise exception 'This officer is not on leave'; end if;
    v_date := coalesce(nullif(d->>'effective_date','')::date, current_date);
    update public.personnel set employment_status = 'active', loa_start = null, loa_end = null where id = p_personnel;
    insert into public.career_events(personnel_id, event_type, event_date, title, description, from_value, to_value, par_id, created_by)
    values (p_personnel, 'return_from_loa', v_date, 'Returned from leave', nullif(d->>'reason',''), 'loa', 'active', p_par, v_actor);

  elsif p_effect = 'status_change' then
    v_to := d->>'status';
    if v_to not in ('active','inactive','suspended') then raise exception 'Unsupported status'; end if;
    if v_to = v_p.employment_status then raise exception 'Status is already %', v_to; end if;
    v_date := coalesce(nullif(d->>'effective_date','')::date, current_date);
    update public.personnel set employment_status = v_to, departure_date = null, departure_reason = null where id = p_personnel;
    insert into public.career_events(personnel_id, event_type, event_date, title, description, from_value, to_value, par_id, created_by)
    values (p_personnel, 'status_change', v_date, 'Status changed to ' || v_to, nullif(d->>'reason',''), v_p.employment_status, v_to, p_par, v_actor);

  elsif p_effect = 'transfer' then
    v_date := coalesce(nullif(d->>'effective_date','')::date, current_date);
    if d->>'destination_kind' = 'subdivision' then
      select * into v_sub from public.subdivisions where id = nullif(d->>'destination_subdivision_id','')::uuid;
      if not found then raise exception 'Destination subdivision not found'; end if;
      perform set_config('app.skip_sub_event', 'on', true);
      if nullif(d->>'leave_subdivision_id','') is not null then
        select name into v_from from public.subdivisions where id = (d->>'leave_subdivision_id')::uuid;
        update public.subdivision_memberships set left_on = v_date
          where personnel_id = p_personnel and subdivision_id = (d->>'leave_subdivision_id')::uuid and left_on is null;
      end if;
      insert into public.subdivision_memberships(subdivision_id, personnel_id, joined_on, added_by)
      select v_sub.id, p_personnel, v_date, v_actor
      where not exists (select 1 from public.subdivision_memberships m
        where m.subdivision_id = v_sub.id and m.personnel_id = p_personnel and m.left_on is null);
      perform set_config('app.skip_sub_event', 'off', true);
      v_to := v_sub.name;
    else
      v_to := nullif(d->>'destination_text','');
      if v_to is null then raise exception 'A destination is required'; end if;
      v_from := v_p.current_assignment;
      update public.personnel set current_assignment = v_to where id = p_personnel;
    end if;
    insert into public.career_events(personnel_id, event_type, event_date, title, description, from_value, to_value, par_id, created_by)
    values (p_personnel, 'transfer', v_date, 'Transferred to ' || v_to, nullif(d->>'reason',''), v_from, v_to, p_par, v_actor);

  elsif p_effect in ('resignation','termination') then
    if v_p.employment_status in ('resigned','terminated') then raise exception 'This person has already left the department'; end if;
    v_date := coalesce(nullif(d->>'effective_date','')::date, current_date);
    v_to := case p_effect when 'resignation' then 'resigned' else 'terminated' end;
    update public.personnel set employment_status = v_to, departure_date = v_date, departure_reason = nullif(d->>'reason','') where id = p_personnel;
    update public.roster_positions set personnel_id = null where personnel_id = p_personnel;
    perform set_config('app.skip_sub_event', 'on', true);
    update public.subdivision_memberships set left_on = v_date where personnel_id = p_personnel and left_on is null;
    update public.subdivision_leadership set ended_on = v_date where personnel_id = p_personnel and ended_on is null;
    perform set_config('app.skip_sub_event', 'off', true);
    insert into public.career_events(personnel_id, event_type, event_date, title, description, from_value, to_value, par_id, created_by)
    values (p_personnel, p_effect, v_date, case p_effect when 'resignation' then 'Resigned' else 'Terminated' end,
      nullif(d->>'reason',''), v_p.employment_status, v_to, p_par, v_actor);

  elsif p_effect in ('promotion','demotion') then
    select * into v_rank from public.ranks where id = nullif(d->>'to_rank_id','')::uuid;
    if not found then raise exception 'Target rank not found'; end if;
    if v_rank.id = v_p.rank_id then raise exception 'This officer already holds that rank'; end if;
    select name into v_from from public.ranks where id = v_p.rank_id;
    v_date := coalesce(nullif(d->>'effective_date','')::date, current_date);
    update public.personnel set rank_id = v_rank.id, division = coalesce(v_rank.division, division), last_rank_change_date = v_date where id = p_personnel;
    if p_position is not null then perform public._assign_position(p_position, p_personnel); end if;
    insert into public.career_events(personnel_id, event_type, event_date, title, description, from_value, to_value, par_id, created_by)
    values (p_personnel, p_effect, v_date, case p_effect when 'promotion' then 'Promoted to ' else 'Demoted to ' end || v_rank.name,
      nullif(d->>'reason',''), v_from, v_rank.name, p_par, v_actor);

  elsif p_effect = 'none' then
    insert into public.career_events(personnel_id, event_type, event_date, title, description, par_id, created_by)
    values (p_personnel, 'other', current_date, coalesce(nullif(d->>'_title',''), 'Personnel action'), nullif(d->>'reason',''), p_par, v_actor);
  else
    raise exception 'Unknown action %', p_effect;
  end if;
end $$;

-- Direct (non-PAR) management action
create or replace function public.personnel_action(p_personnel uuid, p_effect text, p_details jsonb default '{}'::jsonb, p_position uuid default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_permission(auth.uid(), 'personnel.edit') then raise exception 'You do not have permission to change personnel records'; end if;
  if p_effect in ('promotion','demotion','termination','resignation') and public.role_level(auth.uid()) < 2 then
    raise exception 'Only High Command or Administrators can apply this action directly — submit a PAR instead';
  end if;
  if p_effect = 'none' then raise exception 'Unknown action'; end if;
  if p_personnel = public.my_personnel_id() and not public.has_role(auth.uid(), 'admin') then
    raise exception 'You cannot apply personnel actions to your own record';
  end if;
  perform public._apply_personnel_action(p_personnel, p_effect, p_details, null, p_position);
end $$;

create or replace function public.assign_position(p_position uuid, p_personnel uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_permission(auth.uid(), 'personnel.edit') then raise exception 'You do not have permission to change personnel records'; end if;
  perform set_config('app.controlled', 'on', true);
  if p_personnel is null then
    update public.roster_positions set personnel_id = null where id = p_position;
  else
    if exists (select 1 from public.personnel where id = p_personnel and employment_status in ('resigned','terminated')) then
      raise exception 'Former personnel cannot hold a callsign';
    end if;
    perform public._assign_position(p_position, p_personnel);
  end if;
end $$;

create or replace function public.create_personnel(p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_rank public.ranks%rowtype; v_kind text := coalesce(nullif(p->>'kind',''), 'officer'); v_join date;
begin
  if not public.has_permission(auth.uid(), 'personnel.edit') then raise exception 'You do not have permission to create personnel records'; end if;
  if nullif(trim(p->>'full_name'), '') is null then raise exception 'A name is required'; end if;
  if v_kind = 'cadet' then
    select * into v_rank from public.ranks where is_cadet and active order by sort_order limit 1;
  else
    select * into v_rank from public.ranks where id = nullif(p->>'rank_id','')::uuid;
  end if;
  if v_rank.id is null then raise exception 'A rank is required'; end if;
  v_join := coalesce(nullif(p->>'join_date','')::date, current_date);
  insert into public.personnel(full_name, kind, rank_id, division, join_date, discord, contact_email, contact_phone, internal_notes, supervisor_id, current_assignment)
  values (trim(p->>'full_name'), v_kind, v_rank.id, v_rank.division, v_join, nullif(p->>'discord',''), nullif(p->>'contact_email',''),
    nullif(p->>'contact_phone',''), nullif(p->>'internal_notes',''), nullif(p->>'supervisor_id','')::uuid, nullif(p->>'current_assignment',''))
  returning id into v_id;
  if v_kind = 'cadet' then
    insert into public.cadet_records(personnel_id, training_date, department) values (v_id, v_join, 'SASP');
  end if;
  if nullif(p->>'position_id','') is not null then perform public._assign_position((p->>'position_id')::uuid, v_id); end if;
  insert into public.career_events(personnel_id, event_type, event_date, title, to_value, created_by)
  values (v_id, 'appointment', v_join, 'Initial appointment — ' || v_rank.name, v_rank.name, auth.uid());
  return v_id;
end $$;

create or replace function public.graduate_cadet(p_personnel uuid, p_rank uuid, p_position uuid default null, p_date date default current_date)
returns void language plpgsql security definer set search_path = public as $$
declare v_p public.personnel%rowtype; v_rank public.ranks%rowtype;
begin
  if not public.has_permission(auth.uid(), 'personnel.edit') then raise exception 'You do not have permission to change personnel records'; end if;
  select * into v_p from public.personnel where id = p_personnel for update;
  if not found or v_p.kind <> 'cadet' then raise exception 'This is not an active cadet record'; end if;
  select * into v_rank from public.ranks where id = p_rank and not is_cadet;
  if not found then raise exception 'Choose the sworn rank the cadet graduates into'; end if;
  perform set_config('app.controlled', 'on', true);
  update public.cadet_records set graduation_status = 'graduated', graduation_date = p_date where personnel_id = p_personnel;
  update public.personnel set kind = 'officer', rank_id = v_rank.id, division = v_rank.division, last_rank_change_date = p_date where id = p_personnel;
  if p_position is not null then
    perform public._assign_position(p_position, p_personnel);
  else
    update public.roster_positions set personnel_id = null where personnel_id = p_personnel;
  end if;
  insert into public.career_events(personnel_id, event_type, event_date, title, from_value, to_value, created_by)
  values (p_personnel, 'graduation', p_date, 'Graduated cadet training — appointed ' || v_rank.name, 'Cadet', v_rank.name, auth.uid());
end $$;

-- ============ PAR WORKFLOW ============
create or replace function public.par_save(p_id uuid, p_type text, p_subject uuid, p_summary text, p_details jsonb, p_submit boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_type public.par_types%rowtype; v_par public.personnel_action_requests%rowtype; v_me uuid := public.my_personnel_id();
  v_uid uuid := auth.uid(); v_status text; v_id uuid;
begin
  if not public.has_permission(v_uid, 'par.submit') then raise exception 'You do not have permission to submit PARs'; end if;
  select * into v_type from public.par_types where key = p_type and active;
  if not found then raise exception 'Unknown request type'; end if;
  if not exists (select 1 from public.personnel where id = p_subject) then raise exception 'Choose the officer this request concerns'; end if;
  if not public.has_permission(v_uid, 'par.review') then
    if v_type.restricted then raise exception '% requests can only be filed by supervisors or command staff', v_type.label; end if;
    if v_me is null then raise exception 'Your account is not linked to a personnel record yet — ask an Administrator'; end if;
    if p_subject <> v_me then raise exception 'You can only file requests about your own record'; end if;
  end if;
  if v_type.effect = 'termination' and p_subject = v_me then raise exception 'You cannot file a termination request about yourself'; end if;
  if v_type.effect in ('promotion','demotion') and p_subject = v_me then raise exception 'You cannot recommend a rank change for yourself'; end if;

  if p_id is null then
    v_status := case when p_submit then 'submitted' else 'draft' end;
    insert into public.personnel_action_requests(reference, type_key, subject_personnel_id, submitted_by, status, summary, details, submitted_at)
    values ('PAR-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.par_ref_seq')::text, 4, '0'),
      p_type, p_subject, v_uid, v_status, nullif(p_summary,''), coalesce(p_details, '{}'::jsonb), case when p_submit then now() end)
    returning id into v_id;
    insert into public.par_approvals(par_id, actor_id, action, from_status, to_status)
    values (v_id, v_uid, case when p_submit then 'submitted' else 'draft_created' end, null, v_status);
    return v_id;
  end if;

  select * into v_par from public.personnel_action_requests where id = p_id for update;
  if not found or v_par.submitted_by <> v_uid then raise exception 'Request not found'; end if;
  if v_par.status not in ('draft','awaiting_info') then raise exception 'This request can no longer be edited'; end if;
  v_status := case when not p_submit then v_par.status else 'submitted' end;
  update public.personnel_action_requests set type_key = p_type, subject_personnel_id = p_subject, summary = nullif(p_summary,''),
    details = coalesce(p_details, '{}'::jsonb), status = v_status, submitted_at = case when p_submit then coalesce(submitted_at, now()) else submitted_at end
  where id = p_id;
  if p_submit then
    insert into public.par_approvals(par_id, actor_id, action, from_status, to_status)
    values (p_id, v_uid, case v_par.status when 'awaiting_info' then 'info_provided' else 'submitted' end, v_par.status, v_status);
  end if;
  return p_id;
end $$;

create or replace function public.par_act(p_id uuid, p_action text, p_comment text default null, p_position uuid default null)
returns text language plpgsql security definer set search_path = public as $$
declare v_par public.personnel_action_requests%rowtype; v_type public.par_types%rowtype; v_uid uuid := auth.uid();
  v_me uuid := public.my_personnel_id(); v_new text; v_own boolean; v_comment text := nullif(trim(coalesce(p_comment,'')), '');
begin
  select * into v_par from public.personnel_action_requests where id = p_id for update;
  if not found or not public.can_view_par(p_id) then raise exception 'Request not found'; end if;
  select * into v_type from public.par_types where key = v_par.type_key;
  v_own := v_par.submitted_by = v_uid or (v_me is not null and v_par.subject_personnel_id = v_me);

  if p_action = 'withdraw' then
    if v_par.submitted_by <> v_uid then raise exception 'Only the person who filed this request can withdraw it'; end if;
    if v_par.status not in ('draft','submitted','under_review','awaiting_info') then raise exception 'This request can no longer be withdrawn'; end if;
    v_new := 'withdrawn';
  elsif p_action in ('start_review','request_info') then
    if not public.has_permission(v_uid, 'par.review') then raise exception 'You do not have permission to review PARs'; end if;
    if v_type.independent_review and v_own then raise exception 'This request needs independent review — you cannot review your own request'; end if;
    if p_action = 'start_review' then
      if v_par.status <> 'submitted' then raise exception 'Only submitted requests can be taken under review'; end if;
      v_new := 'under_review';
    else
      if v_par.status not in ('submitted','under_review') then raise exception 'This request is not awaiting a decision'; end if;
      if v_comment is null then raise exception 'Say what information is needed'; end if;
      v_new := 'awaiting_info';
    end if;
  elsif p_action in ('approve','reject') then
    if not public.has_permission(v_uid, 'par.approve') then raise exception 'You do not have permission to decide PARs'; end if;
    if public.role_level(v_uid) < v_type.min_approval_level then raise exception '% requests need a higher approval level', v_type.label; end if;
    if v_type.independent_review and v_own then raise exception 'This request needs independent review — you cannot decide your own request'; end if;
    if v_par.status not in ('submitted','under_review') then raise exception 'This request is not awaiting a decision'; end if;
    if p_action = 'reject' and v_comment is null then raise exception 'Give a reason for the rejection'; end if;
    v_new := case p_action when 'approve' then 'approved' else 'rejected' end;
  elsif p_action = 'complete' then
    if not public.has_permission(v_uid, 'par.approve') then raise exception 'You do not have permission to complete PARs'; end if;
    if public.role_level(v_uid) < v_type.min_approval_level then raise exception '% requests need a higher approval level', v_type.label; end if;
    if v_par.status <> 'approved' then raise exception 'Only approved requests can be completed'; end if;
    perform public._apply_personnel_action(v_par.subject_personnel_id, v_type.effect,
      v_par.details || jsonb_build_object('_title', v_type.label || ' (' || v_par.reference || ')'), v_par.id, p_position);
    v_new := 'completed';
  else
    raise exception 'Unknown action';
  end if;

  update public.personnel_action_requests set status = v_new,
    decided_by = case when p_action in ('approve','reject') then v_uid else decided_by end,
    decided_at = case when p_action in ('approve','reject') then now() else decided_at end,
    decision_comment = case when p_action in ('approve','reject') then v_comment else decision_comment end,
    completed_by = case when p_action = 'complete' then v_uid else completed_by end,
    completed_at = case when p_action = 'complete' then now() else completed_at end
  where id = p_id;
  insert into public.par_approvals(par_id, actor_id, action, from_status, to_status, comment)
  values (p_id, v_uid, p_action, v_par.status, v_new, v_comment);
  return v_new;
end $$;

-- ============ ACCESS / SEARCH / IMPORT ============
create or replace function public.my_access()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'user_id', auth.uid(),
    'email', (select email from public.profiles where id = auth.uid()),
    'display_name', (select display_name from public.profiles where id = auth.uid()),
    'personnel_id', public.my_personnel_id(),
    'roles', coalesce((select jsonb_agg(role) from public.user_roles where user_id = auth.uid()), '[]'::jsonb),
    'level', public.role_level(auth.uid()),
    'permissions', coalesce((
      select jsonb_agg(distinct rp.permission) from public.user_roles ur
      join public.role_permissions rp on rp.role = ur.role where ur.user_id = auth.uid()), '[]'::jsonb)
  )
$$;

create or replace function public.search_personnel(p_q text, p_limit int default 12)
returns table (id uuid, full_name text, callsign text, rank_name text, kind text, employment_status text, subdivisions text)
language sql stable security invoker set search_path = public as $$
  select p.id, p.full_name, p.callsign, r.name, p.kind, p.employment_status,
    (select string_agg(distinct s.name, ', ') from (
       select subdivision_id from public.subdivision_memberships m where m.personnel_id = p.id and m.left_on is null
       union select subdivision_id from public.subdivision_leadership l where l.personnel_id = p.id and l.ended_on is null) x
     join public.subdivisions s on s.id = x.subdivision_id)
  from public.personnel p
  left join public.ranks r on r.id = p.rank_id
  where p_q is null or trim(p_q) = ''
     or p.full_name ilike '%' || trim(p_q) || '%'
     or p.callsign ilike trim(p_q) || '%'
     or r.name ilike '%' || trim(p_q) || '%'
     or replace(p.employment_status, '_', ' ') ilike trim(p_q) || '%'
     or p.discord ilike '%' || trim(p_q) || '%'
     or exists (select 1 from public.subdivisions s
        where s.name ilike '%' || trim(p_q) || '%' and (
          exists (select 1 from public.subdivision_memberships m where m.subdivision_id = s.id and m.personnel_id = p.id and m.left_on is null)
          or exists (select 1 from public.subdivision_leadership l where l.subdivision_id = s.id and l.personnel_id = p.id and l.ended_on is null)))
  order by r.sort_order nulls last, p.callsign nulls last, p.full_name
  limit greatest(1, least(coalesce(p_limit, 12), 50))
$$;

create or replace function public.finalize_import(p_batch uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_permission(auth.uid(), 'settings.manage') then raise exception 'Only Administrators can finalize an import'; end if;
  update public.import_batches set status = 'finalized', finalized_by = auth.uid(), finalized_at = now()
  where id = p_batch and status = 'pending_review';
  if not found then raise exception 'This import has already been finalized'; end if;
end $$;

-- ============ SIGN-UP ============
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, email, display_name)
  values (new.id, new.email, coalesce(nullif(new.raw_user_meta_data->>'full_name',''), nullif(new.raw_user_meta_data->>'name',''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  perform pg_advisory_xact_lock(74011701);
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles(user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ============ FUNCTION PRIVILEGES ============
revoke execute on all functions in schema public from public, anon;
grant execute on function public.has_role(uuid, public.app_role), public.has_any_role(uuid), public.role_level(uuid),
  public.has_permission(uuid, text), public.my_personnel_id(), public.can_view_par(uuid), public.my_access(),
  public.search_personnel(text, int), public.personnel_action(uuid, text, jsonb, uuid), public.assign_position(uuid, uuid),
  public.create_personnel(jsonb), public.graduate_cadet(uuid, uuid, uuid, date),
  public.par_save(uuid, text, uuid, text, jsonb, boolean), public.par_act(uuid, text, text, uuid),
  public.finalize_import(uuid) to authenticated;
grant execute on all functions in schema public to service_role;

-- ============ FILE STORAGE ACCESS ============
create policy "sasp files: read" on storage.objects for select to authenticated using (
  bucket_id = 'personnel-files' and (
    ((storage.foldername(name))[1] in ('personnel','avatars') and public.has_permission(auth.uid(), 'personnel.view'))
    or ((storage.foldername(name))[1] = 'discipline' and public.has_permission(auth.uid(), 'discipline.view'))
    or ((storage.foldername(name))[1] = 'par' and public.can_view_par(((storage.foldername(name))[2])::uuid))));
create policy "sasp files: upload" on storage.objects for insert to authenticated with check (
  bucket_id = 'personnel-files' and (
    ((storage.foldername(name))[1] in ('personnel','avatars') and public.has_permission(auth.uid(), 'personnel.edit'))
    or ((storage.foldername(name))[1] = 'discipline' and public.has_permission(auth.uid(), 'discipline.create'))
    or ((storage.foldername(name))[1] = 'par' and public.has_permission(auth.uid(), 'par.submit') and public.can_view_par(((storage.foldername(name))[2])::uuid))));
create policy "sasp files: replace" on storage.objects for update to authenticated using (
  bucket_id = 'personnel-files' and (storage.foldername(name))[1] = 'avatars' and public.has_permission(auth.uid(), 'personnel.edit'));
create policy "sasp files: remove" on storage.objects for delete to authenticated using (
  bucket_id = 'personnel-files' and (
    ((storage.foldername(name))[1] in ('personnel','avatars') and public.has_permission(auth.uid(), 'personnel.edit'))
    or ((storage.foldername(name))[1] = 'discipline' and public.has_permission(auth.uid(), 'discipline.create'))
    or ((storage.foldername(name))[1] = 'par' and owner = auth.uid())));

-- ============ REFERENCE DATA ============
insert into public.ranks(name, sort_order, division, is_cadet) values
  ('Chief', 10, 'Lead Command', false),
  ('Assistant Chief', 20, 'Lead Command', false),
  ('Deputy Chief', 30, 'Lead Command', false),
  ('Commander', 40, 'Lead Command', false),
  ('Captain', 50, 'High Command', false),
  ('Lieutenant', 60, 'High Command', false),
  ('Sergeant', 70, 'Department Supervisor', false),
  ('Corporal', 80, 'Department Supervisor', false),
  ('Senior Trooper', 90, 'Sr Trooper', false),
  ('Trooper II', 100, 'Troopers', false),
  ('Trooper', 110, 'Troopers', false),
  ('Cadet', 120, 'Cadets', true);

insert into public.subdivisions(name) values ('SWAT'), ('MBU'), ('HR'), ('IA'), ('AIR-1'), ('HSIU'), ('Marines');

insert into public.role_permissions(role, permission) values
  ('high_command','personnel.view'), ('high_command','personnel.edit'), ('high_command','discipline.view'),
  ('high_command','discipline.create'), ('high_command','par.submit'), ('high_command','par.review'),
  ('high_command','par.approve'), ('high_command','subdivisions.manage'), ('high_command','ranks.manage'),
  ('high_command','audit.view'),
  ('supervisor','personnel.view'), ('supervisor','discipline.view'), ('supervisor','discipline.create'),
  ('supervisor','par.submit'), ('supervisor','par.review'), ('supervisor','par.approve'),
  ('viewer','personnel.view'), ('viewer','par.submit');

insert into public.par_types(key, label, description, effect, min_approval_level, independent_review, restricted, is_system, sort_order) values
  ('loa', 'Leave of Absence', 'Request time away from duty.', 'loa', 1, true, false, true, 10),
  ('transfer', 'Transfer Request', 'Move to another subdivision or assignment.', 'transfer', 1, true, false, true, 20),
  ('resignation', 'Resignation', 'Formally leave the department.', 'resignation', 1, true, false, true, 30),
  ('promotion', 'Promotion Recommendation', 'Recommend an officer for a higher rank.', 'promotion', 2, true, true, true, 40),
  ('demotion', 'Demotion Recommendation', 'Recommend a reduction in rank.', 'demotion', 2, true, true, true, 50),
  ('termination', 'Termination Request', 'Propose ending an officer''s employment.', 'termination', 2, true, true, true, 60);

insert into public.system_settings(key, value) values
  ('disciplinary_action_types', '["Verbal Warning","Written Warning","Strike","Suspension","Internal Affairs Case","Other"]'::jsonb),
  ('department_name', '"San Andreas State Police"'::jsonb);
