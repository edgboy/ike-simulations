/* Teste le modèle EXTRAIT DE LA SIMULATION LIVRÉE, entre ses deux marqueurs.

   Lancer :  node simulations/combustions/test-modele.js
   Le point cardinal : sous la cloche, la flamme s'éteint vers 15 % de
   dioxygène, et la durée suit la quantité d'air enfermée (deux fois plus
   d'air, à peu près deux fois plus de temps). Le chrono ne compte que sous
   la cloche : sinon, le défi se gagnerait à l'air libre. */
const vm = require('vm'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const d = src.indexOf('/*__DEBUT MODELE__*/'), f = src.indexOf('/*__FIN MODELE__*/');
if (d < 0 || f < 0) { console.log('Marqueurs du modèle introuvables.'); process.exit(1); }
const M = {};
vm.runInNewContext(src.slice(d, f) +
  ';Object.assign(sortie,{O2_AIR,CO2_AIR,O2_EXTINCTION,RAPPORT_CO2,CO2_TROUBLE,VOLUMES,CIRE_NEUVE,CIRE_MINI,DEFI,' +
  'BUEE_SULFATE,TEMOIN_DUREE,paillasseNeuve,suiviNeuf,dureeSousCloche,vigueurFlamme,allumerBougie,poserLaCloche,' +
  'leverLaCloche,prendreCloche,soufflerFlamme,verserEauDeChaux,poserSulfate,releverJauge,avancerTemps,' +
  'ETIQUETTES,melangerEtiquettes,placerEtiquette,verifierTri});',
  { sortie:M, Math, console });

let p = 0, e = 0;
const v = (n, r, a) => {
  const ok = r === a;
  if (ok) p++; else { e++; console.log('  ECHEC ' + n + ' : attendu ' + a + ', obtenu ' + r); }
};
const proche = (n, r, a, tol) => v(n + ' (≈ ' + a + ')', Math.abs(r - a) <= tol, true);
const titre = t => console.log('\n— ' + t);
const neuf = () => ({ e:M.paillasseNeuve(), s:M.suiviNeuf() });
// fait passer le temps par petits pas, comme la boucle de la scène
function attendre(e, s, secondes, pas = 1 / 60) {
  const ev = [];
  for (let t = 0; t < secondes - 1e-9; t += pas) ev.push(...M.avancerTemps(e, s, Math.min(pas, secondes - t)));
  return ev;
}
// allume, prend la cloche v, la pose, attend l'extinction
function bruler(v, attente = 60) {
  const x = neuf();
  if (v !== 2) M.prendreCloche(x.e, x.s, v);
  M.allumerBougie(x.e, x.s);
  M.poserLaCloche(x.e, x.s);
  x.ev = attendre(x.e, x.s, attente);
  return x;
}

titre('La paillasse repart à zéro à chaque mission');
{
  const { e:p0, s:s0 } = neuf();
  v('bougie éteinte', p0.allumee, false);
  v('cloche levée', p0.cloche, false);
  v('cloche de 2 L', p0.volume, 2);
  v('air de la pièce : 21 % de dioxygène', p0.o2, 21);
  v('air de la pièce : 0,04 % de dioxyde de carbone', p0.co2, 0.04);
  v('pas de buée', p0.buee, 0);
  v('eau de chaux rangée', p0.chaux, null);
  v('sulfate rangé', p0.sulfate, null);
  v('bougie neuve', p0.cire, M.CIRE_NEUVE);
  v('rien d’observé au départ (mission 6 non gagnée d’avance)', s0.sulfateBleu || s0.bueeVue || s0.extinctionCloche, false);
  // deux paillasses neuves ne partagent rien
  const a = M.paillasseNeuve(), b = M.paillasseNeuve();
  a.buee = 1; a.chaux = { trouble:1 };
  v('une paillasse neuve est indépendante de la précédente', b.buee === 0 && b.chaux === null, true);
}

titre('Les durées : 1 L ≈ 8 s, 2 L ≈ 16 s, 3 L ≈ 24 s, 4 L ≈ 32 s');
for (const [vol, attendu] of [[1, 8], [2, 16], [3, 24], [4, 32]]) {
  proche(vol + ' L : durée théorique', M.dureeSousCloche(vol), attendu, 1e-9);
  const x = bruler(vol, attendu + 5);
  v(vol + ' L : la flamme s’éteint', x.e.allumee, false);
  v(vol + ' L : une seule extinction', x.ev.filter(k => k === 'extinction').length, 1);
  proche(vol + ' L : chrono mesuré', x.s.temps[0].duree, attendu, 0.05);
  proche(vol + ' L : dioxygène à l’extinction', x.e.o2, 15, 1e-6);
  proche(vol + ' L : dioxyde de carbone à l’extinction', x.e.co2, 0.04 + 0.7 * 6, 1e-6);
  v(vol + ' L : la cause est le manque d’air', x.e.cause, 'air');
}
{
  const x = bruler(2, 15);
  v('2 L : encore allumée à 15 s', x.e.allumee, true);
  const y = bruler(4, 31.5);
  v('4 L : encore allumée à 31,5 s', y.e.allumee, true);
}
v('deux fois plus d’air, deux fois plus de temps', M.dureeSousCloche(4) / M.dureeSousCloche(2), 2);

titre('Il reste du dioxygène à l’extinction ; le dioxyde de carbone vaut environ 4 %');
{
  const x = bruler(3);
  v('il reste du dioxygène (plus de 10 %)', x.e.o2 > 10, true);
  v('le dioxyde de carbone reste sous 5 %', x.e.co2 < 5, true);
  v('le dioxyde de carbone dépasse le seuil de l’eau de chaux', x.e.co2 > M.CO2_TROUBLE, true);
  v('0,7 volume de CO₂ par volume de dioxygène', M.RAPPORT_CO2, 0.7);
}

titre('Le défi (28 s) ne se gagne qu’avec la cloche de 4 L');
for (const vol of M.VOLUMES) {
  const x = bruler(vol, 40);
  v(vol + ' L : défi ' + (vol === 4 ? 'gagné' : 'perdu'), x.s.meilleurTemps >= M.DEFI, vol === 4);
}

titre('Le chrono ne compte que sous la cloche');
{
  const { e:p0, s:s0 } = neuf();
  M.allumerBougie(p0, s0);
  attendre(p0, s0, 40);
  v('40 s à l’air libre : le chrono reste à 0', p0.chrono, 0);
  v('40 s à l’air libre : meilleur temps nul', s0.meilleurTemps, 0);
  v('à l’air libre, la flamme ne s’éteint pas', p0.allumee, true);
  v('à l’air libre, l’air ne change pas', p0.o2, 21);
  M.poserLaCloche(p0, s0);
  attendre(p0, s0, 5);
  proche('posée sur la flamme, le chrono part de 0', p0.chrono, 5, 0.02);
  v('le défi n’est pas gagné en ajoutant le temps à l’air', s0.meilleurTemps < M.DEFI, true);
  // cloche posée sur une bougie éteinte : pas de chrono
  const q = neuf();
  M.poserLaCloche(q.e, q.s);
  attendre(q.e, q.s, 10);
  v('cloche sur une bougie éteinte : chrono arrêté', q.e.chrono, 0);
  v('cloche sur une bougie éteinte : pas de durée notée', q.s.temps.length, 0);
}

titre('On n’allume pas sous la cloche ; on ne change pas de cloche posée');
{
  const { e:p0, s:s0 } = neuf();
  M.poserLaCloche(p0, s0);
  const r = M.allumerBougie(p0, s0);
  v('allumer sous la cloche : refusé', r.ok, false);
  v('… pour la bonne raison', r.pourquoi, 'cloche');
  v('la bougie reste éteinte', p0.allumee, false);
  const c = M.prendreCloche(p0, s0, 4);
  v('changer de cloche posée : refusé', c.ok, false);
  v('le volume ne change pas', p0.volume, 2);
  M.leverLaCloche(p0);
  v('cloche levée : on peut changer', M.prendreCloche(p0, s0, 4).ok, true);
  v('… et la nouvelle est propre', p0.buee, 0);
  v('cloche levée : on peut allumer', M.allumerBougie(p0, s0).ok, true);
  v('rallumer une bougie allumée : refusé', M.allumerBougie(p0, s0).ok, false);
}

titre('Lever la cloche renouvelle l’air');
{
  const x = bruler(1);
  M.leverLaCloche(x.e);
  v('dioxygène revenu à 21 %', x.e.o2, 21);
  v('dioxyde de carbone revenu à 0,04 %', x.e.co2, 0.04);
  v('la buée reste sur le verre', x.e.buee > 0.5, true);
  v('on peut rallumer', M.allumerBougie(x.e, x.s).ok, true);
  M.poserLaCloche(x.e, x.s);
  attendre(x.e, x.s, 10);
  v('une deuxième extinction sous la même cloche', x.s.temps.length, 2);
  proche('elle dure encore 8 s', x.s.temps[1].duree, 8, 0.05);
}

titre('La mission 3 : deux cloches différentes, deux temps');
{
  const { e:p0, s:s0 } = neuf();
  M.prendreCloche(p0, s0, 1);
  M.allumerBougie(p0, s0); M.poserLaCloche(p0, s0); attendre(p0, s0, 10);
  v('première cloche mesurée', s0.premierVolume, 1);
  M.leverLaCloche(p0);
  M.prendreCloche(p0, s0, 4);
  v('une autre cloche', s0.autreCloche, true);
  M.allumerBougie(p0, s0); M.poserLaCloche(p0, s0); attendre(p0, s0, 40);
  v('deux volumes éteints', s0.volumesEteints.length, 2);
  v('le carnet garde les deux temps', s0.temps.length, 2);
  v('la grande cloche dure plus longtemps', s0.temps[1].duree > s0.temps[0].duree, true);
}

titre('La mission 4 : la jauge lue après l’extinction');
{
  const { e:p0, s:s0 } = neuf();
  M.allumerBougie(p0, s0); M.poserLaCloche(p0, s0);
  attendre(p0, s0, 5);
  v('lire pendant que la flamme brûle : refusé', M.releverJauge(p0, s0).ok, false);
  attendre(p0, s0, 15);
  const r = M.releverJauge(p0, s0);
  v('lire après l’extinction : accepté', r.ok, true);
  v('la valeur notée : 15 %', s0.releve, 15);
  M.leverLaCloche(p0);
  v('cloche levée, la jauge montre l’air de la pièce : refusé', M.releverJauge(p0, s0).ok, false);
  // Lever la cloche renouvelle l'air : la flamme ne « manque » plus de dioxygène.
  // Sinon, reposer la cloche sur la bougie éteinte puis toucher la jauge notait
  // « la flamme s'est éteinte à 21 % » : le contraire de ce que la mission enseigne.
  v('cloche levée : la cause « plus assez de dioxygène » est effacée', p0.cause, null);
  s0.releve = null;
  M.poserLaCloche(p0, s0);
  v('cloche reposée sur la bougie éteinte : 21 % sous le verre', p0.o2, M.O2_AIR);
  const r2 = M.releverJauge(p0, s0);
  v('extinction, lever, reposer, lire : refusé', r2.ok, false);
  v('refusé parce que la flamme ne s’est pas éteinte sous cette cloche', r2.pourquoi, 'pasEteinte');
  v('rien n’est noté dans le carnet', s0.releve, null);
  M.leverLaCloche(p0); M.allumerBougie(p0, s0); M.poserLaCloche(p0, s0);
  attendre(p0, s0, 20);
  v('après une nouvelle extinction : la lecture est acceptée', M.releverJauge(p0, s0).ok, true);
  v('et elle note 15 %', s0.releve, 15);
  // une bougie soufflée, elle, reste « soufflée » : c'est ce qui brûle qu'on a enlevé
  const { e:p1, s:s1 } = neuf();
  M.allumerBougie(p1, s1); M.soufflerFlamme(p1, s1);
  M.poserLaCloche(p1, s1); M.leverLaCloche(p1);
  v('une bougie soufflée reste « soufflée » quand on lève la cloche', p1.cause, 'combustible');
  M.poserLaCloche(p1, s1);
  v('cloche posée sur une bougie soufflée : la jauge ne se lit pas', M.releverJauge(p1, s1).ok, false);
}

titre('L’eau de chaux : le témoin reste limpide, puis elle se trouble');
{
  const { e:p0, s:s0 } = neuf();
  v('verser sans cloche : refusé', M.verserEauDeChaux(p0, s0).ok, false);
  M.poserLaCloche(p0, s0);
  M.verserEauDeChaux(p0, s0);
  v('le versement sous la cloche, sans flamme, est un témoin', p0.chaux.temoin, true);
  const ev = attendre(p0, s0, 30);
  v('le témoin reste limpide (air de la pièce, 0,04 %)', p0.chaux.trouble, 0);
  v('témoin noté', s0.temoinFait, true);
  v('évènement « témoin » une fois', ev.filter(k => k === 'temoin').length, 1);
  M.leverLaCloche(p0);
  M.allumerBougie(p0, s0);
  M.poserLaCloche(p0, s0);
  v('combustion après le témoin', s0.combustionApresTemoin, true);
  attendre(p0, s0, 16.2);
  v('la flamme s’est éteinte', p0.allumee, false);
  attendre(p0, s0, 4);
  v('l’eau de chaux du témoin se trouble sous la cloche', p0.chaux.trouble >= 0.5, true);
  v('trouble après le témoin', s0.troubleApresTemoin, true);
  // de l'eau de chaux neuve, après l'extinction : elle se trouble aussi
  M.verserEauDeChaux(p0, s0);
  v('versée après l’extinction : pas un témoin', p0.chaux.temoin, false);
  attendre(p0, s0, 4);
  v('versée après l’extinction : elle se trouble', p0.chaux.trouble >= 0.5, true);
  // trouble sans témoin : ne compte pas pour l'étape
  const q = bruler(2, 20);
  M.verserEauDeChaux(q.e, q.s);
  attendre(q.e, q.s, 5);
  v('sans témoin : le trouble ne valide pas l’étape', q.s.troubleApresTemoin, false);
  v('sous 2 % de dioxyde de carbone, pas de trouble', (() => {
    const z = neuf(); M.allumerBougie(z.e, z.s); M.poserLaCloche(z.e, z.s); M.verserEauDeChaux(z.e, z.s);
    attendre(z.e, z.s, 3);           // 2 L, 3 s : CO₂ ≈ 0,8 %
    return z.e.co2 < M.CO2_TROUBLE && z.e.chaux.trouble === 0;
  })(), true);
}

titre('La buée et le sulfate de cuivre');
{
  const x = bruler(2, 20);
  v('une combustion sous la cloche laisse de la buée', x.e.buee >= 0.6, true);
  v('poser le sulfate cloche posée : refusé', M.poserSulfate(x.e, x.s).ok, false);
  M.leverLaCloche(x.e);
  attendre(x.e, x.s, 0.1);
  v('buée vue cloche levée', x.s.bueeVue, true);
  const r = M.poserSulfate(x.e, x.s);
  v('sulfate posé sur la buée', r.ok && r.buee, true);
  const ev = attendre(x.e, x.s, 2);
  v('le sulfate bleuit sur la buée', x.s.sulfateBleu, true);
  v('évènement « bleu » une fois', ev.filter(k => k === 'bleu').length, 1);
  // le témoin : la cloche propre et sa poudre, posées sur la bougie éteinte
  const { e:p0, s:s0 } = neuf();
  M.poserSulfate(p0, s0);
  attendre(p0, s0, 5);
  v('sans buée, le sulfate reste blanc', p0.sulfate.bleu, 0);
  v('cloche levée : ce n’est pas encore le témoin', s0.sulfateBlanc, false);
  M.poserLaCloche(p0, s0);
  let evB = attendre(p0, s0, 1.5);
  v('cloche posée sur la bougie éteinte, 1,5 s : pas encore noté', s0.sulfateBlanc, false);
  evB = evB.concat(attendre(p0, s0, 1));
  v('2 s sans flamme ni buée : le témoin du sulfate est noté', s0.sulfateBlanc, true);
  evB = evB.concat(attendre(p0, s0, 5));
  v('évènement « blanc » une fois', evB.filter(k => k === 'blanc').length, 1);
  v('le témoin ne bleuit pas', p0.sulfate.bleu, 0);
  v('sans buée, la mission 6 n’est pas gagnée', s0.sulfateBleu, false);
  // la même poudre bleuit ensuite, quand la flamme a brûlé sous cette cloche
  M.leverLaCloche(p0); M.allumerBougie(p0, s0); M.poserLaCloche(p0, s0);
  const evC = attendre(p0, s0, 20);
  v('la poudre du témoin bleuit sous la flamme', s0.sulfateBleu && evC.indexOf('bleu') !== -1, true);
  // pas de témoin avec une flamme, ni avec une cloche qui a déjà couvert la flamme
  {
    const z = neuf(); M.poserSulfate(z.e, z.s); M.allumerBougie(z.e, z.s); M.poserLaCloche(z.e, z.s);
    attendre(z.e, z.s, 3);
    v('poudre sous la cloche avec la flamme : pas un témoin', z.s.sulfateBlanc, false);
    attendre(z.e, z.s, 30);          // la flamme s'éteint, la buée est là
    v('après la combustion : toujours pas un témoin', z.s.sulfateBlanc, false);
    const y = neuf(); M.allumerBougie(y.e, y.s); M.poserLaCloche(y.e, y.s); attendre(y.e, y.s, 1);
    M.leverLaCloche(y.e); M.soufflerFlamme(y.e, y.s); M.poserSulfate(y.e, y.s); M.poserLaCloche(y.e, y.s);
    attendre(y.e, y.s, 5);
    v('cloche qui a couvert la flamme 1 s : pas un témoin', y.s.sulfateBlanc, false);
    M.leverLaCloche(y.e); M.prendreCloche(y.e, y.s, 3); M.poserSulfate(y.e, y.s); M.poserLaCloche(y.e, y.s);
    attendre(y.e, y.s, 2.1);
    v('cloche propre prise sur l’étagère : le témoin est noté', y.s.sulfateBlanc, true);
  }
  // une cloche neuve n'a ni buée ni sulfate
  M.prendreCloche(x.e, x.s, 3);
  v('nouvelle cloche : sans buée ni poudre', x.e.buee === 0 && x.e.sulfate === null, true);
}

titre('Souffler : la flamme perd ce qui brûle, et repart à l’air libre');
{
  const { e:p0, s:s0 } = neuf();
  v('souffler une bougie éteinte : refusé', M.soufflerFlamme(p0, s0).ok, false);
  M.allumerBougie(p0, s0);
  M.poserLaCloche(p0, s0);
  v('souffler sous la cloche : refusé', M.soufflerFlamme(p0, s0).ok, false);
  M.leverLaCloche(p0);
  v('souffler à l’air libre : la flamme s’éteint', M.soufflerFlamme(p0, s0).ok && !p0.allumee, true);
  v('la cause est « ce qui brûle »', p0.cause, 'combustible');
  v('extinction au souffle notée', s0.extinctionSouffle, true);
  v('pas encore rallumée', s0.rallumeApresSouffle, false);
  M.allumerBougie(p0, s0);
  v('rallumée après le souffle', s0.rallumeApresSouffle, true);
  v('rallumer efface la cause', p0.cause, null);
}

titre('Le triangle du feu : un seul côté cassé à la fois');
{
  const x = bruler(1);
  v('étouffement : seul l’air manque', x.e.cause, 'air');
  const { e:p0, s:s0 } = neuf();
  M.allumerBougie(p0, s0); M.soufflerFlamme(p0, s0);
  v('souffle : seul ce qui brûle manque', p0.cause, 'combustible');
}

titre('La bougie raccourcit en brûlant');
{
  const { e:p0, s:s0 } = neuf();
  M.allumerBougie(p0, s0);
  attendre(p0, s0, 16);
  const perte = M.CIRE_NEUVE - p0.cire;
  v('elle a raccourci en 16 s', perte > 4, true);
  v('assez lentement pour rester crédible', perte < 12, true);
  attendre(p0, s0, 16);
  proche('deux fois plus de temps, deux fois plus de cire', M.CIRE_NEUVE - p0.cire, 2 * perte, 0.01);
  attendre(p0, s0, 600);
  v('elle ne descend jamais sous sa hauteur minimale', p0.cire, M.CIRE_MINI);
  const { e:q0, s:t0 } = neuf();
  attendre(q0, t0, 60);
  v('éteinte, elle ne raccourcit pas', q0.cire, M.CIRE_NEUVE);
  M.allumerBougie(p0, t0); M.soufflerFlamme(p0, t0);
  v('usée, elle est remplacée par une neuve au prochain allumage', M.allumerBougie(p0, t0).neuve && p0.cire === M.CIRE_NEUVE, true);
}

titre('La vigueur de la flamme suit l’air qui reste');
{
  const { e:p0, s:s0 } = neuf();
  v('éteinte : 0', M.vigueurFlamme(p0), 0);
  M.allumerBougie(p0, s0);
  v('air de la pièce : 1', M.vigueurFlamme(p0), 1);
  M.poserLaCloche(p0, s0);
  attendre(p0, s0, 8);
  const mi = M.vigueurFlamme(p0);
  attendre(p0, s0, 7.5);
  const fin = M.vigueurFlamme(p0);
  v('elle faiblit sous la cloche', mi < 1 && fin < mi, true);
  v('elle reste visible jusqu’au bout', fin >= 0.3, true);
}

titre('Le tri de la mission 7');
{
  // Tous les ordres sont permis, sauf celui de la réponse et son miroir. Avant,
  // deux étiquettes du même bac étaient toujours en diagonale (8 ordres sur 24) :
  // en connaître une donnait la place de l'autre.
  const cles = M.ETIQUETTES.map(x => x.cle), reponse = cles.join(), miroir = cles.slice().reverse().join();
  const bac = k => M.ETIQUETTES.find(x => x.cle === k).bac;
  const N = 22000, ordres = {}, motifs = {};
  let dansOrdre = 0, enMiroir = 0, memes = true;
  for (let i = 0; i < N; i++) {
    const L = M.melangerEtiquettes();
    if (L.join() === reponse) dansOrdre++;
    if (L.join() === miroir) enMiroir++;
    if (L.length !== 4 || !M.ETIQUETTES.every(x => L.includes(x.cle))) memes = false;
    ordres[L.join()] = (ordres[L.join()] || 0) + 1;
    const mo = L.map(k => bac(k) === 'disparait' ? 'D' : 'A').join('');
    motifs[mo] = (motifs[mo] || 0) + 1;
  }
  v('jamais dans l’ordre de la réponse (22 000 tirages)', dansOrdre, 0);
  v('jamais dans l’ordre inverse', enMiroir, 0);
  v('toujours les quatre étiquettes', memes, true);
  v('les 22 autres ordres sortent tous', Object.keys(ordres).length, 22);
  const mini = Math.min(...Object.values(ordres)), maxi = Math.max(...Object.values(ordres));
  v('aucun ordre n’est favorisé (chacun entre 3 % et 6 %)', mini > N * .03 && maxi < N * .06, true);
  // positions 1-2 sur la première ligne, 3-4 sur la seconde (téléphone tenu droit)
  v('deux étiquettes du même bac côte à côte : cela arrive', (motifs.DDAA || 0) > 0 && (motifs.AADD || 0) > 0, true);
  v('l’une sous l’autre : cela arrive', (motifs.DADA || 0) > 0 && (motifs.ADAD || 0) > 0, true);
  v('en diagonale : cela arrive', (motifs.DAAD || 0) > 0 && (motifs.ADDA || 0) > 0, true);
  const hasardFixe = () => .999;          // un hasard qui ne mélange rien : le repli n'est ni la réponse ni son miroir
  const repli = M.melangerEtiquettes(hasardFixe).join();
  v('un hasard bloqué ne rend pas la réponse', repli !== reponse && repli !== miroir, true);
  const { s:s0 } = neuf();
  let r = M.verifierTri(s0);
  v('rien de placé : pas juste', r.juste, false);
  v('rien de placé : quatre manquent', r.manquent.length, 4);
  M.placerEtiquette(s0, 'cire', 'apparait');
  M.placerEtiquette(s0, 'dioxygene', 'disparait');
  M.placerEtiquette(s0, 'co2', 'apparait');
  M.placerEtiquette(s0, 'eau', 'apparait');
  r = M.verifierTri(s0);
  v('une erreur sur la cire', r.erreurs.length === 1 && r.erreurs[0].cle === 'cire', true);
  v('expliquée par ce qu’on a vu', /raccourci/.test(r.erreurs[0].pourquoi), true);
  v('tri faux : mission pas gagnée', s0.triJuste, false);
  M.placerEtiquette(s0, 'cire', 'disparait');
  r = M.verifierTri(s0);
  v('tri juste', r.juste && s0.triJuste, true);
  v('deux essais comptés', s0.essaisTri, 2);
  for (const x of M.ETIQUETTES) v(x.nom + ' : une explication', x.pourquoi.length > 20, true);
}

/* ---- Les missions, extraites elles aussi de la simulation livrée ----
   Un robot suit la cible de l'étape en cours, d'où que l'élève parte : chaque
   geste désigné doit pouvoir se faire, et la mission doit se terminer. */
function extrait(debut, fin) {
  const a = src.indexOf(debut), b = src.indexOf(fin, a);
  if (a < 0 || b < 0) { console.log('Introuvable dans la simulation : ' + debut); process.exit(1); }
  return src.slice(a, b + fin.length);
}
const X = {};
vm.runInNewContext(src.slice(d, f) +
  ';var etat = paillasseNeuve(), suivi = suiviNeuf(); const fnb1 = n => String(Math.round(n * 10) / 10).replace(".", ",");' +
  extrait('const allumerPuisPoser = ', '\n];') +
  ';Object.assign(sortie,{MISSIONS,paillasseNeuve,suiviNeuf,allumerBougie,poserLaCloche,leverLaCloche,prendreCloche,soufflerFlamme,' +
  'verserEauDeChaux,poserSulfate,releverJauge,avancerTemps,placerEtiquette,verifierTri,ETIQUETTES,' +
  'neuve(){ etat = paillasseNeuve(); suivi = suiviNeuf(); return { e:etat, s:suivi }; }});',
  { sortie:X, Math, console });
const OUTIL_DE = { allumer:'allumer', cloche:'cloche', souffler:'souffler', flacon:'chaux', sulfate:'sulfate', etagere:'etagere', jauge:'jauge' };
// l'étape en cours (les étapes faites le restent), puis sa cible
function etapeDe(m, n) { while (n < m.etapes.length && m.etapes[n].test()) n++; return n; }
function diagDe(m) { const h = (m.diags || []).find(x => x.si()); return h ? (typeof h.msg === 'function' ? h.msg() : h.msg) : ''; }
// Le robot : il fait le geste que la cible désigne, sinon il attend. depart(e, s)
// met la paillasse dans l'état d'où l'élève part ; choix : ce que l'élève décide
// seul (la cloche du défi, le rangement des étiquettes).
function robot(i, depart, choix) {
  const m = X.MISSIONS[i], { e:et, s:su } = X.neuve();
  const journal = [], refus = [];
  if (depart) depart(et, su);
  let n = 0;
  for (let tour = 0; tour < 400; tour++) {
    n = etapeDe(m, n);
    if (n >= m.etapes.length) break;
    const c = m.etapes[n].cible();
    if (c && c !== 'verifier' && m.outils.indexOf(OUTIL_DE[c]) === -1) refus.push('cible sans outil : ' + c);
    let r = { ok:true };
    if (c === 'allumer') r = X.allumerBougie(et, su);
    else if (c === 'cloche') r = et.cloche ? X.leverLaCloche(et) : X.poserLaCloche(et, su);
    else if (c === 'souffler') r = X.soufflerFlamme(et, su);
    else if (c === 'flacon') r = X.verserEauDeChaux(et, su);
    else if (c === 'sulfate') r = X.poserSulfate(et, su);
    else if (c === 'etagere') r = X.prendreCloche(et, su, et.volume % 4 + 1);
    else if (c === 'jauge') r = X.releverJauge(et, su);
    else if (c === 'verifier') r = { ok:X.verifierTri(su).juste };
    else if (choix && choix(et, su, n)) r = { ok:true };
    if (c) journal.push(c);
    if (c && !r.ok) refus.push('étape ' + (n + 1) + ', geste refusé : ' + c + ' (' + r.pourquoi + ')');
    for (let k = 0; k < 15; k++) X.avancerTemps(et, su, 1 / 60);
  }
  return { finie:n >= m.etapes.length, etape:n, refus, journal, e:et, s:su, m };
}
// Ce que la cible ne dit jamais, parce que c'est la réponse : l'élève le décide.
const ranger = (et, su) => { for (const x of X.ETIQUETTES) X.placerEtiquette(su, x.cle, x.bac); return true; };
const CHOIX = {
  // mission 7 : ranger les quatre étiquettes
  6:(et, su, n) => n === 1 && ranger(et, su),
  // mission 9 : la flamme brûle, l'élève choisit comment l'éteindre (la cloche, puis le souffle)
  8:(et, su, n) => et.allumee && !et.cloche && (n === 0 ? X.poserLaCloche(et, su).ok : X.soufflerFlamme(et, su).ok),
  // mission 10 : la flamme brûle, l'élève choisit sa cloche (la plus grande) et la pose
  9:(et, su) => { if (!et.allumee || et.cloche) return false; if (et.volume !== 4) X.prendreCloche(et, su, 4); return X.poserLaCloche(et, su).ok; },
};
const bruleTout = (et, su) => { X.allumerBougie(et, su); X.poserLaCloche(et, su); for (let k = 0; k < 60 * 40; k++) X.avancerTemps(et, su, 1 / 60); };

titre('Les dix missions : la cible mène toujours au bout');
{
  v('dix missions', X.MISSIONS.length, 10);
  for (let i = 0; i < 10; i++) {
    const m = X.MISSIONS[i];
    v('mission ' + (i + 1) + ' : titre, outils, carnet, étapes, à retenir, astuce',
      !!(m.titre && m.outils.length && m.carnet.length && m.etapes.length >= 2 && m.retenir && m.indice), true);
    const r = robot(i, null, CHOIX[i]);
    v('mission ' + (i + 1) + ' : terminée en suivant la cible', r.finie, true);
    v('mission ' + (i + 1) + ' : aucun geste désigné n’est refusé', r.refus.join(' ; '), '');
  }
  v('la mission 4 pose la question', X.MISSIONS[3].titre, 'Reste-t-il du dioxygène ?');
  v('et ne donne la réponse qu’une fois réussie', /15 %/.test(X.MISSIONS[3].titreAcquis) && !/15/.test(X.MISSIONS[3].titre), true);
}

titre('Départs ratés : la cible et le diagnostic désignent un geste qui peut réussir');
{
  // d'où l'élève peut partir de travers, mission par mission
  const DEPARTS = [
    [1, 'cloche posée sur la bougie éteinte', (et, su) => X.poserLaCloche(et, su)],
    [2, 'cloche posée sur la bougie éteinte', (et, su) => X.poserLaCloche(et, su)],
    [3, 'extinction, cloche levée', (et, su) => { bruleTout(et, su); X.leverLaCloche(et); }],
    [3, 'extinction, cloche levée puis reposée', (et, su) => { bruleTout(et, su); X.leverLaCloche(et); X.poserLaCloche(et, su); }],
    [4, 'bougie allumée d’abord', (et, su) => X.allumerBougie(et, su)],
    [4, 'bougie allumée, cloche posée', (et, su) => { X.allumerBougie(et, su); X.poserLaCloche(et, su); }],
    [4, 'la bougie a brûlé sous la cloche avant le témoin', bruleTout],
    [4, 'eau de chaux versée pendant que la bougie brûle', (et, su) => { X.allumerBougie(et, su); X.poserLaCloche(et, su); X.verserEauDeChaux(et, su); }],
    [4, 'eau de chaux troublée, puis cloche levée et reposée', (et, su) => { bruleTout(et, su); X.verserEauDeChaux(et, su); for (let k = 0; k < 300; k++) X.avancerTemps(et, su, 1 / 60); X.leverLaCloche(et); X.poserLaCloche(et, su); }],
    [5, 'la bougie a brûlé sous la cloche avant le témoin', bruleTout],
    [5, 'buée, cloche levée, poudre posée dessus avant le témoin', (et, su) => { bruleTout(et, su); X.leverLaCloche(et); X.poserSulfate(et, su); }],
    [5, 'bougie allumée, cloche posée', (et, su) => { X.allumerBougie(et, su); X.poserLaCloche(et, su); }],
    [5, 'bougie allumée d’abord', (et, su) => X.allumerBougie(et, su)],
    [5, 'cloche posée sur la bougie éteinte, sans poudre', (et, su) => X.poserLaCloche(et, su)],
    [5, 'poudre posée, puis bougie allumée', (et, su) => { X.poserSulfate(et, su); X.allumerBougie(et, su); }],
    [5, 'la cloche a couvert la flamme une seconde', (et, su) => { X.allumerBougie(et, su); X.poserLaCloche(et, su); for (let k = 0; k < 60; k++) X.avancerTemps(et, su, 1 / 60); X.leverLaCloche(et); }],
    [7, 'cloche posée sur la bougie éteinte', (et, su) => X.poserLaCloche(et, su)],
    [8, 'bougie soufflée d’abord', (et, su) => { X.allumerBougie(et, su); X.soufflerFlamme(et, su); }],
    [8, 'cloche posée sur la bougie éteinte', (et, su) => X.poserLaCloche(et, su)],
    [9, 'défi tenté avec la cloche de 1 L', (et, su) => { X.prendreCloche(et, su, 1); bruleTout(et, su); }],
    [9, 'cloche posée sur la bougie éteinte', (et, su) => X.poserLaCloche(et, su)],
  ];
  for (const [i, nom, depart] of DEPARTS) {
    const r = robot(i, depart, CHOIX[i]);
    v('mission ' + (i + 1) + ', ' + nom + ' : terminée', r.finie, true);
    v('mission ' + (i + 1) + ', ' + nom + ' : aucun geste refusé', r.refus.join(' ; '), '');
  }
  // l'élève change de cloche après le témoin de la mission 6 : la cloche propre n'a plus de poudre
  {
    const temoinPuisAutreCloche = (e2, s2) => {
      X.poserSulfate(e2, s2); X.poserLaCloche(e2, s2);
      for (let k = 0; k < 130; k++) X.avancerTemps(e2, s2, 1 / 60);
      X.leverLaCloche(e2); X.prendreCloche(e2, s2, 1);
    };
    const m = X.MISSIONS[5], { e:et, s:su } = X.neuve();
    temoinPuisAutreCloche(et, su);
    v('mission 6, cloche changée après le témoin : étape 2', etapeDe(m, 0), 1);
    const r = robot(5, temoinPuisAutreCloche, null);
    v('mission 6, cloche changée après le témoin : terminée', r.finie, true);
    v('mission 6, cloche changée après le témoin : aucun geste refusé', r.refus.join(' ; '), '');
  }
  // les messages : ils nomment le geste que la cible désigne
  {
    const m = X.MISSIONS[4], { e:et, s:su } = X.neuve();
    X.allumerBougie(et, su);
    v('mission 5, bougie allumée d’abord : la cible est « souffler »', m.etapes[0].cible(), 'souffler');
    v('mission 5 : « souffler » fait partie des outils', m.outils.indexOf('souffler') !== -1, true);
    v('mission 5 : le message dit de souffler', /Souffle/.test(diagDe(m)), true);
    X.poserLaCloche(et, su);
    v('mission 5, flamme sous la cloche : la cible est de lever la cloche', m.etapes[0].cible(), 'cloche');
    v('mission 5 : le message dit de lever la cloche', /Lève la cloche/.test(diagDe(m)), true);
    for (let k = 0; k < 60 * 30; k++) X.avancerTemps(et, su, 1 / 60);
    v('mission 5, après la combustion : la cible n’est pas le flacon', m.etapes[0].cible(), 'cloche');
    v('mission 5 : le message explique pourquoi', /a brûlé sous cette cloche/.test(diagDe(m)), true);
    X.leverLaCloche(et); X.poserLaCloche(et, su);
    v('mission 5, air renouvelé : la cible est le flacon', m.etapes[0].cible(), 'flacon');
    v('mission 5, air renouvelé : plus de message', diagDe(m), '');
  }
  {
    const m = X.MISSIONS[3], { e:et, s:su } = X.neuve();
    bruleTout(et, su);
    v('mission 4, flamme éteinte sous la cloche : la cible est la jauge', m.etapes[2].cible(), 'jauge');
    X.leverLaCloche(et);
    v('mission 4, cloche levée : la cible est de rallumer', m.etapes[2].cible(), 'allumer');
    v('mission 4, cloche levée : le message le dit', /Refais une extinction/.test(diagDe(m)), true);
    X.poserLaCloche(et, su);
    v('mission 4, cloche reposée sur la bougie éteinte : la cible n’est pas la jauge', m.etapes[2].cible(), 'cloche');
    v('mission 4 : le message parle de l’air neuf', /air neuf/.test(diagDe(m)), true);
  }
  {
    const m = X.MISSIONS[5]; let { e:et, s:su } = X.neuve();
    v('mission 6 : le témoin d’abord (la cible est le pot)', m.etapes[0].cible(), 'sulfate');
    v('mission 6 : la première étape parle du témoin et de la bougie éteinte',
      /témoin/i.test(m.etapes[0].texte) && /bougie éteinte/.test(m.etapes[0].texte), true);
    v('mission 6 : « souffler » fait partie des outils', m.outils.indexOf('souffler') !== -1, true);
    X.poserSulfate(et, su);
    v('mission 6, poudre posée : la cible est de poser la cloche', m.etapes[0].cible(), 'cloche');
    v('mission 6, poudre posée, cloche levée : pas encore le témoin', etapeDe(m, 0), 0);
    X.poserLaCloche(et, su);
    v('mission 6, cloche posée sur la bougie éteinte : on regarde', m.etapes[0].cible(), null);
    v('mission 6, pendant le témoin : pas de message', diagDe(m), '');
    for (let k = 0; k < 130; k++) X.avancerTemps(et, su, 1 / 60);
    v('mission 6 : le témoin est fait, étape 2', etapeDe(m, 0), 1);
    v('mission 6, après le témoin : la cible est de lever la cloche', m.etapes[1].cible(), 'cloche');
    v('mission 6, après le témoin : pas de message', diagDe(m), '');
    // les départs de travers
    ({ e:et, s:su } = X.neuve());
    X.allumerBougie(et, su);
    v('mission 6, bougie allumée d’abord : la cible est « souffler »', m.etapes[0].cible(), 'souffler');
    v('mission 6 : le message dit de souffler', /Souffle la flamme/.test(diagDe(m)), true);
    X.poserLaCloche(et, su);
    v('mission 6, flamme sous la cloche : la cible est de lever la cloche', m.etapes[0].cible(), 'cloche');
    v('mission 6 : le message dit de lever la cloche', /Lève la cloche, puis souffle/.test(diagDe(m)), true);
    ({ e:et, s:su } = X.neuve());
    X.poserLaCloche(et, su);
    v('mission 6, cloche posée sans poudre : la cible est de la lever', m.etapes[0].cible(), 'cloche');
    v('mission 6 : le message parle de la poudre', /pas de poudre/.test(diagDe(m)), true);
    ({ e:et, s:su } = X.neuve());
    bruleTout(et, su); X.leverLaCloche(et);
    v('mission 6, cloche embuée avant le témoin : la cible est l’étagère', m.etapes[0].cible(), 'etagere');
    v('mission 6 : le message demande une cloche propre', /cloche propre/.test(diagDe(m)), true);
  }
}

titre('La progression sauvegardée');
{
  const lire = stocke => {
    const C = { progression:{ m:0, etape:0, faites:[], libre:false, maitrise:{} }, MISSIONS:{ length:10 },
      localStorage:{ getItem:() => stocke } };
    vm.runInNewContext(extrait('function chargerProgression() {', '\n}') + ';chargerProgression();', C);
    return C.progression;
  };
  let g = lire(JSON.stringify({ mission:4, faites:[0, 1, 2, 3], libre:false, maitrise:{ souviens:.5 } }));
  v('forme actuelle : la mission', g.m, 4);
  v('forme actuelle : les missions faites', g.faites.join(), '0,1,2,3');
  v('forme actuelle : la maîtrise', g.maitrise.souviens, .5);
  g = lire(JSON.stringify({ m:6, faites:[0, 1] }));
  v('ancienne forme « m » : la mission', g.m, 6);
  g = lire(JSON.stringify({ m:'libre', faites:[0, 1, 2] }));
  v('très ancienne forme m:"libre" : la paillasse libre', g.libre, true);
  v('très ancienne forme : la mission reste valable', g.m, 0);
  g = lire(JSON.stringify({ mission:3, libre:true }));
  v('paillasse libre : la mission en cours est gardée', g.libre === true && g.m === 3, true);
  g = lire(JSON.stringify({ mission:42, faites:[0, 'x', 2.5, 3, null] }));
  v('mission hors du parcours : ignorée', g.m, 0);
  v('missions faites : seuls les entiers sont gardés', g.faites.join(), '0,3');
  g = lire('{"mission":2,');
  v('sauvegarde abîmée : on repart du début, sans erreur', g.m === 0 && g.faites.length === 0 && g.libre === false, true);
  g = lire(null);
  v('aucune sauvegarde : on repart du début', g.m === 0 && g.faites.length === 0, true);
  g = lire(JSON.stringify({ mission:1, maitrise:'oups', faites:'non' }));
  v('champs du mauvais type : ignorés', g.m === 1 && g.faites.length === 0 && typeof g.maitrise === 'object', true);
}

console.log('\n' + p + ' vérifications passées, ' + e + ' échec(s).');
process.exit(e ? 1 : 0);
