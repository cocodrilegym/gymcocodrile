create or replace function public.invite_by_email(p_email text)
returns table (friend_id uuid, friend_name text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_name text;
begin
  select p.id, p.display_name
    into v_id, v_name
  from public.profiles p
  join auth.users au on au.id = p.id
  where lower(au.email) = lower(trim(p_email))
  limit 1;

  if v_id is null or v_id = auth.uid() then
    return;
  end if;

  insert into public.friendships (requester_id, addressee_id, status)
  values (auth.uid(), v_id, 'pending')
  on conflict do nothing;

  return query select v_id, v_name;
end;
$$;

revoke execute on function public.invite_by_email(text) from public, anon;
grant execute on function public.invite_by_email(text) to authenticated, service_role;