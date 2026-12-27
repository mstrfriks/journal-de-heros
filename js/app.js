// Connexion à Hevy, réglages, carte à partager, classement et groupe privé.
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
  function charger() {
    const ok = connecte();
    $('demo-tag').hidden = ok; $('btn-connect').hidden = ok; $('btn-sync').hidden = !ok; $('btn-off').hidden = !ok;
    dash.source(ok
      ? {sets: enMemoire || lire('sets', []), profil: lire('profil', null) ? [lire('profil', null)] : [], mesures: lire('mesures', [])}
      : {sets: demo.sets, profil: demo.profil, mesures: mesuresDemo});
    classement();
  }
  window.APP = {enregistrerMesure(doc) {
    const l = (connecte() ? lire('mesures', []) : mesuresDemo).filter((m) => m.date !== doc.date).concat(doc);
    if (!connecte()) mesuresDemo = l; else if (!ecrire('mesures', l)) throw new Error('stockage indisponible');
    dash.source({mesures: l});
  }};

  // ---- Hevy
  const GROUPES = {chest: 'Pectoraux', shoulders: 'Épaules', lats: 'Dos', upper_back: 'Dos', lower_back: 'Dos', traps: 'Dos', biceps: 'Bras', triceps: 'Bras', forearms: 'Bras', abdominals: 'Abdos', quadriceps: 'Quadriceps', abductors: 'Quadriceps', adductors: 'Quadriceps', hamstrings: 'Ischios & fessiers', glutes: 'Ischios & fessiers', calves: 'Mollets'};
  const apprendre = (g) => { for (const id in g) if (!window.MX_MUSCLE_OF[id]) window.MX_MUSCLE_OF[id] = g[id]; };
  const dire = (t) => { $('sync-msg').textContent = t; };
  async function serveur(corps) {
    const r = await fetch(conf.serveur, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(corps)});
    const j = await r.json().catch(() => ({}));
    if (j.session) ecrire('session', j.session); // le jeton Hevy ne sert qu'une fois : on garde tout de suite le nouveau
    if (!r.ok) { const e = new Error(j.erreur || 'Erreur ' + r.status); e.code = r.status; throw e; }
    return j;
  }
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
    enCours = true; dire('Lecture de tes séances…');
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
      dire(n + (n > 1 ? ' séances à jour' : ' séance à jour'));
    } catch (e) {
      if (e.code === 401) { enMemoire = null; ['session', 'sets', 'suivi'].forEach(effacer); charger(); dire('Connexion à Hevy terminée. Reconnecte-toi pour actualiser.'); }
      else if (e.code === 429) dire('Hevy limite les demandes. Réessaie dans 5 minutes.');
      else dire('Lecture impossible pour le moment. Tes dernières données restent affichées.');
    }
    enCours = false;
    await partager();
  }
  const retour = () => location.origin + location.pathname;
  $('btn-connect').onclick = () => { $('connect-msg').textContent = pret ? '' : 'La connexion s\'activera une fois l\'app déclarée chez Hevy. En attendant, tu es en mode démo.'; $('go-connect').disabled = !pret; $('connect-invite').hidden = !lire('invitation', null); $('dlg-connect').showModal(); };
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
      if (!lire('profil', null)) ecrire('profil', {prenom: String(j.pseudo || '').slice(0, 14), poids: null});
      charger(); reglages('Vérifie ton prénom et ajoute ton poids pour voir ton rang.');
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
    if (connecte()) ecrire('profil', {prenom, poids, avatar, ambiance}); else demo.profil = [{prenom, poids, avatar, ambiance}];
    // un nouveau poids devient aussi la mesure du jour, pour rester le plus récent
    const jour = d3.timeFormat('%Y-%m-%d')(new Date()), l = connecte() ? lire('mesures', []) : mesuresDemo;
    if ((un('corps_last') || {}).poids_kg !== poids) window.APP.enregistrerMesure({...(l.find((m) => m.date === jour) || {date: jour}), poids});
    $('dlg-profil').close(); charger(); partager();
    // un rang qui change avec le poids saisi n'est pas une victoire : pas d'animation
    if (connecte() && (enMemoire || lire('sets', null)) && un('titre')) ecrire('rangVu', un('titre').rang);
  };
  $('btn-sync').onclick = () => { $('dlg-profil').close(); synchro(true); };
  let sur = false;
  $('btn-off').onclick = async () => {
    if (!sur) { sur = true; $('btn-off').textContent = 'Appuie encore pour tout effacer'; setTimeout(() => { sur = false; $('btn-off').textContent = 'Déconnecter et effacer mes données'; }, 5000); return; }
    if (lire('groupe', null)) {
      try { await serveur({action: 'groupe_quitter', jeton: lire('groupe', null).jeton}); }
      catch (e) { $('profil-msg').textContent = 'Tes scores n\'ont pas pu être retirés du groupe. Rien n\'est effacé : réessaie dans un instant.'; return; }
    }
    enMemoire = null; ['session', 'sets', 'profil', 'mesures', 'muscles', 'groupe', 'invitation', 'rangVu', 'suivi'].forEach(effacer); $('dlg-profil').close(); charger();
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
    // Démo : adversaires inventés. Connecté : seulement les vrais membres du groupe.
    const total = (j) => ({...j, rang: window.MX_AVATARS[j.rang] ? j.rang : 0, total: TOTAL.some((k) => j[k] == null) ? null : j.squat + j.couche + j.terre});
    const g = connecte() ? lire('groupe', null) : null, autres = !connecte() ? window.RIVAUX : g ? g.membres.filter((j) => !j.moi) : [];
    const tous = [{...moi(), ...un('maxis'), moi: true}, ...autres.map(total)];
    $('groupe-demo').hidden = connecte(); $('groupe-seul').hidden = !connecte() || Boolean(g); $('groupe-actif').hidden = !g;
    if (g) { $('groupe-nom').textContent = g.nom; $('groupe-nb').textContent = g.membres.length + (g.membres.length > 1 ? ' membres' : ' membre'); }
    $('classement-cartes').replaceChildren(...CARTES.map(([cle, titre, aide]) => {
      const l = [...tous].sort((a, b) => (b[cle] ?? -1) - (a[cle] ?? -1)), max = Math.max(1, l[0][cle] || 0);
      const score = (v) => String(v).replace('.', ',') + (cle === 'pull' ? (v > 1 ? ' reps' : ' rep') : ' kg');
      const carte = el('section', 'sm-card'); carte.append(el('h3', 'sm-h2', titre));
      carte.append(el('p', 'sm-note', aide || '1RM estimé sur 12 mois.'));
      carte.append(...l.map((j) => {
        const v = j[cle], box = el('div', 'jh-rang' + (j.moi ? ' moi' : '')), im = el('img'), c = el('div'), li = el('div', 'l'), m = el('div', 'sm-meter'), b = el('span');
        im.src = window.MX_IMG(j.rang, j.avatar); im.alt = window.MX_AVATARS[j.rang].titre;
        li.append(el('b', '', j.nom), el('b', '', v == null ? '—' : score(v)));
        b.style.width = (v || 0) / max * 100 + '%'; b.style.background = j.moi ? '#f8b133' : '#ab7bf5'; m.appendChild(b);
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
    ecrire('rangVu', vu == null ? t.rang : Math.max(vu, t.rang));
    if (vu != null && t.rang > vu) transformer(vu, t.rang, true);
  }
  window.APP.transformer = (rang) => transformer(rang - 1, rang, false);
  $('rang-partager').onclick = () => {
    $('dlg-rang').close(); document.querySelector('[data-tab="heros"]').click();
    if ($('carte').hidden) $('btn-carte').click();
    $('btn-carte').scrollIntoView({block: 'start'});
  };

  // ---- Groupe privé
  const garder = (g, plus) => { const n = {...lire('groupe', {}), ...plus, nom: g.nom, membres: g.membres}; if (!ecrire('groupe', n)) throw new Error('stockage indisponible'); classement(); };
  const membre = () => { const m = moi(), x = un('maxis'); return {prenom: m.nom, avatar: m.avatar || 'classique', rang: m.rang, squat: x.squat, couche: x.couche, terre: x.terre, militaire: x.militaire, pull: x.pull}; };
  async function partager() {
    const g = lire('groupe', null);
    if (!g || !connecte()) return;
    // sans séances sur l'appareil, on lit le groupe sans écraser les scores déjà partagés
    const pret = enMemoire || lire('sets', null);
    try { garder((await serveur({action: 'groupe_actualiser', session: lire('session', null), jeton: g.jeton, membre: pret ? membre() : null})).groupe); }
    catch (e) { if (e.code === 404) { effacer('groupe'); classement(); $('groupe-msg').textContent = 'Tu ne fais plus partie de ce groupe.'; } }
  }
  const lien = () => retour() + '#rejoindre=' + lire('groupe', {}).invitation;
  let action = null;
  function ouvrirGroupe(titre, bouton, nomVisible, fn) {
    $('t-groupe').textContent = titre; $('groupe-ok').textContent = bouton; $('groupe-champ').hidden = !nomVisible; $('groupe-erreur').textContent = '';
    action = fn; if (!$('dlg-groupe').open) $('dlg-groupe').showModal();
  }
  $('groupe-ok').onclick = async () => {
    $('groupe-ok').disabled = true; $('groupe-erreur').textContent = '';
    try { await action(); $('dlg-groupe').close(); $('groupe-msg').textContent = ''; document.querySelector('[data-tab="classement"]').click(); }
    catch (e) { $('groupe-erreur').textContent = {401: 'Ta connexion à Hevy a expiré. Reconnecte-toi.', 404: 'Ce lien d\'invitation n\'est plus valable.', 409: 'Ce groupe est complet (20 membres).'}[e.code] || e.message || 'Réessaie dans un instant.'; }
    $('groupe-ok').disabled = false;
  };
  $('btn-groupe').onclick = () => ouvrirGroupe('Créer un groupe', 'Créer et partager mes scores', true, async () => {
    const nom = $('g-nom').value.trim(); if (!nom) throw new Error('Donne un nom au groupe.');
    const r = await serveur({action: 'groupe_creer', session: lire('session', null), nom, membre: membre()});
    garder(r.groupe, {jeton: r.jeton, invitation: r.invitation});
  });
  async function inviter() {
    const invitation = lire('invitation', null);
    if (!invitation) return;
    if (!connecte()) { $('btn-connect').click(); return; }
    if ($('dlg-profil').open) return; // la suite vient à la fermeture des réglages
    const g = lire('groupe', null); effacer('invitation');
    if (g) { if (g.invitation !== invitation) $('groupe-msg').textContent = 'Tu es déjà dans un groupe. Quitte-le avant d\'en rejoindre un autre.'; document.querySelector('[data-tab="classement"]').click(); return; }
    try {
      const a = (await serveur({action: 'groupe_apercu', session: lire('session', null), invitation})).groupe;
      ouvrirGroupe('Rejoindre « ' + a.nom + ' »', 'Rejoindre et partager mes scores', false, async () => {
        const r = await serveur({action: 'groupe_rejoindre', session: lire('session', null), invitation, membre: membre()});
        garder(r.groupe, {jeton: r.jeton, invitation});
      });
    } catch (e) { dire(e.code === 404 ? 'Ce lien d\'invitation n\'est plus valable.' : 'Invitation illisible pour le moment. Rouvre le lien dans un instant.'); }
  }
  $('btn-inviter').onclick = async () => {
    const url = lien();
    if (navigator.share) { try { await navigator.share({title: 'Iron Quest', text: 'Rejoins mon groupe sur Iron Quest', url}); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); $('groupe-msg').textContent = 'Lien copié. Envoie-le seulement aux personnes de ton choix.'; }
    catch (e) { $('groupe-msg').textContent = url; }
  };
  let partir = false;
  $('btn-quitter').onclick = async () => {
    const b = $('btn-quitter');
    if (!partir) { partir = true; b.textContent = 'Appuie encore pour quitter'; setTimeout(() => { partir = false; b.textContent = 'Quitter le groupe'; }, 5000); return; }
    try { await serveur({action: 'groupe_quitter', jeton: lire('groupe', {}).jeton}); effacer('groupe'); classement(); $('groupe-msg').textContent = 'Tu as quitté le groupe. Tes scores y sont effacés.'; }
    catch (e) { $('groupe-msg').textContent = 'Impossible de quitter pour le moment. Réessaie dans un instant.'; }
  };
  function lireInvitation() {
    const m = /^#rejoindre=([\w-]{32})$/.exec(location.hash);
    if (!m) return false;
    history.replaceState(null, '', location.pathname + location.search); ecrire('invitation', m[1]); return true;
  }
  window.addEventListener('hashchange', () => { if (lireInvitation()) inviter(); });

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
    const police = (t, gras) => { g.font = (gras ? 'italic 800 ' : '600 ') + t + 'px Inter, "Segoe UI", system-ui, sans-serif'; };
    const texte = (t, x, y, taille, col, gras, maxi) => { let k = taille; police(k, gras); while (maxi && g.measureText(t).width > maxi && k > 20) police(--k, gras); g.fillStyle = col; g.fillText(t, x, y); };
    g.fillStyle = '#0c0e28'; g.fillRect(0, 0, W, H); g.drawImage(im, 0, 0, W, W); decor(g, m.ambiance, W);
    let d = g.createLinearGradient(0, 480, 0, 1000); d.addColorStop(0, 'rgba(20,18,64,0)'); d.addColorStop(1, '#1b1a4c'); g.fillStyle = d; g.fillRect(0, 480, W, 520);
    g.fillStyle = '#1b1a4c'; g.fillRect(0, 1000, W, 350);
    texte(m.nom.toUpperCase(), 60, 890, 130, '#fff7e6', true, 680);
    police(46, true); const tw = g.measureText(m.titre.toUpperCase()).width;
    g.fillStyle = '#f8b133'; g.beginPath(); g.moveTo(76, 920); g.lineTo(60 + tw + 60, 920); g.lineTo(44 + tw + 60, 990); g.lineTo(60, 990); g.fill();
    texte(m.titre.toUpperCase(), 88, 971, 46, '#1a1030', true);
    d = g.createLinearGradient(800, 740, 1000, 980); d.addColorStop(0, '#ffe08a'); d.addColorStop(1, '#f79f1f'); g.fillStyle = d;
    g.beginPath(); [[910, 740], [1020, 802], [1020, 928], [910, 990], [800, 928], [800, 802]].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill();
    g.textAlign = 'center'; texte('Niveau', 910, 825, 32, '#1a1030'); texte(String(m.niveau), 910, 930, 104, '#1a1030', true, 180);
    [['Cette semaine', '+' + m.xp + ' XP'], ['Série', m.serie + ' sem.'], ['Force', m.force + ' %']].forEach(([a, b], i) => { const x = 60 + i * 330; g.fillStyle = '#0f1130'; g.beginPath(); g.roundRect(x, 1040, 300, 140, 22); g.fill(); texte(a, x + 150, 1088, 28, '#b9b4d3'); texte(b, x + 150, 1150, 52, '#f8b133', true, 270); });
    g.textAlign = 'left';
    if (m.record) texte('Dernier record : ' + m.record.exercice + ', ' + String(m.record.charge_kg).replace('.', ',') + ' kg × ' + m.record.reps, 60, 1246, 36, '#fff7e6', false, 960);
    if (m.ambiance !== 'classique') { g.strokeStyle = window.MX_AMBIANCES[m.ambiance].couleurs[0]; g.lineWidth = 14; g.strokeRect(7, 7, W - 14, H - 14); }
    texte('Iron Quest' + (connecte() ? '' : ' · démo'), 60, 1305, 28, '#b9b4d3');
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
  const invite = lireInvitation();
  revenirDeHevy().then(() => { if (invite || connecte()) inviter(); return synchro(); });
  $('dlg-profil').addEventListener('close', () => { if (connecte() && !lire('sets', null)) synchro(); if (connecte()) inviter(); });
})();
