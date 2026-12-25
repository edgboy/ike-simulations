/* Teste le modèle EXTRAIT DE LA SIMULATION, entre ses deux marqueurs.

   Lancer :  node simulations/marmites-noircies/test-modele.js [fichier]
   Sans argument : index.html du même dossier. Avec : le fichier donné
   (pour tester le bloc du modèle avant de le coller dans la page).
   DETAIL=1 écrit aussi chaque contrôle réussi.

   Le point cardinal, pour chacune des huit missions : elle est fausse au départ ;
   elle se gagne par les seuls gestes permis, dans l'ordre et dans le désordre ;
   rien ne se valide tant que quelque chose est tenu ; une seule étape est validée
   par appel de evaluer ; le carnet garde le même nombre de lignes et ne donne pas
   la réponse avant le constat ; une prédiction fausse n'empêche pas de réussir.
   Et pour les témoins : un trait du doigt ne laisse ni trace ni constat. */
const vm = require('vm'), fs = require('fs'), path = require('path');
const fichier = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, 'index.html');
const src = fs.readFileSync(fichier, 'utf8').replace(/\r\n/g, '\n');
const d = src.indexOf('/*__DEBUT MODELE__*/'), f = src.indexOf('/*__FIN MODELE__*/');
if (d < 0 || f < d) { console.log('Marqueurs du modèle introuvables dans ' + fichier); process.exit(1); }
const bloc = src.slice(d, f);
const NOMS_EXPORTES = ['GEO', 'V_MAX', 'ACCEL', 'DUREES', 'SEUILS', 'N_ECH',
  'bruler', 'flammeDe', 'panache', 'fondVisible',
  'etatNeuf', 'etatLibre', 'saisir', 'lacher', 'regler', 'deplacer', 'reposer',
  'allumer', 'verser', 'saupoudrer', 'apporter', 'avancer', 'progres',
  'suiviNeuf', 'evaluer', 'predictionPossible', 'predire', 'retourPrediction',
  'diagnostic', 'carnet', 'MISSIONS'];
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
const titre = t => console.log('\n— ' + t);
const J = x => JSON.stringify(x);
const copie = x => JSON.parse(JSON.stringify(x));
const G = M.GEO, DT = 1 / 60;
const maxDe = t => t.reduce((a, b) => Math.max(a, b), 0);

/* ---------- les gestes, comme la scène les fait ---------- */
function attendre(E, duree, dt) {
  const ev = [], pas = dt || DT;
  for (let t = 0; t < duree - 1e-9; t += pas) M.avancer(E, pas).forEach(k => ev.push(k));
  return ev;
}
const jusqua = (E, nom, max, dt) => { const pas = dt || DT; for (let t = pas; t <= max; t += pas) if (M.avancer(E, pas).indexOf(nom) >= 0) return t; return -1; };
function regle(E, quoi, cran) {
  const ev = M.saisir(E, quoi === 'meche' ? 'molette' : 'bague');
  M.regler(E, quoi, cran).forEach(k => ev.push(k));
  M.lacher(E).forEach(k => ev.push(k));
  return ev;
}
function allume(E) {
  const ev = M.saisir(E, 'allumette');
  M.deplacer(E, G.meche.x + 1, G.meche.y + 1);
  M.allumer(E).forEach(k => ev.push(k));
  M.lacher(E).forEach(k => ev.push(k));
  return ev;
}
function surFeu(E) { M.saisir(E, 'marmite'); M.deplacer(E, 2, 12, 1); return M.lacher(E); }
function surTorchon(E) { M.saisir(E, 'marmite'); M.deplacer(E, -24, 0, -1); return M.lacher(E); }
function regarde(E, duree) { M.saisir(E, 'marmite'); M.deplacer(E, 0, 13, 1); attendre(E, duree === undefined ? 0.8 : duree); return M.lacher(E); }
// le témoin : on le prend (s'il n'est pas tenu), on l'amène au point, on attend ; on ne lâche pas
function arret(E, x, y, duree) {
  if (E.tenu !== 'outil') M.saisir(E, 'outil');
  M.deplacer(E, x, y, 1);
  return attendre(E, duree);
}
// un trait : le témoin traverse le panache à la vitesse donnée, sans s'arrêter, puis il est lâché loin
function trait(E, y, vit, saccade) {
  const ev = [];
  M.saisir(E, 'outil');
  let x = 24, n = 0;
  M.deplacer(E, x, y, 1);
  while (x > -6) {
    x -= vit * DT; n++;
    if (!saccade || n % 2 === 0) M.deplacer(E, x, y, 1);
    M.avancer(E, DT).forEach(k => ev.push(k));
  }
  while (x < 24) { x += vit * DT; M.deplacer(E, x, y, 1); M.avancer(E, DT).forEach(k => ev.push(k)); }
  M.lacher(E).forEach(k => ev.push(k));
  attendre(E, 1).forEach(k => ev.push(k));
  return ev;
}

/* ---------- une partie jouée par les seuls gestes permis ---------- */
function partie(i) {
  const P = { i, m:M.MISSIONS[i], E:M.etatNeuf(i), mem:M.suiviNeuf(), appels:0, avances:0, sauts:0, tenu:0, carnets:[], avant:[], ev:[], diags:[] };
  P.noter = () => P.carnets.push(M.carnet(i, P.E, P.mem));
  P.eval = () => {
    const E0 = copie(P.E), mem0 = copie(P.mem);
    const avant = P.mem.etape, r = M.evaluer(i, P.E, P.mem);
    P.appels++;
    if (r.avance) { P.avances++; P.avant.push({ E:E0, mem:mem0 }); }
    if (P.mem.etape - avant !== (r.avance ? 1 : 0)) P.sauts++;
    P.noter();
    return r;
  };
  // evaluer pendant qu'on tient : ne doit rien donner
  P.pendant = () => { const r = M.evaluer(i, P.E, P.mem); if (r.avance) P.tenu++; P.noter(); };
  P.recu = ev => { ev.forEach(k => P.ev.push(k)); return ev; };
  P.predire = cle => { const ok = M.predire(i, P.mem, cle); P.eval(); return ok; };
  P.regle = (quoi, cran) => {
    const ev = P.recu(M.saisir(P.E, quoi === 'meche' ? 'molette' : 'bague'));
    P.recu(M.regler(P.E, quoi, cran)).forEach(k => ev.push(k));
    P.attendreTenu(0.3); P.pendant();
    P.recu(M.lacher(P.E)); P.eval();
    return ev;
  };
  P.allume = () => { M.saisir(P.E, 'allumette'); M.deplacer(P.E, 1, 2); const ev = P.recu(M.allumer(P.E)); P.pendant(); P.recu(M.lacher(P.E)); P.eval(); return ev; };
  P.surFeu = () => { M.saisir(P.E, 'marmite'); M.deplacer(P.E, 2, 12, 1); P.pendant(); const ev = P.recu(M.lacher(P.E)); P.eval(); return ev; };
  P.surTorchon = () => { M.saisir(P.E, 'marmite'); M.deplacer(P.E, -24, 0, -1); P.pendant(); const ev = P.recu(M.lacher(P.E)); P.eval(); return ev; };
  P.regarde = duree => { M.saisir(P.E, 'marmite'); M.deplacer(P.E, 0, 13, 1); P.attendreTenu(duree === undefined ? 0.8 : duree); P.pendant(); const ev = P.recu(M.lacher(P.E)); P.eval(); return ev; };
  P.attendreTenu = duree => { for (let t = 0; t < duree - 1e-9; t += DT) P.recu(M.avancer(P.E, DT)); };
  // le témoin : tenu au point, puis lâché sur place (lache) ou reposé sur son support (repose)
  P.temoin = (x, y, duree, fin) => {
    if (P.E.tenu !== 'outil') P.recu(M.saisir(P.E, 'outil'));
    M.deplacer(P.E, x, y, 1);
    P.attendreTenu(duree); P.pendant();
    const ev = P.recu(fin === 'repose' ? M.reposer(P.E) : M.lacher(P.E));
    P.eval();
    return ev;
  };
  P.repose = () => { const ev = P.recu(M.reposer(P.E)); P.eval(); return ev; };
  P.touche = (quoi, cle) => { const ev = P.recu(M[quoi](P.E, cle)); P.eval(); return ev; };
  // le temps passe sans qu'on touche à rien : la scène évalue quand un événement arrive
  P.attendre = duree => {
    for (let t = 0; t < duree - 1e-9; t += DT) {
      const ev = P.recu(M.avancer(P.E, DT));
      if (ev.length) P.eval();
    }
    P.eval();
  };
  P.diag = () => { const t = M.diagnostic(i, P.E, P.mem); P.diags.push(t); return t; };
  P.noter();
  return P;
}
const JUSTES = ['eteint', 'hautePeu', 'bleue', 'non', 'oui', 'buee', 'plus', 'etale'];
const FAUSSES = ['bien', 'hauteBeaucoup', 'jaune', 'peu', 'claire', 'rien', 'moins', 'eteint'];
// la solution de chaque mission, dans l'ordre des étapes
const SOLUTIONS = [
  (P, pred) => { P.predire(pred); P.allume(); P.attendre(1.5); P.regle('air', 5); P.allume(); P.attendre(2); },
  (P, pred) => { P.predire(pred); P.allume(); P.regle('meche', 9); P.regle('air', 3); P.attendre(1.2); P.surFeu(); P.attendre(5); P.regarde(); },
  (P, pred) => { P.predire(pred); P.allume(); P.regle('air', 8); P.attendre(1.2); P.surFeu(); P.attendre(4.2); P.regarde(); },
  (P, pred) => { P.allume(); P.temoin(0, 8, 2.5, 'lache'); P.predire(pred); P.repose(); P.regle('air', 8); P.temoin(0, 5, 2.8, 'lache'); },
  (P, pred) => { P.touche('verser'); P.attendre(1.6); P.allume(); P.temoin(0, 5, 3, 'repose'); P.touche('verser'); P.attendre(1.6);
    P.predire(pred); P.regle('meche', 9); P.regle('air', 3); P.temoin(0, 8, 3, 'repose'); P.touche('verser'); P.attendre(1.6); },
  (P, pred) => { P.predire(pred); P.touche('saupoudrer'); P.attendre(1.6); P.allume(); P.temoin(0, 5, 3, 'repose'); P.touche('saupoudrer'); P.attendre(1.6); },
  (P, pred) => { P.allume(); P.surFeu(); P.attendre(14.5); P.predire(pred); P.surTorchon(); P.regle('air', 10); P.surFeu(); P.attendre(7.5); },
  (P, pred) => { P.predire(pred); P.touche('apporter', 'eau'); P.attendre(2.5); P.touche('apporter', 'sable'); P.attendre(2.3); },
];

/* ====================================================================== */
titre('La géométrie et les constantes');
{
  v('V_MAX', M.V_MAX, 8); v('ACCEL : une seconde vaut deux minutes', M.ACCEL, 120); v('N_ECH', M.N_ECH, 15);
  v('les trois cadres', Object.keys(G.cadres).join(), 'cuisine,flamme,lanterne');
  const C = G.cadres.cuisine, F = G.cadres.flamme, L = G.cadres.lanterne;
  v('la molette et la bague sont dans les deux cadres du réchaud', [G.molette, G.bague].every(q => [C, F].every(c => q.x > c.x0 && q.x < c.x1 && q.y > c.y0 && q.y < c.y1)), true);
  v('la marmite au repos tient dans le cadre « cuisine » (son corps)', G.marmite.repos.x - G.marmite.demi >= C.x0 && G.marmite.repos.y + G.marmite.haut <= C.y1 && G.marmite.repos.y >= C.y0, true);
  v('… son anse gauche dépasse le cadre de 0,5 u (signalé)', G.marmite.repos.x - G.marmite.anse - C.x0, -0.5);
  v('la marmite sur le feu tient dans le cadre « cuisine »', G.supports.y + G.marmite.haut <= C.y1 && G.marmite.demi <= C.x1, true);
  v('la marmite au repos ne touche pas le réchaud', G.marmite.repos.x + G.marmite.demi < -G.rechaud.demi, true);
  v('la boîte est dans le cadre « cuisine » et dans le cadre « flamme »', G.boite.x < C.x1 && G.boite.x < F.x1, true);
  v('le support du témoin, le flacon et le pot sont dans le cadre « flamme »', [G.repos, G.flacon, G.pot, G.potLibre].every(q => q.x > F.x0 && q.x < F.x1 && q.y > F.y0 && q.y < F.y1), true);
  v('les quatre moyens sont dans le cadre « lanterne »', Object.keys(G.moyens).every(k => G.moyens[k].x > L.x0 && G.moyens[k].x < L.x1 && G.moyens[k].y > L.y0 && G.moyens[k].y < L.y1), true);
  v('les quatre moyens', Object.keys(G.moyens).join(), 'eau,sable,feuilles,extincteur');
  // le témoin au repos n'est jamais dans le panache ; tenu dans le cadre, il atteint toujours le panache
  let auRepos = 0, sansPlace = 0, verreDehors = 0;
  for (let me = 1; me <= 10; me++) for (let a = 1; a <= 10; a++) for (const outil of ['soucoupe', 'verre']) {
    const E = M.etatLibre('rechaud', outil); E.meche = me; E.air = a; M.allumer(E); attendre(E, 0.5);
    if (M.panache(E, E.x, E.y)) auRepos++;
    M.saisir(E, 'outil');
    let trouve = false;
    for (let y = 30; y >= -20; y -= 0.5) {
      M.deplacer(E, 0, y, 1);
      if (outil === 'verre' && (E.y + G.verre.haut > F.y1 || E.y < 1)) verreDehors++;
      if (M.panache(E, E.x, E.y)) trouve = true;
    }
    if (!trouve) sansPlace++;
  }
  v('le témoin au repos n’est dans le panache d’aucune des 100 flammes', auRepos, 0);
  v('le témoin tenu, borné au cadre, atteint le panache des 100 flammes', sansPlace, 0);
  v('le verre tenu tient dans le cadre « flamme » et bute sur le brûleur', verreDehors, 0);
  let E = M.etatLibre('rechaud', 'soucoupe'); M.saisir(E, 'outil'); M.deplacer(E, 100, 100, 1);
  v('la soucoupe ne sort pas du cadre (haut, droite)', E.x + G.soucoupe.demi <= F.x1 && E.y <= F.y1, true);
  M.deplacer(E, -100, -100, 1);
  v('… ni en bas à gauche', E.x - G.soucoupe.demi >= F.x0 && E.y >= F.y0, true);
  E = M.etatNeuf(1); M.saisir(E, 'marmite'); M.deplacer(E, 100, 100, 1);
  v('la marmite tenue ne sort pas du cadre', E.marmite.x + G.marmite.demi <= C.x1 && E.marmite.y + G.marmite.haut <= C.y1, true);
  M.deplacer(E, 0, -50, 1);
  v('… et elle ne descend pas sous les supports au-dessus du réchaud', E.marmite.y, G.supports.y);
}

/* ====================================================================== */
titre('Les 121 réglages');
{
  let ecarts = 0, bleues = 0, jaunes = 0, fumeuses = 0, eteints = 0, pEcart = 0, hEcart = 0;
  for (let me = 0; me <= 10; me++) for (let a = 0; a <= 10; a++) {
    const B = M.bruler(me, a);
    if (me === 0 || a === 0) {
      eteints++;
      if (!B.eteint || B.raison !== (me === 0 ? 'meche' : 'air') || B.puissance !== 0 || B.fume) ecarts++;
      continue;
    }
    const exces = Math.max(0, me / a - 1), sorte = me <= a ? 'bleue' : (2 * me < 3 * a ? 'jaune' : 'fumeuse');
    if (sorte === 'bleue') bleues++; else if (sorte === 'jaune') jaunes++; else fumeuses++;
    if (B.eteint || B.sorte !== sorte || B.fume !== (me > a) || Math.abs(B.exces - exces) > 1e-12) ecarts++;
    const rendement = 0.52 - 0.26 * Math.min(1, exces / 1.5);
    pEcart = Math.max(pEcart, Math.abs(B.puissance - 1800 * me / 10 * rendement));
    if (sorte === 'bleue') hEcart = Math.max(hEcart, Math.abs(B.hauteur - (2 + 0.3 * me)));
    if (B.hauteur > 10 + 1e-9 || M.bruler(me, a, true).hauteur > 7 + 1e-9 || B.hauteur < 2) ecarts++;
    if (sorte !== 'bleue' && !(B.hauteur > 2 + 0.3 * me)) ecarts++;
  }
  v('classe, fumée, excès : aucun écart sur 121 réglages', ecarts, 0);
  v('21 réglages éteints, 55 flammes bleues, 45 qui fument', [eteints, bleues, jaunes + fumeuses].join(), '21,55,45');
  v('… dont des flammes jaunes et des flammes fumeuses', jaunes > 5 && fumeuses > 5, true);
  proche('puissance = 1800 × mèche / 10 × rendement (écart)', pEcart, 0, 1e-9);
  proche('flamme bleue : hauteur 2 + 0,3 × mèche (écart)', hEcart, 0, 1e-9);
  v('le plus petit excès (mèche 10, air 9) fume déjà', M.bruler(10, 9).fume && M.bruler(10, 9).sorte === 'jaune', true);
  proche('rendement de la flamme bleue', M.bruler(8, 10).rendement, 0.52, 1e-12);
  proche('rendement le plus bas', M.bruler(10, 1).rendement, 0.26, 1e-12);
  v('la flamme bleue chauffe mieux que celle qui fume, à mèche égale', M.bruler(8, 8).puissance > M.bruler(8, 7).puissance, true);
}

/* ====================================================================== */
titre('Allumer, étouffer, éteindre');
{
  let E = M.etatNeuf(0); E.meche = 0;
  v('sans mèche : refusé', J(allume(E).filter(k => k !== 'saisi' && k !== 'lache')), J(['rienABruler']));
  v('… pas de flamme', E.flamme, false);
  E = M.etatNeuf(0);
  v('sans air : la flamme s’allume', J(allume(E).filter(k => k !== 'saisi' && k !== 'lache')) + E.flamme, J(['allume']) + 'true');
  v('… elle fume pendant qu’elle s’étouffe', M.flammeDe(E).fume && M.flammeDe(E).etouffe, true);
  proche('… et s’étouffe en 1,2 s', jusqua(E, 'etouffee', 5), 1.2, 0.02);
  v('… constat « etouffee », plus de flamme, pas de constat « allumee »', J([E.constats.etouffee, E.flamme, E.constats.allumee]), J([true, false, null]));
  v('allumer deux fois ne fait rien', (() => { const X = M.etatNeuf(1); M.allumer(X); return M.allumer(X).length; })(), 0);
  E = M.etatNeuf(1); allume(E);
  proche('avec de l’air : constat « allumee » après 1,5 s', jusqua(E, 'allumee', 5), 1.5, 0.02);
  regle(E, 'air', 0);
  v('fermer l’air étouffe : constat', attendre(E, 1.3).indexOf('etouffee') >= 0 && !E.flamme, true);
  v('… et « allumee » est effacé : il ne compte qu’après « etouffee »', E.constats.allumee, null);
  E = M.etatNeuf(1); allume(E); attendre(E, 1);
  v('rentrer la mèche éteint tout de suite', J(regle(E, 'meche', 0)) + E.flamme, J(['saisi', 'regle', 'eteinte', 'lache']) + 'false');
  // les constats de la flamme : 1 s, et pas pendant qu'on tient un réglage
  E = M.etatNeuf(2); allume(E);
  proche('« fume » après 1 s de flamme stable', jusqua(E, 'fume', 5), 1, 0.05);
  E = M.etatNeuf(2); allume(E); M.saisir(E, 'bague');
  v('pas de constat tant que la bague est tenue', attendre(E, 3).filter(k => k === 'fume' || k === 'bleue').length, 0);
  M.regler(E, 'air', 9);
  v('… la flamme change pendant le geste', M.flammeDe(E).sorte, 'bleue');
  attendre(E, 2); M.lacher(E);
  proche('… « bleue » 1 s après le lâcher', jusqua(E, 'bleue', 5), 1, 0.05);
  M.saisir(E, 'bague'); attendre(E, 0.5); M.lacher(E);
  v('la bague touchée sans changer de flamme : pas de deuxième annonce', attendre(E, 3).filter(k => k === 'bleue' || k === 'fume').length, 0);
  regle(E, 'air', 2);
  v('… la flamme change : une annonce', attendre(E, 3).filter(k => k === 'bleue' || k === 'fume').join(), 'fume');
  v('flammeDe : flamme éteinte', M.flammeDe(M.etatNeuf(1)).eteint, true);
  v('le panache : dans le haut de la flamme et 6 u au-dessus, sans vide',
    (() => { const X = M.etatNeuf(3); M.allumer(X); attendre(X, 1); const h = M.flammeDe(X).hauteur; let n = 0; for (let y = 0.5 * h; y <= h + 6; y += 0.1) if (!M.panache(X, 0, y)) n++;
      return n === 0 && !M.panache(X, 0, 0.5 * h - 0.2) && !M.panache(X, 0, h + 6.2) && !M.panache(X, 5.2, h) && M.panache(X, 5, h); })(), true);
}

/* ====================================================================== */
titre('La marmite');
{
  let E = M.etatNeuf(1);
  v('au départ : propre, froide, sur son torchon', J([E.marmite.pose, E.marmite.noir, E.marmite.T, E.marmite.x, E.marmite.y]), J(['repos', 0, 25, -24, -11]));
  attendre(E, 3);
  v('rien au repos : ni noir, ni chaleur sans flamme', E.marmite.noir + E.marmite.T, 25);
  E.meche = 6; E.air = 2; allume(E); attendre(E, 6);
  v('sans marmite sur le feu, rien ne chauffe et rien ne se dépose', J([E.marmite.noir, E.marmite.T, E.marmite.minutes]), J([0, 25, 0]));
  v('lâchée près du réchaud, elle se pose sur le feu', J(surFeu(E)) + J([E.marmite.pose, E.marmite.x, E.marmite.y]), J(['lache', 'surFeu']) + J(['feu', 0, 7]));
  v('sous la marmite, la flamme ne dépasse pas 7 u', M.flammeDe(E).hauteur <= 7, true);
  attendre(E, 2);
  proche('exces ≥ 1 : le fond est à moitié noir en 2 s', E.marmite.noir, 0.5, 0.02);
  attendre(E, 2.1);
  v('… tout noir en 4 s', E.marmite.noir, 1);
  M.saisir(E, 'marmite'); M.deplacer(E, 0, 9, 1);
  v('soulevée de 2 u : le fond ne se voit pas', M.fondVisible(E), false);
  M.deplacer(E, 0, 10.5, 1);
  v('soulevée de plus de 3 u : elle montre son fond', M.fondVisible(E), true);
  M.deplacer(E, -9.5, 8, 1);
  v('écartée de plus de 9 u : elle montre son fond', M.fondVisible(E), true);
  attendre(E, 0.3);
  M.deplacer(E, 0, 12, 1);
  v('un regard de 0,3 s ne fait pas un constat', J(M.lacher(E)), J(['lache', 'surFeu']));
  v('… elle a gardé son noir', E.marmite.noir, 1);
  v('un regard de 0,8 s : constat « fondNoir »', regarde(E).indexOf('fondNoir') >= 0 && E.constats.fondNoir, true);
  v('reposée sur son torchon', J(surTorchon(E)), J(['lache', 'surTorchon']));
  v('… elle est propre et froide, son eau est changée', J([E.marmite.pose, E.marmite.noir, E.marmite.T, E.marmite.minutes, E.marmite.bout, E.marmite.feu, E.marmite.x, E.marmite.y]), J(['repos', 0, 25, 0, false, 0, -24, -11]));
  // portée du torchon au feu, fond visible en chemin : ce n'est pas un regard
  { const X = M.etatNeuf(1); X.meche = 9; X.air = 3; allume(X); attendre(X, 2); M.saisir(X, 'marmite'); M.deplacer(X, -20, 10, 1); attendre(X, 1.5); M.deplacer(X, 0, 12, 1);
    v('portée du torchon au feu : ni constat ni reproche', J(M.lacher(X)) + J([X.marmite.dernier, M.diagnostic(1, X, { etape:2, prediction:'hautePeu', finie:false })]), J(['lache', 'surFeu']) + J([null, null])); }
  // le plus petit excès : 10 s
  E = M.etatNeuf(1); E.meche = 10; E.air = 9; allume(E); surFeu(E); attendre(E, 5);
  proche('le plus petit excès : le fond est à moitié noir en 5 s', E.marmite.noir, 0.5, 0.02);
  // la flamme bleue ne dépose rien
  E = M.etatNeuf(2); E.air = 8; allume(E); surFeu(E); attendre(E, 3);
  v('flamme bleue : rien ne se dépose', E.marmite.noir, 0);
  v('… regardée avant 4 s : pas de constat', regarde(E).indexOf('fondPropre'), -1);
  attendre(E, 1.2);
  v('… après 4 s sur la flamme bleue : « fondPropre »', regarde(E).indexOf('fondPropre') >= 0, true);
  v('progres : l’eau qui chauffe', (() => { const k = M.progres(E); return k > 0 && k < 1; })(), true);
}

/* ====================================================================== */
titre('Les temps de la mission 7');
{
  // calculés ici : 75 °C à gagner, 2 kg d'eau, 4185 J/kg/°C, une seconde vaut 120 s
  const temps = (me, a) => { const ex = Math.max(0, me / a - 1), r = 0.52 - 0.26 * Math.min(1, ex / 1.5); return 75 * 2 * 4185 / (1800 * me / 10 * r * 120); };
  proche('mèche 8, flamme bleue : 7 s de jeu', temps(8, 10), 7, 0.05);
  proche('mèche 8, air 3 : 14 s de jeu', temps(8, 3), 14, 0.05);
  v('soit 14 et 28 minutes, arrondies', Math.round(temps(8, 10) * 2) + ' ' + Math.round(temps(8, 3) * 2), '14 28');
  for (const dt of [1 / 60, 1 / 30, 0.1, 0.037]) {
    const E = M.etatNeuf(6); allume(E); surFeu(E);
    const t = jusqua(E, 'tempsFume', 30, dt);
    v('pas de ' + dt.toFixed(3) + ' s : 28 minutes au constat (après ' + t.toFixed(2) + ' s)', E.constats.tempsFume, 28);
    v('… l’eau bout, les minutes ne bougent plus', (() => { const m0 = E.marmite.minutes; attendre(E, 2, dt); return E.marmite.bout && E.marmite.T === 100 && E.marmite.minutes === m0; })(), true);
    E.verrou = 'meche'; surTorchon(E); regle(E, 'air', 10); surFeu(E);
    jusqua(E, 'tempsBleue', 30, dt);
    v('… puis 14 minutes avec l’air en grand', E.constats.tempsBleue, 14);
    v('… écrites comme au carnet', M.carnet(6, E, M.suiviNeuf()).map(l => l.valeur).join(' | '), '? | 28 min | 14 min');
  }
  // les réglages d'air qui gagnent la dernière étape : ni aucun, ni presque tous
  let gagnent = 0;
  for (let a = 0; a <= 10; a++) {
    const E = M.etatNeuf(6, { etape:2, prediction:'plus', finie:false });
    allume(E); regle(E, 'air', a); if (!E.flamme) allume(E); surFeu(E); attendre(E, 40);
    if (E.constats.tempsBleue !== null) gagnent++;
  }
  v('3 réglages d’air sur 11 donnent le temps de la flamme bleue', gagnent, 3);
  // le réglage changé pendant la cuisson
  const E = M.etatLibre('rechaud', 'marmite'); E.meche = 8; E.air = 3; allume(E); surFeu(E); attendre(E, 3);
  regle(E, 'air', 10);
  const ev = attendre(E, 20);
  v('réglage changé en cours de cuisson : essai annulé, aucun temps', J([ev.indexOf('essaiAnnule') >= 0, ev.indexOf('bout') >= 0, E.constats.tempsFume, E.constats.tempsBleue, E.marmite.essai]), J([true, true, null, null, 'mele']));
}

/* ====================================================================== */
titre('La mèche verrouillée');
{
  const E = M.etatNeuf(6), mem = M.suiviNeuf();
  v('au départ tout est verrouillé', E.verrou, 'tout');
  v('la mèche : refusée', J(regle(E, 'meche', 3)) + E.meche, J(['saisi', 'verrou', 'lache']) + '8');
  v('… le diagnostic le dit', M.diagnostic(6, E, mem), 'Pour ce premier essai, rien ne se règle.');
  v('l’air : refusé', J(regle(E, 'air', 9)) + E.air, J(['saisi', 'verrou', 'lache']) + '3');
  allume(E); surFeu(E); attendre(E, 14.5);
  v('premier essai : étape validée', J(M.evaluer(6, E, mem)), J({ avance:true, finie:false }));
  v('avant la prédiction, tout reste verrouillé', J(regle(E, 'air', 9)) + E.verrou, J(['saisi', 'verrou', 'lache']) + 'tout');
  M.predire(6, mem, 'aussi'); M.evaluer(6, E, mem);
  v('après la prédiction, la mèche seule reste verrouillée', E.verrou, 'meche');
  v('… la mèche : refusée', J(regle(E, 'meche', 2)) + E.meche, J(['saisi', 'verrou', 'lache']) + '8');
  v('… le diagnostic le dit', M.diagnostic(6, E, mem), 'Dans cette mission, la mèche ne bouge pas.');
  v('… l’air : accepté', J(regle(E, 'air', 9)) + E.air, J(['saisi', 'regle', 'lache']) + '9');
  v('« Recommencer » après la prédiction : etatNeuf(6, mem) garde la mèche seule verrouillée', M.etatNeuf(6, mem).verrou, 'meche');
  v('les autres missions n’ont pas de verrou', [0, 1, 2, 3, 4, 5, 7].map(i => M.etatNeuf(i).verrou).join(), ',,,,,,');
}

/* ====================================================================== */
titre('Les témoins : rien au repos, rien si ça va vite');
{
  const vide = E => maxDe(E.soucoupe.noir) === 0 && E.verre.gaz === 0 && E.verre.buee === 0 && E.verre.noir === 0;
  const sansConstat = E => Object.keys(E.constats).filter(k => E.constats[k] !== null && ['fume', 'bleue', 'allumee'].indexOf(k) < 0).join();
  for (const outil of ['soucoupe', 'verre']) for (const reglage of [[6, 2], [5, 8]]) {
    const nom = outil + ', flamme ' + (reglage[0] > reglage[1] ? 'qui fume' : 'bleue') + ' : ';
    let E = M.etatLibre('rechaud', outil); E.meche = reglage[0]; E.air = reglage[1]; allume(E);
    attendre(E, 6);
    v(nom + 'rien au repos, en 6 s', vide(E) && sansConstat(E) === '', true);
    const y = reglage[0] > reglage[1] ? 8 : 5;
    for (const vit of [30, 60, 12]) {
      E = M.etatLibre('rechaud', outil); E.meche = reglage[0]; E.air = reglage[1]; allume(E); attendre(E, 2);
      const ev = trait(E, y, vit);
      v(nom + 'un trait à ' + vit + ' u/s ne laisse ni trace ni constat', J([vide(E), sansConstat(E), ev.filter(k => k !== 'saisi' && k !== 'lache').join()]), J([true, '', '']));
    }
    E = M.etatLibre('rechaud', outil); E.meche = reglage[0]; E.air = reglage[1]; allume(E); attendre(E, 1.2);
    trait(E, y, 30, true);
    v(nom + 'un trait à 30 u/s lu une image sur deux : rien non plus', vide(E) && sansConstat(E) === '', true);
    // dix traits de suite : rien ne s'accumule
    E = M.etatLibre('rechaud', outil); E.meche = reglage[0]; E.air = reglage[1]; allume(E); attendre(E, 1.2);
    for (let k = 0; k < 10; k++) { M.saisir(E, 'outil'); for (let x = 24; x > -7; x -= 30 * DT) { M.deplacer(E, x, y, 1); M.avancer(E, DT); } for (let x = -7; x < 24; x += 30 * DT) { M.deplacer(E, x, y, 1); M.avancer(E, DT); } }
    v(nom + 'dix allers-retours à 30 u/s sans lâcher : rien', vide(E) && sansConstat(E) === '', true);
  }
  // un passage lent, lui, laisse une trace : c'est bien la vitesse qui décide
  { const X = M.etatLibre('rechaud', 'soucoupe'); X.meche = 6; X.air = 2; allume(X); attendre(X, 2); trait(X, 8, 3);
    v('soucoupe : un passage lent (3 u/s) laisse une trace', maxDe(X.soucoupe.noir) > 0.5, true);
    const Y = M.etatLibre('rechaud', 'verre'); Y.meche = 6; Y.air = 2; allume(Y); attendre(Y, 2); trait(Y, 8, 3);
    v('verre : un passage lent (3 u/s) prend du gaz et de la buée', Y.verre.gaz > 0.5 && Y.verre.buee > 0.5, true); }
  // à l'arrêt, la flamme agit
  let E = M.etatLibre('rechaud', 'soucoupe'); E.meche = 6; E.air = 2; allume(E); attendre(E, 1.2);
  M.saisir(E, 'outil'); M.deplacer(E, 0, 8, 1);
  proche('soucoupe à l’arrêt, exces ≥ 1 : « soucoupeNoire » en 0,8 × 2 s', jusqua(E, 'soucoupeNoire', 6), 1.6, 0.05);
  v('progres : l’anneau est plein', M.progres(E), 1);
  attendre(E, 1);
  v('… le noir est là où la soucoupe couvre le panache (11 échantillons sur 15)', E.soucoupe.noir.filter(n => n === 1).length + ' ' + E.soucoupe.noir.filter(n => n === 0).length, '11 4');
  M.deplacer(E, 20, 8, 1); attendre(E, 2);
  v('hors du panache, rien de plus', E.soucoupe.noir.filter(n => n === 0).length, 4);
  M.reposer(E);
  v('la soucoupe reposée est neuve', maxDe(E.soucoupe.noir) + ' ' + E.pose + ' ' + E.tenu, '0 repos null');
  E = M.etatLibre('rechaud', 'soucoupe'); E.meche = 10; E.air = 9; allume(E); attendre(E, 1.2);
  M.saisir(E, 'outil'); M.deplacer(E, 0, 6, 1);
  proche('le plus petit excès : « soucoupeNoire » en 0,8 × 5 s', jusqua(E, 'soucoupeNoire', 9), 4, 0.05);
  E = M.etatLibre('rechaud', 'soucoupe'); E.meche = 5; E.air = 8; allume(E); attendre(E, 1.2);
  M.saisir(E, 'outil'); M.deplacer(E, 0, 5, 1);
  proche('flamme bleue : « soucoupePropre » après 2,5 s de suite', jusqua(E, 'soucoupePropre', 6), 2.5, 0.05);
  v('… elle est restée blanche', maxDe(E.soucoupe.noir), 0);
  // 2 s, un écart, 2 s : le séjour repart de zéro
  E = M.etatLibre('rechaud', 'soucoupe'); E.meche = 5; E.air = 8; allume(E); attendre(E, 1.2);
  arret(E, 0, 5, 2); arret(E, 20, 5, 0.5); const ev2 = arret(E, 0, 5, 2);
  v('2 s, un écart, 2 s : pas de constat (le séjour repart de zéro)', ev2.indexOf('soucoupePropre') + ' ' + E.constats.soucoupePropre, '-1 null');
  // glisser et lâcher dans le panache finit comme tenir puis lâcher
  const finir = glisse => {
    const X = M.etatLibre('rechaud', 'soucoupe'); X.meche = 6; X.air = 2; allume(X); attendre(X, 1.2);
    M.saisir(X, 'outil');
    if (glisse) { for (let x = 24; x > 0; x -= 30 * DT) { M.deplacer(X, x, 8, 1); M.avancer(X, DT); } M.deplacer(X, 0, 8, 1); M.lacher(X); attendre(X, 4); }
    else { M.deplacer(X, 0, 8, 1); attendre(X, 2.5); M.lacher(X); attendre(X, 4); }
    return J([X.soucoupe.noir, X.constats.soucoupeNoire, X.pose, X.x, X.y]);
  };
  v('« glisser et lâcher dans le panache » finit comme « tenir puis lâcher »', finir(true), finir(false));
  v('… et la soucoupe a noirci', /true/.test(finir(true)), true);
}

/* ====================================================================== */
titre('Le verre, l’eau de chaux, la poudre');
{
  let E = M.etatNeuf(4);
  v('au repos le verre est à l’endroit', E.verre.retourne, false);
  v('verser dans le verre qui n’a pas vu de flamme', J(M.verser(E)), J(['verse']));
  proche('… 1,5 s plus tard : « temoinClair »', jusqua(E, 'temoinClair', 4), 1.5, 0.02);
  v('… elle reste claire', E.verre.liquide.trouble, 0);
  v('verser une deuxième fois : refusé', J(M.verser(E)), J(['dejaServi']));
  v('… le diagnostic', M.diagnostic(4, E, M.suiviNeuf()), 'Reprends le verre : il sera vidé et essuyé.');
  allume(E); attendre(E, 1.2);
  M.saisir(E, 'outil');
  v('pris sur son support, il est vidé, essuyé, retourné', J([E.verre.liquide, E.verre.retourne, E.verre.gaz, E.tenu]), J([null, true, 0, 'outil']));
  v('on ne verse pas dans un verre tenu', J(M.verser(E)), '[]');
  M.deplacer(E, 0, 5, 1); attendre(E, 2.5);
  proche('plein de gaz en 2,5 s', E.verre.gaz, 1, 0.01);
  v('… plein de buée (2 s), flamme bleue, pas de noir', J([E.verre.buee, E.verre.sorte, E.verre.noir]), J([1, 'bleue', 0]));
  v('reposé : « gazPris », il garde tout et se remet à l’endroit', J(M.reposer(E)) + J([E.verre.gaz > 0.99, E.verre.retourne, E.pose, E.tenu]), J(['repose', 'gazPris', 'buee']) + J([true, false, 'repos', null]));
  M.verser(E);
  proche('l’eau de chaux devient blanche en 1,5 s : « troubleBleue »', jusqua(E, 'troubleBleue', 4), 1.5, 0.02);
  v('… blanche', E.verre.liquide.trouble, 1);
  // le verre reposé trop tôt
  M.saisir(E, 'outil'); M.deplacer(E, 0, 5, 1); attendre(E, 1); 
  v('reposé après 1 s : pas de « gazPris »', J(M.reposer(E)), J(['repose']));
  M.verser(E);
  v('… l’eau de chaux reste claire, sans constat', J(attendre(E, 2)) + E.verre.liquide.trouble, J(['resteClaire']) + '0');
  v('… le diagnostic', M.diagnostic(4, E, { etape:1, prediction:null, finie:false }), 'Le verre n’a presque rien pris. Tiens-le plus longtemps.');
  // la flamme qui fume : gaz, buée, noir
  E = M.etatNeuf(4); E.meche = 9; E.air = 3; allume(E); attendre(E, 1.2);
  arret(E, 0, 8, 3); M.reposer(E); M.verser(E);
  v('flamme qui fume : « troubleFume », et le verre a noirci', attendre(E, 2).join() + ' ' + (E.verre.noir > 0.9), 'troubleFume true');
  // changer de flamme pendant qu'on remplit : le gaz est à reprendre
  E = M.etatNeuf(4); allume(E); attendre(E, 1.2);
  arret(E, 0, 5, 2); M.lacher(E); regle(E, 'meche', 9); regle(E, 'air', 3);
  M.saisir(E, 'outil'); M.deplacer(E, 0, 8, 1); attendre(E, 0.2);
  v('le verre change de flamme en cours : son gaz repart de zéro', E.verre.sorte + ' ' + (E.verre.gaz < 0.2), 'fume true');
  // la poudre
  E = M.etatNeuf(5);
  v('saupoudrer le verre sec', J(M.saupoudrer(E)), J(['saupoudre']));
  proche('… 1,5 s plus tard : « temoinBlanc »', jusqua(E, 'temoinBlanc', 4), 1.5, 0.02);
  v('… la poudre reste blanche', E.verre.poudre.bleu, 0);
  v('pas de flacon dans la mission 6, pas de pot dans la mission 5', J(M.verser(M.etatNeuf(5))) + J(M.saupoudrer(M.etatNeuf(4))), '[][]');
  allume(E); attendre(E, 1.2); arret(E, 0, 5, 1.5);
  v('reposé avec de la buée prise sous la flamme bleue : « buee »', J(M.reposer(E)), J(['repose', 'buee']));
  M.saupoudrer(E);
  proche('la poudre devient bleue en 1,5 s : « poudreBleue »', jusqua(E, 'poudreBleue', 4), 1.5, 0.02);
  E = M.etatNeuf(5); E.meche = 9; E.air = 3; allume(E); attendre(E, 1.2); arret(E, 0, 8, 1.5);
  v('buée prise sous une flamme qui fume : pas de constat « buee »', J(M.reposer(E)) + E.constats.buee, J(['repose']) + 'null');
  v('… le diagnostic', M.diagnostic(5, E, { etape:2, prediction:'buee', finie:false }), 'La flamme fume : le verre noircit aussi.');
  const L = M.etatLibre('rechaud', 'verre');
  v('exploration libre avec le verre : flacon et pot', L.reactif + J(M.verser(L)) + J(M.saupoudrer(L)), 'deux' + J(['verse']) + J(['dejaServi']));
}

/* ====================================================================== */
titre('La lanterne en feu : les quatre moyens');
{
  const joue = cle => { const E = M.etatNeuf(7); const ev = M.apporter(E, cle); attendre(E, 3).forEach(k => ev.push(k)); return { E, ev }; };
  let r = joue('eau');
  v('au départ le feu brûle', J((() => { const F = M.etatNeuf(7).feu; return [F.phase, F.ampleur, F.foyers, F.geste]; })()), J(['brule', 1, 1, null]));
  v('l’eau étale', J(r.ev) + J([r.E.feu.phase, r.E.feu.largeur, r.E.constats.eauEtale]), J(['geste', 'eauEtale']) + J(['pire', 2, true]));
  proche('… le feu grandit de 1,3', r.E.feu.ampleur, 1.3, 1e-9);
  r = joue('feuilles');
  v('les feuilles dispersent', J(r.ev) + J([r.E.feu.phase, r.E.feu.foyers, r.E.constats.feuillesDispersent]), J(['geste', 'feuillesDispersent']) + J(['pire', 4, true]));
  r = joue('sable');
  v('le sable étouffe', J(r.ev) + J([r.E.feu.phase, r.E.feu.ampleur, r.E.constats.eteint, r.E.feu.par]), J(['geste', 'eteint']) + J(['eteint', 0, true, 'sable']));
  r = joue('extincteur');
  v('l’extincteur étouffe', J(r.ev) + J([r.E.feu.phase, r.E.feu.ampleur, r.E.feu.par]), J(['geste', 'eteint']) + J(['eteint', 0, 'extincteur']));
  v('feu éteint : plus aucun moyen', J(M.apporter(r.E, 'eau')), J(['refus']));
  for (const [cle, duree] of [['eau', 2.4], ['feuilles', 2.4], ['sable', 2.2], ['extincteur', 1.8]]) {
    const E = M.etatNeuf(7); M.apporter(E, cle);
    const fin = { eau:'eauEtale', feuilles:'feuillesDispersent', sable:'eteint', extincteur:'eteint' }[cle];
    proche('durée : ' + cle, jusqua(E, fin, 5), duree, 0.02);
  }
  let E = M.etatNeuf(7); M.apporter(E, 'eau'); attendre(E, 1);
  v('pendant qu’un voisin agit : refusé', J(M.apporter(E, 'sable')) + E.feu.geste, J(['refus']) + 'eau');
  v('progres : le geste en cours', (() => { const k = M.progres(E); return k > 0.3 && k < 0.6; })(), true);
  attendre(E, 2); M.apporter(E, 'feuilles'); attendre(E, 3); M.apporter(E, 'eau'); attendre(E, 3);
  v('après deux mauvais moyens, le sable éteint encore', (() => { M.apporter(E, 'sable'); attendre(E, 3); return E.feu.phase + ' ' + E.constats.eteint; })(), 'eteint true');
  v('un moyen inconnu ne fait rien', J(M.apporter(M.etatNeuf(7), 'couverture')), '[]');
  v('sur le plan « lanterne », on ne saisit rien', J(M.saisir(M.etatNeuf(7), 'outil')), '[]');
  v('exploration libre, plan « lanterne » : le feu brûle', M.etatLibre('lanterne').feu.phase, 'brule');
}

/* ====================================================================== */
titre('Les huit missions, dans l’ordre');
M.MISSIONS.forEach((m, i) => {
  const N = 'M' + (i + 1) + ' : ';
  // fausse au départ
  const E0 = M.etatNeuf(i);
  v(N + 'fausse au départ, à chaque étape', m.etapes.filter(x => { try { return x.test(E0, { etape:0, prediction:null, finie:false }); } catch (err) { return true; } }).length, 0);
  v(N + 'les étapes hors prédiction sont fausses au départ, même la prédiction faite',
    m.etapes.filter(x => x.attend !== 'prediction' && x.test(E0, { etape:0, prediction:JUSTES[i], finie:false })).length, 0);
  attendre(E0, 20);
  v(N + 'toujours fausse après 20 s sans rien toucher', m.etapes.filter(x => x.attend !== 'prediction' && x.test(E0, { etape:0, prediction:JUSTES[i], finie:false })).length, 0);
  v(N + 'aucun diagnostic au départ', M.diagnostic(i, M.etatNeuf(i), M.suiviNeuf()), null);
  v(N + 'une prédiction à trois choix, forme « pile », une étape qui l’attend',
    J([m.prediction.forme, m.prediction.choix.length, m.etapes.filter(x => x.attend === 'prediction').length, m.prediction.bonnes.join()]), J(['pile', 3, 1, JUSTES[i]]));
  v(N + 'chaque mauvais choix a son retour', m.prediction.choix.filter(c => m.prediction.bonnes.indexOf(c.cle) < 0 && !m.prediction.retour.faux[c.cle]).length, 0);
  for (const pred of [JUSTES[i], FAUSSES[i]]) {
    const P = partie(i), quoi = N + (pred === JUSTES[i] ? 'prédiction juste : ' : 'prédiction fausse : ');
    SOLUTIONS[i](P, pred);
    v(quoi + 'gagnée par les seuls gestes permis', P.mem.finie, true);
    v(quoi + 'autant d’avancées que d’étapes', P.avances, m.etapes.length);
    v(quoi + 'jamais deux étapes par appel de evaluer', P.sauts, 0);
    v(quoi + 'rien ne s’est validé pendant qu’on tenait', P.tenu, 0);
    v(quoi + 'le retour sur la prédiction', J(M.retourPrediction(i, P.mem)), J({ juste: pred === JUSTES[i], texte: pred === JUSTES[i] ? m.prediction.retour.juste : m.prediction.retour.faux[pred] }));
    const tailles = P.carnets.map(c => c.length);
    v(quoi + 'le carnet garde ' + tailles[0] + ' lignes (' + tailles.length + ' lectures)', Math.min.apply(null, tailles) === Math.max.apply(null, tailles) && tailles[0] >= 3, true);
    v(quoi + 'le carnet ne dit rien avant les constats', P.carnets[0].map(l => l.valeur + l.ton).join(''), '?'.repeat(tailles[0]));
    const fin = P.carnets[P.carnets.length - 1];
    v(quoi + 'à la fin, toutes les lignes sont remplies', fin.filter(l => l.valeur === '?' || l.ton !== 'fait').length, 0);
    const chiffres = P.carnets.reduce((n, c) => n + c.filter(l => /[0-9%]/.test(l.valeur + l.nom) && !(i === 6 && /^\d+ min$/.test(l.valeur))).length, 0);
    v(quoi + 'des mots au carnet, jamais un cran ni un pourcentage', chiffres, 0);
    // chaque étape : la même situation, quelque chose en main, ne valide rien ; lâchée, elle valide une étape et une seule
    let tenues = 0, lachees = 0;
    P.avant.forEach(a => {
      if (m.etapes[a.mem.etape].attend === 'prediction') return;
      for (const t of ['molette', 'bague', 'marmite', 'outil', 'allumette']) {
        const X = copie(a.E), mm = copie(a.mem); X.tenu = t;
        if (M.evaluer(i, X, mm).avance || mm.etape !== a.mem.etape) tenues++;
      }
      const X = copie(a.E), mm = copie(a.mem);
      if (!M.evaluer(i, X, mm).avance || mm.etape !== a.mem.etape + 1) lachees++;
    });
    v(quoi + 'chaque étape gagnée, rejouée avec quelque chose en main : rien', tenues + ' ' + lachees, '0 0');
    v(quoi + 'le diagnostic se tait après la réussite', M.diagnostic(i, P.E, P.mem), null);
    v(quoi + 'evaluer ne bouge plus après la fin', J(M.evaluer(i, P.E, P.mem)) + P.mem.etape, J({ avance:false, finie:true }) + m.etapes.length);
  }
  // sans la prédiction, la mission ne se finit pas
  const P = partie(i);
  SOLUTIONS[i](P, 'cle-inconnue');
  v(N + 'sans prédiction, la mission ne se finit pas', P.mem.finie, false);
  v(N + 'predire refuse une clé inconnue', P.mem.prediction, null);
});

/* ====================================================================== */
titre('Les huit missions, dans le désordre');
{
  let P, r;
  // M1 : il ouvre l'air AVANT d'allumer
  P = partie(0); P.predire('bien');
  P.regle('air', 6); P.allume(); P.attendre(2.5);
  v('M1 : air ouvert avant d’allumer : la flamme tient, rien n’est validé', J([P.E.flamme, P.E.constats.allumee, P.mem.etape]), J([true, true, 1]));
  v('… le diagnostic', P.diag(), 'Cette flamme tient : l’air est ouvert. Ta prédiction parlait d’une arrivée d’air fermée.');
  P.regle('air', 0); P.attendre(1.5);
  v('… il ferme l’air : elle s’étouffe, une étape', J([P.E.flamme, P.mem.etape, P.mem.finie]), J([false, 2, false]));
  P.eval(); P.eval();
  v('… « allumee » d’avant ne compte pas', P.mem.finie, false);
  P.allume(); P.attendre(1.5);
  v('… rallumée sans air : toujours pas', P.mem.finie + ' ' + P.diag(), 'false La flamme s’est encore éteinte. Regarde bien le réchaud.');
  P.regle('meche', 0); P.allume();
  v('… mèche rentrée', P.diag(), 'La mèche est rentrée : rien ne peut brûler.');
  P.regle('meche', 4); P.regle('air', 3); P.allume(); P.attendre(2);
  v('… air ouvert, rallumée : gagnée', J([P.mem.finie, P.sauts, P.tenu]), J([true, 0, 0]));

  // M2 : la marmite d'abord, sur une flamme bleue
  P = partie(1); P.predire('basseBeaucoup');
  P.surFeu(); P.allume(); P.attendre(3);
  v('M2 : flamme bleue', P.diag(), 'Cette flamme ne fume pas.');
  P.regarde();
  v('… le fond regardé est propre : rien', J([P.E.constats.fondNoir, P.mem.etape]), J([null, 1]));
  P.regle('meche', 8); P.regle('air', 4); P.attendre(1);
  P.regarde();
  v('… regardé trop tôt (1 s)', P.mem.etape + ' ' + P.diag(), '2 La marmite n’est pas restée assez longtemps sur le feu.');
  P.attendre(4); r = P.regarde(); P.eval();
  v('… après 4 s de fumée : gagnée', J([r.indexOf('fondNoir') >= 0, P.mem.finie, P.sauts, P.tenu]), J([true, true, 0, 0]));

  // M3 : la marmite était sur le feu pendant que la flamme fumait
  P = partie(2); P.predire('orange');
  P.allume(); P.surFeu(); P.attendre(3);
  v('M3 : la flamme fume', P.diag(), 'Cette flamme fume encore.');
  P.regle('air', 9); P.attendre(5.5);
  v('… flamme bleue : une étape', P.mem.etape, 2);
  P.regarde();
  v('… la marmite a noirci avant : pas de « fondPropre »', J([P.E.constats.fondPropre, P.mem.finie]), J([null, false]));
  v('… le diagnostic', P.diag(), 'Le fond a noirci : la flamme fumait. Repose la marmite sur son torchon.');
  P.surTorchon(); P.surFeu(); P.attendre(2); P.regarde();
  v('… essuyée, mais regardée trop tôt', P.mem.finie + ' ' + P.diag(), 'false La marmite n’est pas restée assez longtemps sur le feu.');
  P.attendre(2.5); P.regarde();
  v('… après 4 s sur la flamme bleue : gagnée', J([P.mem.finie, P.sauts, P.tenu]), J([true, 0, 0]));

  // M4 : la soucoupe déjà noire tenue dans la flamme bleue
  P = partie(3);
  P.allume(); P.regle('air', 8); P.temoin(0, 5, 1, 'lache');
  v('M4 : flamme bleue d’abord', P.mem.etape + ' ' + P.diag(), '0 Cette flamme ne fume pas.');
  P.repose(); P.regle('air', 2);
  P.temoin(0, 8, 0.5, 'lache'); P.attendre(2.5);
  v('… lâchée dans la flamme qui fume, elle noircit : une étape', P.mem.etape, 1);
  P.predire('autant');
  P.regle('air', 8); P.temoin(0, 5, 3.5, 'lache');
  v('… la soucoupe noire dans la flamme bleue : rien', J([P.E.constats.soucoupePropre, P.mem.finie]), J([null, false]));
  v('… le diagnostic', P.diag(), 'La soucoupe est déjà noire. Repose-la : elle sera essuyée.');
  P.repose(); P.temoin(20, 5, 3, 'lache');
  v('… essuyée, mais loin de la flamme', P.mem.finie + ' ' + P.diag(), 'false La soucoupe est loin de la flamme. Il ne se passe rien.');
  P.temoin(0, 5, 2.8, 'lache');
  v('… dans la flamme bleue : gagnée', J([P.mem.finie, P.sauts, P.tenu]), J([true, 0, 0]));

  // M4 : la flamme bleue d'abord, jusqu'au constat ; il doit être refait après la flamme qui fume
  P = partie(3);
  P.allume(); P.regle('air', 9); P.temoin(0, 5, 3, 'lache');
  v('M4 : soucoupe blanche dans la flamme bleue avant tout : constat fait, aucune étape', J([P.E.constats.soucoupePropre, P.mem.etape]), J([true, 0]));
  P.repose(); P.regle('air', 2); P.temoin(0, 8, 2.5, 'lache'); P.predire('non'); P.eval(); P.eval();
  v('… après la flamme qui fume et la prédiction : pas gagnée sans refaire', J([P.mem.etape, P.mem.finie]), J([2, false]));
  P.repose(); P.regle('air', 9); P.temoin(0, 5, 2.8, 'lache');
  v('… refait avec la soucoupe essuyée : gagnée', J([P.mem.finie, P.sauts, P.tenu]), J([true, 0, 0]));

  // M5 : la flamme avant le témoin, le verre qui sert deux fois
  P = partie(4);
  P.allume(); P.temoin(0, 5, 3, 'repose'); P.touche('verser'); P.attendre(1.6);
  v('M5 : la flamme avant le témoin : constat fait, aucune étape', J([P.E.constats.troubleBleue, P.mem.etape]), J([true, 0]));
  v('… le diagnostic', P.diag(), 'Ce verre a vu la flamme. Le témoin, lui, ne doit pas la voir. Reprends le verre.');
  r = P.touche('verser');
  v('… le verre sert deux fois : refusé', J(r) + P.diag(), J(['dejaServi']) + 'Reprends le verre : il sera vidé et essuyé.');
  P.temoin(20, 12, 0.5, 'repose'); P.touche('verser'); P.attendre(1.6);
  v('… repris (vidé, essuyé), reposé sans voir la flamme : le témoin', J([P.E.constats.temoinClair, P.mem.etape >= 1]), J([true, true]));
  P.eval(); P.eval();
  v('… les constats déjà faits valident, une étape par appel, jusqu’à la prédiction', J([P.mem.etape, P.sauts]), J([3, 0]));
  P.predire('noire');
  P.temoin(0, 5, 3, 'repose'); P.touche('verser'); P.attendre(1.6);
  v('… la même flamme une deuxième fois : pas fini', P.mem.finie + ' ' + P.diag(), 'false C’est la même flamme que tout à l’heure. Regarde ton carnet.');
  P.regle('meche', 10); P.regle('air', 4); P.temoin(0, 8, 1, 'repose'); P.touche('verser'); P.attendre(1.6);
  v('… verre reposé trop tôt', P.mem.finie + ' ' + P.diag(), 'false Le verre n’a presque rien pris. Tiens-le plus longtemps.');
  P.temoin(0, 8, 3, 'repose'); P.touche('verser'); P.attendre(1.6);
  v('… l’autre flamme : gagnée', J([P.mem.finie, P.sauts, P.tenu]), J([true, 0, 0]));

  // M6 : la flamme qui fume d'abord, puis le témoin
  P = partie(5); P.predire('noir');
  P.allume(); P.regle('meche', 9); P.regle('air', 3);
  P.temoin(0, 8, 3, 'repose');
  v('M6 : verre passé sur la flamme avant le témoin', P.mem.etape + ' ' + P.diag(), '1 Ce verre a vu la flamme : il n’est plus sec. Reprends-le, il sera essuyé.');
  P.touche('saupoudrer'); P.attendre(1.6);
  v('… la poudre bleuit, mais aucune étape', J([P.E.constats.poudreBleue, P.E.constats.temoinBlanc, P.mem.etape]), J([true, null, 1]));
  P.temoin(20, 12, 0.5, 'repose'); P.touche('saupoudrer'); P.attendre(1.6);
  v('… repris et reposé sec : le témoin', J([P.E.constats.temoinBlanc, P.mem.etape]), J([true, 2]));
  P.temoin(0, 8, 3, 'repose');
  v('… buée prise sous la flamme qui fume : rien', P.mem.etape + ' ' + P.diag(), '2 La flamme fume : le verre noircit aussi.');
  P.regle('air', 9); P.temoin(0, 5, 3, 'repose');
  v('… flamme bleue : la buée', P.mem.etape, 3);
  P.eval();
  v('… la poudre bleue d’avant ne suffit pas : il faut la mettre sur cette buée', P.mem.finie, false);
  P.touche('saupoudrer'); P.attendre(1.6);
  v('… gagnée', J([P.mem.finie, P.sauts, P.tenu]), J([true, 0, 0]));

  // M7 : tout est verrouillé, puis seule la mèche ; un deuxième essai encore fumeux ne valide rien
  P = partie(6);
  v('M7 : avant la prédiction, la mèche et l’air sont verrouillés', J(P.regle('meche', 2)) + J(P.regle('air', 10)) + P.E.meche + P.E.air, J(['saisi', 'verrou']) + J(['saisi', 'verrou']) + '83');
  P.surFeu(); P.attendre(3);
  v('… marmite posée, réchaud éteint', P.diag(), 'Le réchaud est éteint : l’eau ne chauffe pas.');
  P.allume(); P.attendre(14.5);
  v('… premier essai : 28 minutes', J([P.E.constats.tempsFume, P.mem.etape]), J([28, 1]));
  P.predire('moins');
  P.regle('meche', 3);
  v('… la mèche reste verrouillée', P.E.meche + ' ' + P.diag(), '8 Dans cette mission, la mèche ne bouge pas.');
  P.regle('air', 10); P.attendre(3);
  v('… air ouvert, mais l’eau a déjà bouilli', P.mem.finie + ' ' + P.diag(), 'false Cette eau a déjà bouilli. Repose la marmite : son eau sera changée.');
  P.regle('air', 5); P.surTorchon(); P.surFeu(); P.attendre(25);
  v('… deuxième essai encore fumeux : rien, et le carnet garde 28 minutes', J([P.E.marmite.bout, P.E.constats.tempsBleue, P.E.constats.tempsFume, P.mem.finie]), J([true, null, 28, false]));
  v('… le diagnostic', P.diag(), 'L’eau a bouilli, mais la flamme fume encore.');
  P.surTorchon(); P.surFeu(); P.attendre(2); P.regle('air', 10); P.attendre(1);
  v('… réglage changé pendant la cuisson', P.diag(), 'Le réglage a changé : cet essai ne compte pas. Repose la marmite.');
  P.attendre(12);
  v('… cet essai ne compte pas', J([P.E.marmite.bout, P.E.constats.tempsBleue, P.mem.finie]), J([true, null, false]));
  P.surTorchon(); P.surFeu(); P.attendre(7.5);
  v('… air en grand du début à la fin : 14 minutes, gagnée', J([P.E.constats.tempsBleue, P.mem.finie, P.sauts, P.tenu]), J([14, true, 0, 0]));
  v('… le carnet', P.carnets[P.carnets.length - 1].map(l => l.valeur).join(' | '), 'moins vite | 28 min | 14 min');

  // M8 : les feuilles, puis l'eau, puis l'extincteur
  P = partie(7); P.predire('rien');
  P.touche('apporter', 'feuilles'); P.attendre(2.5);
  v('M8 : les feuilles d’abord', P.mem.etape + ' ' + P.diag(), '1 Les feuilles éparpillent le pétrole en feu.');
  P.touche('apporter', 'eau'); P.attendre(2.5);
  v('… puis l’eau : une étape', P.mem.etape, 2);
  P.touche('apporter', 'eau');
  v('… pas de reproche pendant le geste', P.diag(), null);
  P.attendre(2.5);
  v('… encore de l’eau', P.mem.finie + ' ' + P.diag(), 'false Le feu a doublé. Dans la vraie vie, on n’a pas de deuxième essai.');
  P.touche('apporter', 'extincteur'); P.attendre(2);
  v('… l’extincteur : gagnée', J([P.mem.finie, P.sauts, P.tenu]), J([true, 0, 0]));
  // le sable d'abord : le feu est éteint, il faut recommencer
  P = partie(7); P.predire('etale');
  P.touche('apporter', 'sable'); P.attendre(2.5);
  v('M8 : le sable d’abord : feu éteint, rien de validé', J([P.E.feu.phase, P.mem.etape, J(P.touche('apporter', 'eau'))]), J(['eteint', 1, J(['refus'])]));
  v('… le diagnostic', P.diag(), 'Le feu est éteint. Touche « Recommencer » pour voir ce que fait l’eau.');
  P.E = M.etatNeuf(7, P.mem);
  P.touche('apporter', 'eau'); P.attendre(2.5); P.touche('apporter', 'sable'); P.attendre(2.5);
  v('… après « Recommencer » : gagnée', J([P.mem.finie, P.sauts]), J([true, 0]));
}

/* ====================================================================== */
titre('« Recommencer » au milieu d’une mission');
// La scène appelle etatNeuf(i, mem) : l'étape est gardée, et ce qui a validé les étapes passées
// reste acquis. L'élève fait ensuite exactement ce que dit l'étape affichée.
{
  let P;
  P = partie(0); P.predire('eteint'); P.allume(); P.attendre(1.5);
  P.E = M.etatNeuf(0, P.mem);
  v('M1, à l’étape 3 : le carnet garde le premier allumage', P.carnets.length && M.carnet(0, P.E, P.mem).map(l => l.valeur).join(' | '), 'Elle s’allume, puis s’éteint | la flamme s’éteint | ?');
  P.regle('air', 5); P.allume(); P.attendre(2);
  v('… il ouvre l’air et rallume : gagnée', J([P.mem.finie, P.sauts, P.tenu]), J([true, 0, 0]));

  P = partie(3); P.allume(); P.temoin(0, 8, 2.5, 'lache'); P.predire('non');
  P.E = M.etatNeuf(3, P.mem);
  P.allume(); P.regle('air', 8); P.temoin(0, 5, 2.8, 'lache');
  v('M4, à l’étape 3 : la soucoupe propre dans la flamme bleue : gagnée', J([P.mem.finie, P.sauts]), J([true, 0]));

  P = partie(4); P.touche('verser'); P.attendre(1.6); P.allume(); P.temoin(0, 5, 3, 'repose'); P.touche('verser'); P.attendre(1.6); P.predire('oui');
  v('M5, juste après la prédiction : pas de reproche sur le verre déjà blanchi', P.diag(), null);
  P.E = M.etatNeuf(4, P.mem);
  P.allume(); P.regle('meche', 9); P.regle('air', 3); P.temoin(0, 8, 3, 'repose'); P.touche('verser'); P.attendre(1.6);
  v('M5, à l’étape 5 : l’autre flamme : gagnée', J([P.mem.finie, P.sauts]), J([true, 0]));

  P = partie(6); P.allume(); P.surFeu(); P.attendre(14.5); P.predire('plus');
  P.E = M.etatNeuf(6, P.mem);
  v('M7, à l’étape 3 : seule la mèche reste verrouillée', P.E.verrou, 'meche');
  P.allume(); P.regle('air', 10); P.surFeu(); P.attendre(7.5);
  v('… air en grand : gagnée, et le carnet garde les deux temps', J([P.mem.finie, M.carnet(6, P.E, P.mem).map(l => l.valeur).join(' | ')]), J([true, 'plus vite | 28 min | 14 min']));

  P = partie(7); P.predire('etale'); P.touche('apporter', 'eau'); P.attendre(2.5);
  P.E = M.etatNeuf(7, P.mem);
  P.touche('apporter', 'sable'); P.attendre(2.5);
  v('M8, à l’étape 3 : le sable sur le feu neuf : gagnée', J([P.mem.finie, P.sauts]), J([true, 0]));

  // M5 : les deux flammes avant le témoin ; la prédiction ne valide pas seule l'étape suivante
  P = partie(4);
  P.allume(); P.temoin(0, 5, 3, 'repose'); P.touche('verser'); P.attendre(1.6);
  P.regle('meche', 9); P.regle('air', 3); P.temoin(0, 8, 3, 'repose'); P.touche('verser'); P.attendre(1.6);
  P.temoin(20, 12, 0.5, 'repose'); P.touche('verser'); P.attendre(1.6);
  P.eval(); P.eval(); P.eval();
  v('M5 dans le désordre : jusqu’à la prédiction', P.mem.etape, 3);
  P.predire('oui'); P.eval();
  v('… après la prédiction, il faut un nouvel essai', J([P.mem.etape, P.mem.finie]), J([4, false]));
  P.temoin(0, 8, 3, 'repose'); P.touche('verser'); P.attendre(1.6);
  v('… un essai après la prédiction : gagnée', J([P.mem.finie, P.sauts]), J([true, 0]));
}

/* ====================================================================== */
titre('Un seul geste, des gestes au hasard');
{
  // le retour du testeur : flamme allumée, le témoin se prend et se déplace
  for (const i of [3, 4, 5]) {
    const E = M.etatNeuf(i); allume(E); attendre(E, 3);
    const ev = M.saisir(E, 'outil'); M.deplacer(E, 3, 9, 1);
    v('M' + (i + 1) + ' : flamme allumée, le témoin se prend et se déplace', J([ev, E.flamme, E.tenu, E.pose, E.x, E.y]), J([['saisi'], true, 'outil', 'main', 3, 9]));
    M.lacher(E); M.saisir(E, 'outil'); M.deplacer(E, -2, 6, -1);
    v('… lâché en l’air, il se reprend', J([E.tenu, E.x, E.y, E.cote]), J(['outil', -2, 6, -1]));
  }
  // aucune mission ne se gagne par un seul geste, même en attendant 20 s après
  const GESTES = [E => allume(E), E => surFeu(E), E => { surFeu(E); }, E => M.verser(E), E => M.saupoudrer(E),
    E => { arret(E, 0, 5, 5); M.lacher(E); }, E => { arret(E, 0, 8, 5); M.reposer(E); },
    E => M.apporter(E, 'eau'), E => M.apporter(E, 'sable'), E => M.apporter(E, 'feuilles'), E => M.apporter(E, 'extincteur')];
  for (let k = 0; k <= 10; k++) { GESTES.push(E => regle(E, 'meche', k)); GESTES.push(E => regle(E, 'air', k)); }
  M.MISSIONS.forEach((m, i) => {
    let gagnees = 0, plusDUne = 0;
    GESTES.forEach(g => {
      const E = M.etatNeuf(i), mem = M.suiviNeuf();
      if (M.predictionPossible(i, mem)) { M.predire(i, mem, JUSTES[i]); M.evaluer(i, E, mem); }
      const depart = mem.etape;
      g(E); attendre(E, 20);
      for (let n = 0; n < 6; n++) M.evaluer(i, E, mem);
      if (mem.finie) gagnees++;
      if (mem.etape - depart > 1) plusDUne++;
    });
    v('M' + (i + 1) + ' : aucun geste seul (sur ' + GESTES.length + ') ne la gagne, ni ne valide deux étapes', gagnees + ' ' + plusDUne, '0 0');
  });
  // des gestes au hasard (suite fixée, pas de hasard vrai) : rien ne casse, rien ne sort de ses bornes
  let graine = 12345;
  const alea = n => { graine = (graine * 1103515245 + 12345) % 2147483648; return Math.floor(graine / 2147483648 * n); };
  let casse = '', horsBornes = 0, sautes = 0, tenues = 0, lignes = 0, finies = 0; const quelles = [];
  for (let i = 0; i < 8; i++) for (let partieN = 0; partieN < 6; partieN++) {
    const E = M.etatNeuf(i), mem = M.suiviNeuf(), n0 = M.carnet(i, E, mem).length;
    try {
      for (let g = 0; g < 250; g++) {
        const k = alea(14);
        if (k === 0) M.saisir(E, ['molette', 'bague', 'marmite', 'outil', 'allumette'][alea(5)]);
        else if (k === 1) M.lacher(E);
        else if (k === 2) M.regler(E, alea(2) ? 'meche' : 'air', alea(13) - 1);
        else if (k === 3) M.deplacer(E, alea(80) - 40, alea(50) - 20, alea(2) ? 1 : -1);
        else if (k === 4) M.reposer(E);
        else if (k === 5) M.allumer(E);
        else if (k === 6) M.verser(E);
        else if (k === 7) M.saupoudrer(E);
        else if (k === 8) M.apporter(E, ['eau', 'sable', 'feuilles', 'extincteur'][alea(4)]);
        else if (k === 9 && M.predictionPossible(i, mem)) M.predire(i, mem, M.MISSIONS[i].prediction.choix[alea(3)].cle);
        else attendre(E, 0.2 + alea(30) / 10, 0.05);
        const avant = mem.etape, tenu = E.tenu, r = M.evaluer(i, E, mem);
        if (mem.etape - avant > 1) sautes++;
        if (r.avance && tenu !== null) tenues++;
        M.diagnostic(i, E, mem); M.progres(E); M.flammeDe(E);
        if (M.carnet(i, E, mem).length !== n0) lignes++;
        const m = E.marmite, V = E.verre, nombres = [m.noir, m.T, m.minutes, m.feu, V.gaz, V.buee, V.noir, E.vitesse, E.force, E.feu.ampleur, E.x, E.y, m.x, m.y].concat(E.soucoupe.noir);
        if (nombres.some(x => typeof x !== 'number' || x !== x) || m.noir < 0 || m.noir > 1 || m.T < 25 || m.T > 100 || V.gaz > 1 || V.buee > 1 || maxDe(E.soucoupe.noir) > 1
          || E.meche < 0 || E.meche > 10 || E.air < 0 || E.air > 10 || E.vitesse > 4 * M.V_MAX + 1e-9 || E.feu.foyers > 4 || E.feu.ampleur > 2.2 + 1e-9) horsBornes++;
        if (E.flamme && E.meche === 0) horsBornes++;
      }
    } catch (err) { casse += 'M' + (i + 1) + ' : ' + err.message + ' ; '; }
    if (mem.finie) { finies++; quelles.push(i + 1); }
  }
  v('48 parties de 250 gestes au hasard : aucune erreur', casse, '');
  v('… aucune valeur hors de ses bornes', horsBornes, 0);
  v('… jamais deux étapes d’un coup, jamais une étape pendant qu’on tient', sautes + ' ' + tenues, '0 0');
  v('… le carnet garde son nombre de lignes', lignes, 0);
  console.log('     (parties finies au hasard : ' + finies + ' sur 48 ; missions ' + quelles.join(', ') + ')');
}

/* ====================================================================== */
titre('Les réglages qui gagnent les étapes de réglage');
{
  const compte = (i, etape) => {
    let n = 0;
    for (let me = 0; me <= 10; me++) for (let a = 0; a <= 10; a++) {
      const E = M.etatNeuf(i);
      regle(E, 'meche', me); regle(E, 'air', a); allume(E); attendre(E, 3);
      if (M.MISSIONS[i].etapes[etape].test(E, { etape, prediction:JUSTES[i], finie:false })) n++;
    }
    return n;
  };
  v('M2, « la flamme fume » : 45 réglages sur 121', compte(1, 1), 45);
  v('M3, « la flamme ne fume plus » : 55 réglages sur 121', compte(2, 1), 55);
  v('M1, « la flamme tient » ne se gagne pas par un réglage seul (il faut l’avoir vue s’étouffer)', compte(0, 2), 0);
  v('M2 n’est pas gagnée par le réglage de départ', M.bruler(M.MISSIONS[1].depart.meche, M.MISSIONS[1].depart.air).fume, false);
  v('M3 et M4 partent d’une flamme qui fume', M.bruler(6, 2).sorte + M.MISSIONS[2].depart.meche + M.MISSIONS[2].depart.air + M.MISSIONS[3].depart.meche + M.MISSIONS[3].depart.air, 'fumeuse6262');
  v('M5 et M6 partent d’une flamme bleue', M.bruler(M.MISSIONS[4].depart.meche, M.MISSIONS[4].depart.air).sorte + M.bruler(M.MISSIONS[5].depart.meche, M.MISSIONS[5].depart.air).sorte, 'bleuebleue');
  v('M1 part sans air, M7 mèche 8 et air 3, toutes éteintes', J(M.MISSIONS.map(m => m.depart.flamme)) + M.MISSIONS[0].depart.air + M.MISSIONS[6].depart.meche + M.MISSIONS[6].depart.air, J([false, false, false, false, false, false, false, false]) + '083');
}

/* ====================================================================== */
titre('avancer est déterministe');
{
  const joue = () => {
    const E = M.etatNeuf(3), traces = [];
    allume(E); attendre(E, 1.3, 0.05);
    M.saisir(E, 'outil');
    for (let k = 0; k < 400; k++) { M.deplacer(E, 12 * Math.cos(k / 37), 8 + 4 * Math.sin(k / 23), 1); traces.push(M.avancer(E, 0.016 + (k % 7) * 0.003).join()); }
    M.lacher(E); regle(E, 'air', 7); attendre(E, 2); traces.push(J(E));
    return J(traces);
  };
  v('deux parties identiques donnent le même état, à l’octet', joue() === joue(), true);
  const E = M.etatNeuf(1); allume(E); surFeu(E);
  const a = copie(E), b = copie(E);
  M.avancer(a, 5); for (let k = 0; k < 1; k++) M.avancer(b, 0.1);
  v('un pas trop long est borné à 0,1 s', J(a), J(b));
  v('avancer(etat, 0) ne fait rien', (() => { const x = copie(E); M.avancer(x, 0); return J(x) === J(E); })(), true);
}

/* ====================================================================== */
titre('Les missions et leurs textes');
{
  v('huit missions', M.MISSIONS.length, 8);
  v('les clés', M.MISSIONS.map(m => m.cle).join(), 'allumer,daouda,therese,soucoupe,chaux,sulfate,vite,feu');
  v('les plans', M.MISSIONS.map(m => m.plan).join(), 'rechaud,rechaud,rechaud,rechaud,rechaud,rechaud,rechaud,lanterne');
  v('les cadres', M.MISSIONS.map(m => m.cadre).join(), 'cuisine,cuisine,cuisine,flamme,flamme,flamme,cuisine,lanterne');
  v('les témoins', M.MISSIONS.map(m => m.outil || '-').join(), '-,-,-,soucoupe,verre,verre,-,-');
  v('le nombre d’étapes', M.MISSIONS.map(m => m.etapes.length).join(), '3,3,3,3,5,4,3,3');
  // outils/fiches.js extrait le littéral et l'évalue SEUL
  const debut = bloc.indexOf('\nconst MISSIONS = ['), fin = bloc.indexOf('\n];', debut);
  v('« const MISSIONS = [ » en début de ligne, terminé par « ]; » en début de ligne', debut >= 0 && fin > debut, true);
  let seules = null;
  try { seules = vm.runInNewContext(bloc.slice(debut, fin + 3) + '\nMISSIONS;', {}); } catch (err) { seules = err.message; }
  v('le littéral s’évalue seul, sans le reste du modèle (outils/fiches.js)', Array.isArray(seules) ? seules.length : seules, 8);
  v('… titre, objectif, retenir lisibles', Array.isArray(seules) && seules.every(m => [m.titre, m.objectif, m.retenir].every(t => typeof t === 'string' && t.length > 5)), true);
  v('le bloc ne touche ni document, ni window, ni horloge, ni hasard', /\b(document|window|canvas\.|Date\b|performance|Math\.random|setTimeout|requestAnimationFrame)/.test(bloc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), false);

  const textes = [];
  M.MISSIONS.forEach((m, i) => {
    const N = 'M' + (i + 1) + ' ';
    textes.push([N + 'titre', m.titre], [N + 'objectif', m.objectif], [N + 'indice', m.indice], [N + 'retenir', m.retenir], [N + 'question', m.prediction.question], [N + 'retour juste', m.prediction.retour.juste]);
    m.prediction.choix.forEach(c => textes.push([N + 'choix ' + c.cle, c.texte]));
    Object.keys(m.prediction.retour.faux).forEach(k => textes.push([N + 'retour ' + k, m.prediction.retour.faux[k]]));
    m.etapes.forEach((x, k) => textes.push([N + 'étape ' + (k + 1), x.texte]));
    m.diagnostics.forEach((x, k) => textes.push([N + 'diagnostic ' + (k + 1), x.texte]));
    v(N + ': chaque étape a son test et son texte', m.etapes.every(x => typeof x.test === 'function' && typeof x.texte === 'string'), true);
    v(N + ': chaque diagnostic a son test et son texte', m.diagnostics.every(x => typeof x.si === 'function' && typeof x.texte === 'string'), true);
  });
  // les messages généraux de diagnostic et les mots du carnet : toutes les chaînes du bloc qui portent une phrase
  const code = bloc.slice(0, debut).replace(/\/\*[\s\S]*?\*\//g, '');
  (code.match(/'[^'\n]*[ ’][^'\n]*'/g) || []).forEach((t, k) => textes.push(['chaîne du modèle ' + (k + 1), t.slice(1, -1)]));
  const mots = t => t.split(/\s+/).filter(w => /[A-Za-zÀ-ÿ0-9]/.test(w)).length;
  const longues = [], interdits = [], vides = [];
  const INTERDITS = [/\bppm\b/, /rendement/, /\bmg\b/, /anhydre/, /fuligineu/, /imbrûlé/, /hydrogène/, /couverture/, /couvercle/, /brousse/, /toute combustion/, /toutes les flammes/,
    /triangle/, /plus chaude/, /curseur/, /→/, /comburant/, /combustion complète/, /combustion incomplète/, /moyen le plus sûr/, /\bcran/, /%/];
  textes.forEach(([nom, t]) => {
    if (typeof t !== 'string' || !t.trim()) { vides.push(nom); return; }
    t.split(/[.!?…]+(?:\s+|$)/).forEach(ph => { if (mots(ph) > 15) longues.push(nom + ' (' + mots(ph) + ')'); });
    INTERDITS.forEach(x => { if (x.test(t.toLowerCase())) interdits.push(nom + ' : ' + x); });
    if (/[\u{1F000}-\u{1FFFF}\u2600-\u27BF]/u.test(t)) interdits.push(nom + ' : emoji');
    if (/'/.test(t)) interdits.push(nom + ' : apostrophe droite');
  });
  v(textes.length + ' textes, aucun vide', vides.join(), '');
  v('aucune phrase de plus de 15 mots', longues.join(' ; '), '');
  v('aucun mot écarté, aucune flèche, aucun emoji, aucune apostrophe droite', interdits.join(' ; '), '');
  // aucune étape ne donne un réglage, aucun texte d'avant la fin ne porte un nombre
  const avantLaFin = M.MISSIONS.map(m => [m.titre, m.objectif, m.indice].concat(m.etapes.map(x => x.texte), m.diagnostics.map(x => x.texte)).join(' '));
  v('ni titre, ni objectif, ni étape, ni indice, ni diagnostic ne porte un chiffre', avantLaFin.filter(t => /[0-9]/.test(t)).length, 0);
  v('le monoxyde de carbone : une seule fois, dans le « à retenir » de la mission 2', J(M.MISSIONS.map(m => (JSON.stringify([m.titre, m.objectif, m.indice, m.retenir, m.prediction, m.etapes.map(x => x.texte), m.diagnostics.map(x => x.texte)]).match(/monoxyde/g) || []).length)), J([0, 1, 0, 0, 0, 0, 0, 0]));
  v('M8 : le « à retenir » commence par s’éloigner, crier, appeler un adulte', /^Si un feu prend : éloigne-toi, crie « Au feu ! », appelle un adulte\./.test(M.MISSIONS[7].retenir), true);
  v('M1 : ni l’étape ni l’indice ne disent « air »', /\bair\b/.test(M.MISSIONS[0].etapes.slice(1).map(x => x.texte).join(' ') + M.MISSIONS[0].indice), false);
  v('M2 : la réponse (mèche haute, peu d’air) n’est ni dans les étapes ni dans l’indice', /haute|peu d’air|moins d’air/.test(M.MISSIONS[1].etapes.map(x => x.texte).join(' ') + M.MISSIONS[1].indice), false);
  v('M3 : ni « bleu » ni « air » dans les étapes et l’indice', /bleu|\bair\b/.test(M.MISSIONS[2].etapes.map(x => x.texte).join(' ') + M.MISSIONS[2].indice), false);
  v('M8 : ni « sable » ni « extincteur » avant le « à retenir »', /sable|extincteur/.test(avantLaFin[7]), false);
  v('M7 : « deux fois » n’est dit qu’après', /deux fois/.test([M.MISSIONS[6].titre, M.MISSIONS[6].objectif, M.MISSIONS[6].indice].concat(M.MISSIONS[6].etapes.map(x => x.texte)).join(' ')), false);
  // l'exploration libre
  for (const [plan, outil, n] of [['rechaud', 'marmite', 4], ['rechaud', 'soucoupe', 2], ['rechaud', 'verre', 5], ['lanterne', null, 3]]) {
    const E = M.etatLibre(plan, outil), c = M.carnet(-1, E, null);
    v('exploration libre (' + plan + ', ' + outil + ') : ' + n + ' lignes au carnet, toutes « ? »', c.length + ' ' + c.filter(l => l.valeur === '?').length, n + ' ' + n);
    v('… pas de diagnostic au départ, evaluer ne fait rien', J([M.diagnostic(-1, E, null), M.evaluer(-1, E, null)]), J([null, { avance:false, finie:false }]));
  }
  v('exploration libre : la marmite est là avec « marmite », pas avec un témoin', J([M.etatLibre('rechaud', 'marmite').marmite.presente, M.etatLibre('rechaud', 'verre').marmite.presente, M.etatLibre('rechaud', 'soucoupe').cadre]), J([true, false, 'flamme']));
  v('missions 4, 5, 6 : pas de marmite, on ne peut pas la saisir', J([3, 4, 5].map(i => M.saisir(M.etatNeuf(i), 'marmite').length)), J([0, 0, 0]));
  v('on ne saisit qu’une chose à la fois', (() => { const E = M.etatNeuf(1); M.saisir(E, 'molette'); return J(M.saisir(E, 'marmite')) + E.tenu; })(), '[]molette');
}

console.log('\n' + p + ' vérifications passées, ' + e + ' échec(s).');
process.exit(e ? 1 : 0);
