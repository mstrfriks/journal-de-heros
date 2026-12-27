// Petit moteur : des sources de données, des calculs qui en dépendent, des dessins qui les affichent.
(() => {
  const sources = {}, calculs = {}, dessins = {}, cache = new Map();
  function valeur(id) {
    if (id in sources) return sources[id];
    if (!calculs[id]) return [];
    if (!cache.has(id)) cache.set(id, calculs[id].fn(...calculs[id].inputs.map(valeur)));
    return cache.get(id);
  }
  function dessiner(nom) {
    document.querySelectorAll('[data-draw="' + nom + '"]').forEach((el) => {
      try { dessins[nom](el); } catch (e) { console.error('Dessin ' + nom, e); }
    });
  }
  const tout = () => Object.keys(dessins).forEach(dessiner);
  window.dash = {
    colors: [],
    calc: (id, def) => { calculs[id] = def; },
    data: (id) => ({status: 'ok', data: valeur(id)}),
    draw: (nom, fn) => { if (fn) dessins[nom] = fn; if (dessins[nom]) dessiner(nom); },
    setLink: (id) => { try { history.replaceState(null, '', '#' + id); } catch (e) { /* aperçu */ } setTimeout(tout); },
    source: (nouvelles) => { Object.assign(sources, nouvelles); cache.clear(); tout(); }
  };
  let largeur = window.innerWidth, minuteur;
  window.addEventListener('resize', () => { if (window.innerWidth === largeur) return; largeur = window.innerWidth; clearTimeout(minuteur); minuteur = setTimeout(tout, 150); });
})();
