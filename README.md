# Deriche Promotion — maquettes du site

> **Le site a déménagé sur https://deriche-promotion.vercel.app** (site public + espace admin, dépôt `derriche-logiciel`).
> `docs/` ne contient plus que des redirections, générées par `node redirect.js` : chaque ancienne page renvoie vers son équivalent.
> Les maquettes restent dans l'historique git ; `node build.js` les régénère si besoin (ce qui annule les redirections).

Site statique de présentation des maquettes : accueil, page projet, fiche appartement, recherche, espace client, et leurs versions mobiles. Disponible en français, arabe et anglais.

## Contenu

- `docs/` : le site prêt à publier (servi tel quel par Vercel).
- `dp-runtime.js` : petit moteur qui affiche les pages et gère les clics (langues, plan, onglets, simulateur).
- `build.js` : régénère `docs/` à partir des fichiers `.dc.html` de la planche de maquettes.

## Régénérer le site

```bash
node build.js <dossier des .dc.html> <logo.jpg>
```

## Pages

| Adresse | Page |
| --- | --- |
| `/` | Accueil |
| `/Projet.dc.html` | Page projet, plan de masse |
| `/Bien.dc.html` | Fiche appartement |
| `/Recherche.dc.html` | Recherche |
| `/EspaceClient.dc.html` | Espace client |
| `/MobileAccueil.dc.html` | Accueil, version application mobile |
| `/MobileProjet.dc.html` | Projet, version application mobile |
| `/MobileBien.dc.html` | Fiche appartement, version application mobile |

Les textes entre crochets (`[prix]`, `[Nom de la résidence]`…) sont à remplacer par les vraies informations.
