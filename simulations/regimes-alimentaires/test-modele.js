/* Teste le modèle EXTRAIT DE LA SIMULATION LIVRÉE, entre ses deux marqueurs.

   Lancer :  node simulations/regimes-alimentaires/test-modele.js
   Le point cardinal : les OUTILS suffisent à annoncer le régime. Si ce n'est
   pas vrai dans le modèle, la simulation enseignerait un raisonnement faux. */
const vm = require('vm'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const d = src.indexOf('/*__DEBUT MODELE__*/'), f = src.indexOf('/*__FIN MODELE__*/');
const M = {};
vm.runInNewContext(src.slice(d, f) +
  ';Object.assign(sortie,{OUTILS,ANIMAUX,REGIMES,deduireRegime,indicesDe,convient,assortimentValide,animauxDuRegime,' +
  'ordreReserve,COMMANDES,essayerOutils,pasPour,tiroirMelange});',
  { sortie:M, Math, console });

let p = 0, e = 0;
const v = (n, r, a) => { const ok = typeof a === 'boolean' ? r === a : r === a;
  if (ok) p++; else { e++; console.log('  ECHEC ' + n + ' : attendu ' + a + ', obtenu ' + r); } };
const titre = t => console.log('\n— ' + t);

titre('Chaque animal a des outils connus et un régime connu');
for (const a in M.ANIMAUX) {
  const an = M.ANIMAUX[a];
  v(a + ' : régime déclaré valide', !!M.REGIMES[an.regime], true);
  v(a + ' : outils tous définis', an.outils.every(c => !!M.OUTILS[c]), true);
  v(a + ' : au moins un indice', M.indicesDe(a).length > 0, true);
}

titre('LE POINT CARDINAL : les outils annoncent le régime, pour TOUS les animaux');
for (const a in M.ANIMAUX) {
  const r = M.deduireRegime(M.ANIMAUX[a].outils, a);
  v(a + ' → ' + M.ANIMAUX[a].regime, r.regime, M.ANIMAUX[a].regime);
}

titre('Le cas de l’abeille : deux indices contraires, tranchés par l’outil principal');
v('sans l’animal, l’abeille est ambiguë',
  M.deduireRegime(M.ANIMAUX.abeille.outils).regime, null);
v('avec l’animal, le tube aspirateur du nectar l’emporte',
  M.deduireRegime(M.ANIMAUX.abeille.outils, 'abeille').regime, 'liquides');
// le guide SVT 6e : « deux mandibules en forme de cuillère, elles servent à
// broyer le pollen des fleurs » ; mâchoires et lèvres allongées : « un tube
// aspirateur du nectar ». Ce ne sont pas les mandibules du criquet.
v('l’abeille n’a pas les mandibules du criquet',
  M.ANIMAUX.abeille.outils.includes('mandibule'), false);
v('ses mandibules en cuillère broient le pollen', /pollen/.test(M.OUTILS.cuillere.sert), true);
v('son tube aspire le nectar', /nectar/.test(M.OUTILS.tube.sert), true);
v('aucun texte ne parle de cire', /cire/.test(JSON.stringify([M.OUTILS, M.ANIMAUX])), false);

titre('La vipère : une mâchoire très souple, qui ne se déboîte pas');
v('aucun nom ni usage ne dit « déboîte »', /déboît/.test(JSON.stringify(M.OUTILS)), false);

titre('Une pièce que tout le monde a ne conclut à rien');
v('les incisives ne sont l’indice d’aucun régime', M.OUTILS.incisive.signe, null);
v('les incisives seules ne concluent pas', M.deduireRegime(['incisive']).regime, null);
v('mais elles conviennent à un zoophage', M.convient('incisive', 'zoophage'), true);
v('et aussi à un phytophage', M.convient('incisive', 'phytophage'), true);

titre('L’adaptation : quel outil pour quel régime');
v('les carnassières ne conviennent pas à un phytophage', M.convient('carnassiere', 'phytophage'), false);
v('les molaires plates ne conviennent pas à un zoophage', M.convient('molaire', 'zoophage'), false);
v('le diastème convient à un phytophage', M.convient('diasteme', 'phytophage'), true);
v('la trompe ne convient pas à un zoophage', M.convient('trompe', 'zoophage'), false);

titre('Assortiments cohérents');
let A = M.assortimentValide(['incisive', 'canine', 'carnassiere'], 'zoophage');
v('lion : cohérent', A.coherent, true);
v('lion : suffisant', A.suffisant, true);
A = M.assortimentValide(['incisive', 'diasteme', 'molaire'], 'phytophage');
v('mouton : valide', A.ok, true);
A = M.assortimentValide(['incisive'], 'phytophage');
v('incisives seules : cohérent mais insuffisant', A.coherent && !A.suffisant, true);
A = M.assortimentValide(['canine', 'molaire'], 'phytophage');
v('canines + molaires : incohérent', A.coherent, false);

titre('Les trois régimes sont représentés');
for (const r in M.REGIMES)
  v(r + ' : au moins trois animaux', M.animauxDuRegime(r).length >= 3, true);

titre('L’escargot : sa mâchoire et sa radula (guide SVT 6e : « Radula et mâchoire des escargots »)');
v('l’escargot a une mâchoire cornée', M.ANIMAUX.escargot.outils.includes('machoire'), true);
v('l’escargot a une radula', M.ANIMAUX.escargot.outils.includes('radula'), true);
v('la mâchoire coupe la feuille', /coupe/.test(M.OUTILS.machoire.sert), true);
v('la radula râpe la feuille', /râpe/.test(M.OUTILS.radula.sert), true);

titre('Mission 9 : la réserve n’est jamais rangée dans l’ordre des bacs');
{
  const L = Object.keys(M.ANIMAUX), r = a => M.ANIMAUX[a].regime;
  let complet = true, lionTete = 0, troisSuite = 0;
  const ordres = new Set();
  for (let i = 0; i < 3000; i++) {
    const o = M.ordreReserve();
    if (o.length !== L.length || new Set(o).size !== L.length || !L.every(a => o.includes(a))) complet = false;
    if (o[0] === L[0]) lionTete++;
    if (o.some((a, k) => k >= 2 && r(a) === r(o[k - 1]) && r(a) === r(o[k - 2]))) troisSuite++;
    ordres.add(o.join());
  }
  v('les douze animaux, chacun une fois, à chaque tirage', complet, true);
  v('le lion n’est jamais en tête (3 000 tirages)', lionTete, 0);
  v('jamais trois animaux du même régime à la suite', troisSuite, 0);
  v('les tirages varient (plus de 2 900 ordres différents sur 3 000)', ordres.size > 2900, true);
}

titre('Mission 11 : trois animaux à équiper, des tiroirs où l’on peut se tromper');
v('trois commandes', M.COMMANDES.length, 3);
v('un régime différent pour chacune', new Set(M.COMMANDES.map(C => C.regime)).size, 3);
for (const C of M.COMMANDES) {
  const n = C.regime;
  v(n + ' : régime connu', !!M.REGIMES[C.regime], true);
  v(n + ' : la commande ne nomme aucun outil',
    Object.values(M.OUTILS).some(o => C.qui.toLowerCase().includes(o.nom.toLowerCase())), false);
  v(n + ' : six outils au plus dans le tiroir', C.tiroir.length <= 6, true);
  v(n + ' : chaque outil du tiroir existe', C.tiroir.every(c => !!M.OUTILS[c]), true);
  v(n + ' : chaque travail se fait avec un outil du tiroir', C.travaux.every(w => w.outils.some(c => C.tiroir.includes(c))), true);
  v(n + ' : les outils d’un travail conviennent au régime', C.travaux.every(w => w.outils.every(c => M.convient(c, C.regime))), true);
  const genants = C.tiroir.filter(c => !M.convient(c, C.regime));
  v(n + ' : au moins deux outils qui ne conviennent pas', genants.length >= 2, true);
  v(n + ' : pas de mandibules en cuillère (l’abeille se nourrit de liquides)', C.tiroir.includes('cuillere'), false);
  const juste = C.travaux.map(w => w.outils.find(c => C.tiroir.includes(c)));
  v(n + ' : un outil par travail suffit', M.essayerOutils(juste, C).ok, true);
  v(n + ' : le plateau vide ne mange pas', M.essayerOutils([], C).ok, false);
  v(n + ' : tout le tiroir à la fois échoue', M.essayerOutils(C.tiroir.slice(), C).ok, false);
  for (const c of genants) {
    const r = M.essayerOutils(juste.concat([c]), C);
    v(n + ' : ' + c + ' ajouté fait échouer, et il est nommé', !r.ok && r.genants.length === 1 && r.genants[0] === c, true);
    v(n + ' : ' + c + ' a une raison de gêner', M.pasPour(c, C.regime).length > 10, true);
  }
  for (const w of C.travaux) {
    const sans = juste.filter(c => !w.outils.includes(c)), r = M.essayerOutils(sans, C);
    v(n + ' : sans outil pour « ' + w.quoi + ' », il ne mange pas', !r.ok && r.manquants.includes(w), true);
  }
  const neutres = C.tiroir.filter(c => M.convient(c, C.regime) && !juste.includes(c));
  for (const c of neutres) v(n + ' : ' + c + ', qui ne gêne pas, ne fait pas échouer', M.essayerOutils(juste.concat([c]), C).ok, true);
  let tete = 0, meme = true;
  for (let i = 0; i < 2000; i++) {
    const t = M.tiroirMelange(C);
    if (C.travaux.some(w => w.outils.includes(t[0]))) tete++;
    if (t.length !== C.tiroir.length || !C.tiroir.every(c => t.includes(c))) meme = false;
  }
  v(n + ' : jamais un outil utile en tête du tiroir (2 000 tirages)', tete, 0);
  v(n + ' : le tiroir mélangé garde les mêmes outils', meme, true);
}
v('le diastème ne « broie » rien, même pour gêner', /broi/.test(M.pasPour('diasteme', 'zoophage')), false);

console.log('\n' + p + ' vérifications passées, ' + e + ' échec(s).');
process.exit(e ? 1 : 0);
