// Remplace le site des maquettes par des redirections vers le site en ligne.
// Usage : node redirect.js
const fs = require('fs');
const path = require('path');

const SITE = 'https://deriche-promotion.vercel.app';
const out = path.join(__dirname, 'docs');
const pages = {
  'index.html': '/',
  '404.html': '/',
  'Main.dc.html': '/',
  'MobileAccueil.dc.html': '/',
  'Projet.dc.html': '/residences',
  'MobileProjet.dc.html': '/residences',
  'Bien.dc.html': '/residences',
  'MobileBien.dc.html': '/residences',
  'Recherche.dc.html': '/recherche',
  'EspaceClient.dc.html': '/login',
};

for (const [file, to] of Object.entries(pages)) {
  const url = SITE + to;
  fs.writeFileSync(path.join(out, file), `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Deriche Promotion</title>
<link rel="canonical" href="${url}">
<meta http-equiv="refresh" content="0; url=${url}">
<script>location.replace(${JSON.stringify(url)} + location.search + location.hash);</script>
</head>
<body style="font-family:system-ui,sans-serif;text-align:center;padding:3rem 1rem">
<p>Le site Deriche Promotion a déménagé.</p>
<p><a href="${url}">Continuer vers ${url.replace('https://', '')}</a></p>
</body>
</html>
`);
  console.log(file, '→', url);
}
