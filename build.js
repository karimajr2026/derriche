// Assemble le site statique à partir des maquettes .dc.html.
// Usage : node build.js <dossier des maquettes> <logo.jpg>
const fs = require('fs');
const path = require('path');

const src = process.argv[2];
const logo = process.argv[3];
const out = path.join(__dirname, 'public');
const LOGO_BLOB = /\/_blob\/[0-9a-f]{32}/g;

fs.mkdirSync(out, { recursive: true });
fs.copyFileSync(path.join(__dirname, 'dp-runtime.js'), path.join(out, 'dp-runtime.js'));
if (logo) fs.copyFileSync(logo, path.join(out, 'logo.jpg'));

const pages = fs.readdirSync(src).filter((f) => f.endsWith('.dc.html'));
for (const file of pages) {
  const s = fs.readFileSync(path.join(src, file), 'utf8');
  const title = (s.match(/<title>([\s\S]*?)<\/title>/) || [, 'Derriche Promotion'])[1];
  const lang = (s.match(/<html lang="([^"]+)"/) || [, 'fr'])[1];
  const a = s.indexOf('<x-dc>');
  const b = s.lastIndexOf('</x-dc>');
  if (a < 0 || b < 0) throw new Error(file + ' : bloc <x-dc> introuvable');
  const template = s.slice(a + 6, b).replace(LOGO_BLOB, 'logo.jpg');
  if (/<\/script/i.test(template)) throw new Error(file + ' : le modèle contient </script>');
  const logic = (s.match(/<script type="text\/x-dc" data-dc-script[\s\S]*?<\/script>/) || [''])[0];
  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="icon" href="logo.jpg">
<script src="dp-runtime.js" defer></script>
</head>
<body>
<div id="app"></div>
<script type="text/x-dp-template">${template}</script>
${logic}
</body>
</html>
`;
  fs.writeFileSync(path.join(out, file), html);
  if (file === 'Main.dc.html') fs.writeFileSync(path.join(out, 'index.html'), html);
  console.log('page', file);
}
