// Tous les calculs : séances, records, XP, rangs de force, quêtes, trophées.
(() => {
window.MXC = ['#f2b600', '#4f93e6', '#3fae73', '#e2474e'];
const CHEST_IDS = ['79D0BB3A', '3601968B', '50DFDFAB', '07B38369', '756EE329', 'D53F2886', '51A0EDAA', '6FCD7755', '29472BE1', '12017185', '78683336', '651F844C', '293483AD', '6B4C797E'];
const MUSCLE_OF = {};
CHEST_IDS.forEach((id) => { MUSCLE_OF[id] = 'Pectoraux'; });
['878CD1D0', '9237BAD1', '7B8D84E8', '542F3CD5', '422B08F1', 'BE640BA0'].forEach((id) => { MUSCLE_OF[id] = 'Épaules'; });
['55E6546F', 'F1D60854', '0393F233', '6A6C31A5', 'D2387AB1', '1B2B1E7C', '729237D1', '1DF4A847', '473CF5B8', '9F9C164B', '091737FA', 'AA1EB7D8'].forEach((id) => { MUSCLE_OF[id] = 'Dos'; });
['37FCC2BB', '36E8F14E', '94B7239B', '93A552C6', '8347DFD1', '28BB4A95', '10347BAC'].forEach((id) => { MUSCLE_OF[id] = 'Bras'; });
['EB43ADD4', 'C6C9B8A0'].forEach((id) => { MUSCLE_OF[id] = 'Abdos'; });
['D04AC939', '75A4F6C4', 'C7973E0E', '32HKJ34K'].forEach((id) => { MUSCLE_OF[id] = 'Quadriceps'; });
['2B4B7310', 'C6272009', 'B8127AD1', '11A123F3'].forEach((id) => { MUSCLE_OF[id] = 'Ischios & fessiers'; });
['062AB91A'].forEach((id) => { MUSCLE_OF[id] = 'Mollets'; });
const LIFTS = {
  'D04AC939': 'Squat',
  '79D0BB3A': 'Développé couché',
  'C6272009': 'Soulevé de terre',
  '2B4B7310': 'Soulevé de terre roumain',
  '7B8D84E8': 'Développé militaire',
  '878CD1D0': 'Développé épaules haltères',
  '55E6546F': 'Rowing barre',
  '542F3CD5': 'Push press',
  '3601968B': 'Développé couché haltères',
  '07B38369': 'Développé incliné haltères'
};
const NAMES_FR = Object.assign({}, LIFTS, {
  '3601968B': 'Développé couché haltères',
  '1B2B1E7C': 'Tractions',
  '878CD1D0': 'Développé épaules haltères',
  '6FCD7755': 'Dips',
  'EB43ADD4': 'Crunch à la machine',
  '55E6546F': 'Rowing barre',
  '78683336': 'Écarté à la machine',
  '651F844C': 'Écarté à la poulie'
});
window.MX_PATTERNS = [
  ['pousser', 'Pousser', ['Pectoraux', 'Épaules']],
  ['tirer', 'Tirer', ['Dos']],
  ['jambes', 'Jambes', ['Quadriceps', 'Ischios & fessiers', 'Mollets']],
  ['bras_abdos', 'Bras et abdos', ['Bras', 'Abdos']]
];
window.MX_MUSCLE_OF = MUSCLE_OF;
window.MX_GROUPS = ['Pectoraux', 'Épaules', 'Dos', 'Bras', 'Abdos', 'Quadriceps', 'Ischios & fessiers', 'Mollets'];
window.MX_LIFTS = LIFTS;
window.MX_NAMES_FR = NAMES_FR;
// Le lieu des quêtes qui va avec un exercice, d'après son nom français ou anglais.
window.MX_LIEU = (nom) => [[/leg |squat|presse|fente|jambe|ischio|quadri|mollet|hip |hanche|fessier|lunge|calf/i, 'foret'], [/terre|deadlift/i, 'desert'], [/militaire|épaule|latéral|shoulder|overhead|lateral/i, 'temple'], [/traction|rowing|tirage|curl|oiseau|pull|\brow\b|chin/i, 'lave']].find(([r]) => r.test(nom))?.[1] || 'cimetiere';
// Les noms montrés à l'écran. L'ordre est celui du pentagone.
window.MX_COURT = {'Squat': 'Back squat', 'Développé couché': 'Bench press', 'Développé militaire': 'Shoulder press', 'Tractions': 'Pull up', 'Soulevé de terre': 'Deadlift'};

window.MX_WEEK_GOAL = 2;
window.MX_AVATARS = [
  {titre: 'Non classé', fichier: 'novice.webp'},
  {titre: 'Débutant', fichier: 'apprenti.webp'},
  {titre: 'Novice', fichier: 'guerrier.webp'},
  {titre: 'Intermédiaire', fichier: 'champion.webp'},
  {titre: 'Avancé', fichier: 'maitre.webp'},
  {titre: 'Élite', fichier: 'titan.webp'}
];
// Styles d'avatar : un dossier avec les six mêmes noms de fichiers.
window.MX_STYLES = {classique: {nom: 'Classique', dossier: 'img/'}, viking: {nom: 'Viking', dossier: 'img/viking/'}, samurai: {nom: 'Samouraï', dossier: 'img/samurai/'}, cyber: {nom: 'Cyber', dossier: 'img/cyber/'}};
window.MX_IMG = (rang, style) => (Object.hasOwn(window.MX_STYLES, style || '') ? window.MX_STYLES[style] : window.MX_STYLES.classique).dossier + window.MX_AVATARS[rang].fichier;
// Ambiances autour de l'avatar, débloquées par le niveau d'assiduité. n : grains, d : durée d'un passage (s).
window.MX_AMBIANCES = {
  classique: {nom: 'Classique', niveau: 1, n: 0, couleurs: ['#f8b133']},
  braises: {nom: 'Braises', niveau: 5, n: 26, d: 7, taille: [3, 7], couleurs: ['#ff7a2f', '#ffb347']},
  neige: {nom: 'Tempête de neige', niveau: 10, n: 40, d: 9, taille: [3, 8], couleurs: ['#d9f1ff', '#ffffff']},
  neons: {nom: 'Pluie de néons', niveau: 15, n: 26, d: 3, taille: [2, 3], couleurs: ['#c05cff', '#2bd9ff']},
  orage: {nom: 'Orage', niveau: 20, n: 30, d: 1.4, taille: [1, 2], couleurs: ['#8fb4ff', '#c9dbff']},
  or: {nom: 'Pluie d\'or', niveau: 30, n: 30, d: 6, taille: [5, 10], couleurs: ['#ffd766', '#f79f1f']}
};
window.MX_ECLAIR = '78,0 67,19 75,21 60,43 68,45 55,66';
window.MX_AMBIANCE = (id, niveau) => (Object.hasOwn(window.MX_AMBIANCES, id || '') && niveau >= window.MX_AMBIANCES[id].niveau ? id : 'classique');
// Toujours les mêmes grains, à l'écran comme sur la carte à partager. x et y en %, avance : place dans le cycle.
window.MX_GRAINS = (id) => {
  const a = window.MX_AMBIANCES[id], suite = (i, k) => (i * k + 0.13) % 1;
  return Array.from({length: a.n}, (_, i) => ({x: suite(i, 0.618) * 100, y: suite(i, 0.414) * 92, taille: a.taille[0] + suite(i, 0.732) * (a.taille[1] - a.taille[0]), avance: suite(i, 0.283), duree: a.d * (0.7 + suite(i, 0.236) * 0.6), couleur: a.couleurs[i % 2]}));
};
window.MX_ZONES = [
  {id: 'cou', nom: 'Cou', cote: 'g', y: 55, rx: 10, aide: 'Sous la pomme d\'Adam, sans serrer.'},
  {id: 'poitrine', nom: 'Poitrine', cote: 'g', y: 104, rx: 42, aide: 'Au niveau des tétons, bras le long du corps, en expirant normalement.'},
  {id: 'taille', nom: 'Taille', cote: 'g', y: 163, rx: 32, aide: 'Au niveau du nombril, ventre relâché.'},
  {id: 'hanches', nom: 'Hanches', cote: 'g', y: 208, rx: 40, aide: 'Au plus large des fesses, pieds joints.'},
  {id: 'epaules', nom: 'Épaules', cote: 'd', y: 86, rx: 54, aide: 'Au plus large, en passant sur les deltoïdes. Plus facile à deux.'},
  {id: 'bras', nom: 'Bras', cote: 'd', y: 126, cx: 54, rx: 8, aide: 'À mi-biceps, bras relâché, toujours le même côté.'},
  {id: 'cuisse', nom: 'Cuisse', cote: 'd', y: 250, cx: 22, rx: 18, aide: 'À mi-cuisse, debout, poids réparti sur les deux jambes.'},
  {id: 'mollet', nom: 'Mollet', cote: 'd', y: 342, cx: 25, rx: 12, aide: 'Au plus large, debout, toujours le même côté.'}
];
// Repères Strength Level, hommes, 1RM en kg, poids de corps de 60 à 100 kg par pas de 5
window.MX_STANDARDS = [{"id":"D04AC939","nom":"Squat","table":[[49,71,98,129,162],[56,79,107,139,174],[62,86,116,149,185],[69,94,124,159,196],[75,101,132,168,206],[81,108,140,177,216],[87,115,148,186,226],[93,121,156,194,235],[98,128,163,203,244]]},{"id":"79D0BB3A","nom":"Développé couché","table":[[37,53,72,95,119],[42,59,79,102,128],[47,64,85,110,136],[51,70,92,117,144],[56,75,98,124,151],[60,80,104,130,158],[65,85,109,137,165],[69,90,115,143,172],[73,95,120,149,179]]},{"id":"C6272009","nom":"Soulevé de terre","table":[[61,86,117,153,191],[68,95,127,164,204],[75,103,137,175,216],[82,111,146,186,228],[89,119,155,196,239],[96,127,164,205,250],[102,134,172,215,260],[108,141,180,224,270],[114,148,188,232,279]]},{"id":"7B8D84E8","nom":"Développé militaire","table":[[21,32,45,62,79],[24,35,50,67,85],[27,39,54,72,90],[30,43,58,76,96],[33,46,62,81,101],[36,49,66,85,106],[38,53,70,90,111],[41,56,74,94,115],[44,59,77,98,120]]},{"id":"1B2B1E7C","nom":"Tractions","lest":true,"table":[[-4,11,27,45,64],[-3,12,29,48,68],[-2,13,31,50,71],[-2,14,32,52,73],[-2,14,33,54,75],[-2,15,34,56,77],[-2,15,35,57,79],[-2,15,36,58,81],[-3,15,36,59,82]]}];
// lest : le tableau donne le poids ajouté au poids du corps. On compare donc des charges totales, poids du corps compris.
const estTraction = (s) => s.exercice_id === '1B2B1E7C' || (/^(pull[ -]?ups?|tractions?)\b/i.test(s.exercice || '') && /weighted|lest/i.test(s.exercice));

dash.calc('sessions', {
  title: 'Séances',
  description: 'Une ligne par séance : date, durée, séries de travail et volume.',
  inputs: ['sets'],
  fn: (sets) => {
    const day = d3.timeFormat('%Y-%m-%d');
    const by = d3.group(sets, (s) => s.seance_id);
    const out = [];
    for (const [id, ss] of by) {
      const s0 = ss[0];
      const start = new Date(s0.debut), end = new Date(s0.fin);
      const work = ss.filter((s) => s.type !== 'warmup');
      out.push({
        seance_id: id, date: day(start), debut: s0.debut, seance: s0.seance,
        minutes: Math.max(0, Math.round((end - start) / 60000)),
        series: work.length,
        volume_kg: Math.round(d3.sum(work, (s) => (Number(s.poids_kg) || 0) * (Number(s.reps) || 0)))
      });
    }
    return out.sort((a, b) => d3.ascending(a.debut, b.debut));
  }
});

dash.calc('days', {
  title: "Jours d'entraînement",
  description: 'Une ligne par jour avec au moins une séance : nombre de séances, minutes et noms.',
  inputs: ['sessions'],
  fn: (sessions) => {
    const by = d3.group(sessions, (s) => s.date);
    return [...by].map(([date, ss]) => ({date, seances: ss.length, minutes: d3.sum(ss, (s) => s.minutes), noms: ss.map((s) => s.seance).join(' + ')}))
      .sort((a, b) => d3.ascending(a.date, b.date));
  }
});

dash.calc('weekly', {
  title: 'Séries par semaine',
  description: 'Séries de travail par type de mouvement et par semaine (lundi), sur les 12 dernières semaines.',
  inputs: ['sets'],
  fn: (sets) => {
    const day = d3.timeFormat('%Y-%m-%d');
    const thisWeek = d3.timeMonday.floor(new Date());
    const weeks = d3.timeMonday.range(d3.timeMonday.offset(thisWeek, -11), d3.timeMonday.offset(thisWeek, 1));
    const by = new Map(weeks.map((w) => [day(w), {semaine: day(w), pousser: 0, tirer: 0, jambes: 0, bras_abdos: 0, total: 0}]));
    for (const s of sets) {
      const g = window.MX_MUSCLE_OF[s.exercice_id];
      if (!g || s.type === 'warmup') continue;
      const row = by.get(day(d3.timeMonday.floor(new Date(s.debut))));
      if (!row) continue;
      const pat = window.MX_PATTERNS.find((p) => p[2].includes(g));
      row[pat[0]] += 1;
      row.total += 1;
    }
    return [...by.values()];
  }
});

dash.calc('kpis', {
  title: 'Chiffres clés',
  description: "Séances des 30 derniers jours contre les 30 d'avant, totaux de l'année de la dernière séance, séries par semaine sur 4 semaines, groupes travaillés sur 7 jours.",
  inputs: ['sessions', 'weekly', 'sets'],
  fn: (sessions, weekly, sets) => {
    if (!sessions.length) return [];
    const parse = d3.timeParse('%Y-%m-%d');
    const today = d3.timeDay.floor(new Date());
    const ago = (s) => d3.timeDay.count(parse(s.date), today);
    const s30 = sessions.filter((s) => ago(s) < 30).length;
    const s30p = sessions.filter((s) => ago(s) >= 30 && ago(s) < 60).length;
    const annee = Number(sessions[sessions.length - 1].date.slice(0, 4));
    const yr = sessions.filter((s) => Number(s.date.slice(0, 4)) === annee);
    const minutes = d3.sum(yr, (s) => s.minutes);
    const last4 = weekly.slice(-4);
    const groups = new Set();
    for (const s of sets) {
      const g = window.MX_MUSCLE_OF[s.exercice_id];
      if (!g || s.type === 'warmup' || d3.timeDay.count(d3.timeDay.floor(new Date(s.debut)), today) >= 7) continue;
      groups.add(['Quadriceps', 'Ischios & fessiers', 'Mollets'].includes(g) ? 'Jambes' : g);
    }
    return [{
      seances_30j: s30,
      seances_30j_prec: s30p,
      evol_seances_pct: s30p ? Math.round((s30 - s30p) / s30p * 100) : null,
      annee,
      seances_annee: yr.length,
      heures_annee: Math.round(minutes / 6) / 10,
      jours_depuis: ago(sessions[sessions.length - 1]),
      series_sem_4s: last4.length ? Math.round(d3.mean(last4, (w) => w.total) * 10) / 10 : 0,
      groupes_7j: groups.size
    }];
  }
});

dash.calc('muscles', {
  title: 'Séries par groupe musculaire',
  description: "Séries de travail par muscle principal sur les 28 derniers jours et les 28 jours d'avant.",
  inputs: ['sets'],
  fn: (sets) => {
    const today = d3.timeDay.floor(new Date());
    const cur = new Map(window.MX_GROUPS.map((g) => [g, 0]));
    const prev = new Map(window.MX_GROUPS.map((g) => [g, 0]));
    for (const s of sets) {
      const g = window.MX_MUSCLE_OF[s.exercice_id];
      if (!g || s.type === 'warmup') continue;
      const ago = d3.timeDay.count(d3.timeDay.floor(new Date(s.debut)), today);
      if (ago < 28) cur.set(g, cur.get(g) + 1);
      else if (ago < 56) prev.set(g, prev.get(g) + 1);
    }
    return window.MX_GROUPS.map((groupe) => ({
      groupe,
      series_28j: cur.get(groupe),
      series_28j_prec: prev.get(groupe),
      evolution_pct: prev.get(groupe) ? Math.round((cur.get(groupe) - prev.get(groupe)) / prev.get(groupe) * 100) : null
    }));
  }
});

dash.calc('lifts', {
  title: 'Progression par exercice',
  description: "Pour chaque séance et exercice principal, la série au meilleur 1RM estimé (charge × (1 + reps/30)).",
  inputs: ['sets'],
  fn: (sets) => {
    const day = d3.timeFormat('%Y-%m-%d');
    const best = new Map();
    for (const s of sets) {
      const name = window.MX_LIFTS[s.exercice_id];
      const w = Number(s.poids_kg), r = Number(s.reps);
      if (!name || s.type === 'warmup' || !(w > 0) || !(r > 0)) continue;
      const e1rm = r === 1 ? w : w * (1 + r / 30);
      const k = s.seance_id + '|' + name;
      const c = best.get(k);
      if (!c || e1rm > c.e1rm_kg) best.set(k, {date: day(new Date(s.debut)), exercice: name, charge_kg: w, reps: r, e1rm_kg: Math.round(e1rm * 10) / 10});
    }
    return [...best.values()].sort((a, b) => d3.ascending(a.date, b.date));
  }
});

dash.calc('lift_delta', {
  title: "Évolution de la force sur l'année",
  description: "Par exercice, 1RM estimé à la première et à la dernière séance de l'année en cours.",
  inputs: ['lifts'],
  fn: (lifts) => {
    if (!lifts.length) return [];
    const year = lifts[lifts.length - 1].date.slice(0, 4);
    const out = [];
    for (const name of Object.values(window.MX_LIFTS)) {
      const rows = lifts.filter((r) => r.exercice === name && r.date.slice(0, 4) === year);
      if (!rows.length) continue;
      const a = rows[0], b = rows[rows.length - 1];
      out.push({
        exercice: name,
        seances: rows.length,
        debut_kg: a.e1rm_kg,
        actuel_kg: b.e1rm_kg,
        evolution_pct: rows.length > 1 ? Math.round((b.e1rm_kg - a.e1rm_kg) / a.e1rm_kg * 100) : null
      });
    }
    return out;
  }
});

dash.calc('corps_last', {
  title: 'Dernier poids',
  description: 'Le dernier poids saisi avec les mesures, sinon celui du profil.',
  inputs: ['mesures', 'profil'],
  fn: (mesures, profil) => {
    const m = mesures.filter((x) => Number(x.poids) > 0).sort((a, b) => d3.ascending(a.date, b.date)).pop();
    const kg = m ? Number(m.poids) : profil.length ? Number(profil[0].poids) : 0;
    return kg > 0 ? [{poids_kg: kg}] : [];
  }
});

dash.calc('records', {
  title: 'Records battus',
  description: "Une ligne par exercice et par séance où le 1RM estimé dépasse toutes les séances d'avant. La première séance d'un exercice ne compte pas.",
  inputs: ['sets'],
  fn: (sets) => {
    const day = d3.timeFormat('%Y-%m-%d'), best = new Map(), top = new Map(), out = [];
    for (const s of sets) {
      const w = Number(s.poids_kg), r = Number(s.reps);
      if (s.type === 'warmup' || !(w > 0) || !(r > 0)) continue;
      const e = r === 1 ? w : w * (1 + r / 30), k = s.seance_id + '|' + s.exercice_id, c = best.get(k);
      if (!c || e > c.e) best.set(k, {e, w, r, id: s.exercice_id, titre: s.exercice, debut: s.debut});
    }
    for (const x of [...best.values()].sort((a, b) => d3.ascending(a.debut, b.debut))) {
      const t = top.get(x.id);
      if (t != null && x.e > t + 1e-9) out.push({date: day(new Date(x.debut)), exercice: window.MX_NAMES_FR[x.id] || x.titre, charge_kg: x.w, reps: x.r});
      top.set(x.id, Math.max(t || 0, x.e));
    }
    return out;
  }
});

dash.calc('hero', {
  title: 'Niveau et XP',
  description: '100 XP par séance, 50 par record, 150 par semaine validée. Passer du niveau n au suivant demande 100 × (n + 1) XP.',
  inputs: ['sessions', 'records', 'weeks'],
  fn: (sessions, records, weeks) => {
    const semaines = weeks.filter((w) => w.seances >= window.MX_WEEK_GOAL).length;
    const xp = sessions.length * 100 + records.length * 50 + semaines * 150;
    let niveau = 1, dans = xp;
    while (dans >= 100 * (niveau + 1)) { dans -= 100 * (niveau + 1); niveau++; }
    const requis = 100 * (niveau + 1);
    return [{niveau, xp_total: xp, xp_niveau: dans, xp_requis: requis, xp_reste: requis - dans, seances: sessions.length, records: records.length, semaines_validees: semaines}];
  }
});

dash.calc('carac', {
  title: 'Caractéristiques',
  description: 'Séries de travail depuis le début, par type de mouvement. Passer du niveau n au suivant demande 10 × n séries.',
  inputs: ['sets'],
  fn: (sets) => window.MX_PATTERNS.map((p) => {
    const series = sets.filter((s) => s.type !== 'warmup' && p[2].includes(window.MX_MUSCLE_OF[s.exercice_id])).length;
    let niveau = 1, dans = series;
    while (dans >= 10 * niveau) { dans -= 10 * niveau; niveau++; }
    return {caracteristique: p[1], niveau, series, part_pct: Math.round(dans / (10 * niveau) * 100)};
  })
});

dash.calc('quests', {
  title: 'Quêtes de la semaine',
  description: 'Séances, records et types de mouvement depuis lundi.',
  inputs: ['weeks', 'records', 'weekly'],
  fn: (weeks, records, weekly) => {
    const lundi = d3.timeFormat('%Y-%m-%d')(d3.timeMonday.floor(new Date()));
    const w = weekly.find((x) => x.semaine === lundi) || {}, wk = weeks.find((x) => x.semaine === lundi);
    const rec = records.filter((x) => x.date >= lundi).length;
    return [
      {quete: 'Faire ' + window.MX_WEEK_GOAL + ' séances', fait: wk ? wk.seances : 0, cible: window.MX_WEEK_GOAL, bonus: '+150 XP'},
      {quete: 'Battre un record', fait: rec, cible: 1, bonus: rec > 1 ? '+' + rec * 50 + ' XP' : '+50 XP'},
      {quete: 'Pousser, tirer et faire les jambes', fait: ['pousser', 'tirer', 'jambes'].filter((k) => w[k] > 0).length, cible: 3, bonus: 'Équilibre'}
    ];
  }
});

dash.calc('trophees', {
  title: 'Trophées',
  description: 'Chaque trophée avec sa date, ou ta progression. Semaines d\'affilée avec un joker par mois.',
  inputs: ['sessions', 'records', 'weeks', 'sets', 'quetes'],
  fn: (sessions, records, weeks, sets, quetes) => {
    const day = d3.timeFormat('%Y-%m-%d'), out = [];
    const nth = (list, n, nom) => out.push({trophee: n + ' ' + nom, insigne: String(n), date: list.length >= n ? list[n - 1].date : null, fait: Math.min(n, list.length), cible: n, unite: ''});
    for (const n of [10, 25, 50, 100]) nth(sessions, n, 'séances');
    for (const n of [10, 25, 50]) nth(records, n, 'records');
    const quand = {}, used = new Set(); let run = 0, max = 0;
    weeks.forEach((w, i) => {
      const m = w.semaine.slice(0, 7);
      if (w.seances >= window.MX_WEEK_GOAL) { run++; if (run > max) { max = run; quand[run] = w.semaine; } }
      else if (i === weeks.length - 1) return;
      else if (run > 0 && !used.has(m)) used.add(m);
      else run = 0;
    });
    for (const n of [2, 4, 8]) out.push({trophee: n + ' semaines d\'affilée', insigne: '×' + n, date: quand[n] || null, fait: Math.min(n, max), cible: n, unite: ''});
    for (const [id, nom, kg] of [['C6272009', 'au deadlift', 100], ['79D0BB3A', 'au bench press', 60], ['D04AC939', 'au back squat', 80], ['C6272009', 'au deadlift', 120], ['79D0BB3A', 'au bench press', 70], ['D04AC939', 'au back squat', 100]]) {
      const l = sets.filter((s) => s.exercice_id === id && s.type !== 'warmup' && Number(s.reps) >= 1);
      const ok = l.filter((s) => Number(s.poids_kg) >= kg).map((s) => s.debut).sort()[0];
      out.push({trophee: kg + ' kg ' + nom, insigne: String(kg), date: ok ? day(new Date(ok)) : null, fait: Math.min(kg, d3.max(l, (s) => Number(s.poids_kg)) || 0), cible: kg, unite: ' kg'});
    }
    const boss = {'Squat': 'Boss du Skoit', 'Soulevé de terre': 'Boss Ramsès', 'Développé couché': 'Boss des Damnés', 'Développé militaire': 'Boss du Temple', 'Tractions': 'Boss de la Tour'};
    for (const q of quetes) out.push({trophee: boss[q.exercice], insigne: '♛', date: q.fin, fait: Math.floor(q.place / 4), cible: 5, unite: ' portes'});
    return out;
  }
});

dash.calc('mesures_hist', {
  title: 'Historique des mensurations',
  description: 'Une ligne par zone et par date, à partir des mesures saisies sur la page.',
  inputs: ['mesures'],
  fn: (mesures) => {
    const out = [];
    for (const m of mesures) for (const z of window.MX_ZONES) {
      const v = Number(m[z.id]);
      if (m.date && v > 0) out.push({zone: z.id, date: m.date, cm: v});
    }
    return out.sort((a, b) => d3.ascending(a.date, b.date));
  }
});

dash.calc('mesures_zones', {
  title: 'Dernières mensurations',
  description: 'Par zone, la dernière mesure en cm et son écart avec la précédente.',
  inputs: ['mesures_hist'],
  fn: (mesures_hist) => window.MX_ZONES.map((z) => {
    const l = mesures_hist.filter((r) => r.zone === z.id), a = l[l.length - 1], b = l[l.length - 2];
    return {zone: z.id, nom: z.nom, cm: a ? a.cm : null, date: a ? a.date : null, ecart_cm: a && b ? Math.round((a.cm - b.cm) * 10) / 10 : null};
  })
});

// Niveaux Strength Level à une date donnée : meilleures séries des 12 mois qui la précèdent.
// Charges des cinq niveaux pour un poids de corps donné (poids compris pour les tractions).
function paliersPour(x, bw) {
  const t = x.table, pos = Math.max(0, Math.min(t.length - 1, (bw - 60) / 5)), lo = Math.floor(pos), hi = Math.min(t.length - 1, lo + 1);
  return t[lo].map((v, i) => Math.round((x.lest ? bw : 0) + v + (t[hi][i] - v) * (pos - lo)));
}
function niveaux(sets, bw, fin) {
    if (!bw) return [];
    const from = d3.timeDay.offset(d3.timeDay.floor(fin), -365);
    const names = window.MX_AVATARS.map((a) => a.titre);
    return window.MX_STANDARDS.map((x) => {
      const corps = x.lest ? bw : 0, paliers = paliersPour(x, bw);
      const vals = sets.filter((s) => (x.lest ? estTraction(s) : s.exercice_id === x.id && Number(s.poids_kg) > 0 && Number(s.reps) <= 12) && s.type !== 'warmup' && Number(s.reps) >= 1 && new Date(s.debut) >= from && new Date(s.debut) < fin)
        .map((s) => { const kg = Number(s.poids_kg) || 0, reps = Number(s.reps); return {kg, reps, e: (corps + kg) * (reps === 1 ? 1 : 1 + reps / 30)}; });
      const top = vals.length ? d3.greatest(vals, (v) => v.e) : null;
      const max = top ? Math.round(top.e * 2) / 2 : null;
      let n = 0; while (max != null && n < 5 && max >= paliers[n]) n++;
      return {exercice: x.nom, actuel_kg: max, rang: n, niveau: max == null ? '—' : names[n], suivant: n < 5 ? names[n + 1] : '', reste_kg: max == null || n === 5 ? null : Math.round((paliers[n] - max) * 2) / 2, part_pct: max == null ? 0 : Math.min(100, Math.round(max / paliers[4] * 100)), poids_corps_kg: bw, serie_kg: top ? top.kg : null, serie_reps: top ? top.reps : null, paliers: paliers.join(';')};
    });
}

dash.calc('levels', {
  title: 'Niveau par exercice',
  description: "Meilleur 1RM estimé des 12 derniers mois (séries de 12 reps au plus), comparé aux repères Strength Level pour un homme au dernier poids mesuré (interpolation entre les poids du tableau).",
  inputs: ['sets', 'corps_last'],
  fn: (sets, corps_last) => {
    const bw = corps_last.length ? Number(corps_last[0].poids_kg) : 0;
    return niveaux(sets, bw, d3.timeDay.offset(new Date(), 1));
  }
});

dash.calc('levels_avant', {
  title: 'Niveau par exercice il y a 3 mois',
  description: 'Le même calcul, arrêté 3 mois plus tôt, avec le dernier poids mesuré à cette date (sinon le poids actuel).',
  inputs: ['sets', 'mesures', 'corps_last'],
  fn: (sets, mesures, corps_last) => {
    const fin = d3.timeMonth.offset(d3.timeDay.floor(new Date()), -3), jour = d3.timeFormat('%Y-%m-%d')(fin);
    const m = mesures.filter((x) => Number(x.poids) > 0 && x.date <= jour).sort((a, b) => d3.ascending(a.date, b.date)).pop();
    return niveaux(sets, m ? Number(m.poids) : corps_last.length ? Number(corps_last[0].poids_kg) : 0, fin);
  }
});

dash.calc('quetes', {
  title: 'Quêtes par mouvement',
  description: 'Place de 0 à 20 : une porte par niveau Strength Level (4, 8, 12, 16, 20) et trois salles avant chacune. Chaque série compte avec le poids du corps de son époque : ce qui est franchi le reste.',
  inputs: ['sets', 'mesures', 'corps_last', 'levels', 'maxis'],
  fn: (sets, mesures, corps_last, levels, maxis) => {
    if (!corps_last.length) return [];
    const bw = Number(corps_last[0].poids_kg), jour = d3.timeFormat('%Y-%m-%d'), pesees = mesures.filter((m) => Number(m.poids) > 0).sort((a, b) => d3.ascending(a.date, b.date));
    const poids = (d) => { const i = d3.bisector((m) => m.date).right(pesees, d); return pesees.length ? Number(pesees[Math.max(0, i - 1)].poids) : bw; };
    return window.MX_STANDARDS.map((x) => {
      const memo = new Map();
      // 20 seuils ; avant la première porte, les salles ont le même écart qu'entre les deux premières
      const seuils = (b) => {
        if (!memo.has(b)) { const p = paliersPour(x, b), base = [Math.max(p[0] / 2, 2 * p[0] - p[1]), ...p]; memo.set(b, d3.range(1, 21).map((c) => { const k = Math.ceil(c / 4) - 1, f = (c - 4 * k) / 4; return Math.round((base[k] + (base[k + 1] - base[k]) * f) * 2) / 2; })); }
        return memo.get(b);
      };
      const l = levels.find((v) => v.exercice === x.nom), max = l ? l.actuel_kg : null, ici = seuils(bw);
      let place = max == null ? 0 : d3.bisectRight(ici, max), fin = null;
      const series = sets.filter((s) => (x.lest ? estTraction(s) : s.exercice_id === x.id && Number(s.poids_kg) > 0 && Number(s.reps) <= 12) && s.type !== 'warmup' && Number(s.reps) >= 1);
      for (const s of series) {
        const d = jour(new Date(s.debut)), b = poids(d), r = Number(s.reps), e = ((x.lest ? b : 0) + (Number(s.poids_kg) || 0)) * (r === 1 ? 1 : 1 + r / 30), c = d3.bisectRight(seuils(b), Math.round(e * 2) / 2);
        if (c > place) place = c;
        if (c === 20 && (!fin || d < fin)) fin = d;
      }
      // aux tractions, la charge totale se lit en reps au poids du corps
      const lire = (kg) => { if (!x.lest) return kg; if (kg <= bw) return 1; return Math.max(2, Math.ceil((kg / bw - 1) * 30 - 1e-9)); };
      const cible = place < 20 ? ici[place] : null;
      return {exercice: x.nom, place, unite: x.lest ? 'reps' : 'kg', actuel: x.lest ? (maxis[0] ? maxis[0].pull : null) : max, cible: cible == null ? null : lire(cible), portes: [3, 7, 11, 15, 19].map((i) => lire(ici[i])), seuils: ici.map(lire),
        exemple: cible == null || x.lest ? null : Math.ceil(cible / (1 + 5 / 30) / 2.5) * 2.5, fin: place === 20 ? fin || jour(new Date()) : null};
    });
  }
});

dash.calc('maxis', {
  title: 'Max pour le classement',
  description: "Meilleur 1RM estimé des 12 derniers mois (séries de 12 reps au plus) au squat, au développé couché, au soulevé de terre et au développé militaire. Le total additionne les trois premiers et reste vide s'il en manque un. Tractions : reps au poids du corps, le lest étant converti en reps.",
  inputs: ['sets', 'corps_last'],
  fn: (sets, corps_last) => {
    const from = d3.timeDay.offset(d3.timeDay.floor(new Date()), -365);
    const max = (id) => {
      const e = d3.max(sets.filter((s) => s.exercice_id === id && s.type !== 'warmup' && Number(s.poids_kg) > 0 && Number(s.reps) >= 1 && Number(s.reps) <= 12 && new Date(s.debut) >= from),
        (s) => Number(s.reps) === 1 ? Number(s.poids_kg) : Number(s.poids_kg) * (1 + Number(s.reps) / 30));
      return e == null ? null : Math.round(e * 2) / 2;
    };
    const squat = max('D04AC939'), couche = max('79D0BB3A'), terre = max('C6272009');
    const bw = corps_last.length ? Number(corps_last[0].poids_kg) : 0;
    const pull = d3.max(sets.filter((s) => estTraction(s) && s.type !== 'warmup' && Number(s.reps) >= 1 && new Date(s.debut) >= from), (s) => {
      const r = Number(s.reps), kg = Number(s.poids_kg) || 0;
      return kg > 0 && bw ? Math.max(r, Math.round(((bw + kg) / bw * (r === 1 ? 1 : 1 + r / 30) - 1) * 30)) : r;
    }) ?? null;
    return [{squat, couche, terre, militaire: max('7B8D84E8'), pull, total: [squat, couche, terre].includes(null) ? null : squat + couche + terre}];
  }
});

dash.calc('titre', {
  title: 'Titre',
  description: 'Le rang atteint à la fois au squat, au développé couché et au soulevé de terre : le plus bas des trois.',
  inputs: ['levels'],
  fn: (levels) => {
    const l = levels.filter((x) => ['Squat', 'Développé couché', 'Soulevé de terre'].includes(x.exercice));
    if (!l.length) return [];
    const rang = d3.min(l, (x) => x.rang), noms = window.MX_AVATARS.map((a) => a.titre);
    const manque = l.filter((x) => x.rang === rang).map((x) => x.exercice.toLowerCase() + (x.reste_kg == null ? ' à enregistrer' : ' +' + String(x.reste_kg).replace('.', ',') + ' kg'));
    return [{rang, titre: noms[rang], suivant: noms[rang + 1] || '', manque: rang < 5 ? manque.join(', ') : ''}];
  }
});

dash.calc('bilan', {
  title: 'Bilan de la dernière séance',
  description: "Une ligne par exercice de la dernière séance : sa meilleure série comparée à la fois d'avant (1RM estimé, ou reps au poids du corps). XP : 100 pour la séance, 50 par record, 150 si elle valide la semaine.",
  inputs: ['sets', 'sessions', 'records'],
  fn: (sets, sessions, records) => {
    if (!sessions.length) return [];
    const last = sessions[sessions.length - 1], best = new Map();
    for (const s of sets) {
      const w = Number(s.poids_kg) || 0, r = Number(s.reps) || 0;
      if (s.type === 'warmup' || !(r > 0) || !window.MX_MUSCLE_OF[s.exercice_id]) continue;
      const e = w ? (r === 1 ? w : w * (1 + r / 30)) : r, k = s.seance_id + '|' + s.exercice_id, c = best.get(k);
      if (!c || e > c.e) best.set(k, {e, w, r, id: s.exercice_id, titre: s.exercice, seance: s.seance_id, debut: s.debut});
    }
    const all = [...best.values()].sort((a, b) => d3.ascending(a.debut, b.debut));
    const lundi = d3.timeMonday.floor(new Date(last.debut));
    const rang = sessions.filter((x) => d3.timeMonday.floor(new Date(x.debut)) >= lundi).length;
    const rec = records.filter((x) => x.date === last.date);
    const xp = 100 + rec.length * 50 + (rang === window.MX_WEEK_GOAL ? 150 : 0);
    const ordre = {hausse: 0, nouveau: 1, stable: 2, baisse: 3};
    return all.filter((x) => x.seance === last.seance_id).map((x) => {
      const p = all.filter((y) => y.id === x.id && y.debut < x.debut && (y.w > 0) === (x.w > 0)).pop();
      const nom = window.MX_NAMES_FR[x.id] || x.titre;
      return {date: last.date, seance: last.seance, minutes: last.minutes, xp, exercice: nom, charge_kg: x.w || null, reps: x.r,
        avant_charge_kg: p ? p.w || null : null, avant_reps: p ? p.r : null, avant_date: p ? d3.timeFormat('%Y-%m-%d')(new Date(p.debut)) : null,
        etat: !p ? 'nouveau' : x.e > p.e + 1e-9 ? 'hausse' : x.e < p.e - 1e-9 ? 'baisse' : 'stable', record: rec.some((y) => y.exercice === nom)};
    }).sort((a, b) => (b.record - a.record) || ordre[a.etat] - ordre[b.etat]);
  }
});

dash.calc('coince', {
  title: 'Ce qui coince',
  description: "Au plus deux exercices faits depuis moins de 45 jours : sans progrès sur leurs 3 dernières séances (à moins de 12 reps ; au-delà, il suffit de monter la charge), ou qui perdent au moins 40 % de leurs reps entre la première et la dernière série à charge égale.",
  inputs: ['sets'],
  fn: (sets) => {
    const today = d3.timeDay.floor(new Date()), out = [];
    const work = sets.filter((s) => s.type !== 'warmup' && Number(s.reps) > 0 && window.MX_MUSCLE_OF[s.exercice_id]);
    for (const [id, ss] of d3.group(work, (s) => s.exercice_id)) {
      const seances = [...d3.group(ss, (s) => s.debut)].sort((a, b) => d3.ascending(a[0], b[0])).slice(-3);
      const derniere = seances[seances.length - 1];
      if (d3.timeDay.count(d3.timeDay.floor(new Date(derniere[0])), today) > 45) continue;
      const nom = window.MX_NAMES_FR[id] || ss[0].exercice;
      const e = seances.map(([, l]) => d3.max(l, (s) => Number(s.poids_kg) ? Number(s.poids_kg) * (1 + Number(s.reps) / 30) : Number(s.reps)));
      const l = derniere[1], a = l[0], z = l[l.length - 1];
      const chute = l.length > 2 && Number(a.poids_kg) === Number(z.poids_kg) ? 1 - Number(z.reps) / Number(a.reps) : 0;
      if (seances.length === 3 && e[1] <= e[0] + 1e-9 && e[2] <= e[1] + 1e-9 && Number(a.reps) < 12) out.push({exercice: nom, type: 'plateau', de: Number(a.reps), a: Number(z.reps), charge_kg: Number(a.poids_kg) || null, gravite: 1 + (e[0] - e[2]) / e[0]});
      else if (chute >= 0.4) out.push({exercice: nom, type: 'chute', de: Number(a.reps), a: Number(z.reps), charge_kg: Number(a.poids_kg) || null, gravite: chute});
    }
    return out.sort((x, y) => d3.descending(x.gravite, y.gravite)).slice(0, 2);
  }
});

dash.calc('weeks', {
  title: 'Séances par semaine',
  description: 'Nombre de séances par semaine (lundi), de la première séance à aujourd\'hui.',
  inputs: ['sessions'],
  fn: (sessions) => {
    if (!sessions.length) return [];
    const day = d3.timeFormat('%Y-%m-%d');
    const thisWeek = d3.timeMonday.floor(new Date());
    const first = d3.min([d3.timeMonday.floor(new Date(sessions[0].debut)), d3.timeMonday.offset(thisWeek, -7)]);
    const n = d3.rollup(sessions, (v) => v.length, (s) => day(d3.timeMonday.floor(new Date(s.debut))));
    return d3.timeMonday.range(first, d3.timeMonday.offset(thisWeek, 1)).map((w) => ({semaine: day(w), seances: n.get(day(w)) || 0}));
  }
});

dash.calc('streak', {
  title: 'Série de semaines',
  description: "Semaines d'affilée à l'objectif, avec un joker par mois : une semaine manquée ne casse pas la série, sans la faire avancer. La semaine en cours s'ajoute dès qu'elle atteint l'objectif et ne coûte rien avant dimanche soir.",
  inputs: ['weeks'],
  fn: (weeks) => {
    if (!weeks.length) return [];
    const goal = window.MX_WEEK_GOAL, used = new Set(), jokers = [];
    let run = 0, record = 0;
    weeks.forEach((w, i) => {
      const month = w.semaine.slice(0, 7);
      if (w.seances >= goal) { run++; record = Math.max(record, run); }
      else if (i === weeks.length - 1) return;
      else if (run > 0 && !used.has(month)) { used.add(month); jokers.push(w.semaine); }
      else run = 0;
    });
    const last = weeks[weeks.length - 1];
    return [{semaines: run, record, cette_semaine: last.seances, reste: Math.max(0, goal - last.seances), joker_dispo: !used.has(last.semaine.slice(0, 7)), jokers: jokers.join(',')}];
  }
});

dash.calc('next_session', {
  title: 'Prochaine séance',
  description: 'Parmi les séances des 30 derniers jours, celle que tu as faite il y a le plus longtemps.',
  inputs: ['sessions'],
  fn: (sessions) => {
    const from = d3.timeDay.offset(d3.timeDay.floor(new Date()), -30);
    const last = d3.rollup(sessions.filter((s) => new Date(s.debut) >= from), (v) => d3.max(v, (s) => s.debut), (s) => s.seance);
    const l = [...last].sort((a, b) => d3.ascending(a[1], b[1]));
    return l.length ? [{routine: l[0][0], derniere_date: l[0][1].slice(0, 10)}] : [];
  }
});

dash.calc('cibles', {
  title: 'Charges à viser',
  description: 'Pour chaque exercice de la prochaine séance : la meilleure série de la dernière fois, avec une rep de plus. À partir de 12 reps, 2,5 kg de plus et 10 reps.',
  inputs: ['sets', 'next_session'],
  fn: (sets, next) => {
    if (!next.length) return [];
    const l = sets.filter((s) => s.seance === next[0].routine), debut = d3.max(l, (s) => s.debut);
    const e = (s) => (Number(s.poids_kg) || 1) * (1 + Number(s.reps) / 30);
    return [...d3.group(l.filter((s) => s.debut === debut && s.type !== 'warmup' && Number(s.reps) > 0), (s) => s.exercice_id)].map(([id, ss]) => {
      const m = d3.greatest(ss, e), kg = Number(m.poids_kg) || null, plus = kg && m.reps >= 12;
      return {exercice: window.MX_NAMES_FR[id] || m.exercice, barre: ['D04AC939', '79D0BB3A', 'C6272009', '7B8D84E8', '55E6546F'].includes(id) || /barbell|\bbarre\b/i.test(m.exercice), kg, reps: m.reps, vise_kg: plus ? kg + 2.5 : kg, vise_reps: plus ? 10 : m.reps + 1};
    });
  }
});

})();
