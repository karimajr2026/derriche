# Derriche Promotion — maquettes du site

Site statique de présentation des maquettes : accueil, page projet, fiche appartement, recherche, espace client, et leurs versions mobiles. Disponible en français, arabe et anglais.

## Contenu

- `public/` : le site prêt à publier (servi tel quel par Vercel).
- `dp-runtime.js` : petit moteur qui affiche les pages et gère les clics (langues, plan, onglets, simulateur).
- `build.js` : régénère `public/` à partir des fichiers `.dc.html` de la planche de maquettes.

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
