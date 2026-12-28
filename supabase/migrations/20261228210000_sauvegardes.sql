-- Sauvegarde de chaque compte (profil, mensurations, avancée déjà vue), pour la retrouver sur tous ses appareils.
-- Le contenu est chiffré par la fonction « hevy » : illisible depuis la base. Elle seule y accède (service_role).
create table public.sauvegardes (
  compte text primary key check (compte ~ '^[0-9a-f]{64}$'), -- même empreinte que dans le classement
  contenu text not null check (char_length(contenu) <= 1000000),
  vu_le timestamptz not null default now()
);
create index sauvegardes_vu_le_idx on public.sauvegardes (vu_le);
alter table public.sauvegardes enable row level security;
revoke all on table public.sauvegardes from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.sauvegardes to service_role;

-- Rend ma sauvegarde (ou rien), et oublie celles des absents depuis 12 mois.
create function public.sauvegarde_lire(p_compte text) returns text
language plpgsql security invoker set search_path = '' as $$
declare v text;
begin
  update public.sauvegardes set vu_le = now() where compte = p_compte returning contenu into v;
  delete from public.sauvegardes where vu_le < now() - interval '12 months';
  return v;
end;
$$;

create function public.sauvegarde_ecrire(p_compte text, p_contenu text) returns void
language sql security invoker set search_path = '' as $$
  insert into public.sauvegardes (compte, contenu) values (p_compte, p_contenu)
  on conflict (compte) do update set contenu = excluded.contenu, vu_le = now();
$$;

-- Tout effacer retire aussi la sauvegarde.
create or replace function public.classement_quitter(p_compte text) returns void
language sql security invoker set search_path = '' as $$
  delete from public.classement where compte = p_compte;
  delete from public.sauvegardes where compte = p_compte;
$$;

revoke execute on function public.sauvegarde_lire(text), public.sauvegarde_ecrire(text, text) from public, anon, authenticated;
grant execute on function public.sauvegarde_lire(text), public.sauvegarde_ecrire(text, text) to service_role;
