// Produit la version TÉLÉCHARGEABLE d'une simulation : un fichier HTML unique
// qui s'ouvre en double-clic, sans internet et sans rien d'autre à côté.
//
// Les simulations servies par le site partagent une feuille de polices
// (assets/polices.css) et les fichiers .woff2 qu'elle appelle : c'est ce qu'il
// faut faire en ligne, où le navigateur ne les télécharge qu'une fois pour
// tout le catalogue. Mais un fichier envoyé seul par WhatsApp ou copié sur une
// clé perd ces ressources : il fonctionne encore — rien n'y est cassé — mais
// il réclame un fichier absent et retombe sur les polices du système.
//
// Cet outil embarque donc les polices dans le fichier, en data:, ainsi que les
// médias de la simulation (son dossier medias/), et remplace le lien « retour
// au catalogue » par l'adresse du site en ligne, qui ne mène nulle part depuis
// un dossier de téléchargement.
//
// Usage : node outils/autonomiser.js            (toutes les simulations)
//         node outils/autonomiser.js triangles  (une seule)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const RACINE = path.join(__dirname, '..');
const SIMS = path.join(RACINE, 'simulations');
const SORTIE = path.join(RACINE, 'telechargement');
const SITE = 'https://edgboy.github.io/ike-simulations/';

/* assets/polices.css n'a qu'un @font-face par famille : ce sont des polices
   variables, un fichier couvre toutes les graisses. Jusqu'à v4.56.0, la feuille
   en déclarait quatre, une par graisse, pour deux fichiers identiques deux à
   deux : chaque version téléchargeable embarquait donc chaque police DEUX fois,
   106 Ko de trop sur 500. Le cache ne lit chaque fichier qu'une fois. */
const cache = new Map();
function enBase64(fichier) {
  if (!cache.has(fichier)) {
    cache.set(fichier, fs.readFileSync(fichier).toString('base64'));
  }
  return cache.get(fichier);
}

// Réécrit polices.css avec les woff2 en data:, prêt à être posé dans un <style>
function policesEmbarquees() {
  const css = fs.readFileSync(path.join(RACINE, 'assets', 'polices.css'), 'utf8').replace(/\r\n/g, '\n');
  return css.replace(/url\('polices\/([^']+)'\)/g, (_, nom) => {
    const f = path.join(RACINE, 'assets', 'polices', nom);
    if (!fs.existsSync(f)) throw new Error('Police introuvable : ' + nom);
    return "url('data:font/woff2;base64," + enBase64(f) + "')";
  });
}

// Les blocs communs du style « jeu », qu'outils/jeu.js recopie dans chaque
// simulation, arrivent avec tous leurs commentaires : environ 135 Ko. Leur
// source lisible vit dans outils/jeu/ et reste telle quelle sur le site. La
// version téléchargée les allège (environ 26 Ko de moins), ce qui la
// garde sous le budget de 500 Ko de la charte.
//
// L'allègement est sûr par construction : il ne réécrit aucune ligne de code,
// il ne fait qu'en retirer d'entières. Ce qui part, et rien d'autre :
//   - l'indentation et les espaces de fin de ligne ;
//   - les lignes vides ;
//   - dans le JS, les lignes qui commencent par // (après les espaces) ;
//   - les commentaires de bloc qui commencent une ligne et dont la fin « */ »
//     termine une ligne (un code qui suit la fermeture garde tout le commentaire).
// Une ligne retirée laisse toujours un saut de ligne entre ses voisines : la
// pose automatique des points-virgules ne change pas.
// Une ligne gardée qui laisse ouvert un gabarit (nombre impair d'accents graves),
// un commentaire de bloc (« /* » après le dernier « */ »), ou qui finit par une
// barre oblique inverse, fait passer en PRUDENCE : les lignes suivantes sont
// recopiées telles quelles, indentation comprise, jusqu'à la fermeture. Une
// chaîne ou une expression régulière qui contient « /* » ne fait donc que
// garder des lignes en trop.
// Garde-fou : le JS allégé doit encore se compiler (vm.Script), sinon l'outil
// s'arrête au lieu de publier un fichier cassé.
const BLOCS_JEU = [['/* ▼ THÈME JEU', '/* ▲ fin du thème jeu */', false], ['/* ▼ MOTEUR JEU', '/* ▲ fin du moteur jeu */', true]];
const impair = l => l.split('`').length % 2 === 0;
const resteOuvert = l => l.lastIndexOf('/*') > l.lastIndexOf('*/');
function allegerCorps(corps, js) {
  const lignes = corps.split('\n'), garde = [];
  let attente = '';                         // ce qui fait sortir de la prudence
  for (let i = 0; i < lignes.length; i++) {
    const brute = lignes[i], l = brute.trim();
    if (attente) {
      garde.push(brute);
      if (attente === '\\') attente = '';
      else if (attente === '`') { if (impair(l)) attente = ''; }
      else if (l.includes('*/')) attente = resteOuvert(l) ? '*/' : '';
      if (!attente && l.endsWith('\\')) attente = '\\';
      continue;
    }
    if (!l || (js && l.startsWith('//'))) continue;
    if (l.startsWith('/*')) {
      let j = i, k = brute.indexOf('*/', brute.indexOf('/*') + 2);
      while (k < 0 && ++j < lignes.length) k = lignes[j].indexOf('*/');
      if (k >= 0 && !lignes[j].slice(k + 2).trim()) { i = j; continue; }
    }
    garde.push(l);
    attente = impair(l) ? '`' : resteOuvert(l) ? '*/' : l.endsWith('\\') ? '\\' : '';
  }
  return garde.join('\n');
}
function allegerBlocsJeu(html, nom) {
  for (const [debut, fin, js] of BLOCS_JEU) {
    const a = html.indexOf(debut);
    if (a < 0) continue;
    const apresMarque = html.indexOf('*/', a) + 2;          // la ligne du marqueur reste
    const b = html.indexOf(fin, apresMarque);
    if (b < 0) throw new Error('bloc jeu sans sa fin : ' + debut);
    const corps = allegerCorps(html.slice(apresMarque, b), js);
    if (js) try { new vm.Script(corps); } catch (e) {
      throw new Error(nom + ' : le moteur jeu allégé ne se compile plus (' + e.message + ')');
    }
    html = html.slice(0, apresMarque) + '\n' + corps + '\n' + html.slice(b);
  }
  return html;
}

/* Les médias d'une simulation (photos, animations) vivent dans son dossier
   medias/ : en ligne, ils ne se chargent que si l'élève les ouvre. La version
   téléchargeable les embarque en data:, comme les polices. Une référence est
   une chaîne entre guillemets, 'medias/nom.ext' ou "medias/nom.ext" (un « ./ »
   devant est admis), dans le code ou dans un attribut. Un média absent, d'un
   type inconnu, ou une référence construite autrement (gabarit, concaténation)
   arrête l'outil : le fichier distribué ne doit rien réclamer à côté de lui. */
const TYPES_MEDIA = { webp:'image/webp', jpg:'image/jpeg', jpeg:'image/jpeg', png:'image/png', apng:'image/png', gif:'image/gif' };

function embarquerMedias(html, dossier) {
  const motif = /(["'])(?:\.\/)?medias\/([a-z0-9][a-z0-9._-]*)\.([a-z0-9]+)\1/g;
  // Toute mention de medias/, même dans un commentaire, doit être une référence
  // que l'outil sait embarquer. Sinon (chemin construit, ../medias, Medias/,
  // url( medias/…), le fichier distribué réclamerait un fichier à côté de lui.
  // Dans un commentaire, écrire « le dossier des médias ».
  const toutes = (html.match(/medias\//gi) || []).length, bonnes = (html.match(motif) || []).length;
  if (toutes !== bonnes) {
    const reste = html.replace(motif, ''), i = reste.search(/medias\//i);
    throw new Error(dossier + ' : mention de medias/ que l\'outil ne sait pas embarquer → '
      + reste.slice(Math.max(0, i - 24), i + 40).replace(/\s+/g, ' '));
  }
  return html.replace(motif, (_, q, nom, ext) => {
    const fichier = 'medias/' + nom + '.' + ext, f = path.join(SIMS, dossier, fichier);
    if (!TYPES_MEDIA[ext]) throw new Error(dossier + ' : type de média inconnu → ' + fichier);
    if (!fs.existsSync(f)) throw new Error(dossier + ' : média introuvable → ' + fichier);
    return q + 'data:' + TYPES_MEDIA[ext] + ';base64,' + fs.readFileSync(f).toString('base64') + q;
  });
}

function autonomiser(dossier, polices) {
  const source = path.join(SIMS, dossier, 'index.html');
  // Fins de ligne ramenées à LF : une copie de travail Windows (CRLF) produit
  // ainsi exactement les mêmes fichiers que le dépôt, et le contrôle de
  // fraîcheur du rituel de publication dit la même chose sur toutes les machines.
  let html = allegerBlocsJeu(fs.readFileSync(source, 'utf8').replace(/\r\n/g, '\n'), dossier);
  html = embarquerMedias(html, dossier);

  // Une simulation peut n'avoir aucun lien de polices — elle est alors déjà
  // autonome de ce côté-là. Ce n'est pas une erreur : on ne fait rien.
  const lien = '<link rel="stylesheet" href="../../assets/polices.css">';
  const avaitDesPolices = html.includes(lien);
  if (avaitDesPolices) html = html.replace(lien,
    '<!-- Polices embarquées : ce fichier ne dépend de rien. -->\n<style>\n' + polices + '\n</style>');

  // Le retour au catalogue pointe vers ../../index.html, qui n'existe pas à
  // côté d'un fichier téléchargé. On l'envoie vers le site.
  html = html.replace(/href="\.\.\/\.\.\/index\.html([^"]*)"/g,
    (_, ancre) => 'href="' + SITE + (ancre ? ancre.replace('#', '#') : '') + '" target="_blank" rel="noopener"');

  if (html.includes('../../')) {
    const restes = [...new Set(html.match(/[^"']*\.\.\/\.\.\/[^"']*/g) || [])];
    throw new Error(dossier + ' : références externes restantes → ' + restes.join(', '));
  }

  const cible = path.join(SORTIE, 'kondo-labo-' + dossier + '.html');
  fs.writeFileSync(cible, html);
  return { cible, taille: Buffer.byteLength(html), avaitDesPolices };
}

/* ---- Ce qu'on distribue, et pourquoi pas tout ----
   On ne rend téléchargeable que ce que le CATALOGUE annonce. Une simulation
   sans carte à l'accueil n'est pas un oubli : c'est le cas de l'atelier de
   molécules, qui n'a jamais été aligné sur le socle — ni quiz, ni liste de
   missions, ni polices de la charte — et qui existe pour être intégré par
   iframe dans une plateforme extérieure (voir docs/integration-atelier-molecules.md).
   Il reste servi en ligne à son adresse, qui ne doit pas bouger ; il n'a
   simplement rien à faire dans une archive destinée à un enseignant.

   La règle vaut mieux qu'une liste d'exceptions : ce qui n'est pas au
   catalogue ne part pas dans l'archive, aujourd'hui comme demain. */
function auCatalogue() {
  const cat = fs.readFileSync(path.join(RACINE, 'index.html'), 'utf8');
  const vus = new Set();
  const re = /dos:\s*'([a-z0-9-]+)'/g;
  let m;
  while ((m = re.exec(cat))) vus.add(m[1]);
  return vus;
}

const demande = process.argv[2];
const publiees = auCatalogue();
const dossiers = fs.readdirSync(SIMS)
  .filter(d => fs.existsSync(path.join(SIMS, d, 'index.html')))
  .filter(d => publiees.has(d))
  .filter(d => !demande || d === demande);
const ecartees = fs.readdirSync(SIMS)
  .filter(d => fs.existsSync(path.join(SIMS, d, 'index.html')) && !publiees.has(d));
if (!dossiers.length) {
  console.error('Aucune simulation à traiter' + (demande ? ' pour « ' + demande + ' »' : ''));
  process.exit(1);
}

fs.mkdirSync(SORTIE, { recursive: true });
const polices = policesEmbarquees();
const tailles = {};
let total = 0;
for (const d of dossiers) {
  const { cible, taille, avaitDesPolices } = autonomiser(d, polices);
  total += taille;
  tailles[d] = Math.round(taille / 1024);
  console.log(path.basename(cible).padEnd(38) + (taille / 1024).toFixed(0).padStart(5) + ' Ko' +
    (avaitDesPolices ? '' : '   (déjà autonome)'));
}

/* Le catalogue affiche le poids de chaque fichier : sur un forfait béninois,
   savoir avant de cliquer qu'on va prendre 380 Ko n'est pas un détail. On
   écrit donc le relevé ici plutôt que de le recopier à la main dans la page —
   recopié, il aurait menti dès la version suivante. Le relevé n'est complet
   que si l'outil a traité toutes les simulations. */
if (!demande) {
  fs.writeFileSync(path.join(SORTIE, 'tailles.json'), JSON.stringify(tailles, null, 1));
  console.log('\nrelevé des poids écrit dans telechargement/tailles.json');
}
// On annonce ce qui est écarté : un silence passerait pour un oubli.
if (ecartees.length)
  console.log('\nhors distribution, absente(s) du catalogue : ' + ecartees.join(', '));
console.log('\n' + dossiers.length + ' fichier(s) · ' + (total / 1024 / 1024).toFixed(1) + ' Mo au total');
