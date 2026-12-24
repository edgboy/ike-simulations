/* ============================================================================
   KONDO LABO — le moteur des scènes « jeu » (bloc commun)

   Une scène est dessinée sur UN canvas qui couvre tout l'écran ; l'interface
   (mission, carnet, boutons) flotte par-dessus, en panneaux de verre. Le moteur
   mesure la place que ces panneaux laissent libre et y cadre la scène, comme une
   caméra : rien d'important ne passe jamais sous un panneau.

   Pourquoi un canvas 2D et pas une bibliothèque WebGL : la scène est faite de
   quelques dizaines d'images peintes au démarrage (voir peinture.js), de halos
   et de particules. Le canvas 2D le fait à 60 images/s sur un Android d'entrée
   de gamme, il marche aussi là où WebGL manque, et il ne pèse rien — une
   bibliothèque WebGL aurait coûté près de 600 Ko à chaque simulation.

   Une scène est un objet :
     cadre        [x0, y0, x1, y1] — ce qui doit rester visible (ou une fonction)
     ambiance     'nuit' | 'labo' | 'eau' | 'micro' | 'terre' | 'repas' (couleur du décor)
     peindre(F)   peint ses images à la finesse F (pixels par unité de la scène)
     maj(dt, t, dtJeu)  fait avancer ses animations
     dessiner(g, t)     dessine, dans le repère de la scène
     zones()      ce qu'on peut toucher : [{ id, x, y, r } ou { id, x, y, w, h },
                  nom, sur(), vise, vue, choisie] — posées en vrais boutons HTML,
                  donc atteignables au clavier et lues par les lecteurs d'écran
     appui(p), glisse(p), relache(p)   gestes libres sur la scène (facultatif)
     entrer(), sortir()  à l'arrivée et au départ de la scène (facultatif)
     zonesMobiles  vrai si les zones suivent une animation : reposées à chaque image

   Ce que le moteur fait seul, sans rien demander à la simulation :
   - Zones : une zone trop petite est grossie à 44 px pour le doigt, sans sortir
     de la place libre. Quand deux zones grossies se chevauchent, on mesure où
     tombe le doigt dans chacune, en proportion de sa forme réelle (0 au centre,
     1 au bord). Parmi celles dont la forme contient le doigt, une zone bien plus
     petite que les autres l'emporte ; entre zones de taille voisine (2,5 fois au
     plus), c'est celle où le doigt est le plus au cœur. Si aucune ne contient le
     doigt, c'est la plus proche, toujours en proportion. Le clavier et les clics
     par programme (visite guidée) visent toujours le bouton lui-même.
   - Rangée #liste-outils : la molette verticale la fait défiler de côté, une
     barre fine apparaît avec une souris, et des flèches ‹ › se montrent au bord
     tant qu'il reste des boutons cachés de ce côté (on peut les toucher).
     Jeu.montrerBouton(el) fait glisser la rangée jusqu'au bouton el s'il est
     caché ou coupé (sans effet s'il est déjà visible ou hors de la rangée).
   - Boucle : elle s'arrête quand l'onglet est caché ou qu'une fenêtre .voile
     visible couvre la scène (une image est dessinée avant l'arrêt), et repart
     seule quand la fenêtre se ferme ou que l'onglet revient.
   - Son : rien n'est créé tant que le son est coupé ; le contexte audio est
     suspendu quand on coupe le son ou que l'onglet est caché ; le souffle
     (son continu) se tait quand la page perd le focus ou que la boucle s'arrête.
   ========================================================================== */

const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hasard = (a, b) => a + Math.random() * (b - a);

/* ============================== Le son ==============================
   Entièrement synthétisé : aucun fichier audio. Coupé, il le reste d'une
   visite à l'autre (clé ike-son). */
const Son = {
  ctx: null, maitre: null, souffleGain: null, souffleFiltre: null,
  actif: (() => { try { return localStorage.getItem('ike-son') !== 'non'; } catch (e) { return true; } })(),

  flou: false,
  demarrer() {
    if (!this.actif || document.hidden) return;
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      const ctx = this.ctx = new AC();
      this.maitre = ctx.createGain();
      this.maitre.gain.value = 0.7;
      this.maitre.connect(ctx.destination);
      // un bruit blanc filtré, dont on règle le volume : souffle, bulles, vent
      const tampon = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = tampon.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const bruit = ctx.createBufferSource();
      bruit.buffer = tampon; bruit.loop = true;
      this.souffleFiltre = ctx.createBiquadFilter();
      this.souffleFiltre.type = 'bandpass'; this.souffleFiltre.Q.value = 0.8;
      this.souffleGain = ctx.createGain(); this.souffleGain.gain.value = 0;
      bruit.connect(this.souffleFiltre).connect(this.souffleGain).connect(this.maitre);
      bruit.start();
    } catch (e) { this.ctx = null; }
  },
  basculer() {
    this.actif = !this.actif;
    try { localStorage.setItem('ike-son', this.actif ? 'oui' : 'non'); } catch (e) {}
    if (this.actif) this.demarrer(); else this.couper();
    return this.actif;
  },
  // tait le souffle et met le contexte en veille : il ne consomme plus rien
  couper() {
    if (this.souffleGain) { this.souffleGain.gain.cancelScheduledValues(0); this.souffleGain.gain.value = 0; }
    if (this.ctx && this.ctx.state === 'running') this.ctx.suspend();
  },
  souffle(mode, debit, freq) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const vol = mode === 'ins' ? 0.22 * debit : mode === 'exp' ? 0.16 * debit : mode === 'eau' ? 0.1 * debit : 0;
    this.souffleGain.gain.setTargetAtTime(this.actif && !this.flou ? vol : 0, t, 0.08);
    this.souffleFiltre.frequency.setTargetAtTime(freq || (mode === 'ins' ? 1500 : mode === 'eau' ? 420 : 700), t, 0.15);
  },
  note(freq, duree = 0.18, type = 'triangle', vol = 0.25, retard = 0) {
    if (!this.ctx || !this.actif) return;
    const t = this.ctx.currentTime + retard;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g).connect(this.maitre);
    o.start(t); o.stop(t + duree + 0.05);
  },
  glisse(f0, f1, duree = 0.25, type = 'sine', vol = 0.18) {
    if (!this.ctx || !this.actif) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + duree);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g).connect(this.maitre);
    o.start(t); o.stop(t + duree + 0.05);
  },
  clic() { this.note(880, 0.07, 'sine', 0.1); },
  toucher() { this.note(660, 0.09, 'sine', 0.12); this.note(990, 0.12, 'sine', 0.08, 0.04); },
  bien(niveau = 1) {
    const base = niveau === 2 ? [660, 880, 1320] : niveau === 1 ? [587, 784] : [330];
    base.forEach((f, i) => this.note(f, 0.22, 'triangle', 0.2, i * 0.07));
  },
  etape() { [784, 1175].forEach((f, i) => this.note(f, 0.2, 'triangle', 0.16, i * 0.08)); },
  erreur() { this.note(220, 0.22, 'square', 0.06); this.note(196, 0.3, 'square', 0.05, 0.1); },
  bulle() { this.glisse(hasard(500, 900), hasard(1400, 2200), 0.08, 'sine', 0.06); },
  victoire() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => this.note(f, 0.45, 'triangle', 0.2, i * 0.09));
    [262, 392].forEach((f, i) => this.note(f, 0.9, 'sine', 0.15, 0.3 + i * 0.05));
  },
  etoile(i) { this.note(784 + i * 196, 0.25, 'triangle', 0.2); },
};
// Les navigateurs n'autorisent le son qu'après un geste de l'utilisateur.
addEventListener('pointerdown', () => Son.demarrer(), { capture: true, passive: true });
addEventListener('keydown', () => Son.demarrer(), { capture: true, passive: true });
// onglet caché, page quittée ou fenêtre qui perd le focus : plus de son continu
document.addEventListener('visibilitychange', () => { if (document.hidden) Son.couper(); else if (Son.ctx) Son.demarrer(); });
addEventListener('pagehide', () => Son.couper());
addEventListener('blur', () => { Son.flou = true; Son.souffle('rien', 0); });
addEventListener('focus', () => { Son.flou = false; });

/* ============================== Le moteur ============================== */
const Jeu = (() => {
  const J = {
    canvas: null, g: null, dpr: 1, W: 0, H: 0,
    libre: { x: 0, y: 0, w: 1, h: 1 },
    cam: { e: 1, x: 0, y: 0 }, camCible: { e: 1, x: 0, y: 0 },
    scene: null, t: 0, fps: 60, qualite: 2,
    params: new URLSearchParams(location.search),
  };
  let hud = () => [], calqueZones = null, cadreEl = null, fond = null, ambiance = null;
  let alphaScene = 1, dernier = 0, fpsT = 0, fpsN = 0, verifie = 0, prete = false, aRefaire = true, repeindre = false;
  let tourne = false, majRangee = () => {};
  const animations = [], popups = [], confettis = [], halos = [], poussiere = [];
  let flash = 0;

  /* ---- Interpolations : assez pour l'animation d'interface ---- */
  J.ease = {
    sortie: k => 1 - Math.pow(1 - k, 3),
    rebond: k => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
    douce: k => 0.5 - 0.5 * Math.cos(k * Math.PI),
    lin: k => k,
  };
  J.animer = (duree, maj, courbe = J.ease.sortie, fin) => {
    animations.push({ t: 0, duree, maj, courbe, fin });
  };
  /* Une panne dans une scène (animation, mise à jour, dessin) ne fige pas le jeu.
     L'erreur est relancée à part : elle reste visible dans la console et dans les
     bancs d'essai, et la boucle continue. */
  const signaler = e => setTimeout(() => { throw e; }, 0);
  function majAnimations(dt) {
    for (let i = animations.length - 1; i >= 0; i--) {
      const a = animations[i];
      a.t += dt;
      const k = Math.min(1, a.t / a.duree);
      try {
        a.maj(a.courbe(k));
        if (k >= 1) { animations.splice(i, 1); a.fin && a.fin(); }
      } catch (e) {
        // l'animation en panne est retirée : elle lèverait la même erreur à chaque image
        const j = animations.indexOf(a);
        if (j >= 0) animations.splice(j, 1);
        signaler(e);
      }
    }
  }

  /* ---- Pièces : un repère qu'on déplace, tourne et étire (comme un calque) ---- */
  J.piece = (px = 0, py = 0) => ({ px, py, x: px, y: py, sx: 1, sy: 1, rot: 0 });
  J.poser = (g, p) => {
    g.translate(p.x, p.y);
    if (p.rot) g.rotate(p.rot);
    if (p.sx !== 1 || p.sy !== 1) g.scale(p.sx, p.sy);
    g.translate(-p.px, -p.py);
  };
  // où se trouve, une fois la pièce bougée, un point dessiné sur elle
  J.dansPiece = (p, x, y) => {
    const dx = (x - p.px) * p.sx, dy = (y - p.py) * p.sy;
    const co = Math.cos(p.rot), si = Math.sin(p.rot);
    return { x: p.x + dx * co - dy * si, y: p.y + dx * si + dy * co };
  };
  // une toile peinte, posée à sa place dans la scène
  J.img = (g, t, alpha = 1) => {
    if (!t) return;
    if (alpha !== 1) { const a = g.globalAlpha; g.globalAlpha = a * alpha; g.drawImage(t.c, t.x0, t.y0, t.c.width / t.F, t.c.height / t.F); g.globalAlpha = a; }
    else g.drawImage(t.c, t.x0, t.y0, t.c.width / t.F, t.c.height / t.F);
  };

  /* ---- Halos et points lumineux, mis en cache par couleur ---- */
  const cache = new Map();
  const rgba = (c, a) => {
    if (c[0] === '#') {
      const n = parseInt(c.length === 4 ? c.slice(1).split('').map(x => x + x).join('') : c.slice(1), 16);
      return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
    }
    return c.replace(/rgba?\(([^,]+),([^,]+),([^,)]+)(,[^)]*)?\)/, `rgba($1,$2,$3,${a})`);
  };
  J.rgba = rgba;
  function rond(cle, taille, arrets) {
    if (cache.has(cle)) return cache.get(cle);
    const c = document.createElement('canvas');
    c.width = c.height = taille;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(taille / 2, taille / 2, 0, taille / 2, taille / 2, taille / 2);
    arrets.forEach(([p, col]) => r.addColorStop(p, col));
    g.fillStyle = r; g.fillRect(0, 0, taille, taille);
    cache.set(cle, c);
    return c;
  }
  J.lueur = coul => rond('l' + coul, 128, [[0, rgba(coul, 1)], [0.25, rgba(coul, 0.5)], [1, rgba(coul, 0)]]);
  J.point = coul => rond('p' + coul, 48, [[0, rgba(coul, 1)], [0.3, rgba(coul, 1)], [0.45, rgba(coul, 0.55)], [1, rgba(coul, 0)]]);
  // un sprite centré ; additif = il s'ajoute à la lumière (halos)
  J.sprite = (g, img, x, y, taille, alpha = 1, additif = false, sy = 1) => {
    if (alpha <= 0.003) return;
    const a = g.globalAlpha, op = g.globalCompositeOperation;
    g.globalAlpha = a * alpha;
    if (additif) g.globalCompositeOperation = 'lighter';
    g.drawImage(img, x - taille / 2, y - taille * sy / 2, taille, taille * sy);
    g.globalAlpha = a; g.globalCompositeOperation = op;
  };

  /* ---- Étiquettes : une pastille reliée par un trait au point montré ---- */
  const largeurs = new Map();
  J.police = (taille, graisse = 800) => `${graisse} ${taille}px "Baloo 2", "Segoe UI", system-ui, sans-serif`;
  J.mesurer = (g, texte, police) => {
    const cle = police + '|' + texte;
    if (!largeurs.has(cle)) { g.save(); g.font = police; largeurs.set(cle, g.measureText(texte).width); g.restore(); }
    return largeurs.get(cle);
  };
  // e = { texte, x, y (pastille), cx, cy (point montré), cote: -1 pastille à gauche du point / 1 à droite, alpha, couleur }
  J.etiquette = (g, e, taille = 23) => {
    const police = J.police(taille), w = J.mesurer(g, e.texte, police);
    const m = taille * 0.56, h = taille * 1.56;
    const gauche = e.cote < 0;
    const bx = gauche ? e.x - w - m : e.x - m;
    const accent = e.couleur || '#5ef0ff';
    g.save();
    g.globalAlpha *= e.alpha == null ? 1 : e.alpha;
    if (e.cx != null) {
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = taille * 0.11;
      g.beginPath(); g.moveTo(gauche ? e.x + m : e.x - m, e.y); g.lineTo(e.cx, e.cy); g.stroke();
      g.fillStyle = 'rgba(6,21,41,.55)'; g.beginPath(); g.arc(e.cx, e.cy, taille * 0.28, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(e.cx, e.cy, taille * 0.18, 0, 7); g.fill();
    }
    g.fillStyle = 'rgba(11,28,61,.86)'; g.strokeStyle = rgba(accent, 0.7); g.lineWidth = taille * 0.09;
    g.beginPath();
    if (g.roundRect) g.roundRect(bx, e.y - h / 2, w + 2 * m, h, h / 2); else g.rect(bx, e.y - h / 2, w + 2 * m, h);
    g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.font = police; g.textBaseline = 'middle'; g.textAlign = 'left';
    g.fillText(e.texte, bx + m, e.y + taille * 0.06);
    g.restore();
    return w + 2 * m;
  };
  // une flèche lumineuse (sens d'un mouvement), pointant vers le haut à rot = 0
  J.fleche = (g, x, y, rot, alpha, taille = 1, couleur = '#5ef0ff') => {
    if (alpha <= 0.01) return;
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(taille, taille);
    g.globalAlpha *= alpha;
    J.sprite(g, J.lueur(couleur), 0, 0, 90, 0.6, true);
    g.strokeStyle = '#fff'; g.lineWidth = 6; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(0, 16); g.lineTo(0, -12); g.stroke();
    g.beginPath(); g.moveTo(-11, -2); g.lineTo(0, -16); g.lineTo(11, -2); g.stroke();
    g.restore();
  };
  // un texte de la scène, lisible sur tous les décors
  J.texte = (g, texte, x, y, { taille = 22, couleur = '#fff', align = 'center', graisse = 800, lueur = null, alpha = 1 } = {}) => {
    g.save();
    g.globalAlpha *= alpha;
    g.font = J.police(taille, graisse); g.textAlign = align; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.strokeStyle = 'rgba(6,21,41,.85)'; g.lineWidth = taille * 0.22;
    g.strokeText(texte, x, y);
    if (lueur) { g.shadowColor = lueur; g.shadowBlur = taille * 0.6; }
    g.fillStyle = couleur; g.fillText(texte, x, y);
    g.restore();
  };

  /* ---- Les effets, en coordonnées d'écran ---- */
  J.popup = (texte, couleur = '#6dffb0', taille = 1, ou) => {
    const x = ou ? ou.x : J.libre.x + J.libre.w / 2;
    const y = ou ? ou.y : J.libre.y + Math.min(J.libre.h * 0.22, 120);
    popups.push({ texte, couleur, taille: Math.min(52 * taille, J.W / Math.max(6, texte.length) * 1.7), x, y, t: 0 });
  };
  J.eclair = (force = 0.25) => { flash = Math.max(flash, force); };
  J.confettis = () => {
    const couleurs = ['#4fd8ff', '#ff9440', '#6dffb0', '#ffd166', '#ff7f92', '#b18cff'];
    const n = J.qualite === 0 ? 60 : 140;
    for (let i = 0; i < n; i++) {
      const gauche = i % 2 === 0, a = hasard(-1.35, -0.55), v = hasard(500, 1050) * Math.min(1.3, J.W / 500);
      confettis.push({ x: gauche ? -10 : J.W + 10, y: J.H * hasard(0.55, 0.85), vx: Math.cos(a) * v * (gauche ? 1 : -1),
        vy: Math.sin(a) * v, rot: hasard(0, 6), vr: hasard(-12, 12), vie: hasard(2.2, 3.4),
        c: couleurs[i % couleurs.length], w: hasard(8, 14), h: hasard(5, 8) });
    }
  };
  J.celebrer = (texte = 'Mission réussie !') => {
    Son.victoire(); J.confettis(); J.eclair(0.3); J.popup(texte, '#ffd166', 1.1);
  };

  function majEffets(dt) {
    for (let i = popups.length - 1; i >= 0; i--) { popups[i].t += dt; if (popups[i].t > 1.5) popups.splice(i, 1); }
    for (let i = confettis.length - 1; i >= 0; i--) {
      const c = confettis[i];
      c.vy += 900 * dt; c.vx *= 1 - dt * 0.9; c.vy *= 1 - dt * 0.6;
      c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; c.vie -= dt;
      if (c.vie <= 0) confettis.splice(i, 1);
    }
    flash = Math.max(0, flash - dt * 0.8);
  }
  function dessinerEffets(g) {
    for (const c of confettis) {
      g.save(); g.translate(c.x, c.y); g.rotate(c.rot);
      g.globalAlpha = Math.min(1, c.vie / 0.5);
      g.fillStyle = c.c; g.fillRect(-c.w / 2, -c.h / 2 * Math.abs(Math.sin(c.rot * 2)) - 1, c.w, c.h * Math.abs(Math.sin(c.rot * 2)) + 2);
      g.restore();
    }
    for (const p of popups) {
      // mesuré une fois : le message tient dans l'écran, même long, même au bord
      if (p.w == null) {
        const place = J.W - 40;
        p.w = J.mesurer(g, p.texte, J.police(p.taille));
        if (p.w > place) { p.taille *= place / p.w; p.w = place; }
        p.x = clamp(p.x, p.w / 2 + 20, J.W - p.w / 2 - 20);
      }
      const k1 = Math.min(1, p.t / 0.45), k2 = clamp((p.t - 0.45) / 1.05, 0, 1);
      const s = 0.2 + 0.8 * J.ease.rebond(k1);
      g.save();
      g.translate(p.x, p.y - 40 * k2); g.scale(s, s);
      g.globalAlpha = 1 - k2 * k2;
      g.font = J.police(p.taille); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineJoin = 'round'; g.lineWidth = p.taille * 0.16; g.strokeStyle = '#061529';
      g.strokeText(p.texte, 0, 0);
      g.shadowColor = p.couleur; g.shadowBlur = 18; g.fillStyle = p.couleur;
      g.fillText(p.texte, 0, 0);
      g.restore();
    }
    if (flash > 0.003) {
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,255,255,${flash})`;
      g.fillRect(0, 0, J.W, J.H); g.restore();
    }
  }

  /* ---- Le décor : un dégradé de nuit, des halos qui dérivent, de la poussière ---- */
  const AMBIANCES = {
    nuit:  { haut: '#071230', milieu: '#0a2546', bas: '#073536', taches: ['rgba(94,240,255,.13)', 'rgba(150,90,255,.14)', 'rgba(40,220,160,.12)'] },
    labo:  { haut: '#0a1328', milieu: '#10243e', bas: '#1a2a2e', taches: ['rgba(94,240,255,.10)', 'rgba(255,190,120,.10)', 'rgba(60,200,180,.10)'] },
    eau:   { haut: '#04203a', milieu: '#063a5a', bas: '#0a4d52', taches: ['rgba(90,220,255,.18)', 'rgba(60,140,255,.14)', 'rgba(60,240,200,.12)'] },
    micro: { haut: '#0d0b26', milieu: '#1b1240', bas: '#0f2a3a', taches: ['rgba(255,120,170,.12)', 'rgba(150,90,255,.16)', 'rgba(94,240,255,.10)'] },
    terre: { haut: '#0b1624', milieu: '#18263a', bas: '#2a2418', taches: ['rgba(255,200,120,.10)', 'rgba(94,240,255,.09)', 'rgba(120,220,140,.10)'] },
    repas: { haut: '#120d1c', milieu: '#24182c', bas: '#3a2616', taches: ['rgba(255,190,110,.14)', 'rgba(255,120,90,.10)', 'rgba(120,220,140,.08)'] },
  };
  function construireFond() {
    const A = AMBIANCES[ambiance] || AMBIANCES.nuit;
    const w = Math.max(2, Math.ceil(J.W / 2)), h = Math.max(2, Math.ceil(J.H / 2));
    const c = fond && fond.width === w && fond.height === h ? fond : document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    const lg = g.createLinearGradient(0, 0, 0, h);
    lg.addColorStop(0, A.haut); lg.addColorStop(0.55, A.milieu); lg.addColorStop(1, A.bas);
    g.fillStyle = lg; g.fillRect(0, 0, w, h);
    const tache = (x, y, r, col) => {
      const rg = g.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg; g.fillRect(0, 0, w, h);
    };
    tache(w * 0.15, h * 0.2, w * 0.7, A.taches[0]);
    tache(w * 0.9, h * 0.65, w * 0.75, A.taches[1]);
    tache(w * 0.5, h * 1.05, w * 0.8, A.taches[2]);
    g.fillStyle = 'rgba(160,230,255,0.07)';
    for (let x = 12; x < w; x += 22) for (let y = 12; y < h; y += 22) g.fillRect(x, y, 1.5, 1.5);
    const vg = g.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)');
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
    fond = c;
  }
  function creerDecor() {
    const teintes = ['#5ef0ff', '#8f6bff', '#3fe0a8', '#4fa8ff'];
    for (let i = 0; i < 14; i++)
      halos.push({ c: teintes[i % 4], taille: hasard(190, 510), a: hasard(0.05, 0.13), x: Math.random(), y: Math.random(),
        vx: hasard(-0.01, 0.01), vy: hasard(-0.012, 0.004) });
    for (let i = 0; i < 45; i++)
      poussiere.push({ taille: hasard(4, 10), x: Math.random(), y: Math.random(), v: hasard(0.006, 0.02), ph: Math.random() * 6 });
  }
  function dessinerDecor(g, dt, t) {
    g.drawImage(fond, 0, 0, J.W, J.H);
    if (J.qualite === 0) return;
    const pas = J.qualite === 1 ? 2 : 1;
    for (let i = 0; i < halos.length; i += pas) {
      const h = halos[i];
      h.x = (h.x + h.vx * dt + 1.2) % 1.2; h.y = (h.y + h.vy * dt + 1.2) % 1.2;
      J.sprite(g, J.lueur(h.c), (h.x - 0.1) * J.W, (h.y - 0.1) * J.H, h.taille, h.a, true);
    }
    const p0 = J.point('#bfefff');
    for (let i = 0; i < poussiere.length; i += pas) {
      const p = poussiere[i];
      p.y -= p.v * dt; if (p.y < -0.02) p.y = 1.02;
      J.sprite(g, p0, p.x * J.W + Math.sin(t * 0.6 + p.ph) * 12, p.y * J.H, p.taille, 0.25 + 0.25 * Math.sin(t * 1.5 + p.ph), true);
    }
  }

  /* ---- La place libre : l'écran moins les panneaux de l'interface ----
     Chaque panneau visible rogne la zone libre du côté où il coûte le moins. */
  function mesurerLibre() {
    let F = { x: 0, y: 0, x1: J.W, y1: J.H };
    const rects = hud().filter(Boolean).map(e => e.getBoundingClientRect())
      .filter(r => r.width > 2 && r.height > 2)
      .sort((a, b) => b.width * b.height - a.width * a.height);
    for (const r of rects) {
      if (r.right <= F.x || r.left >= F.x1 || r.bottom <= F.y || r.top >= F.y1) continue;
      const choix = [
        Object.assign({}, F, { y: Math.max(F.y, r.bottom) }), Object.assign({}, F, { y1: Math.min(F.y1, r.top) }),
        Object.assign({}, F, { x: Math.max(F.x, r.right) }), Object.assign({}, F, { x1: Math.min(F.x1, r.left) }),
      ];
      let mieux = null, aire = -1;
      for (const c of choix) {
        const w = c.x1 - c.x, h = c.y1 - c.y;
        if (w < 40 || h < 40) continue;
        // une zone très étirée se remplit mal : on la pénalise un peu
        const s = w * h * Math.min(1, Math.min(w, h) / Math.max(w, h) * 2.2);
        if (s > aire) { aire = s; mieux = c; }
      }
      if (mieux) F = mieux;
    }
    const m = 6;
    J.libre = { x: F.x + m, y: F.y + m, w: Math.max(40, F.x1 - F.x - 2 * m), h: Math.max(40, F.y1 - F.y - 2 * m) };
    if (cadreEl) Object.assign(cadreEl.style, { left: J.libre.x + 'px', top: J.libre.y + 'px', width: J.libre.w + 'px', height: J.libre.h + 'px' });
  }

  /* ---- La caméra : le cadre de la scène, ajusté à la place libre ---- */
  function cadreDe(s) {
    const c = typeof s.cadre === 'function' ? s.cadre() : s.cadre;
    return c || [-500, -300, 500, 300];
  }
  function viser(immediat) {
    if (!J.scene) return;
    const [x0, y0, x1, y1] = cadreDe(J.scene);
    const L = J.libre, e = Math.min(L.w / (x1 - x0), L.h / (y1 - y0));
    J.camCible = { e, x: L.x + (L.w - (x1 - x0) * e) / 2 - x0 * e, y: L.y + (L.h - (y1 - y0) * e) / 2 - y0 * e };
    if (immediat) J.cam = Object.assign({}, J.camCible);
    peindreSiBesoin();
  }
  function peindreSiBesoin() {
    const s = J.scene;
    if (!s || !s.peindre) return;
    const F = clamp(J.camCible.e * J.dpr * 1.05, 0.3, 2.4);
    if (!repeindre && s.F && Math.abs(F - s.F) / s.F < 0.25) return;
    repeindre = false;
    const debut = performance.now();
    s.F = F;
    s.peindre(F);
    J.peinture = Math.round(performance.now() - debut);
  }
  J.versScene = (X, Y) => ({ x: (X - J.cam.x) / J.cam.e, y: (Y - J.cam.y) / J.cam.e });
  J.versEcran = (x, y) => ({ x: J.cam.x + x * J.cam.e, y: J.cam.y + y * J.cam.e });

  /* ---- Les zones à toucher : de vrais boutons, posés sur la scène ---- */
  let zones = [], boutons = new Map();
  J.majZones = () => {
    if (!calqueZones) return;
    zones = J.scene && J.scene.zones ? J.scene.zones() : [];
    const vus = new Set();
    for (const z of zones) {
      vus.add(z.id);
      let b = boutons.get(z.id);
      if (!b) {
        b = document.createElement('button');
        b.type = 'button'; b.className = 'zone';
        b.addEventListener('click', ev => {
          const zz = ev.detail ? zoneSous(ev.clientX, ev.clientY) || zones.find(q => q.id === b.dataset.id) : zones.find(q => q.id === b.dataset.id);
          if (zz && zz.sur) { Son.toucher(); zz.sur(); }
        });
        calqueZones.appendChild(b); boutons.set(z.id, b);
      }
      b.dataset.id = z.id;
      b.setAttribute('aria-label', z.nom || z.id);
      b.title = z.nom || '';
      b.classList.toggle('vise', !!z.vise);
      b.classList.toggle('vue', !!z.vue);
      b.classList.toggle('choisie', !!z.choisie);
      b.classList.toggle('ronde', z.r != null);
      b.disabled = z.actif === false;
    }
    for (const [id, b] of boutons) if (!vus.has(id)) { b.remove(); boutons.delete(id); }
    placerZones();
  };
  // le bouton grossi à 44 px ne sort pas de la place libre (sauf si la forme réelle en sort)
  const posees = new Map();
  function placerZones() {
    const e = J.cam.e, L = J.libre;
    posees.clear();
    for (const z of zones) {
      const b = boutons.get(z.id);
      if (!b) continue;
      const ronde = z.r != null;
      const cx = J.cam.x + (ronde ? z.x : z.x + z.w / 2) * e, cy = J.cam.y + (ronde ? z.y : z.y + z.h / 2) * e;
      const rw = (ronde ? 2 * z.r : z.w) * e, rh = (ronde ? 2 * z.r : z.h) * e;
      const w = Math.max(44, rw), h = Math.max(44, rh);
      const x0 = Math.max(cx - w / 2, Math.min(cx - rw / 2, L.x)), x1 = Math.min(cx + w / 2, Math.max(cx + rw / 2, L.x + L.w));
      const y0 = Math.max(cy - h / 2, Math.min(cy - rh / 2, L.y)), y1 = Math.min(cy + h / 2, Math.max(cy + rh / 2, L.y + L.h));
      posees.set(z.id, { z, cx, cy, rw, rh, ronde, x0, y0, x1, y1 });
      b.style.transform = `translate(${Math.round(x0)}px,${Math.round(y0)}px)`;
      b.style.width = Math.max(0, Math.round(x1 - x0)) + 'px'; b.style.height = Math.max(0, Math.round(y1 - y0)) + 'px';
    }
  }
  // La zone qui doit recevoir un toucher en (X, Y). Sur un petit écran, les zones
  // grossies à 44 px se recouvrent. On mesure où tombe le doigt dans chacune, en
  // proportion de sa taille réelle : 0 au centre, 1 sur le bord.
  // - Une zone bien plus petite que les autres et qui contient le doigt l'emporte :
  //   un médaillon posé dans un bac, une dent sur une mâchoire.
  // - Entre zones de taille voisine, c'est celle dont le doigt est le plus au cœur.
  //   (Avant, la plus petite gagnait toujours : des testeurs obtenaient la mâchoire
  //   en touchant le crochet, ou l'incisive en visant la canine.)
  function zoneSous(X, Y) {
    const L = [];
    for (const p of posees.values()) {
      if (p.z.actif === false || X < p.x0 || X > p.x1 || Y < p.y0 || Y > p.y1) continue;
      const dx = X - p.cx, dy = Y - p.cy;
      const s = p.ronde ? Math.hypot(dx, dy) / Math.max(1, p.rw / 2)
        : Math.max(Math.abs(dx) / Math.max(1, p.rw / 2), Math.abs(dy) / Math.max(1, p.rh / 2));
      L.push({ z: p.z, s, aire: Math.max(1, p.rw * p.rh) });
    }
    if (!L.length) return null;
    const dedans = L.filter(c => c.s <= 1);
    if (dedans.length) {
      const min = Math.min(...dedans.map(c => c.aire));
      const voisines = dedans.filter(c => c.aire <= min * 2.5);
      return voisines.reduce((a, c) => (c.s < a.s ? c : a)).z;
    }
    return L.reduce((a, c) => (c.s < a.s ? c : a)).z;
  }

  /* ---- Mise en page : taille du canvas, place libre, décor, caméra ---- */
  J.mettreEnPage = () => { aRefaire = true; };
  function refaire() {
    aRefaire = false;
    J.W = innerWidth; J.H = innerHeight;
    const max = J.qualite === 2 ? 2 : J.qualite === 1 ? 1 : 0.75;
    J.dpr = Math.min(window.devicePixelRatio || 1, max);
    const cw = Math.round(J.W * J.dpr), ch = Math.round(J.H * J.dpr);
    if (J.canvas.width !== cw || J.canvas.height !== ch) { J.canvas.width = cw; J.canvas.height = ch; }
    mesurerLibre();
    construireFond();
    viser(!prete);
    J.majZones();
    majRangee();
  }

  /* ---- Changer de scène ---- */
  // le décor d'une scène peut changer en cours de route (un poisson : on passe sous l'eau)
  J.changerAmbiance = nom => {
    if (!nom || nom === ambiance) return;
    ambiance = nom;
    if (J.W) construireFond();
  };
  J.monter = scene => {
    if (scene === J.scene) { J.majZones(); return; }
    if (J.scene && J.scene.sortir) J.scene.sortir();
    J.scene = scene;
    if (scene && scene.entrer) scene.entrer();
    if (scene) J.changerAmbiance(typeof scene.ambiance === 'function' ? scene.ambiance() : scene.ambiance);
    alphaScene = 0;
    J.animer(0.35, k => { alphaScene = k; });
    if (J.W) { mesurerLibre(); viser(true); }
    J.majZones();
  };

  /* ---- Qualité automatique : un appareil qui peine est allégé, en deux paliers ---- */
  // On compte les images sur une fenêtre de temps (1,5 s, puis 3 s). Une moyenne
  // qui avance d'un cran par image ne baissait presque pas sur un appareil à
  // 2 images par seconde : la qualité restait au maximum là où il fallait l'alléger.
  function mesurerFps(brut) {
    if (brut > 1) { fpsT = 0; fpsN = 0; return; }        // retour d'un onglet caché : on recommence
    J.fps = lerp(J.fps, 1 / Math.max(brut, 1e-3), 0.05);
    fpsT += brut; fpsN++;
    if (J.params.has('fps') && J.fpsEl) J.fpsEl.textContent = Math.round(J.fps) + ' i/s · qualité ' + J.qualite;
    if (verifie < 2 && fpsT > (verifie === 0 ? 1.5 : 3)) {
      const ips = fpsN / fpsT;
      fpsT = 0; fpsN = 0;
      if (ips < (verifie === 0 ? 42 : 24) && J.qualite > 0) { J.qualite--; J.fps = 40; aRefaire = true; repeindre = true; }
      verifie++;
    }
  }

  /* ---- La boucle : elle dort sous une fenêtre plein écran ou onglet caché ---- */
  const couverte = () => document.hidden || !!document.querySelector('.voile.visible');
  let pannes = 0;
  function boucle(ts) {
    const brut = dernier ? (ts - dernier) / 1000 : 1 / 60;
    dernier = ts;
    if (brut > 0) {
      try { etape(Math.min(0.05, brut), Math.min(0.25, brut), brut); pannes = 0; }
      catch (e) {
        // une image en panne : on referme ce que le dessin a laissé ouvert (découpe,
        // repère) et on continue. Soixante de suite : la boucle s'arrête, et repart
        // à la prochaine fenêtre fermée.
        for (let i = 0; i < 64; i++) J.g.restore();
        if (pannes < 3) signaler(e);
        if (++pannes >= 60) { pannes = 0; tourne = false; dernier = 0; Son.souffle('rien', 0); return; }
      }
    }
    if (couverte()) { tourne = false; dernier = 0; Son.souffle('rien', 0); return; }
    requestAnimationFrame(boucle);
  }
  function relancer() {
    if (tourne || !J.g || couverte()) return;
    tourne = true; dernier = 0;
    requestAnimationFrame(boucle);
  }
  J.boucleActive = () => tourne;
  function etape(dt, dtJeu, brut) {
    if (aRefaire) refaire();
    J.t += dt;
    mesurerFps(brut);
    majAnimations(dt);
    majEffets(dt);
    const s = J.scene;
    if (s && s.maj) s.maj(dt, J.t, dtJeu);
    // la caméra glisse vers son cadre (quand la scène zoome sur un détail)
    const c = J.cam, k = Math.min(1, dt * 6), avant = c.x + c.y + c.e;
    c.e = lerp(c.e, J.camCible.e, k); c.x = lerp(c.x, J.camCible.x, k); c.y = lerp(c.y, J.camCible.y, k);
    if (Math.abs(c.x + c.y + c.e - avant) > 0.01 || (s && s.zonesMobiles)) placerZones();
    const g = J.g;
    g.setTransform(J.dpr, 0, 0, J.dpr, 0, 0);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    dessinerDecor(g, dt, J.t);
    if (s && s.dessiner) {
      g.save();
      g.setTransform(J.dpr * c.e, 0, 0, J.dpr * c.e, J.dpr * c.x, J.dpr * c.y);
      g.globalAlpha = alphaScene;
      s.dessiner(g, J.t);
      g.restore();
    }
    g.setTransform(J.dpr, 0, 0, J.dpr, 0, 0);
    dessinerEffets(g);
  }
  // recadre quand la scène change son cadre (zoom sur un détail)
  J.recadrer = () => viser(false);

  /* ---- Démarrage ----
     o = { canvas, zones (calque des boutons), cadre (div qui suit la place libre),
           hud: () => [panneaux qui rognent la scène] } */
  J.demarrer = o => {
    J.canvas = o.canvas; J.g = o.canvas.getContext('2d');
    calqueZones = o.zones || null; cadreEl = o.cadre || null; hud = o.hud || hud;
    creerDecor();
    refaire();
    addEventListener('resize', J.mettreEnPage);
    addEventListener('orientationchange', J.mettreEnPage);
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(() => J.mettreEnPage());
      hud().filter(Boolean).forEach(e => ro.observe(e));
      J.observer = e => e && ro.observe(e);
    }
    // les gestes libres sur la scène (tenir, glisser)
    const pt = ev => J.versScene(ev.clientX, ev.clientY);
    J.canvas.addEventListener('pointerdown', ev => {
      if (J.scene && J.scene.appui) { J.canvas.setPointerCapture(ev.pointerId); J.scene.appui(pt(ev), ev); }
    });
    J.canvas.addEventListener('pointermove', ev => { if (J.scene && J.scene.glisse) J.scene.glisse(pt(ev), ev); });
    for (const n of ['pointerup', 'pointercancel']) J.canvas.addEventListener(n, ev => { if (J.scene && J.scene.relache) J.scene.relache(pt(ev), ev); });
    if (J.params.has('fps')) {
      J.fpsEl = document.createElement('div');
      J.fpsEl.style.cssText = 'position:fixed;right:6px;bottom:4px;z-index:60;font:12px monospace;color:#bfefff;pointer-events:none;text-shadow:0 0 3px #000';
      document.body.appendChild(J.fpsEl);
      window.__jeu = J;
    }
    // les polices du canvas doivent être chargées avant de mesurer les étiquettes
    const pret = () => { largeurs.clear(); prete = true; };
    if (document.fonts && document.fonts.load) document.fonts.load(J.police(20)).then(pret, pret); else pret();
    // ?avance=8 : fait tourner la scène 8 s d'un coup (essais, captures d'écran)
    const avance = parseFloat(J.params.get('avance'));
    if (avance > 0) J.avancer(avance);
    document.addEventListener('visibilitychange', relancer);
    const mo = new MutationObserver(relancer);
    document.querySelectorAll('.voile').forEach(v => mo.observe(v, { attributes: true, attributeFilter: ['class'] }));
    const rangee = document.getElementById('liste-outils');
    if (rangee) installerRangee(rangee);
    tourne = true;
    requestAnimationFrame(boucle);
  };

  /* ---- La rangée de boutons du bas : molette, flèches, bouton à montrer ---- */
  const doux = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
  function installerRangee(l) {
    const fl = [-1, 1].map(sens => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ot-fleche'; b.tabIndex = -1; b.hidden = true;
      b.setAttribute('aria-hidden', 'true'); b.textContent = sens < 0 ? '‹' : '›';
      b.addEventListener('click', () => l.scrollBy({ left: sens * l.clientWidth * 0.7, behavior: doux() }));
      l.parentElement.appendChild(b);
      return b;
    });
    majRangee = () => {
      const max = l.scrollWidth - l.clientWidth;
      fl[0].hidden = l.scrollLeft < 4; fl[1].hidden = l.scrollLeft > max - 4;
      fl[0].style.left = l.offsetLeft + 'px'; fl[1].style.left = l.offsetLeft + l.offsetWidth - 30 + 'px';
    };
    l.addEventListener('scroll', majRangee, { passive: true });
    new MutationObserver(majRangee).observe(l, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    // la molette d'une souris ne fait que monter et descendre : ici, elle fait glisser de côté
    l.addEventListener('wheel', ev => {
      if (ev.ctrlKey || Math.abs(ev.deltaX) >= Math.abs(ev.deltaY) || l.scrollWidth <= l.clientWidth) return;
      ev.preventDefault();
      l.scrollLeft += ev.deltaY * (ev.deltaMode === 1 ? 40 : ev.deltaMode === 2 ? l.clientWidth : 1);
    }, { passive: false });
    majRangee();
  }
  J.montrerBouton = el => {
    const l = el && el.closest && el.closest('#liste-outils');
    if (!l) return;
    const rl = l.getBoundingClientRect(), rb = el.getBoundingClientRect(), m = 32;
    if (!rb.width || (rb.left >= rl.left + m && rb.right <= rl.right - m)) return;
    l.scrollTo({ left: l.scrollLeft + rb.left - rl.left - (rl.width - rb.width) / 2, behavior: doux() });
  };
  J.avancer = secondes => { for (let i = 0; i < secondes * 60; i++) etape(1 / 60, 1 / 60, 1 / 60); };
  return J;
})();
