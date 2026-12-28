// Connexion à Hevy, réglages, carte à partager et classement.
(() => {
  const $ = (id) => document.getElementById(id);
  const lire = (k, def) => { try { return JSON.parse(localStorage.getItem('jh.' + k)) ?? def; } catch (e) { return def; } };
  const ecrire = (k, v) => { try { localStorage.setItem('jh.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const effacer = (k) => { try { localStorage.removeItem('jh.' + k); } catch (e) { /* rien à effacer */ } };
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const un = (id) => dash.data(id).data[0];
  const conf = window.CONFIG || {}, pret = Boolean(conf.clientId && conf.serveur);
  const connecte = () => Boolean(lire('session', null));

  // ---- Données
  const demo = window.DEMO();
  let mesuresDemo = demo.mesures, enMemoire = null; // enMemoire : séances trop lourdes pour le stockage du téléphone
  let inconnu = false; // connexion trop ancienne : le serveur ne sait pas à quel compte elle appartient
  function charger() {
    const ok = connecte();
    $('demo-tag').hidden = ok; $('btn-connect').hidden = ok && !inconnu; $('btn-connect').textContent = ok ? 'Reconnecter mon Hevy' : 'Connecter mon Hevy';
    ['btn-sync', 'btn-off', 'btn-effacer'].forEach((id) => { $(id).hidden = !ok; });
    dash.source(ok
      ? {sets: enMemoire || lire('sets', []), profil: lire('profil', null) ? [lire('profil', null)] : [], mesures: lire('mesures', [])}
      : {sets: demo.sets, profil: demo.profil, mesures: mesuresDemo});
    classement();
  }
  const quetesDemo = {};
  window.APP = {autres: () => (connecte() ? lire('classement', []).filter((j) => !j.moi) : window.RIVAUX), quetes: { // la dernière place déjà montrée, par mouvement
    vu: (nom) => (connecte() ? lire('quetes', {}) : quetesDemo)[nom],
    voir(nom, n) {
      if (!connecte()) { quetesDemo[nom] = n; return; }
      const l = lire('quetes', {}); if (l[nom] === n) return;
      ecrire('quetes', {...l, [nom]: n}); vuA(); bientot();
    }
  }, enregistrerMesure(doc) {
    const l = (connecte() ? lire('mesures', []) : mesuresDemo).filter((m) => m.date !== doc.date).concat({...doc, le: Date.now()});
    if (!connecte()) mesuresDemo = l; else if (!ecrire('mesures', l)) throw new Error('stockage indisponible');
    dash.source({mesures: l}); bientot();
  }};

  // ---- Hevy
  const GROUPES = {chest: 'Pectoraux', shoulders: 'Épaules', lats: 'Dos', upper_back: 'Dos', lower_back: 'Dos', traps: 'Dos', biceps: 'Bras', triceps: 'Bras', forearms: 'Bras', abdominals: 'Abdos', quadriceps: 'Quadriceps', abductors: 'Quadriceps', adductors: 'Quadriceps', hamstrings: 'Ischios & fessiers', glutes: 'Ischios & fessiers', calves: 'Mollets'};
  const apprendre = (g) => { for (const id in g) if (!window.MX_MUSCLE_OF[id]) window.MX_MUSCLE_OF[id] = g[id]; };
  const dire = (t) => { $('sync-msg').textContent = t; };
  // Une demande à la fois : deux renouvellements en même temps couperaient la connexion.
  let file = Promise.resolve();
  const serveur = (corps) => { const r = file.then(() => demander(corps)); file = r.catch(() => {}); return r; };
  async function demander(corps) {
    if ('session' in corps) corps = {...corps, session: lire('session', null)}; // elle a pu changer pendant l'attente
    const r = await fetch(conf.serveur, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(corps)});
    const j = await r.json().catch(() => ({}));
    if (j.session) ecrire('session', j.session); // le jeton Hevy ne sert qu'une fois : on garde tout de suite le nouveau
    if (!r.ok) { const e = new Error(j.erreur || 'Erreur ' + r.status); e.code = r.status; throw e; }
    return j;
  }
  // ---- Sauvegarde : profil, mensurations et avancée déjà vue, communs à tous mes appareils
  let attente = 0, dernier = 0;
  const vuA = () => ecrire('vusLe', Date.now());
  const plusRecent = (a, b) => ((a || {}).le || 0) > ((b || {}).le || 0);
  const bientot = () => { clearTimeout(attente); attente = connecte() ? setTimeout(sauver, 800) : 0; };
  const local = () => ({profil: lire('profil', null), mesures: lire('mesures', []), vus: {quetes: lire('quetes', {}), rang: lire('rangVu', null), le: lire('vusLe', 0)}});
  function recevoir({compte, donnees: d}) {
    const autre = lire('compte', compte) !== compte, moi = autre ? {profil: null, mesures: [], vus: {}} : local(), avant = JSON.stringify([lire('profil', null), lire('mesures', []), lire('quetes', {})]);
    // ce qui a été modifié ici pendant l'envoi reste devant
    const m = new Map(d.mesures.map((x) => [x.date, x]));
    for (const x of moi.mesures) if (!m.has(x.date) || plusRecent(x, m.get(x.date))) m.set(x.date, x);
    const profil = plusRecent(moi.profil, d.profil) || !d.profil ? moi.profil : d.profil, vus = plusRecent(moi.vus, d.vus) ? moi.vus : d.vus;
    ecrire('compte', compte); ecrire('mesures', [...m.values()].sort((a, b) => d3.ascending(a.date, b.date)));
    if (profil) ecrire('profil', profil); else effacer('profil');
    ecrire('quetes', vus.quetes); ecrire('rangVu', vus.rang); ecrire('vusLe', vus.le);
    if (JSON.stringify([lire('profil', null), lire('mesures', []), lire('quetes', {})]) !== avant) charger();
  }
  async function sauver() { // 200 si tout est à l'abri, sinon le code de l'erreur
    clearTimeout(attente); attente = 0;
    if (!connecte()) return 401;
    try {
      const j = await serveur({action: 'sauvegarde', session: null, compte: lire('compte', null), donnees: local()});
      if (!connecte()) return 401;
      dernier = Date.now(); if (inconnu) { inconnu = false; charger(); }
      recevoir(j); return 200;
    } catch (e) {
      if (e.code === 409 && !inconnu) { inconnu = true; charger(); }
      return e.code || 502;
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden ? attente : connecte() && Date.now() - dernier > 60000) sauver();
  });

  async function pages(action, champ, taille, plus) {
    let tout = [], total = 1;
    for (let p = 1; p <= total && p <= 300; p++) {
      const {donnees} = await serveur({action, page: p, session: lire('session', null), ...plus});
      total = Number(donnees.page_count) || 1;
      tout = tout.concat(donnees[champ] || []);
      if (total > 1) dire(taille + ' : ' + Math.round(p / total * 100) + ' %');
    }
    return tout;
  }
  const lignes = (w) => (w.exercises || []).flatMap((x) => (x.sets || []).map((s) => ({seance_id: w.id, debut: w.start_time, fin: w.end_time, seance: w.title, exercice: x.title, exercice_id: x.exercise_template_id, type: s.type, poids_kg: s.weight_kg == null ? null : Number(s.weight_kg), reps: s.reps == null ? null : Number(s.reps), duree_s: s.duration_seconds == null ? null : Number(s.duration_seconds)})));
  // Seulement ce qui a changé depuis la dernière fois, ou null s'il faut tout relire.
  async function changements() {
    const suivi = lire('suivi', null), avant = enMemoire || lire('sets', null);
    if (!suivi || !avant || !(Date.now() - suivi.complet < 30 * 864e5)) return null;
    try {
      const vus = new Set(), rows = [];
      for (const e of await pages('changements', 'events', 'Changements', {depuis: suivi.depuis})) {
        const id = e.type === 'deleted' ? e.id : e.workout.id;
        if (vus.has(id)) continue; // du plus récent au plus ancien : le premier fait foi
        vus.add(id); if (e.type !== 'deleted') rows.push(...lignes(e.workout));
      }
      return {rows: avant.filter((s) => !vus.has(s.seance_id)).concat(rows), complet: suivi.complet};
    } catch (e) { if (e.code === 429) throw e; return null; }
  }
  let enCours = false;
  async function synchro(tout) {
    if (enCours || !connecte()) return;
    enCours = true; dire('Lecture de tes séances…'); await sauver();
    try {
      const muscles = lire('muscles', {}), debut = Date.now();
      const r = (tout !== true && await changements()) || {rows: (await pages('seances', 'workouts', 'Séances')).flatMap(lignes), complet: debut};
      if (r.rows.some((s) => !window.MX_MUSCLE_OF[s.exercice_id] && !(s.exercice_id in muscles))) {
        for (const t of await pages('exercices', 'exercise_templates', 'Exercices')) muscles[t.id] = GROUPES[t.primary_muscle_group] || null;
        ecrire('muscles', muscles);
      }
      apprendre(muscles); enMemoire = ecrire('sets', r.rows) ? null : r.rows; charger();
      // un jour de marge, au cas où l'horloge du téléphone est décalée
      if (enMemoire) effacer('suivi'); else ecrire('suivi', {depuis: new Date(debut - 864e5).toISOString(), complet: r.complet});
      feter();
      const n = new Set(r.rows.map((s) => s.seance_id)).size;
      dire(n + (n > 1 ? ' séances à jour' : ' séance à jour') + (inconnu ? '. Reconnecte Hevy une fois ici pour retrouver ton profil sur tous tes appareils.' : ''));
    } catch (e) {
      if (e.code === 401) { enMemoire = null; inconnu = false; ['session', 'sets', 'suivi'].forEach(effacer); charger(); dire('Connexion à Hevy terminée. Reconnecte-toi pour actualiser.'); }
      else if (e.code === 429) dire('Hevy limite les demandes. Réessaie dans 5 minutes.');
      else dire('Lecture impossible pour le moment. Tes dernières données restent affichées.');
    }
    enCours = false;
    await partager();
  }
  const retour = () => location.origin + location.pathname;
  $('btn-connect').onclick = () => { $('connect-msg').textContent = pret ? '' : 'La connexion s\'activera une fois l\'app déclarée chez Hevy. En attendant, tu es en mode démo.'; $('go-connect').disabled = !pret; $('dlg-connect').showModal(); };
  $('go-connect').onclick = () => {
    const etat = [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');
    // Gardé pour tout le navigateur, 15 minutes : sur iPhone, l'app Hevy répond dans un nouvel onglet.
    if (!ecrire('etat', {etat, fin: Date.now() + 15 * 60000})) { $('connect-msg').textContent = 'Ton navigateur bloque le stockage. Quitte la navigation privée et réessaie.'; return; }
    location.href = 'https://hevy.com/oauth/authorize?' + new URLSearchParams({client_id: conf.clientId, redirect_uri: retour(), state: etat});
  };
  async function revenirDeHevy() {
    const q = new URLSearchParams(location.search);
    if (!q.has('code') && !q.has('error')) return;
    const attendu = lire('etat', null); effacer('etat'); // ne sert qu'une fois
    history.replaceState(null, '', retour());
    if (q.has('error')) return dire('Connexion annulée.');
    if (!attendu || !(attendu.fin > Date.now()) || q.get('state') !== attendu.etat) return dire('Connexion interrompue. Réessaie dans ton navigateur habituel, hors navigation privée.');
    dire('Connexion…');
    try {
      const j = await serveur({action: 'connexion', code: q.get('code')});
      effacer('suivi'); // peut-être un autre compte : on relit tout
      await sauver(); // retrouve d'abord ce qui a été saisi ailleurs
      if (!lire('profil', null)) ecrire('profil', {prenom: String(j.pseudo || '').slice(0, 14), poids: null});
      charger(); if (!lire('profil', {}).poids) reglages('Vérifie ton prénom et ajoute ton poids pour voir ton rang.');
    } catch (e) { dire('La connexion à Hevy a échoué. Réessaie.'); }
  }

  // ---- Réglages
  function reglages(msg) {
    const p = connecte() ? lire('profil', {}) || {} : demo.profil[0];
    $('p-prenom').value = p.prenom || ''; $('p-poids').value = p.poids ? String(p.poids).replace('.', ',') : '';
    const rang = moi().rang, choisi = Object.hasOwn(window.MX_STYLES, p.avatar || '') ? p.avatar : 'classique';
    $('p-avatars').replaceChildren(...Object.entries(window.MX_STYLES).map(([id, s]) => {
      const l = el('label', 'jh-style'), r = el('input'), im = el('img');
      r.type = 'radio'; r.name = 'avatar'; r.value = id; r.checked = id === choisi; im.src = window.MX_IMG(rang, id); im.alt = '';
      l.append(r, im, el('span', '', s.nom)); return l;
    }));
    const niveau = moi().niveau, active = window.MX_AMBIANCE(p.ambiance, niveau);
    $('p-ambiances').replaceChildren(...Object.entries(window.MX_AMBIANCES).map(([id, a]) => {
      const l = el('label', 'jh-style'), r = el('input'), im = el('img'), v = el('div', 'jh-vue'), ok = niveau >= a.niveau;
      r.type = 'radio'; r.name = 'ambiance'; r.value = id; r.checked = id === active; r.disabled = !ok; im.src = window.MX_IMG(rang, choisi); im.alt = '';
      v.append(im, window.MX_DECOR(id)); l.append(r, v, el('span', '', a.nom));
      if (!ok) { l.classList.add('jh-verrou'); l.append(el('small', '', 'Au niveau ' + a.niveau)); }
      return l;
    }));
    $('profil-msg').textContent = typeof msg === 'string' ? msg : ''; $('dlg-profil').showModal();
  }
  $('btn-reglages').onclick = reglages;
  $('btn-ambiances').onclick = () => { reglages(); $('p-ambiances').scrollIntoView({block: 'center'}); };
  $('p-avatars').onchange = (e) => $('p-ambiances').querySelectorAll('img').forEach((i) => { i.src = window.MX_IMG(moi().rang, e.target.value); });
  $('save-profil').onclick = () => {
    const poids = Number($('p-poids').value.trim().replace(',', '.')), prenom = $('p-prenom').value.trim(), avatar = document.querySelector('#p-avatars input:checked').value, ambiance = document.querySelector('#p-ambiances input:checked').value;
    if (!prenom || !(poids >= 30 && poids <= 250)) { $('profil-msg').textContent = 'Il faut un prénom et un poids entre 30 et 250 kg.'; return; }
    if (connecte()) ecrire('profil', {prenom, poids, avatar, ambiance, le: Date.now()}); else demo.profil = [{prenom, poids, avatar, ambiance}];
    // un nouveau poids devient aussi la mesure du jour, pour rester le plus récent
    const jour = d3.timeFormat('%Y-%m-%d')(new Date()), l = connecte() ? lire('mesures', []) : mesuresDemo;
    if ((un('corps_last') || {}).poids_kg !== poids) window.APP.enregistrerMesure({...(l.find((m) => m.date === jour) || {date: jour}), poids});
    $('dlg-profil').close(); charger(); partager();
    // un rang qui change avec le poids saisi n'est pas une victoire : pas d'animation
    if (connecte() && (enMemoire || lire('sets', null)) && un('titre')) { ecrire('rangVu', un('titre').rang); vuA(); }
    bientot();
  };
  $('btn-sync').onclick = () => { $('dlg-profil').close(); synchro(true); };
  const vider = () => { clearTimeout(attente); enMemoire = null; inconnu = false; ['session', 'sets', 'profil', 'mesures', 'muscles', 'classement', 'rangVu', 'suivi', 'quetes', 'vusLe', 'compte'].forEach(effacer); $('dlg-profil').close(); charger(); };
  $('btn-off').onclick = async () => {
    const code = await sauver();
    if (code !== 200) { $('profil-msg').textContent = code === 409 ? 'Reconnecte d\'abord Hevy : sans ça, ton profil ne peut pas être sauvegardé.' : 'Ton profil n\'a pas pu être sauvegardé. Rien n\'est effacé : réessaie dans un instant.'; return; }
    vider(); dire('Appareil déconnecté. Ton profil t\'attend à ta prochaine connexion.');
  };
  let sur = false;
  $('btn-effacer').onclick = async () => {
    if (!sur) { sur = true; $('btn-effacer').textContent = 'Appuie encore pour tout effacer'; setTimeout(() => { sur = false; $('btn-effacer').textContent = 'Effacer toutes mes données'; }, 5000); return; }
    clearTimeout(attente);
    try { await serveur({action: 'classement_quitter', session: lire('session', null)}); }
    catch (e) { if (e.code !== 401) { $('profil-msg').textContent = 'Tes données n\'ont pas pu être retirées du serveur. Rien n\'est effacé : réessaie dans un instant.'; return; } }
    vider();
    dire('Données effacées. Pour couper aussi l\'accès : Hevy, réglages, « Apps and AI plugins ».');
  };
  document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => b.closest('dialog').close(); });

  // ---- Moi, en quelques chiffres
  function moi() {
    const p = un('profil') || {}, h = un('hero') || {niveau: 1}, t = un('titre') || {rang: 0, titre: 'Non classé'}, st = un('streak') || {semaines: 0};
    const lundi = d3.timeFormat('%Y-%m-%d')(d3.timeMonday.floor(new Date()));
    const n = dash.data('sessions').data.filter((s) => s.date >= lundi).length, rec = dash.data('records').data, recS = rec.filter((r) => r.date >= lundi).length;
    const trois = dash.data('levels').data.filter((l) => ['Squat', 'Développé couché', 'Soulevé de terre'].includes(l.exercice));
    return {nom: p.prenom || 'Héros', avatar: p.avatar, ambiance: window.MX_AMBIANCE(p.ambiance, h.niveau), niveau: h.niveau, rang: t.rang, titre: t.titre, serie: st.semaines, xp: n * 100 + recS * 50 + (n >= window.MX_WEEK_GOAL ? 150 : 0), force: Math.round(d3.mean(trois, (l) => l.part_pct) || 0), record: rec[rec.length - 1]};
  }

  // ---- Classement : une carte par mouvement
  const TOTAL = ['squat', 'couche', 'terre'];
  const CARTES = [
    ['total', 'Total', 'Back squat + bench press + deadlift.'],
    ['squat', 'Back squat'], ['couche', 'Bench press'], ['terre', 'Deadlift'], ['militaire', 'Shoulder press'],
    ['pull', 'Pull up', 'Reps au poids du corps, lest converti.']
  ];
  const NOMS = Object.fromEntries(CARTES);
  function classement() {
    // Démo : adversaires inventés. Connecté : tous ceux qui ont connecté leur Hevy.
    const total = (j) => ({...j, rang: window.MX_AVATARS[j.rang] ? j.rang : 0, total: TOTAL.some((k) => j[k] == null) ? null : j.squat + j.couche + j.terre});
    const autres = window.APP.autres();
    const tous = [{...moi(), ...un('maxis'), moi: true}, ...autres.map(total)];
    $('classement-demo').hidden = connecte(); $('classement-seul').hidden = !connecte() || autres.length > 0;
    $('classement-cartes').replaceChildren(...CARTES.map(([cle, titre, aide]) => {
      const l = [...tous].sort((a, b) => (b[cle] ?? -1) - (a[cle] ?? -1)), max = Math.max(1, l[0][cle] || 0);
      const score = (v) => String(v).replace('.', ',') + (cle === 'pull' ? (v > 1 ? ' reps' : ' rep') : ' kg');
      const carte = el('section', 'sm-card d-' + (cle === 'total' ? 'total' : window.MX_LIEU(titre))), haut = el('div', 'd-haut');
      if (cle === 'total') haut.append(...TOTAL.map((k) => el('i', 'd-' + window.MX_LIEU(NOMS[k]))));
      haut.append(el('h3', 'sm-h2', titre), el('p', 'sm-note', aide || '1RM estimé sur 12 mois.')); carte.append(haut);
      carte.append(...l.map((j) => {
        const v = j[cle], box = el('div', 'jh-rang' + (j.moi ? ' moi' : '')), im = el('img'), c = el('div'), li = el('div', 'l'), m = el('div', 'sm-meter'), b = el('span');
        im.src = window.MX_IMG(j.rang, j.avatar); im.alt = window.MX_AVATARS[j.rang].titre;
        li.append(el('b', '', j.nom), el('b', '', v == null ? '—' : score(v)));
        b.style.width = (v || 0) / max * 100 + '%'; b.style.background = j.moi ? '#f2b600' : '#9a9a8c'; m.appendChild(b);
        c.append(li, m);
        const manque = (cle === 'total' ? TOTAL : [cle]).filter((k) => j[k] == null);
        if (manque.length) c.append(el('div', 'sm-note', cle === 'total' ? 'Il manque : ' + manque.map((k) => NOMS[k].toLowerCase()).join(', ') : cle === 'pull' ? 'Pas de traction sur 12 mois' : 'Pas de série de 12 reps ou moins sur 12 mois'));
        box.append(el('div', 'pos', v == null ? '—' : l.findIndex((x) => x[cle] === v) + 1), im, c); return box;
      }));
      return carte;
    }));
  }

  // ---- Passage de rang
  async function transformer(de, vers, partage) {
    const d = $('dlg-rang'), style = moi().avatar, avant = $('rang-avant'), apres = $('rang-apres');
    avant.src = window.MX_IMG(de, style); apres.src = window.MX_IMG(vers, style); apres.alt = 'Ton avatar, ' + window.MX_AVATARS[vers].titre;
    await Promise.all([avant, apres].map((i) => i.decode().catch(() => {})));
    if (d.open) return;
    $('t-rang').textContent = window.MX_AVATARS[vers].titre; $('rang-partager').hidden = !partage;
    $('rang-eclats').replaceChildren(...Array.from({length: 18}, (_, i) => {
      const s = el('i'), a = i / 18 * Math.PI * 2, r = 130 + (i * 53) % 90;
      s.style.setProperty('--x', Math.round(Math.cos(a) * r) + 'px'); s.style.setProperty('--y', Math.round(Math.sin(a) * r) + 'px'); return s;
    }));
    d.showModal();
  }
  function feter() {
    const t = un('titre');
    if (!connecte() || !t) return;
    const ouvert = document.querySelector('dialog[open]');
    if (ouvert) { ouvert.addEventListener('close', () => setTimeout(feter), {once: true}); return; }
    const vu = lire('rangVu', null);
    if (vu == null || t.rang > vu) { ecrire('rangVu', t.rang); vuA(); bientot(); }
    if (vu != null && t.rang > vu) transformer(vu, t.rang, true);
  }
  window.APP.transformer = (rang) => transformer(rang - 1, rang, false);
  $('rang-partager').onclick = () => {
    $('dlg-rang').close(); document.querySelector('[data-tab="heros"]').click();
    if ($('carte').hidden) $('btn-carte').click();
    $('btn-carte').scrollIntoView({block: 'start'});
  };

  const membre = () => { const m = moi(), x = un('maxis'); return {prenom: m.nom, avatar: m.avatar || 'classique', rang: m.rang, squat: x.squat, couche: x.couche, terre: x.terre, militaire: x.militaire, pull: x.pull, places: window.MX_PLACES()}; };
  async function partager() {
    if (!connecte()) return;
    // sans séances sur l'appareil, on lit le classement sans écraser les scores déjà partagés
    // sans poids non plus : un appareil neuf remplacerait mon rang par zéro
    const pret = (enMemoire || lire('sets', null)) && (dernier || (lire('profil', null) || {}).poids);
    try {
      ecrire('classement', (await serveur({action: 'classement_partager', session: lire('session', null), membre: pret ? membre() : null})).membres);
      $('classement-msg').textContent = ''; classement(); dash.draw('quetes');
    } catch (e) {
      $('classement-msg').textContent = e.code === 409 ? 'Hevy n\'a pas reconnu ton compte. Touche « Reconnecter mon Hevy » en haut de la page pour entrer dans le classement.' : 'Le classement n\'a pas pu être mis à jour. Il le sera à ta prochaine ouverture.';
    }
  }

  // ---- Carte à partager
  function decor(g, id, W) {
    g.save();
    if (id === 'orage') {
      g.beginPath(); window.MX_ECLAIR.split(' ').forEach((p, i) => { const [x, y] = p.split(',').map((v) => v / 100 * W); if (i) g.lineTo(x, y); else g.moveTo(x, y); });
      g.strokeStyle = '#eef4ff'; g.lineWidth = 9; g.lineJoin = 'round'; g.shadowColor = '#8fb4ff'; g.shadowBlur = 40; g.stroke();
    }
    for (const k of window.MX_GRAINS(id)) {
      const x = k.x / 100 * W, y = k.y / 100 * W, t = k.taille * 2.6; // l'avatar fait environ 400 px à l'écran
      g.fillStyle = g.shadowColor = k.couleur; g.shadowBlur = 18; g.globalAlpha = id === 'orage' ? 0.55 : 0.9; g.beginPath();
      if (id === 'neons' || id === 'orage') g.rect(x, y, t, W * 0.12);
      else if (id === 'or') { g.moveTo(x, y - t / 1.4); g.lineTo(x + t / 1.4, y); g.lineTo(x, y + t / 1.4); g.lineTo(x - t / 1.4, y); }
      else g.arc(x, y, t / 2, 0, 7);
      g.fill();
    }
    g.restore();
  }
  async function carte() {
    const m = moi(), W = 1080, H = 1350, c = el('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), im = new Image(); im.src = window.MX_IMG(m.rang, m.avatar); await im.decode();
    await Promise.all(['900 90px Archivo', '600 30px Archivo'].map((f) => document.fonts.load(f))).catch(() => {});
    const texte = (t, x, y, taille, col, gras, maxi) => {
      let k = taille; const police = () => { g.font = (gras ? '900 ' : '600 ') + k + 'px Archivo, "Segoe UI", system-ui, sans-serif'; }; police();
      while (maxi && g.measureText(t).width > maxi && k > 20) { k--; police(); }
      g.fillStyle = col; g.fillText(t, x, y);
    };
    // le décor de la prochaine séance, et le héros en médaillon comme sur les cartes des quêtes
    const lieu = $('accueil').dataset.lieu, NUIT = {foret: '8 26 22', desert: '38 24 20', cimetiere: '20 14 42', temple: '16 34 70', lave: '24 14 24'}[lieu], JAUNE = '#f2b600', CLAIR = '#e4e4d9';
    const fond = new Image(); fond.src = 'img/quetes/' + lieu + '-region-allume.webp?v=3'; await fond.decode();
    g.fillStyle = 'rgb(' + NUIT + ')'; g.fillRect(0, 0, W, H); g.drawImage(fond, 0, 0, W, 1020);
    const nuit = g.createLinearGradient(0, 380, 0, 900); nuit.addColorStop(0, 'rgb(' + NUIT + ' / 0)'); nuit.addColorStop(1, 'rgb(' + NUIT + ')'); g.fillStyle = nuit; g.fillRect(0, 380, W, 660);
    const rond = (r, col) => { g.beginPath(); g.arc(W / 2, 450, r, 0, 7); if (col) { g.fillStyle = col; g.fill(); } };
    rond(336, '#17181c'); rond(322, JAUNE); g.save(); rond(306); g.clip(); g.translate(W / 2 - 340, 144); g.drawImage(im, 0, 0, 680, 680); g.scale(680 / W, 680 / W); decor(g, m.ambiance, W); g.restore();
    texte(m.nom, 60, 930, 130, '#ffffff', true, 960); texte(m.titre + ', niveau ' + m.niveau, 64, 994, 46, JAUNE, false, 950);
    [['XP cette semaine', '+' + m.xp], ['Semaines d\'affilée', String(m.serie)], ['Force', m.force + ' %']].forEach(([a, b], i) => { const x = 60 + i * 335; texte(b, x, 1130, 76, '#ffffff', true, 290); texte(a, x, 1174, 29, CLAIR, false, 290); });
    if (m.record) texte('Dernier record : ' + (window.MX_COURT[m.record.exercice] || m.record.exercice) + ', ' + String(m.record.charge_kg).replace('.', ',') + ' kg × ' + m.record.reps, 60, 1290, 32, CLAIR, false, 740);
    g.textAlign = 'right'; texte('Iron Quest' + (connecte() ? '' : ' (démo)'), 1020, 1290, 28, CLAIR); g.textAlign = 'left';
    return c;
  }
  $('btn-carte').onclick = async () => {
    const box = $('carte');
    if (!box.hidden) { box.hidden = true; return; }
    try {
      const c = await carte(), im = el('img'); im.src = c.toDataURL('image/png'); im.alt = 'Ta carte à partager';
      const blob = await new Promise((r) => c.toBlob(r, 'image/png')), f = new File([blob], 'ma-carte.png', {type: 'image/png'});
      let peut = false; try { peut = Boolean(navigator.canShare && navigator.canShare({files: [f]})); } catch (e) { /* non pris en charge */ }
      box.replaceChildren(im);
      if (peut) { const b = el('button', 'sm-btn', 'Envoyer'); b.type = 'button'; b.onclick = () => navigator.share({files: [f]}).catch(() => {}); box.appendChild(b); }
      box.appendChild(el('p', 'muted', 'Tu peux aussi garder l\'appui sur l\'image pour l\'enregistrer ou la copier.'));
    } catch (e) { box.replaceChildren(el('p', '', 'La carte n\'a pas pu être créée. Recharge la page et réessaie.')); }
    box.hidden = false;
  };

  apprendre(lire('muscles', {}));
  charger();
  ['groupe', 'invitation'].forEach(effacer); // anciens groupes privés
  revenirDeHevy().then(synchro);
  $('dlg-profil').addEventListener('close', () => { if (connecte() && !lire('sets', null)) synchro(); });
})();
