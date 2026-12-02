# Slalom — site et appli « Maps »

En ligne avec GitHub Pages : https://nitram59117.github.io/slalom-site/

Site statique : il suffit de copier les fichiers sur n'importe quel hébergement web (en HTTPS pour que l'appli s'installe et marche hors ligne).

## Fichiers à mettre en ligne
- `index.html`, `app.js`, `sw.js`, `manifest.webmanifest`
- `slalom.glb` (la 3D). Si un hébergeur ne sert pas les fichiers .glb, ajouter la version texte `slalom.glb.txt` (dans le zip du site).
- `hero.jpg`, `plan.jpg`, `logo.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable.png`
- le dossier `img/` (logo Living Culture, S Slalom de l'écran de chargement, image d'attente de la vidéo)
- `living-culture.mp4` : la vidéo Living Culture de l'accueil
- les dossiers `cartes/` (cartes des bars) et `fonts/`

Le dossier `src/` contient le code source ; `app.js` en est la version compilée.

## Modifier le contenu
Toutes les infos sont dans `src/` :
- `events.js` : les soirées (titre, date affichée, date ISO, styles, lien Shotgun, visuel). Les soirées passées disparaissent toutes seules.
- `zones.js` : textes et infos de chaque zone, points d'aide, cartes des bars, étapes de l'enchaînement de plans (visite guidée).
- `main.js` : angles de caméra de chaque endroit (tableau `VIEWS`).
- `vip.js` : canapés et tables de l'espace VIP (repris de ClubMetrics).
- `s-logo.json` : contour du S Slalom affiché en néon au sol du dancefloor.
- `queue.js` : file d'attente (plan de la file).

Les textes des pages Accueil, Billets, Infos et Contact sont directement dans `index.html`.

Après une modification dans `src/` : `npm install` (une seule fois) puis `npm run build` pour régénérer `app.js`.

## Polices
Les polices officielles (kit Adobe du site) ne se chargent que sur slalomlille.com. Ailleurs, le site utilise automatiquement Adventor et Lato.
