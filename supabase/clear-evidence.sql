-- supabase/clear-evidence.sql
create schema if not exists private;

create or replace function private.clear_maskbreak_evidence()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_table_name = 'users' then
    -- Set it to null. With the key removed, Supabase Auth would still put
    -- the evidence into the first session, from its own copy of the user.
    if new.raw_user_meta_data ? 'maskbreak' then
      new.raw_user_meta_data := new.raw_user_meta_data || '{"maskbreak": null}';
    end if;
  elsif new.identity_data ? 'maskbreak' then
    new.identity_data := new.identity_data - 'maskbreak';
  end if;
  return new;
end;
$$;
revoke all on function private.clear_maskbreak_evidence() from public;

create or replace trigger clear_maskbreak_evidence
  before insert or update on auth.users
  for each row execute function private.clear_maskbreak_evidence();
create or replace trigger clear_maskbreak_evidence
  before insert or update on auth.identities
  for each row execute function private.clear_maskbreak_evidence();

-- People who signed up before you added this.
update auth.users
  set raw_user_meta_data = raw_user_meta_data - 'maskbreak'
  where raw_user_meta_data ? 'maskbreak';
update auth.identities
  set identity_data = identity_data - 'maskbreak'
  where identity_data ? 'maskbreak';
