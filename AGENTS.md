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
- Companies, memberships and invitations live in Lovable Cloud with RLS (admin via user_roles + has_role, per-company access via empresa_miembros/es_miembro); never filter access only in the UI.
- Protected screens live under src/routes/_authenticated (client-only gate); login is the public / route.
- Public signup is disabled; users enter only through invitations (invitaciones.functions.ts) accepted by the aceptar_invitaciones() DB function.
- Shared branding uses the uploaded logo asset pointer and global semantic color tokens; the favicon is a padded raster derived from the same source to preserve brand consistency.
