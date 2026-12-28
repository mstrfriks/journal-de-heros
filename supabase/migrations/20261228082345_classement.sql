-- Un seul classement, une ligne par compte Hevy. Remplace les groupes privés.
-- Seule la fonction « hevy » y accède (service_role).
create table public.classement (
  compte text primary key check (compte ~ '^[0-9a-f]{64}$'), -- empreinte du compte Hevy, jamais son identifiant
  prenom text not null check (char_length(prenom) between 1 and 14),
  avatar text not null default 'classique' check (avatar ~ '^[a-z]{1,20}$'),
  rang smallint not null default 0 check (rang between 0 and 5),
  squat numeric(5, 1) check (squat between 0 and 999),
  couche numeric(5, 1) check (couche between 0 and 999),
  terre numeric(5, 1) check (terre between 0 and 999),
  militaire numeric(5, 1) check (militaire between 0 and 999),
  pull smallint check (pull between 0 and 999),
  vu_le timestamptz not null default now()
);
create index classement_vu_le_idx on public.classement (vu_le desc);

alter table public.classement enable row level security;
revoke all on table public.classement from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.classement to service_role;

-- Enregistre mes scores (ou lit seulement, si p_membre est vide), oublie les absents depuis 12 mois, et rend les 100 plus récents.
create function public.classement_partager(p_compte text, p_membre jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
begin
  if p_membre is null then
    update public.classement set vu_le = now() where compte = p_compte;
  else
    insert into public.classement as c (compte, prenom, avatar, rang, squat, couche, terre, militaire, pull)
    select p_compte, r.prenom, r.avatar, r.rang, r.squat, r.couche, r.terre, r.militaire, r.pull
    from jsonb_to_record(p_membre) as r (prenom text, avatar text, rang smallint, squat numeric, couche numeric, terre numeric, militaire numeric, pull smallint)
    on conflict (compte) do update set prenom = excluded.prenom, avatar = excluded.avatar, rang = excluded.rang, squat = excluded.squat,
      couche = excluded.couche, terre = excluded.terre, militaire = excluded.militaire, pull = excluded.pull, vu_le = now();
  end if;
  delete from public.classement where vu_le < now() - interval '12 months';
  return (select coalesce(jsonb_agg(jsonb_build_object('moi', x.compte = p_compte, 'nom', x.prenom, 'avatar', x.avatar, 'rang', x.rang,
      'squat', x.squat, 'couche', x.couche, 'terre', x.terre, 'militaire', x.militaire, 'pull', x.pull)), '[]'::jsonb)
    from (select * from public.classement order by vu_le desc limit 100) x);
end;
$$;

create function public.classement_quitter(p_compte text) returns void
language sql security invoker set search_path = '' as $$
  delete from public.classement where compte = p_compte;
$$;

-- Prénoms proposés à la connexion. Les lignes s'ajoutent à la main dans la base, jamais dans ce dépôt public.
create table public.prenoms (
  pseudo text primary key check (pseudo = lower(pseudo)),
  prenom text not null check (char_length(prenom) between 1 and 14)
);
alter table public.prenoms enable row level security;
revoke all on table public.prenoms from public, anon, authenticated, service_role;
grant select on table public.prenoms to service_role;
create function public.prenom_connu(p_pseudo text) returns text
language sql stable security invoker set search_path = '' as $$
  select prenom from public.prenoms where pseudo = p_pseudo;
$$;

revoke execute on function public.classement_partager(text, jsonb), public.classement_quitter(text), public.prenom_connu(text) from public, anon, authenticated;
grant execute on function public.classement_partager(text, jsonb), public.classement_quitter(text), public.prenom_connu(text) to service_role;

drop function public.groupe_quitter(text), public.groupe_actualiser(text, jsonb), public.groupe_rejoindre(text, text, jsonb),
  public.groupe_creer(text, text, text, jsonb), public.groupe_ajouter(bigint, text, jsonb), public.groupe_apercu(text), public.groupe_vue(text);
drop table public.membres, public.groupes;
