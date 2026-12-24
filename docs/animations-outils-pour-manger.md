# Animations « Voir en action » — Les outils pour manger (SVT 6ᵉ, SA2)

Fiche pour l'équipe qui fournit les animations des mâchoires et des pièces
buccales. Elle dit quoi livrer, sous quelle forme, et pourquoi ces limites.

---

## 1. Où l'élève les verra

Une fois une mission réussie, le bilan proposera un bouton **« Voir en action »**.
Il ouvre une petite fenêtre avec l'animation, une phrase de légende et le crédit.

L'animation ne paraît **jamais avant la réussite**. Un clip où l'on voit l'animal
manger donne la réponse : la simulation demande justement à l'élève de deviner le
régime à partir des seuls outils. Pour la même raison, il n'y aura pas d'animation
pendant le tri des douze animaux (mission 9), ni dans l'atelier de la mission 11,
où l'élève doit pouvoir se tromper.

Le code de cette fenêtre sera écrit **à l'arrivée des premiers clips**, et
essayé avec eux.

## 2. Les dix clips, par ordre de priorité

Dix clips couvrent les dix-huit outils de la simulation.

**Priorité 1** : le guide du programme les demande, et la simulation ne les anime pas encore.

| Nom du fichier | Ce qu'on doit voir | Mission | Mouvement |
|---|---|---|---|
| `escargot-radula` | La mâchoire cornée coupe un morceau de feuille, puis la radula va et vient et la râpe | 6 | petit |
| `criquet-mandibules` | Les mandibules s'écartent et se referment de côté, comme des pinces ; le labre et les maxilles tiennent la feuille | 5 | moyen |
| `ruminant-mastication` | Les incisives du bas coupent l'herbe contre le bourrelet ; les molaires broient de côté | 4 et 6 | grand |
| `vipere-avale` | La mâchoire se décroche, le serpent avale sa proie entière | 2 | grand |

**Priorité 2**

| Nom du fichier | Ce qu'on doit voir | Mission | Mouvement |
|---|---|---|---|
| `moustique-stylets` | Les stylets percent la peau ; la gaine se plie | 7 | petit |
| `mouche-eponge` | La trompe se pose, l'éponge aspire un liquide | 8 | petit |
| `abeille-langue` | La langue lèche le nectar au fond de la fleur | 10 | moyen |
| `araignee-crochets` | Les crochets s'enfoncent dans la proie | 3 | moyen |

**Priorité 3** : la simulation les anime déjà en dessin.

| Nom du fichier | Ce qu'on doit voir | Mission | Mouvement |
|---|---|---|---|
| `carnivore-machoire` | La mâchoire monte et descend ; canines et carnassières se croisent | 1 et 3 | grand |
| `papillon-trompe` | La trompe se déroule, aspire, puis s'enroule | 8 | petit |

## 3. Ce qu'il faut livrer

**De préférence la source** : une suite d'images PNG numérotées, ou une vidéo MP4
ou MOV de bonne qualité. Nous la convertissons nous-mêmes au bon format et au bon
poids.

À défaut, un fichier fini : en **WebP animé** de préférence, sinon en APNG, et en
GIF en dernier recours. À image égale, le GIF est environ trois fois plus lourd.
Exemple mesuré : le crâne du lion qui s'ouvre, en 400 × 300, pèse 175 Ko en GIF,
160 Ko en APNG et 52 Ko en WebP.

## 4. L'image

- **Dimensions** : 400 × 300 px (paysage 4:3), le même cadre pour tous les clips.
  320 × 240 pour un clip qui bouge beaucoup. Pas plus grand : la fenêtre l'affiche
  entre 290 et 440 px de large.
- **Durée** : un seul cycle du geste, 2 secondes (3 au plus), qui boucle sans saut.
- **Cadence** : 8 images par seconde, 12 au plus pour un geste rapide comme la
  piqûre. En GIF, un délai de 12 à 13 centièmes de seconde par image.
- **Cadrage** : caméra fixe, cadrage serré sur la bouche, seule la pièce buccale bouge.
- **Style** : des aplats de couleur, sans grain, sans tramage, sans dégradé qui bouge.
  Fond uni et opaque. La tête tournée vers la droite, comme dans la simulation.
- **Rien d'autre** : aucun texte dans l'image (les légendes sont écrites dans la
  page), pas de son, pas de sang.

Un clip filmé, ou dessiné sur un fond texturé, pèse de 3 à 10 fois plus que ces
dessins en aplats. Pour une image filmée, envoyez la vidéo source : nous verrons
ensemble ce qui tient.

## 5. Le poids : la vraie limite

Chaque simulation se télécharge en **un seul fichier de moins de 500 Ko**, qui
marche sans Internet. Les animations y entrent aussi, même si l'élève ne les
ouvre jamais.

Le fichier des « Outils pour manger » pèse aujourd'hui 379 Ko. Il reste donc de
la place pour **environ 80 Ko d'animations en tout**, la fenêtre comprise.

Poids maximal par fichier fini :

- **20 Ko** pour un petit mouvement (radula, stylets, éponge, trompe) ;
- **50 Ko** pour un grand mouvement (mâchoire de mammifère, vipère qui avale).

Cela fait **trois ou quatre clips**, par exemple l'escargot, le criquet, le
moustique et la mouche, ou bien l'escargot, le ruminant et le moustique.

Les dix clips pèseraient environ 330 Ko, et le fichier dépasserait 800 Ko. Si
l'équipe tient aux dix, il faut choisir l'une de ces solutions :

1. relever le plafond pour cette simulation seulement (par exemple à 1 Mo). C'est le
   plus simple, mais le téléchargement est deux fois plus long sur un réseau lent ;
2. proposer deux téléchargements, un léger sans animations et un complet. C'est
   plus lourd à tenir, et un élève peut garder le mauvais ;
3. livrer moins de clips (priorité 1 d'abord) ;
4. faire animer certains gestes par la simulation elle-même, en dessin, comme le
   papillon et le lion aujourd'hui : 1 à 2 Ko par geste, mais ce n'est pas un film.

Ce choix revient à l'équipe.

## 6. À joindre à chaque clip

- une phrase de légende : ce que l'élève doit regarder ;
- une courte description de l'image pour les lecteurs d'écran ;
- l'auteur, la source et la licence : CC BY 4.0, CC BY-SA, CC0, ou une cession
  écrite à Kondo Education. Le crédit s'affichera sous l'animation, comme pour les
  photos du « Repas de la journée ».

Pas d'extrait de YouTube ni de documentaire sans autorisation écrite.

## 7. Appareils

Les trois formats s'affichent sur les téléphones Android et les ordinateurs qui
font tourner la simulation (Chrome, Edge récent, Firefox). Seule exception : un
iPhone ou un iPad resté en iOS 12 ou 13 ne lit pas le WebP animé. Un message
remplacera l'animation : « Ton appareil ne sait pas lire cette animation ».

## 8. Où déposer les fichiers

Dans `simulations/regimes-alimentaires/medias/`, avec les noms du tableau
(minuscules, sans accent, tirets), en `.webp`. La construction du fichier à
télécharger les embarque d'elle-même, et s'arrête si un fichier annoncé manque.
