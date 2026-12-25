/* Teste le modèle EXTRAIT DE LA SIMULATION, entre ses deux marqueurs.

   Lancer :  node simulations/flamme-bougie/test-modele.js [fichier]
   Sans argument : index.html du même dossier. Avec : le fichier donné
   (pour tester le bloc du modèle avant de le coller dans la page).
   DETAIL=1 écrit aussi chaque contrôle réussi ; TEMPS=1 la durée de chaque partie.

   Le point cardinal, pour chacune des cinq missions : elle est fausse au départ ;
   elle se gagne par les seuls gestes permis ; un trait du doigt ne la gagne pas ;
   un seul arrêt ne valide jamais deux étapes ; une seule étape est validée par
   appel de evaluer ; rien ne se valide tant que l'outil est tenu ; le carnet garde
   le même nombre de lignes et ne donne pas la réponse avant le constat. */
const vm = require('vm'), fs = require('fs'), path = require('path');
const fichier = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, 'index.html');
const src = fs.readFileSync(fichier, 'utf8').replace(/\r\n/g, '\n');
const d = src.indexOf('/*__DEBUT MODELE__*/'), f = src.indexOf('/*__FIN MODELE__*/');
if (d < 0 || f < d) { console.log('Marqueurs du modèle introuvables dans ' + fichier); process.exit(1); }
const bloc = src.slice(d, f);
const NOMS_EXPORTES = ['GEO', 'ZONES', 'EAU_FIN', 'O2_DEPART', 'O2_EXTINCTION', 'V_MAX', 'DUREES', 'SEUILS', 'N_ECH', 'OUTILS',
  'demiLargeur', 'hautBleu', 'demiSombre', 'demiJaune', 'zoneEn', 'auDessus', 'lieuEn',
  'etatNeuf', 'etatLibre', 'prendre', 'deplacer', 'lacher', 'reposer', 'avancer', 'progres',
  'allumer', 'poserCloche', 'leverCloche',
  'suiviNeuf', 'evaluer', 'predire', 'predictionPossible', 'retourPrediction',
  'diagnostic', 'masques', 'carnet', 'MISSIONS',
  'boutFil', 'voitFil', 'marques', 'dansFlamme'];
// Le bloc est joué dans une fonction : ses noms deviennent des variables locales, bien plus rapides à lire
// que les noms globaux d'un bac à sable (la grille d'arrêts appelle avancer deux millions de fois).
const M = {};
try {
  vm.runInNewContext('(function (Math) {' + bloc + ';' + NOMS_EXPORTES.map(n => 'sortie.' + n + ' = typeof ' + n + ' === \'undefined\' ? undefined : ' + n + ';').join('') + '})(Math);', { sortie:M });
} catch (err) { console.log('Le modèle ne se charge pas : ' + err.message); process.exit(1); }
{
  const absents = NOMS_EXPORTES.filter(n => M[n] === undefined);
  if (absents.length) { console.log('Noms absents du bloc (' + absents.length + ') : ' + absents.join(', ')); process.exit(1); }
}

let p = 0, e = 0;
const v = (n, r, a) => {
  const ok = r === a;
  if (ok) { p++; if (process.env.DETAIL) console.log('  ok    ' + n); }
  else { e++; console.log('  ECHEC ' + n + ' : attendu ' + a + ', obtenu ' + r); }
};
const proche = (n, r, a, tol) => v(n + ' (≈ ' + a + ', obtenu ' + (typeof r === 'number' ? Math.round(r * 1000) / 1000 : r) + ')', typeof r === 'number' && Math.abs(r - a) <= tol, true);
let t0 = Date.now();
const titre = t => { if (process.env.TEMPS) console.log('   (' + (Date.now() - t0) + ' ms)'); t0 = Date.now(); console.log('\n— ' + t); };
const J = x => JSON.stringify(x);
const copie = x => JSON.parse(JSON.stringify(x));
const G = M.GEO, DT = 1 / 60;
const maxDe = t => t.reduce((a, b) => Math.max(a, b), 0);
const propre = E => maxDe(E.fil.noir) === 0 && maxDe(E.fil.chaud) === 0 && maxDe(E.soucoupe.noir) === 0 && maxDe(E.allumette.brule) === 0;

/* ---------- les gestes, comme la scène les fait ---------- */
// un arrêt : on prend l'outil (s'il n'est pas tenu), on l'amène au point, on attend ; on ne lâche pas
function arret(E, x, y, cote, duree, dt) {
  const ev = [];
  if (E.pose !== 'main') M.prendre(E);
  M.deplacer(E, x, y, cote);
  const pas = dt || DT;
  for (let t = 0; t < duree - 1e-9; t += pas) M.avancer(E, pas).forEach(k => ev.push(k));
  return ev;
}
function attendre(E, duree, dt) {
  const ev = [], pas = dt || DT;
  for (let t = 0; t < duree - 1e-9; t += pas) M.avancer(E, pas).forEach(k => ev.push(k));
  return ev;
}
// un trait : l'outil traverse tout le cadre à la vitesse donnée, sans s'arrêter, puis il est lâché
function trait(E, y, sens, cote, vit, saccade) {
  const ev = [];
  M.prendre(E);
  let x = sens > 0 ? -34 : 48;
  // il arrive par le haut, sans ralentir : un outil long ne commence pas posé en travers de la flamme
  M.deplacer(E, x, 62, cote);
  for (let yy = 62; yy > y; yy -= vit * DT) { M.deplacer(E, x, yy, cote); M.avancer(E, DT).forEach(k => ev.push(k)); }
  M.deplacer(E, x, y, cote);
  let n = 0;
  while (sens > 0 ? x < 48 : x > -34) {
    x += sens * vit * DT; n++;
    if (!saccade || n % 2 === 0) M.deplacer(E, x, y, cote);      // saccade : le doigt n'est lu qu'une image sur deux
    M.avancer(E, DT).forEach(k => ev.push(k));
  }
  x = sens > 0 ? 48 : -34;
  for (let yy = y; yy < 62; yy += vit * DT) { M.deplacer(E, x, yy, cote); M.avancer(E, DT).forEach(k => ev.push(k)); }
  M.deplacer(E, x, 62, cote);
  M.lacher(E).forEach(k => ev.push(k));
  attendre(E, 1).forEach(k => ev.push(k));
  return ev;
}
// un trait de haut en bas, sur l'axe
function traitVertical(E, x, cote, vit) {
  const ev = [];
  M.prendre(E);
  let y = 62;
  M.deplacer(E, x, y, cote);
  while (y > -6) { y -= vit * DT; M.deplacer(E, x, y, cote); M.avancer(E, DT).forEach(k => ev.push(k)); }
  M.lacher(E).forEach(k => ev.push(k));
  attendre(E, 1).forEach(k => ev.push(k));
  return ev;
}
const predictionFaite = (i, mem, cle) => {
  const m = M.MISSIONS[i];
  if (!m.prediction) return;
  if (M.predictionPossible(i, mem)) M.predire(i, mem, cle || m.prediction.choix[0].cle);
};

/* ---------- une partie jouée par les seuls gestes permis ---------- */
function partie(i) {
  const P = { i, m:M.MISSIONS[i], E:M.etatNeuf(i), mem:M.suiviNeuf(), appels:0, avances:0, sauts:0, tenu:0, carnets:[], jalons:[], ev:[] };
  P.noter = () => P.carnets.push(M.carnet(i, P.E, P.mem));
  P.eval = () => {
    const avant = P.mem.etape, r = M.evaluer(i, P.E, P.mem);
    P.appels++;
    if (r.avance) { P.avances++; if (!r.finie) P.jalons.push({ E:copie(P.E), mem:copie(P.mem) }); }
    if (P.mem.etape - avant !== (r.avance ? 1 : 0)) P.sauts++;
    P.noter();
    return r;
  };
  P.predire = cle => { const ok = M.predire(i, P.mem, cle); P.eval(); return ok; };
  // on tient l'outil au point, on attend, puis on lâche ; evaluer pendant qu'on tient ne doit rien donner
  P.arret = (x, y, cote, duree) => {
    arret(P.E, x, y, cote, duree).forEach(k => P.ev.push(k));
    const r = M.evaluer(i, P.E, P.mem);
    if (r.avance) P.tenu++;
    P.noter();
    M.lacher(P.E).forEach(k => P.ev.push(k));
    return P.eval();
  };
  P.reposer = () => { M.reposer(P.E); P.noter(); };
  P.geste = quoi => { M[quoi](P.E).forEach(k => P.ev.push(k)); return P.eval(); };
  // le temps passe sans qu'on touche à rien : la scène évalue quand un événement arrive
  P.attendre = duree => {
    for (let t = 0; t < duree - 1e-9; t += DT) {
      const ev = M.avancer(P.E, DT);
      ev.forEach(k => P.ev.push(k));
      if (ev.length) P.eval();
    }
  };
  P.noter();
  return P;
}
// la solution de chaque mission ; pred : la clé de la prédiction choisie
const SOLUTIONS = [
  (P) => { P.arret(0, 31, 1, 2); P.arret(0, 42, 1, 2); P.arret(-1, 14, 1, 3.2); },
  (P, pred) => { P.predire(pred); P.arret(0, 31, 1, 2); P.arret(0, 42, 1, 2.5); P.arret(0, 4.5, 1, 2); },
  (P, pred) => { P.predire(pred); P.arret(0, 57, 1, 3.2); P.arret(0, 31, 1, 2.5); },
  (P, pred) => { P.predire(pred); P.arret(-20, 15, 1, 2); P.reposer(); P.arret(-20, 30, 1, 2); },
  (P, pred) => { P.geste('allumer'); P.predire(pred); P.geste('poserCloche'); P.attendre(13); },
];
const FAUSSES = [null, 'sombre', 'deux', 'partout', 'haut'], JUSTES = [null, 'orange', 'dans', 'bords', 'peu'];

/* ====================================================================== */
titre('La géométrie de la flamme');
{
  v('GEO.H', G.H, 50); v('GEO.W', G.W, 13);
  v('les limites des zones', J([G.Y_BLEU, G.C_BLEU, G.Y_SOMBRE, G.R_SOMBRE, G.Y_ARCHE, G.Y_ORANGE, G.BORD]), J([8, 9, 23, 6.5, 26, 35, 0.82]));
  v('V_MAX', M.V_MAX, 14); v('EAU_FIN', M.EAU_FIN, 0.13); v('O2_DEPART', M.O2_DEPART, 21); v('O2_EXTINCTION', M.O2_EXTINCTION, 15);
  v('le cadre fait 82 × 73 u', (G.cadre.x1 - G.cadre.x0) + ' × ' + (G.cadre.y1 - G.cadre.y0), '82 × 73');
  // les profils, recalculés ici
  const dL = y => (y >= 0 && y <= 50) ? 13 * Math.sin(Math.PI * Math.pow(y / 50, 0.6)) : 0;
  const hB = x => 8 + 9 * (x / 13) * (x / 13);                                 // la coupelle bleue
  const dS = y => (y >= 8 && y < 23) ? 6.5 * Math.sqrt(1 - Math.pow((y - 8) / 15, 2)) : 0;      // le dôme sombre
  const dJ = y => (y >= 0 && y < 35) ? 0.82 * dL(y) * (y > 26 ? Math.sqrt(1 - Math.pow((y - 26) / 9, 2)) : 1) : 0;   // le cœur jaune et son arche
  const zone = (x, y) => {
    const a = Math.abs(x);
    if (!(y >= 0 && y <= 50) || a > dL(y)) return null;
    if (y < hB(a)) return 'bleue';
    if (a < dS(y)) return 'sombre';
    if (a >= dJ(y)) return 'orange';
    return 'jaune';
  };
  let ecartProfil = 0, ecartZone = 0, trous = 0, dehors = 0, yLarge = 0, large = 0, gauche = 0, inconnue = 0;
  const vus = { bleue:0, sombre:0, jaune:0, orange:0 };
  for (let y = -6; y <= 62; y += 0.25) {
    ecartProfil = Math.max(ecartProfil, Math.abs(M.demiLargeur(y) - dL(y)), Math.abs(M.demiSombre(y) - dS(y)), Math.abs(M.demiJaune(y) - dJ(y)));
    for (let x = -13; x <= 13; x += 0.25) ecartProfil = Math.max(ecartProfil, Math.abs(M.hautBleu(x) - hB(x)));
    if (M.demiLargeur(y) > large) { large = M.demiLargeur(y); yLarge = y; }
    for (let x = -34; x <= 48; x += 0.25) {
      const z = M.zoneEn(x, y);
      if (z !== zone(x, y)) ecartZone++;
      const dedans = y >= 0 && y <= 50 && Math.abs(x) <= M.demiLargeur(y);
      if (dedans && !z) trous++;
      if (!dedans && z) dehors++;
      if (z !== M.zoneEn(-x, y)) gauche++;
      if (z !== null && !(z in vus)) inconnue++;
      if (z) vus[z]++;
    }
  }
  proche('les quatre profils sont ceux du cahier des charges (écart)', ecartProfil, 0, 1e-9);
  v('zoneEn et les quatre profils disent la même chose (points en désaccord)', ecartZone, 0);
  v('les quatre zones couvrent tout le fuseau, sur une grille de 0,25 u (points sans zone)', trous, 0);
  v('… et tout point du fuseau est dans l’une des quatre zones, pas une autre', inconnue, 0);
  v('zoneEn est symétrique : zoneEn(−x, y) = zoneEn(x, y) (points en désaccord)', gauche, 0);
  v('aucune zone hors du fuseau', dehors, 0);
  v('les quatre zones existent', Object.keys(vus).filter(k => vus[k] > 0).join(), 'bleue,sombre,jaune,orange');
  proche('la flamme est la plus large vers y = 16', yLarge, 15.75, 0.5);
  proche('sa demi-largeur la plus grande', large, 13, 0.01);
  // chaque zone contient un disque de rayon 4 u : de quoi y poser le bout du fil sans viser au pixel.
  // Mesuré : bleue 3,997 ; sombre 5,85 ; jaune 5,88 ; orange 4,60. La zone bleue fait juste 8 u de haut sur
  // l'axe et son bord du haut n'en fait pas partie (y < hautBleu) : le disque est donc essayé à 3,99 u.
  const disque = (zn, cx, cy, r) => {
    for (let a = 0; a < 48; a++) for (const k of [1, 0.66, 0.33, 0]) {
      if (M.zoneEn(cx + r * k * Math.cos(a * Math.PI / 24), cy + r * k * Math.sin(a * Math.PI / 24)) !== zn) return false;
    }
    return true;
  };
  Object.keys(vus).forEach(zn => {
    let n = 0;
    for (let y = 0; y <= 50; y += 0.25) for (let x = -13; x <= 13; x += 0.25) if (disque(zn, x, y, 3.99)) n++;
    v('la zone ' + zn + ' contient un disque de rayon 4 u, à 0,01 u près (' + n + ' centres possibles)', n > 0, true);
  });
  v('les quatre ronds de la prédiction (mission 2) sont chacun dans leur zone',
    M.MISSIONS[1].prediction.choix.map(c => M.zoneEn(c.x, c.y)).join(), M.MISSIONS[1].prediction.choix.map(c => c.cle).join());
  v('aucune coupe droite : le bleu remonte sur les côtés', M.zoneEn(10, 12) + ' ' + M.zoneEn(0, 12), 'bleue sombre');
  v('… et le cœur jaune se ferme par une arche', M.zoneEn(0, 33) + ' ' + M.zoneEn(7, 33), 'jaune orange');
  v('le haut de la mèche est dans la zone sombre', M.zoneEn(0, G.meche.haut), 'sombre');
  v('le pied de la flamme est bleu', M.zoneEn(0, 0), 'bleue');
  v('la pointe est orange', M.zoneEn(0, 50), 'orange');
  v('le bord, sur le côté, est orange', M.zoneEn(12, 16), 'orange');
  v('… et il s’appelle « sur le bord »', M.lieuEn(12, 16), 'sur le bord');
  v('lieux : bas, mèche, milieu, haut', [M.lieuEn(0, 4.5), M.lieuEn(0, 17), M.lieuEn(0, 31), M.lieuEn(0, 42)].join(' | '),
    'tout en bas | près de la mèche | au milieu | tout en haut');
  v('ZONES donne les quatre noms du guide', Object.keys(M.ZONES).map(k => M.ZONES[k].nom).join(), 'zone bleue,zone sombre,zone jaune,zone orange');
  // au-dessus de la pointe
  v('au-dessus de la pointe : (0 ; 58)', M.auDessus(0, 58), true);
  v('la pointe elle-même n’est pas « au-dessus »', M.auDessus(0, 50), false);
  v('à côté de la colonne', M.auDessus(14, 58), false);
  v('juste au-dessus de la pointe : (0 ; 50,5)', M.auDessus(0, 50.5), true);
  v('la soucoupe décalée de 12 u couvre encore la pointe', M.auDessus(12, 56), true);
  let mele = 0;
  for (let y = 50; y <= 62; y += 0.25) for (let x = -34; x <= 48; x += 0.25) if (M.auDessus(x, y) && M.zoneEn(x, y)) mele++;
  v('« au-dessus » ne touche aucune zone', mele, 0);
  v('le support de l’outil est hors de la flamme et dans le cadre',
    M.zoneEn(G.repos.x, G.repos.y) === null && G.repos.x < G.cadre.x1 && G.repos.y < G.cadre.y1, true);
  // les quatre ronds de la prédiction de la mission 2 tombent chacun dans la zone de leur clé
  v('les quatre ronds de la mission 2 sont chacun dans leur zone',
    M.MISSIONS[1].prediction.choix.map(c => M.zoneEn(c.x, c.y) === c.cle).join(), 'true,true,true,true');
  v('… avec un disque de 3 u autour de chacun', M.MISSIONS[1].prediction.choix.map(c => disque(c.cle, c.x, c.y, 3)).join(), 'true,true,true,true');
}

/* ====================================================================== */
titre('Les durées');
{
  const jusqua = (E, nom, max) => { for (let t = DT; t <= max; t += DT) if (M.avancer(E, DT).indexOf(nom) >= 0) return t; return -1; };
  let E = M.etatLibre('flamme', 'fil'); M.prendre(E); M.deplacer(E, 0, 31, 1);
  proche('le bout du fil est noir en 0,8 × 1,6 s', jusqua(E, 'filNoir', 5), 1.28, 0.04);
  attendre(E, 1);
  v('… plein en 1,6 s', E.fil.noir[0], 1);
  v('… et il ne chauffe pas dans la zone jaune', E.fil.chaud[0], 0);
  E = M.etatLibre('flamme', 'fil'); M.prendre(E); M.deplacer(E, 0, 42, 1);
  proche('le bout du fil est rouge en 0,8 × 1,4 s (en haut)', jusqua(E, 'filRouge', 5), 1.12, 0.04);
  v('… constat rougeHaut au même moment', !!E.constats.rougeHaut && !E.constats.rougeBas, true);
  E = M.etatLibre('flamme', 'fil'); M.prendre(E); M.deplacer(E, 0, 4.5, 1);
  proche('le bout du fil est rouge en 0,8 × 1,4 s (en bas)', jusqua(E, 'filRouge', 5), 1.12, 0.04);
  v('… constat rougeBas, pas rougeHaut', !!E.constats.rougeBas && !E.constats.rougeHaut, true);
  attendre(E, 1);
  M.deplacer(E, 30, 58, 1);
  attendre(E, 1.05);
  v('hors de la flamme, le fil refroidit en 1 s', maxDe(E.fil.chaud), 0);
  E = M.etatLibre('flamme', 'fil'); M.prendre(E); M.deplacer(E, -1, 14, 1);
  proche('le fil reste inchangé 2,5 s dans la zone sombre', jusqua(E, 'filInchange', 6), 2.5, 0.04);
  v('… son bout n’a ni noir ni chaleur', E.fil.noir[0] + E.fil.chaud[0] + E.fil.noir[2] + E.fil.chaud[2], 0);
  // le noir brûle dans une zone chaude
  E = M.etatLibre('flamme', 'fil'); arret(E, 0, 31, 1, 2);
  M.deplacer(E, 0, 42, 1);
  const tb = jusqua(E, 'noirBrule', 5);
  v('le noir disparaît en 0,85 × 1,2 s, après l’arrêt (entre 1,0 et 1,35 s : ' + tb.toFixed(2) + ')', tb >= 1.0 && tb <= 1.35, true);
  v('… le constat dit où', J([E.constats.noirBrule.zone, E.constats.noirBrule.lieu]), J(['orange', 'tout en haut']));
  // le noir reste hors de la flamme et dans la zone sombre
  E = M.etatLibre('flamme', 'fil'); arret(E, 0, 31, 1, 2); M.deplacer(E, 30, 58, 1); attendre(E, 3);
  v('hors de la flamme, le noir reste', E.fil.noir[0], 1);
  M.deplacer(E, -1, 14, 1); attendre(E, 3);
  v('dans la zone sombre, le noir reste', E.fil.noir[0], 1);
  v('… et le noir ne « brûle » pas là', E.constats.noirBrule, null);
  // la soucoupe
  E = M.etatLibre('flamme', 'soucoupe'); M.prendre(E); M.deplacer(E, 0, 31, 1);
  proche('la soucoupe est noire en 0,8 × 2 s', jusqua(E, 'soucoupeNoire', 5), 1.6, 0.04);
  E = M.etatLibre('flamme', 'soucoupe'); M.prendre(E); M.deplacer(E, 0, 57, 1);
  proche('la soucoupe reste propre 2,5 s au-dessus', jusqua(E, 'soucoupePropre', 6), 2.5, 0.04);
  E = M.etatLibre('flamme', 'soucoupe'); arret(E, 0, 43, 1, 4);
  v('dans la pointe orange, rien ne se dépose', maxDe(E.soucoupe.noir), 0);
  // l'allumette
  E = M.etatLibre('flamme', 'allumette'); M.prendre(E); M.deplacer(E, -20, 30, 1);
  let tA = -1; for (let t = DT; t <= 4 && tA < 0; t += DT) { M.avancer(E, DT); if (maxDe(E.allumette.brule) >= 0.8) tA = t; }
  proche('l’allumette est brûlée en 0,8 × 1,2 s', tA, 0.96, 0.04);
  // les pas de temps
  const a = M.etatLibre('flamme', 'fil'), b = M.etatLibre('flamme', 'fil');
  M.prendre(a); M.deplacer(a, 0, 31, 1); M.prendre(b); M.deplacer(b, 0, 31, 1);
  M.avancer(a, 5); M.avancer(b, 0.1);
  v('dt est borné à 0,1 s', J(a), J(b));
  M.avancer(a, -1); M.avancer(a, 0); M.avancer(a, NaN);
  v('un dt nul, négatif ou faux ne fait rien', J(a), J(b));
  const r = M.etatLibre('flamme', 'fil'), r0 = J(r);
  attendre(r, 2);
  v('au repos, avancer ne change rien', J(r), r0);
}

/* ====================================================================== */
titre('La règle de vitesse : un trait ne laisse pas de trace');
{
  M.OUTILS.forEach(outil => {
    let constats = 0, traces = 0, evenements = 0, n = 0;
    for (const y of [4, 15, 31, 42]) for (const sens of [1, -1]) for (const cote of [1, -1]) for (const saccade of [false, true]) {
      const E = M.etatLibre('flamme', outil);
      evenements += trait(E, y, sens, cote, 40, saccade).length;
      constats += E.nConstats; if (!propre(E)) traces++; n++;
    }
    // la soucoupe bute sur la mèche : son trait de haut en bas passe là où rien ne l'arrête (elle coupe encore le côté de la flamme)
    for (const cote of [1, -1]) for (const x of (outil === 'soucoupe' ? [22, -22, 25] : [0, -3, 5])) {
      const E = M.etatLibre('flamme', outil);
      evenements += traitVertical(E, x, cote, 40).length;
      constats += E.nConstats; if (!propre(E)) traces++; n++;
    }
    v(outil + ' : ' + n + ' traits à 40 u/s, aucun constat', constats, 0);
    v(outil + ' : … aucun événement', evenements, 0);
    v(outil + ' : … aucune trace sur l’outil', traces, 0);
  });
  // la limite est bien V_MAX
  let dernier = null;
  const passe = vit => { const E = M.etatLibre('flamme', 'fil'); trait(E, 31, 1, 1, vit, false); dernier = E; return maxDe(E.fil.noir); };
  v('à 15 u/s (au-dessus de V_MAX), rien ne s’accumule', passe(15), 0);
  v('à 13 u/s (au-dessous), le fil prend du noir', passe(13) > 0, true);
  v('à 13 u/s, pas encore de constat', dernier.nConstats, 0);
  passe(5);
  v('à 5 u/s, le bout se couvre de noir : y rester laisse une trace', !!dernier.constats.filNoir, true);
  // un arrêt après un geste vif
  const E = M.etatLibre('flamme', 'fil');
  M.prendre(E); M.deplacer(E, 40, 31, 1);
  for (let x = 40; x > 0; x -= 100 * DT) { M.deplacer(E, x, 31, 1); M.avancer(E, DT); }
  M.deplacer(E, 0, 31, 1);
  v('en plein geste vif, la vitesse dépasse V_MAX', E.vitesse > M.V_MAX, true);
  v('… et progres rend null', M.progres(E), null);
  let t0 = -1; for (let t = DT; t < 1 && t0 < 0; t += DT) { M.avancer(E, DT); if (E.fil.noir[0] > 0) t0 = t; }
  v('après l’arrêt, le noir commence en moins de 0,3 s (' + t0.toFixed(2) + ' s)', t0 > 0 && t0 < 0.3, true);
  // un trait ne valide rien, mission par mission
  for (let i = 0; i < 4; i++) {
    let avances = 0;
    for (const y of [4, 15, 31, 42, 57]) for (const sens of [1, -1]) {
      const Em = M.etatNeuf(i), mem = M.suiviNeuf();
      predictionFaite(i, mem); M.evaluer(i, Em, mem);
      const etape = mem.etape;
      trait(Em, y, sens, sens, 40, false);
      for (let k = 0; k < 4; k++) M.evaluer(i, Em, mem);
      avances += mem.etape - etape;
    }
    v('mission ' + (i + 1) + ' : dix traits, aucune étape gagnée', avances, 0);
  }
}

/* ====================================================================== */
titre('Les cinq missions');
for (let i = 0; i < 5; i++) {
  const m = M.MISSIONS[i], N = 'M' + (i + 1) + ' ';
  // la forme
  v(N + 'forme', ['cle', 'titre', 'objectif', 'plan', 'outil', 'prediction', 'etapes', 'diagnostics', 'indice', 'retenir'].filter(k => !(k in m)).join(), '');
  v(N + 'plan et outil', m.plan + ' ' + m.outil, ['flamme fil', 'flamme fil', 'flamme soucoupe', 'flamme allumette', 'cloche null'][i]);
  v(N + 'nombre d’étapes', m.etapes.length, [3, 4, 3, 3, 4][i]);
  v(N + 'une étape de prédiction exactement, si la mission en a une', m.etapes.filter(x => x.attend === 'prediction').length, m.prediction ? 1 : 0);
  // fausse au départ
  {
    const E = M.etatNeuf(i), mem = M.suiviNeuf();
    v(N + 'paillasse neuve : outil au repos, propre', E.pose === 'repos' && propre(E) && E.nConstats === 0, true);
    v(N + 'plan de la paillasse', E.plan + ' ' + E.outil + ' ' + E.bougie + ' ' + E.cloche,
      i < 4 ? 'flamme ' + m.outil + ' allumee levee' : 'cloche null eteinte levee');
    v(N + 'fausse au départ', J(M.evaluer(i, E, mem)), J({ avance:false, finie:false }));
    v(N + 'aucune étape n’est vraie au départ', m.etapes.map(x => !!x.test(E, mem)).join(), m.etapes.map(() => 'false').join());
    attendre(E, 20, 0.1);
    v(N + 'attendre sans rien faire ne gagne rien', M.evaluer(i, E, mem).avance || E.nConstats > 0, false);
    v(N + 'carnet : que des « ? » au départ', M.carnet(i, E, mem).map(l => l.valeur).join(''), M.carnet(i, E, mem).map(() => '?').join(''));
    if (m.prediction) {
      // la prédiction seule ne valide que son étape, et seulement quand son tour vient
      m.prediction.choix.forEach(c => {
        const E2 = M.etatNeuf(i), mem2 = M.suiviNeuf();
        const possible = M.predictionPossible(i, mem2), ok = M.predire(i, mem2, c.cle);
        let n = 0; for (let k = 0; k < 5; k++) if (M.evaluer(i, E2, mem2).avance) n++;
        v(N + 'prédiction « ' + c.texte + ' » seule : ' + (i === 4 ? 'refusée avant son tour' : 'une étape, pas plus'), possible + ' ' + ok + ' ' + n, i === 4 ? 'false false 0' : 'true true 1');
      });
      const mem3 = M.suiviNeuf();
      v(N + 'une clé inconnue est refusée', M.predire(i, mem3, 'nimporte') || mem3.prediction !== null, false);
    } else v(N + 'pas de prédiction', M.predictionPossible(i, M.suiviNeuf()), false);
  }
  // gagnable par les seuls gestes permis, avec une prédiction fausse puis une juste
  [FAUSSES[i], JUSTES[i]].forEach((pred, k) => {
    if (k === 1 && !m.prediction) return;
    const P = partie(i), Q = k ? 'prédiction juste : ' : (m.prediction ? 'prédiction fausse : ' : '');
    SOLUTIONS[i](P, pred);
    v(N + Q + 'gagnée par les gestes permis', P.mem.finie, true);
    v(N + Q + 'autant d’avancées que d’étapes', P.avances, m.etapes.length);
    v(N + Q + 'une seule étape par appel de evaluer', P.sauts, 0);
    v(N + Q + 'rien n’est validé tant que l’outil est tenu', P.tenu, 0);
    v(N + Q + 'carnet : même nombre de lignes du début à la fin (' + P.carnets[0].length + ')',
      P.carnets.every(c => c.length === P.carnets[0].length), true);
    v(N + Q + 'carnet : mêmes lignes, dans le même ordre', P.carnets.every(c => c.map(l => l.cle).join() === P.carnets[0].map(l => l.cle).join()), true);
    const fin = P.carnets[P.carnets.length - 1];
    v(N + Q + 'carnet : tout est rempli à la fin', fin.filter(l => l.valeur === '?').length, 0);
    if (m.prediction) {
      const r = M.retourPrediction(i, P.mem);
      v(N + Q + 'le retour dit si l’idée était juste', r.juste, k === 1);
      v(N + Q + 'le retour a un texte', r.texte.length > 10, true);
    }
    v(N + Q + 'une fois finie, evaluer ne bouge plus', J(M.evaluer(i, P.E, P.mem)), J({ avance:false, finie:true }));
  });
  // le carnet ne donne pas la réponse avant le constat
  {
    const P = partie(i), mots = ['zone', 'noir de', 'blanche', 'marque', 'bord', 'un peu', 'éteint', 'monte', 'jaune', 'orange', 'bleu', 'sombre'];
    const noms = P.carnets[0].map(l => l.nom).join(' | ').toLowerCase();
    v(N + 'les noms des lignes du carnet ne donnent pas la réponse', mots.filter(x => noms.indexOf(x) >= 0).join(), '');
    SOLUTIONS[i](P, FAUSSES[i]);
    // chaque ligne ne se remplit qu'une fois, et ne revient pas à « ? »
    let retours = 0;
    for (let k = 1; k < P.carnets.length; k++) P.carnets[k].forEach((l, j) => { if (l.valeur === '?' && P.carnets[k - 1][j].valeur !== '?') retours++; });
    v(N + 'aucune ligne du carnet ne revient à « ? »', retours, 0);
    if (i === 0) {
      const fin = P.carnets[P.carnets.length - 1];
      v('M1 carnet : des lieux, jamais un nom de zone', fin.map(l => l.valeur).join(' | '), 'au milieu | tout en haut | près de la mèche');
      const apres1 = P.carnets.filter(c => c[0].valeur !== '?')[0];
      v('M1 carnet : après le premier constat, les deux autres lignes sont encore « ? »', apres1.map(l => l.valeur).join(' | '), 'au milieu | ? | ?');
    }
  }
}

/* ====================================================================== */
titre('Un seul arrêt ne valide jamais deux étapes (grille d’arrêts de 3 s)');
for (let i = 0; i < 4; i++) {
  // les départs : la mission neuve (prédiction faite), puis l'état après chaque étape de la solution
  const P = partie(i); SOLUTIONS[i](P, FAUSSES[i]);
  const E0 = M.etatNeuf(i), mem0 = M.suiviNeuf();
  predictionFaite(i, mem0, FAUSSES[i]); M.evaluer(i, E0, mem0);
  // la grille décalée tombe entre les unités : le bout du fil y chevauche les limites des zones
  const departs = [{ nom:'départ', E:E0, mem:mem0, pas:2 }, { nom:'départ, grille décalée', E:E0, mem:mem0, pas:2.7, dx:0.7, dy:0.4 }];
  P.jalons.filter(j => j.mem.etape > mem0.etape).forEach(j => {
    departs.push({ nom:'après l’étape ' + j.mem.etape, E:j.E, mem:j.mem, pas:4 });
    const R = copie(j.E); M.reposer(R);
    departs.push({ nom:'après l’étape ' + j.mem.etape + ', outil reposé', E:R, mem:j.mem, pas:4 });
  });
  departs.forEach(D => {
    let pire = 0, gagnants = 0, n = 0;
    for (let y = -6 + (D.dy || 0); y <= 62; y += D.pas) for (let x = -34 + (D.dx || 0); x <= 48; x += D.pas) for (const cote of [1, -1]) {
      const E = copie(D.E), mem = copie(D.mem), avant = mem.etape;
      arret(E, x, y, cote, 3, 1 / 30);
      M.lacher(E);
      for (let k = 0; k < 5; k++) M.evaluer(i, E, mem);
      const gain = mem.etape - avant;
      pire = Math.max(pire, gain); if (gain > 0) gagnants++; n++;
    }
    const part = Math.round(1000 * gagnants / n) / 10;
    v('M' + (i + 1) + ' ' + D.nom + ' : aucun des ' + n + ' arrêts ne valide deux étapes', pire <= 1, true);
    v('M' + (i + 1) + ' ' + D.nom + ' : pas trop facile (' + part + ' % des arrêts gagnent une étape, 35 % au plus)', part <= 35, true);
    // deux cas où un seul arrêt ne peut rien : l'allumette déjà brûlée (il en faut une neuve), le fil essuyé (il faut le noircir encore)
    const bloque = (i === 3 && D.nom === 'après l’étape 2') || (i === 1 && D.nom === 'après l’étape 2, outil reposé');
    v('M' + (i + 1) + ' ' + D.nom + (bloque ? ' : aucun arrêt seul ne gagne (il faut deux gestes)' : ' : faisable (au moins un arrêt gagne)'), gagnants > 0, !bloque);
  });
}

/* ====================================================================== */
titre('Rien ne se valide tant que l’outil est tenu');
{
  const E = M.etatNeuf(0), mem = M.suiviNeuf();
  const ev = arret(E, 0, 31, 1, 2);
  v('le constat est fait pendant qu’on tient', ev.join(), 'filNoir');
  v('… mais evaluer ne valide rien', J(M.evaluer(0, E, mem)) + ' ' + mem.etape, J({ avance:false, finie:false }) + ' 0');
  v('… le diagnostic invite à lâcher', M.diagnostic(0, E, mem), 'Lâche-le pour regarder.');
  M.lacher(E);
  v('au lâcher, l’étape est validée', J(M.evaluer(0, E, mem)), J({ avance:true, finie:false }));
  // tout trouver en tenant : toujours une étape par appel
  const E2 = M.etatNeuf(0), mem2 = M.suiviNeuf();
  arret(E2, 0, 31, 1, 2); arret(E2, 0, 42, 1, 2); arret(E2, -1, 14, 1, 3.2);
  v('trois constats faits sans lâcher', E2.nConstats >= 3, true);
  v('… aucune étape', M.evaluer(0, E2, mem2).avance, false);
  M.lacher(E2);
  const suite = [M.evaluer(0, E2, mem2), M.evaluer(0, E2, mem2), M.evaluer(0, E2, mem2), M.evaluer(0, E2, mem2)];
  v('… puis une étape par appel', suite.map(r => (r.avance ? 'a' : '-') + (r.finie ? 'F' : '')).join(' '), 'a a aF -F');
  // la soucoupe tenue
  const E3 = M.etatNeuf(2), mem3 = M.suiviNeuf();
  M.predire(2, mem3, 'dans'); M.evaluer(2, E3, mem3);
  arret(E3, 0, 57, 1, 3.2);
  v('soucoupe tenue : constat fait, étape non validée', !!E3.constats.soucoupePropre && !M.evaluer(2, E3, mem3).avance, true);
  v('… « Lâche-la pour regarder. »', M.diagnostic(2, E3, mem3), 'Lâche-la pour regarder.');
}

/* ====================================================================== */
titre('L’allumette');
{
  const attendu = (x0, y, cote) => {      // ce que les profils annoncent : brûlé partout sauf dans la zone sombre
    const t = []; for (let k = 0; k < 44; k++) { const z = M.zoneEn(x0 + cote * k, y); t.push(z && z !== 'sombre' ? 1 : 0); } return t.join('');
  };
  const poser = (y, cote) => {
    const E = M.etatLibre('flamme', 'allumette');
    const ev = arret(E, cote > 0 ? -20 : 20, y, cote, 2);
    M.lacher(E).forEach(k => ev.push(k));
    return { E, ev, L:M.marques(E), dessin:E.allumette.brule.map(b => b >= 0.8 ? 1 : 0).join('') };
  };
  for (const y of [10, 12, 15, 18, 21]) for (const cote of [1, -1]) {
    const R = poser(y, cote), x0 = cote > 0 ? -20 : 20, N = 'y = ' + y + (cote > 0 ? ', prise à droite' : ', prise à gauche') + ' : ';
    v(N + 'deux marques', R.L.length, 2);
    v(N + 'constat deuxMarques au lâcher, pas uneMarque', R.ev.join(), 'deuxMarques');
    v(N + 'les marques sont celles que les profils annoncent', R.dessin, attendu(x0, y, cote));
    if (R.L.length === 2) {
      const xs = R.L.map(m => [x0 + cote * m[0], x0 + cote * m[1]]);
      v(N + 'marques symétriques', xs[0][0] + xs[1][1] === 0 && xs[0][1] + xs[1][0] === 0, true);
      v(N + 'au moins 5 échantillons intacts au milieu (' + (R.L[1][0] - R.L[0][1] - 1) + ')', R.L[1][0] - R.L[0][1] - 1 >= 5, true);
    }
  }
  for (const cote of [1, -1]) {
    const R = poser(30, cote), x0 = cote > 0 ? -20 : 20;
    v('y = 30 : une seule marque', R.L.length, 1);
    v('y = 30 : constat uneMarque, pas deuxMarques', R.ev.join(), 'uneMarque');
    v('y = 30 : la marque annoncée par le profil', R.dessin, attendu(x0, 30, cote));
    const B = poser(4, cote);
    v('y = 4 : une seule marque, d’un bord à l’autre', B.L.length === 1 && B.dessin === attendu(x0, 4, cote), true);
    v('y = 4 : sa largeur est celle de la flamme (' + (B.L[0][1] - B.L[0][0] + 1) + ' u)', B.L[0][1] - B.L[0][0] + 1, 2 * Math.floor(M.demiLargeur(4)) + 1);
    v('y = 4 : aucun constat', B.ev.join(), '');
    const mem = M.suiviNeuf(); M.predire(3, mem, 'bords'); M.evaluer(3, B.E, mem);
    v('y = 4 : le diagnostic dit ce qui se passe', (M.diagnostic(3, B.E, mem) || '').indexOf('d’un bord à l’autre') >= 0, true);
  }
  // sortie de la flamme sans lâcher : le constat est fait, mais rien n'est validé tant qu'on tient
  const E = M.etatNeuf(3), mem = M.suiviNeuf(); M.predire(3, mem, 'milieu'); M.evaluer(3, E, mem);
  arret(E, -20, 15, 1, 2);
  v('dans la flamme, tenue : pas encore de constat', E.constats.deuxMarques, null);
  M.deplacer(E, -20, 58, 1);
  const ev = attendre(E, 0.5);
  v('sortie vivement de la flamme : le constat se fait', ev.join(), 'deuxMarques');
  v('… rien n’est validé tant qu’on la tient', M.evaluer(3, E, mem).avance, false);
  M.lacher(E);
  v('… validé au lâcher', M.evaluer(3, E, mem).avance, true);
  // une allumette déjà brûlée ne donne pas « une seule marque »
  arret(E, -20, 30, 1, 2); M.lacher(E);
  v('allumette déjà brûlée, posée plus haut : pas de constat', E.constats.uneMarque, null);
  v('… le diagnostic propose d’en prendre une neuve', (M.diagnostic(3, E, mem) || '').indexOf('neuve') >= 0, true);
  M.reposer(E);
  v('reposée : une allumette neuve', maxDe(E.allumette.brule) === 0 && E.allumette.yBas === null, true);
  arret(E, -20, 30, 1, 2); M.lacher(E);
  v('allumette neuve, plus haut : une seule marque', !!E.constats.uneMarque, true);
  // sortie lente : le bois traîne dans le bord de la flamme, le milieu n'est plus intact
  const L = M.etatLibre('flamme', 'allumette');
  arret(L, -20, 15, 1, 2);
  for (let x = -20; x < 30; x += 6 * DT) { M.deplacer(L, x, 15, 1); M.avancer(L, DT); }
  M.lacher(L);
  v('retirée lentement à travers le bord : plus deux marques nettes', L.constats.deuxMarques, null);
}

/* ====================================================================== */
titre('La soucoupe');
{
  const E = M.etatNeuf(2), mem = M.suiviNeuf(); M.predire(2, mem, 'dessus'); M.evaluer(2, E, mem);
  arret(E, 0, 31, 1, 2.5); M.lacher(E);
  v('descendue d’abord dans la flamme : elle noircit', !!E.constats.soucoupeNoire, true);
  v('… l’étape « au-dessus » n’est pas validée', M.evaluer(2, E, mem).avance, false);
  arret(E, 0, 57, 1, 4); M.lacher(E);
  v('noire, tenue au-dessus : pas de constat « propre »', E.constats.soucoupePropre, null);
  v('… diagnostic', M.diagnostic(2, E, mem), 'Elle noircit déjà. Repose-la sur son chiffon, puis tiens-la plus haut.');
  M.reposer(E);
  v('reposée : essuyée, constats gardés', maxDe(E.soucoupe.noir) === 0 && !!E.constats.soucoupeNoire, true);
  // le dépôt est là où le dessous est dans la zone jaune
  const S = M.etatLibre('flamme', 'soucoupe'); arret(S, 3, 31, 1, 2.5);
  v('le dépôt suit la zone jaune', S.soucoupe.noir.map((n, k) => n >= 0.8 ? 1 : 0).join(''),
    S.soucoupe.noir.map((n, k) => M.zoneEn(3 - 15 + k, 31) === 'jaune' ? 1 : 0).join(''));
  const T = M.etatLibre('flamme', 'soucoupe'); arret(T, 20, 57, 1, 4);
  v('à côté de la colonne : pas de constat', T.nConstats, 0);
}

/* ====================================================================== */
titre('La bougie sous la cloche');
{
  const C = G.cloche;
  v('la cloche entre dans la cuve', C.cloche.rayon < C.cuve.demi && C.cloche.bas > C.cuve.fond, true);
  v('la cloche posée couvre la flamme', C.cloche.sommet > C.meche + C.flamme && C.cloche.rayon > C.flotteur.rayon, true);
  v('la cloche levée dégage la mèche', C.cloche.levee > C.meche + C.flamme, true);
  let E = M.etatLibre('cloche', 'fil');
  v('plan « cloche » : pas d’outil, bougie éteinte, cloche levée', J([E.outil, E.bougie, E.cloche, E.force, E.eau]), J([null, 'eteinte', 'levee', 0, 0]));
  v('poser la cloche sur une bougie éteinte : aucun constat', M.poserCloche(E).join() + E.nConstats, '0');
  const mem = M.suiviNeuf();
  v('… diagnostic', M.diagnostic(4, E, mem), 'La cloche couvre une bougie éteinte. Il ne se passe rien.');
  v('allumer sous la cloche posée : refusé', M.allumer(E).join() + E.bougie, 'eteinte');
  attendre(E, 20);
  v('… rien ne se passe', E.eau + ' ' + E.nConstats, '0 0');
  v('lever la cloche', M.leverCloche(E).join(), 'clocheLevee');
  v('allumer', M.allumer(E).join() + ' ' + E.bougie + ' ' + E.force, 'allumee allumee 1');
  attendre(E, 60);
  v('sans cloche, la bougie brûle tant qu’on veut', E.bougie + ' ' + E.force + ' ' + E.o2, 'allumee 1 21');
  v('poser la cloche', M.poserCloche(E).join(), 'clochePosee');
  let tExt = -1, tEau = -1, o2Ext = null, eauExt = null, forceAvant = null, recule = 0, eauPrec = 0, eau6 = null;
  for (let t = DT; t <= 14; t += DT) {
    const avant = E.force;
    const ev = M.avancer(E, DT);
    if (ev.indexOf('eteinteSeule') >= 0) { tExt = t; o2Ext = E.o2; eauExt = E.eau; forceAvant = avant; }
    if (ev.indexOf('eauMontee') >= 0) tEau = t;
    if (E.eau < eauPrec - 1e-12) recule++;
    if (Math.abs(t - 6) < DT / 2) eau6 = E.eau;
    eauPrec = E.eau;
  }
  proche('la flamme s’éteint après 9 s', tExt, 9, 0.05);
  v('extinction à 15', o2Ext, 15);
  proche('juste avant, la flamme est au quart', forceAvant, 0.25, 0.01);
  v('éteinte : force 0', E.force + ' ' + E.bougie, '0 eteinte');
  v('à 6 s, l’eau n’a pas commencé à monter', eau6, 0);
  proche('à l’extinction, l’eau a fait un cinquième de sa montée', eauExt / M.EAU_FIN, 0.2, 0.02);
  proche('l’eau finit de monter 3 s après', tEau - tExt, 3, 0.05);
  v('eau finale à EAU_FIN', E.eau, M.EAU_FIN);
  v('l’eau ne redescend jamais sous la cloche', recule, 0);
  v('la fumée est retombée', E.fumee, 0);
  attendre(E, 30);
  v('ensuite plus rien ne change', E.eau + ' ' + E.o2 + ' ' + E.bougie, M.EAU_FIN + ' 15 eteinte');
  v('lever la cloche après la fin : les constats restent', M.leverCloche(E).join() + ' ' + !!E.constats.eteinteSeule + ' ' + !!E.constats.eauMontee, 'clocheLevee true true');
  attendre(E, 1.6);
  v('… l’air revient à 21, l’eau redescend, la bougie reste éteinte', J([E.o2, E.eau, E.bougie]), J([21, 0, 'eteinte']));
  // la fumée monte puis retombe
  E = M.etatLibre('cloche'); M.allumer(E); M.poserCloche(E); attendre(E, 9.3);
  v('après l’extinction, de la fumée', E.fumee > 0.5, true);
  // lever avant la fin
  E = M.etatNeuf(4); const m5 = M.suiviNeuf();
  M.allumer(E); M.evaluer(4, E, m5); M.predire(4, m5, 'peu'); M.evaluer(4, E, m5); M.poserCloche(E); M.evaluer(4, E, m5);
  v('M5 : trois étapes faites', m5.etape, 3);
  attendre(E, 5); M.leverCloche(E);
  v('levée à 5 s : l’air revient, la flamme reprend', J([E.o2, E.force, E.bougie]), J([21, 1, 'allumee']));
  v('… diagnostic', M.diagnostic(4, E, m5), 'L’air est revenu. Repose la cloche et attends.');
  M.poserCloche(E);
  v('reposée : le diagnostic s’efface', M.diagnostic(4, E, m5), null);
  attendre(E, 10); M.leverCloche(E);
  v('levée après l’extinction, avant la fin de l’eau : « éteinte » est effacé', E.constats.eteinteSeule, null);
  v('… diagnostic', M.diagnostic(4, E, m5), 'L’air est revenu. Rallume la bougie, repose la cloche et attends.');
  attendre(E, 30); M.poserCloche(E); attendre(E, 30);
  v('… reposée sur la bougie éteinte : la mission ne se gagne pas', M.evaluer(4, E, m5).avance || !!E.constats.eauMontee, false);
  M.leverCloche(E); attendre(E, 2); M.allumer(E); M.poserCloche(E);
  const ev = attendre(E, 13);
  v('rallumée, recouverte, attendue : extinction puis eau', ev.join(), 'eteinteSeule,eauMontee');
  v('… mission gagnée', J(M.evaluer(4, E, m5)), J({ avance:true, finie:true }));
  // aucun geste seul ne valide deux étapes
  for (const geste of ['allumer', 'poserCloche', 'leverCloche']) {
    const X = M.etatNeuf(4), mx = M.suiviNeuf();
    M[geste](X); attendre(X, 20);
    let n = 0; for (let k = 0; k < 5; k++) if (M.evaluer(4, X, mx).avance) n++;
    v('M5 : « ' + geste + ' » seul, puis 20 s : ' + (geste === 'allumer' ? 'une étape' : 'aucune étape'), n, geste === 'allumer' ? 1 : 0);
  }
  v('progres sous la cloche : null levée, un nombre posée',
    (() => { const X = M.etatLibre('cloche'); const a = M.progres(X); M.allumer(X); M.poserCloche(X); attendre(X, 6); const b = M.progres(X); return a === null && b > 0.4 && b < 0.6; })(), true);
}

/* ====================================================================== */
titre('Reposer, déterminisme, anneau, masques, diagnostics');
{
  for (const outil of M.OUTILS) {
    const E = M.etatLibre('flamme', outil);
    arret(E, outil === 'fil' ? 0 : (outil === 'soucoupe' ? 0 : -20), 31, 1, 2.5); M.lacher(E);
    const sale = !propre(E), n = E.nConstats;
    M.reposer(E);
    v(outil + ' : reposer remet à neuf', sale && propre(E) && E.pose === 'repos' && E.x === G.repos.x && E.y === G.repos.y && E.vitesse === 0, true);
    v(outil + ' : les constats restent', E.nConstats === n && n > 0, true);
    const avant = J(E); M.deplacer(E, 0, 31, 1); attendre(E, 2);
    v(outil + ' : au repos, deplacer et avancer sont sans effet', J(E), avant);
  }
  // bornes de deplacer
  const B = M.etatLibre('flamme', 'fil'); M.prendre(B); M.deplacer(B, -500, 500, -1);
  v('deplacer est borné (haut, gauche)', B.x + ' ' + B.y + ' ' + B.cote, '-34 62 -1');
  M.deplacer(B, 500, -500, 1);
  v('deplacer est borné (bas, droite)', B.x + ' ' + B.y + ' ' + B.cote, '48 -6 1');
  // déterminisme
  const jouer = () => {
    const E = M.etatLibre('flamme', 'fil'), ev = [];
    arret(E, 0, 31, 1, 1.7).forEach(k => ev.push(k));
    for (let x = 0; x < 9; x += 0.07) { M.deplacer(E, x, 31 + x, 1); M.avancer(E, 0.013).forEach(k => ev.push(k)); }
    arret(E, 1, 42, -1, 1.9, 0.021).forEach(k => ev.push(k));
    M.lacher(E); attendre(E, 0.7, 0.033);
    return J(E) + ev.join();
  };
  v('avancer est déterministe', jouer(), jouer());
  v('le bloc n’appelle ni horloge ni hasard', /Math\.random|Date\.now|new Date|performance\.|document\.|window\./.test(bloc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')), false);
  // l'anneau
  const A = M.etatLibre('flamme', 'fil');
  v('progres : null au repos', M.progres(A), null);
  arret(A, 0, 31, 1, 0.8);
  proche('progres : la moitié du noir à 0,8 s', M.progres(A), 0.5, 0.03);
  arret(A, 30, 58, 1, 1);
  v('progres : null hors de la flamme', M.progres(A), null);
  const A2 = M.etatLibre('flamme', 'fil'); arret(A2, -1, 14, 1, 1.25);
  proche('progres : dans la zone sombre, il compte le séjour', M.progres(A2), 0.5, 0.03);
  const A3 = M.etatLibre('flamme', 'soucoupe'); arret(A3, 0, 57, 1, 1.25);
  proche('progres : soucoupe au-dessus', M.progres(A3), 0.5, 0.03);
  // les masques (vrai = à cacher)
  v('masques : noms cachés en mission 1', M.masques(0, M.suiviNeuf(), []).noms, true);
  v('masques : noms cachés en mission 1 rejouée', M.masques(0, M.suiviNeuf(), [0, 1, 2]).noms, true);
  v('masques : noms montrés à la réussite de la mission 1', M.masques(0, { etape:3, prediction:null, finie:true }, []).noms, false);
  v('masques : noms montrés ensuite', [1, 2, 3].map(i => M.masques(i, M.suiviNeuf(), [0]).noms).join(), 'false,false,false');
  v('masques : noms montrés en exploration libre', M.masques(null, null, []).noms, false);
  // les diagnostics : ce qui vient de se passer, jamais où aller
  const D = M.etatNeuf(0), md = M.suiviNeuf();
  v('diagnostic : rien au repos', M.diagnostic(0, D, md), null);
  arret(D, 0, 42, 1, 2); M.lacher(D);
  v('diagnostic : rouge quand on cherche le noir', M.diagnostic(0, D, md), 'Ici, le fil devient rouge. Ce n’est pas ce que tu cherches.');
  arret(D, 30, 30, 1, 0.5); M.lacher(D);
  v('diagnostic : hors de la flamme', M.diagnostic(0, D, md), 'Le bout du fil est hors de la flamme. Il ne se passe rien.');
  const D2 = M.etatNeuf(0); trait(D2, 31, -1, 1, 40, false);
  v('diagnostic : trop vite', M.diagnostic(0, D2, md), 'Trop vite. Reste sans bouger : laisse le temps à la flamme d’agir.');
  const D3 = M.etatNeuf(0); M.prendre(D3); M.deplacer(D3, 40, 31, 1);
  for (let x = 40; x > 0; x -= 60 * DT) { M.deplacer(D3, x, 31, 1); M.avancer(D3, DT); }
  v('diagnostic : en plein geste vif dans la flamme', M.diagnostic(0, D3, md), 'Ne bouge plus : laisse le temps à la flamme d’agir.');
  const D4 = M.etatNeuf(0), m4 = M.suiviNeuf(); arret(D4, 0, 31, 1, 2); M.lacher(D4); M.evaluer(0, D4, m4);
  v('diagnostic : aucun reproche juste après une étape réussie', M.diagnostic(0, D4, m4), null);
  attendre(D4, 1);
  v('… ni une seconde plus tard, tant que le fil n’est pas repris', M.diagnostic(0, D4, m4), null);
  arret(D4, 0, 31, 1, 0.5); M.lacher(D4);
  v('diagnostic : noir quand on cherche le rouge (fil repris, puis lâché au même endroit)', M.diagnostic(0, D4, m4), 'Ici, le fil se couvre de noir. Ce n’est pas ce que tu cherches.');
  arret(D4, -1, 14, 1, 3.2); M.lacher(D4);
  v('diagnostic : inchangé quand on cherche le rouge', M.diagnostic(0, D4, m4), 'Ici, le fil ne change pas. Ce n’est pas ce que tu cherches.');
  v('diagnostic : rien quand la mission est finie', M.diagnostic(0, D4, { etape:3, prediction:null, finie:true }), null);
  // carnet de l'exploration libre
  v('carnet libre (fil) : trois lignes, des « ? »', M.carnet(null, M.etatLibre('flamme', 'fil'), null).map(l => l.valeur).join(''), '???');
  const Lb = M.etatLibre('flamme', 'fil'); arret(Lb, 0, 31, 1, 2);
  v('carnet libre (fil) : les noms des zones', M.carnet(null, Lb, null)[0].valeur, 'zone jaune');
  v('carnet libre : soucoupe, allumette, cloche', [M.etatLibre('flamme', 'soucoupe'), M.etatLibre('flamme', 'allumette'), M.etatLibre('cloche')].map(E => M.carnet(null, E, null).length).join(), '2,2,2');
}

/* ====================================================================== */
titre('Ce que la relecture a fait corriger');
{
  const diag = (i, E, mem) => M.diagnostic(i, E, mem);
  // « Lâche-le pour regarder » : seulement près de la flamme
  const A = M.etatNeuf(0), ma = M.suiviNeuf();
  arret(A, 0, 31, 1, 2);
  v('fil noirci, tenu dans la flamme : « Lâche-le pour regarder. »', diag(0, A, ma), 'Lâche-le pour regarder.');
  M.deplacer(A, 40, 55, 1); M.avancer(A, DT);
  v('… emporté loin de la flamme : plus de message', diag(0, A, ma), null);
  // le fil muet : son bout n'est pas tout entier au même endroit
  const B = M.etatNeuf(0), mb = M.suiviNeuf();
  arret(B, 0, 48, 1, 2); M.lacher(B);
  v('fil à la pointe (0 ; 48) : aucun constat', B.nConstats, 0);
  v('… et le diagnostic le dit', diag(0, B, mb), 'Le fil touche à peine la flamme. Enfonce-le un peu plus, ou descends un peu.');
  let xc = null;
  for (let x = 0; x < 12 && xc === null; x += 0.25) if (M.zoneEn(x, 31) === 'jaune' && M.zoneEn(x + 1, 31) === 'jaune' && M.zoneEn(x + 2, 31) === 'orange') xc = x;
  const B2 = M.etatNeuf(0);
  arret(B2, xc, 31, 1, 3); M.lacher(B2);
  v('fil à cheval sur deux zones (' + xc + ' ; 31) : aucun constat', B2.nConstats, 0);
  v('… et le diagnostic le dit', diag(0, B2, mb), 'Le bout du fil touche deux endroits à la fois. Déplace-le un peu.');
  let arrets = 0, muets = 0;
  for (let y = 0.5; y < 50; y += 1.5) for (let x = -12.5; x <= 12.5; x += 1) for (const cote of [1, -1]) {
    if (!M.zoneEn(x, y)) continue;
    const E = M.etatNeuf(0);
    arret(E, x, y, cote, 4); M.lacher(E);
    arrets++;
    if (!E.nConstats && !diag(0, E, mb)) muets++;
  }
  v(arrets + ' arrêts de 4 s, le bout du fil dans la flamme : aucun ne reste sans constat ni message', muets, 0);
  // « deux marques » demande que le milieu ait été à l'abri dans la zone sombre
  const C1 = M.etatNeuf(3);
  arret(C1, 6, 30, 1, 1.5); M.deplacer(C1, -30, 30, 1); attendre(C1, 2); M.lacher(C1);
  v('deux brûlures faites loin de la mèche, par deux arrêts : deux marques sur le bois', M.marques(C1).length, 2);
  v('… mais pas le constat « deux marques »', !!C1.constats.deuxMarques, false);
  const C2 = M.etatNeuf(3), mc = { etape:1, prediction:'bords', finie:false };
  arret(C2, -20, 22.5, 1, 2); M.lacher(C2);
  v('allumette en haut du dôme sombre (y = 22,5) : deux marques trop proches, pas de constat', M.marques(C2).length + ' ' + !!C2.constats.deuxMarques, '2 false');
  v('… et le diagnostic le dit', diag(3, C2, mc), 'Les deux marques sont trop proches. Repose-la : tu en auras une neuve.');
  // mission 4, étape 3 : une allumette neuve, encore trop bas
  const C3 = M.etatNeuf(3), m3 = M.suiviNeuf();
  M.predire(3, m3, 'bords'); M.evaluer(3, C3, m3);
  arret(C3, -20, 15, 1, 2); M.lacher(C3); M.evaluer(3, C3, m3);
  v('M4 : étape 2 réussie', m3.etape, 2);
  M.reposer(C3); arret(C3, -20, 19, 1, 2); M.lacher(C3);
  v('allumette neuve posée un peu plus haut, encore dans la zone sombre : pas « déjà brûlée »', diag(3, C3, m3), 'Ici, elle noircit sur les deux bords. Repose-la, puis essaie plus haut.');
  arret(C3, -20, 30, 1, 2); M.lacher(C3);
  v('la même allumette, montée plus haut : « déjà brûlée »', diag(3, C3, m3), 'Cette allumette est déjà brûlée. Repose-la : tu en auras une neuve.');
  M.reposer(C3); arret(C3, -20, 30, 1, 2); M.lacher(C3);
  v('une allumette neuve, plus haut : une seule marque, mission réussie', M.evaluer(3, C3, m3).finie, true);
  // mission 2 : le fil rouge sur le bord orange, à mi-hauteur
  let pb = null;
  for (let y = 12; y < 26 && !pb; y += 0.5) for (let x = 0; x < 13 && !pb; x += 0.1)
    if ([0, 1, 2].every(k => M.zoneEn(x + k, y) === 'orange')) pb = [Math.round(x * 10) / 10, y];
  const F = M.etatNeuf(1), mf = { etape:3, prediction:'jaune', finie:false };
  arret(F, 0, 4.5, 1, 2.5); M.lacher(F);
  v('M2 : rouge trouvé tout en bas, pas encore en haut', !!F.constats.rougeBas && !F.constats.rougeHaut, true);
  arret(F, pb[0], pb[1], 1, 3); M.lacher(F);
  v('fil rouge sur le bord orange (' + pb.join(' ; ') + ') : pas « Tu connais déjà cet endroit »', diag(1, F, mf), 'Ici, le fil devient rouge, sur le bord. Suis cette couleur vers le haut.');
  arret(F, 0, 4.5, 1, 2.5); M.lacher(F);
  v('retour tout en bas : « Tu connais déjà cet endroit »', diag(1, F, mf), 'Tu connais déjà cet endroit. Cherche l’autre.');
  // la soucoupe bute sur la mèche
  const S1 = M.etatLibre('flamme', 'soucoupe'); M.prendre(S1);
  M.deplacer(S1, 0, 4, 1);
  v('la soucoupe bute sur la mèche : sur l’axe, elle ne descend pas sous y = 13', S1.y, G.meche.haut + 1);
  M.deplacer(S1, 16, -6, 1); v('… pareil à 16 u de l’axe', S1.y, G.meche.haut + 1);
  M.deplacer(S1, 25, 4, 1); v('… à 25 u de l’axe, rien ne l’arrête', S1.y, 4);
  M.deplacer(S1, 19, -6, 1); proche('… entre les deux, la borne descend en pente', S1.y, 3.5, 0.01);
  const F1 = M.etatLibre('flamme', 'fil'); M.prendre(F1); M.deplacer(F1, 0, 4, 1);
  v('le fil, lui, descend jusqu’au pied de la flamme', F1.y, 4);
  // « juste au-dessus de la flamme »
  const S2 = M.etatNeuf(2), ms = { etape:1, prediction:'dans', finie:false };
  v('soucoupe tenue 1 u au-dessus de la pointe : elle reste blanche', arret(S2, 0, 51, 1, 3).join(), 'soucoupePropre');
  const S3 = M.etatNeuf(2);
  v('… pareil décalée de 12 u', arret(S3, 12, 56, 1, 3).join(), 'soucoupePropre');
  const S4 = M.etatNeuf(2); arret(S4, 30, 56, 1, 3); M.lacher(S4);
  v('soucoupe à côté de la flamme : le diagnostic le dit', diag(2, S4, ms), 'La soucoupe est à côté de la flamme. Il ne se passe rien.');
  // aucun vide entre « elle touche la flamme » et « elle est juste au-dessus »
  let trous = 0, essais = 0;
  for (let y = 40; y <= 62; y += 0.3) for (let x = -13; x <= 13; x += 0.3) {
    const E = M.etatLibre('flamme', 'soucoupe'); M.prendre(E); M.deplacer(E, x, y, 1); essais++;
    if (!M.dansFlamme(E) && !M.auDessus(E.x, E.y)) trous++;
  }
  v(essais + ' places de la soucoupe, sur la pointe ou au-dessus : aucune n’est dite « à côté de la flamme »', trous, 0);
  const S6 = M.etatNeuf(2); arret(S6, 0.3, 49.5, 1, 3); M.lacher(S6);
  v('soucoupe posée sur la pointe (0,3 ; 49,5) : « elle touche la flamme »', diag(2, S6, ms), 'La soucoupe touche la flamme. Tiens-la juste au-dessus.');
  const S7 = M.etatNeuf(2), m7 = { etape:2, prediction:'dans', finie:false }; arret(S7, 0.3, 49.5, 1, 3); M.lacher(S7);
  v('… et à l’étape suivante : « rien ne se dépose »', diag(2, S7, m7), 'Ici, rien ne se dépose. Ce n’est pas ce que tu cherches.');
  // pas de reproche juste après une étape réussie
  const S5 = M.etatNeuf(2), m5 = M.suiviNeuf(); M.predire(2, m5, 'dans'); M.evaluer(2, S5, m5);
  arret(S5, 0, 57, 1, 3.2); M.lacher(S5); M.evaluer(2, S5, m5);
  v('M3 : étape « au-dessus » réussie, aucun reproche tant que la soucoupe n’est pas reprise', m5.etape + ' ' + diag(2, S5, m5), '2 null');
  arret(S5, 0, 57, 1, 0.5); M.lacher(S5);
  v('… reprise et lâchée au même endroit : le diagnostic revient', diag(2, S5, m5), 'Ici, la soucoupe reste blanche. Ce n’est pas ce que tu cherches.');
}

/* ====================================================================== */
titre('Mission 4 : le glisser-lâcher (une allumette lâchée dans la flamme est lue tant qu’elle y reste)');
{
  // la scène, sur le modèle : prédiction, l'allumette amenée en 0,5 s, lâchée après « delai », puis le monde vit ;
  // sur un événement, rien n'étant tenu, la mission est revue
  const jouer = (etapeVoulue, y, delai) => {
    const E = M.etatNeuf(3), mem = M.suiviNeuf();
    M.predire(3, mem, 'bords'); M.evaluer(3, E, mem);
    if (etapeVoulue === 2) { arret(E, -20, 15, 1, 2.5); M.lacher(E); M.evaluer(3, E, mem); attendre(E, 2); M.reposer(E); }
    M.prendre(E); M.deplacer(E, 30, 40, 1);
    for (let k = 1; k <= 30; k++) { M.deplacer(E, 30 - 50 * k / 30, 40 + (y - 40) * k / 30, 1); M.avancer(E, DT); }
    attendre(E, delai);
    const auLacher = M.lacher(E).slice(); M.evaluer(3, E, mem);
    const etapeAuLacher = mem.etape, messageAuLacher = M.diagnostic(3, E, mem);
    const ensuite = [];
    for (let t = 0; t < 3; t += DT) { const ev = M.avancer(E, DT); if (ev.length) { ev.forEach(k => ensuite.push(k)); M.evaluer(3, E, mem); } }
    return { E, mem, auLacher, etapeAuLacher, messageAuLacher, ensuite, message:M.diagnostic(3, E, mem) };
  };
  // lâchée aussitôt, au bon endroit : rien au lâcher, puis les deux marques sont vues sans la reprendre
  const a = jouer(1, 15, 0.2);
  v('allumette lâchée 0,2 s après son arrivée au-dessus de la mèche : rien n’est validé au lâcher', J(a.auLacher) + ' ' + a.etapeAuLacher, '[] 1');
  v('… le message du lâcher ne ment pas', a.messageAuLacher, 'Trop vite. Reste sans bouger : laisse le temps à la flamme d’agir.');
  v('… restée dans la flamme, ses deux marques sont vues sans la reprendre', J(a.ensuite) + ' ' + a.mem.etape, '["deuxMarques"] 2');
  v('… et aucun reproche ne suit la réussite', a.message, null);
  // à toutes les hauteurs et pour quatre délais : la même fin que « tenir 2,5 s puis lâcher »
  for (const etape of [1, 2]) {
    let cas = 0, autres = 0, trompeurs = 0;
    for (let y = 2; y <= 50; y += 2) {
      const or = jouer(etape, y, 2.5);
      for (const delai of [0.1, 0.5, 0.9, 1.3]) {
        const r = jouer(etape, y, delai);
        cas++;
        const gagne = r.mem.etape > etape, orGagne = or.mem.etape > etape;
        if (gagne !== orGagne || (!gagne && r.message !== or.message)) autres++;
        if (gagne && r.messageAuLacher !== null && !/^Trop vite/.test(r.messageAuLacher)) trompeurs++;
      }
    }
    v('étape ' + (etape + 1) + ' : ' + cas + ' glisser-lâcher (25 hauteurs, 4 délais) finissent comme « tenir 2,5 s puis lâcher »', autres, 0);
    v('… et aucun ne lit un reproche avant de réussir', trompeurs, 0);
  }
  // plus haut, lâchée aussitôt : « une seule marque » est constatée, et le message dit quoi faire
  const b = jouer(1, 31, 0.2);
  v('lâchée aussitôt plus haut (étape des deux marques) : « une seule marque » est constatée, l’étape reste', J(b.ensuite) + ' ' + b.mem.etape, '["uneMarque"] 1');
  v('… avec son message', b.message, 'Ce n’est pas la marque que tu cherches. Repose-la : tu en auras une neuve.');
  // tenue, elle n'est toujours pas lue : rien ne se valide tant qu'on tient
  const T = M.etatNeuf(3), mt = M.suiviNeuf();
  M.predire(3, mt, 'bords'); M.evaluer(3, T, mt);
  const evT = arret(T, -20, 15, 1, 3);
  v('tenue 3 s au bon endroit, sans lâcher : aucun constat', J(evT) + ' ' + T.nConstats, '[] 0');
}

/* ====================================================================== */
titre('Le littéral MISSIONS et ses textes');
{
  const a = bloc.indexOf('\nconst MISSIONS = ['), b = bloc.indexOf('\n];', a);
  v('« const MISSIONS = [ » en début de ligne, fermé par « ]; » en début de ligne', a >= 0 && b > a, true);
  // évalué SEUL, sans rien du modèle autour (comme le fait outils/fiches.js)
  let seul = null, erreur = '';
  try { seul = vm.runInNewContext(bloc.slice(a, b + 3) + '; MISSIONS;', {}); } catch (err) { erreur = err.message; }
  v('le littéral s’évalue seul, sans le reste du modèle ' + erreur, !!seul && seul.length, 5);
  v('titres', M.MISSIONS.map(m => m.titre).join(' | '),
    'Explore la flamme | Où fait-il le plus chaud ? | D’où vient le noir de fumée ? | Où l’allumette va-t-elle noircir ? | De quoi est fait l’air ?');
  v('clés distinctes', new Set(M.MISSIONS.map(m => m.cle)).size, 5);
  const textes = [];
  M.MISSIONS.forEach((m, i) => {
    const N = 'M' + (i + 1) + ' ';
    textes.push([N + 'titre', m.titre], [N + 'objectif', m.objectif], [N + 'indice', m.indice], [N + 'retenir', m.retenir]);
    m.etapes.forEach((x, k) => textes.push([N + 'étape ' + (k + 1), x.texte]));
    m.diagnostics.forEach((x, k) => textes.push([N + 'diagnostic ' + (k + 1), x.texte]));
    if (m.prediction) {
      const P = m.prediction;
      textes.push([N + 'question', P.question], [N + 'retour juste', P.retour.juste]);
      P.choix.forEach(c => textes.push([N + 'choix ' + c.cle, c.texte]));
      Object.keys(P.retour.faux).forEach(k => textes.push([N + 'retour ' + k, P.retour.faux[k]]));
      v(N + 'chaque mauvais choix a son retour', P.choix.filter(c => P.bonnes.indexOf(c.cle) < 0 && !P.retour.faux[c.cle]).length, 0);
      v(N + 'les bonnes réponses sont des choix', P.bonnes.filter(k => !P.choix.some(c => c.cle === k)).length, 0);
      v(N + 'la question est le texte de l’étape qui attend la prédiction', m.etapes.filter(x => x.attend === 'prediction')[0].texte, P.question);
      v(N + 'les choix ont des textes de longueurs voisines (aucun ne se désigne)', Math.max.apply(null, P.choix.map(c => c.texte.length)) <= 24, true);
    }
    v(N + 'chaque étape a son test et ce qu’elle vise', m.etapes.every(x => typeof x.test === 'function' && Array.isArray(x.vise) && typeof x.texte === 'string'), true);
    v(N + 'chaque diagnostic a son test et son texte', m.diagnostics.every(x => typeof x.si === 'function' && typeof x.texte === 'string'), true);
  });
  const mots = t => t.split(/\s+/).filter(w => /[A-Za-zÀ-ÿ0-9]/.test(w)).length;
  const longues = [], interdits = [], vides = [];
  const INTERDITS = ['liseré', 'thermomètre', 'suie', 'épuisé', 'creuse', 'cône', 'combustion complète', 'combustion incomplète', '→', 'inerte', 'proportion',
    'zone lumineuse', 'cœur', 'trois parties', 'a brûlé', 'jamais', 'mesure'];
  textes.forEach(([nom, t]) => {
    if (typeof t !== 'string' || !t.trim()) { vides.push(nom); return; }
    t.split(/[.!?]+(?:\s+|$)/).forEach(ph => { if (mots(ph) > 15) longues.push(nom + ' (' + mots(ph) + ')'); });
    INTERDITS.forEach(x => { if (t.toLowerCase().indexOf(x) >= 0) interdits.push(nom + ' : ' + x); });
    if (/[\u{1F000}-\u{1FFFF}\u2600-\u27BF]/u.test(t)) interdits.push(nom + ' : emoji');
    if (/'/.test(t)) interdits.push(nom + ' : apostrophe droite');
  });
  v(textes.length + ' textes, aucun vide', vides.join(), '');
  v('aucune phrase de plus de 15 mots', longues.join(' ; '), '');
  v('aucun mot interdit, aucune flèche, aucun emoji', interdits.join(' ; '), '');
  // rien n'écrit la réponse avant que l'élève la trouve
  const avantLaFin = M.MISSIONS.map(m => [m.titre, m.objectif, m.indice].concat(m.etapes.map(x => x.texte)).join(' ').toLowerCase());
  v('ni titre, ni objectif, ni étape, ni indice ne nomme une zone', avantLaFin.filter(t => /zone|jaune|orange|bleu|sombre/.test(t)).length, 0);
  v('M5 : ni « cinquième », ni « dioxygène » avant le « à retenir »', /cinqui|dioxyg|diazote|1\/5/.test(avantLaFin[4]), false);
  v('M4 : la réponse n’est pas dans les étapes', /deux bords|deux marques/.test(M.MISSIONS[3].etapes.slice(1).map(x => x.texte).join(' ') + M.MISSIONS[3].indice), false);
  v('aucun diagnostic ne nomme une zone', M.MISSIONS.filter(m => m.diagnostics.some(x => /zone|jaune|orange|bleu|sombre/.test(x.texte))).length, 0);
  v('une seule température, celle du guide', M.MISSIONS.map(m => (m.retenir.match(/°C/g) || []).length).join(), '0,1,0,0,0');
  v('M1 retenir : les quatre zones du guide', ['zone sombre', 'zone jaune', 'zone orange', 'zone bleue'].filter(z => M.MISSIONS[0].retenir.indexOf(z) < 0).join(), '');
}

console.log('\n' + p + ' vérifications passées, ' + e + ' échec(s).');
process.exit(e ? 1 : 0);
