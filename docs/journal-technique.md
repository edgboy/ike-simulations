# Journal technique

Décisions prises pendant le développement, avec leurs raisons.
Ce document est la matière première du futur **guide de création et d'intégration des simulations**.

---

## Simulation 1 : Circuit électrique (2026-07)

### Décision : un seul fichier HTML, zéro dépendance
- **Choix** : tout le code (HTML + CSS + JS) dans un `index.html`, aucun framework, aucune ressource externe.
- **Pourquoi** : fonctionne en double-cliquant le fichier (`file://`), se distribue par clé USB ou WhatsApp,
  s'intègre dans n'importe quelle plateforme par `<iframe src="...">`. Taille finale ~30 Ko (≈ une photo compressée).
- **À retenir pour le guide** : c'est le contrat de base de toute simulation IKE.

### Décision : grille de placement (et non placement libre)
- **Choix** : les composants se posent sur les arêtes d'une grille de points (un composant = un segment entre deux points voisins).
- **Pourquoi** : sur un écran tactile de téléphone, le placement libre (style PhET desktop) est trop imprécis.
  La grille rend le geste fiable au doigt, simplifie énormément le code (pas de gestion de connexions flottantes)
  et produit des schémas propres, proches de ceux du cahier.
- **Compromis accepté** : moins de liberté visuelle qu'un placement libre. Acceptable au collège.

### Décision : vraie physique par analyse nodale (méthode SPICE simplifiée)
- **Choix** : chaque composant est une conductance entre deux nœuds ; la pile est un équivalent de Norton
  (source de courant `E/r` en parallèle avec `r`). On assemble la matrice des conductances `G`,
  on résout `G·v = i` par élimination de Gauss (pivot partiel), puis `I = (v_a − v_b)/R` par branche.
- **Pourquoi** : les montages en série, en parallèle, les courts-circuits, les piles opposées…
  fonctionnent tous **sans aucun cas particulier dans le code**. Les valeurs affichées par l'ampèremètre sont justes.
- **Astuces numériques** :
  - `G_MIN = 1e-9` ajouté sur la diagonale → pas de matrice singulière quand des morceaux de circuit sont isolés.
  - Fils/interrupteurs/ampèremètres = résistance faible (0,01 Ω) et non nulle → chaque arête a un courant défini
    (utile pour animer le sens du courant), et la matrice reste bien conditionnée.
  - Pile : f.é.m. 4,5 V (pile plate, familière), résistance interne 0,5 Ω → le court-circuit donne ~9 A, détectable et pédagogique.
- **Validation** : 12 scénarios testés dans Node.js contre les valeurs théoriques (voir historique) — tous exacts.

### Décision : Canvas 2D, redessin seulement si nécessaire
- **Choix** : rendu dans un seul `<canvas>`, boucle `requestAnimationFrame` qui ne redessine que si
  quelque chose bouge (courant qui circule, glisser en cours, court-circuit qui clignote).
- **Pourquoi** : économie de batterie et fluidité sur Android bas de gamme. `devicePixelRatio` plafonné à 2.

### Décision : Pointer Events + distinction appui/glisser
- **Choix** : `pointerdown/move/up` (unifie doigt, souris, stylet). Un geste de moins de 9 px = un **appui**
  (ouvrir/fermer un interrupteur, sélectionner) ; plus = un **glisser** (poser un composant).
- **Pourquoi** : un seul code pour tous les appareils cibles. Les cibles tactiles font ≥ 40 px.

### Décision : deux vues, « réaliste » et « symboles normalisés »
- **Choix** : un bouton bascule entre un dessin figuratif (pile verte, ampoule qui brille)
  et les symboles normalisés du programme (pile = deux traits, lampe = cercle-croix).
- **Pourquoi** : l'élève manipule d'abord du concret, puis fait le lien avec le schéma
  tel qu'il est exigé aux évaluations. Coût : quelques fonctions de dessin supplémentaires.

### Conventions françaises
- Virgule décimale (« 0,43 A »), vocabulaire du programme (f.é.m., intensité, court-circuit),
  interface et commentaires du code en français.

### v1.5 — Parcours pédagogique (missions progressives)

**Décision : la validation observe ce que l'élève construit, pas un questionnaire.**
- **Choix** : 10 missions ordonnées (du « premier fil » aux deux piles en série), chacune = liste
  d'étapes avec un **prédicat sur l'état électrique résolu**. Après chaque action (pose, suppression,
  bascule d'interrupteur), le solveur recalcule le circuit puis le moteur de missions vérifie l'étape en cours.
- **Pourquoi** : pas de QCM plaqué — c'est le montage réel qui valide. Impossible de « deviner la bonne
  réponse » sans construire. Les étapes multi-phases (« ferme l'interrupteur… maintenant ouvre-le »)
  s'enchaînent naturellement car vérifiées dans l'ordre.
- **Discrimination série/parallèle sans analyse topologique** : on compare les intensités.
  En série, chaque lampe porte le courant de la pile (`|I_lampe| ≈ |I_pile|`) ; en parallèle,
  la pile débite la somme (`|I_pile| ≥ 1,5 × max|I_lampe|`). Règles validées par 9 scénarios Node
  (série/parallèle/piles opposées/piles en parallèle) — aucune confusion possible.
- **Déblocage progressif des outils** : mission 1 = fil seul ; la pile et la lampe arrivent à la mission 2 ;
  l'ampèremètre à la 4. Réduit la surcharge cognitive du débutant (principe des « gammes » PhET).
- **À la réussite** : panneau « À retenir » (la notion du programme, en 2-3 phrases), puis mission suivante.
  Le montage n'est **pas effacé** entre les missions : l'élève enrichit son circuit (continuité pédagogique).
- **Progression persistée** dans `localStorage` (missions faites, mission courante) ; bouton de
  réinitialisation pour les appareils partagés en classe. **Mode libre** (bac à sable) accessible à tout moment.

Séquence : 1 fil → 2 circuit fermé → 3 interrupteur → 4 ampèremètre (série) → 5 unicité de l'intensité
→ 6 série (éclat réduit) → 7 parallèle (dérivation) → 8 indépendance des branches → 9 court-circuit (sécurité)
→ 10 piles en série (tensions qui s'additionnent).

### v1.6 — Premiers retours utilisateurs (2026-07)

Retours reçus → réponses apportées :
| Retour | Réponse |
|---|---|
| « Il faut une présentation de l'interface au début » | **Visite guidée** avec projecteur (halo) zone par zone, au premier lancement + bouton ❓ |
| « Comment supprimer / inverser / remplacer ? » | Carte « Modifier ton circuit » dans la visite (gestes illustrés) |
| « Le passage d'étape n'est pas assez visible » | Points de progression ●●○, flash vert de la barre, toast « Étape N réussie », animation du nouvel objectif |
| « Rendre visibles les astuces / le guide » | Bouton « 💡 Indice » coloré + **coup de pouce automatique** : après 45 s sans progrès, le bouton pulse et un message invite à l'utiliser |
| « Découper les missions pour les débutants » | 10 → **12 missions** : pile/lampe séparées de l'allumage, interrupteur en deux temps ; clé de sauvegarde changée (`-v2`) |
| « La mesure de l'ampèremètre se confond avec un fil » | **Écran de mesure façon appareil** : cadre sombre arrondi, chiffres verts style afficheur digital |
| « La configuration quadratique est top » ✅ | La grille est confirmée comme bon choix — conservée |

Leçon pour le guide : la **détection de blocage** (timer d'étape) et la **visite guidée par projecteur**
sont des mécaniques réutilisables dans toutes les futures simulations.

### Pistes pour la v2 (notées, non faites)
- Résistance variable (potentiomètre) ; sauvegarde/chargement d'un montage (JSON dans l'URL ou localStorage)
- API `postMessage` vers la plateforme hôte : événements `mission-reussie`, `mesure-effectuee` (traçabilité)
- Sons de célébration optionnels ; défis chronométrés ; mode enseignant (voir la progression de la classe)

### Alignement sur le socle (2026-08, v4.35.0)

La simulation qui a **inventé** l'accueil et la visite guidée est la dernière à en recevoir la
forme commune. Refonte de l'habillage sans toucher au solveur nodal ni aux quinze missions.

| Décision | Pourquoi |
|---|---|
| La **palette du canvas** reprend les jetons (`--background`, `--surface`, `--neutral`, `--border`) | On aligne l'interface et on oublie la scène : les gris bleutés d'origine juraient avec le fond chaud du socle. À vérifier sur toute simulation à canvas. |
| Le mode libre devient un **drapeau** `progression.libre`, plus une valeur de `progression.m` | `m: 'libre'` écrasait la place de l'élève dans le parcours : on partait expérimenter, on revenait ailleurs. |
| Les couleurs sémantiques de la scène restent en dur (filament, bornes de pile, écran d'appareil) | Ce sont les couleurs **de l'objet réel**, pas celles du thème. Un + de pile est laiton dans les deux thèmes. |
| La fiche notion devient `v-lecon` au format `.carte-modale` | Le socle n'a pas de fiche notion ; le circuit en a quinze, et c'est le cours. Aligner la forme n'oblige pas à jeter le fond. |
| Le **diagnostic reste visible** quand le plan de mission est replié | L'astuce peut attendre ; le « pourquoi ça ne marche pas » est attendu pile au moment où l'élève regarde sa grille. |
| « Tout enlever » descend au bout de l'établi ; 📐 rejoint les commandes de la grille | Cinq icônes maximum dans l'en-tête, comme les autres simulations : au-delà, un téléphone de 360 px écrase le titre. |

**Deux pièges d'attribut `hidden`**, à retenir pour les prochaines migrations : une règle d'auteur
`display:flex` l'emporte sur `hidden` — il faut écrire `[hidden] { display:none }` explicitement ;
et un élément peut être `hidden = false` tout en restant masqué par une règle de repli — le bouton
« Indice » ne faisait rien tant qu'il ne rouvrait pas le plan de mission.

---

## Simulation 2 : Banc d'optique (2026-07, v2.0.0)

### Décision : un banc continu (et non une grille)
- **Choix** : les éléments glissent librement le long d'un banc gradué de 0 à 100 cm
  (position arrondie au demi-cm) ; un seul élément par famille (source / central / récepteur).
- **Pourquoi** : l'optique est une physique de **distances continues** — la grille du circuit
  n'a pas de sens ici. La règle « une seule famille à la fois » reflète le vrai banc d'optique
  du laboratoire et garde la physique lisible. Le modèle d'interaction change, mais tout le
  **socle pédagogique est identique** (voir ci-dessous).
- **Réglages** : l'élément sélectionné affiche un curseur (hauteur de l'objet, diamètre de la
  balle, focale de la lentille) — le geste « sélectionner → régler » remplace « inverser » du circuit.

### Décision : physique analytique (pas de moteur générique)
- Ombre : triangles semblables depuis la source ponctuelle. Sténopé : chaque rayon passe
  en ligne droite par le trou. Lentille mince : `di = f·do/(do−f)`, grandissement `m = −di/do` ;
  image virtuelle si `do < f`. **Netteté** : rayon de flou = ouverture × |écart écran-image| / distance image-lentille.
- **Pourquoi** : trois configurations exactes suffisent au programme du collège ; les formules
  sont celles des manuels, donc les valeurs affichées sont irréprochables. 12 tests Node valident tout.
- Les trois **rayons de construction** (parallèle→F', centre, F→parallèle) sont colorés selon
  la convention des manuels — l'élève retrouve exactement la figure du cours.

### Le socle commun émerge (→ futur guide)
Réutilisés à l'identique du circuit, sans modification de logique : écran de démarrage,
moteur de missions (étapes-prédicats, diagnostics, indices, coup de pouce 45 s), visite guidée
par projecteur, thème clair/sombre (clé partagée `ike-theme`), toasts, persistance localStorage.
**C'est la « recette IKE »** : seuls changent le modèle physique, le rendu et le geste d'interaction.

### Alignement programme
Missions 1-4 : 5ᵉ SA4 (propagation rectiligne, ombres) · missions 5-6 : 4ᵉ SA5-6 (chambre noire)
· missions 7-12 : 3ᵉ SA6 (lentilles : mise au point, projecteur, appareil photo/œil, loupe).
Référence : `docs/programme-sa-pct.md`.

---

## Simulation 3 : États de la matière (2026-07, v2.3.0)

### Décision : un modèle énergie → température (et non température directe)
- **Choix** : les boutons chauffer/refroidir font varier une **énergie E** ; la température
  est déduite par une courbe T(E) en 5 segments, dont deux **plats** (fusion à 0 °C,
  ébullition à 100 °C). Les fractions fondue/vaporisée sortent du même modèle.
- **Pourquoi** : le palier de température — LE concept évalué au collège — émerge
  naturellement : l'élève chauffe, le thermomètre ne bouge pas. Impossible à obtenir
  avec un modèle « température directe ». 14 tests Node valident la courbe.
- **Particules** : 70 molécules, 3 comportements (réseau vibrant / glissement désordonné /
  vol libre avec rebonds), assignées par les fractions du modèle → la transition est visible
  molécule par molécule. Pression du gaz : `P ∝ (T+273)/V`, zone de danger colorée.

### Décision : interaction « maintenir pour agir »
- Les boutons 🔥/❄️ agissent tant qu'on les maintient (pointerdown/up) — geste continu qui
  matérialise l'apport d'énergie dans la durée, condition pour VIVRE le palier.
  Troisième modèle d'interaction du catalogue (grille / glisser sur banc / maintenir).

### Le socle IKE tient sa troisième validation
Missions-prédicats (avec compteurs temporels : « chauffer pendant le palier ≥ 2,5 s »),
mini-leçons, diagnostics, visite, formules en direct, lexique, thèmes — repris sans
modification de logique. La « recette » est prête pour le guide.

---

## Simulation 4 : Molécules en 3D — prototype 3D (2026-07, v2.4.0)

### Décision : valider la 3D sur un sujet qui l'EXIGE
- **Choix** : modèles moléculaires boules-bâtonnets (4ᵉ SA2/SA4) plutôt qu'un labo 3D décoratif.
- **Pourquoi** : le tétraèdre du méthane est indémontrable en 2D — la 3D y est une nécessité
  pédagogique, pas un gadget. Et la scène (≤ 10 sphères + cylindres) est assez légère pour
  les Android d'entrée de gamme.
- **Instrumentation** : compteur d'images/seconde affiché dans le panneau infos → chaque
  testeur du terrain mesure la fluidité réelle. C'est le critère de décision pour les
  futurs labos 3D plus ambitieux.

### Décision : Three.js embarqué via un assemblage
- `vendor/three-r128.min.js` (~590 Ko, build UMD classique) + `app.template.html` lisible
  avec marqueur `/*__THREE_JS_ICI__*/` → `node outils/embarquer.js` produit le fichier
  unique (0,63 Mo < budget 1,5 Mo). Le template reste versionné et lisible ; le fichier
  final respecte la charte (autonome, hors-ligne).
- Rendu : `alpha:true` (le fond suit le thème CSS), `pixelRatio` ≤ 2, matériaux Phong,
  géométries en cache. Gestes : 1 doigt = rotation, 2 doigts = zoom, toucher = Raycaster.
- **Le socle IKE fonctionne tel quel en 3D** : missions-prédicats sur des compteurs
  (rotation cumulée, atomes touchés, séquence de molécules vues), leçons, diagnostics,
  visite, thèmes. Quatrième validation du socle, premier changement de moteur de rendu.

### Le guide est publié
`docs/guide-creation-simulations.md` — rédigé à partir des quatre simulations.
Le journal reste le « pourquoi », le guide est le « comment ».

---

## Simulation 6 : Transformations du plan — première simulation de maths (2026-07, v2.8.0)

### Décision : viser la SA présente dans les 4 classes
- « Applications du plan » existe en 6ᵉ, 5ᵉ, 4ᵉ **et** 3ᵉ (voir `programme-cursus.md`) : une seule
  simulation sert tout le collège. Meilleur effet de levier du catalogue.

### Décision : c'est l'ÉLÉMENT qu'on manipule, pas la figure
- **Choix** : la figure de départ est fixe ; l'élève fait glisser **l'axe, le centre ou le vecteur**,
  et l'image se recalcule à chaque image.
- **Pourquoi** : en géométrie, la difficulté n'est pas de bouger une figure, c'est de comprendre
  **de quoi dépend l'image**. En manipulant l'élément caractéristique, l'élève éprouve directement
  le rôle de l'axe/du centre/du vecteur. Les **traits de construction** (pointillés, codage des
  distances, arcs) sont dessinés en permanence : ce sont exactement ceux du cahier.
- **Le panneau 📐 fait la démonstration** : longueurs conservées, aires conservées, sens
  conservé/inversé — recalculés à chaque geste. Le théorème devient une observation.

### Ce que la première simulation de maths apprend au socle
Le socle IKE fonctionne **hors sciences expérimentales** sans modification : missions-prédicats
(ici : « le centre est en (2;2) », « 3 axes différents essayés », « l'image de A est en (14;8) »),
leçons, diagnostics, visite, thèmes. Sixième validation, deuxième discipline.
Les fonctions du modèle sont ici purement mathématiques (symétries, rotation, aire signée) — donc
particulièrement faciles à tester : 22 tests Node, dont l'orientation et la composition de symétries.

---

## Revue « Labo-Bénin » (2026-07, v3.1.0) — le socle change de génération

La vision produit (`docs/references/vision-labo-benin.pdf`) redéfinit la cible :
approche **notionnelle** (« Concept-First », pas de récits), interface 90 % manipulation /
10 % texte, deux volets par simulation (🎓 Apprendre guidé / 🧪 Expérimenter libre),
et à terme une application Élève (mobile) + une plateforme Enseignant (démonstration).

### Décisions de cette revue
- **L'atelier de molécules retravaillé par l'équipe devient la référence** du futur socle :
  missions `intro → étapes vérifiées en direct → QCM`, déverrouillage séquentiel des missions,
  fiche notion avec lexique contextuel (`docs/references/exemple-uiux-atelier-2026-07.htm`).
- **Verrou de progression** : Expérimenter (bac à sable) se mérite — visible dès l'entrée,
  déverrouillé à la fin du parcours. Appliqué aux 7 simulations.
- **Modales indépendantes** : règle générale — un bouton de fermeture ne ferme QUE sa modale ;
  le lexique s'empile au-dessus (z-index dédié). `fermerVoiles()` est réservé aux transitions.
- **Bug liaison triple** : `max = ordre_actuel + min(bras_libres)` (et non `1 + min`) —
  leçon : tester chaque chemin d'un cycle d'états, pas seulement le premier passage.

### Chantier ouvert (prochaines versions)
- Migrer les 6 simulations à missions vers la structure complète de l'exemple
  (fiches notion, QCM « Je m'évalue », déverrouillage séquentiel).
- R&D : drag & drop des atomes avec snap magnétique (identité propre, sans copier PhET).
- Mode Enseignant (masquage/révélation, saisie précise, superposition théorique).

---

## Migration des anciennes simulations vers le socle (2026-08)

Les simulations d'avant le socle sont reprises une à une. Le circuit électrique (v4.35.0) a servi
de premier cas — ses décisions sont notées dans sa propre section. Ce qui s'ajoute avec les
**combustions vives** (v4.36.0), et qui vaut pour les suivantes :

| Décision | Pourquoi |
|---|---|
| Le **QCM de fin de mission** est écrit, pas porté | Le cycle du socle est `étapes → QCM → passage`. Une simulation qui n'en a pas doit en recevoir un : dix missions × deux questions ici. C'est le plus long poste de la migration, loin devant le CSS. |
| Le repli du plan se décide sur **la place laissée à la scène**, pas sur la taille du plan | « Replier si le plan dépasse 45 % » ne dit rien de ce qu'on cherche. « Replier si la scène tombe sous 45 % » se corrige seul quand la barre du bas change de hauteur. |
| Une barre de commandes ne se **casse pas en plusieurs rangées** | Trois rangées coûtaient 175 px de hauteur sur un écran de 640 : la scène tombait à un tiers. En rang unique défilable, elle remonte à la moitié. |
| Un panneau flottant s'ouvre **replié sur téléphone** | Le triangle du feu recouvrait la moitié de la scène. Un drapeau `panneau` sur la mission dont l'étape s'y lit le rouvre automatiquement. Et il défile chez lui, sinon la scène le rogne. |
| La **réserve de place** d'un rendu doit compter *tous* les objets qu'elle protège | La marge droite réservait la largeur d'une jauge alors que deux sont dessinées : sur 320 px, la seconde sortait de l'écran. La géométrie est passée en constante partagée entre le dessin et la réserve. |

S'y ajoute, avec les **états de la matière** (v4.37.0) :

| Décision | Pourquoi |
|---|---|
| **Toute marge de rendu se calcule en proportion, avec un plancher — jamais en dur** | Les 56 px réservés au-dessus de l'enceinte, écrits pour un grand écran, ne laissaient que **9 px** de hauteur utile en paysage sur téléphone. Même famille de bug que la réserve des jauges : une constante juste sur un écran, fausse sur un autre. |
| Une **étape longue est bornée quand le plan est replié** | Replier ne montre qu'une étape — mais une étape peut faire six lignes et manger le tiers de l'écran. Trois lignes, dépliables au chevron. |
| Un **panneau flottant ne s'ouvre pas tout seul sur téléphone**, même quand la mission s'y lit | Il recouvre justement ce qu'il faut regarder. Vérifier d'abord si l'information est déjà lisible sur la scène — ici, la pression y était. |
| Les étiquettes de scène se posent **dans** la zone dessinée, pas au-dessus | Le nom de l'état, posé dans la marge, se cognait à l'étiquette du piston dès que celui-ci remontait à fond. Dedans, il n'y a plus de collision possible. |

Le **banc d'optique** (v4.38.0) confirme la règle des marges : son échelle en pixels par centimètre
ne se déduisait que de la largeur du banc, si bien que les flèches sortaient par le haut et les
étiquettes par le bas en paysage. Elle est bornée dans les deux sens, à partir de ce qui doit tenir
au-dessus et au-dessous de l'axe optique, déclaré en centimètres — et le banc se centre quand c'est
la hauteur qui commande. **Chercher ce défaut en premier sur chaque nouvelle migration.**

### Le repère d'une scène SVG se cadre sur le dessin, pas sur un gabarit (v4.44.0)

Même famille, côté SVG cette fois. Un `viewBox="0 0 660 3xx"` écrit une fois pour toutes vaut
gabarit : avec `preserveAspectRatio="meet"`, c'est la dimension la plus contraignante qui fixe
l'échelle, et sur un téléphone c'est toujours la largeur. Le résultat se mesure : sur les huit
simulations en SVG, quatre perdaient **de 42 % à 54 %** de leur plan de travail en bandes vides.

Le cadrage se calcule donc à partir de ce qui est dessiné (`cadrerPlan()` dans `alambic`,
`premiers-pas`, `tam-tam`). Trois pièges, chacun trouvé par l'essai :

| Piège | Ce qu'il produit |
|---|---|
| Cadrer sur `plan.getBBox()` | Les groupes en attente à `opacity 0` comptent quand même : l'oscillogramme du tam-tam réservait la moitié droite du repère et poussait le tam-tam dans le coin. Il faut parcourir les enfants et sauter les invisibles. |
| Cadrer sur le `getBBox()` d'un groupe | `getBBox()` rend la boîte dans le repère **local** du groupe, sans sa propre transformation : la baguette qui pivote tirait le cadre à 80 unités au-dessus de la scène. Passer par `getBoundingClientRect()` puis revenir au plan via `getScreenCTM().inverse()`. |
| Cadrer avant l'animation | Les pièces créées puis placées par la boucle (flèches de courant, flammes, vapeur) traînent à l'origine du plan tant qu'elle n'a pas tourné. Cadrer **après** `animer()` quand elle est synchrone, marquer `data-anim` et sauter quand elle ne l'est pas. |

Deux garde-fous à garder : le cadre **ne fait que grandir** — sinon l'échelle saute pendant que
l'élève manipule, et une pièce hors cadre serait rognée ; la **marge se calcule à l'écriture**, pas
dans le cadre mémorisé, sinon elle s'ajoute à elle-même à chaque dessin.

**Un espace inutilisé n'est pas toujours un défaut** : `pollution-air` affiche 48 % de perte au même
calcul, mais son dessin remplit exactement son repère — la bande de rue est une composition large,
voulue. Mesurer la part occupée *par le dessin*, pas seulement la part occupée par le repère.
`fabrique-glace` et `flamme-bougie`, qui recalculent leur repère en pixels depuis leur conteneur,
n'avaient aucun défaut : c'est le modèle.

Trois écueils d'outillage relevés en assemblant ce fichier, qui valent pour toute génération de
code par morceaux :

- **L'ordre des sections diffère d'un fichier à l'autre.** Ici, le panneau de calcul et le lexique
  venaient *après* la visite guidée, contrairement aux trois précédents : les remplacer d'un bloc
  les a supprimés. Lire ce qui suit le repère avant de couper.
- **Une fonction utilitaire du gabarit doit être déclarée dans le fichier cible.** `$` était utilisé
  partout et déclaré nulle part. Le contrôle croisé portait sur les `id` du DOM, pas sur les
  symboles : il est désormais complété par une vérification « déclaré, et avant le premier usage ».
- **Concaténer du CSS demande de savoir où se ferme `<style>`.** Le gabarit s'arrêtait à `</style>`
  inclus ; les ajouts se sont retrouvés hors du bloc, rendus comme du texte. Symptôme trompeur :
  tout le JavaScript passait, seul l'écran était faux.

**Protocole de vérification** établi sur ces migrations, à reprendre tel quel : Chrome piloté par
CDP, parcours joué de bout en bout (accueil → visite → leçon → mission → QCM → passage → liste →
quiz → mode libre), puis contrôle du débordement horizontal, de la part d'écran laissée à la scène
et de la tenue du dessin dans ses bornes, sur cinq tailles — 320, 390, 740 (paysage), 820 et
1280 px. Le banc d'optique se teste en paysage seulement : 640×360, 740×380, 1024×768, 1280×800.

Les **transformations du plan** (v4.39.0) closent la campagne. Seule des cinq à ne pas avoir le
défaut de marge fixe : son quadrillage se déduisait déjà de la largeur *et* de la hauteur. Deux
leçons s'ajoutent :

| Décision | Pourquoi |
|---|---|
| Un moteur repris d'une autre simulation traîne ses **noms de données** | `outilsAutorises()` référençait `OUTILS` (banc d'optique) au lieu de `TRANSFOS`. Syntaxe correcte, contrôle d'identifiants au vert : seul le pilotage l'a trouvé. Relire les symboles référencés, pas seulement les `id` du DOM. |
| **Mesurer d'abord, regarder ensuite** | Une capture prise trop tôt après un changement de taille montre un écran faux : l'émulation n'est pas encore appliquée. Les mesures, elles, étaient justes. Laisser une pause après redimensionnement avant de capturer. |

**Contrôle transversal**, à relancer après toute retouche : un seul bloc `</style>` par fichier,
`$` déclaré avant son premier usage, les huit voiles du socle présents, aucun reste de l'ancienne
interface. Les cinq simulations sont au vert.

**Campagne terminée** : circuit électrique, combustions, états de la matière, banc d'optique et
transformations du plan partagent désormais le même socle. Restent hors périmètre les deux ateliers
de molécules, retirés du catalogue.

---

## Le contrat de progression (2026-08, v4.40.0)

La campagne a fait apparaître une divergence que personne n'avait vue : les deux générations
écrivaient **le même sens sous deux noms**. Les huit simulations du socle enregistraient
`{ mission, faits }`, les six autres `{ m, faites }` — et le catalogue s'en sortait avec un
`champ:` par simulation, un contournement plutôt qu'un contrat.

**Forme unique, écrite par les quatorze :**

```json
{ "mission": 3, "faites": [0, 1, 2], "libre": false, "maitrise": { "pieges": 0.83 } }
```

| Champ | Sens |
|---|---|
| `mission` | index de la mission en cours (0 = la première) |
| `faites` | indices des missions réussies — l'accord correct : *les missions faites* |
| `libre` | l'élève est dans le mode libre |
| `maitrise` | meilleur résultat par niveau de quiz, de 0 à 1 |

Les champs propres à une simulation (notes de pollution, classement des premiers pas, plan libre de
la flamme…) restent à côté et ne regardent qu'elle.

**Règle de migration, à reprendre pour tout changement de format** : on change ce qu'on **écrit**,
jamais ce qu'on **lit**. Les anciens noms `faits` et `m` restent acceptés partout — un appareil déjà
utilisé en classe reprend où il en était, et bascule à la nouvelle forme au premier enregistrement.
Il n'existe aucun moyen de prévenir un élève qu'il a perdu sa progression : la compatibilité de
lecture n'est pas une politesse, c'est la seule protection.

**Piège rencontré** : le remplacement automatique a bien changé les huit écritures, mais **trois
lectures sur huit** ont échappé au motif (indentation différente). Écrire `faites` en ne lisant que
`faits` aurait effacé la progression de tous les élèves de ces trois simulations. Vérifier les deux
côtés séparément, et tester avec une charge utile à l'ancien format.

C'est le préalable à toute lecture extérieure de la progression — le tableau de bord enseignant du
manifeste, notamment : sans cela il faudrait connaître la génération de chaque simulation.

---

## Intégration plateforme (à compléter quand la plateforme sera choisie)

Options gardées ouvertes par le format « un fichier autonome » :
1. **Iframe simple** : `<iframe src="simulations/circuit-electrique/index.html">` — marche partout, zéro travail.
2. **Iframe + postMessage** : la simulation émet des événements (score, actions) que la plateforme écoute — traçabilité.
3. **SCORM / H5P** (si Moodle) : envelopper le HTML dans un paquet SCORM ; le fichier unique rend l'emballage trivial.
4. **PWA hors-ligne** : un service worker au niveau de la plateforme met en cache les simulations déjà visitées.

---

## Une simulation de mathématiques : ce qui change (v4.45.0)

Première simulation bâtie sur un **guide officiel lu à la source** plutôt que sur un résumé. Le PDF
du programme de 3ᵉ donne le découpage de la SA1 semaine par semaine, l'énoncé exact des propriétés,
et jusqu'à la situation de départ — l'obélisque de Baké. Extraire ce texte coûte cinq minutes
(`pypdf`) et évite de deviner. **À faire pour chaque nouvelle SA.**

Le vocabulaire compte : le programme béninois dit « **propriété** de Pythagore » et « **propriété**
de Thalès », pas « théorème ». Un mot faux dans l'en-tête décrédibilise le reste.

### Les prédicats de mission ne peuvent pas tous porter sur la figure du moment

Trois missions demandent **deux figures successives** : le 6-8-10 puis un triangle qui n'en est pas
un, 45° puis 60°. Écrites sur l'état courant, leurs étapes se décochaient dès que l'élève
construisait la seconde — il voyait son travail s'effacer. Les prédicats lisent donc une **mémoire
de ce qui a été construit** (`etat.vus`), alimentée à chaque recalcul. Même mécanisme pour
« recommence avec trois autres formes » : on compte des **signatures distinctes** (les trois côtés
au dixième près), sinon un aller-retour du doigt suffirait à cocher l'étape.

### Ce qu'un quadrillage entier permet, et ce qu'il interdit

Poser les sommets sur les croisements garde les longueurs simples — mais interdit certaines figures.
Un triangle de côtés exactement 6 et 8 qui ne serait pas rectangle **n'existe pas** sur un
quadrillage entier : les seules positions à distance 8 d'un point sont sur les axes. La mission a été
réécrite (« déplace un sommet d'un carreau ») au lieu de forcer une figure impossible. De même,
60° n'a pas de tangente rationnelle : on accepte l'approche à 1,5° près, que 7 et 12 réalisent.
**Vérifier qu'une consigne est constructible avant de l'écrire.**

### Le modèle est testé là où il tourne

`simulations/triangles/test-modele.js` extrait le modèle du fichier livré entre `/*__DEBUT MODELE__*/`
et `/*__FIN MODELE__*/`, puis lui applique 45 vérifications. Une copie de travail testée séparément
peut diverger du code publié ; celle-ci ne le peut pas. **Modèle à reprendre pour les prochaines
simulations.**

### Pièges d'assemblage rencontrés en repartant d'un donneur

| Piège | Ce qu'il produit |
|---|---|
| `el()` n'a pas la même signature partout | Celui de `fabrique-glace` ne prend que deux arguments ; les autres en acceptent trois, dont le texte. **Tous les textes SVG étaient muets** sans qu'aucune erreur ne soit levée. Vérifier la signature des utilitaires empruntés, pas seulement leur nom. |
| Une classe CSS l'emporte sur un attribut de présentation | `text-anchor="start"` sur un élément de classe `.etiq-note { text-anchor:middle }` est ignoré : l'étiquette d'unité sortait à moitié de l'écran. Passer par `style:` en ligne. |
| Une classe du donneur supprimée mais toujours référencée | `.rg-choix` avait disparu avec le CSS de la fabrique de glace ; le conteneur des outils n'était plus un flex, et les boutons s'empilaient — **130 px de hauteur** volés à la scène en paysage. Chercher les classes du corps qui n'ont plus de règle. |
| `reprendre()` n'est appelé que par le socle | Au tout premier chargement, personne ne l'appelle : la mission 1 s'ouvrait avec la figure par défaut et sans ses outils. `demarrerMission()` s'en charge désormais lui-même. |

### Le cadre s'élargit, il ne rétrécit pas

Les carrés de Pythagore sortent largement du quadrillage et se faisaient rogner. Le cadrage suit
donc l'étendue réellement dessinée — mais **monotone à l'intérieur d'une mission** : recalculé à
chaque geste, l'échelle sautait sous le doigt et l'élève voyait sa figure grandir et rétrécir au
lieu de comparer des longueurs. Il repart du quadrillage à l'entrée en mission.

### Un rappel sur le paysage téléphone

À 740 × 380, la scène tombe à 23 % de l'écran ici — mieux que `premiers-pas` (18 %) et bien mieux que
`tam-tam` (6 %), mais l'étranglement reste un travers de la plateforme, pas d'une simulation. Le
chantier « rendre la scène tenable en paysage » reste ouvert pour tout le catalogue.

---

## Le paysage sur téléphone, enfin traité (v4.47.0)

Le journal signalait depuis longtemps que « chaque pixel de hauteur compte » en paysage. La mesure
systématique a montré bien pire que de l'inconfort : **deux simulations affichaient une scène de
zéro pixel**, et huit étaient sous 25 % de l'écran.

### Une intention juste, appliquée sans regarder la hauteur

Six simulations ouvrent le plan de mission à chaque début de mission, puis le replient dès la
première action de l'élève. C'est bon sur un écran haut. La fonction ne consultait que la
**largeur** :

```js
if (etat.repliFait || window.innerWidth >= 880) return;   // la hauteur n'entre jamais en jeu
```

En paysage, le plan garde 300 px sur 380. L'élève ne voit rien, donc n'agit pas, donc le plan ne se
replie jamais : **le déblocage dépendait de l'action que le blocage empêchait**. C'est le genre de
boucle qu'une mesure trouve et qu'une relecture manque.

### La règle retenue

| Décision | Pourquoi |
|---|---|
| **Un seuil de hauteur partagé** — `placePourLePlan()`, 500 px | La contrainte du paysage est la hauteur. Une règle en largeur ne la voit pas. |
| **Le plan ne s'ouvre pas tout seul sous le seuil**, mais le chevron l'ouvre toujours | On ne retire rien à l'élève : on change ce qui se passe *par défaut*. Le défaut doit protéger ce qu'il faut regarder. |
| **Le repli s'impose au redimensionnement**, pas seulement au chargement | Tourner l'appareil est le geste même qui crée le problème. |
| **La compaction est proportionnée** : ce qui s'efface en paysage est ce qui est disponible ailleurs (le but de la mission est dans la modale des missions) | Compacter ne doit pas faire disparaître une information unique. |

### Le rappel qui revient une troisième fois

Le socle avait **deux versions divergentes** de la même fonction : les quatre simulations récentes
avaient la bonne, les six anciennes la mauvaise. Même famille que le contrat de progression
(v4.40) et que `carteExercer()` (v4.44.1).

**Quand une fonction du socle est corrigée dans une simulation, la corriger dans toutes le jour
même** — sinon la divergence se découvre des mois plus tard, par une mesure, et sur du travail déjà
entre les mains des élèves. Un contrôle transversal existe (`console.js`, `modalemissions.js`,
`paysage.js` dans le bac à sable) : le lancer après toute retouche du socle.

## Le style jeu pour la SVT (v4.53.0)

En décembre 2026, les mathématiques passent au second plan et la SVT au premier, avec une exigence
nouvelle : un visuel « digne d'un jeu vidéo », pour que les élèves accrochent. La charte, elle, ne
bouge pas : léger, hors ligne, sur tout appareil. Les trois simulations de SVT de 6ᵉ ont été
reprises dans ce style avant d'en commencer de nouvelles. Le guide de création (§12) donne le mode
d'emploi ; ce qui suit garde les raisons.

### Décision : un moteur Canvas 2D maison, et non PixiJS

| Décision | Pourquoi |
|---|---|
| **PixiJS essayé, puis écarté** | 677 Ko à lui seul, et WebGL obligatoire : plus que le budget de 500 Ko, et pas toujours présent sur les vieux Android. |
| **Tout est peint en Canvas 2D au démarrage**, puis composé à chaque image | Une scène, c'est quelques dizaines d'images, des halos et des particules : le Canvas 2D le tient sur un Android d'entrée de gamme, sans une seule image à embarquer. |
| **Repeindre seulement quand le zoom change de plus de 25 %** | En dessous, l'écart ne se voit pas ; au-dessus, l'image floute. L'échelle de peinture est séparée de celle des animations : sans cela, un zoom animé déclenchait une repeinture à chaque image. |
| **Les zones à toucher sont de vrais boutons HTML** posés sur la scène | Le clavier, les lecteurs d'écran et la visite guidée les trouvent sans une ligne de plus. |
| **Le code commun est recopié dans chaque fichier** par `outils/jeu.js`, entre deux balises | Une simulation doit rester un fichier unique qui s'ouvre seul. On corrige à un seul endroit, comme pour le mode testeur. |
| **Le moteur pédagogique de chaque simulation ne change pas** | Missions, leçons, bilans, quiz et tests du modèle étaient justes et vérifiés contre le guide. Seuls la scène et l'habillage changent. |
| **Sombre seulement**, avec un bouton son à la place du bouton de thème | Une scène peinte pour la nuit se délave sur fond clair. C'est une exception assumée à la règle 7 de la charte. |

### Décision : montrer le matériel de la classe, pas un dessin d'élève

Les premières versions de la respiration montraient un enfant dessiné. Elles ont été rejetées :
l'alignement, l'habillement et le reste ne paraissaient ni cohérents ni naturels. Le **torse
ouvert de la salle de SVT** (côtes, sternum, bras, organes) l'a remplacé. L'élève connaît cet
objet, et il dit d'emblée « ceci est un modèle ». Le même principe a guidé les régimes : des crânes
sur un socle de collection, et les petits animaux dans le champ rond d'une loupe.

Peindre un crâne de façon crédible a demandé **trois couches**. La v4.53.0 les découpait mal :
boîte crânienne, mandibule, puis une face posée par-dessus. L'arcade ressemblait à une barre
collée sur l'os, et la mâchoire tournait autour d'un point qui n'était pas son condyle.
L'utilisateur l'a vu tout de suite : « on dirait que les membres sont assemblés sans qu'ils se
touchent ». Depuis la v4.54.0, le découpage suit l'anatomie :

1. au fond, la paroi de la boîte crânienne, vue dans la fosse temporale ;
2. la mandibule, qui pivote sur son condyle, logé sous la racine de l'arcade ;
3. devant, le crâne d'une seule pièce, arcade comprise. La fosse temporale y est creusée, avec un
   bord net au-dessus de l'arcade et un bord qui se fond vers le haut. On y voit le processus
   coronoïde monter dans l'ombre.

La règle vaut pour tous les animaux : **chaque pièce touche la suivante**, soit par une
articulation cachée sous l'os, soit par une base qui s'y fond. C'est aussi ce qui a amené à
ajouter le préfrontal et l'ectoptérygoïde de la vipère, le cou du papillon et les palpes
articulés du criquet.

### Ce que les bancs d'essai ont appris

Chaque scène a été photographiée en Chrome sans tête, en téléphone portrait, en téléphone paysage
et sur ordinateur. Ce qu'une relecture du code n'aurait pas montré :

- **La qualité automatique ne baissait jamais sur un appareil lent** (corrigé en v4.54.0). Le
  moteur faisait une moyenne qui n'avançait que d'un cran par image : à 2 images par seconde, elle
  restait au-dessus du seuil. Il compte maintenant les images sur une fenêtre de temps (1,5 s,
  puis 3 s). Avec un processeur ralenti 4× (`Emulation.setCPUThrottlingRate`), « Tous respirent »
  est passé de 2 à 23-31 images par seconde. Ce mal ne se voit qu'en mesurant sur un appareil lent.
- **Un mouvement doit se voir à l'échelle du téléphone.** Les côtes de la maquette s'écartaient
  de 6 unités, soit 3 px une fois la scène réduite : l'élève trouvait la SA3 « peu réactive ».
- **Une scène large devient minuscule sur un téléphone en portrait.** Les scènes qui s'étalent ont
  une seconde disposition. On y entre sous un rapport de 0,95 et on n'en sort qu'au-dessus de 1,1 :
  sans cet écart, la mise en page oscillait autour du seuil.
- **Les emojis d'Unicode 13 et après s'affichent en carré vide** sur Windows 10 et les vieux
  Android (🫁 🪱 🪰…). Les listes montrent des vignettes peintes par la scène elle-même. Neuf
  simulations hors SVT en utilisent encore ; ce n'est pas encore corrigé.
- **Une bulle de texte doit être mesurée** avant d'être posée, sinon elle sort de l'écran d'un
  téléphone.
- **Un décor doit déborder du cadre et s'estomper**, sinon un écran plus large que prévu en montre
  le bord.

### Le budget, tenu de justesse

Après conversion, respiration et alimentation pesaient 507 et 509 Ko en version téléchargeable,
pour un budget de 500. Plutôt que de retirer du dessin, `outils/autonomiser.js` retire les
commentaires et l'indentation des blocs communs, dans les fichiers téléchargeables seulement : 484
et 486 Ko, puis 494 et 493 Ko une fois les corrections de la relecture ajoutées. La source lisible reste dans `outils/jeu/` et en ligne. **La marge est faible** : la
prochaine simulation au style jeu devra surveiller son poids dès le début.

### Le mode testeur

Les testeurs devaient rejouer tout un parcours pour vérifier sa dernière mission. `?testeur` ouvre
tout, dans les dix-neuf simulations. Deux choix comptent :

- **il n'invente aucune réussite** : seules les missions réellement terminées s'enregistrent, et
  ce qu'il a ouvert se referme quand on le coupe ;
- **un seul bloc commun**, recopié par `outils/testeur.js`. Chaque simulation lit seulement
  `TESTEUR` dans ses fonctions de verrou. L'outil garde les fins de ligne de chaque fichier : le
  catalogue est en CRLF, et sans cette précaution `--verifier` signalait périmé un bloc identique.

### Reste à faire

Tester sur un vrai Android d'entrée de gamme : Chrome sans tête mesure la mise en page, pas la
fluidité ni la chauffe d'un téléphone à 2 Go de mémoire.

## Les retours des testeurs de PCT (v4.55.0)

Les premiers testeurs ont rendu leurs constats le 22/12/2026. Plusieurs portaient sur une version
d'avant le style jeu (aliments en rectangles, crâne du lion), mais quatre défauts étaient bien
réels.

### Décision : plus aucune question ne s'ouvre seule

Neuf simulations ouvraient le questionnaire deux secondes après la réussite, ou même pendant que
l'élève déplaçait encore un objet sur le banc d'optique. Les testeurs ont demandé que l'élève
décide lui-même. La règle vaut désormais partout : à la réussite, un bouton « Terminer
l'expérience → questions » apparaît, et rien ne s'ouvre sans lui. Sur le banc d'optique, la
mission se vérifie quand on lâche l'objet, pas pendant le glissement.

### Un blocage qui demandait deux conditions

« Conclure → Continuer » pouvait ne plus rien ouvrir. Il fallait conclure trop tôt, puis réussir
la mission sans que le bilan marque le questionnaire en attente. Une mission gagnée mène
maintenant toujours au questionnaire par le bouton du bilan.

### Toucher la bonne pièce quand les zones se recouvrent

Sur un petit écran, les zones grossies à 44 px se recouvrent. L'ancienne règle donnait toujours
le toucher à la plus petite zone : on touchait le crochet de la vipère et on obtenait la
mâchoire. La règle de `zoneSous` est maintenant la suivante :

- une zone **bien plus petite** que les autres (moins de 2,5 fois la surface) l'emporte si le
  doigt est dedans ;
- sinon, c'est la zone où le doigt est **le plus près du centre**, mesuré en proportion de sa
  taille réelle.

Limite connue : sur un écran de 360 px, l'incisive et la canine du lion sont à moins de 30 px
l'une de l'autre, et aucune règle ne départage un doigt posé entre les deux.

## La lampe de poche au style jeu (v4.56.0)

« Fabrique ta lampe de poche » est la première simulation de PCT à passer au style jeu, avec le
moteur commun (`outils/jeu/`). Le fichier ne contient aucune image : boîtiers, piles, ampoule,
réflecteur et établi sont peints au démarrage avec `peinture.js`.

### Décision : un repère de lampe, couchée ou dressée

Tout est dessiné dans le repère de la lampe : u le long de son axe, v en travers. Une seule
fonction, `P(u, v)`, la couche (écran large) ou la dresse (téléphone en portrait), où elle est une
fois et demie plus grande. Seuls les textes restent droits. L'orientation se décide une fois par
taille d'écran. Avant, le bilan qui s'ouvre rognait la place libre et faisait basculer la lampe
au moment même où l'élève regardait sa portée.

### Rien ne sort du plan

Retour sur la première version : des éléments dépassaient du plan. Un audit dessine la scène
seule sur une toile transparente, sans découpe, avec la caméra posée, et compte les pixels hors de
`J.libre`. Au départ, 10 cas sur 12 débordaient. Le premier responsable était l'établi, peint
d'une seule pièce de -560 à 760 unités : il filait sous la colonne et jusqu'au bord de l'écran.

- **Une découpe** aux coins arrondis borne tout le dessin à la place libre : c'est la garantie.
- **L'établi est peint à la largeur que la caméra montrera** (`J.camCible`), avec des bouts qui
  s'effacent avant le bord. Il est repeint à chaque nouveau cadrage, pas à chaque image.
- **Le mètre ruban n'apparaît qu'avec la lumière** : pendant le montage, la caméra serre la lampe
  et il sortait du cadre. Dressée, une potence le tient debout sur la planche.
- **Les textes glissent juste assez pour rentrer dans la vue**, halo compris. L'étiquette du
  boîtier est posée sur le chant de l'établi : au-dessus du corps, elle cachait l'interrupteur de
  la boîte de conserve.
- **L'étiquette du boîtier se règle sur la caméra visée**, zone et dessin. Sa taille dépendait du
  zoom du moment (`lisible`) : sa zone, mesurée pendant un mouvement de caméra, restait périmée,
  une fois 631 px de large. Et chaque image la mesurait à une taille nouvelle : 317 entrées de
  plus dans le cache de `J.mesurer` à chaque recul de la caméra, sans fin sur un téléphone. Les
  autres textes de la scène se mesurent à la taille 100, puis à la règle de trois : 18 mesures
  pour toute une glissade.
- **Le faisceau est peint point par point**, une fois par portée, à demi-finesse : plus clair sur
  l'axe, nul au bord, éteint avant le bord de la vue. Trois trapèzes superposés faisaient des
  marches.

### La relecture

- **Une seule fanfare** : `J.celebrer()` joue déjà `Son.victoire()`, la lampe la jouait deux
  fois. Une lampe qui reste noire (portée nulle, tant la tension est faible) joue `Son.erreur()`
  et non le carillon de la réussite. Une bonne réponse joue `Son.bien(2)` : le moteur n'a pas de
  niveau 3.
- **Le verdict du questionnaire s'écrit** (✔️, ❌ devant la réponse), comme dans la version
  publiée : la couleur seule n'atteint ni un lecteur d'écran, ni un élève qui confond le rouge et
  le vert.
- **📊 Mesures refait le verdict.** Rouvert après une réussite, le bilan perdait « Continuer » ;
  le défaut datait de la version publiée.

## Le repas de la journée : les retours d'un testeur (v4.56.0)

- **Chauffer après avoir déposé l'aliment.** Le réactif des sucres ne réagit qu'à chaud. Déposer
  la canne à sucre puis chauffer ne faisait rien : l'essai à froid restait figé. `basculerChauffe`
  refait à chaud chaque essai resté « il faut chauffer », et le tube change de couleur sous les
  yeux de l'élève. Le précipité d'un essai précédent est retiré quand un nouvel aliment tombe dans
  le tube, et le nouveau n'apparaît qu'une fois l'aliment tombé.
- **La consigne suit ce qui est dans le tube.** L'étape « à froid » ne se coche qu'avec la canne
  à sucre ; le bouton « Chauffer » ne clignote que s'il reste à chauffer (une étape peut avoir une
  cible calculée, lue partout par `cibleDe`) ; le bilan sans résultat positif dit quoi faire selon
  l'aliment testé et l'état du réactif.
- **L'aliment attendu est en vue au départ** : l'étal mélangé pouvait le cacher hors de l'écran.
  Les premières étapes des missions 2, 3 et 5 portent un `voir`, et l'étal est rangé avant que la
  mission ne s'affiche.
- **L'étal est mélangé** à chaque mission (Fisher-Yates), sans commencer par l'aliment écrit en
  premier. L'ordre écrit plaçait les aliments qui réagissent en tête.
- **Le carnet d'observation** : une valeur importante porte une couleur, celle de la scène, et
  s'allume un instant quand elle change. Le carnet est refait à chaque geste ; une valeur qui
  vient de changer reprend son éclat là où il en était, par un `animation-delay` négatif. Le
  thème commun gagne les classes `.val.cyan`, `.or`, `.vert`, `.co2`, `.rouge` et `.val.change`.

## Le repas de la journée : la maladie en photo (v4.57.0)

Un testeur a demandé de montrer, juste après le diagnostic, un enfant atteint de la maladie. Le
guide de 6ᵉ (activité 4) prévoit des « documents sur diverses maladies d'origine alimentaire :
kwashiorkor, marasme ».

- **Le choix des photos.** Les candidates ont été cherchées sur Wikimedia Commons, puis montrées à
  l'équipe avec leur source avant toute intégration. Elle a retenu trois enfants habillés et
  calmes, et écarté les photos d'enfants nus. Les licences ont été relues à la source, par l'API de
  Commons : CC BY-SA 4.0, domaine public du CDC, CC BY 2.0.
- **La légende ne dit que ce que la source dit.** Un rapport situait le visage de 1970 aux
  États-Unis ; la description du CDC ne donne aucun lieu (seule une catégorie ajoutée sur Commons le
  dit), la légende n'en donne donc pas. La photo de Dolo Ado a une photographe nommée, Cate Turton,
  et sa source demande ce crédit exact. Les signes sont nommés avec les mots du récit d'Ablawa,
  dans le guide : « bouffie », « gros ventre », « cheveux clairsemés », « cassants ».
- **Les fichiers vivent dans `medias/`**, en WebP de 420 à 480 px (47 Ko pour les trois). En ligne,
  ils ne se chargent qu'à l'ouverture de la visionneuse ; `autonomiser.js` les embarque dans la
  version téléchargeable (`embarquerMedias`). Si une photo ne se charge pas (le site, hors
  connexion), la visionneuse le dit et renvoie à la version téléchargeable.
- **Toute mention de `medias/` doit être embarquable.** La relecture a montré que le premier
  garde-fou laissait passer `../medias/`, `Medias/`, `url( medias/` ou un chemin construit par
  concaténation : le fichier distribué aurait réclamé un fichier absent. L'outil compte
  maintenant toutes les mentions de `medias/` (casse ignorée, commentaires compris) et s'arrête
  si une seule n'est pas une chaîne littérale qu'il sait remplacer. Un `./` devant est admis.
- **Le bouton a sa propre classe d'appel** (`a-voir`) : `surbrillerCible()` retire « appelle » à
  tout ce qui n'est pas la cible de l'étape, et la photo n'est la cible d'aucune étape. Elle reste
  facultative : rien ne s'ouvre seul.
- **Les valeurs des jauges de l'assiette** ne s'écrivent que si elles tiennent côte à côte. Sur un
  téléphone, carnet et bilan ouverts, la scène tombe à un tiers de sa taille : deux jauges ne sont
  plus qu'à 31 px l'une de l'autre, et « 2984 kcal » en fait 46.

## Les polices embarquées une seule fois (v4.57.0)

Pour faire de la place aux photos (le repas pesait 498,9 Ko sur 500), le poids des versions
téléchargeables a été décomposé : les polices en faisaient 212 Ko, 42 %. Les quatre `@font-face`
de `assets/polices.css` (Baloo 2 en 700 et 800, Inter en 400 et 600) pointaient vers quatre
fichiers identiques deux à deux, et `autonomiser.js` les embarquait tous : chaque police partait
deux fois. Le cache de l'outil évitait de relire un fichier, pas de l'écrire deux fois.

- **Ce sont des polices variables** (tables `fvar` et `gvar`) : un fichier couvre toutes les
  graisses. Un seul `@font-face` par famille, avec une plage de graisses (`700 800`, `400 600`),
  rend exactement la même chose. La valeur seule écrite avant la plage sert aux navigateurs
  d'avant 2018, qui ignorent les plages ; c'est la plus forte, pour qu'ils n'ajoutent pas de faux
  gras.
- **Vérifié au pixel près** : chaque famille, de 300 à 900, dessinée dans les 38 pages de
  `telechargement/` avant et après. Les graisses employées rendent à l'identique. Seules les
  graisses intermédiaires changent, et prennent enfin leur valeur : Inter 500 (l'écart « il faut
  … » des jauges de la lampe) n'était rendu qu'en 400.
- **Résultat** : 106 Ko de moins par fichier, 5,6 Mo au lieu de 7,5 pour les dix-neuf. Le repas
  passe de 499 à 393 Ko avant ses photos. Les fichiers s'appellent maintenant `baloo2.woff2` et
  `inter.woff2` ; les doublons sont supprimés.

## Les outils pour manger : l'élève a le droit de se tromper (v4.57.0)

Retours d'un testeur sur la SA2 de SVT 6ᵉ : l'escargot manque de fidélité (mission 6), le tri
des douze animaux se gagne en les rangeant dans l'ordre (mission 9), et le choix des outils de
la mission 11 menait droit au bon outil dès qu'on touchait le régime. Il demande aussi des
animations des pièces buccales, que son équipe fournira.

### Décision : rien ne montre la réponse

La mission 11 désignait l'outil attendu : toucher « zoophage » faisait clignoter les canines.
Elle est refaite en atelier. La commande décrit l'animal par ce qu'il mange, jamais par ses
outils (le test vérifie qu'aucun nom d'outil n'apparaît dans `qui`). Le tiroir propose cinq ou
six outils, mélangés, dont au moins deux gênants, et jamais un outil utile en premier
(`tiroirMelange`). La cible de l'étape n'est jamais une carte : `aEssayer()` ne désigne que
« Essayer » ou « Animal suivant ». Règle reportée dans le guide.

- **L'essai** (`essayerOutils`) rend `ok`, les gênants et les travaux sans outil. L'explication
  parle de l'animal, pas de l'outil : `pasPour()` dit « Or il ne mange pas de végétaux. »,
  jamais « les molaires broient » une seconde fois (le carnet l'a déjà dit à la pose).
- **Une erreur par plateau distinct** : refaire le même essai ne compte pas (`clePlateau`). Le
  verdict ne vaut que tant que le plateau n'a pas changé (`verdictCourant`) : les cartes
  reprennent leur couleur neutre dès qu'on en pose ou en retire une.
- **L'indice clignote** après deux essais ratés sur le même animal, tant qu'il n'est pas équipé.
- **Le tri de la mission 9** tire l'ordre de la réserve à chaque départ et à « Tout ressortir »
  (`ordreReserve`) : le lion jamais en premier, jamais trois animaux du même régime à la suite.
  Le test fait 3 000 tirages : plus de 2 900 ordres distincts, aucune contrainte violée. Au banc,
  un joueur qui range dans l'ordre fait de 2 à 6 sur 12.
- **L'escargot** est redessiné d'après l'achatine, sur une écorce neutre : une feuille rongée
  autour de lui aurait trahi son régime en mission 6, et au tri de la mission 9, où le médaillon
  aurait montré la même feuille que l'icône des phytophages. La mâchoire cornée, que cite le
  guide, devient une pièce à toucher (`OUTILS.machoire`) ; les étiquettes de la loupe prennent
  leur place écrite (`p.etiquette`) au lieu des deux bascules automatiques.

### La disposition se décide scène découverte

Le tri et l'atelier ont deux dispositions, large et étroite. Une première version figeait le
choix à la première mesure, tant que la fenêtre ne changeait pas de taille, pour que le bilan
qui s'ouvre ne fasse pas basculer le tiroir. Mais la première mesure tombe avant que le carnet
ne s'affiche : sur un téléphone de 360 × 640, la place libre paraissait haute (348 × 375), le
tiroir se rangeait sur deux lignes, et ses cartes tombaient à 44 px dans une place en réalité
large (348 × 276). `choixDisposition` suit maintenant la forme de la place libre, avec deux
seuils écartés (0,95 et 1,1), et ne bouge pas tant qu'un bilan ou une fenêtre la couvre. Cartes
du tiroir : 49 px sur ce téléphone, 74 sur un téléphone ordinaire, 61 en paysage, 128 sur
ordinateur.

Le tampon « IL NE PEUT PAS MANGER » passe sur le bord bas du plateau : en haut, il cachait la
croix rouge de la dernière carte d'une rangée pleine.

### Les animations : une fiche, pas de code dormant

La fiche pour l'équipe est dans `docs/animations-outils-pour-manger.md`. Poids mesurés sur deux
clips peints par la simulation (crâne du lion, trompe du papillon) : le WebP animé est trois
fois plus léger que le GIF ou l'APNG. Le fichier pèse 379 Ko : il reste environ 80 Ko de clips,
soit trois ou quatre. La visionneuse sera un voile écrit dans le HTML : une fenêtre créée par le
code fige la scène (le moteur dort tant qu'un `.voile` est visible et ne surveille que les voiles
présents au démarrage). Elle ne sera écrite qu'avec les premiers clips, pour être essayée avec
eux.

### Au banc

`test-modele.js` : 144 contrôles. Le banc joue les missions 6, 9 et 11 sur quatre formats :
un suiveur (qui touche ce qui clignote, et n'équipe donc rien), un apprenti (une carte à la
fois, il retire ce que l'essai désigne), un savant. Un piège du banc : toucher une carte 300 ms
après « Je corrige », pendant que la caméra revient du bilan, la manque parfois. Un enfant est
plus lent ; le banc attend maintenant 900 ms.

## La maquette du corps sur les vieux Android (v4.57.0)

`anatomie.js` appelait `roundRect`, absent avant Chrome 99 et Safari 16. Essai : la version
publiée de « Tous respirent », dans un navigateur privé de `roundRect`, s'arrête sur
« g2.roundRect is not a function ». Le bloc commun trace maintenant l'arrondi lui-même quand la
méthode manque (`rectRond`, quatre `arcTo`) ; même essai, aucune erreur, la maquette se peint.

## Combustions vives au style jeu (v4.58.0)

« Combustions vives » est la deuxième simulation de PCT au style jeu. La scène est peinte au
démarrage avec `peinture.js` : paillasse, bougie, cloche, étagère, flacon d'eau de chaux, pot de
sulfate de cuivre, analyseur à deux jauges. Le modèle tient entre `/*__DEBUT MODELE__*/` et
`/*__FIN MODELE__*/` ; `test-modele.js` le rejoue sans navigateur.

### Décision : le modèle ne dit que ce que la paillasse montre

L'ancienne version comptait des « unités » de dioxygène, et son bilan disait que « rien ne
disparaît ». Le guide de 6ᵉ fait observer : des corps disparaissent, d'autres apparaissent. Le
modèle suit ce qu'un élève verrait sur la paillasse :

- la flamme s'éteint **vers 15 % de dioxygène**, pas à zéro ; le dioxyde de carbone vaut
  0,7 fois le dioxygène consommé, soit environ 4 % à l'extinction ;
- 8 s de flamme par litre d'air : 8, 16, 24 et 32 s pour les quatre cloches ; le défi de 28 s ne
  se gagne qu'avec la cloche de 4 L ;
- le chrono ne compte que sous la cloche ; on n'allume pas sous la cloche ; on ne change pas une
  cloche posée ;
- la paillasse est neuve à chaque mission. C'était la cause du retour des testeurs sur la
  mission 6 : la buée laissée par la mission 5 validait ses étapes dès l'ouverture ;
- chaque réactif a son **témoin**, et le témoin est une étape : l'eau de chaux reste limpide
  dans l'air de la pièce, le sulfate de cuivre reste blanc sur une cloche sèche.

### Lever la cloche efface la cause de l'extinction

Constat de relecture, bloquant. Après l'extinction, l'élève levait la cloche, puis la reposait
sur la bougie éteinte : l'air était neuf, la jauge clignotait comme cible, et le carnet notait
« La flamme s'est éteinte à 21 % de dioxygène ». La mission 4 était gagnée sur le contraire de
ce qu'elle enseigne. Le modèle gardait `cause = 'air'` après la levée. Lever la cloche renouvelle
maintenant l'air **et** remet la cause à zéro : le relevé est refusé, le carnet écrit « éteinte »
et le triangle du feu montre ce qui manque vraiment pour rallumer, la chaleur.

### Une animation ne survit pas au changement de mission

Le moteur met les animations en pause sous une fenêtre et les reprend ensuite. Une allumette
encore en vol quand l'élève touchait « Terminer » reprenait donc dans la mission suivante, sur
une paillasse remise à zéro : erreur JavaScript, boucle arrêtée, écran figé jusqu'au
rechargement. Même cause, autre effet : une cloche dessinée posée quand le modèle la disait
levée, et une flamme qui brûlait sans fin sous ce verre.

- **Dans la simulation** : `recaler` augmente un compteur de génération. Chaque animation garde
  le sien et abandonne, étape et fin, s'il a changé.
- **Dans le moteur** (`outils/jeu/moteur.js`) : une erreur levée par une scène n'arrête plus la
  boucle. L'animation fautive est retirée ; une image en panne referme ce que le dessin a laissé
  ouvert ; l'erreur est relancée à part, pour rester visible dans la console et dans les bancs.
  Après soixante images en panne de suite, la boucle s'arrête, comme avant, et repart à la
  prochaine fenêtre fermée. Essai sur les cinq simulations au style jeu (animation, fin
  d'animation, dessin, mise à jour en panne) : avant, la première erreur figeait le temps du
  jeu ; après, il continue dans les vingt cas.

### Le tri qu'on ne devine pas

Mission 7 : quatre étiquettes à ranger dans « ce qui disparaît » et « ce qui apparaît ». La
première règle de mélange interdisait l'ordre de la réponse ligne par ligne et colonne par
colonne. Il ne restait que 8 ordres sur 24, toujours en diagonale : savoir où va la cire donnait
les trois autres. Tout ordre est maintenant permis, sauf celui de la réponse et son miroir.

### Des questions qu'on ne devine pas à leur forme

La relecture a compté : dans 30 questions sur 43, la bonne réponse était la plus longue, souvent
deux à trois fois plus que les autres, et les sept pièges du quiz se répondaient tous par
« Non ». Les mauvaises réponses portent maintenant une fausse raison, tirée d'une idée fausse
d'élève. Après correction, la bonne réponse n'est la plus
longue que dans 13 questions sur 43, et trois pièges sur sept se répondent par « Oui ».

### Deux titres au même endroit

Quand l'évènement observé terminait la mission, « La flamme s'éteint » et « Mission réussie ! »
partaient au même instant, au même point : illisibles pendant une seconde et demie, et c'est
l'observation qui était cachée. Les titres passent maintenant par une file (`annoncer`,
`majTitres`) : la réussite attend la fin du titre de l'observation, et sa fanfare part avec
elle. Sur écran large, l'analyseur est accroché en haut à droite : le titre se centre à sa
gauche (`bandeTitre`), au lieu de s'écrire dessus.

### Le temps borné

La construction a pris deux heures, les trois relectures une heure et demie : 31 constats, dont
deux bloquants. Le correcteur a reçu une échéance et a été arrêté à l'heure dite, bloquants et
importants corrigés. La dernière vérification a été faite à la main, sur le fichier final. Ce
qui reste est écrit dans le CHANGELOG, sous « Limites connues » : le très petit téléphone
(320 × 568), les boutons de 40 px en paysage (thème commun), et l'accord à trouver avec « La
flamme de la bougie ». Une relecture trouve toujours un défaut de plus : sans échéance, la
version ne sort pas.

### Au banc

- `node simulations/combustions/test-modele.js` : 285 vérifications, 0 échec. Le test couvre
  aussi les missions (la cible mène toujours au bout, les départs ratés désignent un geste qui
  peut réussir) et la progression sauvegardée.
- Les dix missions au doigt, de l'accueil à la paillasse libre, sur 390 × 844, 844 × 390,
  360 × 640 et 1366 × 768 : dix sur dix, 22 réponses de questionnaire, aucune erreur. Même
  parcours sur le fichier téléchargeable.
- Audit sans découpe, onze formats, 638 cas : aucun pixel hors de la place libre, sauf 6 pixels
  d'un halo en mission 6 sur un écran de 1024 × 600, cachés par la découpe. Douze autres cas
  signalent des zones sous le bilan du tri, ouvert par-dessus la scène sur petit écran ; cinq, le
  plan de mission ouvert de force sur 320 × 568.
- Bancs des relecteurs rejoués : relevé à 21 % refusé ; boucle vivante après un changement de
  mission en pleine animation ; 22 ordres de tri sur 24, six motifs de bacs.
- Poids du fichier téléchargeable : 359 Ko (232 avant), sous les 500 Ko.

## Le banc d'optique au style jeu (v4.59.0)

« Banc d'optique » est la troisième simulation de PCT au style jeu, et la première où l'élève
glisse un objet au doigt. Un seul fichier sert trois classes. La scène est peinte avec
`peinture.js` : rail gradué, cavaliers, lanterne, bougie, balle, plaque percée, lentille, écran.
Le modèle tient entre `/*__DEBUT MODELE__*/` et `/*__FIN MODELE__*/` ; `test-modele.js` le rejoue
sans navigateur.

### Décision : un seul plan pour tous les écrans

L'ancienne version refusait le téléphone tenu droit (« Tourne ton téléphone ! »). Le banc mesure
100 cm et l'écran 20 cm : à la même échelle, l'un demande de la largeur et l'autre de la hauteur.
La scène a donc deux étages. En bas, le banc de profil, à l'échelle (1 cm = 10 unités). En haut,
l'**écran vu de face**, toujours présent : on y lit la tache de lumière, l'ombre ronde de la
balle, l'image de la bougie. Sur un téléphone couché et sur un ordinateur, le panneau de mission
passe dans une colonne à gauche. L'ambiance est `'nuit'`.

L'objet des lentilles est une bougie et non plus une flèche : sa flamme en bas de l'image montre
le renversement. Quand l'image est trop petite pour qu'on le voie, une loupe la redessine
grossie dans un coin de l'écran vu de face.

### Décision : trois parcours dans un fichier

Les programmes officiels rangent les sources et la ligne droite en 5ᵉ (SA 4), les ombres en 4ᵉ
(SA 5), la chambre noire en 4ᵉ (SA 6) et les lentilles en 3ᵉ (SA 6). L'ancienne version avait un
seul parcours de douze missions. Le modèle porte maintenant `PARCOURS` : 5ᵉ (missions 0 à 3), 4ᵉ
(2 à 5), 3ᵉ (6 à 11). La classe vient de l'adresse (`?classe=5e`), sinon de la progression,
sinon l'accueil la demande. La clé `ike-optique-progression` et les numéros de mission ne
changent pas ; un champ `classe` s'y ajoute, et la maîtrise du quiz est gardée par classe
(`'5e:souviens'`). Le banc libre et le quiz s'ouvrent à la fin du parcours de la classe, avec son
matériel et ses cinq questions par niveau.

Dans le catalogue, `progressionDe(dossier, parcours)` ne compte que les missions de la classe de
la carte, et les trois cartes ouvrent la simulation avec leur classe. `outils/fiches.js` lit
`PARCOURS` : la fiche pédagogique dit quelles missions vont à quelle classe.

### Le modèle : ce qu'on juge est ce qu'on lit

- `calculer(elems)` est pure : mêmes éléments, même scène. Elle rend les rayons, le cône
  d'ombre, ce que l'écran reçoit et l'image nette.
- **Le banc est neuf à chaque mission.** C'était la cause du retour des testeurs sur la
  mission 7 : le matériel de la mission d'avant restait sur le banc, et cinq missions sur douze
  se gagnaient en posant un élément.
- **Une étape au plus par appel** de `evaluer`. Une étape déjà vraie quand elle s'affiche est
  revue une fois, 1,8 s après son annonce, hors d'un geste (`revoirApresAnnonce` dans la scène).
- Les étapes comparent **le nombre écrit au carnet** (`fois(k)`, arrondi au dixième).
- `masques()` dit ce que la scène ne montre pas encore : l'image avant la prédiction de la
  mission 5, le foyer avant que l'élève l'ait trouvé en mission 7.
- `predictionPossible()` : les deux moitiés de l'écran ne sont proposées que si y répondre valide
  l'étape. Sinon la réponse se montrait sans que la mission avance.
- « Tient sur l'écran » exige que ni l'image nette ni l'image vue ne dépassent
  (`imageDeborde`). L'écran un peu trop loin, l'image nette faisait 10 cm et l'image vue
  11,2 cm : la mission 12 se gagnait avec une image coupée.

### Le premier glisser du moteur commun

La scène reçoit les gestes libres du moteur (`appui`, `glisse`, `relache`). L'élément ne part
qu'après 9 px : un doigt qui tremble choisit sans déplacer. Il se soulève, passe au-dessus des
autres et se repose à 3 cm au moins de ses voisins (`reposer`). Rien n'est vérifié tant qu'il
est tenu. Deux flèches ◀ ▶ avancent d'un cran de 0,5 cm.

Constat de relecture : au départ de l'élément, le code rendait au doigt tout le chemin déjà
parcouru. Avec un premier pas de 60 px, l'élément restait 60 px derrière le doigt ; un geste fait
d'un seul pas ne déplaçait rien. On ne rend plus que les 9 px du seuil.

Leçon pour les bancs d'essai : deux touchers injectés à plus de 500 ms d'écart font un appui
long. Les touchers portent maintenant leur horodatage.

### Ce que la relecture a trouvé

Quatre relecteurs, en deux temps. Sur le modèle et les textes : 28 constats, dont un bloquant
trouvé deux fois. Sur la scène : 22 constats, aucun bloquant, 9 importants.

- **Bloquant** : le diagnostic « La plaque percée est derrière la bougie. Elle ne reçoit pas de
  lumière. » était faux, une flamme éclaire tout autour d'elle. Il dit maintenant : « … est à
  gauche de la bougie. Sur ce banc, on suit la lumière qui part vers la droite. »
- Sept indices et un diagnostic donnaient la réponse. Ils disent où regarder.
- Les missions 3 et 5 se gagnaient avec une ombre ou une image qui débordait de l'écran.
- Mission 2 : sur 76 places de la plaque sur 141, aucune hauteur de lampe n'amenait la tache sur
  la croix, et rien ne le disait. Un diagnostic calculé le dit : « D'ici, aucune hauteur de lampe
  n'amène la tache sur la croix. Glisse la plaque. »
- Mission 12 : une à trois places gagnantes seulement. Le seuil passe de 3 à 2,5 fois : cinq
  places pour une bougie de 2 cm, une pour une bougie de 4 cm.
- Mission 11 : une quatrième étape fait regarder la bougie collée à la lentille, à peine
  grossie, avant de la grossir trois fois.
- Scène : les messages se posaient sur ce qu'ils commentaient, et la phrase de la prédiction
  restait par-dessus le questionnaire. Les messages vont en haut, et une fenêtre qui s'ouvre les
  retire. Le carnet coupait deux libellés par « … ». Le curseur de la lampe mesurait 69 × 28 px.
  Sur un petit téléphone, la lueur de la tache couvrait la croix de la mission 2.

### L'audit a rattrapé une correction

Pour que la légende « L'écran, vu de face (en cm) » ne touche plus le « +10 » de la graduation sur
un cadre étroit, le correcteur l'avait remontée de 0,27 fois sa taille. Le contrôle écrit pour
cette retouche passait. L'audit « rien ne dépasse », rejoué sur les onze formats, a compté 271 cas
sur 616 où elle sortait de la place libre : 2 à 4 px sur un téléphone, 16 px sur un grand écran,
57 px au pire avec « À travers la lentille », dont le « À » est plus haut. La légende a repris
sa hauteur. C'est son texte qui s'adapte à la largeur du cadre : « L'écran, vu de face (en cm) »,
sinon « L'écran, vu de face », sinon « Vu de face ». Elle ne dépasse plus le cadre, donc ne
touche plus la graduation.

### Au banc

- `node simulations/optique/test-modele.js` : 513 vérifications, 0 échec. Le test couvre aussi
  les missions (une étape au plus par appel, places gagnantes comptées), les trois parcours et
  la progression sauvegardée.
- Contrôle des textes : 35 règles, 0 échec. La bonne réponse est la plus longue dans 11
  questions sur 60, la plus courte dans 23 ; 515 phrases, la plus longue fait 15 mots.
- Les quatorze missions des trois parcours au doigt, de l'accueil au banc libre, sur 390 × 844,
  360 × 640, 844 × 390 et 1366 × 768 : 56 gagnées sur 56, aucune erreur. Une note : sur
  844 × 390, le bouton « Continuer » du questionnaire dépasse le bas de l'écran de 1 px. Même
  parcours sur le fichier téléchargeable, sur 390 × 844 : 14 sur 14.
- Audit sans découpe, onze formats, 28 états, plan replié puis déplié, 616 cas : aucun pixel
  hors de la place libre sur dix formats. Sur 320 × 568, plan déplié de force en mission 11 :
  12 pixels à 1 px du bord, et le plan passe de 13 px sous la barre du bas. 91 cas signalent un
  écran vu de face sous 110 px ou une scène rétrécie : 42 sur 320 × 568, 32 sur 700 × 700, 15
  sur 360 × 640 (plan déplié de force) et 2 sur 568 × 320.
- Un contrôle par correction de la relecture (`corrections.js`) : 121 sur 121. Le glisser : 54
  contrôles, aucune faute. Les trois classes : 54 contrôles, aucune faute. Les deux titres de
  réussite sur onze formats : 22 sur 22 dans la place libre.
- Démarrage, 17 cas sans erreur : navigateur sans `roundRect`, `at`, `replaceAll`,
  `structuredClone`, `hasOwn` ni `ResizeObserver` ; stockage interdit, stockage plein ; dix
  progressions abîmées ; classe inconnue ou différente dans l'adresse.
- Catalogue : liens avec `?classe=`, progression par classe dans quatre états du stockage,
  ancienne forme `faits`.
- Poids du fichier téléchargeable : 376 Ko (254 avant), sous les 500 Ko. Les dix-neuf fichiers
  ouverts seuls sur téléphone et sur ordinateur : aucune erreur, aucune requête vers l'extérieur.

## La flamme de la bougie au style jeu (v4.60.0)

« La flamme de la bougie » est la quatrième simulation de PCT au style jeu. C'est la première où
l'élève tient un outil par une prise, et où le temps passé sans bouger compte. La flamme est
peinte avec `peinture.js`, en gros plan. Le modèle tient entre `/*__DEBUT MODELE__*/` et
`/*__FIN MODELE__*/` ; `test-modele.js` le rejoue sans navigateur (555 vérifications).

### Décision : les quatre zones du guide, et son fil de métal

Le guide officiel (p. 59 à 61, figure 4) explore la flamme avec un fil de métal fin. Il nomme
quatre zones : sombre, jaune, orange, bleue. Il écrit une seule température : « 1000 °C env. »,
pour le fil devenu incandescent dans la zone bleue et la zone orange. L'ancienne version avait
trois « parties », un « liseré » bleu sur tout le pourtour, un thermomètre et trois températures
(600, 1000 et 1400 °C) qui ne viennent pas du guide.

La nouvelle version reprend la figure du guide : le bleu en bas, la zone sombre autour du haut de
la mèche, le jaune au milieu, l'orange en haut et sur le bord. Le thermomètre disparaît. L'élève
regarde le bout du fil : il ne change pas, il se couvre de noir, il devient rouge. Les noms des
zones n'apparaissent qu'à la réussite de la mission 1 (`masques(i, mem).noms`, vrai = cacher) :
jusque-là le carnet note des lieux (« tout en bas », « près de la mèche », « au milieu », « tout
en haut »).

### Le modèle : des formes, pas des bandes

Les zones sont des fonctions de la hauteur `y` (unité « u », la flamme mesure 50 u) :

- `demiLargeur(y) = W × sin(π × (y / H)^0,6)` : le fuseau, le plus large vers y = 16 ;
- `hautBleu(x) = Y_BLEU + C_BLEU × (x / W)²` : le haut du bleu est une coupelle ;
- `demiSombre(y)` : un dôme posé sur le bleu, de Y_BLEU à Y_SOMBRE ;
- `demiJaune(y)` : une part de la largeur, fermée par une arche de Y_ARCHE à Y_ORANGE.

`zoneEn(x, y)` en sort. Aucune zone ne finit par une coupe droite : la première version du
modèle avait des bandes, et la flamme peinte avait des marches. Chaque zone contient un disque de
4 u de rayon : c'est ce qui la rend trouvable au doigt.

### Le modèle : un trait ne gagne rien

- **Un effet demande du temps sans bouger.** Le noir, le rouge, le dépôt sur la soucoupe et la
  brûlure de l'allumette ne s'accumulent que sous `V_MAX` (14 u/s). La vitesse monte d'un coup et
  retombe en douceur : un doigt qui file ne « s'arrête » pas entre deux images.
- **Une étape ne se valide que lorsque l'outil est lâché** (`evaluer` ne rend rien tant que
  `pose === 'main'`), et une étape au plus par appel. L'outil lâché reste dans la flamme et
  continue de chauffer ou de noircir : ses constats arrivent alors par `avancer`, et la scène
  revoit la mission. L'allumette était l'exception : ses marques n'étaient lues qu'au lâcher ou
  à la sortie de la flamme. Glissée puis lâchée aussitôt (le geste le plus naturel au doigt),
  elle noircissait sans que le jeu le voie. `avancer` lit maintenant ses marques tant qu'elle
  est lâchée dans la flamme. Le test compare 200 « glisser-lâcher » à « tenir 2,5 s puis
  lâcher » : même fin partout, et aucun reproche lu avant une réussite.
- **Le bout du fil, ce sont ses trois premiers points.** Un constat demande qu'ils soient tous
  dans la même zone. Sinon le fil reste muet : la relecture a trouvé que cela arrivait un arrêt
  sur deux dans la zone orange. Un diagnostic le dit maintenant.
- **Un constat se fait une fois par paillasse** et porte son rang : le carnet sait dans quel
  ordre l'élève a trouvé les deux endroits rouges.
- **Pas de reproche après une réussite.** `evaluer` marque le geste qui vient de valider une
  étape (`geste.fini`) ; `diagnostic` se tait jusqu'au prochain `prendre`. Sans cela, l'élève qui
  venait de couvrir son fil de noir lisait « Ce n'est pas ce que tu cherches » : l'outil lâché
  était déjà jugé pour l'étape suivante.
- **« Deux marques » demande la zone sombre.** L'allumette compte le temps passé à brûler avec
  son milieu à l'abri (`allumette.abri`). Deux arrêts de suite, loin de la mèche, donnaient les
  mêmes deux marques.
- **La soucoupe bute sur la mèche** (`basPour`) : près de l'axe, elle ne descend pas sous
  y = 13 ; plus loin la borne redescend en pente, sans saut.

Le test rejoue chaque mission par ses seuls gestes, vérifie qu'un trait à 40 u/s ne laisse ni
trace ni constat, balaie 1132 arrêts du fil dans la flamme (aucun ne reste sans constat ni
message), et relit les textes du modèle : 15 mots au plus par phrase, aucun mot écarté, aucun
diagnostic qui nomme une zone.

### La peinture suit le modèle

La flamme est peinte point par point d'après `demiLargeur`, `hautBleu`, `demiSombre` et
`demiJaune` : la couleur de chaque point vient de sa zone et de sa distance aux limites, avec un
fondu de 0,8 u à cheval sur chaque limite. Un contrôle compare la toile peinte à `zoneEn` sur une
grille de 0,25 u : 19 970 points, aucun désaccord. L'ancienne version dessinait la zone sombre
en amande et la mesurait en tronc : en haut de la zone, le dessin était jaune là où le
thermomètre lisait « zone sombre ».

Les outils sont des objets tenus par une prise : le manche du fil, une pince en bois pour la
soucoupe et l'allumette. La prise est à 30, 26 ou 52 u du point utile (`DESSIN.L`) : le doigt ne
cache pas ce qu'il faut regarder. Le côté de la prise suit le doigt quand il passe l'axe. La
flamme s'écrase sous la soucoupe : `DESSIN.flamme` reçoit `plafond` et `plafondX`.

### Décision : la mission 5 s'accorde avec « Combustions vives »

L'ancienne mission 5 disait le dioxygène « épuisé », faisait monter l'eau d'un cinquième et en
tirait la composition de l'air, et écrivait que « seul le dioxygène a brûlé ». Trois erreurs, et
une contradiction avec « Combustions vives », publiée, où la flamme s'éteint vers 15 % : « il en
reste, mais plus assez ». Ici `O2_EXTINCTION = 15`, jamais affiché. L'eau monte « un peu »
(`EAU_FIN = 0,13`), surtout après l'extinction, quand le gaz refroidit. Le litre sur cinq est
donné comme un fait, avec la phrase du guide (p. 61) : « Des expériences plus précises le
montrent. » Le guide, lui, fait retourner un bocal et l'ouvrir sous l'eau ; la cloche posée sur
l'eau est gardée de l'ancienne version.

### Ce que la relecture a trouvé

Deux tours. Le premier sur le modèle et les textes (deux relecteurs, 22 constats, un bloquant : le
« à retenir » de la mission 4 contredisait l'étape que l'élève venait de réussir). Le second sur
le code de la scène, sans navigateur, par deux relecteurs (le parcours et la progression ; les
gestes et les vieux navigateurs), puis un vérificateur par relecteur, chargé de réfuter chaque
constat : 14 constats, tous confirmés, 13 corrigés.

- **Les boutons des choix empilés** (prédictions des missions 3, 4 et 5). `zones()` calculait
  leur place par rapport à l'écran (la place libre), en unités de scène, avec la caméra du
  moment ; le moteur ne rappelle `zones()` qu'à `J.majZones()`. Quand le plan de mission se
  repliait, la caméra glissait, le dessin (recalculé à chaque image) suivait l'écran et les
  boutons suivaient la scène. `maj` compare maintenant une clé (caméra et place libre,
  arrondies) et rappelle `J.majZones()` quand elle change, tant qu'une pile attend. Les autres
  simulations ne sont pas touchées : leurs zones de prédiction sont des objets de la scène.
- **Le diagnostic n'était relu qu'au lâcher et sur événement.** Un outil lâché là où le constat
  est déjà fait ne produit plus d'événement : le message restait celui du lâcher. `maj` le relit
  toutes les demi-secondes tant qu'un outil est lâché (`relireDiagnostic`, sans valider d'étape).
- **La cloche tenue.** `poserCloche` et `leverCloche` n'étaient appelés qu'au lâcher : tenue en
  l'air, la cloche restait posée pour le modèle. `glisse` lève le modèle dès que la cloche
  tenue passe le seuil de 2 u.
- **Le temps s'arrête sous la visite guidée** (`maj` sort si `visiteIdx >= 0`) : la visite
  n'est pas un `.voile`, la boucle ne dormait pas.
- **Une vérification manquée sous une fenêtre est rejouée** (`missionARevoir`) à la première
  image sans fenêtre. **Une revue par lâcher** : `surEvenements(ev, true)` laisse `finDeGeste`
  évaluer seul, sinon deux étapes se validaient dans le même instant.

Les bancs existants n'avaient vu aucun de ces défauts. Le défaut des boutons leur échappait par
construction : ils répondaient aux prédictions par le bouton (ou par `predireChoix`), jamais en
touchant l'endroit où le choix est dessiné. Le banc `pile.js` touche le centre du dessin et lit
la réponse notée ; rejoué sur la page d'avant, il échoue (témoin).

### Le thème commun : deux propriétés sans repli

`inset` date de Chrome 87 et `dvh` de Chrome 108. Un navigateur plus ancien ignore la
déclaration : `.voile` n'avait plus ni côtés ni taille, `#colonne` plus de hauteur maximale.
Le thème écrit maintenant `top:0; right:0; bottom:0; left:0;` avant `inset:0`, et
`max-height:calc(100vh - 16px)` avant la ligne en `dvh`. Faute de vieux navigateur, l'essai
retire ces déclarations d'une copie (c'est ce que fait un navigateur qui ne les connaît pas) et
compare neuf mesures de mise en page à celles de la page entière, sur trois formats : identiques
après la correction, huit différences avant.

### La fluidité (retour A6)

Un testeur avait écrit : « sur mobile, déplacer les instruments est très peu fluide ». Cause lue
dans l'ancien code : toute la scène SVG était détruite et refaite à chaque image (une quarantaine
de nœuds, six dégradés repassés par l'analyseur HTML), et `getScreenCTM` était appelé à chaque
mouvement du doigt. Le canvas du moteur supprime ces causes.

La mesure ne prouve pas le gain. Banc : 360 × 640 × 2, un doigt promène l'outil, processeur
ralenti 4 fois (`Emulation.setCPUThrottlingRate`).

| Images par seconde | Sans carte graphique | Avec |
|---|---|---|
| Ancienne version | 60 | 59 |
| Nouvelle version | 15 | 60 |
| « Combustions vives », « Banc d'optique » (au repos) | 16 | 60 |

Deux biais. Le ralenti ne touche que le fil principal. Et le navigateur de test, sans carte
graphique, dessine la toile sur ce fil, alors que le SVG de l'ancienne page est tramé ailleurs.
L'ancienne page est avantagée, et la plainte du testeur n'est pas reproduite : seul son
téléphone tranchera. Ce qu'on sait : `dessiner` coûte 0,6 ms par image (0,9 pour le banc
d'optique) et `maj` 0,02 ms.

Le départ, lui, a une image longue : peindre les vignettes de la flamme prend de 120 à 180 ms sur
l'ordinateur d'essai. Le moteur ne mesure la cadence que deux fois, au départ (après 1,5 s, puis
3 s) : une image longue à ce moment peut faire baisser la qualité pour toute la séance. À
reprendre : peindre les vignettes avant la première mesure.

Leçon de banc : les parties au doigt se jouent à deux navigateurs au plus. À trois, un trait à
40 u/s a ralenti sous la vitesse limite et a laissé un constat ; rejouée seule, la partie passe.

### Limites

- Aucun vrai téléphone, aucun vrai vieux navigateur : voir le CHANGELOG.
- Le clavier ne tient aucun outil : la toile n'écoute que les pointeurs.
- `placerZones` grossit les boutons à 44 px : sur 320 px, deux ronds de prédiction de la
  mission 2 se recouvrent d'un demi-pixel.
- Le message du lâcher d'une allumette posée trop vite reste « Trop vite. Reste sans bouger »
  pendant la seconde où ses marques se forment, alors qu'elle ne bouge plus.
- Les relecteurs de la scène n'ont pas relu les peintures, ni comparé ligne à ligne avec le banc
  d'optique.

## Pourquoi mes marmites noircissent ? au style jeu (v4.61.0)

« Pourquoi mes marmites noircissent ? » est la cinquième simulation de PCT au style jeu. Un
réchaud à mèche vu de côté, une marmite qu'on tient par son anse, une flamme en gros plan pour
les témoins, et la lanterne tombée de la mission 8. Les peintures tiennent dans deux blocs :
`DESSIN` pour la cuisine (missions 1 à 7), `DESSIN_FEU` pour l'incendie. Le modèle tient entre
`/*__DEBUT MODELE__*/` et `/*__FIN MODELE__*/` ; `test-modele.js` le rejoue sans navigateur (586
vérifications).

### Le retour du testeur : un témoin qui n'existait plus au moment du clic

Le testeur de la mission 5 a écrit qu'il fallait prendre le verre, la soucoupe ou la poudre
blanche avant d'allumer : ensuite, on ne pouvait plus les déplacer. Rejoué sur l'ancienne page :
à la souris, flamme allumée, le verre ne se prenait jamais (6 essais sur 6) ; au doigt, il se
prenait (6 sur 6). La cause : `animer()` refaisait les groupes SVG `.temoin` à chaque image tant
que la flamme brûlait. L'élément touché par la souris était remplacé avant le lâcher. Le doigt,
lui, garde sa cible d'un bout à l'autre du toucher.

La nouvelle scène ne garde aucun élément par objet : tout est peint sur la toile, et la prise d'un
témoin est un point calculé à chaque appui (`SCENE.prise()`), là où il est dessiné. Le banc
`temoin.js` le prend pendant que la flamme brûle 53 fois sur 54, au doigt comme à la souris ; le
seul appui refusé tombe pendant une question de prédiction.

### Décision : le réchaud se règle à la main

- **La molette de la mèche** se glisse de haut en bas, **la bague de l'air** de gauche à droite.
  Les curseurs et leurs nombres disparaissent : l'élève regarde la mèche qui dépasse, les fenêtres
  de la bague, et la flamme.
- **On allume avec une allumette** prise dans sa boîte. Sans air, la flamme s'allume, faiblit et
  s'éteint (`etouffee`).
- **La marmite se pose sur les supports du réchaud** : sa hauteur n'est plus un réglage.
  L'ancienne commençait à 1 cm de la mèche, et toutes les flammes fumaient.
- **La bague transpose la virole du bec Bunsen**, que montre le guide. Un vrai réchaud à mèche
  n'en a pas : on y règle surtout la mèche. Ce choix est à faire relire par un enseignant.

### Le modèle : la flamme qui fume

- **La flamme fume quand la mèche dépasse ce que l'air peut brûler** : `exces = meche / air − 1`.
  On ne dit plus « la flamme jaune » : une bougie est jaune et ne fume pas.
- **Le rendement va de 0,52 (flamme bleue) à 0,26.** L'ancien calcul donnait 12 %, quatre fois
  moins : l'eau mettait des heures. Mission 7, mèche 8 : 14 minutes avec la flamme bleue, 28 avec
  l'air à 3. Le temps du modèle va 120 fois plus vite (`ACCEL`) : une seconde vaut deux minutes.
- **Les témoins** : la soucoupe garde 15 échantillons de noir sur sa largeur ; le verre
  porte son gaz, sa buée, son noir, l'eau de chaux et la poudre. Un effet ne s'accumule que sous
  `V_MAX` (8 u/s). La prise est à 90 px au moins du point utile. Lâché près de son support, le
  témoin y retourne (`reposer`) : la soucoupe est essuyée, le verre se remet à l'endroit.
- **Une étape au plus par appel, et rien tant qu'un objet est tenu.** Pendant qu'une prédiction
  attend, la scène ne prend aucun appui (`S.question()`). En mission 7, les réglages sont
  verrouillés (`'tout'`) jusqu'à la prédiction ; ensuite, le verrou devient `'meche'` : l'air
  s'ouvre, la mèche reste où elle est.
- **Ce qui a validé une étape reste acquis** (`mem.acquis`). « Recommencer » appelle
  `etatNeuf(i, mem)` : la paillasse est neuve, l'élève reprend à l'étape où il était.
- **Une prédiction demande un essai après elle** (`mem.rangPrediction`) : en mission 5, l'élève
  qui avait déjà fait les deux flammes voyait la question avec la réponse au carnet.

### Mission 8 : l'élève ne joue plus le pompier

La lanterne de Sissi est tombée. Sissi s'éloigne et crie ; les voisins, des adultes, arrivent.
L'élève prédit ce que fera le seau d'eau, puis touche chaque moyen et regarde ce qu'il fait : l'eau
étale le pétrole en feu (`ampleur` × 1,3), les feuilles l'éparpillent (quatre foyers), le sable et
l'extincteur l'étouffent. Le « à retenir » commence par « éloigne-toi, crie « Au feu ! », appelle
un adulte ». Les quatre moyens se touchent, ils ne se portent pas : c'est une limite connue.

### La scène

- **Trois cadres** (`GEO.cadres`) : la cuisine, la flamme, la lanterne. La caméra garde un cadre un
  peu élargi : la marmite soulevée qui montre son fond, la tablette du témoin et sa pince.
- **Les choix de prédiction sont dessinés sur la scène**, empilés, leur texte à 21 px au plus.
  Après l'assemblage, la question n'était affichée nulle part : l'étape de prédiction disait « D'abord,
  dis ce que tu penses. », et la vraie question dormait dans `prediction.question`. L'étape a
  maintenant la question pour texte, comme dans « La flamme de la bougie ».
- **« Recommencer »** : `paillasseNeuve` appelait `lancerMission(i)`, qui repart d'un
  `suiviNeuf()`. Il appelle maintenant `etatNeuf(i, suivi)` et ne touche ni à `suivi`, ni à
  `qcmPasse`, ni au plan de mission.
- **Le bouton du flacon s'éteint** quand le verre n'est pas sur sa tablette : posé au-dessus de la
  toile, il couvrait la pince du verre lâché en bas à droite. Le flacon touché à ce moment dit
  « Repose d'abord le verre sur sa tablette. ».
- **Un lâcher jamais reçu** : un nouveau premier doigt ne peut arriver que si l'ancien a quitté
  l'écran. `appui` tient alors l'ancien geste pour annulé (`pointercancel`), sinon plus rien ne se
  prenait.
- **La pince reste dans le cadre que garde la caméra** (`S.cadre()`), pas seulement dans la vue
  du moment : après un changement de taille, elle sortait de l'écran.
- **L'allumette tenue ne prête plus sa longueur au témoin posé** (`S.tenu.quoi === 'outil'`).

### Vérifié

- `test-modele.js` : 586 vérifications, 0 échec ; `verifier-textes.js` : 77 règles, 0 échec.
- `doigt.js` : les huit missions finies au doigt sur `petit`, `tel` et `pc`, 0 anomalie, le
  témoin pris flamme allumée cinq fois par format (255, 254 et 241 s).
- `recommencer.js` : les huit solutions coupées après chaque geste, « Recommencer », puis rejouées :
  59 coupures sur 59 se finissent.
- `corrections.js` : un contrôle par correction de la relecture de la scène, 23 sur 23 ; sur la page
  d'avant, 20 échouent.
- `temoin.js`, le retour du testeur : missions 4 à 6, six prises chacune flamme allumée, lâchées
  tour à tour dans la flamme et à côté. Au doigt (`tel`, `petit`) : 36 sur 36. À la souris
  (`pc`) : 17 sur 18 ; l'autre appui tombe juste après l'étape 0 de la mission 4, quand la
  question de la prédiction s'ouvre, et la scène le refuse. Le flacon et le pot se versent flamme
  allumée sur les trois formats. `ancien-temoin.js`, sur la page v4.60.0 : au doigt, 6 sur 6 ; à
  la souris, flamme allumée, 0 sur 6.
- `pile.js` : les 3 réponses des 8 prédictions touchées sur leur dessin, sur 6 formats, 198
  vérifications ; la question fait 38 px de haut au moins pendant les choix.
- `debord.js` : 1 cas sur 110, l'allumette sur `mini` (320 × 568).
- `lecon.js` : 8 leçons sur 4 formats, 136 vérifications ; `tour.js tel` : 0 anomalie ;
  `demarrage.js` : 22 cas, 0 défaut.
- `vieux.js` : sans `inset` ni `dvh`, la page se met en page comme la page entière sur `petit`,
  `paysage` et `pc` (9 mesures identiques par format).
- `tremble.js`, le point E9 de la revue : petit téléphone (7,5 px par u), soucoupe tenue dans la
  flamme qui fume, doigt qui tremble à 8 Hz. Noire en 1,3 s immobile, 1,5 s à 1 px, 2,8 s à 2 px,
  5,5 s à 3 px ; pas en 8 s à 5 px (0,77 de noir). Le bruit du capteur, ±1 px à chaque événement
  (le cas de la revue) : 1,4 s. « Ne bouge plus » ne s'affiche jamais. `V_MAX` reste à 8 u/s.
- `fluidite.js`, le retour A6 : 360 × 640 × 2, soucoupe promenée dans la flamme qui fume,
  processeur ralenti 4 fois. Images par seconde pendant le geste : marmites 9,2 sans carte
  graphique, 58,1 avec ; « La flamme de la bougie » 11,4 et 60,1. Sans ralenti ni carte
  graphique, au repos : 48 et 58. La cuisine coûte environ un cinquième de plus que la flamme ;
  avec la carte graphique, 2 images lentes sur 815. Les biais notés en v4.60.0 restent : seul un
  vrai téléphone tranchera.
- `catalogue.js` : la carte, son lien, son texte et son état dans cinq progressions, dont deux
  anciennes formes, 16 sur 16.
- `telechargements.js` : les 19 fichiers ouverts seuls, sur téléphone et ordinateur, sans
  erreur ni requête vers l'extérieur. Celui des marmites pèse 457 146 octets (446 Ko) ;
  `test-modele.js` y passe, 586 sur 586, et `doigt.js tel` y finit les huit missions, 0
  anomalie.

### Noté, non fait

- **Un titre ou des confettis figés sous une fenêtre** reprennent sur la paillasse suivante :
  `majEffets` n'avance que si la boucle tourne, et rien ne vide `popups` ni `confettis`. La
  correction tient en une fonction du moteur commun (`J.viderEffets`), appelée par `viderTitres` ;
  elle touche les huit simulations au style jeu et viendra avec la prochaine.
- **La marmite noire portée tout droit sur son torchon** est essuyée sans constat ni message.
- **Le clavier** : la toile n'écoute que les pointeurs.
- **« Recommencer » dans « La flamme de la bougie »** repart encore d'une mission neuve : même
  défaut que celui corrigé ici. À reprendre avec la prochaine.
- **Sur 320 px de large** : l'allumette tenue sur la mèche dépasse de 5 px la place libre, à
  droite, sous le doigt (`debord.js` : 1 cas sur 110) ; le titre tient sur cinq lignes, dans la
  place laissée entre le bouton retour et les quatre icônes.
- **Laissé par le constructeur** : pendant une prédiction, les réponses couvrent la tablette du
  témoin dans le cadre « flamme » ; un message passe un instant sur le haut de la carte de la
  mission ; sur téléphone, le carnet garde une hauteur vide ; les peintures dépassent leur budget
  (`cuisine.js` 59,5 Ko, `incendie.js` 31,9 Ko), le fichier restant sous les 500 Ko ; la
  soucoupe ne va pas à gauche de x = −7, et noircit si on la tient contre ce bord ; ni moyens
  portés sur le feu, ni éponge, ni buée sur la soucoupe.
- **La fluidité sur un vrai téléphone** reste à vérifier (retour A6).
