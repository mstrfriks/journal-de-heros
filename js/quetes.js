// Les Quêtes : une aventure par mouvement. Cinq portes (les niveaux Strength Level) et trois salles avant chacune.
(() => {
const N = 20, SVG_T = 'stroke="#17181c" stroke-width="2.5" stroke-linejoin="round"';
const node = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const nb = (v) => String(v).replace('.', ','), kg = (v) => nb(v) + '\u00a0kg', reps = (n) => n + (n > 1 ? '\u00a0reps' : '\u00a0rep');
const quetes = () => dash.data('quetes').data;
const poly = (p, c) => '<polygon points="' + p + '" fill="' + c + '" ' + SVG_T + '/>';

const AVENTURES = {
  'Squat': {nom: 'La Quête du Skoit', mouvement: 'Back squat', image: 'foret', nuit: '8 26 22', feu: '#ffb347', poussiere: '#d8ff7a'},
  'Soulevé de terre': {nom: 'Ramsès la Barre', mouvement: 'Deadlift', image: 'desert', nuit: '38 24 20', feu: '#ffb04a', poussiere: '#ffe2a0'},
  'Développé couché': {nom: 'Le Banc des Damnés', mouvement: 'Bench press', image: 'cimetiere', nuit: '20 14 42', feu: '#a566ff', poussiere: '#c9a9ff'},
  'Développé militaire': {nom: 'Le Temple d\'Atlas', mouvement: 'Shoulder press', image: 'temple', nuit: '16 34 70', feu: '#ffb84d', poussiere: '#fff0b8'},
  'Tractions': {nom: 'La Tour de Traction', mouvement: 'Pull up', image: 'lave', nuit: '24 14 24', feu: '#ff8a2b', poussiere: '#ff9a3c'}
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
const visage = (id, r, c) => '<circle r="' + (r + 3) + '" fill="' + (c || '#f2b600') + '" ' + SVG_T + '/><clipPath id="' + id + '"><circle r="' + r + '"/></clipPath><g clip-path="url(#' + id + ')"><image class="q-image" x="' + -2.1 * r + '" y="' + -1.15 * r + '" width="' + 4.4 * r + '" height="' + 4.4 * r + '"/></g>';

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
  cimetiere: [[70,-63.0,1.15],[180,-63.0,1.15],[290,-63.0,1.15],[37.5,-15.5,1.0],[117.0,27.8,1.0],[20.9,163.8,1.0],[241.9,-8.8,1.0],[230.4,-37.8,1.0]],
  desert: [[70,-63.0,1.15],[180,-63.0,1.15],[290,-63.0,1.15],[53.3,52.8,1.0],[149.5,-16.8,1.0],[13.6,-33.0,1.0]],
  foret: [[70,-63.0,1.15],[180,-63.0,1.15],[290,-63.0,1.15],[44.7,48.9,1.0],[120.9,-34.8,1.0],[18.8,79.6,1.0],[124.7,37.9,1.0]],
  temple: [[70,-63.0,1.15],[180,-63.0,1.15],[290,-63.0,1.15],[167.9,59.8,1.0],[66.7,-32.1,1.0],[74.9,16.6,1.0],[23.7,160.0,1.0]],
  lave: [[70,-63.0,1.15],[180,-63.0,1.15],[290,-63.0,1.15],[100.7,111.3,1.0],[269.6,57.0,1.0],[28.8,30.8,1.0],[312.3,99.5,1.0]]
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
// Un grand écran très fin demande des images plus grandes ; ailleurs, les légères suffisent.
const GRAND = matchMedia('(min-width: 900px) and (min-resolution: 1.4dppx)');
function toile(a) {
  const grand = GRAND.matches, px = grand ? 5 : 3; // points de l'image par unité de la carte
  const c = node('canvas', 'q-toile'), ctx = c.getContext('2d'), W = c.width = 360 * px, H = c.height = 340 * px, P = 12;
  let paire = null, voulu = 0, peint = null, definitif = false, demande = false;
  const morceau = (img, de, fin, alpha) => { fin = Math.min(fin, W); if (fin <= de) return; ctx.globalAlpha = alpha; ctx.drawImage(img, de, 0, fin - de, H, de, 0, fin - de, H); };
  const peindre = () => {
    if (!paire) return; const [sombre, allume] = paire, b = Math.max(0, Math.round((voulu - 6) * px));
    if (voulu !== peint) { morceau(sombre, 0, W, 1); morceau(allume, 0, b, 1); for (let k = 0; k < P; k++) morceau(allume, b + k * (px + 1), b + (k + 1) * (px + 1), 1 - (k + 0.5) / P); peint = voulu; }
    if (definitif) { paire.forEach((i) => i.close && i.close()); paire = null; } // plus rien ne bougera : on libère la mémoire
  };
  // pendant la marche, on repeint par petits pas plutôt qu'à chaque image
  c.eclairer = (bord, fini) => { if (!fini && peint !== null && Math.abs(bord - peint) < 5) return; voulu = bord; definitif = fini; peindre(); };
  c.prete = new Promise((r) => { c.charger = () => { if (demande) return; demande = true; Promise.all(['sombre', 'allume'].map((e) => image('img/quetes/' + a.image + '-region-' + e + (grand ? '-grand' : '') + '.webp?v=3'))).then((l) => { paire = l; peindre(); }).catch(() => {}).then(r); }; });
  return c;
}
// Les décors se préparent dès l'ouverture de l'onglet, pour ne pas gêner le défilement. Rien ne bouge hors de l'écran.
const reserve = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) x.target.querySelector('.q-toile').charger(); }), {rootMargin: '2500px'});
const veille = new IntersectionObserver((l) => l.forEach((x) => x.target.classList.toggle('anime', x.isIntersecting)));
const depart = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { depart.unobserve(x.target); x.target.partir(); } }), {threshold: 0.6});

let enMarche = 0, refaire = false;
function habiller(svg, autres) {
  const t = dash.data('titre').data[0], p = dash.data('profil').data[0];
  svg.querySelectorAll('.q-image').forEach((i) => { const g = i.closest('[data-joueur]'), j = g && autres[g.dataset.joueur]; i.setAttribute('href', j ? window.MX_IMG(j.rang, j.avatar) : window.MX_IMG(t ? t.rang : 0, p && p.avatar)); });
}
// Le poids de chaque porte : au-dessus pour celles du haut, en dessous pour celles du bas et le boss.
const PANCARTES = PORTES.map((n) => { const [x, y] = piste(n); return [n === N ? x + 3 : x, n === N ? 96 : y < 88 ? 0 : 134]; });
// Les salles : trois dalles avant chaque porte. Le poids de la prochaine s'écrit à côté, sans cacher une porte ni l'avatar.
const SALLES = Array.from({length: N}, (_, k) => k + 1).filter((n) => !PORTES.includes(n));
function prochaineSalle(q) {
  if (q.cible == null || !SALLES.includes(q.place + 1)) return null;
  const [x, y] = piste(q.place + 1), [hx, hy] = piste(q.place), l = valeur(q, q.cible).length > 6 ? 33 : 29, bloc = (a, b, w, h) => [a - w, b - h, a + w, b + h];
  const pris = [...PANCARTES.map(([a, b]) => bloc(a, b, 29, 9.5)), ...SALLES.map((n) => bloc(...piste(n), n === q.place + 1 ? 8 : 6, n === q.place + 1 ? 6 : 4)), [hx - 20, hy - 47, hx + 20, hy]];
  let mieux = null; // la place libre la plus proche de la salle
  for (let b = 10; b <= 172; b += 2) for (let a = l + 4; a <= 356 - l; a++) {
    const m = bloc(a, b, l, 9.5), d = Math.hypot((a - x) / 1.6, b - y);
    if ((!mieux || d < mieux.d) && pris.every((o) => m[2] <= o[0] || m[0] >= o[2] || m[3] <= o[1] || m[1] >= o[3])) mieux = {n: q.place + 1, a, b, l, d};
  }
  return mieux;
}
// Les autres se rangent sous le chemin, sans cacher un poids ni un autre joueur.
function ranger(autres, salle) {
  const pris = [...PANCARTES, ...(salle ? [[salle.a, salle.b, salle.l]] : [])].map(([x, y, l = 29]) => [x - l - 2, y - 10, x + l + 2, y + 10]), poses = autres.map((j, k) => ({...j, k})).sort((m, n) => m.place - n.place);
  for (const p of poses) {
    const [x, y] = piste(p.place), large = Math.max(16, p.nom.length * 4.8), boite = (a, b) => [a - large, b - 15, a + large, b + 27];
    const choix = [0, -24, 24, -48, 48, -72, 72].flatMap((d) => [[x + d, 142], [x + d, 171]]).filter(([a]) => a - large >= 24 && a + large <= 356).sort((a, b) => Math.abs(a[0] - x) + (a[1] - 142) / 3 - Math.abs(b[0] - x) - (b[1] - 142) / 3);
    const [a, b] = choix.find(([a, b]) => { const m = boite(a, b); return pris.every((o) => m[2] <= o[0] || m[0] >= o[2] || m[3] <= o[1] || m[1] >= o[3]); }) || [Math.min(x, 356 - large), 171];
    Object.assign(p, {x, y, a, b}); pris.push(boite(a, b));
  }
  return poses;
}
// Le poids d'une salle : au survol à la souris, en la touchant sur un téléphone.
function bulles(dessin, q) {
  const b = dessin.querySelector('.q-bulle'), but = dessin.querySelector('.q-but-salle'), cacher = () => { b.setAttribute('visibility', 'hidden'); if (but) but.style.opacity = ''; };
  const montrer = (e) => {
    const g = e.target.closest('.q-salle'); if (!g || g.classList.contains('suivante')) return cacher(); // la prochaine a déjà son poids affiché
    const n = +g.dataset.n, t = valeur(q, q.seuils[n - 1]), l = t.length > 6 ? 33 : 29, [x, y] = piste(n), r = b.querySelector('rect');
    r.setAttribute('x', -l); r.setAttribute('width', 2 * l); b.querySelector('text').textContent = t; b.classList.toggle('on', g.classList.contains('on'));
    b.setAttribute('transform', 'translate(' + Math.max(l + 2, Math.min(358 - l, x)) + ' ' + (y - 19) + ')'); b.setAttribute('visibility', 'visible'); if (but) but.style.opacity = '.25';
  };
  dessin.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') montrer(e); });
  dessin.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') cacher(); });
  dessin.addEventListener('click', montrer);
}
function regionDe(q, i) {
  const a = AVENTURES[q.exercice], app = window.APP.quetes, autres = joueurs(q), vu = Math.min(app.vu(q.exercice) ?? 0, q.place);
  const b = node('article', 'q-region d-' + a.image), t = node('span', 'q-texte'), dessin = node('span', 'q-dessin'), fond = node('span', 'q-fond'), decor = toile(a), vie = animations(a);
  b.style.setProperty('--nuit', a.nuit);
  const titre = node('span', 'q-titre'); titre.append(node('h2', 'q-nom', a.nom)); if (q.place > vu) titre.append(node('span', 'q-neuf', 'Tu as avancé'));
  t.append(titre, node('span', 'q-but', objectif(q)), node('span', 'q-qui', q.exemple ? 'Pour y arriver : 5 reps à ' + kg(q.exemple) + ' au ' + a.mouvement.toLowerCase() + '.' : a.mouvement + '.'));
  if (q.actuel != null) t.append(node('span', 'q-qui', (q.unite === 'reps' ? 'Ton max : ' : 'Ton max estimé : ') + valeur(q, q.actuel) + '.'));
  if (autres.length) t.append(node('span', 'q-qui q-rival', rivalite(q, autres)));
  const salle = prochaineSalle(q), pions = ranger(autres, salle);
  const dalle = (n) => '<g class="q-salle' + (salle && salle.n === n ? ' suivante' : '') + '" data-n="' + n + '" transform="translate(' + piste(n) + ')"><circle r="9" fill="transparent"/><ellipse rx="6" ry="4.2"/></g>';
  dessin.innerHTML = '<svg viewBox="0 0 360 200" role="img"><g class="q-couronne" transform="translate(320 28) scale(.8)">' + poly('-16,0 -18,-20 -8,-10 0,-24 8,-10 18,-20 16,0', '#f2b600') + '</g>'
    + SALLES.filter((n) => !salle || n !== salle.n).map(dalle).join('')
    + pions.map((p) => '<path d="M' + p.x + ' ' + p.y + 'L' + p.a + ' ' + (p.b - 12) + '" stroke="#eef0ee" stroke-width="2" stroke-dasharray="2 4"/>').join('')
    + PANCARTES.map(([x, y], k) => '<g class="q-poids" transform="translate(' + x + ' ' + y + ')"><g class="q-taille"><rect x="-29"y="-9.5" width="58" height="19" rx="2"/><text y="5" text-anchor="middle">' + valeur(q, q.portes[k]) + '</text></g></g>').join('')
    + pions.map((p) => '<g data-joueur="' + p.k + '" transform="translate(' + p.a + ' ' + p.b + ')"><g class="q-taille">' + visage('q-w' + i + '-' + p.k, 11, '#eef0ee') + '<text y="25" text-anchor="middle"></text></g></g>').join('')
    + '<g class="q-heros"><g class="q-moi"><path d="M0 -3L-7 -13H7Z" fill="#f2b600" ' + SVG_T + '/><g transform="translate(0 -27)">' + visage('q-m' + i, 17) + '</g></g></g>'
    // la prochaine salle passe devant l'avatar, qui la cacherait
    + (salle ? '<path d="M' + piste(salle.n) + 'L' + salle.a + ' ' + salle.b + '" stroke="#f1ead9" stroke-width="1.6"/>' + dalle(salle.n) + '<g class="q-poids q-but-salle" transform="translate(' + salle.a + ' ' + salle.b + ')"><g class="q-taille"><rect x="-' + salle.l + '" y="-9.5" width="' + salle.l * 2 + '" height="19" rx="2"/><text y="5" text-anchor="middle">' + valeur(q, q.cible) + '</text></g></g>' : '')
    + '<g class="q-poids q-bulle" visibility="hidden"><g class="q-taille"><rect y="-9.5" height="19" rx="2"/><text y="5" text-anchor="middle"></text></g></g></svg>';
  bulles(dessin, q);
  dessin.querySelectorAll('[data-joueur]').forEach((g) => { g.querySelector('text').textContent = autres[g.dataset.joueur].nom; });
  habiller(dessin, autres); fond.append(decor, vie); b.append(fond, t, dessin);
  dessin.firstChild.setAttribute('aria-label', 'Case ' + q.place + ' sur ' + N + '. Portes : ' + PORTES.map((c, k) => niveauDe(k) + ' à ' + valeur(q, q.portes[k]) + (q.place >= c ? ', franchie' : '')).join(' ; ') + '.' + (autres.length ? ' Autres joueurs : ' + autres.map((j) => j.nom + ', case ' + j.place).join(' ; ') + '.' : ''));
  const heros = dessin.querySelector('.q-heros'), couronne = dessin.querySelector('.q-couronne'), poids = [...dessin.querySelectorAll('.q-poids:not(.q-but-salle)')], dalles = [...dessin.querySelectorAll('.q-salle')];
  const poser = (k, fini) => { const bord = bordDe(k); heros.setAttribute('transform', 'translate(' + piste(k) + ')'); decor.eclairer(bord, fini); vie.eclairer(bord); couronne.classList.toggle('on', k >= N); poids.forEach((g, n) => g.classList.toggle('on', k >= PORTES[n])); dalles.forEach((g) => g.classList.toggle('on', k >= g.dataset.n)); };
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
  return b;
}
dash.draw('quetes', (el) => {
  const l = quetes(); if (!window.APP || !window.APP.quetes) return;
  if (enMarche) { refaire = true; return; } // on laisse les avatars arriver avant de redessiner
  refaire = false; [reserve, veille, depart].forEach((o) => o.disconnect());
  if (!l.length) return el.replaceChildren(node('p', 'sm-card', 'Ajoute ton poids dans les Réglages pour ouvrir tes quêtes : il sert à fixer les charges de chaque porte.'));
  const carte = node('section', 'sm-card q-monde-entier'); carte.append(...Object.keys(AVENTURES).map((n) => l.find((x) => x.exercice === n)).map(regionDe)); el.replaceChildren(carte);
});
GRAND.addEventListener('change', () => dash.draw('quetes'));
dash.draw('pastille-quetes', (el) => {
  const app = window.APP && window.APP.quetes, n = app ? quetes().filter((q) => q.place > (app.vu(q.exercice) ?? 0)).length : 0;
  el.hidden = !n; el.textContent = n; el.setAttribute('aria-label', ', ' + n + (n > 1 ? ' quêtes ont avancé' : ' quête a avancé'));
});
})();
