/* ============================================================================
   KONDO LABO — la boîte à outils de peinture (bloc commun des simulations « jeu »)

   Tout ce qui se voit dans une scène est PEINT au démarrage sur des canvas 2D :
   formes en courbes de Bézier, dégradés, ombres douces, reflets colorés du décor.
   Le fichier ne contient aucune image ; une scène ne coûte pas plus cher à
   afficher qu'une image, et reste nette à toutes les tailles puisqu'on la
   repeint à la finesse de l'écran.

   Une « toile » t = { c, g, F, x0, y0 } : un canvas dont le repère est celui de
   la scène (unités de conception), F pixels par unité.
   ========================================================================== */

/* ---- Palette ------------------------------------------------------------ */
const PEAU = '#6e4029';
const OMBRE = a => `rgba(32,13,5,${a})`;
const LUMIERE = a => `rgba(214,148,104,${a})`;
const CYAN = a => `rgba(94,240,255,${a})`;
const VIOLET = a => `rgba(165,120,255,${a})`;

/* ---- Hasard reproductible : le dessin est identique à chaque peinture ----- */
let graine = 1;
function semer(n) { graine = n; }
function alea(a, b) {
  graine = (graine + 0x6D2B79F5) | 0;
  let t = Math.imul(graine ^ (graine >>> 15), 1 | graine);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return a + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (b - a);
}

/* ---- Outils de peinture -------------------------------------------------- */

function toile(x0, y0, x1, y1, F) {
  const c = document.createElement('canvas');
  c.width = Math.ceil((x1 - x0) * F);
  c.height = Math.ceil((y1 - y0) * F);
  const g = c.getContext('2d');
  g.setTransform(F, 0, 0, F, -x0 * F, -y0 * F);
  return { c, g, F, x0, y0 };
}

const ell = (x, y, rx, ry, rot = 0) => g => g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);

function remplir(t, trace, style) {
  t.g.beginPath(); trace(t.g); t.g.fillStyle = style; t.g.fill();
}
function tracer(t, trace, style, largeur) {
  const g = t.g;
  g.beginPath(); trace(g);
  g.strokeStyle = style; g.lineWidth = largeur; g.lineCap = 'round'; g.lineJoin = 'round';
  g.stroke();
}
function dans(t, trace, peindre) {
  t.g.save(); t.g.beginPath(); trace(t.g); t.g.clip(); peindre(); t.g.restore();
}

/* Tache floue : on dessine la forme très loin hors du canvas et on ne garde que
   son ombre portée, ramenée à la bonne place. Marche dans tous les navigateurs
   (contrairement à ctx.filter, absent des vieux Safari). */
function flou(t, rayon, couleur, trace, epaisseur = 0) {
  const g = t.g;
  g.save();
  g.shadowColor = couleur;
  g.shadowBlur = rayon * t.F;
  g.shadowOffsetX = 40000;              // en pixels écran : indépendant de l'échelle
  g.translate(-40000 / t.F, 0);
  g.beginPath(); trace(g);
  if (epaisseur) {
    g.lineWidth = epaisseur; g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = '#000'; g.stroke();
  } else { g.fillStyle = '#000'; g.fill(); }
  g.restore();
}

/* Contour symétrique : on décrit la moitié droite (du haut vers le bas, en
   courbes de Bézier), la moitié gauche est obtenue en miroir. */
function symetrique(depart, segments) {
  return g => {
    g.moveTo(depart[0], depart[1]);
    for (const s of segments) g.bezierCurveTo(...s);
    for (let i = segments.length - 1; i >= 0; i--) {
      const s = segments[i];
      const avant = i > 0 ? segments[i - 1].slice(4, 6) : depart;
      g.bezierCurveTo(-s[2], s[3], -s[0], s[1], -avant[0], avant[1]);
    }
    g.closePath();
  };
}

/* Reflet coloré du décor, à l'intérieur d'une forme, d'un seul côté. */
function reflet(t, forme, couleur, cote, rayon = 9, largeur = 8, contour = forme) {
  // Le liseré est peint à part, puis s'estompe progressivement vers le centre :
  // pas de coupure nette (une découpe franche laissait une ligne verticale).
  const W = t.c.width / t.F, H = t.c.height / t.F;
  const tmp = toile(t.x0, t.y0, t.x0 + W, t.y0 + H, t.F);
  flou(tmp, rayon, couleur, contour, largeur);
  const g2 = tmp.g;
  g2.save();
  g2.globalCompositeOperation = 'destination-in';
  const bord = cote < 0 ? t.x0 : t.x0 + W;
  const lg = g2.createLinearGradient(bord, 0, 0, 0);
  lg.addColorStop(0, 'rgba(0,0,0,1)'); lg.addColorStop(0.5, 'rgba(0,0,0,.9)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
  g2.fillStyle = lg; g2.fillRect(t.x0, t.y0, W, H);
  g2.restore();
  const g = t.g;
  g.save();
  g.beginPath(); forme(g); g.clip();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(tmp.c, 0, 0);
  g.restore();
}

function bezier(p0, p1, p2, p3, u) {
  const v = 1 - u;
  return [
    v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0],
    v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1],
  ];
}

/* ---- Petits outils ------------------------------------------------------- */

/* Brillance de plastique : un halo doux et un point vif. */
function brillance(t, x, y, rx, ry, rot = 0, force = 0.5) {
  flou(t, Math.max(rx, ry) * 0.8, `rgba(255,255,255,${force})`, ell(x, y, rx, ry, rot));
  flou(t, 2, `rgba(255,255,255,${Math.min(0.9, force + 0.3)})`, ell(x, y, rx * 0.25, ry * 0.25, rot));
}
/* Volume : bords assombris à l'intérieur d'une forme. */
function volume(t, forme, couleur, rayon = 12, largeur = 14) {
  dans(t, forme, () => flou(t, rayon, couleur, forme, largeur));
}
/* Le même tracé, déplacé (ombres portées, reflets). */
const decale = (trace, dx, dy) => g => { g.save(); g.translate(dx, dy); trace(g); g.restore(); };
/* Peindre seulement sur ce qui est déjà peint (rien ne déborde de la silhouette). */
function surLaToile(t, peindre) {
  t.g.save(); t.g.globalCompositeOperation = 'source-atop'; peindre(); t.g.restore();
}
/* Un tube vu de face : bord sombre, corps, reflet (vaisseaux, intestin…). */
function tube(t, trace, couleur, largeur, ombre = 0) {
  if (ombre) flou(t, ombre, 'rgba(0,0,0,.45)', decale(trace, 2, ombre * 0.7), largeur);
  tracer(t, trace, 'rgba(25,5,10,.45)', largeur + 2.4);
  tracer(t, trace, couleur, largeur);
  tracer(t, decale(trace, -largeur * 0.16, -largeur * 0.16), 'rgba(255,255,255,.28)', largeur * 0.26);
}
/* Le bas de la maquette s'efface (elle continue sous l'interface). */
function effacerBas(t, y0, y1) {
  const g = t.g;
  g.save();
  g.globalCompositeOperation = 'destination-out';
  const d = g.createLinearGradient(0, y0, 0, y1);
  d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = d; g.fillRect(-400, y0, 800, y1 - y0 + 200);
  g.restore();
}
/* Estompe les bords d'une toile : un plan de travail ou une nappe se perd dans
   la pénombre au lieu de s'arrêter net au milieu de l'écran. Chaque marge dit,
   en unités de scène, sur quelle largeur le bord passe du visible au néant. */
function estomper(t, { gauche = 0, droite = 0, haut = 0, bas = 0 } = {}) {
  const g = t.g, x0 = t.x0, y0 = t.y0, x1 = x0 + t.c.width / t.F, y1 = y0 + t.c.height / t.F;
  g.save();
  g.globalCompositeOperation = 'destination-in';
  if (gauche || droite) {
    const d = g.createLinearGradient(x0, 0, x1, 0), l = x1 - x0;
    d.addColorStop(0, gauche ? 'rgba(0,0,0,0)' : '#000');
    if (gauche) d.addColorStop(Math.min(.5, gauche / l), '#000');
    if (droite) d.addColorStop(Math.max(.5, 1 - droite / l), '#000');
    d.addColorStop(1, droite ? 'rgba(0,0,0,0)' : '#000');
    g.fillStyle = d; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  if (haut || bas) {
    const d = g.createLinearGradient(0, y0, 0, y1), h = y1 - y0;
    d.addColorStop(0, haut ? 'rgba(0,0,0,0)' : '#000');
    if (haut) d.addColorStop(Math.min(.5, haut / h), '#000');
    if (bas) d.addColorStop(Math.max(.5, 1 - bas / h), '#000');
    d.addColorStop(1, bas ? 'rgba(0,0,0,0)' : '#000');
    g.fillStyle = d; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  g.restore();
}
/* Liseré de lumière colorée du décor, le long d'une ligne de contour, d'un
   seul côté, posé uniquement sur ce qui est déjà peint : aucune bavure. */
function lisere(t, contour, couleur, cote, rayon = 10, largeur = 8) {
  const W = t.c.width / t.F, H = t.c.height / t.F;
  const tmp = toile(t.x0, t.y0, t.x0 + W, t.y0 + H, t.F);
  flou(tmp, rayon, couleur, contour, largeur);
  const g2 = tmp.g;
  g2.save();
  g2.globalCompositeOperation = 'destination-in';
  const lg = g2.createLinearGradient(cote < 0 ? t.x0 : t.x0 + W, 0, 0, 0);
  lg.addColorStop(0, 'rgba(0,0,0,1)'); lg.addColorStop(0.55, 'rgba(0,0,0,.85)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
  g2.fillStyle = lg; g2.fillRect(t.x0, t.y0, W, H);
  g2.restore();
  const g = t.g;
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(tmp.c, 0, 0);
  g.restore();
}
/* Point d'une courbe de Bézier cubique [p0, p1, p2, p3]. */
function bez(b, u) {
  const v = 1 - u, a = v * v * v, c = 3 * v * v * u, d = 3 * v * u * u, e = u * u * u;
  return [a * b[0][0] + c * b[1][0] + d * b[2][0] + e * b[3][0], a * b[0][1] + c * b[1][1] + d * b[2][1] + e * b[3][1]];
}
const courbe = b => g => { g.moveTo(...b[0]); g.bezierCurveTo(...b[1], ...b[2], ...b[3]); };
/* Une bande qui suit une courbe en s'élargissant de l0 à l1 (os plats, cartilages),
   avec un bout arrondi au début et/ou à la fin si demandé. */
function bande(b, l0, l1, { rondDebut = false, rondFin = false } = {}) {
  const n = 20, cote1 = [], cote2 = [];
  let tDebut, tFin;
  for (let i = 0; i <= n; i++) {
    const u = i / n, p = bez(b, u);
    const a = bez(b, Math.max(0, u - 0.01)), c = bez(b, Math.min(1, u + 0.01));
    let tx = c[0] - a[0], ty = c[1] - a[1];
    const lg = Math.hypot(tx, ty) || 1; tx /= lg; ty /= lg;
    const w = (l0 + (l1 - l0) * u) / 2;
    cote1.push([p[0] - ty * w, p[1] + tx * w]); cote2.push([p[0] + ty * w, p[1] - tx * w]);
    if (i === 0) tDebut = [tx, ty, w]; if (i === n) tFin = [tx, ty, w];
  }
  return g => {
    g.moveTo(...cote1[0]);
    for (let i = 1; i <= n; i++) g.lineTo(...cote1[i]);
    if (rondFin) {
      const [tx, ty, w] = tFin, p = b[3];
      g.quadraticCurveTo(cote1[n][0] + tx * w * 1.1, cote1[n][1] + ty * w * 1.1, p[0] + tx * w, p[1] + ty * w);
      g.quadraticCurveTo(cote2[n][0] + tx * w * 1.1, cote2[n][1] + ty * w * 1.1, ...cote2[n]);
    } else g.lineTo(...cote2[n]);
    for (let i = n - 1; i >= 0; i--) g.lineTo(...cote2[i]);
    if (rondDebut) {
      const [tx, ty, w] = tDebut, p = b[0];
      g.quadraticCurveTo(cote2[0][0] - tx * w * 1.1, cote2[0][1] - ty * w * 1.1, p[0] - tx * w, p[1] - ty * w);
      g.quadraticCurveTo(cote1[0][0] - tx * w * 1.1, cote1[0][1] - ty * w * 1.1, ...cote1[0]);
    }
    g.closePath();
  };
}
const miroir = (b, s) => b.map(p => [s * p[0], p[1]]);

/* ---- Recettes de modelé, communes aux scènes ------------------------------ */
// plusieurs ellipses en une seule silhouette (sans trait parasite entre elles)
const ellipses = (...L) => g => {
  for (const [x, y, rx, ry, r = 0] of L) { g.moveTo(x + rx * Math.cos(r), y + rx * Math.sin(r)); g.ellipse(x, y, rx, ry, r, 0, Math.PI * 2); }
};
function degrade(t, x0, y0, x1, y1, couleurs) {
  const d = t.g.createLinearGradient(x0, y0, x1, y1);
  couleurs.forEach((c, i) => d.addColorStop(i / (couleurs.length - 1), c));
  return d;
}
function rayonne(t, x, y, r, couleurs) {
  const d = t.g.createRadialGradient(x, y, 0, x, y, r);
  couleurs.forEach((c, i) => d.addColorStop(i / (couleurs.length - 1), c));
  return d;
}
/* Une lueur (ou une ombre) qui borde l'INTÉRIEUR d'une silhouette. On floute
   le négatif de la forme : une silhouette faite de plusieurs ellipses n'a ainsi
   aucune ligne intérieure, seulement son vrai bord. cote : d'un seul côté. */
function bordInterieur(t, forme, couleur, rayon, cote) {
  const W = t.c.width, H = t.c.height, M = t.g.getTransform();
  const neg = document.createElement('canvas'); neg.width = W; neg.height = H;
  const gn = neg.getContext('2d');
  gn.fillStyle = '#000'; gn.fillRect(0, 0, W, H);
  gn.globalCompositeOperation = 'destination-out';
  gn.setTransform(M); gn.beginPath(); forme(gn); gn.fill();
  const tmp = document.createElement('canvas'); tmp.width = W; tmp.height = H;
  const gt = tmp.getContext('2d');
  gt.shadowColor = couleur; gt.shadowBlur = rayon * t.F; gt.shadowOffsetX = W + 100;
  gt.drawImage(neg, -(W + 100), 0);
  gt.shadowColor = 'rgba(0,0,0,0)';
  gt.globalCompositeOperation = 'destination-in';
  gt.setTransform(M); gt.beginPath(); forme(gt); gt.fill();
  if (cote) {
    gt.setTransform(1, 0, 0, 1, 0, 0);
    const d = gt.createLinearGradient(cote < 0 ? 0 : W, 0, W / 2, 0);
    d.addColorStop(0, '#000'); d.addColorStop(1, 'rgba(0,0,0,0)');
    gt.fillStyle = d; gt.fillRect(0, 0, W, H);
  }
  t.g.save(); t.g.setTransform(1, 0, 0, 1, 0, 0); t.g.drawImage(tmp, 0, 0); t.g.restore();
}
/* Une forme « modelée » : contour, dégradé, ombre intérieure, lumière du décor.
   o = { fond, trait, te, ombre, ro, rim, rr, cote, portee:[dx, dy, rayon, opacité] } */
function modeler(t, forme, o) {
  if (o.portee) flou(t, o.portee[2], `rgba(0,0,0,${o.portee[3]})`, decale(forme, o.portee[0], o.portee[1]));
  // le contour est tracé AVANT le remplissage : seule sa moitié extérieure reste visible
  if (o.trait !== false) tracer(t, forme, o.trait || 'rgba(0,0,0,.4)', (o.te || 1.2) * 2);
  remplir(t, forme, o.fond);
  if (o.ombre !== false) bordInterieur(t, forme, o.ombre || 'rgba(0,0,0,.45)', (o.ro || 8) * 1.3);
  if (o.rim !== false) bordInterieur(t, forme, o.rim || CYAN(.5), o.rr || 7, o.cote || 1);
}
/* Une toile peinte une fois, gardée tant que la finesse ne change pas. */
const TOILES_PEINTES = new Map(), CLES_PEINTES = new Map();
function peinte(cle, boite, F, peindre) {
  if (!(F > 0)) return null;
  const k = cle + '@' + Math.round(F * 100);
  if (CLES_PEINTES.get(cle) !== k) { TOILES_PEINTES.delete(CLES_PEINTES.get(cle)); CLES_PEINTES.set(cle, k); }
  let t = TOILES_PEINTES.get(k);
  if (!t) {
    semer(cle.length * 7 + 3);
    t = toile(boite[0], boite[1], boite[2], boite[3], F);
    peindre(t);
    TOILES_PEINTES.set(k, t);
  }
  return t;
}
