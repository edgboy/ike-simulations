# Retours des testeurs — suivi

Constats remontés par les testeurs (août 2026) sur les simulations de PCT 6ᵉ, l'état de
traitement de chacun, et l'ordre dans lequel la suite doit être prise.

Ce fichier est le **point de reprise** : il vaut plus que la mémoire d'une session.

---

## Traité

### v4.15.0 — lot transversal

| Constat | Traitement |
|---|---|
| La bonne réponse du QCM est toujours en premier | Propositions mélangées à l'ouverture, indice recalculé. Le défaut était vérifié : **100 % des questions de huit simulations**. Neuf simulations corrigées |
| Le guide d'accueil n'apparaît pas | Il ne s'ouvrait qu'à la toute première visite. Il est proposé **tant que la première mission n'est pas gagnée** (huit simulations) |
| « Besoin de présenter les parties de l'interface » | Le guide de la flamme et de la fabrique de glace commence par un repérage de l'écran |
| Sur mobile, les actions sous les missions n'apparaissent pas | Régression réelle : la classe `a-montrer` attendue par le style n'était jamais posée, et le repli basculait `body.replie`, classe inexistante. L'étape en cours est de retour, le chevron déploie |
| Le bilan est recouvert par « Mission réussie » | Le questionnaire partait sur minuterie. Il attend la fermeture du bilan, dont le bouton devient « 🎓 Mission réussie — continuer » |
| Le point de contact = la pointe de l'outil | On saisit l'outil par tout son corps ; la pointe garde sa position relative et reste seule à mesurer (flamme) |
| Les curseurs des marmites sont déjà montés | À zéro au départ **et au début de chaque mission** |
| Le curseur de sel ne suit pas la mission | Resynchronisé sur la valeur réelle |
| Le flacon a l'air plongé dans de l'eau | Mélange redessiné en glace pilée serrée, flacon émergé, givre limité à la partie à l'air libre |

### v4.16.0 — langue et marmites

| Constat | Traitement |
|---|---|
| Niveau de langue trop élevé pour des sortants du primaire | **23 passages réécrits** dans trois simulations. Les raisonnements sont décomposés dans l'ordre où l'élève les a rencontrés |
| Les tests d'identification sont dans une modale | Soucoupe, eau de chaux et coupelle de poudre **posées sur une paillasse du plan de travail**. On les prend, ils viennent au-dessus de la flamme, la réaction se dessine |
| « Prendre ces notions une à une, dans une mission dédiée » | La mission unique éclate en **trois missions** (soucoupe / eau de chaux / sulfate). Les marmites passent de 6 à **8 missions** |
| La soucoupe doit se tester sur deux flammes | La mission fait faire l'essai deux fois : flamme qui fume, puis flamme bleue |

### v4.17.0 — la lanterne

| Constat | Traitement |
|---|---|
| On ne voit ni lanterne ni embrasement | Scène nocturne sur l'établi : table, cahier, lanterne. Le réservoir prend feu progressivement (flammes, flaque, fumée) |
| « Mener vraiment les actions et voir les résultats » | Les quatre gestes produisent leur effet : l'eau **élargit** la flaque, le sable **étouffe**, les feuilles **dispersent en quatre foyers**, l'extincteur **éteint**. Chacun ouvre son bilan |

### v4.18.0 — pollution

| Constat | Traitement |
|---|---|
| Les mesures sont héritées, les étapes déjà barrées | Chaque relevé porte sa mission ; une mission ne valide ses étapes qu'avec **ses propres** mesures. Le carnet garde l'historique |
| « Agir » permet de cocher trop tôt | Panneau en lecture seule avant la mission 5, avec un mot qui dit pourquoi et quand il s'ouvrira |

### v4.19.0 — pollution : le quartier et les chiffres

| Constat | Traitement |
|---|---|
| Graphismes approximatifs, « mets de vraies motos, arbres, etc. » | Chaque source est une scène dessinée : motos complètes (roues à rayons, cadre, réservoir, pot), zem avec son conducteur, moulin à gas-oil sous abri, coal-pot et marmite, tas d'ordures identifiable, brousse en feu. Les quatre personnes se tiennent près de leur source. Décor : ciel, collines, toits, sol |
| Bouton « Agir » mal placé | Il quitte l'en-tête pour une pastille sur la scène, qui clignote quand la mission le demande |
| Modale du capteur trop encombrante sur mobile | La parole de la personne sort dans **sa propre bulle sous la scène** ; la fiche se resserre (nom court, verdict bref). Téléphone couché, fiche et bulle se rangent dans les marges de cadrage |
| Citer les valeurs mesurées dans les bilans | Les six missions rappellent les relevés de l'élève avant leur conclusion, dans le bilan et sur l'écran de passage |
| Le plan de mission ne se replie pas | `replierSiPetitEcran()` existait sans être appelée nulle part : elle l'est au premier glissement du capteur |

Trouvés au passage et corrigés : le glissement du capteur sélectionnait les étiquettes ; les
décimales s'écrivaient « 45.7 » ; le titre se cassait sur quatre lignes dans la colonne large.

### v4.19.0 — transversal

| Constat | Traitement |
|---|---|
| Le guide d'accueil se rouvre à chaque lancement, pour toujours | Il testait `etat.faits` là où six fichiers tiennent leur liste dans `etat.faites`. Corrigé dans alambic, lampe de poche, marmites, premiers pas, tam-tam, pollution |

### v4.20.0 — les premiers pas du circuit

| Constat | Traitement |
|---|---|
| Voir la circulation du courant | Des flèches avancent sur chaque tronçon parcouru, du + vers le −, fils de liaison compris. Rien ne bouge quand le courant ne passe pas |
| Objets dessinés pour de vrai | Les sept objets ont leur dessin (fil enroulé, clou à tête et pointe, règle graduée et chiffrée, craie à bague de papier, bois veiné, gomme à deux bouts), repris en vignette dans le bac. Ils sont tenus par deux **pinces crocodiles**. La pile devient une pile plate 4,5 V, la lampe une vraie ampoule à filament, le tourniquet un moteur à carcasse |
| Mission 4 : la broche longue doit être dessinée longue | La DEL est couchée, corps à droite : la broche de la grande borne fait plus du double de l'autre, chacune nommée |
| Mission 5 : faire tourner les hélices | Quatre pales bicolores tournent à 200°/s, avec une flèche courbe dans le sens de rotation |

Trouvés au passage et corrigés : les noms des bornes s'écrivaient par-dessus l'appareil ; en thème
sombre le + et le − de la pile étaient blancs sur pastille blanche. Le titre se cassait sur quatre
lignes dans la colonne large — corrigé sur les **huit** simulations à colonne.

---

## Deuxième vague de retours (5 août 2026)

Reçue en une fois, sur huit simulations. Triée ci-dessous : d'abord ce qui casse, puis ce qui est
commun à plusieurs simulations, puis le travail de dessin simulation par simulation.

### A. Ce qui casse un parcours — **traité en v4.21.0**

| # | Constat du testeur | Cause trouvée dans le code |
|---|---|---|
| A1 | Marmites : le mode libre ne se déclenche pas à la fin de la mission 8, le message de succès n'apparaît pas | `allumer()` détourne la mission du feu vers `lancerFeu()` et **sort par un `return`** : le chemin de réussite (`eteindre()` → `test()` → bilan → écran de passage) n'est jamais emprunté. La mission est gagnée dans l'état mais jamais enregistrée dans `faites` → le parcours ne se termine jamais |
| A2 | Marmites mission 4 : la 1ʳᵉ étape se décoche quand on nettoie pour faire la flamme bleue | L'étape teste l'état **courant** (`!etat.resultat.complete`) au lieu de se souvenir de l'acte accompli. Dès que la flamme devient bleue, la condition redevient fausse |
| A3 | Pollution : le tuyau relevé du moulin doit se voir | Plus grave que l'affichage : la mission 3 **raconte** que Faton a relevé son tuyau, mais `etat.actions.tuyau` est faux et le panneau Agir est en lecture seule jusqu'à la mission 5. Le tuyau est donc bas — au dessin **et dans le calcul des mesures** — pendant toute la mission qui parle de lui |
| A4 | Pollution, dernière mission : l'astuce « appuie sur Vérifier » est cachée par le repli du plan | Le repli masque toute étape sans `a-montrer`, l'astuce comprise. Rien ne distingue cette mission, où l'action ne se fait pas sur le plan de travail |
| A5 | « Trouve la bonne pile » est identique à « Fabrique ta lampe de poche » | Exact : le chantier n'a jamais commencé. Le catalogue affiche pourtant **deux cartes qui ouvrent le même fichier** (`dos: 'lampe-de-poche'` pour les deux) |
| A6 | Flamme de la bougie : sur mobile, déplacer les instruments est très peu fluide | Lu dans le code : toute la scène SVG était refaite à chaque image, et `getScreenCTM` rappelé à chaque mouvement du doigt. **Non reproduit au navigateur de test** : l'ancienne version y tient 60 images par seconde, processeur ralenti 4 fois. La simulation est réécrite au style jeu en v4.60.0 (canvas du moteur commun, 0,6 ms de dessin par image) ; **à vérifier sur le téléphone du testeur** |

**Audit mené (v4.21.0)** : les neuf simulations passées en revue. Un seul autre cas — « allume et
laisse la marmite noircir », que le nettoyage effaçait —, corrigé de la même façon. Partout ailleurs
les étapes décrivent une **configuration exigée**, et relire l'état courant est le comportement juste.

Deux ajouts venus de A3 : le tuyau du moulin est le **seul réglage manipulable** avant la mission 5,
puisqu'il est le sujet de la mission 3 et ne retire aucun rejet ; et la phrase du tribunal qui disait
la moto de Yèmi « aussi polluante en CO que le moulin » a été refaite, le relèvement du tuyau ayant
fait passer le moulin nettement sous la moto.

### B. Commun à plusieurs simulations

| # | Chantier | Où |
|---|---|---|
| B1 | ~~Le mode libre doit donner accès à tout le matériel~~ — **traité en v4.22.0** | Premiers pas : bac des trois récepteurs · Marmites : les deux plans au choix · Flamme : mode libre créé, deux plans · Glace : mode libre créé, tout le matériel ouvert. Le mode libre est aussi **sauvegardé** : il était perdu à chaque rechargement dans deux simulations |
| B2 | ~~UI des modales à revoir~~ — **traité en v4.24.0** | Ce n'était pas du goût : dans la flamme et la fabrique de glace, le style et le code employaient des **noms de classes différents**. Questionnaire sans aucun style (boutons bruts), titres collés à leur description dans les missions et le lexique, missions verrouillées indiscernables (`verrou` sans règle) et cartes non cliquables. Les six autres étaient conformes. Un détecteur de classes orphelines a été ajouté aux vérifications |
| B3 | ~~Guide de repérage de l'interface~~ — **traité en v4.23.0, refait en v4.25.0** | La liste écrite ne convenait pas : *« le format encadrement et tutoriel pas à pas qu'on avait avant »* est meilleur. La **visite guidée** (halo + carte pas à pas) est de retour dans les huit simulations, la liste écrite retirée, et le bouton ❓ propose de la revoir |
| B4 | ~~Ramener l'écran d'accueil « Apprendre / Expérimenter »~~ — **traité en v4.23.0** | Posé dans les huit simulations. Expérimenter reste verrouillé jusqu'à la fin du parcours ; Apprendre indique où l'on en est et enchaîne sur le repérage |
| B5 | **Quiz libre à niveaux** — les **8 simulations du socle** sont équipées (v4.26.0 → v4.34.0) | Niveau 3 en **énoncé scolaire**, affichage sévère conservé. Trois niveaux pour pollution, marmites, flamme, premiers pas ; deux pour alambic, lampe de poche, tam-tam, fabrique de glace. La pondération s'adapte au nombre de niveaux. **Reste : les anciennes simulations** (circuit électrique, combustions, états de la matière, optique, transformations, molécules), qui n'ont ni l'écran d'accueil ni le mode libre dont dépend la porte « M'exercer » |

### B bis. L'arrière-plan derrière les modales — **traité en v4.28.0**

| Constat | Traitement |
|---|---|
| « Le tutoriel guidé avec sa modale, l'arrière-plan des quiz : il faudrait qu'il soit beaucoup moins visible. En termes UX c'est catastrophique, surtout vu qu'on parle d'enfants » | Le voile des modales passe de **55 % à 93 %**, celui de la visite guidée de **62 % à 91 %**. Mesuré derrière un questionnaire : la luminance de l'arrière-plan tombe de 129 à 33, soit **13 % de la clarté d'origine** au lieu de 55 %. Pas de flou : trop coûteux sur les téléphones visés |

### C. Dessin et animations, simulation par simulation

| # | Simulation | Demande |
|---|---|---|
| C1 | ~~Tam-tam~~ — **traité en v4.29.0** | Calebasse en demi-sphère, conserve nervurée, boîte de lait à étiquette, bidon à poignée et bouchon. Membrane épaisse et visible. Laçage en V dont la largeur suit le corps. Frappe avec élan, pivot, rebond et éclat d'impact ; main nue dessinée au lieu d'un emoji. Dégradés et reflets |
| C2 | ~~Alambic~~ — **traité en v4.27.0** | **Ce n'étaient pas des régressions** : l'historique montre que rien n'a jamais été retiré de ce dépôt depuis la v4.4.0 ; ces corrections n'y avaient jamais été intégrées. Repris : gouttes qui tombent du tuyau avec ondulation à l'impact, vapeur qui se perd sans réfrigérant (0 / 25 / 43 mL selon le refroidissement), linge enroulé autour du tuyau, vraies feuilles nervurées, plus la passe générale (anses de la chaudière, brûleur, bûches, thermomètre à réservoir, flacon à col) |
| C3 | ~~Fabrique de glace~~ — **traité en v4.30.0** | Polystyrène à grain de billes, coton en ouate bosselée, chiffons en bandes de tissu pliées. Sur téléphone : la fiche des températures devient un bandeau d'une ligne, la courbe passe sous la scène, les isolants tiennent sur une ligne qui défile, et le montage se recentre |
| C4 | ~~Marmites : les quatre gestes~~ — **traité en v4.31.0** | On voit désormais l'objet qui agit : le seau bascule et verse une nappe qui éclabousse, la pelle s'incline et le tas de sable étouffe la flaque, la branche feuillue s'abat et projette des braises, l'extincteur a son flexible, sa lance et son cône de poudre |
| C5 | **Premiers pas** | Rien : « excellent côté design » |
| C6 | **Pollution** | Rien : « les illustrations sont beaucoup mieux » |
| C7 | ~~Flamme : la cloche trop grande~~ — **traité en v4.32.0** | La cloche montait à 60 % de la hauteur du plan pour une bougie qui en fait un dixième. Elle descend à 44 % et la bougie grandit d'un tiers |

### D. Reste de la vague précédente, non traité

- **« Trouve la bonne pile »** : simulation dédiée, tirée de la lampe de poche, réorientée sur
  **sous-tension / tension d'usage / surtension**.
- Poursuivre la **passe de langue** sur les simulations non encore reprises.

---

## Repères techniques utiles à la reprise

**Familles de code des questionnaires** — deux structures coexistent :
- `q.choix` + `qcm = { liste, n }` : alambic, lampe de poche, marmites, pollution, premiers pas,
  tam-tam ; et `circuit-electrique` avec sa propre boucle (`qcmMelange`).
- `q.r` + `.q-rep` + `qcmCourant` : flamme de la bougie, fabrique de glace.
Dans les deux cas, `melangerQuestion()` est déclarée au niveau général du script.

**Mode testeur** (déc. 2026) : l'adresse à donner aux testeurs est
`https://edgboy.github.io/ike-simulations/?testeur`. Toutes les missions, l'exploration libre et le
quiz s'ouvrent dans chaque simulation, sans rien valider à leur place ; l'onglet 🧪 du bord gauche
permet d'en sortir. Détails : `docs/guide-creation-simulations.md` §11.

**Repli du panneau de mission** : le style masque, panneau replié, toute étape sans la classe
`a-montrer` — c'est `#mission.ouvert` qui commande, pas une classe sur `body`.

**Vérification systématique avant publication** :
1. syntaxe de chaque bloc `<script>` (`new vm.Script(...)` sur le contenu extrait) ;
2. parcours complet en navigateur avec puppeteer-core — binaire :
   `C:/Users/Edge/.cache/puppeteer/chrome-headless-shell/win64-151.0.7922.47/chrome-headless-shell-win64/chrome-headless-shell.exe`,
   option `--allow-file-access-from-files` ;
3. contrôle des débordements horizontaux et des contrastes sous 3.

**Rituel de publication** : bump du `<span class="ver">` dans `index.html` racine, entrée de
CHANGELOG, commit, `git tag -a`, `git push --tags`, `gh release create`, puis
`gh api -X POST repos/edgboy/ike-simulations/pages/builds` et attente du déploiement.

**Écueils d'outillage rencontrés** : les heredocs bash cassent sur les apostrophes typographiques
et les backticks — écrire les scripts avec l'outil d'écriture de fichier, et éviter les littéraux
de gabarit imbriqués quand un script génère du code qui en contient.

---

## Les anciennes simulations : état des lieux (8 août 2026)

Décision du 8 août : **le quiz libre ira sur toutes les simulations de la plateforme.** Or les
anciennes n'ont pas la structure dont il dépend. Diagnostic du **circuit électrique**, la première
nommée et la plus utilisée du programme de 6ᵉ.

**Bonne nouvelle : l'accueil et la visite guidée y sont déjà** — et c'est de là qu'ils viennent.
`#choix-mode` porte le « ⚡ Que veux-tu faire ? » avec Apprendre / Expérimenter, Expérimenter étant
verrouillé tant que les 15 missions ne sont pas finies. `#visite` porte le halo et la carte pas à
pas. C'est le modèle que le socle a repris ; il n'a jamais été retiré ici.

**Ce qui manque pour l'aligner sur le socle** (2 573 lignes, 124 Ko) :

| Point | État |
|---|---|
| Jetons du design system (`--primary`, `--accent`, rayons, polices) | Palette et polices propres, différentes du socle |
| En-tête | Boutons texte pleine largeur, au lieu de la rangée d'icônes compactes |
| Panneau de mission | Barre pleine largeur en haut : pas de pastille numérotée, pas de jauge, pas de chevron de repli |
| Modales | `mfin`, `mintro`, `mqcm`, `mlexique`, `mliste` — noms et styles propres, pas `.carte-modale` |
| Mode libre | `etat.libre` absent : « Expérimenter » existe mais ne suit pas la mécanique du socle |
| Quiz | Absent, et sa porte « M'exercer » dépend de l'accueil du socle |

**Ordre proposé** : jetons et en-tête d'abord (effet visible immédiat, risque faible), puis le
panneau de mission, puis les modales, puis le mode libre au sens du socle, et le quiz en dernier —
il ne peut se poser qu'une fois l'accueil aligné.

Sur téléphone, la simulation tient correctement : les boutons d'en-tête se réduisent à leurs icônes
et la barre de mission reste lisible. Ce n'est donc pas une urgence d'affichage, mais une mise en
cohérence.

Les autres anciennes simulations à traiter ensuite : **combustions, états de la matière, optique,
transformations**, plus les deux ateliers de molécules retirés du catalogue.

### Alignement fait (v4.35.0)

Les six points du tableau sont traités, dans l'ordre proposé. Ce qu'on a appris en le faisant,
et qui servira pour les quatre suivantes :

- **Le socle n'a pas de fiche notion.** Le circuit en a quinze, une par mission — le cours, posé
  avant de manipuler. On ne les a pas jetées : elles deviennent une modale `v-lecon` au format
  `.carte-modale`. Aligner la forme n'oblige pas à perdre le fond ; les autres anciennes en ont
  aussi, il faudra faire pareil.
- **`etat.libre` du socle se traduit ici en `progression.libre`** : `etat` désigne déjà le circuit
  posé sur la grille. C'est le mécanisme qui compte, pas le nom — un drapeau, pas une valeur de la
  mission en cours, sinon le passage en libre efface la place de l'élève dans le parcours.
- **La palette du canvas fait partie du design system.** On y pense pour l'interface et on l'oublie
  pour la scène : les gris bleutés du circuit juraient avec le fond chaud du socle, en clair comme
  en sombre. À vérifier sur chaque simulation à canvas.
- **Deux pièges d'attribut `hidden`** : une règle d'auteur `display:flex` l'emporte sur lui — il
  faut redire `[hidden] { display:none }` ; et un élément peut être `hidden=false` tout en restant
  masqué par le repli du plan de mission — le bouton « Indice » ne faisait rien tant qu'il ne
  rouvrait pas le plan.
- **Le diagnostic ne se replie pas.** Le socle masque l'astuce quand le plan est replié ; le
  diagnostic, lui, doit rester — c'est la réponse au « pourquoi ça ne marche pas », et elle est
  attendue au moment même où l'élève regarde sa grille.
- **Le quiz a trois niveaux ici** (21 questions) : quinze missions, du fil conducteur à la loi
  d'Ohm, c'est une simulation dense au sens de la règle posée en v4.34.0.

- **Le rang d'outils qui défile ne se centre pas avec `justify-content`.** Sur un écran de 320 px,
  le premier composant partait à gauche hors de la zone visible, sans moyen d'y revenir. Le rang
  vit maintenant dans une boîte intérieure centrée par `margin:0 auto` : les marges s'effacent
  d'elles-mêmes dès qu'il faut défiler. Piège classique, à surveiller sur toute barre défilable.
- **En paysage sur téléphone, un plan de mission à trois étapes mangeait l'écran.** Le repli
  n'arrivait qu'après la première étape franchie — trop tard pour construire. Le plan mesure
  désormais sa propre hauteur à l'ouverture : au-delà de 45 % de l'écran, il s'ouvre replié.

Vérification : parcours joué de bout en bout dans Chrome piloté par CDP — accueil, visite, leçon,
mission, repli du plan, indice, diagnostic, QCM, écran de passage, liste, quiz complet, grille
libre, lexique, aide, vue symboles, thème sombre. Débordement horizontal contrôlé à 320, 390, 740,
820 et 1280 px : aucun. Progression toujours lue par le catalogue. Aucune erreur JS.
144 Ko, 2 900 lignes.

### Combustions vives (v4.36.0)

Deuxième migration. Les six points du circuit s'appliquent tels quels ; ce qui s'ajoute :

- **La simulation n'avait pas de QCM.** Le cycle du socle est `étapes → QCM → écran de passage` :
  il s'arrêtait aux étapes. Dix missions × deux questions ont donc été écrites. À prévoir sur les
  suivantes — c'est le poste de travail le plus long de la migration, bien avant le CSS.
- **Le repli du plan se décide sur la place laissée, pas sur sa propre taille.** Première version :
  « replier si le plan dépasse 45 % ». Mauvais critère — ce qui compte est que la scène reste
  regardable. Deuxième version : « replier si la scène tombe sous 45 % », qui se corrige seule
  quand la barre du bas change de hauteur.
- **Un rang de boutons qui se casse en plusieurs lignes coûte très cher en hauteur.** Ici, trois
  rangées mangeaient 175 px sur un écran de 640 : la paillasse tombait à un tiers de l'écran. En
  rang unique défilable — la même boîte intérieure centrée que l'établi du circuit — elle remonte
  à la moitié. À vérifier sur toute barre de commandes.
- **Un panneau flottant se ferme par défaut sur téléphone.** Le triangle du feu recouvrait la
  moitié de la scène. Il s'ouvre à la demande, et la mission dont l'étape se lit dedans l'ouvre
  elle-même (drapeau `panneau` sur la mission). Il défile chez lui : la scène le rognait.
- **Piège de rendu à chercher partout : une réserve de place qui ne compte qu'un objet.** La marge
  droite réservait la largeur d'une jauge alors que deux sont dessinées — sur 320 px, la seconde
  passait par-dessus bord. La géométrie est devenue une constante partagée entre le dessin et la
  réserve, pour que les deux ne puissent plus diverger.

Vérification : même protocole. Parcours, QCM, passage, quiz complet, paillasse libre, diagnostic
replié, indice, lexique, aide, thème sombre. Cinq largeurs sans débordement, part de l'écran
laissée à la scène mesurée à chaque taille. Aucune erreur JS. 112 Ko, 2 272 lignes.

### États de la matière (v4.37.0)

Troisième migration, la plus grosse : treize missions, 26 questions de QCM écrites. La recette des
deux précédentes s'applique sans surprise — le temps est passé dans les questions, pas dans le
code. Ce qui s'ajoute :

- **Mesurer l'écran fait trouver ce que l'œil laisse passer.** Le protocole à cinq tailles a sorti
  trois défauts qu'aucune relecture n'aurait vus : l'enceinte réduite à **9 px** de hauteur en
  paysage, le nom de l'état qui se cogne à l'étiquette du piston, et une consigne de six lignes qui
  survit au repli du plan. Aucun n'avait été signalé par les testeurs.
- **Les marges fixes d'un rendu sont un piège récurrent.** Après la réserve de place des jauges des
  combustions, ce sont ici les 56 px au-dessus de l'enceinte : des valeurs écrites pour un grand
  écran, qui ne laissent rien quand la hauteur fond. La règle à appliquer partout : *toute marge de
  rendu se calcule en proportion, avec un plancher — jamais en dur.*
- **Replier ne suffit pas si le contenu est long.** Le repli ne montre qu'une étape, mais une étape
  peut faire six lignes. Elle est bornée à trois, dépliable au chevron.
- **Un panneau flottant ne s'ouvre pas tout seul sur téléphone, même quand la mission s'y lit.** Il
  recouvrirait justement ce qu'il faut regarder. Ici, la pression est déjà lisible sur la scène :
  le panneau n'apporte que le détail du calcul, et un message le signale.

Vérification : même protocole, plus le contrôle de la géométrie de l'enceinte à chaque taille
(hauteur de la boîte, pas du réseau, tenue du réseau dans la boîte). Aucune erreur JS.
120 Ko, 2 401 lignes.

### Banc d'optique (v4.38.0)

Quatrième migration. **La règle sur les marges de rendu a payé dès la première vérification** :
l'échelle du banc (pixels par centimètre) ne se déduisait que de sa largeur, si bien qu'en paysage
sur téléphone les flèches sortaient par le haut et les étiquettes par le bas. Elle est bornée dans
les deux sens, à partir de ce qui doit tenir au-dessus et au-dessous de l'axe, déclaré en
centimètres. Quand la hauteur commande, le banc se centre au lieu de rester collé à gauche.

Trois écueils de méthode, à éviter sur les migrations suivantes :

- **Ne pas couper un fichier « à partir de tel repère » sans regarder ce qu'il y a après.** Ici,
  le panneau de calcul et le lexique venaient *après* la visite guidée — contrairement aux trois
  simulations précédentes. Les remplacer d'un bloc les a supprimés. Récupérés depuis git et
  réintégrés, mais la leçon vaut : **vérifier l'ordre des sections dans chaque fichier**, elles ne
  sont pas rangées pareil.
- **Une fonction utilitaire ajoutée dans le gabarit doit être déclarée dans le fichier cible.**
  `$` était utilisé partout dans la queue reprise du gabarit, mais jamais déclaré ici. Le contrôle
  d'identifiants ne l'a pas vu — il vérifiait les `id` du DOM, pas les symboles. Contrôle ajouté :
  déclaration présente *et* placée avant le premier usage, sur les quatre simulations.
- **Assembler du CSS par concaténation demande de savoir où se ferme `<style>`.** Le gabarit
  s'arrêtait à `</style>` inclus : les ajouts se sont retrouvés *hors* du bloc, rendus comme du
  texte dans la page — l'atelier tombait à zéro pixel. Symptôme trompeur : tout le JS passait, seul
  l'écran était faux. À surveiller sur toute génération de fichier par morceaux.

Deux défauts d'affichage aussi : les notes du panneau se collaient bout à bout (`.fnote` sans
`display:block`), et la barre de réglage recouvrait l'étiquette « ombre : … cm » que la mission
demande de lire — elle se range à gauche quand le banc est écrasé.

Vérification : même protocole, en formats **paysage uniquement** (le banc de 100 cm l'exige, un
écran le rappelle en portrait) — 640×360, 740×380, 1024×768, 1280×800. Tenue de la scène contrôlée
au-dessus *et* au-dessous de l'axe à chaque taille. Aucune erreur JS. 136 Ko, 2 778 lignes.

### Transformations du plan (v4.39.0) — fin de la campagne

Cinquième et dernière, la seule de mathématiques. Les trois écueils d'outillage relevés sur le banc
d'optique ont été vérifiés **avant** de couper cette fois : ordre des sections lu, bloc `<style>`
compté, `$` déclaré. Aucun n'est réapparu. Deux points nouveaux :

- **Le gabarit repris d'une autre simulation traîne ses noms.** `outilsAutorises()` renvoyait
  `OUTILS` — la liste du banc d'optique — alors qu'ici les outils s'appellent `TRANSFOS`. La
  syntaxe passait, le contrôle d'identifiants aussi : seul le pilotage l'a trouvé. Quand on reprend
  un moteur, **relire les noms de données qu'il référence**, pas seulement ceux du DOM.
- **Une capture d'écran prise trop tôt après un changement de taille ment.** La vue téléphone
  paraissait décalée et tronquée ; toutes les mesures disaient l'inverse. L'émulation n'était pas
  encore appliquée au compositeur. **Mesurer d'abord, regarder ensuite** — et laisser une pause
  après le redimensionnement avant de capturer.

Le quadrillage, lui, suivait déjà la place disponible dans les deux sens : la seule des cinq sans
le défaut de marge fixe.

Vérification : même protocole, cinq tailles. Aucune erreur JS. 116 Ko, 2 333 lignes.

### Contrôle transversal des cinq

Ajouté en fin de campagne, il passe sur les cinq fichiers et vérifie : un seul bloc `</style>`,
`$` déclaré avant son premier usage, les huit voiles du socle présents, et aucun reste de
l'ancienne interface (`mbar`, `mchip`, `splash`, `tab-exp`, `choix-mode`). Les cinq sont au vert.
À relancer après toute retouche d'une de ces simulations.

---

## Contrôle de cadrage des scènes SVG (v4.44.0)

Celui-ci ne vient pas d'un testeur mais d'une remarque de terrain sur la marmite — « le design des
éléments n'est pas très beau » — dont la correction a fait apparaître un défaut de cadrage. Restait
à savoir s'il était isolé. Il ne l'était pas.

**Protocole.** Pour chacune des huit simulations dessinées en SVG, à 390×780 et 820×1100 : part du
plan de travail réellement occupée par la scène, compte tenu de `preserveAspectRatio="meet"`.

| Simulation | Espace perdu sur téléphone | Verdict |
|---|---|---|
| `premiers-pas` | 54 % | corrigé |
| `pollution-air` | 48 % | **pas un défaut** — le dessin remplit son repère |
| `tam-tam` | 47 % | corrigé |
| `alambic` | 42 % | corrigé |
| `lampe-de-poche` | 42 % | autre défaut — écran d'accueil, pas cadrage |
| `marmites-noircies` | 23 % | corrigé en v4.43.0 |
| `fabrique-glace` | 0 % | le modèle |
| `flamme-bougie` | 0 % | le modèle |

**Ce que la mesure ne dit pas.** Le pourcentage compare le repère au conteneur, pas le *dessin* au
conteneur. Sur `pollution-air`, les deux coïncident : recadrer n'aurait rien agrandi. Sur
`lampe-de-poche`, le repère est juste — c'est l'écran d'accueil qui affichait un rectangle de
380 × 110 dans un plan de 660 × 320. Il a fallu **ouvrir les cinq captures et regarder** avant de
décider, au lieu de corriger les cinq chiffres.

**Résultat mesuré, à 390×780** : tam-tam ×2,2 ; premiers pas +20 % ; alambic +18 %.

**Vérification.** Cadrage contrôlé à trois tailles (390×780, 820×1100, 1280×800), à chaque mission,
et en montage terminé. Contrôle de rognage : rien de visible ne sort du repère, à aucun état. Les
quinze simulations rechargées sans erreur console.

---

## Les retours sur la SVT de 6ᵉ (décembre 2026)

Les retours sur les simulations de SVT passées au style jeu. Le détail technique est dans
`docs/journal-technique.md`.

### Le repas de la journée — traité en v4.56.0 et v4.57.0

| Constat | Traitement |
|---|---|
| Mission 2 : préciser qu'il faut chauffer le réactif | Le réactif chauffe avec l'aliment du tube ; la consigne dit de toucher « 🔥 Chauffer », qui clignote tant qu'il le faut (v4.56.0) |
| L'étal n'est pas mélangé : les aliments qui réagissent viennent en premier | Étal mélangé ; l'élève teste aussi des aliments qui ne réagissent pas (v4.56.0) |
| Missions 10 à 12 : colorer l'organe, le pourcentage et le passage dans le sang | Chaque valeur a la couleur de la scène et s'allume quand elle change (v4.56.0) |
| Montrer un enfant atteint, juste après le diagnostic | Bouton « 📷 Voir la maladie en photo » dans le bilan ; trois photos choisies avec l'équipe, crédit complet (v4.57.0) |

### Les outils pour manger — traité en v4.57.0, sauf les animations

| Constat | Traitement |
|---|---|
| Mission 6 : l'escargot manque de fidélité | Redessiné d'après l'achatine, sur une écorce neutre ; la mâchoire cornée devient une pièce à toucher, à côté de la radula |
| Mission 9 : les animaux ne sont pas mélangés, il suffit de les ranger dans l'ordre | Ordre tiré au hasard à chaque départ et à « Tout ressortir », lion jamais premier, pas trois du même régime à la suite |
| Mission 11 : toucher le régime mène droit au bon outil ; l'enfant doit pouvoir se tromper | Atelier refait : l'animal est décrit par ce qu'il mange, l'élève pioche dans un tiroir mélangé et essaie ; l'essai raté explique ce qui gêne et ce qui manque |
| Des animations légères des mâchoires et des outils en action, fournies par l'équipe | **En attente des clips.** Fiche technique pour l'équipe : `docs/animations-outils-pour-manger.md`. Au plus trois ou quatre clips tiennent dans 500 Ko : le choix du plafond revient à l'équipe |

## Les retours sur la PCT de 6ᵉ (décembre 2026)

Les retours sur les simulations de PCT, traités pendant leur passage au style jeu. Le détail
technique est dans `docs/journal-technique.md`.

### Fabrique ta lampe de poche — traité de v4.55.0 à v4.58.0

| Constat | Traitement |
|---|---|
| Mission 6 : la consigne dit « tout doit être au vert », alors que les mesures s'affichent en bleu | Une jauge qui atteint ce que Jean demande passe au vert avec une coche ; sinon elle passe à l'orange (v4.55.0) |
| Des éléments dépassent ou sortent du plan | Tout le dessin est borné à la place libre ; audit sur onze formats d'écran (v4.56.0) |
| Sur un petit téléphone, la lampe est minuscule | Le plan de mission reste replié s'il laisse moins de 300 px à la scène : la lampe passe de 14 % à 54 % de sa taille sur 360 × 640 (v4.58.0) |

### Combustions vives — traité en v4.55.0 et v4.58.0

| Constat | Traitement |
|---|---|
| Les questions apparaissent trop vite après la validation ; proposition d'un bouton « Terminer l'expérience » | Plus aucune question ne s'ouvre seule : bouton « ✅ Terminer l'expérience → questions » dans toutes les simulations (v4.55.0) |
| Mission 6 : validée presque tout de suite, sans laisser le temps de faire l'expérience | La cause était ailleurs : la paillasse gardait l'état de la mission 5, et la buée déjà là validait la mission 6. La paillasse est neuve à chaque mission ; la mission 6 a ses gestes à elle : le témoin, la buée, le sulfate de cuivre (v4.58.0) |
| La mention « CO₂ produit » est trop discrète | Le compteur d'« unités » a disparu. Le dioxyde de carbone a sa jauge, son nom en toutes lettres et sa ligne dans le carnet d'observation (v4.58.0) |
| Retour plus ancien (v4.16.0) : un test d'identification se fait avec des objets, pas avec des boutons | Le flacon d'eau de chaux et le pot de sulfate de cuivre sont des objets de la paillasse, qu'on touche pour verser ou saupoudrer ; le bilan de la mission 7 est un tri d'étiquettes au doigt (v4.58.0) |

### Pourquoi mes marmites noircissent ? — traité en v4.61.0

| Constat | Traitement |
|---|---|
| Mission 5 : il faut prendre le verre d'eau de chaux, la soucoupe ou la poudre blanche avant d'allumer la flamme ; une fois l'expérience lancée, on ne peut plus les déplacer, et rien ne le dit | Rejoué sur l'ancienne version : à la souris, flamme allumée, le verre ne se prenait jamais (6 essais sur 6) ; au doigt, il se prenait. Pendant que la flamme brûlait, la page refaisait le dessin des témoins à chaque image. La simulation est réécrite au style jeu : les témoins se prennent et se déplacent à tout moment, flamme allumée ou non, au doigt comme à la souris (v4.61.0) |

### États de la matière — en partie traité

| Constat | Traitement |
|---|---|
| Les questions apparaissent trop vite après la validation ; demande d'un bouton « Suivant » ou « Terminer l'expérience » | Plus aucune question ne s'ouvre seule : bouton « ✅ Terminer l'expérience → questions » (v4.55.0) |
| Mission 5 : le résultat de la mission 4 remplit déjà ses conditions de réussite ; elle se valide toute seule, avant qu'on ait lu la consigne | **Pas encore traité** : prévu à son passage au style jeu |

## Les retours sur la PCT de 5ᵉ, 4ᵉ et 3ᵉ (décembre 2026)

Les retours sur « Banc d'optique », traités pendant son passage au style jeu. Le détail technique
est dans `docs/journal-technique.md`.

### Banc d'optique — traité en v4.55.0 et v4.59.0

| Constat | Traitement |
|---|---|
| Passage trop rapide aux exercices : dès que l'expérience est réussie, les questions apparaissent seules ; demande d'un bouton « Suivant » ou « Terminer l'expérience » | Plus aucune question ne s'ouvre seule : bouton « ✅ Terminer l'expérience → questions » (v4.55.0) |
| Mission 6 : la mission se valide pendant qu'on déplace encore l'objet | La mission n'est vérifiée qu'au lâcher (v4.55.0). Le glisser se fait maintenant au doigt sur le rail : rien n'est vérifié tant que l'élément est tenu (v4.59.0) |
| Mission 7 : « On n'a pas le temps d'observer le changement de trajectoire, de lire les résultats ou de comprendre ce qui vient de se passer » | La cause était ailleurs : le banc gardait le matériel de la mission d'avant, et poser la lentille suffisait à gagner. Le banc est neuf à chaque mission. La mission 7 demande de chercher le foyer avec l'écran, puis de le retrouver avec une autre lentille. Une seule étape est validée par geste (v4.59.0) |
| Constat de l'analyse, non formulé par les testeurs : cinq missions sur douze se gagnaient en posant le matériel, sans rien déplacer ni observer | Chaque mission demande un geste et une observation. Le test du modèle le vérifie pour les douze : fausse au départ, pas gagnée à la pose, gagnable par les seuls gestes permis (v4.59.0) |
| Constat de l'analyse : un élève de 5ᵉ devait finir les six missions de lentilles, au programme de 3ᵉ, pour ouvrir le banc libre | Un parcours par classe : 5ᵉ (4 missions), 4ᵉ (4 missions), 3ᵉ (6 missions). Le banc libre et le quiz s'ouvrent à la fin du parcours de la classe (v4.59.0) |
| Constat de l'analyse : sur un téléphone tenu droit, la simulation n'affichait que « Tourne ton téléphone ! » | Un seul plan sur tous les écrans : le banc de profil en bas, l'écran vu de face en haut (v4.59.0) |
