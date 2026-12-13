# Deriche Promotion — maquettes du site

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
| `/backoffice.html` | Back-office de démonstration (lien « Espace pro » en bas de l'accueil) |

Les textes entre crochets (`[prix]`, `[Nom de la résidence]`…) sont à remplacer par les vraies informations.

## Back-office de démonstration

`docs/backoffice.html`, `backoffice.css` et `backoffice.js` reprennent les 9 modules de la fiche technique : tableau de bord, projets, lots (tableau et plan des étages), pipeline de vente en colonnes, prospects et clients (avec WhatsApp, import et export), réservations et contrats, encaissements, impayés et recouvrement, contenu du site, utilisateurs, réglages et journal.

Les données sont fictives, créées au premier chargement et gardées dans le navigateur. Il n'y a ni serveur ni vrai mot de passe : le choix de l'utilisateur en haut à droite sert seulement à montrer ce que voit chaque rôle. Ces fichiers ne sont pas produits par `build.js`.

Le lien « Espace pro » a été ajouté à la main dans `docs/Main.dc.html` et `docs/index.html` : il faudra le reporter dans la planche de maquettes, sinon il disparaîtra à la prochaine régénération.
