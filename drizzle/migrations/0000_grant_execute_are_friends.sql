revoke execute on function public.are_friends(uuid, uuid) from public, anon;
grant execute on function public.are_friends(uuid, uuid) to authenticated, service_role;
grant execute on function public.set_updated_at() to authenticated, service_role;