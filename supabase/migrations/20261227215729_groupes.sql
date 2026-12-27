-- Groupes privés du classement. Seule la fonction « hevy » y accède (service_role) : rien n'est ouvert au public.
create table public.groupes (
  id bigint generated always as identity primary key,
  nom text not null check (char_length(nom) between 1 and 30),
  invitation text not null unique, -- empreinte SHA-256 du code, jamais le code
  cree_le timestamptz not null default now()
);

create table public.membres (
  id bigint generated always as identity primary key,
  groupe_id bigint not null references public.groupes (id) on delete cascade,
  jeton text not null unique, -- empreinte SHA-256 du jeton gardé sur l'appareil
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
create index membres_groupe_id_idx on public.membres (groupe_id);
create index membres_vu_le_idx on public.membres (vu_le);

alter table public.groupes enable row level security;
alter table public.membres enable row level security;
revoke all on table public.groupes, public.membres from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.groupes, public.membres to service_role;

-- Ce que voit un membre : son groupe, sans jeton ni date.
create function public.groupe_vue(p_jeton text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('nom', g.nom, 'membres', (
    select jsonb_agg(jsonb_build_object('moi', m.id = x.id, 'nom', m.prenom, 'avatar', m.avatar, 'rang', m.rang, 'squat', m.squat,
      'couche', m.couche, 'terre', m.terre, 'militaire', m.militaire, 'pull', m.pull) order by m.id)
    from public.membres m where m.groupe_id = g.id))
  from public.membres x join public.groupes g on g.id = x.groupe_id
  where x.jeton = p_jeton;
$$;

create function public.groupe_apercu(p_invitation text) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('nom', g.nom, 'nombre', (select count(*) from public.membres m where m.groupe_id = g.id))
  from public.groupes g where g.invitation = p_invitation;
$$;

create function public.groupe_ajouter(p_groupe bigint, p_jeton text, p_membre jsonb) returns void
language sql security invoker set search_path = '' as $$
  insert into public.membres (groupe_id, jeton, prenom, avatar, rang, squat, couche, terre, militaire, pull)
  select p_groupe, p_jeton, r.prenom, r.avatar, r.rang, r.squat, r.couche, r.terre, r.militaire, r.pull
  from jsonb_to_record(p_membre) as r (prenom text, avatar text, rang smallint, squat numeric, couche numeric, terre numeric, militaire numeric, pull smallint);
$$;

create function public.groupe_creer(p_nom text, p_invitation text, p_jeton text, p_membre jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare g bigint;
begin
  insert into public.groupes (nom, invitation) values (p_nom, p_invitation) returning id into g;
  perform public.groupe_ajouter(g, p_jeton, p_membre);
  return public.groupe_vue(p_jeton);
end;
$$;

create function public.groupe_rejoindre(p_invitation text, p_jeton text, p_membre jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare g bigint;
begin
  select id into g from public.groupes where invitation = p_invitation for update; -- un seul ajout à la fois
  if g is null then return null; end if;
  if (select count(*) from public.membres where groupe_id = g) >= 20 then return jsonb_build_object('plein', true); end if;
  perform public.groupe_ajouter(g, p_jeton, p_membre);
  return public.groupe_vue(p_jeton);
end;
$$;

-- Met à jour mes scores (ou lit seulement, si p_membre est vide), et oublie les absents depuis 12 mois.
create function public.groupe_actualiser(p_jeton text, p_membre jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
begin
  if p_membre is null then
    update public.membres set vu_le = now() where jeton = p_jeton;
  else
    update public.membres m set prenom = r.prenom, avatar = r.avatar, rang = r.rang, squat = r.squat, couche = r.couche,
      terre = r.terre, militaire = r.militaire, pull = r.pull, vu_le = now()
    from jsonb_to_record(p_membre) as r (prenom text, avatar text, rang smallint, squat numeric, couche numeric, terre numeric, militaire numeric, pull smallint)
    where m.jeton = p_jeton;
  end if;
  delete from public.membres where vu_le < now() - interval '12 months';
  delete from public.groupes g where g.cree_le < now() - interval '1 day' and not exists (select 1 from public.membres m where m.groupe_id = g.id);
  return public.groupe_vue(p_jeton);
end;
$$;

create function public.groupe_quitter(p_jeton text) returns void
language plpgsql security invoker set search_path = '' as $$
declare g bigint;
begin
  select groupe_id into g from public.membres where jeton = p_jeton;
  if g is null then return; end if;
  perform 1 from public.groupes where id = g for update;
  delete from public.membres where jeton = p_jeton;
  delete from public.groupes where id = g and not exists (select 1 from public.membres where groupe_id = g);
end;
$$;

revoke execute on function public.groupe_vue(text), public.groupe_apercu(text), public.groupe_ajouter(bigint, text, jsonb), public.groupe_creer(text, text, text, jsonb),
  public.groupe_rejoindre(text, text, jsonb), public.groupe_actualiser(text, jsonb), public.groupe_quitter(text) from public, anon, authenticated;
grant execute on function public.groupe_vue(text), public.groupe_apercu(text), public.groupe_ajouter(bigint, text, jsonb), public.groupe_creer(text, text, text, jsonb),
  public.groupe_rejoindre(text, text, jsonb), public.groupe_actualiser(text, jsonb), public.groupe_quitter(text) to service_role;
