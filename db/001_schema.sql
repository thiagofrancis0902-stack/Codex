create extension if not exists pgcrypto;

create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  tier text not null check (tier in ('low','mid','high','touch')),
  segment text,
  created_at timestamptz not null default now()
);

create table if not exists contacts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references clients(id) on delete cascade,
  name text not null,
  role text,
  email text,
  whatsapp text not null check (whatsapp ~ '^[0-9]+$'),
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists uq_contacts_primary_per_client on contacts(client_id) where is_primary;
create index if not exists idx_contacts_client_id on contacts(client_id);

create table if not exists surveys (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  survey_type text not null check (survey_type in ('NPS','CSAT')),
  config_json jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  survey_id uuid not null references surveys(id),
  status text not null default 'draft' check (status in ('draft','active','completed')),
  starts_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_campaigns_status on campaigns(status);

create table if not exists survey_invites (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references campaigns(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  contact_id uuid not null references contacts(id) on delete cascade,
  token text not null unique,
  status text not null default 'pending' check (status in ('pending','sent','responded','expired')),
  expires_at timestamptz,
  sent_at timestamptz,
  responded_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_invites_campaign_id on survey_invites(campaign_id);
create index if not exists idx_invites_contact_id on survey_invites(contact_id);
create index if not exists idx_invites_status on survey_invites(status);

create table if not exists responses (
  id uuid primary key default gen_random_uuid(),
  invite_id uuid not null unique references survey_invites(id) on delete cascade,
  campaign_id uuid not null references campaigns(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  contact_id uuid not null references contacts(id) on delete cascade,
  survey_id uuid not null references surveys(id),
  score_type text not null check (score_type in ('NPS','CSAT')),
  score_value int not null,
  reasons text[] not null default '{}',
  comment text,
  testimonial_consent boolean,
  submitted_at timestamptz not null default now(),
  payload jsonb not null default '{}'::jsonb
);
create index if not exists idx_responses_client_id on responses(client_id);
create index if not exists idx_responses_campaign_id on responses(campaign_id);
create index if not exists idx_responses_submitted_at on responses(submitted_at);

create table if not exists cases (
  id uuid primary key default gen_random_uuid(),
  response_id uuid not null references responses(id) on delete cascade,
  client_id uuid not null references clients(id),
  contact_id uuid references contacts(id),
  reason text not null,
  status text not null default 'open' check (status in ('open','in_progress','resolved')),
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  owner_id uuid,
  sla_due_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_cases_client_id on cases(client_id);
create index if not exists idx_cases_status on cases(status);
