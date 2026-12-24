/* ============================================================================
   KONDO LABO — la maquette anatomique de la salle de SVT (bloc commun)
   Tête de l'élève (chauve, comme une maquette) et torse ouvert, peints pièce
   par pièce : chaque pièce est une toile qu'on anime séparément.
   Tirés du prototype validé le 19 décembre 2026.
   ========================================================================== */

const Anatomie = (() => {
// roundRect manque avant Chrome 99 et Safari 16 (vieux téléphones Android) :
// sans lui, la maquette ne se peignait pas. On trace alors l'arrondi soi-même.
const rectRond = (g, x, y, w, h, r) => {
  if (g.roundRect) return g.roundRect(x, y, w, h, r);
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};
/* ---- La tête ---- */
/* ==========================================================================
   LA TÊTE
   ========================================================================== */

const VISAGE = symetrique([0, -452], [
  [46, -453, 78, -437, 86, -400],     // tempe
  [93, -368, 96, -346, 95, -325],     // pommette
  [93, -300, 88, -282, 78, -266],     // angle de la mâchoire
  [64, -246, 46, -234, 26, -229],     // côté du menton
  [16, -226, 8, -225, 0, -225],       // menton
]);

// Cheveux courts et crépus : calotte au-dessus d'une ligne frontale arrondie
const LIGNE_FRONT = [
  [[96, -366], [94, -386], [86, -404], [66, -412]],
  [[66, -412], [44, -420], [20, -422], [0, -422]],
];
const CHEVEUX = g => {
  g.moveTo(-96, -366);
  g.bezierCurveTo(-104, -400, -95, -447, -58, -462);
  g.bezierCurveTo(-35, -470, 35, -470, 58, -462);
  g.bezierCurveTo(95, -447, 104, -400, 96, -366);
  for (const [, c1, c2, p] of LIGNE_FRONT) g.bezierCurveTo(...c1, ...c2, ...p);
  for (let i = LIGNE_FRONT.length - 1; i >= 0; i--) {
    const [p0, c1, c2] = LIGNE_FRONT[i];
    g.bezierCurveTo(-c2[0], c2[1], -c1[0], c1[1], -p0[0], p0[1]);
  }
  g.closePath();
};

const OREILLE = s => g => {
  g.moveTo(s * 90, -350);
  g.bezierCurveTo(s * 108, -360, s * 117, -332, s * 111, -310);
  g.bezierCurveTo(s * 107, -294, s * 98, -290, s * 88, -296);
  g.closePath();
};

function formeOeil(cx, s) {
  const ix = cx - s * 19, ox = cx + s * 21;
  return g => {
    g.moveTo(ix, -333);
    g.bezierCurveTo(cx - s * 10, -347, cx + s * 11, -348, ox, -336);
    g.bezierCurveTo(cx + s * 10, -326, cx - s * 10, -324, ix, -333);
    g.closePath();
  };
}

function peindreOeil(t, cx, s) {
  const g = t.g, forme = formeOeil(cx, s);
  const ix = cx - s * 19, ox = cx + s * 21;
  flou(t, 9, OMBRE(0.3), ell(cx, -339, 30, 13));                 // creux de l'orbite
  remplir(t, forme, '#ece1d4');
  dans(t, forme, () => {
    const x = cx + s * 1, y = -336;
    const rg = g.createRadialGradient(x, y, 1, x, y, 9.5);
    rg.addColorStop(0, '#5e3520'); rg.addColorStop(0.7, '#3a1e10'); rg.addColorStop(1, '#170a05');
    remplir(t, ell(x, y, 9.5, 9.5), rg);
    remplir(t, ell(x, y, 4.3, 4.3), '#050302');
    // la paupière supérieure fait de l'ombre sur le globe
    const lg = g.createLinearGradient(0, -349, 0, -334);
    lg.addColorStop(0, 'rgba(40,18,8,.65)'); lg.addColorStop(1, 'rgba(40,18,8,0)');
    g.fillStyle = lg; g.fillRect(cx - 30, -350, 60, 16);
    remplir(t, ell(x - 3, y - 4, 2.4, 2.4), 'rgba(255,255,255,.95)');   // reflet
    remplir(t, ell(x + 3.5, y + 3, 1.1, 1.1), 'rgba(255,255,255,.55)');
  });
  tracer(t, g2 => { g2.moveTo(ix, -333); g2.bezierCurveTo(cx - s * 10, -347, cx + s * 11, -348, ox, -336); }, '#1a0b06', 3.2);
  tracer(t, g2 => {
    g2.moveTo(ox - s * 2, -337); g2.lineTo(ox + s * 4, -341);
    g2.moveTo(ox - s * 7, -340); g2.lineTo(ox - s * 3, -345.5);
  }, '#1a0b06', 1.4);
  tracer(t, g2 => { g2.moveTo(ox - s * 1, -335); g2.bezierCurveTo(cx + s * 10, -326, cx - s * 10, -324, ix + s * 1, -332); },
    'rgba(35,14,6,.4)', 1.2);
  tracer(t, g2 => { g2.moveTo(cx - s * 16, -349); g2.bezierCurveTo(cx - s * 6, -358, cx + s * 10, -358, cx + s * 21, -349); },
    'rgba(35,14,6,.42)', 1.6);
}

function fermerOeil(t, cx, s, teinte) {
  const forme = formeOeil(cx, s);
  remplir(t, g => g.ellipse(cx + s, -337, 25, 13, 0, 0, Math.PI * 2), teinte);
  flou(t, 6, OMBRE(0.22), ell(cx, -342, 22, 7));
  tracer(t, g => { g.moveTo(cx - s * 19, -333); g.bezierCurveTo(cx - s * 8, -327, cx + s * 10, -327, cx + s * 21, -334); },
    '#1a0b06', 2.8);
  void forme;
}

function peindreSourcil(t, s) {
  const A = [s * 15, -360], C = [s * 40, -379], B = [s * 66, -362];
  const P = u => [
    (1 - u) ** 2 * A[0] + 2 * (1 - u) * u * C[0] + u * u * B[0],
    (1 - u) ** 2 * A[1] + 2 * (1 - u) * u * C[1] + u * u * B[1],
  ];
  flou(t, 2.5, 'rgba(20,10,6,.5)', g => { g.moveTo(...A); g.quadraticCurveTo(...C, ...B); }, 5);
  const g = t.g;
  g.strokeStyle = 'rgba(16,8,5,.8)'; g.lineWidth = 1.5; g.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const u = alea(0, 1);
    const [x, y] = P(u);
    const [x2, y2] = P(Math.min(1, u + 0.02));
    const ep = 6 * (1 - u) + 2.5;
    const dy = alea(-0.5, 0.5) * ep;
    const a = Math.atan2(y2 - y, x2 - x) - s * 0.65 * (1 - u);   // poils du début : vers le haut
    const L = alea(5, 8);
    g.beginPath(); g.moveTo(x, y + dy); g.lineTo(x + Math.cos(a) * L, y + dy + Math.sin(a) * L); g.stroke();
  }
}

function peindreNezBouche(t) {
  // volume du nez : côtés dans l'ombre, arête et bout éclairés
  flou(t, 7, OMBRE(0.32), ell(13, -320, 5, 24));
  flou(t, 7, OMBRE(0.16), ell(-13, -320, 5, 24));
  flou(t, 5, LUMIERE(0.45), ell(-2, -332, 3.5, 16));
  for (const s of [-1, 1]) {
    flou(t, 5, OMBRE(s > 0 ? 0.34 : 0.24), ell(s * 20, -289, 9, 8));
    flou(t, 1.5, OMBRE(0.4), g => { g.moveTo(s * 21, -298); g.bezierCurveTo(s * 30, -293, s * 29, -283, s * 18, -280); }, 1.6);
  }
  flou(t, 6, LUMIERE(0.55), ell(-2, -300, 9, 7));
  for (const s of [-1, 1]) remplir(t, ell(s * 10, -284, 6, 3.2, s * 0.35), '#21100a');
  flou(t, 5, OMBRE(0.35), ell(0, -276, 18, 3.5));

  // la bouche : lèvres pleines, sourire léger
  const levreBas = g => {
    g.moveTo(-25, -258.5); g.quadraticCurveTo(0, -256.5, 25, -258.5);
    g.bezierCurveTo(20, -247, 8, -243, 0, -243); g.bezierCurveTo(-8, -243, -20, -247, -25, -258.5);
    g.closePath();
  };
  const levreHaut = g => {
    g.moveTo(-27, -259); g.bezierCurveTo(-18, -264, -10, -269, -5, -268);
    g.quadraticCurveTo(0, -266, 5, -268); g.bezierCurveTo(10, -269, 18, -264, 27, -259);
    g.quadraticCurveTo(0, -257, -27, -259); g.closePath();
  };
  remplir(t, levreBas, '#5b2a20');
  remplir(t, levreHaut, '#45201a');
  flou(t, 4, 'rgba(235,175,155,.3)', ell(-3, -250, 9, 3));
  tracer(t, g => { g.moveTo(-28, -261); g.quadraticCurveTo(0, -256, 28, -261); }, '#24100a', 2.2);
  for (const s of [-1, 1]) flou(t, 3, OMBRE(0.45), ell(s * 28, -260, 3, 2));
  flou(t, 6, OMBRE(0.35), ell(0, -238, 15, 4));
  flou(t, 10, LUMIERE(0.25), ell(-3, -233, 14, 6));
}

function peindreCheveux(t) {
  const g = t.g;
  remplir(t, CHEVEUX, '#16100c');
  dans(t, CHEVEUX, () => {
    const teintes = ['rgba(78,58,46,.55)', 'rgba(0,0,0,.55)', 'rgba(110,84,66,.35)'];
    g.lineWidth = 1.1;
    for (let i = 0; i < 1700; i++) {
      const x = alea(-106, 106), y = alea(-472, -360), r = alea(1.2, 2.6), a0 = alea(0, 6.28);
      g.strokeStyle = teintes[(alea(0, 3)) | 0];
      g.beginPath(); g.arc(x, y, r, a0, a0 + alea(2.5, 5)); g.stroke();
    }
    flou(t, 16, 'rgba(150,120,105,.32)', ell(-30, -448, 46, 14));      // reflet sur le dessus
  });
  // Bord duveteux : pas de contour net, comme de vrais cheveux crépus
  g.fillStyle = 'rgba(22,16,12,.7)';
  for (let i = 0; i < 380; i++) {
    const a = alea(Math.PI + 0.25, 2 * Math.PI - 0.25);
    const x = Math.cos(a) * 101 * alea(0.99, 1.04), y = -398 + Math.sin(a) * 70 * alea(0.99, 1.05);
    g.beginPath(); g.arc(x, y, alea(1, 2.2), 0, 6.28); g.fill();
  }
  g.fillStyle = 'rgba(22,16,12,.55)';
  for (let i = 0; i < 420; i++) {
    const [p0, c1, c2, p] = LIGNE_FRONT[(alea(0, 2)) | 0];
    const [x, y] = bezier(p0, c1, c2, p, alea(0, 1));
    const s = alea(0, 1) < 0.5 ? -1 : 1;
    g.fillStyle = `rgba(22,16,12,${alea(0.25, 0.7).toFixed(2)})`;
    g.beginPath(); g.arc(s * x + alea(-1.5, 1.5), y + alea(-2, 2) + alea(0, 1) ** 2 * 7, alea(0.6, 1.5), 0, 6.28); g.fill();
  }
  reflet(t, CHEVEUX, CYAN(0.4), -1, 7, 6, g2 => {
    g2.moveTo(-96, -366); g2.bezierCurveTo(-104, -400, -95, -447, -58, -462);
    g2.bezierCurveTo(-35, -470, 35, -470, 58, -462);
  });
}

/* Couleur déjà peinte en un point (pour la paupière fermée). */
function couleurEn(t, x, y) {
  const d = t.g.getImageData(Math.round((x - t.x0) * t.F), Math.round((y - t.y0) * t.F), 1, 1).data;
  return `rgb(${d[0]},${d[1]},${d[2]})`;
}

function peindreTete(F, { chauve = false } = {}) {
  semer(7);
  const t = toile(-128, -482, 128, -218, F);
  // oreilles (derrière le visage)
  for (const s of [-1, 1]) {
    remplir(t, OREILLE(s), '#633721');
    flou(t, 3, OMBRE(0.5), g => { g.moveTo(s * 99, -342); g.bezierCurveTo(s * 106, -330, s * 104, -312, s * 96, -304); }, 3);
  }
  remplir(t, VISAGE, PEAU);
  dans(t, VISAGE, () => {
    flou(t, 30, OMBRE(0.55), ell(114, -330, 40, 112));     // joue droite, côté ombre
    flou(t, 30, OMBRE(0.3), ell(-114, -330, 36, 112));
    flou(t, 22, OMBRE(0.35), ell(0, -216, 70, 22));         // dessous de la mâchoire
    flou(t, 22, LUMIERE(0.5), ell(-14, -398, 44, 18));      // front
    flou(t, 18, LUMIERE(0.38), ell(-48, -306, 20, 14));     // pommettes
    flou(t, 18, LUMIERE(0.2), ell(50, -306, 18, 12));
    for (const s of [-1, 1]) flou(t, 20, 'rgba(150,50,40,.12)', ell(s * 50, -296, 22, 14));
    if (chauve) {
      // crâne lisse et satiné, comme le plastique d'une maquette
      flou(t, 22, LUMIERE(0.5), ell(-22, -428, 44, 20));
      flou(t, 8, 'rgba(255,240,225,.35)', ell(-30, -436, 14, 6, -0.3));
      flou(t, 5, 'rgba(255,240,225,.35)', ell(-3, -305, 4, 3));
    } else flou(t, 12, OMBRE(0.14), g => {
      for (const [p0, c1, c2, p] of LIGNE_FRONT) { g.moveTo(...p0); g.bezierCurveTo(...c1, ...c2, ...p); }
      for (const [p0, c1, c2, p] of LIGNE_FRONT) { g.moveTo(-p0[0], p0[1]); g.bezierCurveTo(-c1[0], c1[1], -c2[0], c2[1], -p[0], p[1]); }
    }, 6);
  });
  peindreNezBouche(t);
  for (const s of [-1, 1]) { peindreOeil(t, s * 37, s); peindreSourcil(t, s); }
  reflet(t, VISAGE, CYAN(0.5), -1);
  reflet(t, VISAGE, VIOLET(0.4), 1);
  if (!chauve) peindreCheveux(t);

  // Variante « yeux fermés » pour le clignement : copie + paupières
  const f = toile(-128, -482, 128, -218, F);
  f.g.save(); f.g.setTransform(1, 0, 0, 1, 0, 0); f.g.drawImage(t.c, 0, 0); f.g.restore();
  for (const s of [-1, 1]) fermerOeil(f, s * 37, s, couleurEn(t, s * 37, -323));
  return { ouverte: t, fermee: f };
}

/* ============================================================================
   La maquette anatomique : le torse de la salle de SVT.

   Un buste avec ses bras, ouvert de la gorge au ventre, aux organes en
   plastique satiné, comme les maquettes des salles de sciences. Chaque pièce
   est peinte une fois sur son propre canvas, puis devient une texture animée
   séparément :

     fond de la cavité → abdomen → diaphragme → cœur → poumons → trachée
     → côtes (une pièce par côte, pour qu'elles se soulèvent) et sternum
     → peau percée et bras (qui encadrent tout et cachent les bords)

   Repère de conception : origine au centre de la poitrine, environ 11 unités
   par centimètre. Menton y = -225, creux du cou y = -152, bifurcation de la
   trachée y = -104, coupoles du diaphragme y ≈ 45, coude y ≈ 170.

   Vocabulaire et mouvements : guide SVT 6ᵉ, SA3 — « au cours de l'inspiration
   les côtes s'écartent et se soulèvent, le diaphragme s'abaisse ».
   ========================================================================== */

const PEAU_M = '#7a4a30';
const MUSCLE = '#8e3128';
const GRAISSE = '#e3c486';
const OS = '#efe6d2';
const POUMON = '#e8939a';
const COEUR = '#ad2d2b';
const ARTERE = '#c8382e';
const VEINE = '#3f60ad';
const VEINE_PULM = '#b5434c';
const FOIE = '#7a2a22';
const ESTOMAC = '#d69a88';
const RATE = '#6e2a3c';
const COLON = '#dcb68c';
const GRELE = '#e3a197';
const DIAPHRAGME = '#b0473a';
const CAVITE = '#3a1513';
const TRACHEE = '#d4a596';
const ANNEAU = '#f0e4d2';

/* ==========================================================================
   Formes partagées
   ========================================================================== */

// La peau du buste : cou, épaules, flancs, hanches (les bras s'y ajoutent)
const BUSTE = symetrique([0, -240], [
  [20, -240, 46, -240, 54, -236],
  [56, -215, 58, -196, 64, -184],       // cou
  [92, -170, 130, -160, 165, -152],     // pente de l'épaule
  [186, -148, 202, -134, 206, -108],    // épaule (sous le bras)
  [209, -88, 206, -64, 198, -48],
  [190, -40, 178, -38, 168, -44],       // aisselle
  [166, 20, 156, 100, 152, 170],        // flanc
  [150, 240, 160, 320, 168, 440],       // hanche
  [110, 440, 55, 440, 0, 440],
]);

// Le bras droit de l'écran (le gauche en miroir), pendant le long du corps.
// Contour extérieur, de l'épaule au poignet :
const BRAS_EXT = [
  [188, -147, 212, -134, 220, -106],    // moignon de l'épaule
  [228, -80, 232, -44, 229, -14],       // deltoïde
  [227, 8, 227, 26, 230, 50],           // creux sous le deltoïde
  [235, 90, 236, 132, 232, 168],        // bras, jusqu'au coude
  [234, 198, 242, 232, 242, 270],       // avant-bras
  [242, 310, 236, 350, 232, 390],
];
// Contour intérieur, du poignet à l'aisselle :
const BRAS_INT = [
  [186, 350, 182, 306, 182, 264],
  [182, 226, 182, 198, 180, 176],       // pli du coude
  [178, 130, 174, 90, 168, 56],
  [162, 24, 160, -20, 158, -52],        // aisselle
];
const suivre = (g, segments, s) => {
  for (const c of segments) g.bezierCurveTo(s * c[0], c[1], s * c[2], c[3], s * c[4], c[5]);
};
const BRAS = s => g => {
  g.moveTo(s * 165, -152); suivre(g, BRAS_EXT, s);
  g.lineTo(s * 186, 390); suivre(g, BRAS_INT, s);
  g.lineTo(s * 150, -60); g.lineTo(s * 150, -146);  // raccord caché dans l'épaule
  g.closePath();
};
// Lignes de contour visibles (ouvertes) : ombres de volume et liserés
const BORD_EXT = s => g => {          // cou, épaule, puis le dehors du bras
  g.moveTo(s * 54, -236);
  g.bezierCurveTo(s * 56, -215, s * 58, -196, s * 64, -184);
  g.bezierCurveTo(s * 92, -170, s * 130, -160, s * 165, -152);
  suivre(g, BRAS_EXT, s);
};
const BORD_INT = s => g => { g.moveTo(s * 186, 390); suivre(g, BRAS_INT, s); };
const FLANC = s => g => {            // le côté du tronc, visible sous le bras
  g.moveTo(s * 163, 40);
  g.bezierCurveTo(s * 159, 90, s * 154, 130, s * 152, 170);
  g.bezierCurveTo(s * 150, 240, s * 160, 320, s * 168, 440);
};

// L'ouverture : de la gorge (sous le menton) jusqu'au ventre
const OUVERTURE = symetrique([0, -230], [
  [12, -230, 28, -229, 31, -222],
  [34, -204, 33, -172, 40, -152],       // gorge, jusqu'au creux du cou
  [66, -150, 100, -148, 120, -140],     // sous la clavicule
  [140, -120, 146, -60, 146, 0],        // bord des côtes
  [146, 60, 140, 120, 132, 180],
  [126, 240, 132, 330, 134, 460],       // ventre
  [90, 460, 45, 460, 0, 460],
]);

// Poumon : s = -1 à gauche de l'écran (poumon droit de la personne, 3 lobes),
// s = +1 à droite (poumon gauche, 2 lobes, échancré par le cœur).
function formePoumon(s) {
  return g => {
    g.moveTo(s * 52, -172);
    g.bezierCurveTo(s * 80, -176, s * 108, -150, s * 120, -116);
    g.bezierCurveTo(s * 132, -78, s * 140, -30, s * 138, 12);
    g.bezierCurveTo(s * 137, 42, s * 134, 62, s * 124, 72);
    if (s < 0) {
      g.bezierCurveTo(s * 96, 52, s * 56, 38, s * 26, 50);       // base posée sur le diaphragme
      g.bezierCurveTo(s * 18, 20, s * 16, -20, s * 20, -60);      // bord du côté du cœur
    } else {
      g.bezierCurveTo(s * 104, 56, s * 84, 50, s * 72, 56);
      g.bezierCurveTo(s * 60, 44, s * 70, 18, s * 62, 2);         // échancrure du cœur
      g.bezierCurveTo(s * 52, -16, s * 36, -20, s * 30, -40);
      g.bezierCurveTo(s * 26, -52, s * 24, -58, s * 22, -64);
    }
    g.bezierCurveTo(s * 24, -100, s * 26, -130, s * 32, -150);
    g.bezierCurveTo(s * 36, -162, s * 42, -171, s * 52, -172);
    g.closePath();
  };
}

// Bronches souches : de la bifurcation de la trachée jusqu'au hile du poumon.
// La droite de la personne (à gauche de l'écran) est plus courte et plus droite.
const BRONCHE = s => s < 0
  ? [[0, -104], [-16, -98], [-30, -86], [-40, -66]]
  : [[0, -104], [20, -100], [34, -88], [44, -68]];

/* ---- La cage thoracique -------------------------------------------------
   Vue de face, comme sur une planche d'anatomie. Chaque côte, vue de face,
   dessine un « U » : elle descend raide sur le côté (là où elle s'enroule
   autour du corps), file vers l'avant presque à plat, puis son cartilage
   remonte jusqu'au sternum. Pour chaque côte (côté droit de l'écran) :
   L = là où elle sort de la paroi, J = jonction de l'os et du cartilage,
   S = attache au sternum (caché sous son bord). Les 8ᵉ à 10ᵉ côtes (« fausses
   côtes ») n'atteignent pas le sternum : leur cartilage rejoint celui de la
   côte du dessus (au point `rejoint` de sa longueur) et dessine le rebord
   des côtes. */
const COTES_BASE = [
  { L: [132, -152], J: [44, -132], S: [8, -140], l: 8.5 },
  { L: [148, -140], J: [54, -100], S: [4, -114], l: 9.5 },
  { L: [154, -118], J: [60, -72], S: [4, -90], l: 10 },
  { L: [158, -94], J: [66, -44], S: [4, -67], l: 10.5 },
  { L: [158, -68], J: [72, -16], S: [4, -46], l: 10.5 },
  { L: [158, -42], J: [80, 12], S: [4, -26], l: 10.5 },
  { L: [158, -14], J: [90, 40], S: [4, -6], l: 10 },
  { L: [156, 14], J: [108, 64], rejoint: 0.18, l: 9 },
  { L: [152, 42], J: [122, 86], rejoint: 0.4, l: 8.5 },
  { L: [148, 68], J: [134, 104], rejoint: 0.45, l: 7.5 },
];
const COTES = [];
COTES_BASE.forEach((r, i) => {
  const fausse = r.rejoint !== undefined;
  const S = fausse ? bez(COTES[i - 1].cartilage, r.rejoint) : r.S;
  const [Lx, Ly] = r.L, [Jx, Jy] = r.J, dx = Lx - Jx, dy = Jy - Ly;
  // l'os : il s'enroule sur le côté puis descend en biais vers l'avant
  const os = [r.L, [Lx - dx * 0.33, Ly + dy * 0.45], [Jx + dx * 0.33, Jy - dy * 0.12], r.J];
  // le cartilage prolonge l'os sans cassure, puis remonte vers le sternum
  const cx = Jx - S[0], cy = Jy - S[1];
  const cartilage = fausse
    ? [r.J, [Jx - cx * 0.3, Jy - cy * 0.2], [S[0] + cx * 0.2, S[1] + cy * 0.45], S]
    : [r.J, [Jx - cx * 0.35, Jy], [S[0] + cx * 0.3, S[1] + cy * 0.1], S];
  COTES.push({ ...r, fausse, S, os, cartilage });
});
// Pièces animées : les côtes 1 à 6 une à une, les 7ᵉ à 10ᵉ ensemble (cartilages soudés)
const GROUPES_COTES = [[0], [1], [2], [3], [4], [5], [6, 7, 8, 9]];
/* Pivot d'une pièce (là où la côte sort de la paroi) et sa portée jusqu'au sternum. */
const pivotCotes = (k, s) => {
  const r = COTES[GROUPES_COTES[k][0]];
  return { x: s * r.L[0], y: r.L[1], portee: r.L[0] - r.S[0] };
};
/* Un point de l'os d'une côte (u de 0 à 1), pour y accrocher étiquette ou flèche. */
function surCote(i, u, s) {
  const p = bez(COTES[i].os, u);
  return { x: s * p[0], y: p[1] };
}

// Le sternum : manubrium, corps, appendice xiphoïde (encore cartilagineux chez l'enfant)
const STERNUM = symetrique([0, -147], [
  [5, -147, 9, -153, 13, -154],         // incisure jugulaire
  [18, -155, 24, -152, 25, -147],       // échancrure de la clavicule
  [26, -140, 21, -132, 18, -126],       // manubrium
  [15, -120, 13, -116, 13, -112],       // angle sternal
  [15, -96, 17, -48, 16, -16],          // corps
  [15, -8, 11, -4, 7, -3],
  [8, 4, 7, 13, 0, 15],                 // appendice xiphoïde, petit et arrondi
]);

/* ==========================================================================
   Les pièces
   ========================================================================== */

function peindreFond(F, entier) {
  const t = toile(-160, -240, 160, 470, F), g = t.g;
  remplir(t, OUVERTURE, CAVITE);
  dans(t, OUVERTURE, () => {
    const r = g.createRadialGradient(0, -40, 10, 0, -40, 230);
    r.addColorStop(0, 'rgba(150,62,52,.8)'); r.addColorStop(1, 'rgba(150,62,52,0)');
    g.fillStyle = r; g.fillRect(-160, -240, 320, 710);
    // côtes du dos, vues de l'intérieur, et la colonne vertébrale
    for (let y = -136; y < 120; y += 30) {
      for (const s of [-1, 1]) {
        const tr = g2 => { g2.moveTo(s * 16, y); g2.bezierCurveTo(s * 60, y - 12, s * 120, y - 6, s * 156, y + 16); };
        tracer(t, tr, 'rgba(30,5,5,.3)', 12);
        tracer(t, tr, 'rgba(225,190,160,.14)', 8);
      }
    }
    for (let y = -150; y < 460; y += 27) {
      remplir(t, g2 => rectRond(g2, -14, y, 28, 21, 8), 'rgba(225,200,170,.18)');
      remplir(t, g2 => rectRond(g2, -12, y + 21, 24, 6, 3), 'rgba(150,170,185,.1)');
    }
    volume(t, OUVERTURE, 'rgba(15,0,0,.6)', 20, 30);
  });
  if (!entier) effacerBas(t, 320, 460);
  return t;
}

/* Le fin réseau des lobules à la surface du poumon. */
function reseauLobules(t, s) {
  const g = t.g, pas = 11, rangs = [];
  for (let y = -182, j = 0; y < 84; y += pas * 0.86, j++) {
    const rang = [];
    for (let x = 12 + (j % 2) * pas / 2; x < 148; x += pas) rang.push([s * (x + alea(-3, 3)), y + alea(-3, 3)]);
    rangs.push(rang);
  }
  g.beginPath();
  rangs.forEach((rang, j) => rang.forEach((p, i) => {
    const relier = q => { if (q && alea(0, 1) < 0.6) { g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); } };
    relier(rang[i + 1]);
    if (rangs[j + 1]) { relier(rangs[j + 1][i]); relier(rangs[j + 1][i + (j % 2 ? 1 : -1)]); }
  }));
  g.strokeStyle = 'rgba(125,35,62,.12)'; g.lineWidth = 0.8; g.stroke();
}

function peindrePoumon(F, s) {
  const t = toile(s < 0 ? -150 : 10, -186, s < 0 ? -10 : 150, 90, F), g = t.g;
  const forme = formePoumon(s);
  remplir(t, forme, POUMON);
  dans(t, forme, () => {
    // la face avant, bombée, est plus claire ; les bords plongent dans l'ombre
    const r = g.createRadialGradient(s * 84, -86, 6, s * 78, -50, 140);
    r.addColorStop(0, 'rgba(255,216,214,.75)'); r.addColorStop(0.45, 'rgba(250,182,186,.22)');
    r.addColorStop(1, 'rgba(140,45,75,.4)');
    g.fillStyle = r; g.fillRect(-150, -190, 300, 290);
    // grain du tissu : sacs d'air vus en surface
    for (let i = 0; i < 420; i++) {
      g.fillStyle = `rgba(160,52,82,${alea(0.05, 0.14).toFixed(2)})`;
      g.beginPath(); g.arc(s * alea(16, 142), alea(-178, 80), alea(1, 3.4), 0, 6.283); g.fill();
    }
    for (let i = 0; i < 160; i++) {
      g.fillStyle = `rgba(255,228,230,${alea(0.08, 0.2).toFixed(2)})`;
      g.beginPath(); g.arc(s * alea(16, 142), alea(-178, 80), alea(0.8, 2.4), 0, 6.283); g.fill();
    }
    reseauLobules(t, s);
    // arbre bronchique, deviné en transparence depuis le hile
    const branche = (x, y, a, l, n, e) => {
      if (!n) return;
      const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l;
      tracer(t, g2 => { g2.moveTo(x, y); g2.lineTo(x2, y2); }, 'rgba(255,236,238,.2)', e);
      branche(x2, y2, a - alea(0.3, 0.55), l * 0.74, n - 1, e * 0.7);
      branche(x2, y2, a + alea(0.3, 0.55), l * 0.74, n - 1, e * 0.7);
    };
    const [hx, hy] = BRONCHE(s)[3];
    branche(hx, hy, s < 0 ? Math.PI - 0.9 : -0.25, 30, 4, 5);
    branche(hx, hy, s < 0 ? Math.PI + 0.55 : 0.6, 32, 4, 5);
    branche(hx, hy, s < 0 ? Math.PI - 0.1 : 0.1, 30, 4, 4.5);
    // scissures : les sillons profonds qui séparent les lobes
    const scissure = tr => {
      flou(t, 3, 'rgba(90,15,35,.55)', tr, 4);
      tracer(t, tr, 'rgba(95,20,38,.75)', 1.8);
      tracer(t, decale(tr, s * 1.6, 2), 'rgba(255,215,220,.4)', 1.2);
    };
    if (s < 0) {
      scissure(g2 => { g2.moveTo(-136, -72); g2.bezierCurveTo(-112, -22, -80, 18, -48, 44); });   // oblique
      scissure(g2 => { g2.moveTo(-112, -24); g2.bezierCurveTo(-80, -30, -50, -28, -22, -32); });  // horizontale
    } else {
      scissure(g2 => { g2.moveTo(134, -92); g2.bezierCurveTo(116, -30, 96, 20, 80, 54); });
    }
    volume(t, forme, 'rgba(110,25,50,.6)', 12, 16);
    brillance(t, s * 76, -126, 12, 26, s * 0.35, 0.45);
    brillance(t, s * 112, -12, 6, 18, s * 0.1, 0.25);
  });
  tracer(t, forme, 'rgba(95,20,40,.6)', 1.6);
  reflet(t, forme, s < 0 ? CYAN(0.32) : VIOLET(0.28), s, 8, 6);
  return t;
}

// Le cœur vu de face : oreillette droite à gauche de l'écran, pointe en bas à droite
const CORPS_COEUR = g => {
  g.moveTo(-28, -42);
  g.bezierCurveTo(-46, -34, -56, -6, -50, 14);       // oreillette droite
  g.bezierCurveTo(-46, 30, -40, 40, -30, 46);
  g.bezierCurveTo(0, 60, 50, 66, 92, 60);            // bord inférieur, jusqu'à la pointe
  g.bezierCurveTo(104, 40, 100, 2, 82, -18);         // ventricule gauche
  g.bezierCurveTo(72, -30, 58, -40, 42, -42);
  g.bezierCurveTo(24, -46, -10, -48, -28, -42);
  g.closePath();
};
const SILLON_D = g => { g.moveTo(-14, -44); g.bezierCurveTo(-28, -10, -26, 24, -12, 52); };
const SILLON_IV = g => { g.moveTo(40, -42); g.bezierCurveTo(34, -8, 46, 28, 66, 62); };
const AURICULE_D = g => {
  g.moveTo(-34, -38); g.bezierCurveTo(-30, -50, -12, -54, 0, -46);
  g.bezierCurveTo(-4, -40, -10, -38, -16, -38); g.bezierCurveTo(-22, -34, -28, -34, -34, -38); g.closePath();
};
const AURICULE_G = g => {
  g.moveTo(60, -36); g.bezierCurveTo(68, -52, 88, -48, 88, -32);
  g.bezierCurveTo(82, -26, 74, -28, 66, -28); g.closePath();
};

function peindreCoeur(F) {
  const t = toile(-80, -162, 120, 80, F), g = t.g;
  const vaisseau = (tr, couleur, l) => tube(t, tr, couleur, l, 4);
  // Gros vaisseaux, du plus profond au plus proche. Comme sur les maquettes :
  // rouge = sang riche en dioxygène, bleu = sang pauvre en dioxygène.
  vaisseau(g2 => { g2.moveTo(16, -70); g2.quadraticCurveTo(-14, -80, -52, -64); }, VEINE, 12);   // artère pulmonaire droite
  vaisseau(g2 => { g2.moveTo(-26, -24); g2.lineTo(-58, -34); }, VEINE_PULM, 8);                  // veines pulmonaires
  vaisseau(g2 => { g2.moveTo(64, -22); g2.lineTo(88, -36); }, VEINE_PULM, 8);
  vaisseau(g2 => { g2.moveTo(-24, -30); g2.lineTo(-24, -134); }, VEINE, 15);                      // veine cave supérieure
  vaisseau(g2 => { g2.moveTo(-60, -152); g2.quadraticCurveTo(-36, -140, -24, -130); }, VEINE, 10);
  for (const [x0, y0, x1, y1, l] of [[2, -112, -16, -154, 10], [18, -120, 20, -156, 7], [34, -118, 56, -152, 8]]) {
    vaisseau(g2 => { g2.moveTo(x0, y0); g2.lineTo(x1, y1); }, ARTERE, l);                         // branches de l'aorte
  }
  vaisseau(g2 => {                                                                                 // crosse de l'aorte
    g2.moveTo(0, -36); g2.lineTo(-4, -90); g2.bezierCurveTo(-6, -126, 46, -132, 54, -96); g2.lineTo(58, -64);
  }, ARTERE, 19);
  vaisseau(g2 => { g2.moveTo(56, -142); g2.quadraticCurveTo(14, -130, -24, -130); }, VEINE, 10);  // tronc veineux
  vaisseau(g2 => {                                                                                 // tronc pulmonaire
    g2.moveTo(18, -34); g2.bezierCurveTo(16, -54, 12, -66, 24, -74); g2.quadraticCurveTo(46, -84, 68, -74);
  }, VEINE, 16);

  // le muscle cardiaque
  flou(t, 9, 'rgba(0,0,0,.5)', decale(CORPS_COEUR, 3, 7));
  remplir(t, CORPS_COEUR, COEUR);
  dans(t, CORPS_COEUR, () => {
    remplir(t, g2 => {                                // oreillette droite, plus sombre
      g2.moveTo(-70, -70); g2.lineTo(-12, -70); g2.lineTo(-14, -44);
      g2.bezierCurveTo(-28, -10, -26, 24, -12, 52); g2.lineTo(-12, 80); g2.lineTo(-70, 80); g2.closePath();
    }, 'rgba(70,10,35,.32)');
    const r = g.createRadialGradient(16, -12, 4, 30, 8, 84);
    r.addColorStop(0, 'rgba(255,140,120,.38)'); r.addColorStop(1, 'rgba(255,140,120,0)');
    g.fillStyle = r; g.fillRect(-80, -60, 200, 140);
    // sillons, bordés de graisse jaune, avec les vaisseaux du cœur lui-même
    for (const s of [SILLON_D, SILLON_IV]) {
      flou(t, 4, 'rgba(240,205,120,.75)', s, 10);
      tracer(t, s, 'rgba(232,196,110,.8)', 6);
    }
    tracer(t, SILLON_D, ARTERE, 2.8);
    tracer(t, SILLON_IV, ARTERE, 2.8);
    tracer(t, decale(SILLON_IV, 4.5, 1), VEINE, 2.2);
    for (const [a, b, c, d, e, f] of [[38, -16, 56, -12, 76, 0], [42, 10, 60, 14, 84, 30], [50, 36, 64, 42, 80, 54],
      [36, -22, 22, -14, 8, -4], [40, 4, 26, 12, 14, 26]]) {
      tracer(t, g2 => { g2.moveTo(a, b); g2.quadraticCurveTo(c, d, e, f); }, 'rgba(200,52,42,.9)', 1.5);
    }
    volume(t, CORPS_COEUR, 'rgba(60,5,12,.6)', 12, 16);
    brillance(t, 8, -20, 16, 9, -0.4, 0.45);
    brillance(t, 74, 18, 7, 14, 0.5, 0.25);
  });
  tracer(t, CORPS_COEUR, 'rgba(60,8,14,.55)', 1.4);
  // auricules : petits replis des oreillettes, posés sur la base des vaisseaux
  for (const [a, c] of [[AURICULE_D, '#98292d'], [AURICULE_G, '#8a2428']]) {
    flou(t, 4, 'rgba(0,0,0,.5)', decale(a, 1, 3));
    remplir(t, a, c);
    dans(t, a, () => {
      for (let i = 0; i < 6; i++) {
        const x = alea(-28, 86), y = alea(-56, -30);
        tracer(t, g2 => { g2.moveTo(x, y); g2.lineTo(x + alea(-4, 4), y + 5); }, 'rgba(60,5,12,.4)', 1);
      }
      volume(t, a, 'rgba(50,5,12,.6)', 4, 5);
    });
    tracer(t, a, 'rgba(50,5,12,.5)', 1);
  }
  brillance(t, -14, -50, 6, 3, -0.3, 0.35);
  return t;
}

// Le diaphragme : un muscle en double coupole ; on voit son bord avant
// sous la base de chaque poumon (le milieu porte le cœur).
function formeDiaphragme(g) {
  g.moveTo(-148, 76);
  g.bezierCurveTo(-136, 56, -110, 46, -80, 42);
  g.bezierCurveTo(-50, 38, -30, 44, 0, 46);
  g.bezierCurveTo(30, 46, 54, 46, 82, 48);
  g.bezierCurveTo(112, 50, 136, 58, 148, 78);
  g.lineTo(148, 118);
  g.bezierCurveTo(136, 98, 112, 86, 84, 84);
  g.bezierCurveTo(50, 82, 26, 80, 0, 80);
  g.bezierCurveTo(-26, 80, -50, 80, -84, 82);
  g.bezierCurveTo(-112, 84, -136, 96, -148, 116);
  g.closePath();
}
const DESSUS_DIAPHRAGME = g => {
  g.moveTo(-148, 76);
  g.bezierCurveTo(-136, 56, -110, 46, -80, 42); g.bezierCurveTo(-50, 38, -30, 44, 0, 46);
  g.bezierCurveTo(30, 46, 54, 46, 82, 48); g.bezierCurveTo(112, 50, 136, 58, 148, 78);
};
function peindreDiaphragme(F) {
  const t = toile(-155, 30, 155, 125, F), g = t.g;
  flou(t, 6, 'rgba(0,0,0,.5)', decale(formeDiaphragme, 0, 5));
  remplir(t, formeDiaphragme, DIAPHRAGME);
  dans(t, formeDiaphragme, () => {
    // fibres : elles convergent vers le centre tendineux
    for (let i = 0; i < 110; i++) {
      const x = alea(-160, 160), k = alea(0.45, 0.7);
      tracer(t, g2 => { g2.moveTo(x, 122); g2.lineTo(x * (1 - k), 122 - 60 * k); }, 'rgba(90,18,14,.3)', 1);
    }
    flou(t, 10, 'rgba(255,190,175,.35)', decale(DESSUS_DIAPHRAGME, 0, 4), 6);   // dessus éclairé
    flou(t, 8, 'rgba(60,10,8,.5)', g2 => {                                     // dessous dans l'ombre
      g2.moveTo(148, 118); g2.bezierCurveTo(136, 98, 112, 86, 84, 84); g2.bezierCurveTo(50, 82, 26, 80, 0, 80);
      g2.bezierCurveTo(-26, 80, -50, 80, -84, 82); g2.bezierCurveTo(-112, 84, -136, 96, -148, 116);
    }, 8);
    brillance(t, -96, 50, 26, 4, -0.15, 0.32);
    brillance(t, 104, 56, 20, 4, 0.15, 0.22);
  });
  tracer(t, formeDiaphragme, 'rgba(70,12,10,.5)', 1.2);
  return t;
}

function peindreAbdomen(F, entier) {
  const t = toile(-150, 50, 150, 470, F), g = t.g;
  // intestin grêle : un long tube replié en anses serrées
  const grele = g2 => {
    let x = -92, y = 252, sens = 1;
    g2.moveTo(x, y);
    for (let rang = 0; rang < 6; rang++) {
      for (let i = 0; i < 6; i++) {
        const x2 = x + sens * 31;
        g2.bezierCurveTo(x + sens * 10, y - 16 + alea(-4, 4), x2 - sens * 10, y + 16 + alea(-4, 4), x2, y);
        x = x2;
      }
      g2.bezierCurveTo(x + sens * 22, y, x + sens * 22, y + 32, x, y + 32);   // demi-tour
      y += 32; sens = -sens;
    }
  };
  flou(t, 8, 'rgba(40,5,5,.6)', decale(grele, 2, 5), 24);
  tracer(t, grele, 'rgba(100,35,35,.7)', 25);
  tracer(t, grele, GRELE, 21);
  tracer(t, decale(grele, -2, -4), 'rgba(255,228,218,.35)', 6);
  // gros intestin : le côlon encadre le grêle (bosselures régulières)
  const colon = g2 => {
    g2.moveTo(-120, 450); g2.lineTo(-120, 222); g2.quadraticCurveTo(-120, 200, -98, 200);
    g2.bezierCurveTo(-40, 212, 40, 212, 98, 200); g2.quadraticCurveTo(120, 200, 120, 222); g2.lineTo(120, 450);
  };
  flou(t, 8, 'rgba(40,10,5,.55)', decale(colon, 2, 5), 34);
  tracer(t, colon, 'rgba(110,70,40,.7)', 37);
  tracer(t, colon, COLON, 33);
  for (let x = -84; x <= 84; x += 21) {
    const y = 206 + 0.6 * (1 - (x / 100) ** 2) * 9;
    tracer(t, g2 => { g2.moveTo(x, y - 16); g2.lineTo(x + 1, y + 16); }, 'rgba(130,85,50,.45)', 2.2);
  }
  for (const s of [-1, 1]) for (let y = 236; y < 450; y += 22) {
    tracer(t, g2 => { g2.moveTo(s * 104, y); g2.lineTo(s * 136, y + 1); }, 'rgba(130,85,50,.45)', 2.2);
  }
  tracer(t, decale(colon, -6, -6), 'rgba(255,238,214,.3)', 8);

  // rate (derrière l'estomac), estomac, puis foie et vésicule biliaire
  remplir(t, ell(132, 120, 15, 34, 0.3), RATE);
  volume(t, ell(132, 120, 15, 34, 0.3), 'rgba(30,5,15,.6)', 6, 6);
  const estomac = g2 => {
    g2.moveTo(40, 84);
    g2.bezierCurveTo(60, 66, 110, 66, 126, 100);     // grosse tubérosité, grande courbure
    g2.bezierCurveTo(140, 132, 124, 178, 88, 190);
    g2.bezierCurveTo(60, 198, 30, 192, 14, 178);     // vers le pylore
    g2.bezierCurveTo(4, 170, 4, 158, 16, 156);
    g2.bezierCurveTo(34, 158, 58, 150, 66, 132);     // petite courbure
    g2.bezierCurveTo(72, 116, 60, 100, 40, 84);
    g2.closePath();
  };
  flou(t, 8, 'rgba(0,0,0,.5)', decale(estomac, 3, 6));
  remplir(t, estomac, ESTOMAC);
  dans(t, estomac, () => {
    for (let i = 0; i < 7; i++) {
      tracer(t, g2 => { g2.moveTo(64 + i * 9, 76); g2.quadraticCurveTo(108, 130, 60 + i * 6, 192); }, 'rgba(150,70,58,.16)', 1.6);
    }
    volume(t, estomac, 'rgba(100,35,30,.5)', 10, 12);
    brillance(t, 98, 98, 14, 8, 0.3, 0.42);
  });
  tracer(t, estomac, 'rgba(100,35,30,.5)', 1.4);

  remplir(t, ell(-56, 166, 10, 15, -0.3), '#6f9a4c');           // vésicule biliaire
  brillance(t, -59, 172, 3, 4, 0, 0.35);
  const foie = g2 => {
    g2.moveTo(-146, 84);
    g2.bezierCurveTo(-130, 70, -90, 66, -50, 68);
    g2.bezierCurveTo(-10, 70, 30, 72, 62, 80);       // lobe gauche, effilé, sur l'estomac
    g2.bezierCurveTo(70, 84, 66, 94, 54, 100);
    g2.bezierCurveTo(20, 118, -20, 140, -60, 158);   // bord inférieur
    g2.bezierCurveTo(-90, 174, -120, 182, -138, 174);
    g2.bezierCurveTo(-150, 158, -152, 120, -146, 84);
    g2.closePath();
  };
  flou(t, 10, 'rgba(0,0,0,.55)', decale(foie, 3, 7));
  remplir(t, foie, FOIE);
  dans(t, foie, () => {
    const r = g.createRadialGradient(-90, 92, 4, -80, 110, 90);
    r.addColorStop(0, 'rgba(190,90,70,.4)'); r.addColorStop(1, 'rgba(190,90,70,0)');
    g.fillStyle = r; g.fillRect(-150, 60, 230, 130);
    tracer(t, g2 => { g2.moveTo(-8, 68); g2.quadraticCurveTo(-14, 100, -18, 132); }, 'rgba(240,210,190,.45)', 2);  // ligament
    volume(t, foie, 'rgba(30,5,3,.6)', 12, 14);
    brillance(t, -92, 90, 28, 8, -0.15, 0.45);
  });
  tracer(t, foie, 'rgba(30,5,3,.6)', 1.4);
  if (!entier) effacerBas(t, 300, 440);
  return t;
}

function peindreTrachee(F) {
  const t = toile(-70, -236, 70, -50, F), g = t.g;
  // artères carotides : elles montent vers la tête, de part et d'autre
  for (const s of [-1, 1]) {
    tube(t, g2 => { g2.moveTo(s * 19, -232); g2.bezierCurveTo(s * 19, -200, s * 18, -172, s * 17, -144); }, ARTERE, 6.5);
  }
  // bronches souches, avec leurs anneaux de cartilage
  for (const s of [-1, 1]) {
    const b = BRONCHE(s), tr = courbe(b);
    tracer(t, tr, 'rgba(70,25,25,.55)', 15);
    tracer(t, tr, TRACHEE, 12.5);
    for (let u = 0.2; u < 0.9; u += 0.12) {
      const p = bez(b, u), q = bez(b, u + 0.01);
      g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]));
      remplir(t, g2 => rectRond(g2, -1.5, -6, 3, 12, 1.5), 'rgba(240,228,210,.45)');
      g.restore();
    }
    tracer(t, decale(tr, 0, 3.5), 'rgba(90,40,35,.3)', 4);
    tracer(t, decale(tr, -1, -3.5), 'rgba(255,240,230,.35)', 2.6);
  }
  // les bronches s'enfoncent dans le poumon : leur bout s'estompe
  g.save(); g.globalCompositeOperation = 'destination-out';
  for (const s of [-1, 1]) {
    const [x, y] = BRONCHE(s)[3];
    const r = g.createRadialGradient(x, y, 1, x, y, 15);
    r.addColorStop(0, 'rgba(0,0,0,.9)'); r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(x - 16, y - 16, 32, 32);
  }
  g.restore();
  // la trachée : un tube tenu ouvert par des anneaux de cartilage
  const TUBE = g2 => rectRond(g2, -11, -188, 22, 88, 6);
  remplir(t, TUBE, TRACHEE);
  dans(t, TUBE, () => {
    for (let y = -184; y < -104; y += 7.5) {
      tracer(t, g2 => { g2.moveTo(-12, y + 0.8); g2.quadraticCurveTo(0, y + 4, 12, y + 0.8); }, 'rgba(120,70,60,.35)', 5.4);
      tracer(t, g2 => { g2.moveTo(-12, y); g2.quadraticCurveTo(0, y + 3.2, 12, y); }, ANNEAU, 4.2);
    }
    const lg = g.createLinearGradient(-11, 0, 11, 0);           // un cylindre : bords dans l'ombre
    lg.addColorStop(0, 'rgba(60,20,15,.5)'); lg.addColorStop(0.28, 'rgba(255,245,235,.2)');
    lg.addColorStop(0.6, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(60,20,15,.55)');
    g.fillStyle = lg; g.fillRect(-12, -192, 24, 94);
  });
  tracer(t, TUBE, 'rgba(70,25,25,.5)', 1.2);
  // glande thyroïde : deux lobes reliés par un isthme, posée sur la trachée
  const thyroide = g2 => {
    g2.moveTo(-6, -176);
    g2.bezierCurveTo(-10, -194, -25, -195, -25, -177);
    g2.bezierCurveTo(-25, -163, -18, -155, -10, -157);
    g2.bezierCurveTo(-8, -165, 8, -165, 10, -157);
    g2.bezierCurveTo(18, -155, 25, -163, 25, -177);
    g2.bezierCurveTo(25, -195, 10, -194, 6, -176);
    g2.closePath();
  };
  flou(t, 4, 'rgba(0,0,0,.5)', decale(thyroide, 1, 3));
  remplir(t, thyroide, '#93402f');
  dans(t, thyroide, () => {
    volume(t, thyroide, 'rgba(50,10,5,.55)', 5, 6);
    brillance(t, -16, -182, 4, 6, 0.2, 0.4);
    brillance(t, 16, -182, 3, 5, -0.2, 0.25);
  });
  // larynx : le cartilage en bouclier (« pomme d'Adam »), puis l'anneau du cricoïde
  remplir(t, g2 => rectRond(g2, -13, -194, 26, 8, 3.5), '#e6d6bd');
  tracer(t, g2 => rectRond(g2, -13, -194, 26, 8, 3.5), 'rgba(100,70,50,.5)', 1);
  const larynx = g2 => {
    g2.moveTo(-21, -226); g2.lineTo(-7, -224); g2.lineTo(0, -215); g2.lineTo(7, -224); g2.lineTo(21, -226);
    g2.bezierCurveTo(21, -206, 14, -197, 0, -194);
    g2.bezierCurveTo(-14, -197, -21, -206, -21, -226); g2.closePath();
  };
  flou(t, 5, 'rgba(0,0,0,.5)', decale(larynx, 2, 4));
  remplir(t, larynx, '#ebddc4');
  volume(t, larynx, 'rgba(100,70,50,.5)', 5, 6);
  tracer(t, g2 => { g2.moveTo(0, -215); g2.lineTo(0, -196); }, 'rgba(120,90,60,.35)', 1.2);
  brillance(t, -9, -211, 4, 7, 0, 0.5);
  return t;
}

/* Une ligne brisée avec, en chaque point, la direction « vers le bas » de la
   côte (vers l'extérieur là où elle descend raide). */
function ligneCote(r, s) {
  const os = miroir(r.os, s), cart = miroir(r.cartilage, s);
  const pts = [], ls = [];
  for (let i = 0; i <= 18; i++) { const u = i / 18; pts.push(bez(os, u)); ls.push(r.l * (0.72 + 0.4 * u * u)); }
  for (let i = 1; i <= 12; i++) { const u = i / 12; pts.push(bez(cart, u)); ls.push(r.l * (1.08 - 0.32 * u)); }
  const bas = pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const lg = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [s * (b[1] - a[1]) / lg, -s * (b[0] - a[0]) / lg];
  });
  return { pts, ls, bas, nOs: 18 };
}
/* Contour d'une portion [i0, i1] de la côte. */
function contourCote(c, i0, i1) {
  return g => {
    for (let i = i0; i <= i1; i++) {
      const w = c.ls[i] / 2, [x, y] = c.pts[i], [bx, by] = c.bas[i];
      i === i0 ? g.moveTo(x - bx * w, y - by * w) : g.lineTo(x - bx * w, y - by * w);
    }
    for (let i = i1; i >= i0; i--) {
      const w = c.ls[i] / 2, [x, y] = c.pts[i], [bx, by] = c.bas[i];
      g.lineTo(x + bx * w, y + by * w);
    }
    g.closePath();
  };
}
/* Une ligne parallèle à la côte, décalée vers le bas (k > 0) ou le haut (k < 0). */
function filCote(c, i0, i1, k) {
  return g => {
    for (let i = i0; i <= i1; i++) {
      const w = c.ls[i] / 2 * k, [x, y] = c.pts[i], [bx, by] = c.bas[i];
      i === i0 ? g.moveTo(x + bx * w, y + by * w) : g.lineTo(x + bx * w, y + by * w);
    }
  };
}

/* Le muscle intercostal, entre une côte et la suivante, sur le côté :
   il relie les côtes à la paroi et s'efface vers l'avant. */
function peindreIntercostal(t, r, suivante, s) {
  const a = miroir(r.os, s), b = miroir(suivante.os, s);
  const zone = g => {
    g.moveTo(...a[0]); g.bezierCurveTo(...a[1], ...a[2], ...a[3]);
    g.lineTo(...b[3]); g.bezierCurveTo(...b[2], ...b[1], ...b[0]); g.closePath();
  };
  const g = t.g;
  dans(t, zone, () => {
    g.fillStyle = MUSCLE; g.fillRect(-170, -170, 340, 300);
    for (let i = 0; i < 26; i++) {                               // fibres obliques
      const x = s * alea(90, 165), y = alea(a[0][1] - 10, b[3][1] + 10);
      tracer(t, g2 => { g2.moveTo(x, y); g2.lineTo(x - s * 9, y + 12); }, 'rgba(60,10,8,.35)', 1.2);
    }
    flou(t, 6, 'rgba(40,5,5,.55)', zone, 6);
    // il s'efface vers l'avant : on ne le voit qu'au bord de l'ouverture
    g.save(); g.globalCompositeOperation = 'destination-out';
    const lg = g.createLinearGradient(s * 146, 0, s * 84, 0);
    lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = lg; g.fillRect(-170, -170, 340, 300);
    g.restore();
  });
}

/* Une côte : une seule lame, ivoire pour l'os, qui devient cartilage
   blanc bleuté (un peu translucide) sans cassure. */
function peindreCote(t, r, s) {
  const g = t.g, c = ligneCote(r, s), n = c.pts.length - 1, j = c.nOs;
  const toute = contourCote(c, 0, n);
  flou(t, 5, 'rgba(45,5,15,.42)', decale(toute, 0, 5));           // ombre portée sur les poumons
  remplir(t, toute, OS);
  // le cartilage : teinte et transparence qui s'installent en douceur après la jonction
  const [jx, jy] = c.pts[j], [ax, ay] = c.pts[j - 2], [bx, by] = c.pts[j + 2];
  const degrade = (couleur) => {
    const lg = g.createLinearGradient(ax, ay, bx, by);
    lg.addColorStop(0, couleur.replace(/[\d.]+\)$/, '0)')); lg.addColorStop(1, couleur);
    return lg;
  };
  const cart = contourCote(c, j - 2, n);
  g.save(); g.globalCompositeOperation = 'destination-out';
  remplir(t, cart, degrade('rgba(0,0,0,.16)')); g.restore();
  g.save(); g.globalCompositeOperation = 'source-atop';
  remplir(t, cart, degrade('rgba(214,228,232,.92)')); g.restore();
  dans(t, toute, () => {
    // modelé : dessous dans l'ombre (le sillon de la côte), dessus éclairé
    tracer(t, filCote(c, 0, j, 0.62), 'rgba(140,108,70,.45)', r.l * 0.36);
    tracer(t, filCote(c, j, n, 0.6), 'rgba(110,135,150,.3)', r.l * 0.32);
    tracer(t, filCote(c, 0, j, 0.8), 'rgba(100,75,50,.4)', 0.9);
    tracer(t, filCote(c, 0, n, -0.42), 'rgba(255,253,246,.55)', r.l * 0.16);
    for (let i = 0; i < 14; i++) {                                 // grain de l'os
      const k = Math.floor(alea(1, j - 1)), [x, y] = c.pts[k];
      remplir(t, ell(x + alea(-2, 2), y + alea(-2, 2), alea(0.5, 1.3), alea(0.4, 0.8)), 'rgba(150,120,85,.16)');
    }
    // la jonction os-cartilage : un léger bourrelet
    const w = c.ls[j] / 2, [nx, ny] = c.bas[j];
    tracer(t, g2 => { g2.moveTo(jx - nx * w, jy - ny * w); g2.lineTo(jx + nx * w, jy + ny * w); }, 'rgba(150,130,100,.35)', 1.4);
  });
  tracer(t, toute, 'rgba(112,94,70,.55)', 0.9);
}
function peindreGroupeCotes(F, k, s) {
  const indices = GROUPES_COTES[k];
  const dernier = indices[indices.length - 1], suivante = COTES[dernier + 1];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const r of [...indices.map(i => COTES[i]), ...(suivante ? [{ os: suivante.os, cartilage: [] }] : [])]) {
    for (const [x, y] of [...r.os, ...r.cartilage]) {
      x0 = Math.min(x0, s * x); x1 = Math.max(x1, s * x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
  }
  const t = toile(x0 - 22, y0 - 16, x1 + 22, y1 + 22, F);
  // le bout de la côte disparaît sous le bord de l'ouverture (jamais à côté du corps)
  dans(t, OUVERTURE, () => {
    for (const i of indices) if (COTES[i + 1]) peindreIntercostal(t, COTES[i], COTES[i + 1], s);
    for (const i of [...indices].reverse()) peindreCote(t, COTES[i], s);   // le haut recouvre les soudures
  });
  return t;
}

function peindreSternum(F) {
  const t = toile(-32, -162, 32, 30, F), g = t.g;
  flou(t, 6, 'rgba(40,5,10,.5)', decale(STERNUM, 0, 5));
  remplir(t, STERNUM, OS);
  dans(t, STERNUM, () => {
    const lg = g.createLinearGradient(-26, 0, 26, 0);              // un os bombé : bords dans l'ombre
    lg.addColorStop(0, 'rgba(150,118,80,.55)'); lg.addColorStop(0.34, 'rgba(255,252,244,.4)');
    lg.addColorStop(0.62, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(120,92,62,.55)');
    g.fillStyle = lg; g.fillRect(-30, -160, 60, 190);
    // l'appendice xiphoïde est encore du cartilage
    const xi = g.createLinearGradient(0, -8, 0, 2);
    xi.addColorStop(0, 'rgba(214,228,232,0)'); xi.addColorStop(1, 'rgba(214,228,232,.92)');
    g.fillStyle = xi; g.fillRect(-30, -8, 60, 40);
    // l'angle sternal (manubrium / corps) et les lignes de soudure du corps
    tracer(t, g2 => { g2.moveTo(-15, -112); g2.quadraticCurveTo(0, -109, 15, -112); }, 'rgba(120,92,62,.55)', 1.6);
    tracer(t, g2 => { g2.moveTo(-15, -110); g2.quadraticCurveTo(0, -107, 15, -110); }, 'rgba(255,250,240,.5)', 1);
    for (const y of [-88, -64, -40]) {
      tracer(t, g2 => { g2.moveTo(-14, y); g2.quadraticCurveTo(0, y + 2, 14, y); }, 'rgba(140,110,75,.25)', 1);
    }
    for (let i = 0; i < 40; i++) {
      remplir(t, ell(alea(-14, 14), alea(-150, -6), alea(0.5, 1.4), alea(0.4, 1)), 'rgba(150,120,85,.14)');
    }
    volume(t, STERNUM, 'rgba(110,85,55,.45)', 4, 5);
    brillance(t, -5, -134, 4, 8, 0, 0.35);
    brillance(t, -4, -70, 3, 18, 0, 0.3);
  });
  tracer(t, STERNUM, 'rgba(112,94,70,.6)', 1);
  return t;
}

function peindrePeau(F, entier) {
  const t = toile(-250, -250, 250, 470, F), g = t.g;
  // 1. la silhouette : buste et bras d'une seule couleur, sans raccord visible
  remplir(t, BUSTE, PEAU_M);
  for (const s of [-1, 1]) remplir(t, BRAS(s), PEAU_M);
  // 2. lumière et volume d'ensemble, posés sur la silhouette seulement
  surLaToile(t, () => {
    const lg = g.createLinearGradient(-250, 0, 250, 0);
    lg.addColorStop(0, LUMIERE(0.24)); lg.addColorStop(0.45, 'rgba(0,0,0,0)'); lg.addColorStop(1, OMBRE(0.5));
    g.fillStyle = lg; g.fillRect(-250, -250, 500, 720);
    flou(t, 14, OMBRE(0.75), ell(0, -230, 64, 22));                    // ombre du menton
    flou(t, 24, LUMIERE(0.42), ell(-108, -162, 44, 11, 0.12));          // dessus des épaules
    flou(t, 24, LUMIERE(0.18), ell(108, -162, 44, 11, -0.12));
    for (const s of [-1, 1]) {
      flou(t, 16, OMBRE(0.5), BORD_EXT(s), 14);
      flou(t, 10, OMBRE(0.6), BORD_INT(s), 10);                       // le bras assombrit le flanc
      flou(t, 10, OMBRE(0.45), FLANC(s), 10);
    }
  });
  // 3. le modelé des bras : épaule ronde, biceps, pli du coude, avant-bras
  for (const s of [-1, 1]) {
    const clair = s < 0 ? 1 : 0.5;
    dans(t, BRAS(s), () => {
      flou(t, 18, LUMIERE(0.5 * clair), ell(s * 202, -100, 14, 30, -s * 0.2));
      flou(t, 6, OMBRE(0.22), g2 => { g2.moveTo(s * 172, -44); g2.bezierCurveTo(s * 188, -16, s * 212, 14, s * 231, 46); }, 3);
      flou(t, 18, LUMIERE(0.38 * clair), ell(s * 204, 92, 12, 48));
      flou(t, 5, OMBRE(0.4), g2 => { g2.moveTo(s * 184, 182); g2.quadraticCurveTo(s * 200, 192, s * 218, 184); }, 2.5);
      flou(t, 18, LUMIERE(0.3 * clair), ell(s * 216, 262, 11, 54));
      brillance(t, s * 204, -118, 10, 5, s * 0.4, 0.4 * clair);
      tracer(t, BORD_INT(s), OMBRE(0.45), 2);                         // le bras contre la poitrine
    });
  }
  // 4. la paroi avant est retirée : on voit l'épaisseur coupée
  g.save(); g.globalCompositeOperation = 'destination-out';
  remplir(t, OUVERTURE, '#000');
  g.restore();
  dans(t, OUVERTURE, () => {
    flou(t, 16, 'rgba(0,0,0,.55)', OUVERTURE, 36);                    // ombre du bord sur les organes
    tracer(t, OUVERTURE, MUSCLE, 21);                                 // muscle…
    g.beginPath(); OUVERTURE(g);                                      // … et ses fibres
    g.setLineDash([1.2, 2.6]); g.lineCap = 'butt'; g.lineWidth = 21;
    g.strokeStyle = 'rgba(60,10,8,.35)'; g.stroke(); g.setLineDash([]);
    tracer(t, OUVERTURE, GRAISSE, 7.5);                               // graisse sous la peau
    tracer(t, OUVERTURE, '#4a2a1a', 2.5);                             // peau
  });
  tracer(t, OUVERTURE, 'rgba(255,220,190,.35)', 1.5);                 // arête de la coupe
  // clavicules : elles bordent le haut de l'ouverture et filent sous la peau
  for (const s of [-1, 1]) {
    const b = miroir([[22, -148], [52, -136], [94, -150], [132, -140]], s);
    const cl = bande(b, 12, 8, { rondDebut: true });                 // tête arrondie, contre le sternum
    dans(t, OUVERTURE, () => {
      flou(t, 4, 'rgba(0,0,0,.5)', decale(cl, 0, 4));
      remplir(t, cl, OS);
      dans(t, cl, () => {
        tracer(t, decale(courbe(b), 0, 4), 'rgba(150,118,78,.45)', 4.4);
        tracer(t, decale(courbe(b), 0, -2.6), 'rgba(255,252,244,.55)', 2);
      });
      tracer(t, cl, 'rgba(125,102,70,.65)', 1);
    });
  }
  // 5. liserés de lumière du décor, sur la silhouette (bras compris)
  lisere(t, g2 => { BORD_EXT(-1)(g2); FLANC(-1)(g2); }, CYAN(0.5), -1, 10, 8);
  lisere(t, g2 => { BORD_EXT(1)(g2); FLANC(1)(g2); }, VIOLET(0.4), 1, 10, 8);
  if (!entier) effacerBas(t, 300, 440);
  return t;
}

/* Toutes les pièces de la maquette, à la finesse F (pixels par unité).
   entier : le tronc jusqu'aux hanches, sans fondu (la maquette posée sur son socle). */
function peindreMaquette(F, { entier = false } = {}) {
  semer(11);
  return {
    fond: peindreFond(F, entier),
    abdomen: peindreAbdomen(F, entier),
    diaphragme: peindreDiaphragme(F),
    coeur: peindreCoeur(F),
    poumonG: peindrePoumon(F, -1),
    poumonD: peindrePoumon(F, 1),
    trachee: peindreTrachee(F),
    cotes: GROUPES_COTES.map((_, k) => ({ [-1]: peindreGroupeCotes(F, k, -1), 1: peindreGroupeCotes(F, k, 1) })),
    sternum: peindreSternum(F),
    peau: peindrePeau(F, entier),
    tete: peindreTete(F, { chauve: true }),
  };
}


return { peindreMaquette, peindreTete, GROUPES_COTES, pivotCotes, surCote, BRONCHE, OUVERTURE, COTES, formePoumon };
})();
