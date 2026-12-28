// Tout ce qui se dessine à l'écran.
(() => {
const GOAL_S30 = 8;
const fr = d3.formatLocale({decimal: ',', thousands: '\u202f', grouping: [3], currency: ['', ' €']});
const fmt1 = fr.format(',.1~f');
const fmt0 = fr.format(',d');
const pct = (v) => (v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '±') + fmt0(Math.abs(v)) + ' %');
const pctClass = (v) => (v == null || v === 0 ? 'sm-flat' : v > 0 ? 'sm-up' : 'sm-down');
const moisFr = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const dateFr = (iso) => { const [y, m, d] = iso.split('-').map(Number); return d + ' ' + moisFr[m - 1] + ' ' + y; };
window.MX = {lift: 'Squat', zone: 'poitrine', rang: null};
document.querySelectorAll('.sm').forEach((el) => { el.style.setProperty('--sm-accent', MXC[0]); });

function kpi(name, field, f, colorize) {
  dash.draw(name, (el) => {
    const k = dash.data('kpis');
    if (k.status !== 'loading') el.classList.remove('dash-skeleton');
    const ok = k.status === 'ok' && k.data && k.data.length;
    const v = ok ? k.data[0][field] : null;
    el.textContent = ok ? f(v) : '—';
    if (colorize) { el.classList.remove('sm-up', 'sm-down', 'sm-flat'); if (ok) el.classList.add(pctClass(v)); }
  });
}
kpi('k-s30', 'seances_30j', fmt0);
kpi('k-s30-lead', 'seances_30j', fmt0);
kpi('k-s30pct', 'evol_seances_pct', pct, true);
kpi('year', 'annee', String);
kpi('k-year', 'seances_annee', fmt0);
kpi('k-hours', 'heures_annee', fmt1);
kpi('k-groups', 'groupes_7j', fmt0);
kpi('k-sets-lead', 'series_sem_4s', fmt1);
kpi('k-last', 'jours_depuis', fmt0);
dash.draw('goal-s30', (el) => { el.textContent = String(GOAL_S30); });

function ring(name, field, goal) {
  dash.draw(name, (el) => {
    const k = dash.data('kpis');
    const v = k.status === 'ok' && k.data && k.data.length ? Number(k.data[0][field]) || 0 : 0;
    const frac = Math.max(0, Math.min(1, v / goal));
    const R = 36, C = 2 * Math.PI * R;
    el.replaceChildren();
    const svg = d3.select(el).append('svg').attr('viewBox', '0 0 84 84').attr('role', 'img')
      .attr('aria-label', fmt1(v) + ' sur un objectif de ' + goal);
    svg.append('circle').attr('cx', 42).attr('cy', 42).attr('r', R).style('fill', 'none').style('stroke', 'var(--color-border-line)').style('stroke-width', 8);
    const arc = svg.append('circle').attr('cx', 42).attr('cy', 42).attr('r', R).attr('transform', 'rotate(-90 42 42)')
      .style('fill', 'none').style('stroke', frac >= 1 ? 'var(--color-ok)' : MXC[0]).style('stroke-width', 8).style('stroke-linecap', 'round')
      .style('stroke-dasharray', C).style('stroke-dashoffset', C * (1 - frac));
    if (frac === 0) arc.style('stroke-opacity', 0);
    if (!el.dataset.anim && frac > 0 && window.matchMedia && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      el.dataset.anim = '1';
      arc.style('stroke-dashoffset', C).transition().duration(900).ease(d3.easeCubicOut).style('stroke-dashoffset', C * (1 - frac));
    }
  });
}
ring('ring-groups-arc', 'groupes_7j', 6);
ring('ring-s30-arc', 'seances_30j', GOAL_S30);

document.querySelectorAll('#lift-select').forEach((sel) => {
  sel.addEventListener('change', () => { window.MX.lift = sel.value; dash.draw('chart-progress'); });
});

const COURTS = window.MX_COURT, court = (n) => COURTS[n] || n;
function emptyRow(tb, cols, st, msg) {
  const tr = document.createElement('tr'); const td = document.createElement('td');
  td.colSpan = cols; td.className = 'sm-empty';
  td.textContent = st === 'error' ? 'Impossible de charger ces données.' : (msg || '—');
  tr.appendChild(td); tb.replaceChildren(tr);
}


dash.draw('force-body', (tb) => {
  const d = dash.data('lift_delta');
  const l = dash.data('lifts');
  if (d.status !== 'ok' || !d.data) return emptyRow(tb, 4, d.status);
  if (!d.data.length) return emptyRow(tb, 4, 'ok', 'Aucune séance cette année.');
  const parse = d3.timeParse('%Y-%m-%d');
  tb.replaceChildren(...d.data.map((r) => {
    const tr = document.createElement('tr');
    const td1 = document.createElement('td'); td1.textContent = court(r.exercice);
    const td2 = document.createElement('td');
    const year = l.status === 'ok' && l.data && l.data.length ? l.data[l.data.length - 1].date.slice(0, 4) : null;
    const pts = year ? l.data.filter((p) => p.exercice === r.exercice && p.date.slice(0, 4) === year) : [];
    if (pts.length > 1) {
      const svg = d3.select(td2).append('svg').attr('class', 'sm-spark').attr('viewBox', '0 0 80 26').attr('role', 'img')
        .attr('aria-label', 'Tendance du 1RM estimé sur ' + pts.length + ' séances');
      const x = d3.scaleTime().domain(d3.extent(pts, (p) => parse(p.date))).range([3, 77]);
      const ext = d3.extent(pts, (p) => p.e1rm_kg);
      const y = d3.scaleLinear().domain(ext[0] === ext[1] ? [ext[0] - 1, ext[1] + 1] : ext).range([23, 3]);
      const up = (r.evolution_pct || 0) >= 0;
      svg.append('path').datum(pts).attr('d', d3.line().x((p) => x(parse(p.date))).y((p) => y(p.e1rm_kg)))
        .style('fill', 'none').style('stroke', up ? 'var(--color-ok)' : 'var(--color-bad)').style('stroke-width', 1.6).style('stroke-linejoin', 'round');
      const lp = pts[pts.length - 1];
      svg.append('circle').attr('cx', x(parse(lp.date))).attr('cy', y(lp.e1rm_kg)).attr('r', 2.4).style('fill', up ? 'var(--color-ok)' : 'var(--color-bad)');
    } else {
      td2.className = 'sm-flat'; td2.textContent = pts.length === 1 ? '1 séance' : '—';
    }
    const td3 = document.createElement('td'); td3.className = 'num'; td3.textContent = fmt1(r.actuel_kg);
    const td4 = document.createElement('td'); td4.className = 'num ' + pctClass(r.evolution_pct); td4.textContent = r.evolution_pct == null ? '—' : pct(r.evolution_pct);
    tr.append(td1, td2, td3, td4);
    return tr;
  }));
});

dash.draw('muscle-body', (tb) => {
  const d = dash.data('muscles');
  if (d.status !== 'ok' || !d.data) return emptyRow(tb, 3, d.status);
  const max = Math.max(1, d3.max(d.data, (r) => r.series_28j) || 0);
  const sorted = [...d.data].sort((a, b) => d3.descending(a.series_28j, b.series_28j) || d3.descending(a.series_28j_prec, b.series_28j_prec));
  tb.replaceChildren(...sorted.map((r) => {
    const tr = document.createElement('tr');
    const td1 = document.createElement('td');
    td1.appendChild(document.createTextNode(r.groupe));
    const meter = document.createElement('div'); meter.className = 'sm-meter';
    const bar = document.createElement('span'); bar.style.width = (r.series_28j / max * 100) + '%'; bar.style.background = MXC[0];
    meter.appendChild(bar); td1.appendChild(meter);
    const td2 = document.createElement('td'); td2.className = 'num'; td2.textContent = fmt0(r.series_28j);
    const td3 = document.createElement('td'); td3.className = 'num';
    if (r.evolution_pct == null) { td3.textContent = r.series_28j > 0 ? 'nouveau' : '—'; td3.classList.add(r.series_28j > 0 ? 'sm-up' : 'sm-flat'); }
    else { td3.textContent = pct(r.evolution_pct); td3.classList.add(pctClass(r.evolution_pct)); }
    tr.append(td1, td2, td3);
    return tr;
  }));
});

function tipFor(box) {
  let tip = box.querySelector('.sm-tip');
  if (!tip) { tip = document.createElement('div'); tip.className = 'sm-tip'; tip.hidden = true; box.appendChild(tip); }
  return tip;
}
function showTip(box, tip, lines, x, y) {
  tip.replaceChildren(...lines.map(([k, v]) => {
    const d = document.createElement('div');
    if (k) { const s = document.createElement('span'); s.className = 'k'; s.textContent = k + ' '; d.appendChild(s); }
    d.appendChild(document.createTextNode(v));
    return d;
  }));
  tip.hidden = false;
  const bw = box.clientWidth, tw = tip.offsetWidth;
  tip.style.left = Math.max(0, Math.min(bw - tw, x - tw / 2)) + 'px';
  tip.style.top = Math.max(0, y - tip.offsetHeight - 10) + 'px';
}
function placeholder(el, st, msg) {
  if (st !== 'loading') el.classList.remove('dash-skeleton');
  const p = document.createElement('div');
  p.className = 'sm-empty';
  p.textContent = st === 'error' ? 'Impossible de charger ces données.' : (msg || '—');
  el.replaceChildren(p);
}

dash.draw('calendar', (el) => {
  const d = dash.data('days');
  if (d.status !== 'ok' || !d.data) return placeholder(el, d.status);
  el.classList.remove('dash-skeleton');
  el.replaceChildren();
  const W = el.clientWidth || 320;
  const left = 22, top = 16, gap = 3;
  let cols = 53;
  let cell = Math.floor((W - left) / cols) - gap;
  if (cell < 9) { cell = 9; cols = Math.max(8, Math.floor((W - left) / (cell + gap))); }
  cell = Math.min(cell, 16);
  const H = top + 7 * (cell + gap);
  const day = d3.timeFormat('%Y-%m-%d');
  const byDate = new Map(d.data.map((r) => [r.date, r]));
  const today = d3.timeDay.floor(new Date());
  const start = d3.timeMonday.offset(d3.timeMonday.floor(today), -(cols - 1));
  const days = d3.timeDay.range(start, d3.timeDay.offset(today, 1));
  const maxMin = Math.max(30, d3.max(d.data, (r) => r.minutes) || 0);
  const shown = days.filter((t) => byDate.has(day(t))).length;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img')
    .attr('aria-label', 'Calendrier des ' + cols + ' dernières semaines : ' + shown + ' jours d\'entraînement');
  const col = (t) => d3.timeMonday.count(start, t);
  const row = (t) => (t.getDay() + 6) % 7;
  ['L', '', 'M', '', 'V', '', ''].forEach((s, i) => { if (s) svg.append('text').attr('x', 0).attr('y', top + i * (cell + gap) + cell * 0.8).text(s); });
  let lastM = -1;
  for (const t of days) {
    if (row(t) === 0 && t.getMonth() !== lastM && t.getDate() <= 7) {
      lastM = t.getMonth();
      if (left + col(t) * (cell + gap) < W - 24) svg.append('text').attr('x', left + col(t) * (cell + gap)).attr('y', 11).text(moisFr[t.getMonth()].replace('.', ''));
    }
  }
  const tip = tipFor(el);
  svg.append('g').selectAll('rect').data(days).join('rect')
    .attr('x', (t) => left + col(t) * (cell + gap)).attr('y', (t) => top + row(t) * (cell + gap))
    .attr('width', cell).attr('height', cell).attr('rx', 2.5)
    .style('fill', (t) => (byDate.has(day(t)) ? MXC[0] : 'var(--color-border-line)'))
    .style('fill-opacity', (t) => { const r = byDate.get(day(t)); return r ? 0.35 + 0.65 * Math.min(1, r.minutes / maxMin) : 0.6; })
    .on('pointerenter', (ev, t) => {
      const r = byDate.get(day(t));
      const sc = el.clientWidth / W;
      showTip(el, tip, r ? [['', dateFr(day(t))], ['', r.noms], ['Durée', fmt0(r.minutes) + ' min']] : [['', dateFr(day(t))], ['', 'Repos']], (left + col(t) * (cell + gap) + cell / 2) * sc, (top + row(t) * (cell + gap)) * sc);
    })
    .on('pointerleave', () => { tip.hidden = true; });
});

dash.draw('legend-volume', (el) => {
  el.replaceChildren(...window.MX_PATTERNS.map((p, i) => {
    const span = document.createElement('span');
    const sw = document.createElement('i'); sw.style.background = MXC[i];
    span.append(sw, document.createTextNode(p[1]));
    return span;
  }));
});

dash.draw('chart-volume', (el) => {
  const d = dash.data('weekly');
  if (d.status !== 'ok' || !d.data) return placeholder(el, d.status);
  el.classList.remove('dash-skeleton');
  el.replaceChildren();
  const rows = d.data;
  const keys = window.MX_PATTERNS.map((p) => p[0]);
  const W = el.clientWidth || 320, H = 220, m = {t: 12, r: 8, b: 28, l: 30};
  const x = d3.scaleBand().domain(rows.map((r) => r.semaine)).range([m.l, W - m.r]).padding(0.3);
  const y = d3.scaleLinear().domain([0, Math.max(10, d3.max(rows, (r) => r.total) || 0)]).nice().range([H - m.b, m.t]);
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img')
    .attr('aria-label', 'Séries de travail par semaine et par type de mouvement sur 12 semaines');
  svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(-(W - m.l - m.r)).tickFormat(d3.format('d'))).call((g) => g.select('.domain').remove());
  const xa = svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickSize(0).tickPadding(8).tickFormat((s) => { const [, mm, dd] = s.split('-').map(Number); return dd + '/' + mm; }));
  const every = Math.ceil(rows.length / Math.max(1, Math.floor((W - m.l - m.r) / 38)));
  xa.selectAll('.tick').attr('display', (_, i) => (i % every === 0 ? null : 'none'));
  d3.stack().keys(keys)(rows).forEach((layer, i) => {
    svg.append('g').style('fill', MXC[i]).selectAll('rect').data(layer).join('rect')
      .attr('x', (p) => x(p.data.semaine)).attr('width', x.bandwidth()).attr('y', (p) => y(p[1])).attr('height', (p) => y(p[0]) - y(p[1]));
  });
  const tip = tipFor(el);
  svg.append('g').selectAll('rect').data(rows).join('rect')
    .attr('x', (r) => x(r.semaine) - x.step() * x.paddingInner() / 2).attr('width', x.step()).attr('y', m.t).attr('height', H - m.t - m.b).style('fill', 'transparent')
    .on('pointerenter pointermove', (ev, r) => {
      const sc = el.clientWidth / W;
      showTip(el, tip, [['Semaine du', dateFr(r.semaine)], ...window.MX_PATTERNS.map((p) => [p[1], fmt0(r[p[0]])]), ['Total', fmt0(r.total)]], (x(r.semaine) + x.bandwidth() / 2) * sc, y(r.total) * sc);
    })
    .on('pointerleave', () => { tip.hidden = true; });
});

dash.draw('chart-progress', (el) => {
  const d = dash.data('lifts');
  if (d.status !== 'ok' || !d.data) return placeholder(el, d.status);
  el.classList.remove('dash-skeleton');
  const lift = window.MX.lift;
  const rows = d.data.filter((r) => r.exercice === lift);
  if (!rows.length) return placeholder(el, 'ok', 'Aucune série enregistrée sur cet exercice.');
  el.replaceChildren();
  const parse = d3.timeParse('%Y-%m-%d');
  const pts = rows.map((r) => ({...r, t: parse(r.date)}));
  const W = el.clientWidth || 320, H = 240, m = {t: 14, r: 14, b: 28, l: 38};
  let [t0, t1] = d3.extent(pts, (p) => p.t);
  if (+t0 === +t1) { t0 = d3.timeDay.offset(t0, -15); t1 = d3.timeDay.offset(t1, 15); }
  const x = d3.scaleTime().domain([t0, t1]).range([m.l, W - m.r]);
  const [lo, hi] = d3.extent(pts, (p) => p.e1rm_kg);
  const y = d3.scaleLinear().domain([Math.max(0, lo * 0.9), hi * 1.05]).nice().range([H - m.b, m.t]);
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', '1RM estimé au fil des séances pour ' + lift);
  const gid = 'smg' + Math.random().toString(36).slice(2, 7);
  const lg = svg.append('defs').append('linearGradient').attr('id', gid).attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1);
  lg.append('stop').attr('offset', '0%').style('stop-color', MXC[0]).style('stop-opacity', 0.25);
  lg.append('stop').attr('offset', '100%').style('stop-color', MXC[0]).style('stop-opacity', 0);
  svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(-(W - m.l - m.r))).call((g) => g.select('.domain').remove());
  const fmtX = (t) => moisFr[t.getMonth()].replace('.', '') + ' ' + String(t.getFullYear()).slice(2);
  svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(Math.max(2, Math.floor((W - m.l - m.r) / 80))).tickSize(0).tickPadding(8).tickFormat(fmtX));
  svg.append('path').datum(pts).attr('d', d3.area().x((p) => x(p.t)).y0(H - m.b).y1((p) => y(p.e1rm_kg))).style('fill', `url(#${gid})`);
  svg.append('path').datum(pts).attr('d', d3.line().x((p) => x(p.t)).y((p) => y(p.e1rm_kg))).style('fill', 'none').style('stroke', MXC[0]).style('stroke-width', 2.5);
  const dots = svg.append('g').selectAll('circle').data(pts).join('circle').attr('cx', (p) => x(p.t)).attr('cy', (p) => y(p.e1rm_kg)).attr('r', 3.5).style('fill', 'var(--color-panel)').style('stroke', MXC[0]).style('stroke-width', 2);
  const tip = tipFor(el);
  svg.append('rect').attr('x', m.l).attr('y', m.t).attr('width', W - m.l - m.r).attr('height', H - m.t - m.b).style('fill', 'transparent')
    .on('pointerenter pointermove', (ev) => {
      const [px] = d3.pointer(ev, svg.node());
      const sc = el.clientWidth / W;
      const p = pts.reduce((a, b) => (Math.abs(x(b.t) - px) < Math.abs(x(a.t) - px) ? b : a));
      dots.attr('r', (q) => (q === p ? 6 : 3.5)).style('fill', (q) => (q === p ? MXC[0] : 'var(--color-panel)'));
      showTip(el, tip, [['', dateFr(p.date)], ['Série', fmt1(p.charge_kg) + ' kg × ' + p.reps], ['1RM est.', fmt1(p.e1rm_kg) + ' kg']], x(p.t) * sc, y(p.e1rm_kg) * sc);
    })
    .on('pointerleave', () => { tip.hidden = true; dots.attr('r', 3.5).style('fill', 'var(--color-panel)'); });
});

const rowsOf = (id) => { const d = dash.data(id); return d.status === 'ok' && d.data ? d.data : []; };
const perf = (kg, reps) => (kg == null ? reps + ' reps' : fmt1(kg) + '\u00a0kg\u00a0×\u00a0' + reps);
const jourFr = (iso) => { const [, m, d] = iso.split('-').map(Number); return d + ' ' + moisFr[m - 1]; };
const node = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const noteTractions = (g) => {
  if (g.actuel_kg == null) return 'Pas de traction sur 12 mois';
  const serie = 'Meilleure série : ' + g.serie_reps + (g.serie_reps > 1 ? ' reps' : ' rep') + (g.serie_kg ? ' avec ' + fmt1(g.serie_kg) + ' kg de lest' : ' au poids du corps');
  if (!g.suivant) return serie + ', palier maximal';
  const reps = Math.max(1, Math.ceil((Number(g.paliers.split(';')[g.rang]) / g.poids_corps_kg - 1) * 30));
  return serie + '. Pour « ' + g.suivant + '\u00a0»\u00a0: ' + reps + (reps > 1 ? ' reps' : ' rep') + ' au poids du corps';
};
dash.draw('levels', (el) => {
  const d = dash.data('levels');
  if (d.status !== 'ok' || !d.data) return placeholder(el, d.status);
  if (!d.data.length) return placeholder(el, 'ok', 'Il manque ton poids ou des séries récentes.');
  el.replaceChildren(...d.data.map((g) => {
    const box = node('div', 'sm-goal'), top = node('div', 'sm-goal-top');
    top.append(node('b', '', court(g.exercice)), node('span', 'sm-goal-kg', g.niveau));
    const m = node('div', 'sm-meter'), bar = node('span');
    bar.style.width = g.part_pct + '%'; bar.style.background = MXC[0]; m.appendChild(bar);
    box.append(top, m, node('div', 'sm-note', g.exercice === 'Tractions' ? noteTractions(g) : g.actuel_kg == null ? 'Pas de série de 12 reps ou moins sur 12 mois' : g.suivant ? fmt1(g.actuel_kg) + ' kg, encore ' + fmt1(g.reste_kg) + ' kg pour « ' + g.suivant + ' »' : fmt1(g.actuel_kg) + ' kg, palier maximal'));
    return box;
  }));
});
dash.draw('avatar-mini', (el) => { const t = rowsOf('titre')[0]; el.replaceChildren(...(t ? [portrait(t.rang, 'Ton avatar, ' + t.titre), window.MX_DECOR(window.MX_AMBIANCE((rowsOf('profil')[0] || {}).ambiance, (rowsOf('hero')[0] || {niveau: 1}).niveau))] : [])); });
dash.draw('serie-mini', (el) => { const r = rowsOf('streak')[0]; el.textContent = !r || !r.semaines ? 'Deux séances lancent une nouvelle série.' : r.semaines + (r.semaines > 1 ? ' semaines d\'affilée.' : ' semaine validée.') + (r.reste ? ' Encore ' + r.reste + (r.reste > 1 ? ' séances' : ' séance') + ' pour prolonger.' : ' C\'est prolongé.'); });
dash.draw('quests', (el) => el.replaceChildren(...rowsOf('quests').map((q) => {
  const ok = q.fait >= q.cible, b = node('div', 'b-tache' + (ok ? ' on' : '')), c = node('span', 'b-jauge');
  for (let i = 0; i < q.cible; i++) c.append(node('i', i < q.fait ? 'on' : ''));
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', q.fait + ' sur ' + q.cible);
  b.append(node('span', 'b-tache-nom', q.quete), node('b', '', /XP/.test(q.bonus) ? q.bonus : ''), c, node('small', '', ok ? 'Accomplie' : q.fait + ' sur ' + q.cible)); return b;
})));
dash.draw('bilan-ligne', (el) => { const b = rowsOf('bilan')[0]; el.textContent = b ? b.seance + ', ' + b.minutes + ' min, le ' + jourFr(b.date) + ' : +' + b.xp + ' XP.' : '—'; });
dash.draw('bilan-court', (el) => el.replaceChildren(...rowsOf('bilan').map((x) => {
  const b = node('div', 'b-res ' + x.etat); b.append(node('span', '', court(x.exercice)), node('b', '', perf(x.charge_kg, x.reps)), node('em', '', x.record ? 'Record' : ({hausse: 'En hausse', stable: 'Pareil', baisse: 'En baisse', nouveau: 'Nouveau'})[x.etat])); return b;
})));
// Une manche de barre olympique de 20 kg, avec les disques à mettre de chaque côté
const DISQUES = [[25, '#d3222a', 74, 13], [20, '#1c5bb0', 74, 11], [15, '#f2b600', 66, 10], [10, '#17874a', 54, 9], [5, '#fbfbf9', 40, 8], [2.5, '#17181c', 31, 7], [1.25, '#8d9297', 24, 6]];
function barre(kg) {
  let r = (kg - 20) / 2; const l = []; for (const d of DISQUES) while (r >= d[0] - 1e-9) { l.push(d); r -= d[0]; }
  let x = 34; const box = node('div', 'b-barre'), dit = l.length ? l.map((d) => String(d[0]).replace('.', ',')).join(' + ') : 'barre vide';
  box.innerHTML = '<svg viewBox="0 0 150 80" role="img" aria-label="De chaque côté : ' + dit + '"><path d="M0 37h26v6H0z" fill="#8d9297"/><path d="M26 32h7v16h-7z" fill="#5c6166"/><path d="M33 35h113v10H33z" fill="#a9aeb2"/>'
    + l.map(([, c, h, w]) => { const s = '<rect x="' + x + '" y="' + (40 - h / 2) + '" width="' + w + '" height="' + h + '" rx="2.500" fill="' + c + '" stroke="#17181c" stroke-width="1.600"/>'; x += w + .8; return s; }).join('') + '</svg>';
  box.append(node('small', '', dit + (l.length ? ' de chaque côté' : ''))); return box;
}
dash.draw('prochaine', (el) => {
  const n = rowsOf('next_session')[0], l = rowsOf('sessions').slice(-1)[0];
  if (!n || !l) { el.replaceChildren(node('h2', '', 'Prochaine séance'), node('p', '', 'Fais une séance dans Hevy et je te dirai quoi viser à la suivante.')); return; }
  const auj = d3.timeDay.floor(new Date()), t = d3.timeDay.offset(d3.timeParse('%Y-%m-%d')(l.date), 2), dans = d3.timeDay.count(auj, t);
  const quand = dans <= 0 ? 'Prêt : tu as récupéré.' : (dans === 1 ? 'Dès demain' : 'Dès ' + t.toLocaleDateString('fr', {weekday: 'long'})) + ', après 48 h de repos.';
  const bloques = rowsOf('coince'), cibles = rowsOf('cibles'), autres = bloques.filter((y) => !cibles.some((x) => x.exercice === y.exercice));
  // l'Accueil prend le lieu de l'exercice le plus lourd
  const lourd = [...cibles].sort((x, y) => y.vise_kg - x.vise_kg)[0]; document.getElementById('accueil').dataset.lieu = lourd ? window.MX_LIEU(lourd.exercice) : 'foret';
  el.replaceChildren(node('h2', '', n.routine), node('p', '', 'Ta prochaine séance. ' + quand), ...cibles.map((x) => {
    const row = node('div', 'b-exo d-' + window.MX_LIEU(x.exercice)), g = node('div', 'b-txt'), b = bloques.find((y) => y.exercice === x.exercice);
    g.append(node('span', 'b-exo-nom', court(x.exercice)), node('b', 'b-vise', perf(x.vise_kg, x.vise_reps)), node('small', '', 'Dernière fois ' + (x.vise_kg === x.kg ? x.reps + ' reps' : perf(x.kg, x.reps)) + (b ? '. ' : '')));
    if (b) g.lastChild.append(node('strong', '', b.type === 'plateau' ? 'Bloqué depuis 3 séances' : 'Repose-toi plus entre les séries'));
    row.append(g); if (x.barre && x.vise_kg >= 20) row.append(barre(x.vise_kg)); return row;
  }), ...(autres.length ? [node('p', 'b-aussi', 'Dans une autre séance, ça coince aussi au ' + autres.map((y) => court(y.exercice).toLowerCase()).join(' et au ') + '.')] : []));
});
dash.draw('goal-week', (el) => { el.textContent = String(window.MX_WEEK_GOAL); });
dash.draw('streak-n', (el) => { const r = rowsOf('streak')[0]; el.textContent = r ? fmt0(r.semaines) : '—'; });
dash.draw('streak-unit', (el) => { const r = rowsOf('streak')[0]; el.textContent = r ? (r.semaines > 1 ? 'semaines' : 'semaine') : '—'; });
dash.draw('streak-msg', (el) => {
  const r = rowsOf('streak')[0];
  if (!r) { el.textContent = '—'; return; }
  const n = (v) => v + (v > 1 ? ' séances' : ' séance');
  const now = r.reste ? 'Encore ' + n(r.reste) + ' cette semaine pour ' + (r.semaines ? 'la prolonger' : 'la lancer') + '.' : 'Semaine validée : ' + n(r.cette_semaine) + '.';
  const rec = r.semaines && r.semaines >= r.record ? ' C\'est ton record.' : r.record ? ' Record à battre : ' + r.record + (r.record > 1 ? ' semaines.' : ' semaine.') : '';
  const joker = !r.semaines ? '' : r.joker_dispo ? ' Joker du mois disponible.' : ' Joker du mois déjà utilisé.';
  el.textContent = now + rec + joker;
});
dash.draw('streak-weeks', (el) => {
  const st = rowsOf('streak')[0], jk = new Set(st ? st.jokers.split(',') : []);
  el.replaceChildren(...rowsOf('weeks').slice(-8).map((w) => {
    const joker = jk.has(w.semaine);
    const box = node('div', 'sm-week'), i = node('i', '', joker ? 'J' : String(w.seances));
    if (joker) { i.style.borderStyle = 'dashed'; i.style.borderColor = MXC[0]; i.title = 'Joker : ' + w.seances + ' séance(s)'; }
    if (w.seances >= window.MX_WEEK_GOAL) { i.style.background = 'color-mix(in srgb, ' + MXC[0] + ' 35%, var(--color-panel))'; i.style.borderColor = MXC[0]; }
    const [, m, d] = w.semaine.split('-').map(Number);
    box.append(i, document.createTextNode(d + '/' + m));
    return box;
  }));
});

dash.draw('level-sub', (el) => { const r = rowsOf('levels')[0]; el.textContent = r ? 'Force max estimée (1RM) sur 12 mois, comparée aux hommes de ' + fmt1(r.poids_corps_kg) + ' kg. Ton titre est le plus bas de tes rangs au back squat, au bench press et au deadlift.' : '—'; });
for (const [n, f, g] of [['xp-level', 'niveau', fmt0], ['xp-total', 'xp_total', fmt0], ['xp-in', 'xp_niveau', fmt0], ['xp-need', 'xp_requis', fmt0], ['xp-left', 'xp_reste', fmt0]]) {
  dash.draw(n, (el) => { const h = rowsOf('hero')[0]; el.textContent = h ? g(h[f]) : '—'; });
}
const portrait = (rang, alt) => { const i = document.createElement('img'), p = rowsOf('profil')[0]; i.src = window.MX_IMG(rang, p && p.avatar); i.alt = alt; i.width = 640; i.height = 640; return i; };
dash.draw('rank-title', (el) => { const t = rowsOf('titre')[0]; el.textContent = t ? t.titre : '—'; });
dash.draw('avatar', (el) => {
  const t = rowsOf('titre')[0];
  const h = rowsOf('hero')[0], p = rowsOf('profil')[0], a = window.MX_AMBIANCE(p && p.ambiance, h ? h.niveau : 1);
  el.replaceChildren(...(t ? [portrait(t.rang, 'Ton avatar, ' + t.titre), window.MX_DECOR(a)] : []));
  const c = document.getElementById('card-hero'); c.dataset.ambiance = a; c.style.setProperty('--amb', window.MX_AMBIANCES[a].couleurs[0]);
});
window.MX_DECOR = (id) => {
  const d = node('span', 'jh-decor'); d.dataset.ambiance = id; d.setAttribute('aria-hidden', 'true');
  if (id === 'orage') d.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="' + window.MX_ECLAIR + '"/></svg>';
  d.append(...window.MX_GRAINS(id).map((g) => {
    const i = document.createElement('i');
    for (const [k, v] of [['x', g.x + '%'], ['y', g.y + '%'], ['t', g.taille + 'px'], ['c', g.couleur], ['d', g.duree + 's'], ['a', -g.avance * g.duree + 's']]) i.style.setProperty('--' + k, v);
    return i;
  }));
  return d;
};
dash.draw('ambiance-suite', (el) => {
  const h = rowsOf('hero')[0], s = h && Object.values(window.MX_AMBIANCES).find((a) => a.niveau > h.niveau);
  el.textContent = !h ? '—' : s ? 'Prochaine ambiance : ' + s.nom + ', au niveau ' + s.niveau + '.' : 'Toutes les ambiances sont débloquées.';
});
// Pentagone : chaque contour est un palier Strength Level, de Débutant (1) à Élite (5).
dash.draw('pentagone', (el) => {
  const l = rowsOf('levels'), pts = Object.keys(COURTS).map((n) => l.find((x) => x.exercice === n));
  if (pts.includes(undefined)) return placeholder(el, 'ok', 'Ajoute ton poids dans les Réglages pour voir ton pentagone de force.');
  const score = (x) => {
    if (x.actuel_kg == null) return 0;
    const p = [0, ...x.paliers.split(';').map(Number)];
    return x.rang >= 5 ? 5 : x.rang + Math.max(0, Math.min(1, (x.actuel_kg - p[x.rang]) / (p[x.rang + 1] - p[x.rang])));
  };
  const R = 88, cx = 180, cy = 134, xy = (i, v) => { const a = (i * 72 - 90) * Math.PI / 180; return [cx + Math.cos(a) * R * v / 5, cy + Math.sin(a) * R * v / 5]; };
  const forme = (f) => pts.map((x, i) => xy(i, f(x)).join(',')).join(' ');
  el.replaceChildren();
  const svg = d3.select(el).append('svg').attr('viewBox', '0 0 360 254').attr('role', 'img')
    .attr('aria-label', 'Niveau par mouvement : ' + pts.map((x) => x.exercice + ', ' + (x.actuel_kg == null ? 'pas de série' : x.niveau)).join(' ; '));
  for (const v of [5, 4, 3, 2, 1]) svg.append('polygon').attr('points', forme(() => v)).style('fill', v === 5 ? '#26282d' : 'none').style('stroke', '#5a5f66').style('stroke-width', v === 5 ? 2 : 1);
  pts.forEach((x, i) => { const [a, b] = xy(i, 5); svg.append('line').attr('x1', cx).attr('y1', cy).attr('x2', a).attr('y2', b).style('stroke', '#5a5f66'); });
  svg.append('polygon').attr('points', forme(score)).style('fill', MXC[0]).style('fill-opacity', .35).style('stroke', MXC[0]).style('stroke-width', 2.5).style('stroke-linejoin', 'round');
  const passe = rowsOf('levels_avant'), avant = Object.keys(COURTS).map((n) => passe.find((x) => x.exercice === n)), compare = avant.some((x) => x && x.actuel_kg != null);
  if (compare) svg.append('polygon').attr('points', avant.map((x, i) => xy(i, score(x)).join(',')).join(' ')).style('fill', '#c4c8c9').style('fill-opacity', .22).style('stroke', '#c4c8c9').style('stroke-width', 1.5).style('stroke-dasharray', '4 3').style('stroke-linejoin', 'round');
  pts.forEach((x, i) => {
    const [px, py] = xy(i, score(x)), [a, b] = xy(i, 5.6), y = i === 0 ? b - 12 : i === 2 || i === 3 ? b + 8 : b;
    svg.append('circle').attr('cx', px).attr('cy', py).attr('r', 4).style('fill', MXC[0]);
    const t = (txt, dy, size, col, w) => svg.append('text').attr('x', a).attr('y', y + dy).attr('text-anchor', i === 0 ? 'middle' : i < 3 ? 'start' : 'end').style('font-size', size + 'px').style('font-weight', w).style('fill', col).text(txt);
    t(COURTS[x.exercice], 0, 14, '#ffffff', 700); t(x.actuel_kg == null ? 'Pas de série' : x.niveau, 15, 12, x.actuel_kg == null ? '#c4c8c9' : MXC[0], 600);
  });
  if (compare) {
    const leg = node('div', 'sm-legend');
    for (const [c, txt] of [[MXC[0], 'Aujourd\'hui'], ['#c4c8c9', 'Il y a 3 mois']]) { const s = node('span'), i = node('i'); i.style.background = c; s.append(i, document.createTextNode(txt)); leg.appendChild(s); }
    el.appendChild(leg);
  }
  el.appendChild(node('div', 'sm-note', 'Ton niveau par mouvement, selon Strength Level. Le bord correspond à Élite.'));
});
dash.draw('evolution', (el) => {
  const t = rowsOf('titre')[0];
  if (!t) return el.replaceChildren();
  el.replaceChildren(...window.MX_AVATARS.map((a, i) => {
    const now = i === t.rang, lock = i > t.rang;
    const box = node('button', 'sm-step' + (now ? ' now' : lock ? ' lock' : '')), im = node('div', 'sm-step-img');
    im.appendChild(portrait(i, a.titre + (lock ? ', verrouillé' : '')));
    box.append(im, node('div', '', a.titre), node('small', '', now ? 'Toi' : lock ? 'Verrouillé' : 'Débloqué'));
    box.type = 'button'; box.setAttribute('aria-expanded', String(window.MX.rang === i));
    box.onclick = () => { window.MX.rang = window.MX.rang === i ? null : i; el.querySelectorAll('.sm-step').forEach((b, k) => b.setAttribute('aria-expanded', String(window.MX.rang === k))); dash.draw('rank-detail'); };
    return box;
  }));
});
const PLUS_FORT = [null, 5, 20, 50, 80, 95];
dash.draw('rank-detail', (el) => {
  const i = window.MX.rang, l = rowsOf('levels'), t = rowsOf('titre')[0];
  if (i == null || !t) return el.replaceChildren();
  const box = node('div', 'sm-panel'), a = window.MX_AVATARS[i];
  box.appendChild(node('div', 'sm-panel-t', a.titre));
  if (!i) {
    box.appendChild(node('p', '', 'Le point de départ, avant le palier Débutant. Rien à atteindre.'));
    return el.replaceChildren(box);
  }
  box.appendChild(node('p', 'muted', 'Plus fort que ' + PLUS_FORT[i] + ' % des pratiquants, selon Strength Level. Il faut les trois mouvements.'));
  for (const x of l.filter((v) => ['Squat', 'Développé couché', 'Soulevé de terre'].includes(v.exercice))) {
    const but = Number(x.paliers.split(';')[i - 1]), ok = x.actuel_kg != null && x.actuel_kg >= but;
    const serie = Math.ceil(but / (1 + 5 / 30) / 2.5) * 2.5;
    const row = node('div', 'sm-line'), g = node('div', '', court(x.exercice)), d = node('div', ok ? 'ok' : '', '1RM visé : ' + but + ' kg');
    g.appendChild(node('small', '', 'par exemple ' + fmt1(serie) + ' kg × 5'));
    d.appendChild(node('small', '', ok ? 'Atteint : tu es à ' + fmt1(x.actuel_kg) + ' kg' : x.actuel_kg == null ? 'Pas encore de série' : 'Tu es à ' + fmt1(x.actuel_kg) + ' kg, encore ' + fmt1(but - x.actuel_kg) + ' kg'));
    row.append(g, d); box.appendChild(row);
  }
  const e = l.find((v) => v.exercice !== 'Tractions' && v.serie_kg != null && v.serie_reps > 1);
  box.appendChild(node('p', 'muted', 'Ton max est estimé avec ta meilleure série des 12 derniers mois : charge × (1 + reps / 30).' + (e ? ' Au ' + court(e.exercice).toLowerCase() + ', ' + fmt1(e.serie_kg) + ' kg × ' + e.serie_reps + ' donne ' + fmt1(e.actuel_kg) + ' kg.' : '')));
  if (i <= t.rang) { const b = node('button', 'jh-ghost', 'Voir la transformation'); b.type = 'button'; b.onclick = () => window.APP.transformer(i); box.appendChild(b); }
  el.replaceChildren(box);
});
dash.draw('xp-detail', (el) => {
  const h = rowsOf('hero')[0];
  if (!h) return el.replaceChildren(node('p', '', '—'));
  const line = (a, b) => { const x = node('div', 'sm-line'); x.append(node('div', '', a), node('div', '', b)); return x; };
  el.replaceChildren(node('div', 'sm-panel-t', 'Niveau ' + h.niveau + ' : ton assiduité'),
    line(h.seances + ' séances × 100', fmt0(h.seances * 100) + ' XP'), line(h.records + ' records × 50', fmt0(h.records * 50) + ' XP'),
    line(h.semaines_validees + ' semaines validées × 150', fmt0(h.semaines_validees * 150) + ' XP'), line('Total', fmt0(h.xp_total) + ' XP'),
    node('p', 'muted', 'Chaque niveau demande 100 XP de plus que le précédent : ' + fmt0(h.xp_requis) + ' XP pour passer au niveau ' + (h.niveau + 1) + '. Il ne dit rien de ta force : pour ça, regarde ton rang.'));
});
document.querySelectorAll('.js-xp').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('#xp-detail').forEach((p) => {
    p.hidden = !p.hidden;
    document.querySelectorAll('.js-xp').forEach((x) => x.setAttribute('aria-expanded', String(!p.hidden)));
  });
}));
dash.draw('next-rank', (el) => {
  const t = rowsOf('titre')[0];
  el.textContent = !t ? '—' : t.suivant ? 'Pour passer ' + t.suivant + ' : ' + Object.keys(COURTS).reduce((a, k) => a.replace(k.toLowerCase(), COURTS[k].toLowerCase()), t.manque) + '.' : 'Dernier rang atteint.';
});
dash.draw('xp-bar', (el) => {
  const h = rowsOf('hero')[0], b = node('span');
  b.style.width = (h ? h.xp_niveau / h.xp_requis * 100 : 0) + '%';
  el.replaceChildren(b);
});
dash.draw('stats', (el) => {
  el.replaceChildren(...rowsOf('carac').map((c, i) => {
    const box = node('div'), top = node('div', 'sm-stat-top'), m = node('div', 'sm-meter'), b = node('span');
    top.append(node('span', '', c.caracteristique), node('b', '', 'niv. ' + c.niveau));
    b.style.width = c.part_pct + '%'; b.style.background = MXC[i]; m.appendChild(b);
    box.append(top, m); return box;
  }));
});
dash.draw('tro-n', (el) => { const t = rowsOf('trophees'); el.textContent = t.length ? t.filter((x) => x.date).length + ' sur ' + t.length : '—'; });
dash.draw('trophies', (el) => {
  const d = dash.data('trophees');
  if (d.status !== 'ok' || !d.data) return placeholder(el, d.status);
  const part = (t) => t.fait / t.cible;
  const list = [...d.data].sort((a, b) => (b.date ? 1 : 0) - (a.date ? 1 : 0) || (a.date ? d3.descending(a.date, b.date) : part(b) - part(a)));
  el.replaceChildren(...list.map((t) => {
    const box = node('div', 'sm-tro' + (t.date ? ' on' : ''));
    box.append(node('div', 'sm-hex', t.insigne), node('div', '', t.trophee), node('small', '', t.date ? dateFr(t.date) : fmt1(t.fait) + ' / ' + t.cible + t.unite));
    return box;
  }));
});

// Corps
const signe = (v) => (v > 0 ? '+' : v < 0 ? '−' : '±') + fmt1(Math.abs(v));
function choisir(id, saisir) {
  window.MX.zone = id;
  dash.draw('figure'); dash.draw('zone');
  if (!saisir) return;
  document.querySelectorAll('#mes-details').forEach((d) => { d.open = true; });
  document.querySelectorAll('#m-' + id).forEach((i) => { i.focus(); });
}
const MOITIE = ['M10 46 C10 56 14 62 34 67 C49 70 56 82 56 96 C59 112 63 122 63 138 C64 146 66 150 67 160 C70 176 68 190 66 204 C71 212 71 226 65 238 C62 243 57 241 57 232 C56 222 56 214 57 205 C54 190 50 172 50 154 C49 138 46 124 42 106',
  'M42 106 C43 126 33 142 32 162 C32 176 39 188 40 206 C43 230 40 258 35 280 C33 290 32 296 33 306 C38 324 39 342 34 362 C30 378 27 388 27 402 C28 410 38 418 35 424 C28 428 18 427 15 420 C13 412 16 404 16 396 C14 376 10 352 12 330 C14 318 14 310 13 298 C11 270 6 242 2 219 C1 217 0 217 0 217'];
const LIGNES = ['M3 68 C14 72 24 68 36 69', 'M37 70 C44 82 45 94 42 106', 'M0 80 C14 74 32 76 42 90', 'M0 114 C14 122 34 122 42 105', 'M46 108 C54 114 58 128 56 146', 'M52 150 C57 154 62 152 65 148', 'M16 121 C18 144 17 172 10 200',
  'M0 130 C6 132 12 131 16 129', 'M0 146 C6 148 12 147 17 145', 'M0 162 C6 164 12 163 17 161', 'M39 190 C28 200 12 208 2 217', 'M40 118 C34 126 28 128 20 128', 'M38 130 C32 138 26 140 18 140',
  'M22 214 C28 240 26 270 20 292', 'M36 222 C36 250 32 274 26 292', 'M15 302 C18 294 29 294 31 302 C31 312 27 318 23 318 C18 318 15 312 15 302', 'M23 320 C24 350 22 376 20 398', 'M32 322 C34 344 30 362 25 374', 'M59 158 C62 174 62 188 61 202'];
dash.draw('figure', (el) => {
  const d = dash.data('mesures_zones');
  const zs = window.MX_ZONES.map((z) => Object.assign({cm: null, ecart_cm: null}, z, rowsOf('mesures_zones').find((r) => r.zone === z.id)));
  const W = Math.max(280, Math.min(el.clientWidth || 340, 460)), H = 450, cx = W / 2, sel = window.MX.zone;
  el.replaceChildren();
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'group').attr('aria-label', 'Silhouette de face avec tes mensurations');
  const g0 = svg.append('defs').append('linearGradient').attr('id', 'sm-skin').attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', 1);
  g0.append('stop').attr('offset', '0%').style('stop-color', '#8fa3c4').style('stop-opacity', .42);
  g0.append('stop').attr('offset', '100%').style('stop-color', '#5b6a8c').style('stop-opacity', .14);
  const glow = svg.select('defs').append('radialGradient').attr('id', 'sm-halo');
  glow.append('stop').attr('offset', '0%').style('stop-color', '#4b4f55').style('stop-opacity', .38);
  glow.append('stop').attr('offset', '100%').style('stop-color', '#4b4f55').style('stop-opacity', 0);
  svg.append('ellipse').attr('cx', cx).attr('cy', 190).attr('rx', W * .36).attr('ry', 210).style('fill', 'url(#sm-halo)');
  const fig = svg.append('g').attr('transform', `translate(${cx},6)`);
  const corps = 'M0 46 L' + MOITIE[0].slice(1) + ' ' + MOITIE[1].replace('M42 106 ', '') + ' Z';
  for (const k of [1, -1]) {
    const h = fig.append('g').attr('transform', `scale(${k},1)`);
    h.append('path').attr('d', corps).style('fill', 'url(#sm-skin)');
    MOITIE.forEach((p) => h.append('path').attr('d', p).style('fill', 'none').style('stroke', '#c3d2ee').style('stroke-width', 1.3).style('stroke-opacity', .85).style('stroke-linecap', 'round'));
    LIGNES.forEach((p) => h.append('path').attr('d', p).style('fill', 'none').style('stroke', '#a9bbdd').style('stroke-width', .8).style('stroke-opacity', .5));
  }
  fig.append('path').attr('d', 'M0 70 L0 205').style('stroke', '#a9bbdd').style('stroke-width', .8).style('stroke-opacity', .5);
  fig.append('path').attr('d', 'M0 4 C12 4 17 13 16 26 C15 38 8 48 0 48 C-8 48 -15 38 -16 26 C-17 13 -12 4 0 4 Z').style('fill', '#33363b').style('stroke', '#c3d2ee').style('stroke-width', 1.3);
  const pos = {cou: 34, poitrine: 104, taille: 178, hanches: 252, epaules: 62, bras: 136, cuisse: 250, mollet: 340};
  for (const z of zs) {
    const on = z.id === sel, g = z.cote === 'g', y = z.y + 6, zx = cx + (z.cx || 0), col = on ? MXC[0] : '#dfe7f7';
    const ly = pos[z.id], tx = g ? 2 : W - 2, edge = zx + (g ? -1 : 1) * z.rx;
    const spot = svg.append('g').attr('class', 'sm-spot').attr('tabindex', 0).attr('role', 'button')
      .attr('aria-label', z.nom + ' : ' + (z.cm == null ? 'ajouter une mesure' : fmt1(z.cm) + ' cm' + (z.ecart_cm == null ? '' : ', ' + signe(z.ecart_cm)))).attr('aria-pressed', String(on));
    spot.append('path').attr('d', `M${zx - z.rx} ${y} A${z.rx} ${Math.max(3, z.rx * .13)} 0 0 0 ${zx + z.rx} ${y}`).style('fill', 'none').style('stroke', col).style('stroke-width', on ? 3 : 1.6);
    spot.append('path').attr('d', `M${g ? 66 : W - 66} ${ly + 4} L${g ? 76 : W - 76} ${ly + 4} L${edge} ${y}`).style('fill', 'none').style('stroke', col).style('stroke-width', 1).style('stroke-opacity', on ? .9 : .4);
    spot.append('circle').attr('cx', edge).attr('cy', y).attr('r', on ? 4 : 2.8).style('fill', col);
    spot.append('rect').attr('class', 'sm-hit').attr('x', g ? 0 : W - 86).attr('y', ly - 18).attr('width', 86).attr('height', 52).attr('rx', 8).style('fill', 'transparent');
    const t = (txt, dy, size, fill, w) => spot.append('text').attr('x', tx).attr('y', ly + dy).attr('text-anchor', g ? 'start' : 'end').style('font-size', size + 'px').style('font-weight', w || 400).style('fill', fill).text(txt);
    t(z.nom, -3, 13, on ? MXC[0] : '#aba69a');
    if (z.cm == null) t(d.status === 'loading' ? '—' : 'Ajouter', 15, 14, '#f3eee2', 600);
    else { t(fmt1(z.cm), 17, 19, '#f3eee2', 700); if (z.ecart_cm != null) t(signe(z.ecart_cm), 32, 13, '#8fc8ff', 600); }
    spot.on('click', () => choisir(z.id, z.cm == null)).on('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); choisir(z.id, z.cm == null); } });
  }
});
dash.draw('zone', (el) => {
  const z = window.MX_ZONES.find((x) => x.id === window.MX.zone);
  const l = rowsOf('mesures_hist').filter((r) => r.zone === z.id);
  const top = node('div', 'sm-goal-top');
  top.append(node('b', '', 'Tour : ' + z.nom.toLowerCase()), node('span', 'sm-goal-kg', l.length ? fmt1(l[l.length - 1].cm) + ' cm' : 'Pas encore mesuré'));
  el.replaceChildren(top, node('div', 'sm-note', z.aide));
  if (l.length > 1) {
    const W = el.clientWidth || 320, H = 90, p = d3.timeParse('%Y-%m-%d');
    const x = d3.scaleTime().domain(d3.extent(l, (r) => p(r.date))).range([8, W - 8]), e = d3.extent(l, (r) => r.cm);
    const y = d3.scaleLinear().domain(e[0] === e[1] ? [e[0] - 1, e[1] + 1] : e).range([H - 14, 14]);
    const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).style('display', 'block').attr('role', 'img').attr('aria-label', z.nom + ' : ' + l.map((r) => dateFr(r.date) + ', ' + fmt1(r.cm) + ' cm').join(' ; '));
    svg.append('path').datum(l).attr('d', d3.line().x((r) => x(p(r.date))).y((r) => y(r.cm))).style('fill', 'none').style('stroke', MXC[0]).style('stroke-width', 2.5);
    svg.selectAll('circle').data(l).join('circle').attr('cx', (r) => x(p(r.date))).attr('cy', (r) => y(r.cm)).attr('r', 4).style('fill', MXC[0]);
  }
  if (l.length) el.appendChild(node('div', 'sm-note', l.slice(-4).reverse().map((r) => dateFr(r.date) + ' : ' + fmt1(r.cm) + ' cm').join(', ')));
});

const montrer = (sel, on) => document.querySelectorAll(sel).forEach((e) => { e.hidden = !on; });
const aujourdhui = d3.timeFormat('%Y-%m-%d')(new Date());
document.querySelectorAll('#m-date').forEach((i) => { i.value = aujourdhui; });
document.querySelectorAll('#mes-save').forEach((btn) => btn.addEventListener('click', async () => {
  ['#mes-ok', '#mes-bad', '#mes-ko'].forEach((q) => montrer(q, false));
  const di = document.querySelector('#m-date'), date = di && di.validity.valid ? di.value : '';
  const row = {}; let bad = !date || date > d3.timeFormat('%Y-%m-%d')(new Date());
  const inputs = [...document.querySelectorAll('.sm-field input[data-zone]')];
  for (const i of inputs) {
    const t = i.value.trim().replace(',', '.');
    if (!t) continue;
    const v = Number(t);
    if (!(v >= 10 && v <= 250)) bad = true; else row[i.dataset.zone] = Math.round(v * 10) / 10;
  }
  if (bad || !Object.keys(row).length) return montrer('#mes-bad', true);
  btn.disabled = true;
  try {
    const src = dash.data('mesures');
    if (src.status !== 'ok') throw new Error('mesures non chargées');
    const avant = src.data.find((r) => r.date === date) || {}, doc = {date};
    for (const z of [...window.MX_ZONES, {id: 'poids'}]) { const v = row[z.id] != null ? row[z.id] : Number(avant[z.id]); if (v > 0) doc[z.id] = v; }
    window.APP.enregistrerMesure(doc);
    inputs.forEach((i) => { i.value = ''; });
    window.MX.zone = Object.keys(row).find((k) => k !== 'poids') || window.MX.zone;
    montrer('#mes-ok', true);
    dash.draw('figure'); dash.draw('zone');
  } catch (e) { montrer('#mes-ko', true); }
  btn.disabled = false;
}));

// Onglets
const MOI = ['heros', 'corps', 'stats'];
function ouvrir(id, lien) {
  const sous = document.getElementById('sous-moi'); sous.hidden = !MOI.includes(id); sous.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sous === id)));
  if (lien) window.scrollTo(0, 0);
  document.querySelectorAll('.sm-page').forEach((p) => { p.hidden = p.id !== id; });
  document.querySelectorAll('.sm-tab').forEach((b) => { const on = b.dataset.tab === (MOI.includes(id) ? 'heros' : id); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  if (lien) dash.setLink(id);
}
document.querySelectorAll('.sm-tab').forEach((b) => {
  b.addEventListener('click', () => ouvrir(b.dataset.tab, true));
  b.addEventListener('keydown', (ev) => {
    if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
    const l = [...document.querySelectorAll('.sm-tab')], n = l[(l.indexOf(b) + (ev.key === 'ArrowRight' ? 1 : l.length - 1)) % l.length];
    ouvrir(n.dataset.tab, true); n.focus();
  });
});
document.querySelectorAll('[data-sous]').forEach((b) => b.addEventListener('click', () => ouvrir(b.dataset.sous, true)));
document.getElementById('mini-heros').addEventListener('click', () => ouvrir('heros', true));
const ancre = location.hash.slice(1);
ouvrir(['accueil', 'heros', 'quetes', 'corps', 'classement', 'stats'].includes(ancre) ? ancre : 'accueil', false);
if (ancre) window.addEventListener('load', () => setTimeout(() => window.scrollTo(0, 0))); // le lien choisit l'onglet, sans faire défiler
let avantImpression = null;
window.addEventListener('beforeprint', () => { if (avantImpression) return; const p = [...document.querySelectorAll('.sm-page')].find((x) => !x.hidden); avantImpression = p ? p.id : 'heros'; document.querySelectorAll('.sm-page').forEach((x) => { x.hidden = false; }); });
window.addEventListener('afterprint', () => { if (avantImpression) { ouvrir(avantImpression, false); avantImpression = null; } });

dash.draw('prenom', (el) => { const p = rowsOf('profil')[0]; el.textContent = p && p.prenom ? p.prenom : 'Héros'; });
dash.draw('poids', (el) => { const p = rowsOf('corps_last')[0]; el.textContent = p ? fmt1(p.poids_kg) + ' kg' : 'à saisir'; });

})();
