// Pose le STYLE « JEU » (thème sombre et moteur de scènes peintes) dans les
// simulations qui l'utilisent — d'abord celles de SVT.
//
// Le code commun vit dans outils/jeu/ :
//   theme.css    les panneaux de verre, les boutons, les fenêtres
//   peinture.js  la boîte à outils pour peindre des images au démarrage
//   anatomie.js  la maquette du torse humain (pour les simulations qui en ont besoin)
//   moteur.js    la scène plein écran, la caméra, les zones à toucher, le son
//
// Comme pour le mode testeur, ce code est RECOPIÉ dans chaque fichier, entre
// deux balises : une simulation doit rester un fichier unique qui s'ouvre seul,
// hors ligne. Cet outil remplace ce qui se trouve entre les balises ; il ne
// touche à rien d'autre. Pour convertir une nouvelle simulation, poser à la main
// les balises vides (voir respiration) et l'ajouter à la liste ci-dessous.
//
// Usage : node outils/jeu.js              (met à jour les blocs)
//         node outils/jeu.js --verifier   (échoue si un fichier n'est pas à jour)
'use strict';
const fs = require('fs');
const path = require('path');

const RACINE = path.join(__dirname, '..');
const JEU = path.join(__dirname, 'jeu');

// Chaque simulation n'embarque que ce dont elle se sert.
const SIMULATIONS = {
  respiration: ['peinture', 'anatomie', 'moteur'],
  alimentation: ['peinture', 'anatomie', 'moteur'],
  'regimes-alimentaires': ['peinture', 'moteur'],
  'lampe-de-poche': ['peinture', 'moteur'],
  combustions: ['peinture', 'moteur'],
  optique: ['peinture', 'moteur'],
  'flamme-bougie': ['peinture', 'moteur'],
  'marmites-noircies': ['peinture', 'moteur'],
};

const CSS_DEBUT = '/* ▼ THÈME JEU — bloc commun posé par outils/jeu.js, ne pas le modifier ici */';
const CSS_FIN = '/* ▲ fin du thème jeu */';
const JS_DEBUT = '/* ▼ MOTEUR JEU — bloc commun posé par outils/jeu.js, ne pas le modifier ici */';
const JS_FIN = '/* ▲ fin du moteur jeu */';

const lire = nom => fs.readFileSync(path.join(JEU, nom), 'utf8').replace(/\r\n/g, '\n').trim();

// Le bloc garde les fins de ligne qu'il a déjà dans le fichier, comme le fait
// outils/testeur.js : le dépôt stocke tout en LF, mais une copie de travail
// Windows (core.autocrlf=true, clone neuf, checkout) passe les fichiers en
// CRLF. Sans cela, --verifier y voyait « périmé » un bloc identique, et la
// mise à jour posait un bloc en LF au milieu d'un fichier en CRLF.
function remplacer(html, debut, fin, contenu, nom) {
  const a = html.indexOf(debut);
  if (a === -1) return null;
  const b = html.indexOf(fin, a);
  if (b === -1) throw new Error(nom + ' : balise de fin introuvable (' + fin + ')');
  const nl = html.substr(a + debut.length, 2) === '\r\n' ? '\r\n' : '\n';
  return html.slice(0, a) + debut + nl + contenu.replace(/\n/g, nl) + nl + html.slice(b);
}

const verifier = process.argv.includes('--verifier');
const seule = process.argv.slice(2).find(a => !a.startsWith('--'));
let enRetard = 0, poses = 0;

for (const [dossier, modules] of Object.entries(SIMULATIONS)) {
  if (seule && seule !== dossier) continue;
  const f = path.join(RACINE, 'simulations', dossier, 'index.html');
  const nom = 'simulations/' + dossier + '/index.html';
  if (!fs.existsSync(f)) { console.error('✗ ' + nom + ' : introuvable'); enRetard++; continue; }
  const avant = fs.readFileSync(f, 'utf8');
  // Les balises ne sont posées qu'une fois la simulation convertie : tant
  // qu'elles manquent, la simulation garde son ancien style, et ce n'est pas
  // une erreur.
  if (!avant.includes(CSS_DEBUT) && !avant.includes(JS_DEBUT)) {
    console.log('  ' + nom + ' : pas encore convertie');
    continue;
  }
  let apres = remplacer(avant, CSS_DEBUT, CSS_FIN, lire('theme.css'), nom);
  if (apres === null) throw new Error(nom + ' : balise du thème absente');
  const code = modules.map(m => lire(m + '.js')).join('\n\n');
  apres = remplacer(apres, JS_DEBUT, JS_FIN, code, nom);
  if (apres === null) throw new Error(nom + ' : balise du moteur absente');
  if (avant === apres) { console.log('  ' + nom + ' : à jour'); continue; }
  if (verifier) { console.error('✗ ' + nom + ' : bloc commun périmé'); enRetard++; continue; }
  fs.writeFileSync(f, apres);
  poses++;
  console.log('✓ ' + nom + ' : blocs posés (' + modules.join(', ') + ')');
}
if (enRetard) {
  console.error('\n' + enRetard + ' fichier(s) à reprendre — lancer : node outils/jeu.js');
  process.exit(1);
}
if (!verifier && !poses) console.log('Rien à changer.');
