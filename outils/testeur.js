// Pose le MODE TESTEUR dans le catalogue et dans chaque simulation publiée.
//
// Le bloc commun vit dans outils/mode-testeur.html : il définit TESTEUR (vrai
// quand l'adresse porte ?testeur, ou que le site s'en souvient) et affiche le
// badge 🧪 qui permet d'en sortir. Les simulations n'ont qu'à lire TESTEUR dans
// leurs fonctions de verrou — deverrouillee(), accueilOuvert(), carteLibre()…
//
// Le bloc est recopié dans chaque fichier, et non servi à part : une simulation
// doit rester un fichier unique qui s'ouvre seul, hors ligne, une fois
// téléchargée. Recopié à la main, il divergerait d'un fichier à l'autre ; cet
// outil le repose donc à l'identique, entre deux balises qui le délimitent.
//
// Usage : node outils/testeur.js              (pose ou met à jour le bloc)
//         node outils/testeur.js --verifier   (échoue si un fichier n'est pas à jour)
'use strict';
const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '..');
const SIMS = path.join(RACINE, 'simulations');
const DEBUT = '<!-- ▼ MODE TESTEUR — bloc commun posé par outils/testeur.js, ne pas le modifier ici -->';
const FIN = '<!-- ▲ fin du mode testeur -->';

const bloc = DEBUT + '\n' +
  fs.readFileSync(path.join(__dirname, 'mode-testeur.html'), 'utf8').trim() + '\n' + FIN + '\n';

// Même règle que autonomiser.js : ce qui n'est pas au catalogue n'est pas concerné.
function auCatalogue() {
  const cat = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8');
  const vus = new Set();
  const re = /dos:\s*'([a-z0-9-]+)'/g;
  let m;
  while ((m = re.exec(cat))) vus.add(m[1]);
  return vus;
}

// Le bloc garde les fins de ligne qu'il a déjà dans le fichier (un éditeur
// Windows peut le passer en CRLF, comme le reste du catalogue) ; pour une
// première pose, il prend celles qui dominent dans le fichier. Sans cela,
// --verifier le voyait « périmé » pour une simple affaire de fins de ligne.
function blocPour(html) {
  const a = html.indexOf(DEBUT);
  const crlf = a !== -1 ? html.substr(a + DEBUT.length, 2) === '\r\n'
    : (html.match(/\r\n/g) || []).length * 2 > html.split('\n').length;
  return crlf ? bloc.replace(/\r?\n/g, '\r\n') : bloc;
}

function poser(html) {
  const b0 = blocPour(html);
  const a = html.indexOf(DEBUT);
  if (a !== -1) {
    const b = html.indexOf(FIN, a);
    if (b === -1) throw new Error('balise de fin du mode testeur introuvable');
    let fin = b + FIN.length;
    if (html[fin] === '\r') fin++;
    if (html[fin] === '\n') fin++;
    return html.slice(0, a) + b0 + html.slice(fin);
  }
  // Avant le premier script : TESTEUR doit exister avant que le code des verrous ne tourne.
  const i = html.indexOf('<script');
  if (i === -1) throw new Error('aucun <script> où poser le bloc');
  return html.slice(0, i) + b0 + html.slice(i);
}

const verifier = process.argv.includes('--verifier');
const fichiers = [path.join(RACINE, 'index.html')].concat(
  [...auCatalogue()].sort()
    .map(d => path.join(SIMS, d, 'index.html'))
    .filter(f => fs.existsSync(f)));

let enRetard = 0;
for (const f of fichiers) {
  const nom = path.relative(RACINE, f).replace(/\\/g, '/');
  const avant = fs.readFileSync(f, 'utf8');
  const apres = poser(avant);
  // Une simulation qui porte le bloc sans jamais lire TESTEUR afficherait le
  // badge sans rien ouvrir : c'est le cas qu'on veut voir échouer.
  const reste = apres.replace(blocPour(avant), '');
  const lu = path.dirname(f) === RACINE || /\bTESTEUR\b/.test(reste);
  if (!lu) { console.error('✗ ' + nom + ' : aucun verrou ne lit TESTEUR'); enRetard++; }
  if (avant === apres) { console.log('  ' + nom + ' : à jour'); continue; }
  if (verifier) { console.error('✗ ' + nom + ' : bloc absent ou périmé'); enRetard++; continue; }
  fs.writeFileSync(f, apres);
  console.log('✓ ' + nom + ' : bloc posé');
}
if (enRetard) {
  console.error('\n' + enRetard + ' fichier(s) à reprendre — lancer : node outils/testeur.js');
  process.exit(1);
}
