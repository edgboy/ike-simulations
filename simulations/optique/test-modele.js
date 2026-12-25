/* Teste le modèle EXTRAIT DE LA SIMULATION, entre ses deux marqueurs.

   Lancer :  node simulations/optique/test-modele.js [fichier]
   Sans argument : index.html du même dossier. Avec : le fichier donné
   (pour tester le bloc du modèle avant de le coller dans la page).

   Le point cardinal, pour chacune des douze missions : elle est fausse au
   départ ; elle ne se gagne pas en posant le matériel à sa place d'arrivée ;
   elle se gagne par les seuls gestes permis ; une seule étape est validée
   par appel de evaluer ; le carnet ne donne pas la réponse avant la réussite. */
const vm = require('vm'), fs = require('fs'), path = require('path');
const fichier = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, 'index.html');
const src = fs.readFileSync(fichier, 'utf8').replace(/\r\n/g, '\n');
const d = src.indexOf('/*__DEBUT MODELE__*/'), f = src.indexOf('/*__FIN MODELE__*/');
if (d < 0 || f < d) { console.log('Marqueurs du modèle introuvables dans ' + fichier); process.exit(1); }
const bloc = src.slice(d, f);
const NOMS_EXPORTES = ['BANC_LONG', 'X_MIN', 'X_MAX', 'CRAN', 'OUVERTURE', 'DEMI_ECRAN', 'FLOU_NET', 'ECART',
  'X_FIN', 'Y_MAX', 'TACHE_TROU', 'PETITE_TACHE', 'CROIX_Y', 'IDS', 'NOMS', 'FAMILLES', 'PLACES', 'DEFAUTS',
  'REGLAGES', 'PARCOURS', 'fmt', 'fois', 'copier', 'familleDe', 'phraseRetrait', 'missionsDe', 'rangDans',
  'parcoursFini', 'ouverte', 'outilsLibres', 'questionsDe', 'bancNeuf', 'calculer', 'poser', 'retirer',
  'regler', 'basculerLampe', 'deplacer', 'reposer', 'suiviNeuf', 'evaluer', 'predictionPossible', 'diagnostic', 'masques',
  'carnet', 'MISSIONS'];
const M = {};
try {
  vm.runInNewContext(bloc + ';' + NOMS_EXPORTES.map(n => 'sortie.' + n + ' = typeof ' + n + ' === \'undefined\' ? undefined : ' + n + ';').join(''), { sortie:M });
} catch (err) { console.log('Le modèle ne se charge pas : ' + err.message); process.exit(1); }
{
  const absents = NOMS_EXPORTES.filter(n => M[n] === undefined);
  if (absents.length) { console.log('Noms absents du bloc (' + absents.length + ') : ' + absents.join(', ')); process.exit(1); }
}

let p = 0, e = 0;
const v = (n, r, a) => {
  const ok = r === a;
  if (ok) p++; else { e++; console.log('  ECHEC ' + n + ' : attendu ' + a + ', obtenu ' + r); }
};
const proche = (n, r, a, tol) => v(n + ' (≈ ' + a + ')', Math.abs(r - a) <= tol, true);
const titre = t => console.log('\n— ' + t);
const J = x => JSON.stringify(x);
const banc = quoi => M.copier(quoi);                      // un banc complet à partir de quelques éléments
const scene = quoi => M.calculer(banc(quoi));
const lampe = (x, y = 0, allumee = true) => ({ x, y, allumee });
const texteCarnet = c => c.map(l => l.nom + ' : ' + l.valeur).join(' | ');
const ligneDe = (c, cle) => { const l = c.filter(k => k.cle === cle)[0]; return l ? l.valeur : null; };

/* ---------- une partie jouée par les seuls gestes permis ---------- */
function partie(i) {
  const m = M.MISSIONS[i];
  const P = { i, m, e:M.bancNeuf(m), mem:M.suiviNeuf(), appels:0, avances:0, sauts:0, pas:[], diags:[] };
  P.noter = geste => {
    const s = M.calculer(P.e);
    P.pas.push({ geste, s, e:M.copier(P.e), mem:Object.assign({}, P.mem), c:M.carnet(P.e, s, m, P.mem) });
    const dg = M.diagnostic(m, P.e, s, P.mem);
    if (dg) P.diags.push(dg);
  };
  // la scène appelle evaluer une fois par geste fini
  P.eval = geste => {
    const avant = P.mem.etape, r = M.evaluer(m, P.e, M.calculer(P.e), P.mem);
    P.appels++;
    if (r.avance) P.avances++;
    if (P.mem.etape - avant !== (r.avance ? 1 : 0)) P.sauts++;
    P.noter(geste);
    return r;
  };
  const interdit = quoi => { throw new Error('geste interdit en mission ' + (i + 1) + ' : ' + quoi); };
  P.poser = id => { if (m.outils.indexOf(id) < 0) interdit('poser ' + id); const r = M.poser(P.e, id, m); P.eval('poser ' + id); return r; };
  // glisser au doigt : des pas de deplacer (sans evaluer), puis reposer, puis un seul evaluer
  P.glisser = (id, x) => {
    if (!P.e[id] || id === 'soleil') interdit('glisser ' + id);
    const avant = P.e[id].x;
    for (let k = 1; k <= 8; k++) M.deplacer(P.e, id, avant + (x - avant) * k / 8);
    const fin = M.reposer(P.e, id, avant);
    P.eval('glisser ' + id + ' en ' + x);
    return fin;
  };
  P.regler = (id, val) => { if (m.reglables.indexOf(id) < 0) interdit('régler ' + id); const r = M.regler(P.e, id, val); P.eval('régler ' + id); return r; };
  P.lampe = () => { if (!P.e.lampe) interdit('lampe absente'); const r = M.basculerLampe(P.e); P.eval('lampe'); return r; };
  P.retirer = id => { M.retirer(P.e, id); P.eval('retirer ' + id); };
  P.predire = val => { if (!m.prediction) interdit('prédire'); P.mem.prediction = val; P.eval('prédire ' + val); };
  P.scn = () => M.calculer(P.e);
  P.noter('départ');
  return P;
}

/* ---------- les douze solutions, geste après geste : [geste, étape attendue après] ---------- */
const SOLUTIONS = [
  P => [[() => P.poser('lampe'), 1], [() => P.glisser('lampe', 60), 2], [() => P.lampe(), 3]],
  P => [[() => P.poser('trou'), 0], [() => P.glisser('trou', 50), 1], [() => P.regler('lampe', 3), 2]],
  P => [[() => P.poser('balle'), 0], [() => P.glisser('balle', 50), 1], [() => P.lampe(), 2], [() => P.lampe(), 3]],
  P => [[() => P.glisser('balle', 37), 1], [() => P.glisser('balle', 63), 2]],
  P => [[() => P.poser('trou'), 0], [() => P.glisser('trou', 50), 1], [() => P.predire('haut'), 2]],
  P => [[() => P.glisser('ecran', 67), 1], [() => P.glisser('ecran', 98), 1], [() => P.glisser('trou', 40), 2]],
  P => [[() => P.poser('lentille'), 1], [() => P.glisser('ecran', 40), 2], [() => P.regler('lentille', 8), 2],
        [() => P.glisser('ecran', 38), 3]],
  P => [[() => P.glisser('ecran', 60), 1], [() => P.glisser('objet', 27), 1], [() => P.glisser('ecran', 67.5), 2]],
  P => [[() => P.glisser('objet', 29), 0], [() => P.glisser('ecran', 71.5), 1]],
  P => [[() => P.glisser('objet', 15), 0], [() => P.glisser('ecran', 60), 1], [() => P.glisser('objet', 2), 1],
        [() => P.glisser('ecran', 58), 2]],
  P => [[() => P.glisser('objet', 40), 1], [() => P.retirer('ecran'), 2], [() => P.glisser('objet', 38), 2],
        [() => P.glisser('objet', 42), 3], [() => P.glisser('objet', 38), 4]],
  P => [[() => P.regler('objet', 2.5), 0], [() => P.glisser('objet', 32), 0], [() => P.glisser('ecran', 88.5), 1]],
];
// nombre d'étapes validées par la seule pose du matériel (missions 1 et 7 : poser la lampe, ou la
// lentille, EST l'étape 1)
const APRES_POSE = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0];

/* ---------- le carnet ne donne pas la réponse ---------- */
const TONS = ['', 'cyan', 'or', 'rouge'];
function fautesDuCarnet(i, pas) {
  const { c, s, mem } = pas, fautes = [];
  const cles = c.map(l => l.cle), a = cle => cles.indexOf(cle) >= 0;
  for (const l of c) {
    if (typeof l.cle !== 'string' || typeof l.nom !== 'string' || typeof l.valeur !== 'string') fautes.push('ligne mal formée');
    if (TONS.indexOf(l.ton) < 0) fautes.push('ton inconnu : ' + l.ton);
    if (/[=÷×*\/]/.test(l.nom + l.valeur)) fautes.push('formule : ' + l.nom + ' ' + l.valeur);
    if (/NaN|undefined|Infinity|null|\d\.\d/.test(l.valeur)) fautes.push('nombre mal écrit : ' + l.valeur);
  }
  if (a('image-x')) fautes.push('position de l’image');
  const im = s.ecran ? s.ecran.image : null;
  if ((s.config === 'lentille' || s.config === 'foyer') && !(im && im.nette)) {
    for (const k of ['image-h', 'sens', 'rapport']) if (a(k)) fautes.push(k + ' alors que l’image n’est pas nette');
    // la place où l'image serait nette n'est écrite nulle part
    if (s.image && s.image.reelle) {
      const secret = M.fmt(s.image.x - pas.e.lentille.x) + ' cm';
      for (const l of c) {
        if (['d-source-milieu', 'd-milieu-ecran', 'objet', 'focale'].indexOf(l.cle) < 0 && l.valeur.indexOf(secret) >= 0) {
          fautes.push('distance de l’image : ' + l.valeur);
        }
      }
    }
  }
  if (c.some(l => l.valeur === 'éclairé') && !(s.ecran && s.ecran.eclaire)) fautes.push('« éclairé » écrit sur un écran sombre');
  if (c.some(l => l.valeur === 'nette') && !(im && im.nette)) fautes.push('« nette » écrit sur une image floue');
  if (i === 4 && mem.prediction === null) {
    for (const k of ['image-h', 'sens', 'rapport']) if (a(k)) fautes.push(k + ' avant la prédiction');
    if (c.some(l => /renvers/.test(l.valeur))) fautes.push('« renversée » avant la prédiction');
  }
  if (i === 6) {
    const petite = !!(s.ecran && s.ecran.tache && s.ecran.tache.r <= M.PETITE_TACHE + 1e-9);
    if (a('focale')) fautes.push('distance focale écrite en mission 7');
    if (a('foyer') && (mem.etape < 2 || !petite)) fautes.push('foyer écrit trop tôt');
    if (c.some(l => /foyer|focale/i.test(l.nom)) && (mem.etape < 2 || !petite)) fautes.push('mot foyer trop tôt');
  }
  return fautes;
}

/* ====================================================================== */
titre('Le bloc est pur, et ses noms sont là');
{
  const code = bloc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
  v('ni document, ni window, ni canvas dans le code', /\b(document|window|canvas|localStorage|getContext|navigator)\b/.test(code), false);
  v('« const MISSIONS = [ » en début de ligne', src.indexOf('\nconst MISSIONS = [') >= 0, true);
  for (const n of NOMS_EXPORTES) if (M[n] === undefined) v('nom exporté : ' + n, 'absent', 'présent');
  v('tous les noms exportés existent', NOMS_EXPORTES.every(n => M[n] !== undefined), true);
  v('douze missions', M.MISSIONS.length, 12);
  // comme outils/fiches.js : de « const MISSIONS = » au premier « ]; » en début de ligne
  const deb = src.indexOf('\nconst MISSIONS = '), finA = src.indexOf('\n];', deb), finB = src.indexOf('\n};', deb);
  const fin = (finA >= 0 && (finB < 0 || finA < finB) ? finA : finB) + 3;
  let lues = null;
  for (const inconnu of [undefined, () => undefined]) {
    const bac = new Proxy({}, { has:() => true, get:(c, k) => (k === Symbol.unscopables ? undefined : (c[k] !== undefined ? c[k] : inconnu)) });
    try { lues = vm.runInNewContext(src.slice(deb, fin) + '\nMISSIONS;', bac, { timeout:2000 }); break; } catch (err) { lues = null; }
  }
  v('les fiches lisent les douze missions (titre, objectif, à retenir)',
    !!lues && lues.length === 12 && lues.every(m => m.titre && m.objectif && m.retenir), true);
  v('constantes du cahier des charges', J([M.BANC_LONG, M.X_MIN, M.X_MAX, M.CRAN, M.OUVERTURE, M.DEMI_ECRAN, M.FLOU_NET, M.ECART]),
    J([100, 2, 98, 0.5, 5, 10, 0.6, 3]));
  v('places du banc libre', J(M.PLACES), J({ lampe:12, objet:15, balle:45, trou:50, lentille:50, ecran:88 }));
  v('réglages : bougie 2 à 8, balle 2 à 8, lentille 6 à 20, lampe −4 à 4',
    J(['objet', 'balle', 'lentille', 'lampe'].map(k => [M.REGLAGES[k].champ, M.REGLAGES[k].min, M.REGLAGES[k].max, M.REGLAGES[k].cran])),
    J([['h', 2, 8, 0.5], ['d', 2, 8, 0.5], ['f', 6, 20, 1], ['y', -4, 4, 0.5]]));
  v('nombres à la française', J([M.fmt(9.21), M.fmt(30), M.fmt(2.303), M.fmt(0.04), M.fmt(-3), M.fmt(12.25, 2)]),
    J(['9,2', '30', '2,3', '0', '−3', '12,25']));
}

titre('Les textes des missions : courts, sans flèche, sans nombre dans l’indice');
{
  const mots = ph => ph.split(/\s+/).filter(m => /[0-9A-Za-zÀ-ÿ]/.test(m)).length;
  const phrases = t => t.split(/[.!?]+/).map(x => x.trim()).filter(Boolean);
  let longues = 0, fleches = 0, chiffres = 0, classes = 0, formes = 0, savants = 0;
  const cles = {};
  M.MISSIONS.forEach((m, i) => {
    const textes = [m.titre, m.objectif, m.indice, m.retenir, m.consigne || '']
      .concat(m.etapes.map(x => x.texte), m.diagnostics.map(x => x.texte),
              m.prediction ? [m.prediction.question, m.prediction.siJuste, m.prediction.siFaux] : []);
    for (const t of textes) {
      if (typeof t !== 'string') { formes++; continue; }
      for (const ph of phrases(t)) if (mots(ph) > 15) { longues++; console.log('    phrase longue (mission ' + (i + 1) + ') : ' + ph); }
      if (/[→⇒←↔]|->/.test(t)) fleches++;
      if (/\b[543]\s?(e|ᵉ|ème)\b/.test(t)) classes++;
      if (/sténopé|numérateur|homogène|grandissement|γ|Ø|axe optique/i.test(t)) savants++;
    }
    if (/\d/.test(m.indice)) chiffres++;
    for (const d of m.diagnostics) if (/\d/.test(d.texte)) chiffres++;
    cles[m.cle] = true;
    const champs = ['cle', 'titre', 'objectif', 'classes', 'outils', 'depart', 'arrivee', 'reglables', 'cible',
                    'prediction', 'etapes', 'diagnostics', 'indice', 'retenir'];
    if (!champs.every(c => m[c] !== undefined)) formes++;
    if (!m.etapes.length || !m.etapes.every(x => typeof x.texte === 'string' && typeof x.test === 'function')) formes++;
    if (!m.diagnostics.every(x => typeof x.texte === 'string' && typeof x.si === 'function')) formes++;
    if (!m.outils.every(id => M.IDS.indexOf(id) >= 0) || !m.reglables.every(id => !!M.REGLAGES[id])) formes++;
    // la classe annoncée par la mission est celle de son parcours
    for (const c of m.classes) if (M.PARCOURS[c].missions.indexOf(i) < 0) classes++;
    for (const c in M.PARCOURS) if (M.PARCOURS[c].missions.indexOf(i) >= 0 && m.classes.indexOf(c) < 0) classes++;
  });
  v('aucune phrase de plus de 15 mots', longues, 0);
  v('aucune flèche dans un texte', fleches, 0);
  v('aucun nombre dans un indice ni dans un diagnostic', chiffres, 0);
  v('aucune mention de classe, classes cohérentes avec les parcours', classes, 0);
  v('aucun mot savant interdit', savants, 0);
  v('la forme des douze missions', formes, 0);
  v('douze clés différentes', Object.keys(cles).length, 12);
  v('chaque départ est un banc complet (les sept éléments)', M.MISSIONS.every(m => M.IDS.every(id => id in m.depart) && typeof m.depart.soleil === 'boolean'), true);
  v('étapes par mission', M.MISSIONS.map(m => m.etapes.length).join(), '3,2,3,2,2,2,3,2,1,2,4,1');
  v('mission 2 : la croix', M.MISSIONS[1].cible.y, -3);
  v('mission 5 : une prédiction, la bonne réponse est « bas »', M.MISSIONS[4].prediction.bonne, 'bas');
  v('mission 7 : la focale n’est pas écrite', M.MISSIONS[6].focaleCachee, true);
  v('curseurs offerts', M.MISSIONS.map(m => m.reglables.join('+')).join(), ',lampe,,balle,,,lentille,,,,,objet+lentille');
}

titre('Les douze missions : fausses au départ, pas gagnées à la pose, gagnables, une étape par appel');
const FINALES = [];
for (let i = 0; i < 12; i++) {
  const m = M.MISSIONS[i], n = 'mission ' + (i + 1) + ' : ';
  // 1. fausse au départ
  {
    const e0 = M.bancNeuf(m), s0 = M.calculer(e0), mem = M.suiviNeuf();
    v(n + 'aucune étape n’est vraie au départ', m.etapes.filter(x => { try { return x.test(s0, e0, mem); } catch (err) { return false; } }).length, 0);
    const r = M.evaluer(m, e0, s0, mem);
    v(n + 'evaluer ne valide rien au départ', r.avance === false && r.finie === false && mem.etape === 0 && mem.jalon === null, true);
    // le banc est neuf, complet, et ne partage rien avec la mission
    e0.ecran = null; if (e0.lampe) e0.lampe.x = 77;
    v(n + 'banc neuf indépendant du départ', J(M.bancNeuf(m)) === J(M.copier(m.depart)) && M.IDS.every(id => id in M.bancNeuf(m)), true);
  }
  // 2. pas gagnée en posant le matériel à sa place d'arrivée
  {
    const P = partie(i);
    for (const id of m.outils) P.poser(id);
    for (let k = 0; k < 4; k++) P.eval('rien');
    v(n + 'pas gagnée en posant le matériel', P.mem.finie, false);
    v(n + 'étapes validées par la seule pose', P.mem.etape, APRES_POSE[i]);
    for (const id in m.arrivee) v(n + 'le matériel posé arrive à sa place (' + id + ')', P.e[id].x, m.arrivee[id].x);
    v(n + 'carnet muet sur la réponse après la pose', P.pas.map(x => fautesDuCarnet(i, x).join()).filter(Boolean).join(' ; '), '');
  }
  // 3. gagnable par les seuls gestes permis, une étape au plus par appel
  {
    const P = partie(i);
    let suivi = true, erreur = '';
    try {
      for (const [geste, attendu] of SOLUTIONS[i](P)) {
        geste();
        if (P.mem.etape !== attendu) { suivi = false; erreur += ' [' + P.pas[P.pas.length - 1].geste + ' : étape ' + P.mem.etape + ' au lieu de ' + attendu + ']'; }
      }
    } catch (err) { suivi = false; erreur += ' ' + err.message; }
    v(n + 'chaque geste de la solution donne l’étape attendue' + erreur, suivi, true);
    v(n + 'gagnée par les gestes permis', P.mem.finie, true);
    v(n + 'une étape au plus par appel de evaluer', P.sauts, 0);
    v(n + 'autant d’appels gagnants que d’étapes', P.avances, m.etapes.length);
    v(n + 'le jalon garde le banc de la dernière validation', J(P.mem.jalon), J(P.e));
    v(n + 'plus de diagnostic une fois la mission finie', M.diagnostic(m, P.e, P.scn(), P.mem), null);
    v(n + 'aucun diagnostic ne donne un nombre', P.diags.filter(t => /\d/.test(t)).join(' | '), '');
    // 4. le carnet, à chaque pas avant la réussite
    const fautes = P.pas.filter(x => !x.mem.finie).map(x => fautesDuCarnet(i, x).map(t => x.geste + ' → ' + t).join()).filter(Boolean);
    v(n + 'le carnet ne donne pas la réponse avant la réussite', fautes.join(' ; '), '');
    // 5. sur le banc final, un suivi neuf ne valide jamais deux étapes d'un coup
    const mem = M.suiviNeuf();
    mem.prediction = P.mem.prediction;
    let pire = 0, appels = 0;
    while (appels < 6 && !mem.finie) {
      const avant = mem.etape;
      const r = M.evaluer(m, P.e, P.scn(), mem);
      appels++;
      pire = Math.max(pire, mem.etape - avant);
      if (!r.avance) break;
    }
    v(n + 'banc final rejoué : jamais deux étapes dans un appel', pire <= 1, true);
    v(n + 'mission finie : evaluer ne bouge plus', J(M.evaluer(m, P.e, P.scn(), P.mem)), J({ avance:false, finie:true }));
    FINALES.push(P);
  }
}

titre('Des parties jouées au hasard : jamais deux étapes d’un coup, jamais de réponse au carnet');
{
  let graine = 2026;
  const hasard = () => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine / 2147483648; };
  const tire = liste => liste[Math.floor(hasard() * liste.length)];
  let erreurs = 0, sauts = 0, fautes = 0, serres = 0, gestes = 0, premiere = '';
  const finies = [];
  for (let i = 0; i < 12; i++) {
    let gagnees = 0;
    for (let tour = 0; tour < 40; tour++) {
      const P = partie(i), m = P.m;
      try {
        for (let k = 0; k < 60 && !P.mem.finie; k++) {
          const poses = M.IDS.filter(id => id !== 'soleil' && P.e[id]), a = hasard();
          if (a < 0.12) P.poser(tire(m.outils));
          else if (a < 0.72 && poses.length) P.glisser(tire(poses), 2 + Math.round(hasard() * 192) / 2);
          else if (a < 0.82 && m.reglables.length) { const id = tire(m.reglables), r = M.REGLAGES[id]; if (P.e[id]) P.regler(id, r.min + hasard() * (r.max - r.min)); }
          else if (a < 0.9 && P.e.lampe) P.lampe();
          else if (a < 0.95 && poses.length) P.retirer(tire(poses));
          else if (m.prediction) P.predire(tire(['haut', 'bas']));
          else P.eval('rien');
          gestes++;
          const xs = M.IDS.filter(id => id !== 'soleil' && P.e[id]).map(id => P.e[id].x).sort((x, y) => x - y);
          for (let q = 1; q < xs.length; q++) if (xs[q] - xs[q - 1] < 3 - 1e-9) serres++;
        }
      } catch (err) { erreurs++; if (!premiere) premiere = 'mission ' + (i + 1) + ' : ' + err.message; }
      sauts += P.sauts;
      for (const x of P.pas) if (!x.mem.finie) { const ft = fautesDuCarnet(i, x); if (ft.length) { fautes++; if (!premiere) premiere = 'mission ' + (i + 1) + ', ' + x.geste + ' : ' + ft.join(); } }
      if (P.mem.finie) gagnees++;
    }
    finies.push(gagnees);
  }
  v('aucune erreur sur ' + gestes + ' gestes au hasard ' + premiere, erreurs, 0);
  v('jamais deux étapes validées par un appel', sauts, 0);
  v('le carnet ne donne jamais la réponse ' + premiere, fautes, 0);
  v('les cavaliers posés gardent leurs 3 cm', serres, 0);
  console.log('    parties gagnées par hasard, sur 40, mission par mission : ' + finies.join(' '));
}

titre('Mission par mission : les pièges d’avant sont fermés');
{
  // mission 1 : la lampe arrive ALLUMÉE, à droite de l'écran : l'élève voit l'écran rester sombre
  let P = partie(0);
  P.poser('lampe');
  v('m1 : la lampe arrive allumée, en 92', P.e.lampe.allumee + ' ' + P.e.lampe.x, 'true 92');
  v('m1 : la poser est l’étape 1', P.mem.etape, 1);
  v('m1 : allumée derrière l’écran, l’écran reste sombre', P.scn().ecran.eclaire + ' ' + ligneDe(P.pas[P.pas.length - 1].c, 'ecran'), 'false sombre');
  v('m1 : le diagnostic ne donne ni la solution ni la réponse du QCM', M.diagnostic(P.m, P.e, P.scn(), P.mem), 'La lumière de la lampe n’arrive pas sur l’écran.');
  P.glisser('lampe', 78);
  v('m1 : lâchée sur l’écran, la lampe se pose du côté d’où elle venait', P.e.lampe.x, 83);
  v('m1 : l’écran est toujours sombre', P.mem.etape + ' ' + P.scn().ecran.eclaire, '1 false');
  P.glisser('ecran', 95);
  v('m1 : on peut aussi glisser l’écran devant la lampe', P.mem.etape + ' ' + P.scn().ecran.eclaire, '2 true');
  v('m1 : le carnet écrit alors « éclairé »', ligneDe(P.pas[P.pas.length - 1].c, 'ecran'), 'éclairé');
  P.lampe();
  v('m1 : lampe éteinte, config « eteinte », aucun rayon, mission finie', P.scn().config + ' ' + P.scn().rayons.length + ' ' + P.mem.finie, 'eteinte 0 true');

  // mission 2 : la tache suit la droite lampe-trou
  P = partie(1);
  P.poser('trou');
  v('m2 : plaque posée derrière la lampe, pas de tache', P.scn().config + ' ' + P.scn().gene, 'faisceau milieu-derriere-source');
  v('m2 : le diagnostic le dit', /derrière la lampe/.test(M.diagnostic(P.m, P.e, P.scn(), P.mem)), true);
  P.glisser('trou', 50);
  v('m2 : tache au milieu, la croix est plus bas', P.scn().ecran.tache.y, 0);
  P.regler('lampe', -3);
  proche('m2 : lampe baissée de 3 cm, la tache monte de 3 cm', P.scn().ecran.tache.y, 3, 1e-9);
  v('m2 : ce n’est pas la croix', P.mem.etape, 1);
  v('m2 : diagnostic « plus haute »', /plus haute/.test(M.diagnostic(P.m, P.e, P.scn(), P.mem)), true);
  // autre solution : lampe à 2 cm, plaque rapprochée de la lampe
  P.regler('lampe', 2);
  P.glisser('trou', 42.5);
  proche('m2 : autre solution (lampe à 2 cm, plaque en 42,5)', P.scn().ecran.tache.y, -2 * (88 - 42.5) / (42.5 - 12), 1e-9);
  v('m2 : gagnée aussi de cette façon', P.mem.finie, true);
  // le rayon peut manquer l'écran
  let s = scene({ lampe:lampe(12, 4), trou:{ x:15 }, ecran:{ x:88 } });
  v('m2 : lampe haute et plaque tout près, le rayon passe à côté de l’écran', s.config + ' ' + s.ecran.tache, 'pinceau null');
  v('m2 : le diagnostic le dit', M.diagnostic(null, banc({ lampe:lampe(12, 4), trou:{ x:15 }, ecran:{ x:88 } }), s, M.suiviNeuf()), 'Le rayon passe à côté de l’écran.');

  // mission 3
  P = partie(2);
  P.poser('balle');
  v('m3 : balle posée derrière la lampe, pas d’ombre', P.scn().config, 'faisceau');
  P.glisser('balle', 50); P.lampe();
  v('m3 : lampe éteinte, plus d’ombre', P.scn().config + ' ' + P.scn().ecran.ombre, 'eteinte null');
  P.lampe();
  v('m3 : rallumée, l’ombre revient et la mission est finie', P.scn().config + ' ' + P.mem.finie, 'ombre true');

  // mission 4 : ce qu'on lit au carnet est ce qui compte
  P = partie(3);
  P.glisser('balle', 38);
  proche('m4 : balle en 38, rapport', P.scn().rapport, 76 / 26, 1e-12);
  v('m4 : balle en 38, le carnet écrit 2,9 et l’étape attend', ligneDe(P.pas[P.pas.length - 1].c, 'rapport') + ' ' + P.mem.etape, '2,9 fois plus large 0');
  P.glisser('balle', 37.5);
  v('m4 : balle en 37,5, le carnet écrit 3 et l’étape est validée', ligneDe(P.pas[P.pas.length - 1].c, 'rapport') + ' ' + P.mem.etape, '3 fois plus large 1');
  P.glisser('balle', 62);
  v('m4 : balle en 62, le carnet écrit 1,5 et l’étape 2 est validée', ligneDe(P.pas[P.pas.length - 1].c, 'rapport') + ' ' + P.mem.finie, '1,5 fois plus large true');
  P = partie(3);
  P.regler('balle', 8); P.glisser('balle', 37);
  v('m4 : grosse balle, l’ombre déborde, l’étape attend', P.scn().ecran.ombre.deborde + ' ' + P.mem.etape, 'true 0');
  v('m4 : le diagnostic le dit', /déborde/.test(M.diagnostic(P.m, P.e, P.scn(), P.mem)), true);
  P.regler('balle', 6);
  v('m4 : balle de 6 cm, ombre de 18 cm, validée', P.mem.etape, 1);

  // mission 5 : rien n'est montré avant la prédiction
  P = partie(4);
  v('m5 : bougie seule, écran éclairé, aucune image', P.scn().config + ' ' + P.scn().ecran.eclaire + ' ' + P.scn().ecran.image, 'objet true null');
  P.poser('trou'); P.glisser('trou', 50);
  v('m5 : avant la prédiction, image et rayons après le trou cachés', J(M.masques(P.m, P.mem, P.scn())), J({ image:true, apresTrou:true, foyers:false, focale:false }));
  P.predire('haut');
  v('m5 : prédiction fausse, étape validée quand même', P.mem.finie, true);
  v('m5 : une prédiction fausse est expliquée', P.mem.prediction !== P.m.prediction.bonne && P.m.prediction.siFaux.length > 10, true);
  v('m5 : après, tout se montre', J(M.masques(P.m, P.mem, P.scn())), J({ image:false, apresTrou:false, foyers:false, focale:false }));
  v('m5 : le carnet écrit alors « renversée »', ligneDe(P.pas[P.pas.length - 1].c, 'sens'), 'renversée');
  P = partie(4);
  P.poser('trou'); P.glisser('trou', 50); P.glisser('trou', 8);
  P.mem.prediction = 'bas'; P.eval('prédire sans chambre noire');
  v('m5 : prédire sans plaque entre bougie et écran ne valide pas', P.mem.etape, 1);
  v('m5 : le diagnostic demande de remettre la plaque', /Remets la plaque/.test(M.diagnostic(P.m, P.e, P.scn(), P.mem)), true);

  // mission 6
  P = partie(5);
  P.glisser('objet', 2);
  proche('m6 : bougie poussée au bout, rapport 0,79 (inventaire §8)', P.scn().rapport, 38 / 48, 1e-12);
  v('m6 : l’étape 1 attend, mais l’écran peut bouger', P.mem.etape, 0);
  P.glisser('ecran', 74);
  v('m6 : écran rapproché, étape 1 validée', P.mem.etape + ' ' + ligneDe(P.pas[P.pas.length - 1].c, 'rapport'), '1 2 fois plus petite');

  // mission 7
  P = partie(6);
  P.poser('lentille');
  proche('m7 : à la pose, la tache fait 24 cm de rayon', P.scn().ecran.tache.r, 5 * (88 - 30 - 10) / 10, 1e-9);
  v('m7 : foyers cachés, focale cachée', J(M.masques(P.m, P.mem, P.scn())), J({ image:false, apresTrou:false, foyers:true, focale:true }));
  P.glisser('ecran', 41.5);
  v('m7 : écran à 1,5 cm du foyer, tache trop large', P.mem.etape, 1);
  P.glisser('ecran', 41);
  v('m7 : écran à 1 cm du foyer, étape 2 validée', P.mem.etape, 2);
  v('m7 : alors seulement le foyer se montre', M.masques(P.m, P.mem, P.scn()).foyers, false);
  v('m7 : et le carnet écrit « Lentille → foyer : 10 cm »', ligneDe(P.pas[P.pas.length - 1].c, 'foyer'), '10 cm');
  P.regler('lentille', 9);
  v('m7 : une lentille à peine plus bombée ne suffit pas', P.mem.etape, 2);
  P.regler('lentille', 8);
  v('m7 : curseur bougé, le foyer est de nouveau caché', M.masques(P.m, P.mem, P.scn()).foyers + ' ' + ligneDe(P.pas[P.pas.length - 1].c, 'foyer'), 'true null');
  v('m7 : diagnostic « la tache a grossi »', /tache a grossi/.test(M.diagnostic(P.m, P.e, P.scn(), P.mem)), true);
  P.glisser('ecran', 38);
  v('m7 : tache retrouvée, mission finie, foyer à 8 cm', P.mem.finie + ' ' + ligneDe(P.pas[P.pas.length - 1].c, 'foyer'), 'true 8 cm');
  // la lentille déjà la plus bombée : la mission reste faisable
  P = partie(6);
  P.poser('lentille'); P.regler('lentille', 6); P.glisser('ecran', 36);
  v('m7 : étape 2 avec la lentille la plus bombée', P.mem.etape + ' ' + P.mem.jalon.lentille.f, '2 6');
  v('m7 : aucun diagnostic ne dit plus « déjà très bombée »', M.diagnostic(P.m, P.e, P.scn(), P.mem), null);
  P.regler('lentille', 8); P.glisser('ecran', 38);
  v('m7 : et la mission se finit ainsi', P.mem.finie, true);
  v('m7 : sans scn, masques garde la règle du cahier (foyers dès l’étape 2)', M.masques(P.m, { etape:2, jalon:null, prediction:null, finie:false }).foyers, false);

  // mission 8
  P = partie(7);
  v('m8 : au départ, image floue', P.scn().ecran.image.nette, false);
  P.glisser('ecran', 62);
  v('m8 : écran en 62, encore floue', P.mem.etape, 0);
  P.glisser('ecran', 61.5);
  v('m8 : écran en 61,5, nette', P.mem.etape, 1);
  P.glisser('objet', 36);
  v('m8 : bougie plus près que le foyer, pas d’image sur l’écran', P.scn().image.reelle + ' ' + P.scn().ecran.image + ' ' + P.mem.etape, 'false null 1');
  v('m8 : le diagnostic le dit', /plus près que le foyer/.test(M.diagnostic(P.m, P.e, P.scn(), P.mem)), true);
  P.glisser('objet', 35);
  v('m8 : bougie au foyer, rayons parallèles', P.scn().config + ' ' + P.scn().image, 'foyer null');
  P.glisser('objet', 30);
  v('m8 : bougie à 15 cm, l’image se forme en 75', P.scn().image.x, 75);

  // mission 10 : la lentille doit suivre
  P = partie(9);
  P.glisser('lentille', 35); P.glisser('objet', 2); P.glisser('ecran', 49.5);
  v('m10 : étape 1 faite avec la lentille en 35', P.mem.etape, 1);
  v('m10 : bougie au bout, lentille trop près : le diagnostic le dit', /Éloigne aussi la lentille/.test(M.diagnostic(P.m, P.e, P.scn(), P.mem)), true);

  // mission 11
  P = partie(10);
  P.glisser('objet', 40);
  v('m11 : image virtuelle, mais pas d’œil tant que l’écran est là', P.scn().image.reelle + ' ' + P.scn().oeil, 'false null');
  P.retirer('ecran');
  proche('m11 : à travers la lentille, bougie 2 fois plus grande', P.scn().oeil.grand, 2, 1e-12);
  v('m11 : droite (hauteur positive)', P.scn().oeil.h > 0, true);
  v('m11 : 2 fois, ce n’est pas « presque collée » : l’étape 3 attend', P.mem.etape, 2);
  v('m11 : le carnet écrit ce que l’œil voit', ligneDe(P.pas[P.pas.length - 1].c, 'oeil'), 'bougie droite, 2 fois plus grande');
  P.glisser('objet', 44);
  v('m11 : lâchée sur la lentille, la bougie se pose à 3 cm : étape 3 validée', P.e.objet.x + ' ' + P.mem.etape + ' ' + ligneDe(P.pas[P.pas.length - 1].c, 'oeil'), '42 3 bougie droite, 1,4 fois plus grande');
  v('m11 : pas encore 3 fois, le diagnostic le dit', /pas encore assez/.test(M.diagnostic(P.m, P.e, P.scn(), P.mem)), true);
  P.glisser('objet', 36);
  v('m11 : à 9 cm, 10 fois plus grande : mission finie', ligneDe(P.pas[P.pas.length - 1].c, 'oeil') + ' ' + P.mem.finie, 'bougie droite, 10 fois plus grande true');

  // mission 12 : l'image doit tenir sur l'écran
  P = partie(11);
  P.glisser('objet', 32); P.glisser('ecran', 88.5);
  v('m12 : bougie de 4 cm, image nette et 3,3 fois plus grande, mais elle déborde', P.scn().ecran.image.nette + ' ' + P.scn().ecran.image.deborde + ' ' + P.mem.finie, 'true true false');
  v('m12 : le diagnostic le dit', /elle déborde/.test(M.diagnostic(P.m, P.e, P.scn(), P.mem)), true);
  P.regler('objet', 2.5);
  v('m12 : bougie raccourcie, gagnée', P.mem.finie, true);
  P = partie(11);
  P.regler('lentille', 12); P.regler('objet', 3); P.glisser('objet', 29); P.glisser('ecran', 93);
  v('m12 : autre solution (focale 12, bougie de 3 cm, image 3 fois plus grande en 93)', P.scn().image.x + ' ' + P.scn().image.grand + ' ' + P.mem.finie, '93 3 true');
}

titre('Les corrections de la relecture : une vérification par constat');
{
  const SUIVI = etape => ({ etape, jalon:null, prediction:null, finie:false });
  const diag = P => M.diagnostic(P.m, P.e, P.scn(), P.mem);
  const libre = quoi => { const E = banc(quoi); return M.diagnostic(null, E, M.calculer(E), M.suiviNeuf()); };
  const carnetLibre = quoi => { const E = banc(quoi); return M.carnet(E, M.calculer(E), null, null); };
  const etapes = M.MISSIONS.map(m => m.etapes.map(x => x.texte));

  // [bloquant] une bougie éclaire tout autour d'elle
  let P = partie(4);
  P.poser('trou');
  v('bloquant : m5, plaque posée à gauche de la bougie : le diagnostic dit où l’on suit la lumière', diag(P),
    'La plaque percée est à gauche de la bougie. Sur ce banc, on suit la lumière qui part vers la droite.');
  v('bloquant : avec une bougie, plus jamais « ne reçoit pas de lumière » (balle, plaque, lentille)',
    ['balle', 'trou', 'lentille'].map(id => /ne reçoit pas/.test(libre({ objet:{ x:50, h:4 }, [id]:Object.assign({ x:20 }, M.DEFAUTS[id]) }))).join(), 'false,false,false');
  v('bloquant : la phrase reste pour la lampe, ouverte vers la droite', libre({ lampe:lampe(50), trou:{ x:20 } }),
    'La plaque percée est derrière la lampe. Elle ne reçoit pas de lumière.');

  // D1 : une étape déjà vraie se valide au rappel de la scène ; sa consigne n'affirme rien de faux
  P = partie(0);
  P.glisser('ecran', 98); P.poser('lampe');
  v('D1 : m1, écran déjà devant la lampe : la pose ne valide que l’étape 1', P.mem.etape + ' ' + P.scn().ecran.eclaire, '1 true');
  P.eval('le rappel de la scène');
  v('D1 : le rappel de la scène valide l’étape 2, seule', P.mem.etape + ' ' + P.sauts, '2 0');
  v('D1 : aucune consigne n’affirme ce que l’écran peut démentir', etapes.map((l, i) => l.filter(x => /reste sombre|se brouille|jusqu’au bout du banc/.test(x)).length ? i + 1 : '').filter(Boolean).join(), '');

  // D2 : mission 1
  v('D2 : m1, les trois consignes', J(etapes[0]), J(['Pose la lampe sur le banc.', 'Éclaire l’écran avec la lampe.', 'Éteins la lampe. Que devient l’écran ?']));
  v('D2 : hors de la mission 1, le diagnostic commun reste', libre({ lampe:lampe(50), ecran:{ x:20 } }),
    'L’écran est derrière la lampe. La lampe éclaire seulement vers la droite.');

  // D3 : mission 2, l'impasse est calculée
  P = partie(1);
  P.poser('trou'); P.glisser('trou', 70);
  v('D3 : m2, plaque en 70 : d’ici aucune hauteur de lampe ne gagne, le diagnostic le dit', P.mem.etape + ' ' + diag(P),
    '1 D’ici, aucune hauteur de lampe n’amène la tache sur la croix. Glisse la plaque.');
  P.regler('lampe', 4);
  v('D3 : lampe tout en haut, même diagnostic (et non « plus haute »)', /aucune hauteur/.test(diag(P)), true);
  P.glisser('trou', 50);
  v('D3 : plaque en 50, l’impasse est levée', diag(P), 'La tache est plus basse que la croix.');
  {
    // le compte refait à part : pour chaque place de la plaque, les 17 hauteurs de la lampe
    let impasses = 0, faux = 0, places = 0;
    for (let xt = 15; xt <= 85; xt += 0.5) {
      let gagne = false;
      for (let y = -4; y <= 4; y += 0.5) {
        const E = banc({ lampe:lampe(12, y), trou:{ x:xt }, ecran:{ x:88 } });
        if (M.MISSIONS[1].etapes[1].test(M.calculer(E), E, SUIVI(1))) gagne = true;
      }
      const E = banc({ lampe:lampe(12, 0), trou:{ x:xt }, ecran:{ x:88 } });
      const dit = /aucune hauteur/.test(M.diagnostic(M.MISSIONS[1], E, M.calculer(E), SUIVI(1)) || '');
      places++;
      if (!gagne) impasses++;
      if (dit !== !gagne) faux++;
    }
    v('D3 : 76 places de la plaque sur 141 sont des impasses', impasses + ' ' + places, '76 141');
    v('D3 : le diagnostic d’impasse s’affiche là, et seulement là', faux, 0);
  }
  v('D3 : la consigne ne dit plus « monter » (la réponse du QCM)', /mont/i.test(etapes[1][1]), false);

  // D4 : missions 3 et 5, l'ombre et l'image doivent tenir sur l'écran
  P = partie(2);
  P.poser('balle'); P.glisser('balle', 20);
  v('D4 : m3, balle en 20, l’ombre déborde : l’étape 1 attend', P.scn().ecran.ombre.deborde + ' ' + P.mem.etape, 'true 0');
  v('D4 : m3, le diagnostic le dit', diag(P), 'L’ombre déborde de l’écran. On ne la voit pas en entier.');
  P.glisser('balle', 50); P.lampe(); P.glisser('balle', 20); P.lampe();
  v('D4 : m3, rallumée sur une ombre qui déborde : l’étape 3 attend', P.mem.etape + ' ' + P.mem.finie, '2 false');
  P = partie(4);
  P.poser('trou'); P.glisser('trou', 25);
  v('D4 : m5, plaque en 25, l’image déborde : l’étape 1 attend', P.scn().ecran.image.deborde + ' ' + P.mem.etape, 'true 0');
  v('D4 : m5, le diagnostic le dit sans donner le sens de l’image', diag(P),
    'La plaque est trop près de la bougie. Une partie de la lumière passe à côté de l’écran.');
  P.glisser('trou', 50); P.glisser('trou', 25); P.predire('haut');
  v('D4 : m5, prédire devant une image qui déborde ne valide pas', P.mem.etape + ' ' + P.mem.finie, '1 false');
  P.glisser('trou', 50);
  v('D4 : m5, la plaque éloignée, la prédiction faite compte', P.mem.finie, true);

  // D5 : mission 8
  v('D5 : m8, étape 2 et « à retenir »', etapes[7][1] + ' | ' + M.MISSIONS[7].retenir,
    'Approche la bougie à 20 cm de la lentille, ou moins. Retrouve l’image nette. | L’image est nette à un seul endroit : là où les rayons se recroisent. Ailleurs, elle est floue.');
  v('D5 : aucun texte des missions de 3e ne cite le trou, la plaque, la balle ou l’ombre',
    M.PARCOURS['3e'].missions.filter(i => { const m = M.MISSIONS[i]; return /(^|[^A-Za-zÀ-ÿ])(trou|plaque|balle|ombre)s?([^A-Za-zÀ-ÿ]|$)/i.test([m.titre, m.objectif, m.indice, m.retenir].concat(m.etapes.map(x => x.texte), m.diagnostics.map(x => x.texte)).join(' ')); }).join(), '');
  P = partie(7);
  P.glisser('ecran', 61.5); P.glisser('objet', 25); P.glisser('ecran', 65);
  v('D5 : m8, « 20 cm, ou moins » : validée à 20 cm juste', ligneDe(P.pas[P.pas.length - 1].c, 'd-source-milieu') + ' ' + P.mem.finie, '20 cm true');

  // D6 : mission 9, l'image doit tenir sur l'écran
  P = partie(8);
  P.glisser('objet', 33); P.glisser('ecran', 98);
  v('D6 : m9, image nette de 20 cm : elle déborde, la mission attend', J([P.scn().ecran.image.nette, P.scn().image.deborde, P.mem.finie]), J([true, true, false]));
  v('D6 : m9, le carnet et le diagnostic le disent', ligneDe(P.pas[P.pas.length - 1].c, 'image-h') + ' | ' + diag(P),
    'elle déborde de l’écran | L’image est assez grande, mais elle déborde de l’écran.');
  v('D6 : m9, la consigne le demande', /Elle doit tenir sur l’écran\.$/.test(etapes[8][0]), true);

  // les places gagnantes de la bougie, comptées : pour chaque place, une place d'écran gagne-t-elle ?
  const places = (i, k, h, fo, xl) => {
    let nb = 0;
    for (let xo = 2; xo <= xl - 3; xo += 0.5) {
      let gagne = false;
      for (let xe = xl + 3; xe <= 98 && !gagne; xe += 0.5) {
        const E = banc({ objet:{ x:xo, h }, lentille:{ x:xl, f:fo }, ecran:{ x:xe } });
        if (M.MISSIONS[i].etapes[k].test(M.calculer(E), E, SUIVI(k))) gagne = true;
      }
      if (gagne) nb++;
    }
    return nb;
  };
  v('D6 : m9, la bougie a 6 places gagnantes', places(8, 0, 4, 10, 45), 6);

  // D7 : mission 10
  v('D7 : m10, la consigne dit ce que le test vérifie', etapes[9][1], 'Éloigne la bougie à 38 cm de la lentille, ou plus. L’image bouge-t-elle beaucoup ? Garde-la nette.');

  // D8 : mission 11, deux étapes qui s'excluent
  {
    const m = M.MISSIONS[10];
    let colle = 0, gros = 0, deux = 0;
    for (let xo = 35.5; xo <= 42; xo += 0.5) {
      const E = banc({ objet:{ x:xo, h:4 }, lentille:{ x:45, f:10 } }), s = M.calculer(E);
      const a = m.etapes[2].test(s, E, SUIVI(2)), b = !!m.etapes[3] && m.etapes[3].test(s, E, SUIVI(3));
      if (a) colle++;
      if (b) gros++;
      if (a && b) deux++;
    }
    v('D8 : m11, étapes 3 et 4', J(etapes[10].slice(2)), J(['Colle presque la bougie contre la lentille. Regarde sa taille.', 'Grossis maintenant la bougie au moins 3 fois.']));
    v('D8 : m11, 3 places « presque collée » (3 à 4 cm), 6 places « 3 fois » (7 à 9,5 cm)', colle + ' ' + gros, '3 6');
    v('D8 : m11, les deux étapes ne sont jamais vraies ensemble', deux, 0);
    P = partie(10);
    P.glisser('objet', 37); P.retirer('ecran'); P.eval('le rappel de la scène'); P.eval('encore');
    v('D8 : m11, bougie à 8 cm, écran retiré : la mission ne se finit plus sans rien demander', ligneDe(P.pas[P.pas.length - 1].c, 'oeil') + ' ' + P.mem.etape + ' ' + P.mem.finie, 'bougie droite, 5 fois plus grande 2 false');
  }

  // D9 : mission 12, seuil 2,5 fois, jugé sur l'image nette
  v('D9 : m12, la consigne', etapes[11][0], 'Projette une image nette, au moins 2,5 fois plus grande que la bougie. Elle doit tenir en entier sur l’écran.');
  v('D9 : m12, places gagnantes de la bougie de 2, 2,5, 3, 3,5 et 4 cm (f = 10, lentille en 45)',
    [2, 2.5, 3, 3.5, 4].map(h => places(11, 0, h, 10, 45)).join(), '5,4,3,2,1');
  {
    const E = banc({ objet:{ x:37, h:3.5 }, lentille:{ x:45, f:6 }, ecran:{ x:67.5 } }), s = M.calculer(E);
    v('D9 : image nette de 10,5 cm, vue à 9,8 cm sur l’écran : elle ne « tient » pas',
      J([s.ecran.image.nette, s.ecran.image.deborde, s.image.deborde, M.MISSIONS[11].etapes[0].test(s, E, SUIVI(0))]), J([true, false, true, false]));
    v('D9 : le carnet et le diagnostic jugent la même grandeur', ligneDe(M.carnet(E, s, M.MISSIONS[11], SUIVI(0)), 'image-h') + ' | ' + M.diagnostic(M.MISSIONS[11], E, s, SUIVI(0)),
      'elle déborde de l’écran | L’image est assez grande, mais elle déborde de l’écran.');
  }

  // D10 : mission 7, « change de lentille »
  v('D10 : m7, la consigne ne dit plus « plus bombée »', etapes[6][2], 'Change de lentille avec le curseur. Retrouve la plus petite tache.');
  v('D10 : m7, le diagnostic « déjà très bombée » a disparu', M.MISSIONS[6].diagnostics.filter(x => /bombée|plus plate/.test(x.texte)).length, 0);
  P = partie(6);
  P.poser('lentille'); P.glisser('ecran', 41); P.regler('lentille', 12);
  v('D10 : m7, de 10 à 12 : la tache reste petite, mais le curseur seul ne valide pas', (P.scn().ecran.tache.r <= M.PETITE_TACHE) + ' ' + P.mem.etape, 'true 2');
  P.glisser('ecran', 42);
  v('D10 : m7, une lentille plus plate convient, une fois la tache retrouvée', P.mem.finie, true);
  P = partie(6);
  P.poser('lentille'); P.regler('lentille', 12); P.glisser('ecran', 41); P.regler('lentille', 10);
  v('D10 : m7, de 12 à 10 sans toucher l’écran : pas gagnée par le seul curseur', (P.scn().ecran.tache.r <= M.PETITE_TACHE + 1e-9) + ' ' + P.mem.etape + ' ' + P.mem.finie, 'true 2 false');
  P.glisser('ecran', 40);
  v('D10 : m7, l’écran glissé, elle est gagnée', P.mem.finie, true);

  // D11 : les sept indices disent où regarder, ni le geste ni la conclusion
  const INDICES = {
    0:'Regarde bien la lampe. Où va sa lumière ?',
    1:'Change la hauteur de la lampe. Regarde de quel côté part la tache.',
    3:'Déplace la balle entre la lampe et l’écran. Regarde la largeur de l’ombre.',
    7:'Déplace l’écran peu à peu. Regarde quand l’image devient nette.',
    8:'La taille de l’image dépend de la place de la bougie. Essaie, puis cherche l’image avec l’écran.',
    9:'Déplace la bougie, puis retrouve l’image avec l’écran. Compare sa taille avant et après.',
    11:'Cherche où se forme une grande image. Si elle déborde, regarde ce que tu peux régler.',
  };
  v('D11 : les sept indices retenus', Object.keys(INDICES).filter(i => M.MISSIONS[i].indice !== INDICES[i]).map(i => Number(i) + 1).join(), '');
  v('D11 : aucun indice ne donne le geste gagnant ni la bonne réponse du QCM',
    M.MISSIONS.map((m, i) => (/un seul côté|alignés|Monte la|Approche la|un seul endroit|sans dépasser|Éloigne la|plus courte|loin de la lentille/.test(m.indice) ? i + 1 : '')).filter(Boolean).join(), '');

  // D12 : les autres constats
  v('D12 : bougie au foyer, « l’image part très loin » (le lexique), et non « pas d’image »', libre({ objet:{ x:40, h:4 }, lentille:{ x:50, f:10 } }),
    'La bougie est au foyer. Les rayons ressortent parallèles : l’image part très loin.');
  v('D12 : balle à 3 cm de l’écran, le carnet écrit « à peine plus large »', ligneDe(carnetLibre({ lampe:lampe(12), balle:{ x:85, d:4 }, ecran:{ x:88 } }), 'rapport'), 'à peine plus large');
  v('D12 : au Soleil, « la même largeur » ; bougie au double de la focale, « la même taille »',
    ligneDe(carnetLibre({ soleil:true, balle:{ x:45, d:4 }, ecran:{ x:88 } }), 'rapport') + ' | ' +
    ligneDe(carnetLibre({ objet:{ x:25, h:4 }, lentille:{ x:45, f:10 }, ecran:{ x:65 } }), 'rapport'), 'la même largeur | la même taille');
  v('D12 : m4, « 1,5 fois au plus » : la consigne dit ce que le test vérifie', etapes[3][1], 'Fais maintenant une ombre à peine plus large que la balle : 1,5 fois au plus.');
  {
    let gauche = 0, bancs = 0;
    for (const source of ['lampe', 'objet']) for (let dd = 2; dd <= 8; dd += 0.5) for (const y of [-4, -2, 0, 2, 4]) for (const ecart of [3, 3.5, 5]) {
      const q = { balle:{ x:12 + ecart, d:dd }, ecran:{ x:88 } };
      if (source === 'lampe') q.lampe = lampe(12, y); else q.objet = { x:12, h:Math.abs(y) + 2 };
      bancs++;
      for (const r of scene(q).rayons) for (let k = 1; k < r.pts.length; k++) if (r.pts[k][0] < r.pts[k - 1][0] - 1e-9) gauche++;
    }
    v('D12 : aucun rayon ne repart vers la gauche, même la balle collée à la source (' + bancs + ' bancs)', gauche, 0);
  }
  {
    const Q = { objet:{ x:12, h:4 }, lentille:{ x:87, f:10 }, ecran:{ x:98 } };
    v('D12 : image nette sur l’écran en 98 : plus de « plus loin que le bout du banc »', J([scene(Q).image.horsBanc, ligneDe(carnetLibre(Q), 'image'), libre(Q)]), J([true, 'nette', null]));
  }
  {
    const Q = { objet:{ x:24.5, h:7 }, balle:{ x:45, d:4 }, ecran:{ x:95.5 } }, s = scene(Q);
    v('D12 : ombre entièrement sous l’écran : ni ombre ni rapport, écran éclairé', J([s.config, s.ecran.ombre, s.rapport, s.ecran.eclaire, !!s.cone]), J(['ombre', null, null, true, true]));
    v('D12 : le carnet écrit « à côté de l’écran », et plus « elle déborde »', texteCarnet(carnetLibre(Q).filter(l => l.cle === 'ombre' || l.cle === 'rapport')), 'Ombre : à côté de l’écran');
    v('D12 : et le diagnostic ne dit plus « on ne la voit pas en entier »', libre(Q), null);
    const s2 = scene({ lampe:lampe(12, 4), balle:{ x:20, d:2 }, ecran:{ x:88 } });
    v('D12 : même chose avec la lampe tout en haut et une petite balle', J([s2.config, s2.ecran.ombre, s2.ecran.eclaire]), J(['ombre', null, true]));
  }
  v('D12 : m5, « à retenir » : seuls les rayons qui passent par le trou continuent', M.MISSIONS[4].retenir,
    'Les rayons qui passent par le trou continuent tout droit. La flamme arrive en bas : l’image est renversée.');
}

titre('La physique : lentille mince');
{
  let pire = 0, pireG = 0, n = 0;
  for (const fo of [6, 8, 10, 13, 20]) for (const dO of [3, 5, 9, 11, 13, 16, 20, 30, 43.5, 60]) {
    if (Math.abs(dO - fo) < 0.4) continue;
    const s = scene({ objet:{ x:70 - dO, h:4 }, lentille:{ x:70, f:fo } });
    const dI = s.image.x - 70;
    pire = Math.max(pire, Math.abs(1 / dO + 1 / dI - 1 / fo));
    pireG = Math.max(pireG, Math.abs(s.image.h / 4 + dI / dO));
    if (s.image.reelle !== (dO > fo)) pire = 1;
    n++;
  }
  v('conjugaison 1/dO + 1/dI = 1/f sur ' + n + ' montages', pire < 1e-12, true);
  v('taille : h′ ÷ h = − dI ÷ dO', pireG < 1e-12, true);
  let s = scene({ objet:{ x:15, h:4 }, lentille:{ x:45, f:10 }, ecran:{ x:60 } });
  v('bougie à 30 cm, f = 10 : image en 60, renversée, 2 cm, nette', J([s.image.x, s.image.h, s.image.grand, s.ecran.image.nette, s.ecran.image.flou]), J([60, -2, 0.5, true, 0]));
  v('foyers F et F′', J(s.foyers), J({ F:35, Fp:55 }));
  s = scene({ objet:{ x:15, h:4 }, lentille:{ x:50, f:10 }, ecran:{ x:64 } });
  v('inventaire §8 : bougie 15, lentille 50, image en 64, nette sur l’écran en 64', s.image.x + ' ' + s.ecran.image.nette, '64 true');
  s = scene({ objet:{ x:15, h:4 }, lentille:{ x:50, f:10 }, ecran:{ x:88 } });
  proche('inventaire §8 : écran en 88, flou', s.ecran.image.flou, 5 * 24 / 14, 1e-9);
  // la tolérance de netteté : flou = 5 × écart ÷ dI, nette en dessous de 0,6 (écart < 0,12 × dI)
  for (const [xl, xo, tol] of [[50, 15, 0.12 * 14], [35, 22, 0.12 * (130 / 3)]]) {
    const xi = M.calculer(banc({ objet:{ x:xo, h:4 }, lentille:{ x:xl, f:10 } })).image.x;
    let ok = true;
    for (let xe = Math.ceil(xl + 3); xe <= 98; xe += 0.5) {
      const t = scene({ objet:{ x:xo, h:4 }, lentille:{ x:xl, f:10 }, ecran:{ x:xe } }).ecran.image;
      if (t.nette !== (Math.abs(xe - xi) < tol - 1e-9)) ok = false;
      if (Math.abs(t.flou - 5 * Math.abs(xe - xi) / (xi - xl)) > 1e-9) ok = false;
    }
    v('netteté : écran à moins de ' + M.fmt(tol) + ' cm de l’image (dI = ' + M.fmt(xi - xl) + ' cm)', ok, true);
  }
  s = scene({ objet:{ x:22, h:4 }, lentille:{ x:35, f:10 }, ecran:{ x:78.5 } });
  proche('inventaire §8 : image en 78,3 cm', s.image.x, 35 + 130 / 3, 1e-9);
  proche('inventaire §8 : haute de 13,3 cm', Math.abs(s.image.h), 40 / 3, 1e-9);
  v('elle est nette mais déborde de l’écran : le défi ne se gagne plus ainsi', s.ecran.image.nette + ' ' + s.image.deborde + ' ' + s.ecran.image.deborde, 'true true true');
  s = scene({ objet:{ x:38, h:4 }, lentille:{ x:50, f:10 } });
  v('image au-delà du banc : horsBanc', s.image.x + ' ' + s.image.horsBanc, '110 true');
  v('le diagnostic le dit', M.diagnostic(null, banc({ objet:{ x:38, h:4 }, lentille:{ x:50, f:10 } }), s, M.suiviNeuf()), 'L’image se forme plus loin que le bout du banc.');
  s = scene({ objet:{ x:40, h:4 }, lentille:{ x:50, f:10 } });
  v('bougie au foyer : config « foyer », deux rayons parallèles', s.config + ' ' + s.rayons.length + ' ' + s.image, 'foyer 2 null');
  {
    const [a, b] = s.rayons.map(r => r.pts);
    const pa = (a[2][1] - a[1][1]) / (a[2][0] - a[1][0]), pb = (b[2][1] - b[1][1]) / (b[2][0] - b[1][0]);
    proche('après la lentille les deux rayons ont la même pente', pa, pb, 1e-12);
  }
  s = scene({ objet:{ x:44, h:4 }, lentille:{ x:50, f:10 } });
  proche('loupe : bougie à 6 cm, image virtuelle à 15 cm du même côté', s.image.x, 35, 1e-9);
  v('droite, 2,5 fois plus grande, œil renseigné', J([s.image.reelle, s.image.h, s.oeil.grand]), J([false, 10, 2.5]));
  v('prolongements en pointillés', s.rayons.filter(r => r.pointille && r.ton === 'prolonge').length, 2);
  s = scene({ objet:{ x:44, h:4 }, lentille:{ x:50, f:10 }, ecran:{ x:80 } });
  v('loupe avec un écran à droite : pas d’œil, pas d’image sur l’écran', s.oeil + ' ' + s.ecran.image, 'null null');
  s = scene({ objet:{ x:44, h:4 }, lentille:{ x:50, f:10 }, ecran:{ x:20 } });
  v('loupe avec l’écran derrière la bougie : l’œil voit', s.oeil !== null && s.gene === 'ecran-derriere-source', true);
  // les trois rayons se croisent à l'image
  s = scene({ objet:{ x:15, h:4 }, lentille:{ x:45, f:10 } });
  let croise = true;
  for (const r of s.rayons) {
    const a = r.pts[r.pts.length - 2], b = r.pts[r.pts.length - 1];
    const y = a[1] + (b[1] - a[1]) * (s.image.x - a[0]) / (b[0] - a[0]);
    if (Math.abs(y - s.image.h) > 1e-9) croise = false;
  }
  v('les trois rayons (rouge, vert, bleu) passent par l’image', croise + ' ' + s.rayons.map(r => r.ton).join(), 'true rouge,vert,bleu');
  s = scene({ objet:{ x:34, h:4 }, lentille:{ x:45, f:10 } });
  v('image plus haute que la vue : le rayon bleu, qui manquerait la lentille, n’est pas tracé', Math.abs(s.image.h) > 14 && s.rayons.map(r => r.ton).join() === 'rouge,vert', true);
}

titre('La physique : ombre, plaque percée, chambre noire, Soleil');
{
  let s = scene({ lampe:lampe(12), balle:{ x:45, d:4 }, ecran:{ x:88 } });
  proche('ombre : demi-largeur = r × (xe − xL) ÷ (xb − xL)', s.ecran.ombre.r, 2 * 76 / 33, 1e-12);
  v('inventaire §8 : ombre de 9,2 cm pour une balle de 4', M.fmt(2 * s.ecran.ombre.r), '9,2');
  proche('rapport ombre ÷ balle', s.rapport, 76 / 33, 1e-12);
  v('le carnet l’écrit', texteCarnet(M.carnet(banc({ lampe:lampe(12), balle:{ x:45, d:4 }, ecran:{ x:88 } }), s, null, null)),
    'Lampe : allumée | Lampe → balle : 33 cm | Lampe → écran : 76 cm | Diamètre de la balle : 4 cm | Largeur de l’ombre : 9,2 cm | L’ombre, comparée à la balle : 2,3 fois plus large');
  let ok = true;
  for (const [xL, yL, xb, dd, xe] of [[12, 0, 45, 4, 88], [5, 0, 30, 6, 90], [20, 2, 50, 3, 80], [10, -3, 40, 2, 97.5]]) {
    const t = scene({ lampe:lampe(xL, yL), balle:{ x:xb, d:dd }, ecran:{ x:xe } }).ecran.ombre, k = (xe - xL) / (xb - xL);
    // bords de l'ombre : les droites lampe → (xb, ±r), prolongées jusqu'à l'écran
    const haut = yL + (dd / 2 - yL) * k, bas = yL + (-dd / 2 - yL) * k;
    if (Math.abs(t.y + t.r - haut) > 1e-9 || Math.abs(t.y - t.r - bas) > 1e-9) ok = false;
  }
  v('triangles semblables, lampe à toute hauteur', ok, true);
  s = scene({ lampe:lampe(12), balle:{ x:13.5, d:8 }, ecran:{ x:88 } });
  v('inventaire §8 : balle de 8 cm à 1,5 cm de la lampe, « trop-pres », plus d’ombre de 405 cm', s.config + ' ' + s.ecran.ombre + ' ' + s.rapport, 'trop-pres null null');
  v('trop près : à moins de 3 fois le rayon', scene({ lampe:lampe(12), balle:{ x:17.5, d:4 } }).config + ' ' + scene({ lampe:lampe(12), balle:{ x:18, d:4 } }).config, 'trop-pres ombre');
  s = scene({ lampe:lampe(12), balle:{ x:20, d:4 }, ecran:{ x:88 } });
  v('ombre plus large que l’écran : deborde', s.ecran.ombre.deborde, true);
  v('balle derrière l’écran : pas d’ombre, écran éclairé', J([scene({ lampe:lampe(12), balle:{ x:90, d:4 }, ecran:{ x:60 } })].map(t => [t.config, t.gene, t.ecran.eclaire, t.ecran.ombre])[0]), J(['faisceau', 'milieu-derriere-ecran', true, null]));
  v('écran derrière la lampe : sombre', J([scene({ lampe:lampe(50), ecran:{ x:20 } })].map(t => [t.config, t.gene, t.ecran.eclaire])[0]), J(['faisceau', 'ecran-derriere-source', false]));
  s = scene({ lampe:lampe(50) });
  const pentes = s.rayons.map(r => (r.pts[1][1] - r.pts[0][1]) / (r.pts[1][0] - r.pts[0][0]));
  proche('lampe seule : éventail jusqu’à ± 0,33', Math.max(...pentes), 0.33, 1e-9);
  v('sept rayons, tous vers la droite', s.rayons.length + ' ' + s.rayons.every(r => r.pts[1][0] > r.pts[0][0]), '7 true');

  // la plaque percée : un seul rayon passe, tout droit
  s = scene({ lampe:lampe(12, 3), trou:{ x:50 }, ecran:{ x:88 } });
  proche('plaque percée : tache en −yL × (xe − xt) ÷ (xt − xL)', s.ecran.tache.y, -3 * 38 / 38, 1e-12);
  v('tache de 0,3 cm de rayon, écran sombre autour', s.ecran.tache.r + ' ' + s.ecran.eclaire, '0.3 false');
  v('un seul rayon dépasse la plaque', s.rayons.filter(r => r.pts.some(q => q[0] > 50 + 1e-9)).length, 1);
  {
    const r = s.rayons.filter(q => q.pts.some(k => k[0] > 50 + 1e-9))[0].pts;
    v('ce rayon passe par le trou et arrive sur la tache', J(r), J([[12, 3], [50, 0], [88, -3]]));
  }

  // la chambre noire
  s = scene({ objet:{ x:15, h:4 }, trou:{ x:50 }, ecran:{ x:88 } });
  proche('chambre noire : h′ = −h × (xe − xt) ÷ (xt − xo)', s.ecran.image.h, -4 * 38 / 35, 1e-12);
  v('toujours nette, renversée', s.ecran.image.nette + ' ' + (s.ecran.image.h < 0) + ' ' + s.ecran.image.flou, 'true true 0');
  ok = true;
  for (let xe = 53; xe <= 98; xe += 2.5) {
    const t = scene({ objet:{ x:15, h:6 }, trou:{ x:50 }, ecran:{ x:xe } });
    if (!t.ecran.image.nette || Math.abs(t.rapport - (xe - 50) / 35) > 1e-12) ok = false;
  }
  v('nette partout, taille en proportion des distances', ok, true);
  v('trois rayons (flamme, milieu, pied) par le trou', s.rayons.length + ' ' + s.rayons.every(r => r.pts[1][0] === 50 && r.pts[1][1] === 0), '3 true');
  v('sans écran après la plaque : pas d’image', scene({ objet:{ x:15, h:4 }, trou:{ x:50 } }).image, null);
  s = scene({ objet:{ x:15, h:4 }, trou:{ x:20 }, ecran:{ x:88 } });
  v('plaque tout près de la bougie : l’image déborde', s.ecran.image.deborde, true);
  s = scene({ objet:{ x:15, h:4 }, ecran:{ x:88 } });
  v('bougie seule : « objet », écran éclairé, aucune image', J([s.config, s.ecran.eclaire, s.ecran.image, s.image]), J(['objet', true, null, null]));
  s = scene({ objet:{ x:15, h:4 }, balle:{ x:45, d:4 }, ecran:{ x:88 } });
  proche('bougie + balle : une ombre, comme une lampe placée à la flamme', s.ecran.ombre.r, 2 * 73 / 30, 1e-12);

  // le Soleil
  s = scene({ soleil:true, ecran:{ x:88 } });
  v('Soleil seul : cinq rayons parallèles à l’axe, écran éclairé', J([s.config, s.rayons.map(r => r.pts[0][1]), s.rayons.every(r => r.pts[0][1] === r.pts[1][1]), s.ecran.eclaire]), J(['faisceau', [-4, -2, 0, 2, 4], true, true]));
  s = scene({ soleil:true, balle:{ x:45, d:6 }, ecran:{ x:88 } });
  v('Soleil + balle : ombre de la largeur de la balle', J([s.config, s.ecran.ombre.r, s.rapport]), J(['ombre', 3, 1]));
  s = scene({ soleil:true, trou:{ x:45 }, ecran:{ x:88 } });
  v('Soleil + plaque percée : un point', J([s.config, s.ecran.tache, s.ecran.eclaire]), J(['pinceau', { y:0, r:0.3 }, false]));
  s = scene({ soleil:true, lentille:{ x:30, f:10 }, ecran:{ x:88 } });
  proche('Soleil + lentille : tache de rayon 5 × |xe − xl − f| ÷ f', s.ecran.tache.r, 5 * 48 / 10, 1e-12);
  v('« convergent », foyer F′ en xl + f', s.config + ' ' + s.foyers.Fp, 'convergent 40');
  s = scene({ soleil:true, lentille:{ x:30, f:10 } });
  let auFoyer = true;
  for (const r of s.rayons) {
    const a = r.pts[1], b = r.pts[2], y = a[1] + (b[1] - a[1]) * (40 - a[0]) / (b[0] - a[0]);
    if (Math.abs(y) > 1e-9) auFoyer = false;
  }
  v('les cinq rayons se croisent au foyer', auFoyer, true);
  v('écran au foyer : tache nulle', scene({ soleil:true, lentille:{ x:30, f:10 }, ecran:{ x:40 } }).ecran.tache.r, 0);

  // lampe + lentille
  s = scene({ lampe:lampe(20), lentille:{ x:50, f:10 }, ecran:{ x:65 } });
  v('inventaire §8 : lampe + lentille n’est plus un simple faisceau', s.config, 'convergent');
  proche('lampe à 30 cm : les rayons se rejoignent à 15 cm (tache nulle en 65)', s.ecran.tache.r, 0, 1e-9);
  s = scene({ lampe:lampe(40), lentille:{ x:50, f:10 }, ecran:{ x:90 } });
  proche('lampe au foyer : faisceau parallèle, tache de 5 cm de rayon', s.ecran.tache.r, 5, 1e-9);
  s = scene({ lampe:lampe(45), lentille:{ x:50, f:10 }, ecran:{ x:60 } });
  proche('lampe plus près que le foyer : les rayons s’écartent', s.ecran.tache.r, 5 * (1 + 10 * (1 / 5 - 1 / 10)), 1e-9);
  v('lampe éteinte : « eteinte », aucun rayon, écran sombre', J([scene({ lampe:lampe(12, 0, false), balle:{ x:45, d:4 }, ecran:{ x:88 } })].map(t => [t.config, t.rayons.length, t.ecran.eclaire, t.ecran.ombre])[0]), J(['eteinte', 0, false, null]));
  v('banc vide', J(M.calculer(M.bancNeuf(null))), J({ config:'vide', source:null, milieu:null, gene:null, rayons:[], cone:null, ecran:null, image:null, foyers:null, oeil:null, rapport:null }));
}

titre('calculer est pure : même entrée, même sortie, entrée intacte, rayons dans la vue');
{
  let graine = 12345;
  const hasard = () => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine / 2147483648; };
  const cran = (a, b, pas) => a + Math.round(hasard() * (b - a) / pas) * pas;
  const CONFIGS = ['vide', 'eteinte', 'faisceau', 'ombre', 'trop-pres', 'pinceau', 'objet', 'chambre', 'lentille', 'foyer', 'convergent'];
  let impure = 0, modifiee = 0, dehors = 0, inconnue = 0, malForme = 0, erreurs = 0;
  const vues = {};
  for (let k = 0; k < 3000; k++) {
    const q = {};
    const a = hasard(), b = hasard();
    if (a < 0.3) q.lampe = lampe(cran(2, 98, 0.5), cran(-4, 4, 0.5), hasard() > 0.1);
    else if (a < 0.5) q.soleil = true;
    else if (a < 0.95) q.objet = { x:cran(2, 98, 0.5), h:cran(2, 8, 0.5) };
    if (b < 0.25) q.balle = { x:cran(2, 98, 0.5), d:cran(2, 8, 0.5) };
    else if (b < 0.5) q.trou = { x:cran(2, 98, 0.5) };
    else if (b < 0.9) q.lentille = { x:cran(2, 98, 0.5), f:cran(6, 20, 1) };
    if (hasard() < 0.8) q.ecran = { x:cran(2, 98, 0.5) };
    // de temps en temps, la bougie exactement au foyer
    if (k % 25 === 0 && q.objet && q.lentille && q.lentille.x - q.lentille.f >= 2) q.objet.x = q.lentille.x - q.lentille.f;
    const E = banc(q), avant = J(E);
    let s1, s2;
    try { s1 = M.calculer(E); s2 = M.calculer(E); M.carnet(E, s1, null, null); M.diagnostic(null, E, s1, null); }
    catch (err) { erreurs++; if (erreurs < 4) console.log('    erreur sur ' + avant + ' : ' + err.message); continue; }
    if (J(E) !== avant) modifiee++;
    if (J(s1) !== J(s2)) impure++;
    if (CONFIGS.indexOf(s1.config) < 0) inconnue++;
    vues[s1.config] = true;
    for (const r of s1.rayons) {
      if (r.pts.length < 2 || typeof r.pointille !== 'boolean' || ['lumiere', 'rouge', 'vert', 'bleu', 'prolonge'].indexOf(r.ton) < 0) malForme++;
      for (const pt of r.pts) if (!(pt[0] >= -1e-9 && pt[0] <= 104 + 1e-9 && Math.abs(pt[1]) <= 14 + 1e-9)) dehors++;
    }
    if ((s1.ecran === null) !== (E.ecran === null)) malForme++;
    if (/NaN|Infinity/.test(J(s1).replace(/null/g, '')) || J(s1).indexOf('null') >= 0 && /"(x|y|r|h|flou|grand|F|Fp)":null/.test(J(s1))) malForme++;
    if (s1.oeil && s1.ecran && s1.ecran.x > E.lentille.x) malForme++;
    if (s1.ecran && s1.ecran.image && !(s1.config === 'chambre' || s1.config === 'lentille')) malForme++;
  }
  v('aucune erreur sur 3000 bancs au hasard', erreurs, 0);
  v('même entrée, même sortie', impure, 0);
  v('l’entrée n’est jamais modifiée', modifiee, 0);
  v('rayons coupés à 0 ≤ x ≤ 104 et |y| ≤ 14', dehors, 0);
  v('config toujours connue', inconnue, 0);
  v('sorties bien formées (aucun nombre manquant)', malForme, 0);
  v('les onze configurations ont été vues', CONFIGS.filter(c => !vues[c]).join(), '');
}

titre('Poser, retirer, régler : familles et bornes');
{
  let E = M.bancNeuf(null);
  v('banc libre : la lampe arrive en 12, allumée', J(M.poser(E, 'lampe', null)) + ' ' + J(E.lampe), J({ x:12, retire:[] }) + ' ' + J({ x:12, y:0, allumee:true }));
  v('la bougie chasse la lampe', J(M.poser(E, 'objet', null)) + ' ' + E.lampe, J({ x:15, retire:['lampe'] }) + ' null');
  v('la phrase d’élève', M.phraseRetrait(['lampe']), 'Il n’y a qu’une place pour la lumière : la lampe a été retirée.');
  v('rien de retiré : pas de phrase', M.phraseRetrait([]), null);
  v('le Soleil chasse la bougie, il n’a pas de position', J(M.poser(E, 'soleil', null)) + ' ' + E.soleil + ' ' + E.objet, J({ x:null, retire:['objet'] }) + ' true null');
  v('balle en 45, diamètre 4', J(M.poser(E, 'balle', null)) + ' ' + J(E.balle), J({ x:45, retire:[] }) + ' ' + J({ x:45, d:4 }));
  v('la plaque chasse la balle', J(M.poser(E, 'trou', null)), J({ x:50, retire:['balle'] }));
  v('la lentille chasse la plaque, focale 10', J(M.poser(E, 'lentille', null)) + ' ' + J(E.lentille), J({ x:50, retire:['trou'] }) + ' ' + J({ x:50, f:10 }));
  v('écran en 88', J(M.poser(E, 'ecran', null)), J({ x:88, retire:[] }));
  M.deplacer(E, 'ecran', 70);
  v('poser un élément déjà là ne change rien', J(M.poser(E, 'ecran', null)) + ' ' + E.ecran.x, J({ x:70, retire:[] }) + ' 70');
  v('une seule source, un seul milieu', [E.lampe, E.soleil, E.objet].filter(Boolean).length + ' ' + [E.balle, E.trou, E.lentille].filter(Boolean).length, '1 1');
  v('retirer', M.retirer(E, 'soleil') + ' ' + E.soleil + ' ' + M.retirer(E, 'soleil') + ' ' + M.retirer(E, 'lentille') + ' ' + E.lentille, 'true false false true null');
  v('familles', ['lampe', 'soleil', 'objet', 'balle', 'trou', 'lentille', 'ecran'].map(M.familleDe).join(), 'source,source,source,milieu,milieu,milieu,ecran');
  // place d'arrivée prise : la place libre la plus proche
  E = banc({ ecran:{ x:13 } });
  v('place d’arrivée prise (écran en 13) : la lampe se pose à la place libre la plus proche', M.poser(E, 'lampe', null).x, 10);
  // bornes et crans
  E = banc({ lampe:lampe(12), objet:null, balle:{ x:45, d:4 }, ecran:{ x:88 } });
  v('glisser : borné de 2 à 98, au demi-centimètre', [M.deplacer(E, 'balle', -50), M.deplacer(E, 'balle', 500), M.deplacer(E, 'balle', 33.26), M.deplacer(E, 'balle', 33.2)].join(), '2,98,33.5,33');
  v('glisser un élément absent, ou le Soleil : rien', M.deplacer(E, 'trou', 40) + ' ' + M.deplacer(E, 'soleil', 40), 'null null');
  v('balle : de 2 à 8, cran 0,5', [M.regler(E, 'balle', 1), M.regler(E, 'balle', 99), M.regler(E, 'balle', 5.3), M.regler(E, 'balle', 'x')].join(), '2,8,5.5,5.5');
  v('lampe : de −4 à 4, cran 0,5', [M.regler(E, 'lampe', -9), M.regler(E, 'lampe', 9), M.regler(E, 'lampe', 1.2)].join(), '-4,4,1');
  E = banc({ objet:{ x:15, h:4 }, lentille:{ x:50, f:10 } });
  v('bougie : de 2 à 8', [M.regler(E, 'objet', 0), M.regler(E, 'objet', 20), M.regler(E, 'objet', 6.74)].join(), '2,8,6.5');
  v('lentille : de 6 à 20, cran 1', [M.regler(E, 'lentille', 2), M.regler(E, 'lentille', 50), M.regler(E, 'lentille', 9.4)].join(), '6,20,9');
  v('régler ce qui n’a pas de curseur, ou ce qui est absent : rien', M.regler(E, 'ecran', 5) + ' ' + M.regler(E, 'balle', 5), 'null null');
  E = banc({ lampe:lampe(12, 0, false) });
  v('interrupteur', M.basculerLampe(E) + ' ' + M.basculerLampe(E) + ' ' + M.basculerLampe(M.bancNeuf(null)), 'true false null');
}

titre('La règle d’écart au lâcher');
{
  const lacher = (quoi, id, xAvant, x) => { const E = banc(quoi); E[id].x = xAvant; M.deplacer(E, id, x); return M.reposer(E, id, xAvant); };
  const B = { lampe:lampe(12), trou:{ x:5 }, ecran:{ x:88 } };
  v('place libre : il reste où on le lâche', lacher(B, 'trou', 5, 50), 50);
  v('juste à 3 cm d’un voisin : il reste', lacher(B, 'trou', 5, 15), 15);
  v('lâché sur la lampe en venant de la gauche : posé à gauche', lacher(B, 'trou', 5, 13), 9);
  v('lâché sur la lampe en venant de la droite : posé à droite', lacher(B, 'trou', 50, 11), 15);
  v('lâché à 2,5 cm de l’écran en venant de la gauche', lacher(B, 'trou', 50, 90.5), 85);
  // deux voisins serrés : il ressort du côté d'où il venait
  const C = { lampe:lampe(10), trou:{ x:50 }, ecran:{ x:15 } };
  v('entre deux voisins serrés, venu de la droite : à droite des deux', lacher(C, 'trou', 50, 12.5), 18);
  v('entre deux voisins serrés, venu de la gauche : à gauche des deux', lacher(C, 'trou', 3, 12.5), 7);
  // sans place : retour
  const D = { lampe:lampe(4), trou:{ x:60 }, ecran:{ x:7 } };
  v('pas de place du côté d’où il vient : il y a toujours sa place d’avant', lacher(D, 'trou', 60, 5), 10);
  const F = { lampe:lampe(4.5), trou:{ x:60 }, ecran:{ x:88 } };
  v('sans place (côté gauche hors du banc) : retour à la place d’avant', (() => { const E = banc(F); M.deplacer(E, 'trou', 3); return M.reposer(E, 'trou', 2); })(), 2);
  // au hasard : après chaque lâcher, 3 cm au moins entre deux cavaliers
  let graine = 4242, serres = 0, horsBanc = 0, horsCran = 0;
  const hasard = () => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine / 2147483648; };
  const E = banc({ lampe:lampe(12), balle:{ x:45, d:4 }, ecran:{ x:88 } });
  for (let k = 0; k < 2000; k++) {
    const id = ['lampe', 'balle', 'ecran'][Math.floor(hasard() * 3)], avant = E[id].x;
    M.deplacer(E, id, hasard() * 110 - 5);
    const x = M.reposer(E, id, avant);
    const xs = [E.lampe.x, E.balle.x, E.ecran.x];
    if (Math.min(Math.abs(xs[0] - xs[1]), Math.abs(xs[0] - xs[2]), Math.abs(xs[1] - xs[2])) < 3 - 1e-9) serres++;
    if (x < 2 || x > 98) horsBanc++;
    if (Math.abs(x * 2 - Math.round(x * 2)) > 1e-9) horsCran++;
  }
  v('2000 lâchers au hasard : jamais moins de 3 cm entre deux cavaliers', serres, 0);
  v('toujours sur le banc, de 2 à 98', horsBanc, 0);
  v('toujours au demi-centimètre', horsCran, 0);
  // pendant le geste, aucune règle d'écart
  const G = banc(B);
  v('pendant le geste, l’élément passe au-dessus des autres', M.deplacer(G, 'trou', 12), 12);
}

titre('Trois classes, trois parcours');
{
  v('parcours', J([M.missionsDe('5e'), M.missionsDe('4e'), M.missionsDe('3e')]), J([[0, 1, 2, 3], [2, 3, 4, 5], [6, 7, 8, 9, 10, 11]]));
  v('classe inconnue : les douze missions', M.missionsDe('6e').join(), '0,1,2,3,4,5,6,7,8,9,10,11');
  v('missionsDe rend une copie', (() => { M.missionsDe('5e').push(99); return M.missionsDe('5e').length; })(), 4);
  v('rang dans le parcours', [M.rangDans('5e', 0), M.rangDans('4e', 2), M.rangDans('4e', 5), M.rangDans('3e', 6), M.rangDans('3e', 2), M.rangDans('5e', 4)].join(), '0,0,3,0,-1,-1');
  v('parcours fini', [M.parcoursFini([0, 1, 2, 3], '5e'), M.parcoursFini([0, 1, 2], '5e'), M.parcoursFini([0, 1, 2, 3], '4e'),
    M.parcoursFini([5, 4, 3, 2], '4e'), M.parcoursFini([6, 7, 8, 9, 10, 11], '3e'), M.parcoursFini(null, '3e'), M.parcoursFini('non', '5e')].join(),
    'true,false,false,true,true,false,false');
  const ouvertes = (faites, classe, testeur) => M.MISSIONS.map((m, i) => (M.ouverte(i, faites, classe, testeur) ? 1 : 0)).join('');
  v('5e, rien de fait : seule la mission 1', ouvertes([], '5e', false), '100000000000');
  v('5e, deux faites : la troisième s’ouvre', ouvertes([0, 1], '5e', false), '111000000000');
  v('5e, parcours fini : les autres missions s’ouvrent', ouvertes([0, 1, 2, 3], '5e', false), '111111111111');
  v('4e, rien de fait : sa première mission est la 3', ouvertes([], '4e', false), '001000000000');
  v('4e, la 3 et la 4 déjà faites en 5e : la 5 s’ouvre', ouvertes([0, 1, 2, 3], '4e', false), '111110000000');
  v('3e, rien de fait : sa première mission est la 7', ouvertes([], '3e', false), '000000100000');
  v('3e, quatre faites', ouvertes([6, 7, 8, 9], '3e', false), '000000111110');
  v('3e : un élève n’a plus à finir les lentilles… pour ouvrir les lentilles', M.ouverte(6, [], '3e', false), true);
  v('5e : le banc libre ne demande plus les lentilles', M.parcoursFini([0, 1, 2, 3], '5e'), true);
  v('testeur : tout est ouvert, dans les trois classes', ouvertes([], '5e', true) + ouvertes([], '4e', true) + ouvertes([], '3e', true), '1'.repeat(36));
  v('indice hors de la liste : fermé', [M.ouverte(12, [], '5e', true), M.ouverte(-1, [], '5e', true), M.ouverte(1.5, [0, 1], '5e', false)].join(), 'false,false,false');
  v('matériel du banc libre', J([M.outilsLibres('5e'), M.outilsLibres('4e'), M.outilsLibres('3e')]),
    J([['lampe', 'balle', 'trou', 'ecran'], ['lampe', 'objet', 'balle', 'trou', 'ecran'], ['soleil', 'objet', 'lentille', 'ecran']]));
  // le quiz : 2 questions pour les missions 0-1, 3 pour 2-3, 2 pour 4-5, 5 pour 6 à 11
  const niveau = () => [0, 1, 2, 2, 3, 4, 5, 6, 7, 8, 9, 11].map((mi, k) => ({ q:'q' + k, mission:mi }));
  const banque = { souviens:niveau(), comprends:niveau(), pieges:niveau() };
  v('quiz : cinq questions par niveau dans chaque classe',
    ['5e', '4e', '3e'].map(c => ['souviens', 'comprends', 'pieges'].map(nv => M.questionsDe(banque, nv, c).length).join('')).join(), '555,555,555');
  v('quiz : seulement les missions du parcours', M.questionsDe(banque, 'souviens', '4e').map(q => q.mission).join(), '2,2,3,4,5');
  v('quiz : niveau inconnu ou banque absente, liste vide', M.questionsDe(banque, 'rien', '5e').length + M.questionsDe(null, 'souviens', '5e').length, 0);
  v('en-têtes des parcours', J(['5e', '4e', '3e'].map(c => [M.PARCOURS[c].nom, M.PARCOURS[c].sa])), J([['5ᵉ', 'SA 4'], ['4ᵉ', 'SA 5 et SA 6'], ['3ᵉ', 'SA 6']]));
}

titre('Le suivi et le banc libre');
{
  v('suivi neuf', J(M.suiviNeuf()), J({ etape:0, jalon:null, prediction:null, finie:false }));
  const a = M.suiviNeuf(), b = M.suiviNeuf();
  a.etape = 3;
  v('deux suivis ne partagent rien', b.etape, 0);
  const E = banc({ objet:{ x:15, h:4 }, lentille:{ x:45, f:10 }, ecran:{ x:60 } }), s = M.calculer(E);
  v('banc libre : evaluer ne fait rien', J(M.evaluer(null, E, s, M.suiviNeuf())), J({ avance:false, finie:false }));
  v('banc libre : rien n’est caché', J(M.masques(null, null, s)), J({ image:false, apresTrou:false, foyers:false, focale:false }));
  v('banc libre : le carnet lit le banc', texteCarnet(M.carnet(E, s, null, null)),
    'Bougie → lentille : 30 cm | Lentille → écran : 15 cm | Hauteur de la bougie : 4 cm | Distance focale : 10 cm | Image sur l’écran : nette | Hauteur de l’image : 2 cm | Sens de l’image : renversée | L’image, comparée à la bougie : 2 fois plus petite');
  v('copier : profonde et complète', (() => { const c = M.copier(E); c.objet.x = 1; return E.objet.x + ' ' + Object.keys(c).join(); })(), '15 lampe,soleil,objet,balle,trou,lentille,ecran');
  v('« fois » : le nombre écrit', [M.fois(2.98), M.fois(2.94), M.fois(0.5), M.fois(0.513), M.fois(1)].join(), '3,2.9,2,1.9,1');
}

titre('Les trois défauts tranchés à l’intégration');
{
  const glisser = (E, id, x) => { const avant = E[id].x; M.deplacer(E, id, x); return M.reposer(E, id, avant); };
  // 1. Mission 7, étape 3 : le curseur seul donne une petite tache. L'étape attend, et un diagnostic le dit.
  {
    const m = M.MISSIONS[6], E = M.bancNeuf(m), mem = M.suiviNeuf();
    M.poser(E, 'lentille', m);
    v('M7 : la lentille posée valide l’étape 1', M.evaluer(m, E, M.calculer(E), mem).avance, true);
    glisser(E, 'ecran', 41);
    v('M7 : écran en 41, petite tache, étape 2', M.evaluer(m, E, M.calculer(E), mem).avance, true);
    M.regler(E, 'lentille', 12);
    const s1 = M.calculer(E);
    v('M7 : le curseur seul ne valide pas l’étape 3', M.evaluer(m, E, s1, mem).avance, false);
    v('M7 : un diagnostic dit quoi faire', M.diagnostic(m, E, s1, mem), 'La tache est petite. Glisse l’écran pour la retrouver toi-même.');
    glisser(E, 'ecran', 42);
    const s2 = M.calculer(E);
    v('M7 : l’écran a bougé, la mission est gagnée', M.evaluer(m, E, s2, mem).finie, true);
    v('M7 : plus de diagnostic une fois gagnée', M.diagnostic(m, E, s2, mem), null);
  }
  // 2. Mission 5 : la prédiction n'est proposée que si y répondre valide l'étape.
  {
    const m = M.MISSIONS[4], E = M.bancNeuf(m), mem = M.suiviNeuf();
    v('M5 : pas de prédiction avant la plaque', M.predictionPossible(m, E, M.calculer(E), mem), false);
    M.poser(E, 'trou', m);
    v('M5 : la plaque posée à gauche ne valide rien', M.evaluer(m, E, M.calculer(E), mem).avance, false);
    v('M5 : toujours pas de prédiction', M.predictionPossible(m, E, M.calculer(E), mem), false);
    glisser(E, 'trou', 50);
    v('M5 : la plaque entre la bougie et l’écran, étape 1', M.evaluer(m, E, M.calculer(E), mem).avance, true);
    v('M5 : la prédiction est proposée', M.predictionPossible(m, E, M.calculer(E), mem), true);
    glisser(E, 'trou', 30);
    const s1 = M.calculer(E);
    v('M5 : plaque en 30, l’image déborde', s1.ecran.image.deborde, true);
    v('M5 : la prédiction n’est plus proposée', M.predictionPossible(m, E, s1, mem), false);
    v('M5 : le diagnostic dit pourquoi', M.diagnostic(m, E, s1, mem), 'La plaque est trop près de la bougie. Une partie de la lumière passe à côté de l’écran.');
    v('M5 : et l’image reste cachée', M.masques(m, mem, s1).image, true);
    glisser(E, 'trou', 50);
    v('M5 : plaque revenue, prédiction proposée de nouveau', M.predictionPossible(m, E, M.calculer(E), mem), true);
    mem.prediction = 'haut';
    v('M5 : une fois donnée, elle n’est plus proposée', M.predictionPossible(m, E, M.calculer(E), mem), false);
    v('M5 : et elle finit la mission', M.evaluer(m, E, M.calculer(E), mem).finie, true);
    v('les onze autres missions ne proposent jamais de prédiction',
      M.MISSIONS.some((mi, i) => i !== 4 && M.predictionPossible(mi, M.bancNeuf(mi), M.calculer(M.bancNeuf(mi)), M.suiviNeuf())), false);
    v('banc libre : pas de prédiction', M.predictionPossible(null, E, M.calculer(E), null), false);
  }
  // 3. « Tient sur l'écran » : ni l'image nette ni l'image vue ne dépassent.
  {
    const m = M.MISSIONS[11];
    const E = banc({ objet:{ x:32, h:3 }, lentille:{ x:45, f:10 }, ecran:{ x:93.5 } }), s1 = M.calculer(E);
    v('M12 : image nette de 10 cm qui tient, mais vue plus haute que l’écran',
      [s1.ecran.image.nette, s1.image.deborde, s1.ecran.image.deborde].join(), 'true,false,true');
    v('M12 : elle ne gagne pas', M.evaluer(m, E, s1, M.suiviNeuf()).avance, false);
    v('M12 : le diagnostic dit qu’elle déborde', M.diagnostic(m, E, s1, M.suiviNeuf()), 'L’image est assez grande, mais elle déborde de l’écran.');
    v('M12 : le carnet aussi', ligneDe(M.carnet(E, s1, m, M.suiviNeuf()), 'image-h'), 'elle déborde de l’écran');
    E.ecran.x = 88;
    const s2 = M.calculer(E);
    v('M12 : l’écran rapproché, l’image tient', [s2.ecran.image.nette, s2.ecran.image.deborde].join(), 'true,false');
    v('M12 : et elle gagne', M.evaluer(m, E, s2, M.suiviNeuf()).finie, true);
    // balayage : aucun état gagnant ne montre une image qui dépasse l'écran ; les places de la bougie restent
    const balayer = (mi, hauteurs) => {
      const mis = M.MISSIONS[mi], places = [];
      let depasse = 0, gagnants = 0;
      for (const h of hauteurs) {
        let n = 0;
        for (let xo = M.X_MIN; xo < 45 - 1e-9; xo += M.CRAN) {
          let gagne = false;
          for (let xe = 45 + M.CRAN; xe <= M.X_MAX + 1e-9; xe += M.CRAN) {
            const B = banc({ objet:{ x:xo, h }, lentille:{ x:45, f:10 }, ecran:{ x:xe } }), sc = M.calculer(B);
            if (!M.evaluer(mis, B, sc, M.suiviNeuf()).finie) continue;
            gagne = true; gagnants++;
            if (Math.abs(sc.ecran.image.h) > M.DEMI_ECRAN + 1e-9 || Math.abs(sc.image.h) > M.DEMI_ECRAN + 1e-9) depasse++;
          }
          if (gagne) n++;
        }
        places.push(n);
      }
      return { places:places.join(), depasse, gagnants };
    };
    const b12 = balayer(11, [2, 2.5, 3, 3.5, 4]), b9 = balayer(8, [4]);
    v('M12 : places gagnantes de la bougie, de 2 à 4 cm', b12.places, '5,4,3,2,1');
    v('M12 : aucun état gagnant ne dépasse l’écran (sur ' + b12.gagnants + ')', b12.depasse, 0);
    v('M9 : places gagnantes de la bougie', b9.places, '6');
    v('M9 : aucun état gagnant ne dépasse l’écran (sur ' + b9.gagnants + ')', b9.depasse, 0);
  }
}

console.log('\n' + p + ' vérifications passées, ' + e + ' échec(s).');
process.exit(e ? 1 : 0);
