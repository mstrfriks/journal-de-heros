// Séances inventées pour le mode démo. Aucune donnée réelle.
window.DEMO = () => {
  let graine = 7;
  const hasard = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
  const A = [['79D0BB3A', 'Développé couché', 52, 72, 8], ['D04AC939', 'Squat', 60, 96, 6], ['55E6546F', 'Rowing barre', 40, 58, 10], ['07B38369', 'Développé incliné haltères', 28, 40, 12]];
  const B = [['C6272009', 'Soulevé de terre', 70, 110, 5], ['7B8D84E8', 'Développé militaire', 28, 42, 8], ['1B2B1E7C', 'Tractions', 0, 0, 5], ['EB43ADD4', 'Crunch à la machine', 35, 50, 14]];
  const sets = [], auj = new Date(), semaines = 34;
  for (let w = semaines; w >= 0; w--) {
    if (w !== 0 && w !== 1 && w !== 2 && hasard() < 0.16) continue;
    [[A, 'Haut et jambes', 5], [B, 'Dos et force', 2]].forEach(([liste, titre, recul]) => {
      if (w > 2 && hasard() < 0.12) return;
      const d = new Date(auj.getFullYear(), auj.getMonth(), auj.getDate() - w * 7 - recul + 1, 18, 10);
      const fin = new Date(+d + (48 + Math.round(hasard() * 22)) * 60000), p = 1 - w / semaines;
      liste.forEach(([id, nom, bas, haut, reps]) => {
        const kg = bas ? Math.round((bas + (haut - bas) * p + (hasard() - 0.5) * 2) / 2.5) * 2.5 : null;
        for (let i = 0; i < 3; i++) sets.push({seance_id: 'demo' + w + titre, debut: d.toISOString(), fin: fin.toISOString(), seance: titre, exercice: nom, exercice_id: id, type: 'normal', poids_kg: kg, reps: bas ? reps - (i === 2 && hasard() < 0.4 ? 1 : 0) : 5 - (i ? 1 : 0), duree_s: null});
      });
    });
  }
  const jour = (n) => { const d = new Date(auj.getFullYear(), auj.getMonth(), auj.getDate() - n); return d3.timeFormat('%Y-%m-%d')(d); };
  return {
    sets,
    profil: [{prenom: 'Léo', poids: 76}],
    mesures: [
      {date: jour(70), poids: 74.5, cou: 37.5, poitrine: 99, bras: 33, taille: 83, cuisse: 55, epaules: 117},
      {date: jour(35), poids: 75.2, cou: 37.8, poitrine: 100.5, bras: 33.6, taille: 82.5, cuisse: 55.8, epaules: 118},
      {date: jour(4), poids: 76, cou: 38, poitrine: 102, bras: 34.4, taille: 82, cuisse: 56.5, epaules: 119.5, mollet: 37}
    ]
  };
};
window.RIVAUX = [{nom: 'Tom', rang: 1, squat: 90, couche: 65, terre: 105, militaire: 42, pull: 4, places: [6, 8, 5, 7, 5]}, {nom: 'Hugo', avatar: 'viking', rang: 3, squat: 140, couche: 105, terre: 165, militaire: 65, pull: 14, places: [13, 14, 12, 13, 12]}];
