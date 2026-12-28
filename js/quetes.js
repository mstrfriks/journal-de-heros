// Les Quêtes : une aventure par mouvement. Cinq portes (les niveaux Strength Level) et trois salles avant chacune.
(() => {
const N = 20, SVG_T = 'stroke="#090a20" stroke-width="2.5" stroke-linejoin="round"';
const node = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const nb = (v) => String(v).replace('.', ','), kg = (v) => nb(v) + '\u00a0kg', reps = (n) => n + (n > 1 ? '\u00a0reps' : '\u00a0rep');
const quetes = () => dash.data('quetes').data;
const poly = (p, c) => '<polygon points="' + p + '" fill="' + c + '" ' + SVG_T + '/>';

const AVENTURES = {
  'Squat': {nom: 'La Quête du Skoit', mouvement: 'Back squat', image: 'foret', nuit: '8 26 22', feu: '#ffb347', poussiere: '#d8ff7a'},
  'Soulevé de terre': {nom: 'Le Donjon du Soulèvement de la Terre', mouvement: 'Deadlift', image: 'donjon', nuit: '23 16 29', feu: '#ff8a2b', poussiere: '#ff9a3c'},
  'Développé couché': {nom: 'Le Banc des Damnés', mouvement: 'Bench press', image: 'cimetiere', nuit: '20 14 42', feu: '#a566ff', poussiere: '#c9a9ff'},
  'Développé militaire': {nom: 'Le Temple d\'Atlas', mouvement: 'Shoulder press', image: 'temple', nuit: '16 34 70', feu: '#ffb84d', poussiere: '#fff0b8'},
  'Tractions': {nom: 'La Tour de Traction', mouvement: 'Pull up', image: 'tour', nuit: '34 18 58', feu: '#ff8a5c', poussiere: '#ffa3c7'}
};
// L'ordre des places partagées avec les autres joueurs. À garder tel quel : il est enregistré sur le serveur.
const ORDRE = ['Squat', 'Développé couché', 'Soulevé de terre', 'Développé militaire', 'Tractions'];
window.MX_PLACES = () => { const l = quetes(); return l.length ? ORDRE.map((n) => l.find((q) => q.exercice === n).place) : null; };
// Les autres sur cette quête, du plus proche de moi au plus loin ; dix au plus, pour rester lisible.
const joueurs = (q) => window.APP.autres().filter((j) => Array.isArray(j.places)).map((j) => ({nom: j.nom, avatar: j.avatar, rang: window.MX_AVATARS[j.rang] ? j.rang : 0, place: j.places[ORDRE.indexOf(q.exercice)]}))
  .sort((a, b) => Math.abs(a.place - q.place) - Math.abs(b.place - q.place)).slice(0, 10);
function rivalite(q, l) {
  if (!l.length) return '';
  const cases = (n) => n + (n > 1 ? ' cases' : ' case'), devant = l.find((j) => j.place > q.place), egal = l.find((j) => j.place === q.place);
  return devant ? devant.nom + ' a ' + cases(devant.place - q.place) + ' d\'avance sur toi.' : egal ? 'Tu es à égalité avec ' + egal.nom + '.' : 'Tu es en tête, ' + cases(q.place - l[0].place) + ' devant ' + l[0].nom + '.';
}
const niveauDe = (p) => window.MX_AVATARS[p + 1].titre; // p : 0 à 4, de Débutant à Élite
const valeur = (q, v) => (q.unite === 'reps' ? reps(v) : kg(v));
function objectif(q) {
  if (q.place === N) return 'Boss vaincu. Aventure terminée !';
  if (q.actuel == null && !q.place) return 'Enregistre une série dans Hevy pour partir à l\'aventure.';
  const manque = q.actuel == null ? '' : ' (+' + valeur(q, Math.max(0, Math.round((q.cible - q.actuel) * 10) / 10)) + ')', porte = (q.place + 1) % 4 === 0;
  return (q.place === N - 1 ? 'Boss final : ' : porte ? 'Porte ' + niveauDe((q.place + 1) / 4 - 1) + ' : ' : 'Prochaine salle : ') + valeur(q, q.cible) + manque;
}
const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const visage = (id, r, c) => '<circle r="' + (r + 3) + '" fill="' + (c || '#f8b133') + '" ' + SVG_T + '/><clipPath id="' + id + '"><circle r="' + r + '"/></clipPath><g clip-path="url(#' + id + ')"><image class="q-image" x="' + -2.1 * r + '" y="' + -1.15 * r + '" width="' + 4.4 * r + '" height="' + 4.4 * r + '"/></g>';

// ---- La piste : 21 cases, une porte toutes les quatre. Le décor a été dessiné sur ce tracé (decors/decors.py).
const piste = (i) => [40 + i * 14, 88 + 30 * Math.cos(i * Math.PI / 4)], PORTES = [4, 8, 12, 16, 20];
// Jusqu'où le décor est éclairé : une porte s'éclaire d'un coup quand on l'atteint, jamais avant.
function bordDe(i) {
  if (i >= N) return 400;
  const n = Math.floor(i / 4 + 1e-6), suivante = piste(4 * n + 4)[0];
  return Math.min(Math.max(piste(i)[0], n ? piste(4 * n)[0] + 30 : 0), suivante - (n === 4 ? 54 : 32));
}
// Position des flammes dans les décors, donnée par decors/decors.py : [x, y, taille].
const FEUX = {
  cimetiere: [[70,-63.0,1.15],[180,-63.0,1.15],[290,-63.0,1.15],[313.4,112.1,1.0],[105.9,13.6,1.0],[12.1,180.8,1.0],[50.4,-37.9,1.0],[120.8,36.8,1.0]],
  donjon: [[70,-63.0,1.15],[180,-63.0,1.15],[290,-63.0,1.15],[68.4,-8.0,1.0],[237.1,40.9,1.0],[291.6,-15.7,1.0],[35.4,-20.0,1.0]],
  foret: [[70,-63.0,1.15],[180,-63.0,1.15],[290,-63.0,1.15],[253.1,8.4,1.0],[330.3,115.0,1.0],[164.1,46.0,1.0],[99.2,-17.4,1.0],[16.0,178.3,1.0]],
  temple: [[70,-63.0,1.15],[180,-63.0,1.15],[290,-63.0,1.15],[14.1,87.4,1.0],[272.4,-24.4,1.0],[19.3,-16.1,1.0],[179.6,15.7,1.0]],
  tour: [[70,-63.0,1.15],[180,-63.0,1.15],[290,-63.0,1.15],[134.2,43.8,1.0],[161.3,47.0,1.0],[183.4,21.4,1.0],[338.6,70.0,1.0]]
};
// Halo sur chaque flamme allumée, et quelques poussières qui montent (braises, lucioles, âmes...).
// Ce sont des éléments à part, posés sur le décor : le téléphone les anime sans redessiner l'image.
function animations(a) {
  const v = node('span', 'q-vie'); v.style.setProperty('--feu', a.feu); v.style.setProperty('--poussiere', a.poussiere);
  const poser = (cls, x, y, r, style) => { const e = node('i', cls); e.style.cssText = 'left:' + (x - r) / 3.6 + '%;top:' + (y - r + 140) / 3.4 + '%;width:' + r / 1.8 + '%;' + style; v.append(e); return e; };
  const halos = FEUX[a.image].map(([x, y, s], k) => ({x, e: poser(k % 2 ? 'q-halo' : 'q-halo q-vif', x, y, 21 * s, 'animation-delay:-' + (k * 0.37 % 1.7).toFixed(2) + 's')}));
  for (let k = 0; k < 3; k++) poser('q-poussiere', 60 + (k * 137) % 280, 60 + k * 50, 1.2 + k * 0.5, 'animation-delay:-' + (k * 1.9).toFixed(1) + 's;animation-duration:' + (5 + k) + 's');
  v.eclairer = (bord) => halos.forEach((h) => h.e.classList.toggle('on', h.x < bord));
  return v;
}
// Le même décor existe éteint et allumé. Les deux sont mélangés sur une toile : le téléphone n'a qu'une image fixe à afficher.
const image = (url) => { const i = new Image(); i.src = url; return i.decode().then(() => (window.createImageBitmap ? createImageBitmap(i) : i)); };
function toile(a) {
  const c = node('canvas', 'q-toile'), ctx = c.getContext('2d'), W = c.width = 1080, H = c.height = 1020, P = 12;
  let paire = null, voulu = 0, peint = null, definitif = false, demande = false;
  const morceau = (img, de, fin, alpha) => { fin = Math.min(fin, W); if (fin <= de) return; ctx.globalAlpha = alpha; ctx.drawImage(img, de, 0, fin - de, H, de, 0, fin - de, H); };
  const peindre = () => {
    if (!paire) return; const [sombre, allume] = paire, b = Math.max(0, Math.round((voulu - 6) * 3));
    if (voulu !== peint) { morceau(sombre, 0, W, 1); morceau(allume, 0, b, 1); for (let k = 0; k < P; k++) morceau(allume, b + k * 4, b + k * 4 + 4, 1 - (k + 0.5) / P); peint = voulu; }
    if (definitif) { paire.forEach((i) => i.close && i.close()); paire = null; } // plus rien ne bougera : on libère la mémoire
  };
  // pendant la marche, on repeint par petits pas plutôt qu'à chaque image
  c.eclairer = (bord, fini) => { if (!fini && peint !== null && Math.abs(bord - peint) < 5) return; voulu = bord; definitif = fini; peindre(); };
  c.prete = new Promise((r) => { c.charger = () => { if (demande) return; demande = true; Promise.all(['sombre', 'allume'].map((e) => image('img/quetes/' + a.image + '-region-' + e + '.webp?v=1'))).then((l) => { paire = l; peindre(); }).catch(() => {}).then(r); }; });
  return c;
}
// Les décors se préparent dès l'ouverture de l'onglet, pour ne pas gêner le défilement. Rien ne bouge hors de l'écran.
const reserve = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) x.target.querySelector('.q-toile').charger(); }), {rootMargin: '2500px'});
const veille = new IntersectionObserver((l) => l.forEach((x) => x.target.classList.toggle('anime', x.isIntersecting)));
const depart = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { depart.unobserve(x.target); x.target.partir(); } }), {threshold: 0.6});

let enMarche = 0, refaire = false;
const ouvertes = new Set(); // les mouvements dont on regarde les portes
function habiller(svg, autres) {
  const t = dash.data('titre').data[0], p = dash.data('profil').data[0];
  svg.querySelectorAll('.q-image').forEach((i) => { const g = i.closest('[data-joueur]'), j = g && autres[g.dataset.joueur]; i.setAttribute('href', j ? window.MX_IMG(j.rang, j.avatar) : window.MX_IMG(t ? t.rang : 0, p && p.avatar)); });
}
function detailDe(q, id) {
  const d = node('div', 'q-detail'), l = node('ol', 'q-portes'); d.id = id;
  PORTES.forEach((c, k) => {
    const passee = q.place >= c, li = node('li', passee ? 'on' : c - q.place <= 4 ? 'q-suivante' : ''), v = node('b', null, valeur(q, q.portes[k]));
    if (passee) { v.append(' ✓'); v.append(node('span', 'q-lu', ' franchie')); }
    li.append(node('span', null, niveauDe(k) + (c === N ? ' (boss)' : '')), v); l.append(li);
  });
  d.append(l); const infos = [q.actuel == null ? '' : 'Ton max : ' + valeur(q, q.actuel) + '.', q.exemple ? 'Pour avancer, par exemple ' + kg(q.exemple) + ' × 5 reps.' : ''].filter(Boolean).join(' ');
  if (infos) d.append(node('p', 'q-infos', infos));
  return d;
}
function regionDe(q, i) {
  const a = AVENTURES[q.exercice], app = window.APP.quetes, autres = joueurs(q), vu = Math.min(app.vu(q.exercice) ?? 0, q.place), id = 'q-detail-' + i;
  const bloc = node('div', 'q-bloc'), b = node('button', 'q-region'), t = node('span', 'q-texte'), dessin = node('span', 'q-dessin'), fond = node('span', 'q-fond'), decor = toile(a), vie = animations(a), detail = detailDe(q, id), plus = node('span', 'q-plus');
  bloc.style.setProperty('--nuit', a.nuit); b.type = 'button'; b.setAttribute('aria-controls', id);
  const ouvrir = (oui) => { detail.hidden = !oui; b.setAttribute('aria-expanded', oui); plus.textContent = oui ? 'Masquer les portes' : 'Voir les portes'; if (oui) ouvertes.add(q.exercice); else ouvertes.delete(q.exercice); };
  b.onclick = () => ouvrir(detail.hidden); ouvrir(ouvertes.has(q.exercice));
  const titre = node('span', 'q-titre'); titre.append(node('span', 'q-nom', a.nom)); if (q.place > vu) titre.append(node('span', 'q-neuf', 'Nouveau'));
  t.append(titre, node('span', 'q-but', objectif(q)), node('span', 'q-qui', a.mouvement + (autres.length ? ' · ' + rivalite(q, autres) : '')), plus);
  // les autres marchent sous le chemin ; deux noms trop proches se mettent sur deux lignes
  let x0 = -99, bas = 0; const pions = autres.map((j, k) => ({...j, k})).sort((m, n) => m.place - n.place).map((j) => { const [x, y] = piste(j.place); bas = x - x0 < 46 ? (bas + 1) % 2 : 0; x0 = x; return {...j, x, y, bas: 142 + bas * 32}; });
  dessin.innerHTML = '<svg viewBox="0 0 360 200" aria-hidden="true"><g class="q-couronne" transform="translate(320 28) scale(.8)">' + poly('-16,0 -18,-20 -8,-10 0,-24 8,-10 18,-20 16,0', '#ffd766') + '</g>'
    + pions.map((p) => '<g data-joueur="' + p.k + '" transform="translate(' + p.x + ' ' + p.bas + ')"><path d="M0 ' + (p.y - p.bas) + 'V-12" stroke="#ab7bf5" stroke-width="3" stroke-dasharray="3 4"/>' + visage('q-w' + i + '-' + p.k, 11, '#ab7bf5') + '<text y="25" text-anchor="middle"></text></g>').join('')
    + '<g class="q-heros"><path d="M0 -3L-7 -13H7Z" fill="#f8b133" ' + SVG_T + '/><g transform="translate(0 -27)">' + visage('q-m' + i, 17) + '</g></g></svg>';
  dessin.querySelectorAll('[data-joueur]').forEach((g) => { g.querySelector('text').textContent = autres[g.dataset.joueur].nom; });
  habiller(dessin, autres); fond.append(decor, vie); b.append(fond, t, dessin); bloc.append(b, detail);
  const heros = dessin.querySelector('.q-heros'), couronne = dessin.querySelector('.q-couronne');
  const poser = (k, fini) => { const bord = bordDe(k); heros.setAttribute('transform', 'translate(' + piste(k) + ')'); decor.eclairer(bord, fini); vie.eclairer(bord); couronne.classList.toggle('on', k >= N); };
  const immobile = q.place === vu || calme(); poser(immobile ? q.place : vu, immobile);
  // L'avatar rejoint sa nouvelle case quand la région arrive à l'écran et que son décor est là.
  b.partir = () => {
    app.voir(q.exercice, q.place); dash.draw('pastille-quetes'); if (immobile) return;
    enMarche++; const duree = Math.min(4000, 320 * (q.place - vu) + 600); let t0 = null;
    const avancer = (now) => {
      if (t0 === null) t0 = now + 400; const k = b.isConnected ? Math.max(0, Math.min(1, (now - t0) / duree)) : 1;
      poser(k < 1 ? vu + (q.place - vu) * d3.easeCubicInOut(k) : q.place, k === 1);
      if (k < 1) requestAnimationFrame(avancer); else if (!--enMarche && refaire) dash.draw('quetes');
    };
    Promise.race([decor.prete, new Promise((r) => setTimeout(r, 3000))]).then(() => requestAnimationFrame(avancer));
  };
  reserve.observe(b); veille.observe(b); if (q.place !== app.vu(q.exercice)) depart.observe(b);
  return bloc;
}
dash.draw('quetes', (el) => {
  const l = quetes(); if (!window.APP || !window.APP.quetes) return;
  if (enMarche) { refaire = true; return; } // on laisse les avatars arriver avant de redessiner
  refaire = false; [reserve, veille, depart].forEach((o) => o.disconnect());
  if (!l.length) return el.replaceChildren(node('p', 'sm-card', 'Ajoute ton poids dans les Réglages pour ouvrir tes quêtes : il sert à fixer les charges de chaque porte.'));
  const garde = el.contains(document.activeElement) ? [...el.querySelectorAll('.q-region')].indexOf(document.activeElement) : -1;
  const carte = node('section', 'sm-card q-monde-entier'); carte.append(...Object.keys(AVENTURES).map((n) => l.find((x) => x.exercice === n)).map(regionDe)); el.replaceChildren(carte);
  if (garde >= 0) el.querySelectorAll('.q-region')[garde].focus({preventScroll: true});
});
dash.draw('pastille-quetes', (el) => {
  const app = window.APP && window.APP.quetes, n = app ? quetes().filter((q) => q.place > (app.vu(q.exercice) ?? 0)).length : 0;
  el.hidden = !n; el.textContent = n; el.setAttribute('aria-label', ', ' + n + (n > 1 ? ' quêtes ont avancé' : ' quête a avancé'));
});
})();
