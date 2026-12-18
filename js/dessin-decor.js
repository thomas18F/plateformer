// =====================================================
//  Dessin du fond et des tuiles du niveau
// =====================================================

// Nombre pseudo-aléatoire mais toujours le même pour un n donné (pour le décor)
function hasard(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// ---------- Fond ----------
// Chaque niveau choisit son fond avec « fond » dans niveau.js : "plaine" (par défaut), "foret", "grotte", "desert", "neige" ou "plage".
function dessinerFond() {
  const fond = NIVEAUX[numeroNiveau].fond || "plaine";
  if (fond === "grotte") {
    dessinerFondGrotte();
    return;
  }
  if (fond === "desert") {
    dessinerFondDesert();
    return;
  }
  if (fond === "neige") {
    dessinerFondNeige();
    return;
  }
  if (fond === "plage") {
    dessinerFondPlage();
    return;
  }

  const ciel = ctx.createLinearGradient(0, 0, 0, H);
  ciel.addColorStop(0, "#4fa8ee");
  ciel.addColorStop(1, "#bfe6ff");
  ctx.fillStyle = ciel;
  ctx.fillRect(0, 0, W, H);

  // Plus c'est loin, plus ça défile lentement (effet de parallaxe).
  // On dessine du plus loin au plus proche : chaque couche cache le bas de la précédente.
  dessinerNuages(camera.x * 0.3);
  dessinerCollines(camera.x * 0.15, 400, 170, "#9fcfb0", 380);
  if (fond === "foret") dessinerRangeeArbres(camera.x * 0.25, 405, "#8ac69e", 50, 0.8);
  dessinerCollines(camera.x * 0.35, 450, 110, "#74b98a", 240);
  if (fond === "foret") dessinerRangeeArbres(camera.x * 0.5, 480, "#5c9f70", 90, 1.1);
}

// Dans la grotte : pas de ciel, mais de la roche de plus en plus claire quand elle est proche.
function dessinerFondGrotte() {
  const roche = ctx.createLinearGradient(0, 0, 0, H);
  roche.addColorStop(0, "#1f150e");
  roche.addColorStop(1, "#33231a");
  ctx.fillStyle = roche;
  ctx.fillRect(0, 0, W, H);

  // Loin (défile lentement) : des pointes sombres
  dessinerPointes(camera.x * 0.15, 70, 1, "#3a281c", 60, 150, 0);     // stalactites
  dessinerPointes(camera.x * 0.15, 430, -1, "#3a281c", 80, 110, 50);  // stalagmites
  // Plus près (défile plus vite) : des pointes plus claires
  dessinerPointes(camera.x * 0.35, 50, 1, "#4d3526", 100, 120, 100);
  dessinerPointes(camera.x * 0.35, 470, -1, "#4d3526", 120, 140, 150);
}

// Dans le désert : un ciel chaud qui pâlit vers l'horizon, un grand soleil,
// des plateaux rocheux au loin, puis des dunes et des cactus, de plus en plus proches.
// Plus c'est loin, plus c'est pâle : la chaleur brouille l'air.
function dessinerFondDesert() {
  const ciel = ctx.createLinearGradient(0, 0, 0, H);
  ciel.addColorStop(0, "#5aaee6");
  ciel.addColorStop(1, "#fde9b8");
  ctx.fillStyle = ciel;
  ctx.fillRect(0, 0, W, H);

  // Le soleil : il est si loin qu'il ne défile pas
  ctx.fillStyle = "rgba(255, 244, 200, 0.3)";
  ellipse(780, 100, 80, 80);
  ctx.fillStyle = "rgba(255, 244, 200, 0.5)";
  ellipse(780, 100, 58, 58);
  ctx.fillStyle = "#fff7d6";
  ellipse(780, 100, 42, 42);

  dessinerPlateaux(camera.x * 0.1, 400, "#e7b58e", 560);
  dessinerCollines(camera.x * 0.2, 420, 80, "#f3d9a2", 420);
  dessinerRangeeCactus(camera.x * 0.3, 445, "#b5b981", 230, 0.8);
  dessinerCollines(camera.x * 0.35, 465, 60, "#ebc47e", 280);
}

// Des plateaux rocheux au sommet plat, avec des falaises raides, tout plats (une seule couleur), posés sur la ligne « base ».
function dessinerPlateaux(decalage, base, couleur, espace) {
  ctx.fillStyle = couleur;
  const debut = Math.floor(decalage / espace) - 1;
  for (let i = debut; i <= debut + Math.ceil(W / espace) + 2; i++) {
    const x = i * espace - decalage + (hasard(i + 600) - 0.5) * espace * 0.4;
    const demi = espace * (0.15 + 0.15 * hasard(i + 700)); // la moitié de la largeur du sommet
    const h = 60 + 70 * hasard(i + 800);
    ctx.beginPath();
    ctx.moveTo(x - demi - 30, base);
    ctx.lineTo(x - demi, base - h);
    ctx.lineTo(x + demi, base - h);
    ctx.lineTo(x + demi + 30, base);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(0, base, W, H - base);
}

// Une rangée de cactus tout plats (une seule couleur), posés sur la ligne « base ».
// « espace » = distance moyenne entre deux cactus, « taille » = 1 pour environ 80 px de haut.
// Pas de sol dessous : la couche de dunes suivante cache leur pied.
function dessinerRangeeCactus(decalage, base, couleur, espace, taille) {
  ctx.fillStyle = couleur;
  const debut = Math.floor(decalage / espace) - 1;
  for (let i = debut; i <= debut + Math.ceil(W / espace) + 2; i++) {
    const x = i * espace - decalage + (hasard(i + 900) - 0.5) * espace * 0.6;
    const t = taille * (0.75 + 0.5 * hasard(i + 1000));
    remplirMorceaux(morceauxCactus(x, base, t, i));
  }
}

// Dans la neige : un ciel d'hiver pâle, des montagnes aux sommets blancs,
// puis des collines enneigées et des sapins, de plus en plus proches.
function dessinerFondNeige() {
  const ciel = ctx.createLinearGradient(0, 0, 0, H);
  ciel.addColorStop(0, "#86b4da");
  ciel.addColorStop(1, "#e6f0f8");
  ctx.fillStyle = ciel;
  ctx.fillRect(0, 0, W, H);

  dessinerNuages(camera.x * 0.05);
  dessinerMontagnes(camera.x * 0.1, 410, "#9db6d0", "#f3f8fd", 300);
  dessinerCollines(camera.x * 0.2, 425, 70, "#dbe7f2", 380);
  dessinerRangeeSapins(camera.x * 0.3, 450, "#9dbac6", 90, 0.6);
  dessinerCollines(camera.x * 0.35, 470, 60, "#c9daea", 260);
}

// Des montagnes pointues au sommet couvert de neige, posées sur la ligne « base ».
// « espace » = distance moyenne entre deux sommets.
function dessinerMontagnes(decalage, base, couleur, neige, espace) {
  const debut = Math.floor(decalage / espace) - 1;
  for (let i = debut; i <= debut + Math.ceil(W / espace) + 2; i++) {
    const x = i * espace - decalage + (hasard(i + 1100) - 0.5) * espace * 0.4;
    const h = 170 + 110 * hasard(i + 1200);
    const demi = h * 0.9; // la moitié de la largeur du pied
    ctx.fillStyle = couleur;
    triangle(x, base - h, x - demi, base, x + demi, base);
    ctx.fillStyle = neige;
    calotteDeNeige(x, base - h, demi * 0.35, h * 0.35);
  }
  ctx.fillStyle = couleur;
  ctx.fillRect(0, base, W, H - base);
}

// La neige posée sur une pointe (une montagne, un étage de sapin) : elle suit les deux pentes
// et s'arrête en dents de scie. x, y = la pointe ; demi = la moitié de sa largeur en bas ; h = sa hauteur.
function calotteDeNeige(x, y, demi, h) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + demi, y + h);
  ctx.lineTo(x + demi * 0.45, y + h * 0.75);
  ctx.lineTo(x + demi * 0.1, y + h * 1.1);
  ctx.lineTo(x - demi * 0.35, y + h * 0.75);
  ctx.lineTo(x - demi, y + h);
  ctx.closePath();
  ctx.fill();
}

// Une rangée de sapins tout plats (une seule couleur), posés sur la ligne « base ».
// Pas de sol dessous, comme pour les cactus : la couche de collines suivante cache leur pied.
function dessinerRangeeSapins(decalage, base, couleur, espace, taille) {
  ctx.fillStyle = couleur;
  const debut = Math.floor(decalage / espace) - 1;
  for (let i = debut; i <= debut + Math.ceil(W / espace) + 2; i++) {
    const x = i * espace - decalage + (hasard(i + 1300) - 0.5) * espace * 0.6;
    silhouetteSapin(x, base, taille * (0.75 + 0.5 * hasard(i + 1400)));
  }
}

// À la plage : un ciel d'été, la mer jusqu'à l'horizon avec des îles au loin,
// puis des palmiers et le sable de la plage, de plus en plus proches.
// Le sable de la plage commence assez haut (à 420 px) : au-dessus de la mer du niveau, dont la surface est souvent
// à la ligne 13 (416 px), on voit encore une bande de plage au loin, et les palmiers n'ont pas l'air de sortir de l'eau.
function dessinerFondPlage() {
  const horizon = 350;
  const ciel = ctx.createLinearGradient(0, 0, 0, horizon);
  ciel.addColorStop(0, "#3f9ee8");
  ciel.addColorStop(1, "#d2f0ff");
  ctx.fillStyle = ciel;
  ctx.fillRect(0, 0, W, horizon);

  dessinerNuages(camera.x * 0.05);
  dessinerIles(camera.x * 0.06, horizon, "#8ab8a6", 520);
  dessinerMer(camera.x * 0.1, horizon);
  dessinerRangeePalmiers(camera.x * 0.3, 418, "#78a58c", 240, 0.7);
  dessinerCollines(camera.x * 0.35, 420, 30, "#f2dca6", 260); // le sable de la plage
}

// Des îles au loin, posées sur l'horizon : des bosses vertes, avec de la mer entre elles.
// La mer, dessinée juste après, part de l'horizon : elle cache leur pied.
function dessinerIles(decalage, horizon, couleur, espace) {
  ctx.fillStyle = couleur;
  const debut = Math.floor(decalage / espace) - 1;
  for (let i = debut; i <= debut + Math.ceil(W / espace) + 2; i++) {
    if (hasard(i + 1500) < 0.35) continue; // pas d'île ici : la mer va jusqu'à l'horizon
    const x = i * espace - decalage + (hasard(i + 1600) - 0.5) * espace * 0.5;
    const demi = 50 + 90 * hasard(i + 1700); // la moitié de sa largeur
    const h = 18 + 28 * hasard(i + 1800);
    ctx.beginPath();
    ctx.ellipse(x, horizon, demi, h, 0, Math.PI, 0);
    ctx.fill();
  }
}

// La mer, de l'horizon jusqu'en bas de l'écran : plus claire en approchant de la plage,
// avec des reflets qui scintillent, plus longs et plus espacés quand ils sont proches.
// Les rangées de reflets proches défilent plus vite que celles de l'horizon (parallaxe).
function dessinerMer(decalage, horizon) {
  const mer = ctx.createLinearGradient(0, horizon, 0, H);
  mer.addColorStop(0, "#2b7fc2");
  mer.addColorStop(1, "#63cbe6");
  ctx.fillStyle = mer;
  ctx.fillRect(0, horizon, W, H - horizon);

  for (let rang = 0; rang < 4; rang++) {
    const y = horizon + 6 + rang * 9 + rang * rang * 2;
    const espace = 60 + rang * 20;
    const longueur = 8 + rang * 4;
    const d = decalage * (1 + rang * 0.5);
    const debut = Math.floor(d / espace) - 1;
    for (let i = debut; i <= debut + Math.ceil(W / espace) + 1; i++) {
      const graine = i * 7 + rang * 101;
      const eclat = Math.max(0, Math.sin(temps * 1.5 + hasard(graine) * 6.3)); // chaque reflet s'allume et s'éteint à son rythme
      if (eclat === 0) continue;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.5 * eclat})`;
      ctx.fillRect(i * espace - d + hasard(graine + 1) * espace * 0.6, y, longueur, 2);
    }
  }
}

// Une rangée de palmiers tout plats (une seule couleur), posés sur la ligne « base ».
// Pas de sol dessous, comme pour les cactus : la bande de sable suivante cache leur pied.
function dessinerRangeePalmiers(decalage, base, couleur, espace, taille) {
  ctx.fillStyle = couleur;
  const debut = Math.floor(decalage / espace) - 1;
  for (let i = debut; i <= debut + Math.ceil(W / espace) + 2; i++) {
    const x = i * espace - decalage + (hasard(i + 1900) - 0.5) * espace * 0.6;
    const t = taille * (0.75 + 0.5 * hasard(i + 2000));
    const sens = hasard(i + 2100) < 0.5 ? -1 : 1;
    const points = pointsTroncPalmier(x, base, t, sens);
    remplirTronc(points);
    const sommet = points[points.length - 1];
    for (const [longueur, tombe] of PALMES) {
      remplirPalme(sommet.x, sommet.y, -1, longueur * t, tombe * t);
      remplirPalme(sommet.x, sommet.y, 1, longueur * t, tombe * t);
    }
  }
}

// Les palmes d'un palmier, de chaque côté : [longueur, de combien leur bout retombe sous le sommet du tronc], pour t = 1.
// D'abord les plus longues, qui retombent le plus : les suivantes passent devant.
const PALMES = [[54, 36], [50, 14], [38, -6]];

// Le tronc d'un palmier : une courbe qui monte presque droit, puis penche d'un côté, de plus en plus fine vers le haut.
// x = pied du tronc, base = le sol, t = 1 pour environ 100 px de haut, sens = 1 s'il penche vers la droite, -1 vers la gauche.
// Renvoie des points le long du tronc, du pied au sommet : { x, y, l } (le milieu du tronc à cette hauteur, et sa largeur).
// Le dernier est le sommet, d'où partent les palmes.
function pointsTroncPalmier(x, base, t, sens) {
  const hx = x + sens * 22 * t, hy = base - 100 * t; // le sommet
  const cx = x - sens * 4 * t, cy = base - 55 * t;   // tire la courbe : c'est lui qui la fait pencher seulement en haut
  const points = [];
  for (let i = 0; i <= 8; i++) {
    const s = i / 8;
    const a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, c = s * s;
    points.push({ x: a * x + b * cx + c * hx, y: a * base + b * cy + c * hy, l: 10 * t * (1 - 0.4 * s) });
  }
  return points;
}

// Remplit le tronc, avec la couleur en cours : on monte par son bord gauche et on redescend par le droit
function remplirTronc(points) {
  ctx.beginPath();
  for (const p of points) ctx.lineTo(p.x - p.l / 2, p.y);
  for (const p of [...points].reverse()) ctx.lineTo(p.x + p.l / 2, p.y);
  ctx.closePath();
  ctx.fill();
}

// Une palme qui part du sommet (sx, sy) vers la gauche (sens = -1) ou la droite (sens = 1) :
// elle monte en arc, puis retombe jusqu'à son bout. Remplie avec la couleur en cours.
function remplirPalme(sx, sy, sens, longueur, tombe) {
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(sx + sens * longueur * 0.5, sy - longueur * 0.4, sx + sens * longueur, sy + tombe); // le bord du dessus
  ctx.quadraticCurveTo(sx + sens * longueur * 0.45, sy - longueur * 0.12, sx, sy + 5);                    // le bord du dessous
  ctx.closePath();
  ctx.fill();
}

// Une rangée de pointes de roche qui défile.
// « bord » = hauteur où s'arrête la roche pleine.
// sens = 1 : la roche est en haut et les pointes pendent (stalactites) ;
// sens = -1 : la roche est en bas et les pointes montent (stalagmites).
// « graine » change le tirage au hasard, pour que deux rangées ne se ressemblent pas.
function dessinerPointes(decalage, bord, sens, couleur, espace, longueur, graine) {
  ctx.fillStyle = couleur;
  if (sens > 0) ctx.fillRect(0, 0, W, bord);
  else ctx.fillRect(0, bord, W, H - bord);
  const debut = Math.floor(decalage / espace) - 1;
  for (let i = debut; i <= debut + Math.ceil(W / espace) + 2; i++) {
    const x = i * espace - decalage + (hasard(i + graine) - 0.5) * espace * 0.5;
    const lg = longueur * (0.4 + 0.6 * hasard(i + graine + 20));
    const demi = espace * (0.25 + 0.15 * hasard(i + graine + 40));
    triangle(x - demi, bord, x + demi, bord, x, bord + sens * lg);
  }
}

function dessinerNuages(decalage) {
  ctx.fillStyle = "#ffffff";
  const espace = 320;
  const debut = Math.floor(decalage / espace) - 1;
  for (let i = debut; i <= debut + Math.ceil(W / espace) + 1; i++) {
    const x = i * espace - decalage + hasard(i) * 100;
    const y = 60 + hasard(i + 50) * 110;
    const s = 0.7 + hasard(i + 99) * 0.6;
    ellipse(x, y, 30 * s, 18 * s);
    ellipse(x + 28 * s, y - 10 * s, 26 * s, 22 * s);
    ellipse(x + 55 * s, y, 28 * s, 16 * s);
  }
}

function dessinerCollines(decalage, base, hauteur, couleur, espace) {
  ctx.fillStyle = couleur;
  const debut = Math.floor(decalage / espace) - 1;
  for (let i = debut; i <= debut + Math.ceil(W / espace) + 2; i++) {
    const cx = i * espace - decalage;
    const h = hauteur * (0.6 + 0.4 * hasard(i));
    ctx.beginPath();
    ctx.ellipse(cx, base, espace * 0.7, h, 0, Math.PI, 0);
    ctx.fill();
  }
  ctx.fillRect(0, base, W, H - base);
}

// Une rangée d'arbres tout plats (une seule couleur), posés sur la ligne « base ».
// « espace » = distance moyenne entre deux arbres, « taille » = 1 pour environ 100 px de haut.
function dessinerRangeeArbres(decalage, base, couleur, espace, taille) {
  ctx.fillStyle = couleur;
  const debut = Math.floor(decalage / espace) - 1;
  for (let i = debut; i <= debut + Math.ceil(W / espace) + 2; i++) {
    const x = i * espace - decalage + (hasard(i + 300) - 0.5) * espace * 0.6;
    const t = taille * (0.75 + 0.5 * hasard(i + 400));
    if (hasard(i + 500) < 0.5) silhouetteSapin(x, base, t);
    else silhouetteFeuillu(x, base, t);
  }
  ctx.fillRect(0, base, W, H - base); // le sol de la forêt, qu'on voit au fond des trous
}

function silhouetteSapin(x, base, t) {
  ctx.fillRect(x - 4 * t, base - 15 * t, 8 * t, 15 * t);
  triangle(x, base - 110 * t, x - 22 * t, base - 55 * t, x + 22 * t, base - 55 * t);
  triangle(x, base - 85 * t, x - 30 * t, base - 30 * t, x + 30 * t, base - 30 * t);
  triangle(x, base - 60 * t, x - 36 * t, base - 12 * t, x + 36 * t, base - 12 * t);
}

function silhouetteFeuillu(x, base, t) {
  ctx.fillRect(x - 5 * t, base - 40 * t, 10 * t, 40 * t);
  ellipse(x, base - 65 * t, 30 * t, 30 * t);
  ellipse(x - 20 * t, base - 45 * t, 20 * t, 16 * t);
  ellipse(x + 20 * t, base - 45 * t, 20 * t, 16 * t);
}

// ---------- Décorations (arbres…) : seulement dessinées, sans hitbox ----------
function dessinerDecorations() {
  for (const d of decorations) {
    if (d.x < camera.x - 100 || d.x > camera.x + W + 100) continue; // hors de l'écran
    if (d.type === "arbre") dessinerArbre(d.x, d.y, d.graine);
    else if (d.type === "cactus") dessinerCactus(d.x, d.y, d.graine);
    else if (d.type === "sapin") dessinerSapin(d.x, d.y, d.graine);
    else if (d.type === "palmier") dessinerPalmier(d.x, d.y, d.graine);
  }
}

// Les morceaux d'un cactus à bras : des rectangles { x, y, l, h, debout }, à remplir avec des coins arrondis.
// D'abord le tronc, puis pour chaque bras : un bout qui sort du tronc, et un bout qui monte (debout : true).
// x = milieu du tronc, base = pied du cactus, t = 1 pour 80 px de haut.
// « graine » choisit la hauteur et la longueur des bras ; parfois, un bras manque.
function morceauxCactus(x, base, t, graine) {
  const epTronc = 14 * t;
  const epBras = 10 * t;
  const haut = 80 * t;
  const morceaux = [{ x: x - epTronc / 2, y: base - haut, l: epTronc, h: haut, debout: true }];
  for (const cote of [-1, 1]) {
    const g = graine * 3 + cote; // un tirage différent pour chaque bras
    if (hasard(g + 50) < 0.2) continue;
    const coude = base - haut * (0.3 + 0.25 * hasard(g + 60)); // le bas du bras
    const monte = haut * (0.2 + 0.15 * hasard(g + 70));        // de combien il monte
    const milieuBras = x + cote * (epTronc / 2 + 7 * t);       // le milieu du bout qui monte
    morceaux.push({
      x: cote < 0 ? milieuBras - epBras / 2 : x, y: coude - epBras,
      l: Math.abs(milieuBras - x) + epBras / 2, h: epBras, debout: false,
    });
    morceaux.push({ x: milieuBras - epBras / 2, y: coude - monte, l: epBras, h: monte, debout: true });
  }
  return morceaux;
}

// Remplit tous les morceaux d'un coup, avec la couleur en cours
function remplirMorceaux(morceaux) {
  ctx.beginPath();
  for (const m of morceaux) ctx.roundRect(m.x, m.y, m.l, m.h, Math.min(m.l, m.h) / 2);
  ctx.fill();
}

// x = milieu du tronc, y = pied du cactus
function dessinerCactus(x, y, graine) {
  const t = 1 + hasard(graine) * 0.25; // entre 80 et 100 px de haut
  const morceaux = morceauxCactus(x, y, t, graine);

  ctx.fillStyle = "#3d7a34";
  remplirMorceaux(morceaux);

  for (const m of morceaux) {
    if (!m.debout) continue;
    // Le côté éclairé, à gauche
    ctx.fillStyle = "#5fa64b";
    ctx.fillRect(m.x + m.l * 0.2, m.y + m.l / 2, m.l * 0.25, m.h - m.l);
    // Les épines : des petits traits clairs qui dépassent des deux côtés
    ctx.fillStyle = "#ece6b8";
    for (let e = m.y + 6; e < m.y + m.h - 6; e += 9) {
      ctx.fillRect(m.x - 2, e, 3, 1.5);
      ctx.fillRect(m.x + m.l - 1, e + 4, 3, 1.5);
    }
  }

  // Une fleur rose en haut du tronc, sur un cactus sur trois environ
  if (hasard(graine + 30) < 0.35) {
    const haut = morceaux[0].y;
    ctx.fillStyle = "#f06292";
    ellipse(x - 4, haut + 1, 4, 3);
    ellipse(x + 4, haut + 1, 4, 3);
    ellipse(x, haut - 2, 4, 4);
    ctx.fillStyle = "#ffd54f";
    ellipse(x, haut, 2, 2);
  }
}

// x = milieu du tronc, y = pied de l'arbre
function dessinerArbre(x, y, graine) {
  const t = 0.85 + hasard(graine) * 0.3; // taille : entre 85 % et 115 %
  const haut = y - 50 * t;               // haut du tronc

  // Tronc, avec un côté plus sombre
  ctx.fillStyle = "#6b4520";
  ctx.fillRect(x - 6, haut, 12, y - haut);
  ctx.fillStyle = "#523416";
  ctx.fillRect(x + 2, haut, 4, y - haut);

  // Feuillage : des boules de vert, de la plus sombre à la plus claire
  ctx.fillStyle = "#2f7d2a";
  ellipse(x, haut - 14 * t, 34 * t, 26 * t);
  ellipse(x - 20 * t, haut + 2, 20 * t, 16 * t);
  ellipse(x + 20 * t, haut + 2, 20 * t, 16 * t);
  ctx.fillStyle = "#3f9e34";
  ellipse(x - 6 * t, haut - 20 * t, 24 * t, 18 * t);
  ctx.fillStyle = "#62c94a";
  ellipse(x - 12 * t, haut - 28 * t, 10 * t, 7 * t);
}

// x = milieu du tronc, y = pied du sapin
function dessinerSapin(x, y, graine) {
  const t = 0.9 + hasard(graine) * 0.25; // entre 100 et 125 px de haut

  ctx.fillStyle = "#5d4030";
  ctx.fillRect(x - 5 * t, y - 16 * t, 10 * t, 16 * t);

  // Trois étages, du plus large en bas au plus petit en haut : chacun cache la pointe de celui du dessous
  for (const [pointe, bas, demi] of [[64, 12, 36], [88, 36, 29], [110, 62, 21]]) {
    const haut = y - pointe * t;
    ctx.fillStyle = "#2f6b57";
    triangle(x, haut, x - demi * t, y - bas * t, x + demi * t, y - bas * t);
    ctx.fillStyle = "#24543f"; // le côté à l'ombre, à droite
    triangle(x, haut, x + demi * 0.3 * t, y - bas * t, x + demi * t, y - bas * t);
    ctx.fillStyle = "#f4f9ff";
    calotteDeNeige(x, haut, demi * 0.62 * t, (pointe - bas) * 0.62 * t);
  }
}

// x = pied du tronc, y = le sol
function dessinerPalmier(x, y, graine) {
  const t = 1 + hasard(graine) * 0.2;              // entre 100 et 120 px de haut
  const sens = hasard(graine + 10) < 0.5 ? -1 : 1; // le côté où il penche
  const points = pointsTroncPalmier(x, y, t, sens);
  const sommet = points[points.length - 1];

  // Le tronc, avec des anneaux plus sombres
  ctx.fillStyle = "#a07a4a";
  remplirTronc(points);
  ctx.fillStyle = "#7d5a34";
  for (const p of points.slice(1, -1)) ctx.fillRect(p.x - p.l / 2, p.y - 1, p.l, 2.5);

  // Les palmes : les plus longues, derrière, sont les plus sombres.
  // Chacune est un peu plus longue ou plus courte que prévu : les palmiers ne se ressemblent pas tous.
  const verts = ["#2f7a2f", "#3f9a38", "#58b847"];
  PALMES.forEach(([longueur, tombe], k) => {
    ctx.fillStyle = verts[k];
    for (const cote of [-1, 1]) {
      const l = longueur * t * (0.9 + 0.2 * hasard(graine + k * 3 + cote));
      remplirPalme(sommet.x, sommet.y, cote, l, tombe * t);
    }
  });

  // Trois noix de coco, juste sous les palmes
  ctx.fillStyle = "#6d4a26";
  ellipse(sommet.x - 5, sommet.y + 7, 4.5, 4.5);
  ellipse(sommet.x + 5, sommet.y + 7, 4.5, 4.5);
  ellipse(sommet.x, sommet.y + 11, 4.5, 4.5);
}

// ---------- Centres Pokémon : dessinés derrière les personnages, ils ne bloquent personne ----------
function dessinerCentresPokemon() {
  for (const centre of centresPokemon) {
    if (centre.x + centre.l < camera.x || centre.x > camera.x + W) continue; // hors de l'écran
    dessinerCentrePokemon(centre);
  }
}

// Le dessin remplit la hitbox { x, y, l, h } du centre : toit rouge, murs blancs, porte vitrée au milieu
function dessinerCentrePokemon({ x, y, l, h }) {
  const milieu = x + l / 2;
  const bas = y + h;
  const hautMur = y + 34; // le toit s'arrête là, les murs commencent

  // Les murs blancs, un peu moins larges que le toit, avec une bande rouge en bas
  ctx.fillStyle = "#f4f1ea";
  ctx.fillRect(x + 6, hautMur, l - 12, bas - hautMur);
  ctx.fillStyle = "#d9d3c7"; // l'ombre du toit
  ctx.fillRect(x + 6, hautMur, l - 12, 6);
  ctx.fillStyle = "#d84343";
  ctx.fillRect(x + 6, bas - 10, l - 12, 10);

  // Le toit rouge
  ctx.fillStyle = "#e53935";
  ctx.fillRect(x, y + 6, l, hautMur - y - 6);
  ctx.fillStyle = "#ff7a6b"; // reflet en haut
  ctx.fillRect(x, y + 6, l, 4);
  ctx.fillStyle = "#9e1f1f"; // bord sombre en bas
  ctx.fillRect(x, hautMur - 5, l, 5);

  // Deux fenêtres, de chaque côté de la porte
  vitre(x + 20, hautMur + 22, 30, 24);
  vitre(x + l - 50, hautMur + 22, 30, 24);

  // La porte vitrée à deux battants, posée sur le sol
  vitre(milieu - 20, bas - 48, 40, 48);
  ctx.fillStyle = "#5b6470";
  ctx.fillRect(milieu - 1, bas - 48, 2, 48);

  // L'emblème Poké Ball au milieu du toit
  const cy = y + 20;
  ctx.fillStyle = "#2b2b2b";
  ellipse(milieu, cy, 16, 16); // le contour
  ctx.fillStyle = "#f4f1ea";
  ellipse(milieu, cy, 14, 14); // la moitié blanche, en bas
  ctx.fillStyle = "#e53935";
  ctx.beginPath();
  ctx.arc(milieu, cy, 14, Math.PI, 0); // la moitié rouge, en haut
  ctx.fill();
  ctx.fillStyle = "#2b2b2b";
  ctx.fillRect(milieu - 14, cy - 1.5, 28, 3); // la bande noire
  ellipse(milieu, cy, 5.5, 5.5);
  ctx.fillStyle = "#f4f1ea";
  ellipse(milieu, cy, 3.5, 3.5); // le bouton
}

// Une vitre bleu clair dans un cadre gris, avec un reflet dans le coin en haut à gauche
function vitre(x, y, l, h) {
  ctx.fillStyle = "#5b6470";
  ctx.fillRect(x - 2, y - 2, l + 4, h + 4);
  ctx.fillStyle = "#9fd8f5";
  ctx.fillRect(x, y, l, h);
  ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
  triangle(x, y, x + l * 0.5, y, x, y + h * 0.5);
}

// ---------- Décor ----------
function dessinerDecor() {
  const c1 = Math.floor(camera.x / TILE);
  const c2 = c1 + Math.ceil(W / TILE) + 1;
  for (let r = 0; r < grille.length; r++) {
    for (let c = c1; c <= c2; c++) {
      const t = grille[r][c];
      if (!t || t === " ") continue;
      const rebond = rebonds[c + "," + r];
      const dy = rebond !== undefined ? -Math.sin((rebond / 0.2) * Math.PI) * 8 : 0;
      dessinerTuile(t, c * TILE, r * TILE + dy, c, r);
    }
  }
}

function dessinerTuile(t, x, y, c, r) {
  switch (t) {
    case "#": {
      ctx.fillStyle = "#a0602f";
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = "#86491f";
      const h = hasard(c * 7 + r * 13);
      ctx.fillRect(x + 4 + h * 8, y + 14, 4, 4);
      ctx.fillRect(x + 18, y + 22 - h * 6, 5, 4);
      if (!estSolide(tuileA(c, r - 1))) {
        // herbe sur le dessus
        ctx.fillStyle = "#3f9e34";
        ctx.fillRect(x, y, TILE, 10);
        ctx.fillRect(x + 5, y + 10, 4, 3);
        ctx.fillRect(x + 20, y + 10, 5, 4);
        ctx.fillStyle = "#62c94a";
        ctx.fillRect(x, y, TILE, 5);
      }
      break;
    }
    case "R": {
      // Roche de grotte : sert de sol, de mur et de plafond
      ctx.fillStyle = "#7a4e2c";
      ctx.fillRect(x, y, TILE, TILE);
      const h = hasard(c * 7 + r * 13);
      ctx.fillStyle = "#653f22";
      ctx.fillRect(x + 3 + h * 10, y + 9 + h * 5, 7, 5);
      ctx.fillRect(x + 18 - h * 4, y + 21, 8, 5);
      ctx.fillStyle = "#8f6038";
      ctx.fillRect(x + 20 - h * 6, y + 7 + h * 4, 5, 3);
      if (r > 0 && !estSolide(tuileA(c, r - 1))) {
        // on peut marcher dessus : bord clair
        ctx.fillStyle = "#a8774a";
        ctx.fillRect(x, y, TILE, 5);
      }
      if (r < grille.length - 1 && !estSolide(tuileA(c, r + 1))) {
        // dessous du plafond : bord sombre
        ctx.fillStyle = "#4f3119";
        ctx.fillRect(x, y + TILE - 5, TILE, 5);
      }
      break;
    }
    case "S": {
      // Sable du désert : sert de sol et de dunes, comme # mais sans herbe
      ctx.fillStyle = "#d9a556";
      ctx.fillRect(x, y, TILE, TILE);
      const h = hasard(c * 7 + r * 13);
      ctx.fillStyle = "#bf8c40"; // des grains plus sombres
      ctx.fillRect(x + 4 + h * 10, y + 13 + h * 6, 3, 3);
      ctx.fillRect(x + 20 - h * 6, y + 25, 3, 3);
      ctx.fillRect(x + 14, y + 8 + h * 12, 2, 2);
      ctx.fillStyle = "#ecc67c"; // et d'autres plus clairs
      ctx.fillRect(x + 24 - h * 8, y + 17 - h * 4, 3, 2);
      if (!estSolide(tuileA(c, r - 1))) {
        // on peut marcher dessus : sable clair, avec des rides creusées par le vent
        ctx.fillStyle = "#f2d28a";
        ctx.fillRect(x, y, TILE, 6);
        ctx.fillStyle = "#c69445";
        ctx.fillRect(x + 2 + h * 6, y + 8, 10, 2);
        ctx.fillRect(x + 18 - h * 4, y + 11, 9, 2);
      }
      break;
    }
    case "N": {
      // Neige : sert de sol, de marches et de plateformes, comme # mais sans herbe.
      // Bleutée à l'ombre, pour qu'on la distingue bien des collines blanches du fond
      ctx.fillStyle = "#8fb2d3";
      ctx.fillRect(x, y, TILE, TILE);
      const h = hasard(c * 7 + r * 13);
      ctx.fillStyle = "#7a9fc4"; // des creux plus sombres
      ctx.fillRect(x + 3 + h * 10, y + 20 - h * 4, 7, 3);
      ctx.fillStyle = "#b4cfe6"; // et des éclats de glace plus clairs
      ctx.fillRect(x + 21 - h * 6, y + 25, 5, 2);
      ctx.fillRect(x + 22 - h * 10, y + 15 + h * 5, 2, 2);
      if (!estSolide(tuileA(c, r - 1))) {
        // on peut marcher dessus : neige fraîche, qui déborde un peu plus bas par endroits
        ctx.fillStyle = "#dbe9f5";
        ctx.fillRect(x, y, TILE, 10);
        ctx.fillRect(x + 3 + h * 4, y + 10, 8, 4);
        ctx.fillRect(x + 19 + h * 4, y + 10, 6, 2);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(x, y, TILE, 6);
      }
      break;
    }
    case "~": {
      // L'eau, derrière les Pokémon (voir « L'eau » plus bas) : de plus en plus foncée vers le fond
      const profondeur = profondeurEau(c, r);
      ctx.fillStyle = COULEURS_EAU[Math.min(profondeur, COULEURS_EAU.length - 1)];
      cheminEau(x, y, profondeur === 0);
      ctx.fill();
      break;
    }
    case "X":
      ctx.fillStyle = "#8b919c";
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = "#b3b9c3";
      ctx.fillRect(x, y, TILE, 4);
      ctx.fillRect(x, y, 4, TILE);
      ctx.fillStyle = "#5e636c";
      ctx.fillRect(x, y + TILE - 4, TILE, 4);
      ctx.fillRect(x + TILE - 4, y, 4, TILE);
      break;
    case "B":
      ctx.fillStyle = "#c8642c";
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = "#7c3512";
      ctx.fillRect(x, y, TILE, 2);
      ctx.fillRect(x, y + 10, TILE, 2);
      ctx.fillRect(x, y + 21, TILE, 2);
      ctx.fillRect(x, y + TILE - 2, TILE, 2);
      ctx.fillRect(x + 15, y + 2, 2, 8);
      ctx.fillRect(x + 6, y + 12, 2, 9);
      ctx.fillRect(x + 24, y + 12, 2, 9);
      ctx.fillRect(x + 15, y + 23, 2, 7);
      break;
    case "?": {
      ctx.fillStyle = "#b5781a";
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = "#f2b630";
      ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
      ctx.fillStyle = "#b5781a";
      for (const [a, b] of [[5, 5], [25, 5], [5, 25], [25, 25]]) ctx.fillRect(x + a, y + b, 2, 2);
      const brillance = 0.7 + 0.3 * Math.sin(temps * 5);
      ctx.fillStyle = `rgba(255, 255, 255, ${brillance})`;
      triangle(x + 16, y + 7, x + 24, y + 16, x + 8, y + 16);
      triangle(x + 8, y + 16, x + 24, y + 16, x + 16, y + 25);
      break;
    }
    case "U":
      ctx.fillStyle = "#6b4520";
      ctx.fillRect(x, y, TILE, TILE);
      ctx.fillStyle = "#8a5a2b";
      ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
      ctx.fillStyle = "#6b4520";
      for (const [a, b] of [[5, 5], [25, 5], [5, 25], [25, 25]]) ctx.fillRect(x + a, y + b, 2, 2);
      break;
    case "^":
      ctx.fillStyle = "#d5d9e0";
      ctx.strokeStyle = "#6b707a";
      ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.moveTo(x + i * 16 + 1, y + TILE);
        ctx.lineTo(x + i * 16 + 8, y + 10);
        ctx.lineTo(x + i * 16 + 15, y + TILE);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
  }
}

// ---------- L'eau (~) ----------
// Elle se dessine en deux fois, pour que les Pokémon qui sont dedans aient l'air d'y être plongés :
//   - derrière eux, avec le décor (dessinerTuile) : l'eau elle-même, de plus en plus foncée vers le fond ;
//   - devant eux, après les Pokémon (dessinerEau) : un voile bleu transparent, l'écume et les reflets de la surface.
// La case du haut (celle qui n'a pas d'eau au-dessus d'elle) est la surface : l'eau n'y commence
// qu'un peu plus bas, et son bord ondule.
const COULEURS_EAU = ["#58c4e4", "#3aa9d8", "#2790c6"]; // la surface, puis une case plus bas, puis tout le fond

// Le nombre de cases d'eau au-dessus de la case (c, r) : 0 pour la surface
function profondeurEau(c, r) {
  let profondeur = 0;
  while (estEau(tuileA(c, r - profondeur - 1))) profondeur++;
  return profondeur;
}

// À la surface, de combien de pixels l'eau commence sous le haut de la case, à l'abscisse px du niveau :
// en moyenne CREUX_SURFACE_EAU (collisions.js), c'est là que l'eau commence à toucher les Pokémon.
// Deux vagues de rythmes différents qui s'ajoutent : la surface a l'air moins régulière.
// Elle ne dépend que de px : d'une case à l'autre, les vagues se suivent sans marche.
function creuxVague(px) {
  return CREUX_SURFACE_EAU + 2 * Math.sin(temps * 2 + px * 0.045) + Math.sin(temps * 3.3 - px * 0.11);
}

// Prépare le contour de l'eau d'une case (x, y : son coin en haut à gauche) :
// un carré, sauf à la surface, où le haut suit les vagues
function cheminEau(x, y, surface) {
  ctx.beginPath();
  if (surface) {
    for (let i = 0; i <= TILE; i += 4) ctx.lineTo(x + i, y + creuxVague(x + i));
  } else {
    ctx.moveTo(x, y);
    ctx.lineTo(x + TILE, y);
  }
  ctx.lineTo(x + TILE, y + TILE);
  ctx.lineTo(x, y + TILE);
  ctx.closePath();
}

// Devant les Pokémon (main.js) : le voile bleu sur ce qui est sous l'eau, l'écume et les reflets de la surface
function dessinerEau() {
  const c1 = Math.floor(camera.x / TILE);
  const c2 = c1 + Math.ceil(W / TILE) + 1;
  for (let r = 0; r < grille.length; r++) {
    for (let c = c1; c <= c2; c++) {
      if (!estEau(grille[r][c])) continue;
      const x = c * TILE;
      const y = r * TILE;
      const surface = !estEau(tuileA(c, r - 1));
      ctx.fillStyle = "rgba(60, 170, 230, 0.35)";
      cheminEau(x, y, surface);
      ctx.fill();
      if (!surface) continue;

      // L'écume : un trait blanc qui suit les vagues
      ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= TILE; i += 4) ctx.lineTo(x + i, y + creuxVague(x + i));
      ctx.stroke();

      // Un reflet juste sous la surface, qui s'allume et s'éteint
      const h = hasard(c * 7 + r * 13);
      const eclat = Math.max(0, Math.sin(temps * 2.5 + h * 20));
      if (eclat === 0) continue;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.6 * eclat})`;
      ctx.fillRect(x + 4 + h * 16, y + 12 + h * 6, 8, 2);
    }
  }
}
