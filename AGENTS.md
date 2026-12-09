<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

## Backend rules

- Every function an RLS policy calls (e.g. `are_friends`) must be explicitly granted `EXECUTE` to `authenticated`; Supabase grants nothing by default, and a missing grant surfaces as a 403 on unrelated INSERT/UPDATE writes.
- Cross-user lookups (finding a gym bro by email) go through a `security definer` function such as `public.invite_by_email`, never a client query: RLS hides `profiles` rows from anyone who is not already a friend, so a client-side lookup can never succeed.

## Security regression tests

- Run live security checks only with a temporary agent test account and delete only rows created by that check; this verifies real access rules without changing user data.
