# Iron Quest

Suivi de musculation façon jeu de rôle, à partir des séances Hevy. App indépendante, ni créée ni soutenue par Hevy.

Sans réglage, l'app tourne en mode démo avec des données inventées.

## Mise en ligne

1. **GitHub** : mets ces fichiers dans un dépôt, puis active Pages (Settings > Pages > branche `main`). Note l'adresse, par exemple `https://mstrfriks.github.io/journal-de-heros/`.
2. **Hevy** : sur https://developers.hevy.com/apps, crée une app OAuth (il faut Hevy Pro).
   - Redirect URI : l'adresse exacte de la page, barre finale comprise.
   - Scopes : `read-workout` et `read-exercise`, rien d'autre.
3. **Supabase** : déploie `supabase/functions/hevy` sans vérification de JWT (`--no-verify-jwt`), puis ajoute ces secrets :
   - `HEVY_CLIENT_ID` et `HEVY_CLIENT_SECRET` : donnés par Hevy.
   L'adresse du site autorisé est en haut de `index.ts`.
   Pour le classement et la sauvegarde, applique aussi les migrations de `supabase/migrations` avant de déployer la fonction.
4. Dans `js/config.js`, mets le client ID et l'adresse de la fonction. **Jamais le client secret.**
5. Le contact affiché est dans `confidentialite.html`.

Avant d'ouvrir l'app à d'autres personnes, demande la validation de Hevy depuis leur portail.

## Fichiers

- `js/calculs.js` : séances, records, XP, rangs, quêtes, trophées
- `js/quetes.js` : une aventure par mouvement, avec les niveaux Strength Level comme portes
- `js/affichage.js` : dessins de la page
- `js/app.js` : connexion, réglages, carte à partager, classement
- `css/salle.css` : habillage de l'app, avec les décors des quêtes, chargé après `css/app.css`
- `fonts/archivo.woff2` : police Archivo, licence libre OFL
- `js/demo.js` : données inventées
- `supabase/functions/hevy/index.ts` : petit serveur, n'enregistre que les scores du classement et la sauvegarde chiffrée des profils
- `supabase/migrations` : tables du classement et des sauvegardes
