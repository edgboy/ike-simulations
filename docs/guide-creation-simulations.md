# Guide de création et d'intégration des simulations KONDO LABO

Ce guide explique comment créer une nouvelle simulation KONDO LABO, de l'idée à la mise en ligne.
Il est tiré de l'expérience des quatre premières simulations (circuit électrique, banc
d'optique, états de la matière, molécules 3D) et du [journal technique](journal-technique.md),
qui documente le *pourquoi* de chaque décision.

---

## 1. La philosophie KONDO LABO

Une simulation KONDO LABO n'est pas une animation à regarder : c'est un **laboratoire à manipuler**,
guidé par des missions. Trois principes pédagogiques non négociables :

1. **C'est le montage réel de l'élève qui valide** — jamais un QCM plaqué. L'élève construit,
   la physique calcule, la mission observe. Toute solution correcte est acceptée.
2. **De zéro à de bonnes bases** — l'élève qui n'a jamais vu la notion doit pouvoir réussir :
   mini-leçon avant chaque mission, outils débloqués progressivement, indices, coup de pouce
   automatique, diagnostics qui expliquent *pourquoi ça ne marche pas*.
3. **Aligné sur le programme** — vocabulaire officiel, symboles normalisés, notions dans
   l'ordre des SA (voir [programme-sa-pct.md](programme-sa-pct.md)). Chaque mission cible
   une SA identifiée.

## 2. La charte technique

| # | Règle | Vérification |
|---|-------|--------------|
| 1 | Une simulation = **un livrable autonome** (un fichier HTML) | double-clic → ça marche, sans internet |
| 2 | **Zéro dépendance réseau à l'exécution** ; bibliothèques autorisées si embarquées (voir §7 pour la 3D) | couper le wifi et recharger |
| 3 | Budget : **< 500 Ko en 2D, < 1,5 Mo en 3D** | taille du fichier |
| 4 | **Tactile d'abord** : Pointer Events, cibles ≥ 40 px, gestes simples (glisser, toucher, maintenir) | test sur un téléphone réel |
| 5 | **Physique correcte** : vraies formules, validées par des tests Node | `node test-xxx.js` |
| 6 | **Français du programme** : virgule décimale, vocabulaire des SA, interface et code commentés en français | relecture par un enseignant |
| 7 | **Thèmes clair et sombre**, préférence système respectée, choix mémorisé (clé commune `ike-theme`) | basculer et vérifier le canvas aussi |

**Une exception à la règle 7** : les simulations au **style jeu** (la SVT, §12) sont sombres
seulement. Leur scène est peinte pour un fond de nuit, et un fond clair la délaverait. Le bouton
🔊, qui coupe le son, y prend la place du bouton de thème.

## 3. Anatomie d'une simulation

Toutes les simulations partagent la même structure de fichier — ouvrez
`simulations/etats-matiere/index.html` comme référence :

```
<style>     en-tête · barre de mission · scène ·
            commandes · voiles (leçon, lexique, fin, liste) · visite · thème sombre
<body>      les mêmes blocs HTML, dans le même ordre
<script>
  1. MODÈLE        constantes physiques + fonctions pures (testables dans Node)
  2. ÉTAT & SUIVI  l'état manipulé par l'élève + compteurs pour les missions
  3. RENDU         canvas 2D (ou scène Three.js), palette de couleurs par thème
  4. INTERACTIONS  Pointer Events : glisser / toucher / maintenir
  5. MISSIONS      le parcours (données) + le moteur (copié tel quel)
  6. INFOS/FORMULE panneau 📐 en direct + lexique
  7. VISITE        présentation guidée de l'interface
  8. THÈME + DÉMARRAGE
```

Les simulations au style jeu gardent ce plan, avec deux blocs communs de plus : le thème et le
moteur des scènes peintes (§12).

**Le socle (à copier sans le modifier)** : moteur de missions, mini-leçons, diagnostics,
indices + coup de pouce, visite guidée, toasts, thème, splash, persistance. Environ 400 lignes
identiques d'une simulation à l'autre. **Ce qui change** : le modèle physique, le rendu,
le geste d'interaction, et les données pédagogiques (missions, leçons, lexique).

## 4. Créer une nouvelle simulation, pas à pas

### Étape 1 — Choisir le sujet dans le programme
Partir de [programme-sa-pct.md](programme-sa-pct.md) : quelle SA ? quel niveau ? quelle
notion est difficile à manipuler en vrai (coût du matériel, danger, invisible à l'œil) ?
C'est là qu'une simulation apporte le plus.

### Étape 2 — Définir le modèle physique
Écrire les **fonctions pures** du phénomène (entrées → sorties, sans DOM) :
- circuit : analyse nodale `G·v = i` ; optique : formules de conjugaison ;
  matière : courbe énergie→température avec paliers.
- Les écrire d'abord dans un fichier de test Node avec les valeurs théoriques attendues.
  *Aucune simulation ne se publie sans ses tests qui passent.*

### Étape 3 — Choisir le geste
Un seul geste principal, adapté au sujet et au tactile :
- **grille** (circuit) : glisser entre deux points — précis au doigt ;
- **banc continu** (optique) : glisser un objet le long d'un axe ;
- **maintenir** (matière) : appuyer longtemps = apporter de l'énergie ;
- **orbiter/toucher** (3D) : tourner la scène, toucher un objet.
Les gestes secondaires sont toujours les mêmes : *toucher pour sélectionner*,
*toucher un interrupteur/bouton pour basculer*.

### Étape 4 — Écrire le parcours (le cœur pédagogique)
10 à 12 missions, chacune = un seul petit concept. Pour chaque mission :

```js
{
  titre: 'Nom court et parlant',
  outils: ['ce', 'qui', 'est', 'débloqué'],   // progressif !
  etapes: [
    { texte: "Consigne impérative en une phrase, tutoiement.",
      test: () => /* prédicat sur l'état physique résolu */ },
  ],
  retenir: "La notion du programme en 2-3 phrases (c'est le cours !).",
  indice: "COMMENT faire, concrètement.",
  diags: [   // les erreurs classiques : POURQUOI ça ne marche pas
    { si: () => /* condition reconnaissable */, msg: "Explication + geste correctif." },
  ],
}
```

Règles d'or :
- une **étape** = un prédicat vérifiable par la physique (jamais « as-tu compris ? ») ;
- l'**indice** dit *comment*, le **diagnostic** dit *pourquoi ça bloque* — deux choses différentes ;
- la **leçon** (tableau `LECONS`, une entrée par mission) pose le vocabulaire *avant* de manipuler ;
- séquence type : notion nouvelle → manipulation guidée → variation → défi final ;
- toute **liste à classer ou à choisir est mélangée** à chaque départ et à chaque « recommencer »,
  avec des contraintes : jamais la réponse évidente en premier, jamais une longue série de la
  même catégorie. Sinon l'élève gagne en rangeant dans l'ordre (retour d'un testeur sur le tri
  des régimes). Le test du modèle vérifie ces contraintes sur des milliers de tirages ;
- l'état n'est pas effacé entre missions quand la continuité a du sens.

### Étape 5 — Le panneau 📐 et le lexique
- Le panneau montre **la formule du montage en cours avec les valeurs de l'élève substituées**
  et le calcul déroulé. C'est la meilleure façon d'apprendre à *utiliser* une formule.
- Le lexique : 10-15 termes techniques définis en langage collège, avec des exemples
  pris dans la simulation elle-même.

### Étape 6 — Assembler et tester
1. Copier la simulation la plus proche (2D : `etats-matiere` ; 3D : `molecules-3d`).
2. Remplacer modèle/rendu/interactions/données ; adapter la visite guidée (6 étapes).
3. Renommer les clés localStorage (`ike-<nom>-progression`, `ike-<nom>-visite`…).
4. Vérifier la syntaxe : extraire le `<script>` et `node --check`.
5. Lancer les tests physiques : `node scratchpad/test-<nom>.js` → tout doit passer.
6. Tester à la main : le parcours entier au doigt sur téléphone, les deux thèmes,
   la rotation d'écran, le mode hors-ligne (fichier copié seul).

### Étape 7 — Publier
```bash
# 1. Régénérer les fichiers téléchargeables — voir §10. À ne jamais sauter :
#    sans cela, ce qu'on télécharge n'est plus ce qui est en ligne.
node outils/jeu.js              # les blocs du style jeu, à l'identique partout — voir §12
node outils/testeur.js          # le bloc du mode testeur, à l'identique partout — voir §11
node outils/autonomiser.js
node outils/fiches.js
node outils/archiver.js

# 2. Publier
git add -A
git commit -m "vX.Y.0 — <résumé en français>"
git tag -a vX.Y.0 -m "<résumé>"
git push origin main --tags
gh release create vX.Y.0 --title "..." --notes "..."
```
Ajouter l'entrée au `CHANGELOG.md`, la carte sur `index.html` (accueil), la ligne au
`journal-technique.md` (les décisions et leurs raisons), et mettre à jour le numéro de
version affiché (splash + pied de page de l'accueil). GitHub Pages reconstruit seul (~1-2 min) ;
vérifier que la nouvelle URL répond.

## 5. Le moteur de missions en deux mots

`evaluerMission()` est appelée après **chaque action de l'élève** (ou ~6×/s pour les
simulations continues). Elle fait avancer les étapes dont le prédicat devient vrai
(dans l'ordre), affiche un diagnostic si rien n'avance, et à la fin de mission :
toast 🎉 → **2 secondes pour admirer le résultat** → panneau « À retenir » →
mission suivante (avec sa leçon). La progression est sauvegardée en localStorage ;
« Réinitialiser le parcours » remet tout à zéro **et relance la visite guidée**
(appareils partagés en classe).

## 6. Conventions françaises

- Virgule décimale : `valeur.toFixed(2).replace('.', ',')` ; signe moins typographique `−`.
- Unités avec espace : « 0,43 A », « 10 cm », « 62 °C ».
- Symboles normalisés du programme (schémas électriques, rayons de construction colorés).
- Tutoiement de l'élève, consignes impératives, une idée par phrase.

## 7. La 3D (Three.js embarqué)

- La bibliothèque est stockée dans `vendor/` (actuellement `three-r128.min.js`, ~590 Ko).
- Le code de la simulation vit dans `app.template.html` (lisible, versionné) avec le
  marqueur `/*__THREE_JS_ICI__*/` ; l'assemblage produit le fichier unique :
  ```bash
  node outils/embarquer.js simulations/<nom>/app.template.html vendor/three-r128.min.js simulations/<nom>/index.html
  ```
- Scène sobre : quelques dizaines de meshes, `MeshPhongMaterial`, 2 lumières,
  `pixelRatio` plafonné à 2, `alpha:true` pour hériter du fond du thème.
- Toujours afficher le **compteur FPS** dans le panneau infos : c'est notre instrument
  de mesure de la faisabilité sur les appareils réels du terrain.
- Gestes : un doigt = tourner, deux doigts = zoomer, toucher bref = sélectionner (Raycaster).

## 8. Intégration à une plateforme e-learning

Le format « un fichier autonome » garde toutes les portes ouvertes :
1. **Iframe** : `<iframe src=".../simulations/<nom>/index.html">` — zéro travail.
2. **Iframe + postMessage** *(à venir)* : événements `mission-reussie`, `parcours-termine`
   pour la traçabilité — à spécifier quand la plateforme sera choisie.
3. **SCORM/H5P** (si Moodle) : envelopper le fichier unique dans un paquet.
4. **Hors-ligne** : distribution par clé USB/WhatsApp du fichier, ou PWA côté plateforme.

## 9. Liste de contrôle avant publication

- [ ] Tests physiques Node : tout passe
- [ ] Parcours entier joué au doigt sur téléphone (et les indices/diagnostics déclenchés exprès)
- [ ] Thème sombre vérifié (interface **et** scène) ; pour le style jeu, le bouton 🔊 à la
      place du bouton de thème
- [ ] Style jeu : `node outils/jeu.js --verifier` passe, et chaque scène est photographiée en
      téléphone portrait, en téléphone paysage et sur ordinateur (§12)
- [ ] Style jeu : chaque étape qui attend un bouton de la rangée du bas le montre (`cible` ou
      `Jeu.montrerBouton`), au doigt sur téléphone **et** à la souris sur ordinateur ; l'indice se
      lit panneau replié (§12)
- [ ] Aucun emoji récent (Unicode 13 et après) : ils s'affichent en carré vide sur Windows 10 (§12)
- [ ] Hors-ligne : le fichier seul, wifi coupé
- [ ] Budget de taille respecté, **mesuré sur le fichier de `telechargement/`** : c'est lui qui voyage
- [ ] Contrôle de fraîcheur des fichiers téléchargeables passé, après le commit (§10)
- [ ] Mode testeur : `node outils/testeur.js --verifier` passe, et avec `?testeur` aucune carte
      n'est grisée (§11)
- [ ] Textes relus : vocabulaire du programme, virgules décimales
- [ ] CHANGELOG + carte d'accueil + journal technique + version affichée
- [ ] Tag git + release GitHub + site vérifié en ligne

## 10. Les fichiers téléchargeables

Le site sert les simulations avec une **feuille de polices partagée**
(`assets/polices.css` et ses `.woff2`). C'est le bon choix en ligne : le navigateur ne télécharge
les polices qu'une fois pour tout le catalogue. Mais un fichier envoyé seul par WhatsApp ou copié
sur une clé perd ces ressources — il fonctionne encore, rien n'y est cassé, mais il réclame un
fichier absent et retombe sur les polices du système.

`outils/autonomiser.js` produit donc, dans `telechargement/`, une version **réellement autonome**
de chaque simulation :

- les polices y sont embarquées en `data:`, **une seule fois chacune**. `assets/polices.css` n'a
  qu'un `@font-face` par famille : ce sont des polices **variables**, un fichier couvre toutes les
  graisses, et la plage (`font-weight:700 800`) laisse le navigateur régler la graisse demandée.
  Jusqu'à v4.56.0, quatre `@font-face` pour deux fichiers identiques deux à deux faisaient
  embarquer chaque police deux fois : 106 Ko de trop dans chaque fichier ;
- les **médias** de la simulation (photos, animations) sont rangés dans son dossier `medias/` et
  appelés par une chaîne entre guillemets, `'medias/nom.ext'`. En ligne, ils ne se chargent que
  lorsque l'élève les ouvre ; la version téléchargeable les embarque en `data:`. Une référence
  construite autrement (gabarit, concaténation) arrête l'outil ;
- le lien « retour au catalogue » est réécrit vers l'adresse du site, puisqu'il ne mène nulle part
  depuis un dossier de téléchargement ;
- l'outil **échoue** s'il reste la moindre référence `../../` : c'est le garde-fou ;
- les deux blocs du style jeu (§12) y sont **allégés**. Ils pèsent environ 135 Ko lisibles
  (85 Ko sans l'anatomie) ; l'allègement en retire environ 26 Ko, et sans lui respiration et
  alimentation dépasseraient les 500 Ko du budget. La source lisible reste dans `outils/jeu/` et
  dans la version en ligne.
- les fins de ligne sont ramenées à LF (voir plus bas).

**Ce que l'allègement retire, et rien d'autre.** Il est sûr par construction : il ne réécrit
aucune ligne de code, il ne fait qu'enlever des lignes entières et des espaces en bord de ligne.

- l'indentation et les espaces de fin de ligne, et les lignes vides ;
- dans le bloc JS, les lignes qui commencent par `//` (après les espaces) ; un `//` en fin de
  ligne de code reste ;
- les commentaires `/* … */` qui **commencent** une ligne et dont le `*/` **termine** une ligne ;
  un commentaire placé en milieu de ligne, ou suivi de code après sa fermeture, reste en entier.

Une ligne retirée laisse toujours un saut de ligne entre ses voisines : l'insertion automatique
des points-virgules ne change pas. Quand une ligne gardée laisse quelque chose ouvert (un gabarit
`` `…` ``, compté par le nombre d'accents graves ; un `/*` après le dernier `*/` de la ligne, y
compris dans une chaîne ou une expression régulière ; une barre oblique inverse en fin de ligne),
l'outil passe en **prudence** : il recopie les lignes suivantes telles quelles, indentation
comprise, jusqu'à la fermeture. Le pire cas est donc un fichier un peu plus lourd, jamais un code
changé. Dernier garde-fou : le bloc JS allégé doit se compiler (`vm.Script`), sinon l'outil
s'arrête avec un message au lieu de publier.

Une seule limite : un accent grave isolé dans un commentaire `//` de fin de ligne fausse le compte
des gabarits. Un gabarit écrit sur plusieurs lignes reste donc **déconseillé** dans `outils/jeu/` ;
s'il le faut, ne pas mettre d'accent grave dans les commentaires de fin de ligne qui le précèdent.

`outils/archiver.js` en fait une archive unique pour l'enseignant qui veut tout emporter : les
simulations et leurs fiches. Le ZIP est écrit à la main — le dépôt n'a aucune dépendance npm et
n'a pas à en gagner une. Chaque entrée porte la même date fixe, le 1er janvier 2027 (`DATE_DOS`),
pour que deux constructions du même contenu donnent la même archive. Les poids relevés partent
dans `telechargement/tailles.json`, que le catalogue lit pour les annoncer. Recopiés à la main
dans la page, ils auraient menti dès la version suivante.

**Les fins de ligne.** Le dépôt stocke les sources en LF, mais Git pour Windows
(`core.autocrlf=true`) les remet en CRLF dans la copie de travail, et un éditeur peut mélanger les
deux. Depuis la v4.53.0, `autonomiser.js` et `fiches.js` ramènent tout à LF en lisant les sources :
une même source produit les mêmes fichiers, octet pour octet, sur toutes les machines. Les fichiers
de `telechargement/` sont marqués `-text` dans `.gitattributes`, et Git les garde tels quels.
Avant, les seize simulations hors SVT sortaient avec des fins mélangées ; la première régénération
les a passées en LF, 2 à 3 Ko de moins chacune, sans autre changement.

**Le piège à connaître** : ces fichiers sont des copies. S'ils ne sont pas régénérés à chaque
publication, on télécharge une version périmée sans que rien ne le signale. Le contrôle tient en
une ligne, à passer après le commit et avant de taguer. Il régénère les simulations, les fiches
et l'archive, puis demande à Git si quelque chose a bougé dans `telechargement/`, fichiers
nouveaux compris :

```bash
node outils/autonomiser.js && node outils/fiches.js && node outils/archiver.js \
  && test -z "$(git status --porcelain telechargement/)" \
  && echo "à jour" || echo "PÉRIMÉ — fichiers régénérés (ou outil en échec, lire au-dessus)"
```

`git diff --quiet` ne suffisait pas : il ne voit pas un fichier encore jamais commité, comme la
version téléchargeable d'une nouvelle simulation.

Vérification faite en v4.48.0 : chaque fichier copié **seul** dans un dossier vide, ouvert, et
contrôlé au protocole DevTools — **aucune requête ne sort du fichier**, les polices de la charte
sont chargées, la scène répond.

### La fiche pédagogique (v4.51.0)

`outils/fiches.js` produit, à côté de chaque simulation, une **fiche d'une page** : la situation
d'apprentissage couverte, les missions avec ce que chacune fait retenir, le lexique, et les erreurs
que le niveau « pièges » du quiz vise. Elle s'imprime, et elle part dans l'archive avec la
simulation.

Elle est **extraite de la simulation**, jamais écrite à la main. Les données existent déjà —
`MISSIONS`, `LEXIQUE`, `BANQUE`, l'en-tête de SA. Écrite à part, elle mentirait dès la version
suivante ; ce dépôt a assez d'exemples de divergence pour qu'on s'en méfie.

**Comment l'extraction fonctionne, et pourquoi elle est sûre** : on isole la déclaration
`const MISSIONS = [...]` et on l'évalue dans un bac à sable. Les prédicats (`ok`, `gagne`) parlent
de variables inconnues là-bas, mais ce n'est pas un problème : on les **définit** sans jamais les
**appeler**, et le corps d'une fonction n'est évalué qu'à l'appel. Seules les données littérales
sont réellement lues.

**Trois générations cohabitent**, et l'outil les accepte toutes plutôt que d'imposer un format aux
dix-neuf fichiers déjà livrés :

| | Lexique | But de la mission | Bilan |
|---|---|---|---|
| génération récente | `['mot', 'déf']` | `but` | `retenir` |
| premières simulations | `{ mot, def }` | *aucun* → première étape | `retenir` |
| atelier de molécules | `{ t, d }` | `sousTitre` | *aucun* → la fiche le dit |

**Une simulation pour plusieurs classes** (« Banc d'optique », v4.59.0) : si le modèle déclare
`PARCOURS = { '5e': { nom, sa, titre, missions:[indices] }, … }`, la fiche écrit, sous le titre du
parcours, quelles missions vont à quelle classe. Le repère de classe se lit dans la balise
`<div class="sous">` de l'en-tête, même si elle porte un identifiant.

Les polices ne sont **pas** embarquées dans les fiches, contrairement aux simulations : une fiche
est un document de texte, la police du système lui convient, et embarquer 108 Ko dans chacune
alourdirait l'archive de deux mégaoctets pour un gain nul.

## 11. Le mode testeur

Un testeur qui doit vérifier la mission 9 n'a pas à rejouer les huit premières à chaque fois. Le
**mode testeur** ouvre tout — chaque mission, l'exploration libre (Expérimenter) et le quiz
(M'exercer) — dans toutes les simulations du catalogue.

- **L'activer** : ajouter `?testeur` à l'adresse du catalogue ou d'une simulation, par exemple
  `https://edgboy.github.io/ike-simulations/?testeur`. Le site s'en souvient (clé `ike-testeur` du
  localStorage, partagée par toutes les pages du site) ; les simulations ouvertes ensuite depuis le
  catalogue sont donc ouvertes elles aussi.
- **Le reconnaître** : un onglet violet 🧪 sur le bord gauche de l'écran, et la phrase « Mode
  testeur : toutes les portes sont ouvertes » sous l'écran d'accueil.
- **Le couper** : toucher l'onglet 🧪 puis « Quitter », ou ouvrir une adresse avec `?testeur=0`.
- **Ce qu'il ne fait pas** : il n'invente aucune réussite. Seules les missions réellement
  terminées s'enregistrent, et Expérimenter comme M'exercer se referment quand le mode est coupé.
  Une seule trace subsiste : les simulations qui retiennent la mission en cours (famille
  `ouverte = i <= etat.mission` ci-dessous) laissent ouvertes, ensuite, les missions jusqu'à la
  dernière visitée. Sur un appareil d'élève, « Réinitialiser le parcours » efface tout.

**Côté code**, le bloc commun vit dans `outils/mode-testeur.html` : il définit la constante
`TESTEUR` et pose l'onglet. `node outils/testeur.js` le recopie à l'identique dans le catalogue et
dans chaque simulation, entre deux balises `MODE TESTEUR`, juste avant le premier `<script>` — il
ne faut jamais le modifier dans une simulation, mais dans `outils/mode-testeur.html`. Chaque
simulation n'a plus qu'à lire `TESTEUR` dans ses fonctions de verrou :

| Famille de code | Où lire `TESTEUR` |
|---|---|
| `deverrouillee(i)` (alambic, lampe, marmites, pollution, premiers pas, tam-tam) | `deverrouillee`, `accueilOuvert`, `carteExercer`, et les gabarits `${(TESTEUR \|\| etat.faites.length === MISSIONS.length) …}` de la liste |
| `ouverte = i <= etat.mission` (SVT, glace, bougie, triangles, données) | `ouverte`, `carteLibre`, `carteExercer`, `accueilOuvert` |
| `missionDeverrouillee(i)` (circuit, combustions, états, optique, transformations) | `missionDeverrouillee`, `accueilOuvert` |
| molécules 3D | `experimenterDebloque` |

Une **nouvelle simulation** copiée sur une ancienne hérite de ces lignes ; il suffit de vérifier
que `node outils/testeur.js --verifier` passe : il échoue si un fichier porte le bloc sans qu'aucun
verrou ne lise `TESTEUR` (l'onglet s'afficherait sans rien ouvrir).

L'outil **garde les fins de ligne** du fichier qu'il touche, comme `outils/jeu.js` (§12). Dans le
dépôt, les sources sont toutes en LF. C'est la copie de travail qui change : Git pour Windows
(`core.autocrlf=true`) passe les fichiers en CRLF à chaque clone ou checkout, et un éditeur peut
y mêler des lignes en LF. Un bloc déjà posé garde les fins qu'il a ; une première pose prend celles
qui dominent dans le fichier. Sans cela, `--verifier` voyait périmé, sur une copie Windows, un bloc
identique au caractère près, à la fin de ligne près.

## 12. Le style jeu (SVT)

Depuis décembre 2026, les trois simulations de SVT (« Le repas de la journée », « Les outils pour
manger », « Tous respirent ») ont un **style jeu** : une scène peinte plein écran, une caméra qui
cadre ce qu'on regarde, des zones à toucher posées sur l'image, des sons et des étoiles par mission.
Le reste de la charte ne bouge pas. Chaque simulation reste un fichier unique, hors ligne, sans
image ni WebGL : tout est peint en Canvas 2D au démarrage, et tourne sur un Android d'entrée de
gamme. Le moteur pédagogique (missions, étapes, indices, quiz, fiche) n'a pas changé ; seuls la
scène et l'habillage ont changé.

### Le code commun

Il vit dans `outils/jeu/` :

| Fichier | Rôle |
|---|---|
| `theme.css` | panneaux de verre, boutons, fenêtres — sombre seulement |
| `peinture.js` | la boîte à outils du peintre : toiles, dégradés, modelé, estompage des bords, cache des images peintes |
| `anatomie.js` | la maquette du torse humain, pour les simulations qui en ont besoin |
| `moteur.js` | la scène plein écran, la caméra, les zones à toucher, les effets, le son synthétisé |

`node outils/jeu.js` le recopie dans chaque simulation, comme le mode testeur : entre les balises
`/* ▼ THÈME JEU … */` et `/* ▲ fin du thème jeu */` dans le `<style>`, entre `/* ▼ MOTEUR JEU … */`
et `/* ▲ fin du moteur jeu */` dans un `<script>`. **On ne modifie jamais ces blocs dans une
simulation**, mais dans `outils/jeu/`. La liste `SIMULATIONS` de l'outil dit ce que chaque
simulation embarque ; « Les outils pour manger » se passe de l'anatomie, soit 50 Ko de moins.
`node outils/jeu.js --verifier` échoue si un bloc est périmé. Comme `outils/testeur.js` (§11),
l'outil garde les fins de ligne que le bloc a déjà dans le fichier : une copie de travail Windows
en CRLF n'est pas déclarée périmée, et la mise à jour n'y pose pas un bloc en LF.

**Convertir une simulation** : poser à la main les balises vides (voir `respiration`), l'ajouter à
`SIMULATIONS`, lancer l'outil, puis écrire les scènes. Les déclarations `const MISSIONS = [`,
`LEXIQUE` et `BANQUE` restent en début de ligne et lisibles, car `outils/fiches.js` les y cherche.

### Le contrat d'une scène

La simulation démarre le moteur une fois, avec
`Jeu.demarrer({ canvas, zones, cadre, hud: () => [$('colonne'), document.querySelector('main')] })`.
Le moteur mesure la place que laissent les panneaux du `hud` et y cadre la scène. À chaque
changement d'état, la simulation lui confie la scène voulue : `Jeu.monter(scene); Jeu.majZones();`.
Une scène est un objet ; l'en-tête de `outils/jeu/moteur.js` en donne le détail.

| Champ | Rôle |
|---|---|
| `cadre` | `[x0, y0, x1, y1]`, ce qui doit rester visible (ou une fonction de l'état) |
| `ambiance` | le décor du fond : `nuit`, `labo`, `eau`, `micro`, `terre`, `repas` |
| `peindre(F)` | peint les images fixes à la finesse `F` ; rappelé quand le zoom change de plus de 25 % |
| `maj(dt, t)`, `dessiner(g, t)` | l'animation, puis le dessin, à chaque image |
| `zones()` | ce qu'on peut toucher : `{ id, nom, x, y, w, h }` ou `{ id, nom, x, y, r }`, et `sur()` |
| `entrer`, `sortir`, `zonesMobiles` | facultatifs |

Les zones sont de **vrais boutons** HTML : on les atteint au clavier, les lecteurs d'écran les
lisent et la visite guidée peut les montrer. La dernière de la liste passe au-dessus des autres
à l'image. Dans le tri des régimes, les paniers viennent donc d'abord, les jetons ensuite.

### Ce que le moteur fait seul

La simulation n'a rien à écrire pour ces comportements ; il faut seulement les connaître.

- **Zones qui se chevauchent.** Une zone trop petite est grossie à 44 px pour le doigt, sans
  sortir de la place libre : au bord d'un panneau, son bouton peut donc rester plus petit. Quand
  deux boutons grossis se recouvrent, un toucher ou un clic ne va pas au bouton du dessus. Le
  moteur mesure où tombe le doigt dans chaque zone, en proportion de sa **forme réelle** (0 au
  centre, 1 au bord). Parmi les zones dont la forme contient le doigt, une zone bien plus petite
  que les autres l'emporte : un médaillon posé dans un bac, une dent sur une mâchoire. Entre zones
  de taille voisine (2,5 fois au plus), c'est celle où le doigt est le plus au cœur : avant, la
  plus petite gagnait toujours, et des testeurs obtenaient la mâchoire en touchant le crochet. Si
  aucune forme ne contient le doigt, c'est la zone la plus proche, toujours en proportion de sa
  taille. Le clavier (Entrée, Espace) et les `el.click()` de la visite guidée visent
  toujours le bouton lui-même. Conséquence pour les essais : `elementFromPoint` ne dit plus quelle
  zone reçoit le toucher ; il faut de vrais touchers et regarder l'effet.
- **La rangée de boutons du bas** (`#liste-outils`). Au doigt, elle glisse de côté. À la souris,
  la molette verticale la fait défiler, et une barre fine apparaît avec un pointeur fin. Des
  flèches ‹ › se montrent au bord tant que des boutons sont cachés de ce côté ; un toucher fait
  défiler de 70 % de la largeur. Elles sont ajoutées dans `#outils`, après la liste, et non dedans.
- **Montrer un bouton caché** : `Jeu.montrerBouton(el)` fait glisser la rangée pour centrer `el`
  s'il est caché, coupé ou sous une flèche. Elle ne fait rien si `el` est déjà visible ou hors de
  la rangée. **Règle** : quand l'étape attend un bouton de la rangée, lui donner une `cible`, ou
  appeler `Jeu.montrerBouton` après le rendu. Sur un téléphone, le bouton utile est souvent hors
  champ, et l'élève ne le trouve pas.
- **L'indice, panneau replié.** Sous 880 px de large (téléphone en portrait ou en paysage),
  l'indice `.m-indice` reste visible quand le panneau de mission est replié, en petit : 12 px,
  environ deux lignes et demie, défilement au-delà. Pour le montrer, il suffit de
  `$('m-indice').hidden = false` ; **ne pas déplier le panneau** pour cela, il cacherait la scène.
- **La boucle s'arrête** quand l'onglet est caché ou qu'une fenêtre `.voile` porte la classe
  `visible` (accueil, aide, lexique, missions, quiz…). Elle dessine une dernière image, puis
  repart seule quand la fenêtre se ferme ou que l'onglet revient. Pendant l'arrêt, animations,
  popups et confettis sont gelés : aucune règle du jeu ne doit attendre la fin d'une animation
  sous une fenêtre. La reprise n'observe que les `.voile` présentes au démarrage : ouvrir et
  fermer les fenêtres existantes par leur classe, ne pas en créer après `Jeu.demarrer`. La
  visite guidée (`#visite`) n'est pas une `.voile` : la scène reste animée dessous.
- **Le son.** Rien n'est créé tant que le son est coupé. Le contexte audio est suspendu quand on
  coupe le son ou que l'onglet est caché. Le souffle, seul son continu, se tait quand la fenêtre
  perd le focus, quand la page est quittée et quand la boucle s'arrête.

**Un écart assumé avec la charte du README** (« redessin seulement si nécessaire ») : une scène du
style jeu est **animée en continu tant qu'elle est visible**. Le jeu passe par là : le torse
respire, le décor dérive, les animaux bougent, la réponse à un geste est une animation. Une scène
figée paraîtrait cassée. Le coût reste tenu par trois choses. La qualité baisse seule, en deux
paliers, sur un appareil qui peine (sous 42 puis 24 images par seconde, comptées sur une fenêtre
de temps et non en moyenne image par image). La boucle dort dès
qu'une fenêtre couvre la scène ou que l'onglet est caché. Le son n'existe pas tant qu'il est
coupé. Les autres simulations gardent la règle du README.

### Ce que les conversions ont appris

- **Le téléphone en portrait a sa propre disposition.** On y entre quand la place libre a un
  rapport largeur/hauteur inférieur à 0,95 ; on n'en sort qu'au-dessus de 1,1. Sans cet écart, un
  clavier qui s'ouvre ou une barre d'adresse qui se replie fait osciller la mise en page. La scène
  retient la disposition qu'elle a peinte et repeint si elle change. Le bilan qui s'ouvre réduit
  la place libre : la disposition ne bouge pas tant qu'un bilan ou une fenêtre couvre la scène
  (`choixDisposition` dans « Les outils pour manger »). Mais ne figez pas le choix à la première
  mesure : elle tombe avant que le carnet ne s'affiche, et un petit téléphone (360 × 640) se
  croyait alors en portrait dans une place en réalité large. La lampe de poche, elle, suit la
  forme de l'écran lui-même (debout s'il est tenu droit) : la place libre qui change ne la fait
  jamais basculer, et elle se tient de la même façon à chaque visite.
- **Le plan de mission ne doit pas écraser la scène.** Sur un téléphone tenu droit, il s'empile
  au-dessus d'elle. Ouvert avec toutes ses étapes, il ne laissait à la lampe qu'une bande de
  94 px sur un écran de 360 × 640. Il ne s'ouvre donc au début d'une mission que s'il reste au
  moins 300 px de scène (`resteDeLaPlace` dans la lampe) ; sinon il reste replié, l'étape en
  cours visible. Les simulations de SVT le replient d'office sur téléphone.
- **Les décors débordent du cadre et s'estompent** sur les bords (`estomper`) : un écran plus
  large que prévu ne montre jamais une coupure nette.
- **Rien ne sort de la place libre.** Retour sur la lampe de poche : l'établi filait sous les
  panneaux et jusqu'au bord de l'écran, il « dépassait du plan ». La scène de la lampe borne
  maintenant tout son dessin à `J.libre`, par une découpe aux coins arrondis. Elle peint son
  établi à la largeur que la caméra montrera (`J.camCible`), avec des bouts qui s'effacent avant
  le bord. Ses textes glissent juste assez pour rentrer dans la vue, et le mètre ruban n'apparaît
  qu'avec la lumière, quand la caméra recule pour le montrer. Le banc d'essai dessine la scène
  seule sur une toile transparente, sans la découpe : aucun pixel ne doit tomber hors de la place
  libre, sur onze tailles d'écran.
- **Pas d'emoji récent.** Ceux d'Unicode 13 et après (🪰 🫙 🪣 🪵 🪞 🪢…) s'affichent en carré
  vide sur Windows 10 et les vieux Android. Dans les listes, la scène peint elle-même ses
  **vignettes** (`imageAnimal`, `imageOutil` dans « Les outils pour manger ») ; sinon, prendre un
  emoji ancien.
- **Le texte de la scène reste lisible à tous les zooms** :
  `lisible(base, mini) = max(base, mini / J.cam.e)` lui garde une taille minimale à l'écran.
  Cette taille change à chaque image quand la caméra glisse : un texte qu'il faut mesurer se
  mesure donc à la taille 100, puis à la règle de trois, sinon chaque image ajoute une entrée au
  cache de `J.mesurer`. Une étiquette (`J.etiquette` mesure elle-même) prend sa taille sur
  `J.camCible`, arrondie.
- **Ce qui bouge se peint en couches.** Un crâne de mammifère tient en trois toiles : la boîte
  crânienne, la mandibule (tournée autour de son articulation), puis la face (arcade
  zygomatique, orbite, dents du haut). La mâchoire s'ouvre entre elles, sans trou ni chevauchement.
- **Le matériel montré est proche de celui de la classe.** Le torse est celui des maquettes
  d'anatomie. Pour la SA2, le guide fait observer des crânes osseux, disséquer les pièces buccales
  du criquet, puis observer au microscope les outils des mangeurs de liquides. Dans la simulation,
  les crânes sont donc posés sur un socle de collection. Les petits animaux sont vus dans un champ
  rond éclairé, avec une bague de métal, comme sous une loupe binoculaire ou un microscope.
- **Une vraie photo de personne** (un enfant malade dans « Le repas de la journée ») se choisit
  avec l'équipe : une personne habillée et calme, jamais une image choquante. Sa légende ne dit que
  ce que la source en dit et ce qu'on voit sur l'image, avec les mots du guide. Licence vérifiée à
  la source, crédit complet (auteur, licence et son lien, source, « image réduite »). Elle ne
  s'ouvre jamais seule : un bouton du bilan la propose. La visionneuse du repas (`PHOTOS`,
  `ouvrirPhotos`) sert de modèle.
- **Une étape peut désigner une cible qui dépend de l'état** : `cible: e => …`. Mais une cible
  ne désigne **jamais une réponse**, seulement un bouton d'action (« Essayer », « Animal
  suivant »). Dans l'ancienne mission 11 des régimes, toucher le régime faisait clignoter l'outil
  attendu : l'élève ne pouvait plus se tromper, donc plus apprendre (retour d'un testeur). Une
  mission où l'on compose une réponse se joue par essais : l'essai raté dit ce qui gêne et ce qui
  manque, en parlant de l'animal (« Or il ne mange pas de végétaux. ») ; le même essai refait ne
  compte qu'une fois.
- **Le script des scènes s'exécute avant le script principal.** Une scène ne lit les tables du
  modèle (`ANIMAUX`, `COMMANDES`) qu'au moment de peindre ou de répondre, jamais à sa création :
  à ce moment-là, elles n'existent pas encore.
- **Une animation ne survit pas à une remise à zéro.** Le moteur met les animations en pause
  sous une fenêtre, puis les reprend. Dans « Combustions vives », l'allumette encore en vol quand
  l'élève touchait « Terminer » reprenait dans la mission suivante, sur une paillasse neuve :
  erreur, puis écran figé jusqu'au rechargement. La scène tient donc un compteur de génération,
  augmenté à chaque remise à zéro (`recaler`). Chaque animation garde le sien et abandonne, étape
  et fin, s'il a changé. Le moteur, lui, ne s'arrête plus sur une erreur de scène : il retire
  l'animation fautive et relance l'erreur à part, pour qu'elle reste visible dans la console.
- **Une explication s'efface avec sa cause.** « Éteinte : plus assez de dioxygène » restait
  affiché après la levée de la cloche, à côté d'une jauge revenue à 21 %. L'élève pouvait même
  faire noter « éteinte à 21 % de dioxygène » et gagner la mission. Quand un geste change le
  monde (lever la cloche renouvelle l'air), il efface aussi ce qui n'est plus vrai.
- **Un réactif a son témoin, et le témoin est une étape.** L'eau de chaux reste limpide dans
  l'air de la pièce avant de se troubler après la flamme. Le sulfate de cuivre reste blanc sur
  une cloche sèche avant de bleuir sur la buée. Sans témoin, l'élève ne peut pas dire ce que la
  flamme a changé.
- **Un mélange se compte.** Interdire « l'ordre de la réponse » ligne par ligne et colonne par
  colonne ne laissait que 8 ordres sur 24 au tri des combustions, toujours en diagonale : savoir
  où va une étiquette donnait les trois autres. Le test du modèle tire des milliers de mélanges
  et compte les motifs : tous doivent sortir.
- **Une question ne se devine pas à sa forme.** À compter avant de publier : la bonne réponse
  est-elle la plus longue ? Les pièges se répondent-ils tous par « Non » ? Dans les combustions,
  30 bonnes réponses sur 43 étaient les plus longues, et les sept pièges étaient des « Non ».
  Une mauvaise réponse porte une fausse raison, à peu près de la même longueur que la bonne,
  tirée d'une idée fausse d'élève.
- **Deux annonces ne partent pas ensemble.** Quand l'évènement observé termine la mission, son
  titre (« La flamme s'éteint ») et « Mission réussie ! » s'écrivaient l'un sur l'autre, et c'est
  l'observation qui était cachée. La réussite attend que le titre de l'observation soit passé.
- **Un objet qu'on glisse au doigt.** « Banc d'optique » est la première simulation où l'élève
  déplace un objet avec les gestes libres du moteur (`scene.appui`, `glisse`, `relache`). Ce qui
  a tenu : l'élément ne part qu'après 9 px (un doigt qui tremble choisit sans déplacer) ; il se
  soulève et passe au-dessus des autres ; il se repose à 3 cm au moins de ses voisins ; rien
  n'est vérifié tant qu'il est tenu ; deux flèches ◀ ▶ avancent d'un cran pour les réglages fins.
  Le piège : en rendant au doigt « le chemin déjà parcouru » au moment du départ, on rendait tout
  le premier pas. Un geste vif laissait l'élément loin derrière le doigt. On ne rend que le seuil.
- **Ce qu'on juge est ce qu'on lit.** Une étape compare le nombre écrit au carnet, arrondi comme
  il est écrit, pas la valeur interne : « 3 fois plus large » se gagne quand le carnet l'écrit.
  De même, « l'image tient sur l'écran » se juge sur ce que l'écran montre. Dans le banc, l'image
  nette faisait 10 cm et celle qu'on voyait, écran un peu trop loin, 11,2 cm : la mission était
  gagnée avec une image coupée.
- **Une étape peut être déjà vraie quand elle s'affiche.** Le matériel est parfois déjà en place
  pour l'étape suivante. Valider deux étapes d'un coup prive l'élève de la seconde consigne ;
  attendre un geste le laisse devant une consigne déjà remplie. La mission est donc revue une
  fois, à la fin de l'annonce de l'étape, hors d'un geste et hors d'une fenêtre.
- **Un diagnostic dit ce qui cloche, un indice dit où regarder.** Ni l'un ni l'autre ne donne le
  geste. Sept indices du banc donnaient la réponse (« approche la bougie du foyer »). Ils disent
  maintenant quoi essayer et quoi observer. Un diagnostic se relit aussi pour ce qu'il affirme :
  « la plaque est derrière la bougie, elle ne reçoit pas de lumière » était faux, une flamme
  éclaire tout autour d'elle.
- **Compter les places gagnantes.** Le test du modèle balaie toutes les positions du matériel et
  compte celles qui gagnent. Il a montré une impasse (mission 2 : sur 76 places de la plaque sur
  141, aucune hauteur de lampe n'amenait la tache sur la croix, et rien ne le disait) et un défi
  presque impossible (mission 12 : une à trois places). Une impasse reçoit un diagnostic calculé ;
  un seuil se règle sur le compte.
- **Une prédiction ne se propose que si y répondre fait avancer.** Sinon la réponse se montre
  sans que la mission avance. Le modèle expose `predictionPossible()` ; la scène ne dessine les
  zones à toucher que si elle répond vrai.
- **Un message ne se pose pas sur ce qu'il commente.** « Étape 2 réussie ! » couvrait le point où
  les rayons se rejoignent, et la phrase qui suit la prédiction couvrait l'image renversée dont
  elle parle. Les messages vont en haut, sur le panneau de mission. Une fenêtre qui s'ouvre les
  retire : sinon la phrase de la prédiction restait par-dessus le questionnaire, et y écrivait la
  réponse de la première question.
- **Un fichier, plusieurs classes.** Quand les programmes rangent une notion sur trois classes,
  on garde un fichier et on y écrit un parcours par classe (`PARCOURS` dans le modèle). La classe
  vient de l'adresse (`?classe=5e`), sinon de la progression, sinon l'accueil la demande. La clé
  de progression et les numéros de mission ne changent pas : rien n'est perdu pour l'élève.
- **Une retouche de quelques pixels se rejoue contre l'audit entier.** Pour que la légende de
  l'écran vu de face ne touche plus la graduation, on l'avait remontée de 3 à 6 px : elle sortait
  alors de la place libre dans 271 cas sur 616. Le contrôle écrit pour cette retouche passait ;
  seul l'audit « rien ne dépasse » l'a vu. La légende garde sa hauteur, et c'est son texte qui
  raccourcit quand le cadre est étroit.
- **Dans un banc d'essai, deux touchers séparés de plus de 500 ms font un appui long.** Les
  touchers injectés portent leur horodatage, sinon le navigateur invente un geste que l'élève ne
  fait pas.
- **Étoiles** : chaque mission en rapporte `max(1, 3 − indice vu − quiz raté)`. Elles sont
  gardées dans `etat.etoiles` et montrées dans la liste des missions.
- **Un outil qu'on tient par une prise.** Dans « La flamme de la bougie », l'élève promène un
  fil, une soucoupe, une allumette. Le doigt se pose sur une prise (un manche, une pince), à
  90 px au moins du point utile : il ne cache pas ce qu'il faut regarder. Le côté de la prise
  suit le doigt quand il passe l'axe. L'outil attend sur un support ; l'y reposer l'essuie ou le
  remplace. Le modèle ne connaît que le point utile et le côté : la longueur de la prise est une
  affaire de dessin.
- **Le temps sans bouger compte, et l'outil se juge quand on le lâche.** Un effet (le noir, le
  rouge, un dépôt) ne s'accumule que sous une vitesse limite, et une étape ne se valide que
  lorsque l'outil est lâché. Sans ces deux règles, balayer la flamme gagnait deux missions. Le
  test du modèle le prouve : il trace des traits à 40 unités par seconde, dans les deux sens, et
  vérifie qu'ils ne laissent ni constat ni trace sur l'outil.
- **La peinture suit le modèle, et un contrôle le prouve.** Les zones de la flamme sont des
  fonctions du modèle (`demiLargeur`, `hautBleu`, `demiSombre`, `demiJaune`). La peinture les
  lit pour colorer chaque point ; un contrôle compare ensuite la toile peinte à `zoneEn` sur une
  grille. L'ancienne version dessinait une zone en amande et la mesurait en tronc : l'élève
  voyait du jaune là où le jeu jugeait « zone sombre ».
- **Des formes, pas des bandes.** Un modèle fait de bandes horizontales donne une flamme peinte
  avec des marches. Chaque limite a une forme (une coupelle, un dôme, une arche), et chaque zone
  doit contenir un disque assez grand pour un doigt : on l'écrit dans le test.
- **Pas de reproche après une réussite.** Un outil lâché reste dans la scène, et il est aussitôt
  jugé pour l'étape suivante : l'élève qui venait de réussir lisait « Ce n'est pas ce que tu
  cherches ». Le geste qui valide une étape est marqué ; le diagnostic se tait jusqu'au geste
  suivant.
- **Un outil muet est une impasse.** Quand un constat demande plusieurs conditions (ici : les
  trois premiers points du fil dans la même zone), il existe des endroits où rien ne se passe et
  où rien ne le dit. Le test balaie les arrêts possibles et exige, pour chacun, un constat ou un
  message.
- **Une consigne se relit avec les nombres du modèle.** « Tiens la soucoupe juste au-dessus de
  la flamme » n'était accepté qu'à 3 unités de la pointe : l'élève qui faisait ce qui est écrit
  lisait « loin de la flamme ». Pour chaque consigne, chercher l'endroit où un élève la suivra
  au plus près, et vérifier que le modèle l'accepte.
- **Deux simulations qui racontent la même expérience disent la même chose.** La bougie sous la
  cloche est dans « Combustions vives » et dans « La flamme de la bougie ». La seconde disait le
  dioxygène « épuisé », la première « il en reste, mais plus assez ». Avant d'écrire une
  mission, lire la simulation sœur déjà publiée, et reprendre ses nombres et ses mots.
- **Ce que l'expérience ne montre pas se donne comme un fait.** La montée de l'eau sous la
  cloche ne mesure pas la part de dioxygène : l'eau monte surtout parce que le gaz refroidit. On
  fait dire à l'élève ce qu'il voit (la flamme s'éteint, il reste beaucoup de gaz, l'eau monte
  un peu), et le litre sur cinq est donné comme un fait, avec la phrase du guide officiel : « Des
  expériences plus précises le montrent. »
- **Un bouton posé par rapport à l'écran se refait quand la caméra bouge.** Le moteur ne rappelle
  `zones()` qu'à `J.majZones()` ; entre deux appels il déplace les boutons avec la scène. Trois
  choix empilés au bord de l'écran étaient calculés une fois : dès que le plan de mission se
  repliait, la caméra glissait et les boutons quittaient leur dessin. Toucher « un peu » notait
  « jusqu'au milieu ». Une zone est soit un objet de la scène, soit refaite quand la caméra ou
  la place libre change.
- **Un banc touche le dessin, pas le bouton.** Les bancs répondaient aux prédictions par le
  bouton : ils ne pouvaient pas voir qu'il n'était plus sous son dessin. Un banc de geste vise
  l'endroit où l'élève voit la chose, puis lit ce que le jeu a noté. Et il se rejoue une fois
  sur la page d'avant la correction : s'il n'y échoue pas, il ne prouve rien.
- **Ce qui se lit au lâcher se relit tant que l'outil reste.** Glisser puis lâcher aussitôt est
  le geste le plus naturel au doigt. L'allumette n'était lue qu'au lâcher : lâchée trop tôt,
  elle noircissait sans que le jeu le voie. Le test compare, à toutes les hauteurs, « glisser et
  lâcher » à « tenir puis lâcher » : la fin doit être la même. Même règle pour les messages : un
  diagnostic affiché au lâcher se relit tant que l'outil reste dans la scène.
- **La visite et les fenêtres arrêtent le temps.** Tout ce qui couvre la scène doit arrêter le
  modèle : une visite guidée rouverte pendant l'expérience laissait la mission se finir derrière
  elle. Et ce qu'on tient n'est pas posé : une cloche tenue en l'air restait « posée » pour le
  modèle, qui n'était prévenu qu'au lâcher.
- **Une propriété récente s'écrit après son repli.** `inset` (Chrome 87) et `dvh` (Chrome 108)
  étaient seuls dans le thème : sur un vieux téléphone jamais mis à jour, les fenêtres ne
  couvraient plus l'écran. Écrire d'abord `top:0; right:0; bottom:0; left:0;` ou `100vh`, puis
  la propriété récente. Sans vieux navigateur, on vérifie en retirant la propriété d'une copie
  de la page : la mise en page doit rester la même.
- **Un objet redessiné à chaque image ne se prend plus à la souris.** Dans l'ancienne page des
  marmites, l'animation de la flamme refaisait les groupes SVG des témoins à chaque image. L'objet
  sous la souris au moment de l'appui n'existait plus à l'image suivante : flamme allumée, le
  verre ne se prenait jamais. Au doigt, il se prenait, car le navigateur garde la cible d'un
  toucher. Le testeur en a conclu qu'il fallait « prendre les témoins avant d'allumer ». Un objet
  de la scène se prend par un point calculé (`SCENE.prise()`), et un banc le prend à la souris et
  au doigt, pendant que tout s'anime.
- **« Recommencer » garde ce que l'élève a déjà trouvé.** Le modèle gardait l'étape, mais la
  paillasse neuve perdait les constats que les étapes suivantes relisent : cinq missions sur huit
  ne se finissaient plus. La page, de son côté, n'appelait pas `etatNeuf(i, mem)` : elle repartait
  d'une mission neuve. Le contrat écrit en tête du modèle ne suffit pas. Un test du modèle joue
  « Recommencer » au milieu de chaque mission, puis la finit ; un banc fait de même dans la page.
- **La question d'une prédiction est le texte de son étape.** Le modèle des marmites rangeait la
  question dans `prediction.question`, et l'étape disait « D'abord, dis ce que tu penses. » : la
  scène dessinait trois réponses, et la question n'était affichée nulle part. Une seule place pour
  la question : celle que le plan de mission montre toujours, même replié. Le banc des prédictions
  vérifie qu'elle se lit pendant que les choix sont à l'écran.
- **Le carnet ne donne pas la réponse.** Le carnet est visible dès le départ, avec ses libellés.
  « Avec de l'air » disait ce qui manquait à la flamme ; « la buée » répondait à la prédiction.
  Un libellé nomme le geste ou le moment (« Premier allumage », « Le verre froid, après la
  flamme »), jamais le résultat. Même règle pour le lexique, qu'on ouvre depuis la leçon : « Le
  mot savant pour dire : … ».
- **Un nombre du modèle doit être vraisemblable, pas spectaculaire.** L'ancien calcul donnait à la
  flamme qui fume un rendement quatre fois plus faible que la flamme bleue. Deux fois suffit à se
  voir, et cela se défend. Le « à retenir » dit « ici, deux fois plus vite » : une règle ne se tire
  pas d'un seul réglage.
- **Un enfant ne joue pas le pompier.** Le guide demande de choisir le bon moyen contre un feu.
  La mission 8 ne fait plus éteindre le feu par l'élève : un enfant de onze ans qui voit du
  pétrole en feu s'éloigne, crie et appelle un adulte. Les voisins agissent ; l'élève prédit,
  puis regarde ce que fait chaque moyen.

### Vérifier

Le cadrage, la disposition étroite et la lisibilité ne se jugent qu'à l'image. Il faut
photographier chaque scène, avec chaque animal ou objet, dans trois formats : téléphone en
portrait, téléphone en paysage et ordinateur. Ensuite, ouvrir le fichier de `telechargement/`
seul : polices chargées, aucune erreur dans la console, poids sous 500 Ko.
