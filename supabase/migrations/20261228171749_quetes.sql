-- Place de chaque joueur dans les cinq quêtes (0 à 20), dans l'ordre : squat, couché, terre, militaire, tractions.
alter table public.classement add column places smallint[] check (cardinality(places) = 5 and 0 <= all (places) and 20 >= all (places));

create or replace function public.classement_partager(p_compte text, p_membre jsonb) returns jsonb
language plpgsql security invoker set search_path = '' as $$
begin
  if p_membre is null then
    update public.classement set vu_le = now() where compte = p_compte;
  else
    insert into public.classement as c (compte, prenom, avatar, rang, squat, couche, terre, militaire, pull, places)
    select p_compte, r.prenom, r.avatar, r.rang, r.squat, r.couche, r.terre, r.militaire, r.pull, r.places
    from jsonb_to_record(p_membre) as r (prenom text, avatar text, rang smallint, squat numeric, couche numeric, terre numeric, militaire numeric, pull smallint, places smallint[])
    on conflict (compte) do update set prenom = excluded.prenom, avatar = excluded.avatar, rang = excluded.rang, squat = excluded.squat,
      couche = excluded.couche, terre = excluded.terre, militaire = excluded.militaire, pull = excluded.pull, places = excluded.places, vu_le = now();
  end if;
  delete from public.classement where vu_le < now() - interval '12 months';
  return (select coalesce(jsonb_agg(jsonb_build_object('moi', x.compte = p_compte, 'nom', x.prenom, 'avatar', x.avatar, 'rang', x.rang,
      'squat', x.squat, 'couche', x.couche, 'terre', x.terre, 'militaire', x.militaire, 'pull', x.pull, 'places', x.places)), '[]'::jsonb)
    from (select * from public.classement order by vu_le desc limit 100) x);
end;
$$;
