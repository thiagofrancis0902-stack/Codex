alter table clients enable row level security;
alter table contacts enable row level security;
alter table surveys enable row level security;
alter table campaigns enable row level security;
alter table survey_invites enable row level security;
alter table responses enable row level security;
alter table cases enable row level security;

create policy "staff all clients" on clients for all to authenticated using (true) with check (true);
create policy "staff all contacts" on contacts for all to authenticated using (true) with check (true);
create policy "staff all surveys" on surveys for all to authenticated using (true) with check (true);
create policy "staff all campaigns" on campaigns for all to authenticated using (true) with check (true);
create policy "staff all invites" on survey_invites for all to authenticated using (true) with check (true);
create policy "staff all responses" on responses for all to authenticated using (true) with check (true);
create policy "staff all cases" on cases for all to authenticated using (true) with check (true);

-- Public RPC to read invite metadata by token without exposing internal tables.
create or replace function public_get_invite(token_input text)
returns table (
  invite_id uuid,
  token text,
  status text,
  expires_at timestamptz,
  contact_name text,
  survey_name text,
  survey_type text
)
language sql
security definer
set search_path = public
as $$
  select i.id, i.token, i.status, i.expires_at, c.name, s.name, s.survey_type
  from survey_invites i
  join contacts c on c.id = i.contact_id
  join campaigns cp on cp.id = i.campaign_id
  join surveys s on s.id = cp.survey_id
  where i.token = token_input
  limit 1;
$$;

revoke all on function public_get_invite(text) from public;
grant execute on function public_get_invite(text) to anon, authenticated;

-- Public response insert should go through Edge Function submit-response.
-- Deploy via: supabase functions deploy submit-response
