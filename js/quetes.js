// Les Quêtes : une aventure par mouvement. Cinq portes (les niveaux Strength Level) et trois salles avant chacune.
(() => {
const N = 20, SVG_T = 'stroke="#090a20" stroke-width="2.5" stroke-linejoin="round"';
const node = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const nb = (v) => String(v).replace('.', ','), kg = (v) => nb(v) + '\u00a0kg', reps = (n) => n + (n > 1 ? '\u00a0reps' : '\u00a0rep');
const quetes = () => dash.data('quetes').data;

// ---- Petits dessins, centrés sur leur pied
const poly = (p, c, plus) => '<polygon points="' + p + '" fill="' + c + '" ' + (plus || SVG_T) + '/>';
const sapin = (a, b) => '<rect x="-3" y="-8" width="6" height="9" fill="#5a3620" ' + SVG_T + '/>' + poly('-17,-7 17,-7 0,-28', a) + poly('-13,-20 13,-20 0,-39', a) + poly('0,-39 5,-29 1,-20 13,-20', b, '') + poly('0,-28 7,-17 2,-7 17,-7', b, '');
const rocher = (a, b) => poly('-20,0 -15,-15 -3,-22 11,-17 20,0', a) + poly('-3,-22 11,-17 20,0 4,0', b, '');
const cristal = (a, b) => poly('-12,0 -16,-15 -9,-24 -3,-12 0,0', a) + poly('-4,0 -7,-24 2,-38 10,-22 7,0', b) + poly('7,0 11,-14 17,-10 15,0', a);
const volcan = poly('-32,0 -10,-38 10,-38 32,0', '#43212d') + poly('10,-38 32,0 6,0 2,-38', '#2f1623', '') + poly('-10,-38 10,-38 7,-22 2,-28 0,-10 -4,-27 -7,-20', '#ff6a2b') + '<circle cx="-2" cy="-48" r="6" fill="#6b4452"/><circle cx="7" cy="-56" r="4" fill="#6b4452"/>';
const colonne = '<rect x="-13" y="-6" width="26" height="6" fill="#d9a441" ' + SVG_T + '/><rect x="-8" y="-42" width="16" height="36" fill="#efe3c8" ' + SVG_T + '/><path d="M-3 -40V-8M3 -40V-8" stroke="#b9a681" stroke-width="2"/><rect x="-13" y="-48" width="26" height="7" fill="#f8b133" ' + SVG_T + '/>';
const nuage = (c) => '<path d="M-22 0Q-30 -12 -16 -15Q-12 -28 2 -22Q16 -28 18 -14Q30 -10 22 0Z" fill="' + c + '" ' + SVG_T + '/>';
const tombe = '<path d="M-13 0V-22Q-13 -34 0 -34T13 -22V0Z" fill="#77749a" ' + SVG_T + '/><path d="M4 -32Q13 -30 13 -22V0H5Z" fill="#5a5780"/><path d="M0 -27V-12M-5 -22H5" stroke="#2b2850" stroke-width="3"/>';
const cierge = '<rect x="-5" y="-20" width="10" height="20" fill="#efe3c8" ' + SVG_T + '/><path d="M0 -36Q7 -27 0 -21Q-7 -27 0 -36Z" fill="#ffb347" ' + SVG_T + '/>';
const crane = '<path d="M-12 -12Q-13 -27 0 -27T12 -12L7 -8V0H-7V-8Z" fill="#e8e2d0" ' + SVG_T + '/><circle cx="-5" cy="-14" r="3.4" fill="#090a20"/><circle cx="5" cy="-14" r="3.4" fill="#090a20"/><path d="M-2 -1V-5M2 -1V-5" stroke="#090a20" stroke-width="2"/>';
const tourelle = '<rect x="-12" y="-36" width="24" height="36" fill="#8b84b8" ' + SVG_T + '/><rect x="3" y="-36" width="9" height="36" fill="#6a639a"/><path d="M-16 -34V-46H-9V-41H-4V-46H4V-41H9V-46H16V-34Z" fill="#a49dd0" ' + SVG_T + '/><path d="M-4 -12V-22Q0 -28 4 -22V-12Z" fill="#ffd766" ' + SVG_T + '/>';
const drapeau = '<path d="M-7 0V-44" stroke="#d9a441" stroke-width="4"/>' + poly('-6,-43 15,-39 9,-30 15,-20 -6,-19', '#e0483e');
const PORTE = '<path d="M-22 10V-16Q-22 -38 0 -38T22 -16V10Z" fill="#8d87b5" ' + SVG_T + '/><path class="q-battant" d="M-13 10V-15Q-13 -28 0 -28T13 -15V10Z" ' + SVG_T + '/><path class="q-verrou" d="M0 -27V10M-13 -9H13" stroke="#090a20" stroke-width="2"/>';
// Le boss change de tête une fois vaincu.
const boss = (c, ko) => '<g transform="translate(0 -12)">' + poly('-22,-18 -36,-44 -12,-32', '#efe3c8') + poly('22,-18 36,-44 12,-32', '#efe3c8') + '<path d="M-28 -8Q-28 -36 0 -36T28 -8Q28 20 0 22T-28 -8Z" fill="' + (ko ? '#6b6890' : c) + '" ' + SVG_T + '/>'
  + (ko ? '<path d="M-17 -16l10 9m0 -9l-10 9M7 -16l10 9m0 -9l-10 9" stroke="#090a20" stroke-width="3.5" stroke-linecap="round"/><path d="M-10 10Q0 2 10 10" fill="none" stroke="#090a20" stroke-width="3"/>' + poly('-16,-36 -18,-56 -8,-46 0,-60 8,-46 18,-56 16,-36', '#ffd766')
    : poly('-18,-18 -5,-10 -16,-6', '#ffe08a') + poly('18,-18 5,-10 16,-6', '#ffe08a') + '<path d="M-14 6H14L9 14L4 7L0 14L-4 7L-9 14Z" fill="#fff7e6" ' + SVG_T + '/>') + '</g>';

const AVENTURES = {
  'Squat': {nom: 'La Quête du Skoit', terre: '#2f7d56', mouvement: 'Back squat', image: 'foret', nuit: '8 26 22', feu: '#ffb347', poussiere: '#d8ff7a', ciel: ['#14463f', '#0d2430'], relief: '#1b5246', boss: '#3f9b58', decor: [sapin('#2f8f5b', '#1f6b48'), sapin('#3da35f', '#2a7a4c'), rocher('#5d6b86', '#434e69'), sapin('#2f8f5b', '#1f6b48')]},
  'Soulevé de terre': {nom: 'Le Donjon du Soulèvement de la Terre', terre: '#7d3a30', mouvement: 'Deadlift', image: 'donjon', nuit: '23 16 29', feu: '#ff8a2b', poussiere: '#ff9a3c', ciel: ['#4a1a1c', '#1a0f1c'], relief: '#5c2622', boss: '#d8452b', decor: [volcan, rocher('#6a4a48', '#4a3238'), cristal('#d98324', '#ffc861'), rocher('#50303a', '#38202b')]},
  'Développé couché': {nom: 'Le Banc des Damnés', terre: '#57408f', mouvement: 'Bench press', image: 'cimetiere', nuit: '20 14 42', feu: '#a566ff', poussiere: '#c9a9ff', ciel: ['#33215c', '#120e2e'], relief: '#402a72', boss: '#8a4fd6', decor: [tombe, cierge, tombe, crane]},
  'Développé militaire': {nom: 'Le Temple d\'Atlas', terre: '#2f6496', mouvement: 'Shoulder press', image: 'temple', nuit: '16 34 70', feu: '#ffb84d', poussiere: '#fff0b8', ciel: ['#2a68a8', '#17305f'], relief: '#3a7cba', boss: '#e0962a', decor: [colonne, nuage('#dcecfb'), colonne, cristal('#d99a22', '#ffe08a')]},
  'Tractions': {nom: 'La Tour de Traction', terre: '#6b4399', mouvement: 'Pull up', image: 'tour', nuit: '34 18 58', feu: '#ff8a5c', poussiere: '#ffa3c7', ciel: ['#5a3a86', '#221a4a'], relief: '#6c489c', boss: '#d64f8e', decor: [tourelle, nuage('#b9a9dc'), drapeau, tourelle]}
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
function habiller(svg, autres) {
  const t = dash.data('titre').data[0], p = dash.data('profil').data[0];
  svg.querySelectorAll('.q-image').forEach((i) => { const g = i.closest('[data-joueur]'), j = g && autres[g.dataset.joueur]; i.setAttribute('href', j ? window.MX_IMG(j.rang, j.avatar) : window.MX_IMG(t ? t.rang : 0, p && p.avatar)); });
}

// ---- Chemin : les portes tombent à chaque virage, avec la place d'écrire à l'intérieur
const L = 360, H = 1000, X = (i) => 180 + 108 * Math.cos(i * Math.PI / 4), POINTS = d3.range(N + 1).map((i) => [X(i), H - 44 - i * 43]);
const TRACE = d3.line().curve(d3.curveCatmullRom)(POINTS);
const LIBRE = d3.range(0, N + 0.01, 0.25).map((i) => [X(i), H - 44 - i * 43]).concat([4, 8, 12, 16, 20].flatMap((i) => [74, 112, 150].map((d) => [POINTS[i][0] + (POINTS[i][0] < 180 ? d : -d), POINTS[i][1]])), [[POINTS[N][0], POINTS[N][1] - 40], [POINTS[N][0], POINTS[N][1] - 80]]);
function decor(a, graine) {
  let g = graine * 97 + 13; const h = () => { g = (g * 16807) % 2147483647; return g / 2147483647; }, poses = [];
  for (let i = 0; i < 700 && poses.length < 34; i++) {
    const x = 22 + h() * (L - 44), y = 56 + h() * (H - 64);
    if (LIBRE.some((p) => Math.abs(p[0] - x) < 38 && Math.abs(p[1] - y + 18) < 38) || poses.some((p) => Math.abs(p[0] - x) < 36 && Math.abs(p[1] - y) < 54)) continue;
    poses.push([x, y]);
  }
  return poses.sort((p, q) => p[1] - q[1]).map(([x, y], i) => '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')">' + a.decor[i % a.decor.length] + '</g>').join('');
}
// Position des flammes dans les décors, donnée par decors/decors.py : [x, y, taille].
const FEUX = {
  cimetiere: {region: [[70,-63.0,1.15],[180,-63.0,1.15],[290,-63.0,1.15],[313.4,112.1,1.0],[105.9,13.6,1.0],[12.1,180.8,1.0],[50.4,-37.9,1.0],[120.8,36.8,1.0]], chemin: [[180,20.2,1.52],[300,20.2,1.52],[35.7,273.4,1.75],[263.1,825.6,1.75],[47.9,836.4,1.75],[305.4,855.5,1.75],[344.7,499.8,1.75],[329.5,906.1,1.75],[19.9,513.4,1.75],[202.1,809.2,1.75],[203.8,139.8,1.75]]},
  donjon: {region: [[70,-63.0,1.15],[180,-63.0,1.15],[290,-63.0,1.15],[68.4,-8.0,1.0],[237.1,40.9,1.0],[291.6,-15.7,1.0],[35.4,-20.0,1.0]], chemin: [[180,20.2,1.52],[300,20.2,1.52],[50.7,903.5,1.75],[338.6,121.6,1.75],[283.5,774.7,1.75],[69.5,323.1,1.75],[93.4,954.2,1.75],[18.4,128.7,1.75],[322.5,69.8,1.75],[252.0,477.3,1.75],[275.4,829.4,1.75]]},
  foret: {region: [[70,-63.0,1.15],[180,-63.0,1.15],[290,-63.0,1.15],[253.1,8.4,1.0],[330.3,115.0,1.0],[164.1,46.0,1.0],[99.2,-17.4,1.0],[16.0,178.3,1.0]], chemin: [[180,20.2,1.52],[300,20.2,1.52],[49.9,616.0,1.75],[63.0,661.9,1.75],[328.9,795.1,1.75],[82.5,569.9,1.75],[325.3,336.3,1.75],[72.9,517.3,1.75],[225.6,809.3,1.75],[310.1,667.3,1.75],[347.1,76.7,1.75]]},
  temple: {region: [[70,-63.0,1.15],[180,-63.0,1.15],[290,-63.0,1.15],[14.1,87.4,1.0],[272.4,-24.4,1.0],[19.3,-16.1,1.0],[179.6,15.7,1.0]], chemin: [[180,20.2,1.52],[300,20.2,1.52],[103.7,301.4,1.75],[322.0,949.6,1.75],[309.6,209.2,1.75],[49.4,664.5,1.75],[38.8,465.5,1.75],[90.2,635.5,1.75],[197.3,929.1,1.75],[25.5,417.7,1.75],[15.0,43.9,1.75]]},
  tour: {region: [[70,-63.0,1.15],[180,-63.0,1.15],[290,-63.0,1.15],[134.2,43.8,1.0],[161.3,47.0,1.0],[183.4,21.4,1.0],[338.6,70.0,1.0]], chemin: [[180,20.2,1.52],[300,20.2,1.52],[19.4,839.3,1.75],[285.9,171.2,1.75],[336.0,131.1,1.75],[134.0,906.5,1.75],[328.1,754.0,1.75],[20.7,459.5,1.75],[276.7,401.3,1.75],[85.3,959.1,1.75],[333.3,250.4,1.75]]}
};
// Halo qui vacille sur chaque flamme allumée, et quelques poussières qui montent (braises, lucioles, âmes...).
const halos = (a, vue, i) => '<radialGradient id="q-feu' + i + '"><stop offset="0" stop-color="' + a.feu + '" stop-opacity=".85"/><stop offset=".35" stop-color="' + a.feu + '" stop-opacity=".3"/><stop offset="1" stop-color="' + a.feu + '" stop-opacity="0"/></radialGradient>' + FEUX[a.image][vue].map(([x, y, s], k) => '<circle class="q-halo" data-x="' + x + '" data-y="' + y + '" cx="' + x + '" cy="' + y + '" r="' + 21 * s + '" fill="url(#q-feu' + i + ')" style="animation-delay:-' + (k * 0.37 % 1.7).toFixed(2) + 's"/>').join('');
const poussieres = (a, haut, n) => d3.range(n).map((k) => '<circle class="q-poussiere" cx="' + (25 + (k * 137) % 315) + '" cy="' + Math.round(haut * (0.25 + (k * 0.618) % 0.75)) + '" r="' + (1.2 + k % 3 * 0.5) + '" fill="' + a.poussiere + '" style="animation-delay:-' + (k * 1.3).toFixed(1) + 's;animation-duration:' + (5 + k % 4) + 's"/>').join('');
// Régions illustrées : la même image éteinte et allumée. L'allumée se dévoile jusqu'à la place du joueur, porte par porte.
const illustration = (a, vue, etat) => 'img/quetes/' + a.image + '-' + vue + '-' + etat + '.webp?v=1';
const couronne = (x, y, k) => '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">' + poly('-16,0 -18,-20 -8,-10 0,-24 8,-10 18,-20 16,0', '#ffd766') + '</g>';
function fondRegion(a, place) {
  const f = node('span', 'q-fond'), x = PISTE[place][0], suivante = PISTE[Math.min(N, (Math.floor(place / 4) + 1) * 4)][0];
  const bord = place === N ? 400 : Math.min(Math.max(x, place >= 4 ? PISTE[place - place % 4][0] + 30 : 0), suivante - (suivante === PISTE[N][0] ? 54 : 32));
  for (const etat of ['sombre', 'allume']) {
    const i = node('img'); i.alt = ''; i.loading = 'lazy'; i.decoding = 'async'; i.width = 1080; i.height = 1020; i.src = illustration(a, 'region', etat);
    if (etat === 'allume') { const m = 'linear-gradient(90deg, #000 ' + (bord - 6) / 3.6 + '%, transparent ' + (bord + 8) / 3.6 + '%)'; i.style.webkitMaskImage = m; i.style.maskImage = m; }
    f.append(i);
  }
  // même repère que l'image : 360 sur 340, le bas de la région au même endroit
  const vie = node('span', 'q-vie'); vie.innerHTML = '<svg viewBox="0 -140 360 340" aria-hidden="true">' + halos(a, 'region', '-' + a.image) + poussieres(a, 190, 7) + '</svg>';
  vie.querySelectorAll('.q-halo').forEach((h) => h.classList.toggle('on', Number(h.dataset.x) < bord)); f.append(vie);
  return f;
}
let enMarche = false, refaire = false;
let ouverte = null, marche = 0; // ouverte : le mouvement dont on regarde le chemin

// ---- La grande carte : les régions s'enchaînent en descendant, le long d'une même route
const PISTE = d3.range(N + 1).map((i) => [40 + i * 14, 88 + 30 * Math.cos(i * Math.PI / 4)]), trait = d3.line().curve(d3.curveCatmullRom);
function plante(a, graine, pris) {
  let s = graine * 131 + 7; const h = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, poses = [];
  for (let i = 0; i < 400 && poses.length < 9; i++) {
    const x = 44 + h() * 300, y = 38 + h() * 146;
    if (PISTE.some((q) => Math.abs(q[0] - x) < 22 && Math.abs(q[1] - y + 12) < 25) || pris.some((q) => Math.abs(q[0] - x) < 34 && Math.abs(q[1] - y + 10) < 34) || poses.some((q) => Math.abs(q[0] - x) < 34 && Math.abs(q[1] - y) < 34)) continue;
    poses.push([x, y]);
  }
  return poses.sort((q, r) => q[1] - r[1]).map(([x, y], i) => '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') scale(.68)">' + a.decor[i % a.decor.length] + '</g>').join('');
}
function regionDe(q, i) {
  const a = AVENTURES[q.exercice], autres = joueurs(q), b = node('button', 'q-region'), t = node('span', 'q-texte'), dessin = node('span', 'q-dessin'), moi = PISTE[q.place];
  b.type = 'button'; b.style.setProperty('--terre', a.terre); b.style.setProperty('--fond', a.ciel[1]); b.onclick = () => { ouverte = q.exercice; dash.draw('quetes'); document.getElementById('q-retour').focus({preventScroll: true}); };
  const titre = node('span', 'q-titre'); titre.append(node('span', 'q-nom', a.nom)); if (q.place > (window.APP.quetes.vu(q.exercice) ?? 0)) titre.append(node('span', 'q-neuf', 'Nouveau'));
  t.append(titre, node('span', 'q-but', objectif(q)), node('span', 'q-qui', a.mouvement + (autres.length ? ' · ' + rivalite(q, autres) : '')));
  // les autres marchent sous le chemin ; deux noms trop proches se mettent sur deux lignes
  let x0 = -99, bas = 0; const pions = autres.map((j, k) => ({...j, k})).sort((m, n) => m.place - n.place).map((j) => { const [x, y] = PISTE[j.place]; bas = x - x0 < 46 ? (bas + 1) % 2 : 0; x0 = x; return {...j, x, y, bas: 142 + bas * 32}; });
  dessin.innerHTML = '<svg viewBox="0 0 360 200" aria-hidden="true">' + (a.image ? (q.place === N ? couronne(PISTE[N][0], PISTE[N][1] - 30, .8) : '') : plante(a, i + 1, [moi && [moi[0], moi[1] - 24], ...pions.map((p) => [p.x, p.bas])])
    + '<g fill="none" stroke-linecap="round"><path d="M18 118H40" stroke="#090a20" stroke-width="13"/><path d="' + trait(PISTE) + '" stroke="#090a20" stroke-width="13"/><path d="M18 118H40" stroke="#e7cf95" stroke-width="7"/><path d="' + trait(PISTE) + '" stroke="#cfc8e8" stroke-width="7"/>' + (q.place ? '<path d="' + trait(PISTE.slice(0, q.place + 1)) + '" stroke="#f8b133" stroke-width="7"/>' : '') + '</g>'
    + [4, 8, 12, 16].map((n) => '<g transform="translate(' + PISTE[n] + ') scale(.6)" class="q-porte' + (q.place >= n ? ' on' : '') + '">' + PORTE + '</g>').join('') + '<g transform="translate(' + PISTE[N][0] + ' ' + (PISTE[N][1] + 4) + ') scale(.85)">' + boss(a.boss, q.place === N) + '</g>')
    + pions.map((p) => '<g data-joueur="' + p.k + '" transform="translate(' + p.x + ' ' + p.bas + ')"><path d="M0 ' + (p.y - p.bas) + 'V-12" stroke="#ab7bf5" stroke-width="3" stroke-dasharray="3 4"/>' + visage('q-w' + i + '-' + p.k, 11, '#ab7bf5') + '<text y="25" text-anchor="middle"></text></g>').join('')
    + '<g transform="translate(' + moi[0] + ' ' + moi[1] + ')"><path d="M0 -3L-7 -13H7Z" fill="#f8b133" ' + SVG_T + '/><g transform="translate(0 -27)">' + visage('q-m' + i, 17) + '</g></g></svg>';
  dessin.querySelectorAll('[data-joueur]').forEach((g) => { g.querySelector('text').textContent = autres[g.dataset.joueur].nom; });
  habiller(dessin, autres); if (a.image) { b.classList.add('q-illustree'); b.style.setProperty('--nuit', a.nuit); b.append(fondRegion(a, q.place)); } b.append(t, dessin); return b;
}
function monde(el, liste) { const carte = node('section', 'sm-card q-monde-entier'); carte.append(...liste.map(regionDe)); el.replaceChildren(carte); }
// Les autres joueurs : au-dessus de leur case, ou à côté si elle est déjà prise.
function pions(q, autres) {
  const pris = {[q.place]: 1};
  return autres.map((j, k) => {
    const rang = pris[j.place] = (pris[j.place] || 0) + 1, [x, y] = POINTS[j.place], n = rang - 1, vers = x < 180 ? 1 : -1, dx = n * 46 * vers, large = 14 + j.nom.length * 7.6;
    return '<g data-joueur="' + k + '" class="q-autre" transform="translate(' + (x + dx) + ' ' + y + ')">' + (n ? '' : '<path d="M0 -4L-7 -14H7Z" fill="#ab7bf5" ' + SVG_T + '/>') + '<g transform="translate(0 -27)">' + visage('q-a' + k, 15, '#ab7bf5') + '</g><rect x="' + -large / 2 + '" y="-16" width="' + large + '" height="17" rx="8" fill="#0a0c22"/><text y="-3" text-anchor="middle"></text></g>';
  }).reverse().join('');
}
function chemin(el, q) {
  const a = AVENTURES[q.exercice], app = window.APP.quetes, visible = !el.closest('.sm-page').hidden, vu = Math.min(app.vu(q.exercice) ?? 0, q.place), portes = [4, 8, 12, 16, 20], autres = joueurs(q);
  const retour = node('button', 'sm-link', '‹ Toutes les quêtes'), carte = node('section', 'sm-card q-chemin'), tete = node('div', 'q-tete'), monde = node('div', 'q-monde'); retour.type = 'button'; retour.id = 'q-retour';
  retour.onclick = () => { const id = Object.keys(AVENTURES).indexOf(ouverte); ouverte = null; enMarche = false; cancelAnimationFrame(marche); dash.draw('quetes'); const c = el.querySelectorAll('.q-region')[id]; if (c) c.focus(); };
  tete.append(node('h2', 'q-nom', a.nom), node('div', 'sm-note', a.mouvement + (q.actuel == null ? '' : ' · Ton max : ' + valeur(q, q.actuel))), node('p', 'q-but', objectif(q)));
  if (autres.length) tete.append(node('p', 'q-rival', rivalite(q, autres)));
  if (q.exemple) tete.append(node('p', 'sm-note', 'Par exemple ' + kg(q.exemple) + ' × 5 reps.'));
  monde.innerHTML = '<svg viewBox="0 0 ' + L + ' ' + H + '" role="img"><defs><linearGradient id="q-ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a.ciel[0] + '"/><stop offset="1" stop-color="' + a.ciel[1] + '"/></linearGradient>' + (a.image ? '<linearGradient id="q-fondu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="q-lumiere" maskUnits="userSpaceOnUse" x="0" y="0" width="' + L + '" height="' + H + '"><g class="q-lueur"><rect y="-30" width="' + L + '" height="30.5" fill="url(#q-fondu)"/><rect width="' + L + '" height="' + 2 * H + '" fill="#fff"/></g></mask>' : '') + '</defs><rect width="' + L + '" height="' + H + '" fill="url(#q-ciel)"/>'
    + (a.image ? ['sombre', 'allume'].map((e) => '<image width="' + L + '" height="' + H + '" href="' + illustration(a, 'chemin', e) + '"' + (e === 'allume' ? ' mask="url(#q-lumiere)"' : '') + '/>').join('') + halos(a, 'chemin', '') + poussieres(a, H, 16) : '<g fill="' + a.relief + '" opacity=".5">'
    + [130, 340, 550, 760].map((y) => '<path d="M0 ' + y + 'Q100 ' + (y - 60) + ' 200 ' + (y - 8) + 'T360 ' + (y - 40) + 'V' + (y + 80) + 'Q250 ' + (y + 120) + ' 150 ' + (y + 75) + 'T0 ' + (y + 110) + 'Z"/>').join('') + '</g>' + decor(a, Object.keys(AVENTURES).indexOf(q.exercice) + 1))
    + '<g fill="none" stroke-linecap="round"><path class="q-ombre" d="' + TRACE + '" stroke="#090a20" stroke-width="20"/><path class="q-sentier" d="' + TRACE + '" stroke="#5b5784" stroke-width="13"/><path class="q-fait" d="' + TRACE + '" stroke="#f8b133" stroke-width="13"/></g>'
    + POINTS.map(([x, y], i) => (i % 4 || !i ? '<circle class="q-case" data-y="' + y + '" cx="' + x + '" cy="' + y + '" r="' + (a.image ? 5 : i ? 8 : 12) + '" stroke="#090a20" stroke-width="3"/>' : '')).join('')
    + portes.map((c, k) => { const [x, y] = POINTS[c], g = x < 180, large = 104; return '<g class="q-porte" data-y="' + y + '" transform="translate(' + x + ' ' + y + ')">' + (a.image ? (c === N ? '<g class="q-ko">' + couronne(0, -50, 1.2) + '</g>' : '') : c === N ? '<g class="q-boss">' + boss(a.boss, false) + '</g><g class="q-ko">' + boss(a.boss, true) + '</g>' : PORTE)
      + '<g transform="translate(' + (g ? 60 : -60 - large) + ' -26)"><rect width="' + large + '" height="38" rx="9" fill="#0a0c22" stroke="#4a4d8f" stroke-width="2"/><text x="' + large / 2 + '" y="16" text-anchor="middle" class="q-niv">' + niveauDe(k) + '</text><text x="' + large / 2 + '" y="31" text-anchor="middle" class="q-kg">' + valeur(q, q.portes[k]) + '</text></g></g>'; }).join('')
    + pions(q, autres) + '<g class="q-heros"><path d="M0 -4L-9 -18H9Z" fill="#f8b133" ' + SVG_T + '/><g transform="translate(0 -34)">' + visage('q-vh', 22) + '</g></g></svg>';
  carte.append(tete, monde); carte.classList.toggle('q-illustre', !!a.image); el.replaceChildren(retour, carte);
  const svg = monde.firstChild, trace = svg.querySelector('.q-sentier'), fait = svg.querySelector('.q-fait'), heros = svg.querySelector('.q-heros'), lueur = svg.querySelector('.q-lueur'), long = trace.getTotalLength(); habiller(svg, autres);
  svg.querySelectorAll('.q-autre').forEach((g) => { g.querySelector('text').textContent = autres[g.dataset.joueur].nom; });
  svg.setAttribute('aria-label', a.nom + ' : case ' + q.place + ' sur ' + N + '. Portes : ' + portes.map((c, k) => niveauDe(k) + ' à ' + valeur(q, q.portes[k]) + (q.place >= c ? ', franchie' : '')).join(' ; ') + '.' + (autres.length ? ' Autres joueurs : ' + autres.map((j) => j.nom + ', case ' + j.place).join(' ; ') + '.' : ''));
  // le sentier monte toujours : on retrouve chaque case par sa hauteur
  const longueur = (i) => { if (!i) return 0; if (i === N) return long; let lo = 0, hi = long; for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (trace.getPointAtLength(m).y > POINTS[i][1]) lo = m; else hi = m; } return lo; };
  fait.style.strokeDasharray = long + ' ' + long;
  const poser = (d) => {
    const p = trace.getPointAtLength(d); fait.style.strokeDashoffset = long - d; fait.style.opacity = d > 0 ? 1 : 0; heros.setAttribute('transform', 'translate(' + p.x + ' ' + p.y + ')');
    let clair = 0;
    if (lueur) { // une porte s'éclaire d'un coup quand on l'atteint, jamais avant
      const n = portes.filter((c) => POINTS[c][1] >= p.y - 2).length, y = Math.max(Math.min(p.y - 5, n ? POINTS[portes[n - 1]][1] - 48 : H), n < 5 ? POINTS[portes[n]][1] + 36 : -40);
      clair = n === 5 ? -40 : y; lueur.setAttribute('transform', 'translate(0 ' + clair + ')');
    }
    svg.querySelectorAll('[data-y]').forEach((x) => x.classList.toggle('on', Number(x.dataset.y) >= (x.classList.contains('q-halo') ? clair : p.y - 2)));
  };
  const montrer = () => { const r = heros.getBoundingClientRect(); window.scrollBy({top: r.top - window.innerHeight * 0.55, behavior: 'instant'}); };
  const fin = longueur(q.place), debut = longueur(vu); cancelAnimationFrame(marche);
  if (visible && app.vu(q.exercice) !== q.place) { app.voir(q.exercice, q.place); dash.draw('pastille-quetes'); }
  if (!visible || q.place === vu || calme()) { poser(fin); return montrer; }
  const t0 = performance.now() + 600, duree = Math.min(4500, 700 * (q.place - vu) + 500); poser(debut);
  const avancer = (now) => {
    const k = Math.max(0, Math.min(1, (now - t0) / duree)); poser(debut + (fin - debut) * d3.easeCubicInOut(k)); if (k > 0 && k < 1) montrer();
    if (k < 1) { marche = requestAnimationFrame(avancer); return; }
    enMarche = false; if (refaire) dash.draw('quetes');
  };
  enMarche = true; marche = requestAnimationFrame(avancer); return montrer;
}
let montree = null;
dash.draw('quetes', (el) => {
  const l = quetes(); if (!window.APP || !window.APP.quetes) return;
  if (enMarche) { refaire = true; return; } // on laisse l'avatar arriver avant de redessiner
  refaire = false;
  if (!l.length) return el.replaceChildren(node('p', 'sm-card', 'Ajoute ton poids dans les Réglages pour ouvrir tes quêtes : il sert à fixer les charges de chaque porte.'));
  const q = ouverte && l.find((x) => x.exercice === ouverte);
  if (q) { const montrer = chemin(el, q); if (montree !== ouverte) montrer(); montree = ouverte; return; }
  montree = null; monde(el, Object.keys(AVENTURES).map((n) => l.find((x) => x.exercice === n)));
});
dash.draw('pastille-quetes', (el) => {
  const app = window.APP && window.APP.quetes, n = app ? quetes().filter((q) => q.place > (app.vu(q.exercice) ?? 0)).length : 0;
  el.hidden = !n; el.textContent = n; el.setAttribute('aria-label', ', ' + n + (n > 1 ? ' quêtes ont avancé' : ' quête a avancé'));
});
})();
