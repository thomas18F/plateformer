// =====================================================
//  La météo : la pluie, la tempête de sable ou la neige sur les niveaux qui ont « meteo: "pluie" »,
//  « meteo: "tempete-sable" » ou « meteo: "neige" » (niveau.js), et celle qu'amène une capacité de météo
//  (danse pluie, tempête de sable ou chute de neige, dans CAPACITES)
// =====================================================

// Le temps qu'il fait vient de deux endroits :
//   - le niveau lui-même (« meteo » dans niveau.js) : sans rien, il fait beau ;
//   - une capacité de météo (danse pluie, tempête de sable, chute de neige) : pendant sa « duree », elle remplace celle du niveau (voir changerMeteo).
// La pluie n'arrive pas d'un coup : sa force monte peu à peu de 0 à 1 (le ciel s'assombrit, les gouttes se multiplient),
// et redescend de même quand elle s'arrête. La tempête de sable et la neige ont chacune leur propre force :
// quand une météo en remplace une autre, la première s'en va pendant que la seconde arrive.
//
// La pluie est faite de deux couches :
//   - au loin, derrière le décor : des traits fins et pâles qui défilent lentement (comme les collines).
//     Ils ne touchent rien : ils sont calculés à partir de l'heure, sans rien retenir (dessinerPluieLointaine).
//   - tout près, devant le décor et les Pokémon : de vraies gouttes, qui tombent dans le niveau
//     et éclaboussent quand elles touchent une case solide (sol, bloc, brique…). Elles ne font rien aux Pokémon.
//
// La tempête de sable a aussi deux couches, l'une derrière le décor (dessinerTempeteLointaine), l'autre devant tout
// le niveau (dessinerTempete). Chacune a un voile de sable, des nuages de poussière et des grains emportés par le vent.
// Rien n'y touche rien : tout est calculé à partir du chemin parcouru par le vent, comme la pluie au loin.
// Elle ne blesse personne.
//
// La neige marche comme la tempête de sable, mais avec trois couches de flocons (COUCHES_NEIGE) : deux derrière
// le niveau (dessinerNeigeLointaine), une devant (dessinerNeige). Ils descendent doucement en se balançant.
// Plus une couche est proche, plus ses flocons sont gros, rapides et rares : c'est ce qui donne la profondeur.
// Elle ne blesse personne non plus.
//
// Chaque météo change les dégâts de certaines capacités (multiplicateurMeteo).

const VENT_PLUIE = -90;           // vitesse de côté des gouttes (px/s) : négatif = elles partent vers la gauche
const VITESSE_PLUIE = 750;        // vitesse de chute moyenne des gouttes proches (px/s)
const DENSITE_PLUIE = 0.8;        // gouttes proches qui naissent chaque seconde, pour chaque px de largeur (quand la pluie est à fond)
const DUREE_ECLABOUSSURE = 0.25;  // secondes que dure une éclaboussure
const DUREE_FONDU_METEO = 2;      // secondes que met une météo pour arriver à fond, ou pour s'arrêter
const MARGE_PLUIE = 300;          // les gouttes naissent aussi un peu en dehors de l'écran (px),
                                  // pour qu'il pleuve déjà là où la caméra va arriver
const VENT_SABLE = -650;          // vitesse moyenne des grains de sable proches (px/s) : négatif = vers la gauche, comme la pluie
const GRAINS_SABLE = 170;         // grains proches à l'écran (quand la tempête est à fond)
const VENT_NEIGE = -0.4;          // de combien les flocons vont de côté quand ils descendent de 1 px : négatif = vers la gauche, comme la pluie
// Les couches de flocons, de la plus lointaine à la plus proche :
//   nombre    : flocons à l'écran (quand la neige est à fond)
//   rayon     : celui d'un flocon moyen (px) ;   vitesse : sa vitesse de chute (px/s)
//               Les flocons d'une couche vont de 80 % à 120 % de ces deux valeurs. Garde un grand écart d'une couche à l'autre
//               (le double, par exemple) : si leurs tailles ou leurs vitesses se mélangent, on ne voit plus qu'une seule couche.
//   parallaxe : 1 = elle défile avec le niveau ; moins = elle a l'air plus loin, plus = elle a l'air plus près que lui
//   opacite   : de 0 (invisible) à 1 ;   graine : change le tirage au hasard, pour que les couches ne se ressemblent pas
const COUCHES_NEIGE = {
  loin:   { nombre: 1000, rayon: 0.9, vitesse: 20,  parallaxe: 0.2, opacite: 0.55, graine: 8000 },
  milieu: { nombre: 70,  rayon: 1.6, vitesse: 50,  parallaxe: 0.6, opacite: 0.8,  graine: 9000 },
  pres:   { nombre: 24,  rayon: 3.5, vitesse: 130, parallaxe: 1.3, opacite: 0.85, graine: 10000 },
};

let meteoLancee = null; // la météo amenée par une capacité (danse pluie, tempête de sable, chute de neige) : { nom, tempsRestant }, ou null s'il n'y en a pas
let forcePluie = 0;     // de 0 (pas une goutte) à 1 (pluie à fond)
let gouttes = [];       // les gouttes proches : { x, y, vy } (le bas de la goutte, en px dans le niveau)
let eclaboussures = []; // { x, y, t } : là où une goutte s'est écrasée, et le temps qu'il lui reste
let horlogePluie = 0;   // avance seulement quand le jeu avance : en pause, les deux couches s'arrêtent ensemble
let gouttesEnAttente = 0; // les morceaux de goutte pas encore nés (on ne fait naître que des gouttes entières)
let forceTempete = 0;   // de 0 (pas un grain) à 1 (tempête de sable à fond)
let horlogeTempete = 0; // comme horlogePluie : en pause, le sable s'arrête
let cheminSable = 0;    // le chemin parcouru par le vent depuis le début (px) : il avance plus vite pendant les bourrasques
let forceNeige = 0;     // de 0 (pas un flocon) à 1 (neige à fond)
let horlogeNeige = 0;   // comme horlogePluie : en pause, les flocons s'arrêtent

// Quand une capacité amène une météo : le texte au-dessus du Pokémon qui la lance, sa couleur, et le son
const ANNONCES_METEO = {
  "pluie": { texte: "Il pleut !", couleur: COULEUR_PLUIE, son: sons.pluie },
  "tempete-sable": { texte: "Tempête de sable !", couleur: COULEUR_SABLE, son: sons.tempeteSable },
  "neige": { texte: "Il neige !", couleur: COULEUR_NEIGE, son: sons.neige },
};

// Le temps qu'il fait en ce moment : celui d'une capacité de météo s'il y en a une, sinon celui du niveau
function meteoActuelle() {
  if (meteoLancee) return meteoLancee.nom;
  return NIVEAUX[numeroNiveau].meteo || "beau";
}

function ilPleut() {
  return meteoActuelle() === "pluie";
}

function tempeteDeSable() {
  return meteoActuelle() === "tempete-sable";
}

function ilNeige() {
  return meteoActuelle() === "neige";
}

// Le multiplicateur des dégâts d'une capacité de ce type avec le temps qu'il fait (MULTIPLICATEURS_METEO dans reglages.js)
function multiplicateurMeteo(typeAttaque) {
  return MULTIPLICATEURS_METEO[meteoActuelle()]?.[typeAttaque] ?? 1; // absent de la table, ou beau temps : ×1
}

// En arrivant dans un niveau (chargerNiveau) : on oublie la pluie du niveau d'avant, et la météo lancée par une capacité s'arrête.
// S'il pleut ici, la pluie est déjà à fond, et on la fait tomber une seconde en avance
// pour que l'écran soit déjà plein de gouttes. La tempête de sable et la neige, elles aussi, sont déjà à fond.
function preparerMeteo() {
  meteoLancee = null;
  gouttes = [];
  eclaboussures = [];
  gouttesEnAttente = 0;
  forceTempete = tempeteDeSable() ? 1 : 0;
  forceNeige = ilNeige() ? 1 : 0;
  forcePluie = ilPleut() ? 1 : 0;
  if (forcePluie === 0) return;
  for (let i = 0; i < 60; i++) majMeteo(1 / 60);
}

// Une capacité de météo (« meteo » et « duree » dans CAPACITES) : il fait ce temps-là sur tout le niveau
// pendant « duree » secondes, puis le niveau reprend le sien. Relancée avant la fin, elle repart pour toute sa durée.
// Une seule météo à la fois : la dernière lancée remplace l'autre.
function changerMeteo(utilisateur, capacite) {
  meteoLancee = { nom: capacite.meteo, tempsRestant: capacite.duree };
  const annonce = ANNONCES_METEO[capacite.meteo];
  ajouterTexte(milieuX(utilisateur), utilisateur.y - 28, annonce.texte, annonce.couleur);
  annonce.son();
}

function majMeteo(dt) {
  // La météo lancée par une capacité s'use ; à la fin, le niveau reprend sa propre météo
  if (meteoLancee) {
    meteoLancee.tempsRestant -= dt;
    if (meteoLancee.tempsRestant <= 0) meteoLancee = null;
  }
  majPluie(dt);
  majTempete(dt);
  majNeige(dt);
}

// La force d'une météo après « dt » secondes de plus : elle monte vers 1 s'il fait ce temps-là, et redescend vers 0 sinon
function forceSuivante(force, active, dt) {
  const pas = dt / DUREE_FONDU_METEO;
  return active ? Math.min(1, force + pas) : Math.max(0, force - pas);
}

function majPluie(dt) {
  forcePluie = forceSuivante(forcePluie, ilPleut(), dt);
  if (forcePluie === 0 && gouttes.length === 0 && eclaboussures.length === 0) return; // il ne pleut pas : rien à faire
  horlogePluie += dt;

  // De nouvelles gouttes naissent juste au-dessus du haut de l'écran : plus la pluie est forte, plus il y en a
  const gauche = camera.x - MARGE_PLUIE;
  const largeur = W + 2 * MARGE_PLUIE;
  gouttesEnAttente += DENSITE_PLUIE * forcePluie * largeur * dt;
  while (gouttesEnAttente >= 1) {
    gouttesEnAttente -= 1;
    gouttes.push({
      x: gauche + Math.random() * largeur,
      y: -Math.random() * 40,
      vy: VITESSE_PLUIE * (0.85 + Math.random() * 0.3), // un peu plus ou moins vite : la pluie a l'air moins régulière
    });
  }

  // Elles tombent ; celles qui touchent une case solide ou de l'eau éclaboussent sur le dessus de la case
  for (const g of gouttes) {
    g.x += VENT_PLUIE * dt;
    g.y += g.vy * dt;
    const r = Math.floor(g.y / TILE);
    const ligne = grille[r]; // rien au-dessus du niveau, ni à côté : pas de murs invisibles pour la pluie
    const tuile = ligne && ligne[Math.floor(g.x / TILE)];
    if (estSolide(tuile) || estEau(tuile)) {
      g.finie = true;
      // Elle éclabousse si elle arrive par le dessus de la case (sur l'eau : à la surface, dans le creux des vagues) ;
      // si elle tape le côté d'un mur (poussée par le vent), elle disparaît sans bruit.
      const avant = g.y - g.vy * dt;
      const impact = estEau(tuile) ? r * TILE + creuxVague(g.x) : r * TILE;
      if (avant < r * TILE) eclaboussures.push({ x: g.x, y: impact, t: DUREE_ECLABOUSSURE });
    }
  }
  // On oublie celles qui se sont écrasées, qui sont tombées dans un trou ou que la caméra a laissées loin derrière
  gouttes = gouttes.filter((g) => !g.finie && g.y < hauteurNiveau && Math.abs(g.x - (camera.x + W / 2)) < W / 2 + MARGE_PLUIE * 2);

  for (const e of eclaboussures) e.t -= dt;
  eclaboussures = eclaboussures.filter((e) => e.t > 0);
}

function majTempete(dt) {
  forceTempete = forceSuivante(forceTempete, tempeteDeSable(), dt);
  if (forceTempete === 0) return;
  horlogeTempete += dt;
  // Le vent souffle par bourrasques : entre la moitié et une fois et demie sa vitesse moyenne.
  // Deux vagues de rythmes différents : les bourrasques ont l'air irrégulières.
  const bourrasque = 1 + 0.35 * Math.sin(horlogeTempete * 0.9) + 0.15 * Math.sin(horlogeTempete * 2.3);
  cheminSable += VENT_SABLE * bourrasque * dt;
}

function majNeige(dt) {
  forceNeige = forceSuivante(forceNeige, ilNeige(), dt);
  if (forceNeige > 0) horlogeNeige += dt;
}

// ---------- Dessin ----------

// Juste après le fond (dans l'écran, pas dans le niveau) : le ciel s'assombrit et il pleut au loin,
// d'autant plus que la pluie est forte
function dessinerPluieLointaine() {
  if (forcePluie === 0) return;

  // Un temps gris : les couleurs du fond perdent leur éclat, puis s'assombrissent un peu
  ctx.save();
  ctx.globalCompositeOperation = "saturation"; // garde la lumière de chaque couleur, mais lui retire sa vivacité
  ctx.globalAlpha = 0.55 * forcePluie;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  ctx.fillStyle = `rgba(35, 45, 70, ${0.35 * forcePluie})`;
  ctx.fillRect(0, 0, W, H);

  // Des traits fins qui tombent moins vite et défilent moins vite que le niveau : ils ont l'air plus loin.
  // Chaque trait i a sa place et sa vitesse, tirées au hasard une fois pour toutes (hasard dans dessin-decor.js) ;
  // quand il sort de l'écran par le bas ou par un côté, il revient de l'autre côté.
  // Quand la pluie commence, seuls les premiers traits de la liste tombent, puis de plus en plus.
  ctx.strokeStyle = "rgba(200, 215, 240, 0.3)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  const nombre = Math.round(160 * forcePluie);
  for (let i = 0; i < nombre; i++) {
    const vitesse = VITESSE_PLUIE * (0.45 + 0.15 * hasard(i + 2000));
    const x = modulo(hasard(i + 1000) * W + horlogePluie * VENT_PLUIE * 0.5 - camera.x * 0.3, W);
    const y = modulo(hasard(i + 3000) * H + horlogePluie * vitesse, H + 20) - 10;
    ctx.moveTo(x, y);
    ctx.lineTo(x - VENT_PLUIE * 0.5 * 0.03, y - vitesse * 0.03); // un trait dans le sens de la chute
  }
  ctx.stroke();
}

// Par-dessus tout le niveau (dans le niveau : la caméra est déjà appliquée) : les gouttes proches et leurs éclaboussures.
// Quand la pluie s'arrête, les dernières gouttes finissent de tomber.
function dessinerPluie() {
  // Chaque goutte est un trait, un peu plus long quand elle tombe vite. Tous les traits d'un coup : c'est plus rapide.
  ctx.strokeStyle = "rgba(215, 230, 255, 0.6)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const g of gouttes) {
    if (g.x < camera.x - 20 || g.x > camera.x + W + 20) continue; // hors de l'écran
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x - VENT_PLUIE * 0.02, g.y - g.vy * 0.02);
  }
  ctx.stroke();

  // Une éclaboussure : une petite flaque qui s'élargit, et deux gouttelettes qui sautent de chaque côté
  for (const e of eclaboussures) {
    const age = DUREE_ECLABOUSSURE - e.t;
    ctx.globalAlpha = e.t / DUREE_ECLABOUSSURE; // s'efface peu à peu
    ctx.fillStyle = "rgba(215, 230, 255, 0.7)";
    ellipse(e.x, e.y, 2 + age * 24, 1 + age * 6);
    const saut = -90 * age + 400 * age * age; // monte, puis retombe
    for (const cote of [-1, 1]) ctx.fillRect(e.x + cote * (3 + age * 50) - 1, e.y - 2 + saut, 2, 2);
  }
  ctx.globalAlpha = 1;
}

// Juste après le fond (dans l'écran, pas dans le niveau) : le sable cache presque le ciel, le soleil et les dunes au loin
function dessinerTempeteLointaine() {
  if (forceTempete === 0) return;
  const voile = ctx.createLinearGradient(0, 0, 0, H);
  voile.addColorStop(0, `rgba(196, 140, 72, ${0.8 * forceTempete})`);
  voile.addColorStop(1, `rgba(226, 178, 104, ${0.6 * forceTempete})`);
  ctx.fillStyle = voile;
  ctx.fillRect(0, 0, W, H);

  // Plus lents que ceux de devant, et ils défilent moins vite que le niveau : ils ont l'air plus loin
  dessinerNuagesSable(7, 0.3, 0.3, "150, 98, 45", 0.4, 4000);
  dessinerGrainsSable(130, 0.45, 0.3, 9, 1, "rgba(255, 228, 170, 0.45)", 5000);
}

// Par-dessus tout le niveau (dans l'écran, pas dans le niveau), mais sous le bandeau : un voile léger,
// des nuages de poussière et des grains rapides. Garde-les assez transparents : on doit toujours bien voir les ennemis et les tirs.
function dessinerTempete() {
  if (forceTempete === 0) return;
  ctx.fillStyle = `rgba(214, 160, 88, ${0.14 * forceTempete})`;
  ctx.fillRect(0, 0, W, H);
  dessinerNuagesSable(5, 0.75, 1, "232, 188, 116", 0.32, 6000);
  dessinerGrainsSable(GRAINS_SABLE, 1, 1, 16, 1.5, "rgba(255, 226, 160, 0.75)", 7000);
}

// Des grains de sable emportés par le vent : des petits traits presque couchés, qui ondulent un peu en hauteur.
//   vitesse   : 1 = celle du vent ;   parallaxe : 1 = ils défilent avec le niveau, moins = ils ont l'air plus loin
//   longueur, epaisseur : celles d'un trait (px), un peu différentes pour chaque grain
//   graine    : change le tirage au hasard, pour que les deux couches ne se ressemblent pas
// Comme la pluie au loin : chaque grain i a sa place et sa vitesse, et revient à droite quand il sort par la gauche.
// Quand la tempête commence, seuls les premiers grains de la liste volent, puis de plus en plus.
function dessinerGrainsSable(nombre, vitesse, parallaxe, longueur, epaisseur, couleur, graine) {
  const marge = 40; // ils sortent entièrement de l'écran avant de revenir de l'autre côté
  ctx.strokeStyle = couleur;
  ctx.lineWidth = epaisseur;
  ctx.beginPath();
  for (let i = 0; i < Math.round(nombre * forceTempete); i++) {
    const v = vitesse * (0.7 + 0.6 * hasard(i + graine));
    const x = modulo(hasard(i + graine + 200) * W + cheminSable * v - camera.x * parallaxe, W + 2 * marge) - marge;
    const y = hasard(i + graine + 400) * H + 10 * Math.sin(horlogeTempete * 3 + i);
    const lg = longueur * (0.5 + hasard(i + graine + 600));
    ctx.moveTo(x, y);
    ctx.lineTo(x + lg, y - lg * 0.12); // la traînée est derrière le grain, à droite et un peu plus haut
  }
  ctx.stroke();
}

// Des nuages de poussière aux bords flous, bien plus larges que hauts. Mêmes réglages que les grains ;
// « couleur » = « rouge, vert, bleu », « opacite » = celle du milieu du nuage (les bords sont transparents).
function dessinerNuagesSable(nombre, vitesse, parallaxe, couleur, opacite, graine) {
  const marge = 340; // la moitié de la largeur du plus grand nuage
  for (let i = 0; i < nombre; i++) {
    const v = vitesse * (0.8 + 0.4 * hasard(i + graine));
    const rayon = 200 + 140 * hasard(i + graine + 100);
    // Répartis à intervalles réguliers au départ : il y en a toujours quelques-uns à l'écran
    const x = modulo((i / nombre) * (W + 2 * marge) + cheminSable * v - camera.x * parallaxe, W + 2 * marge) - marge;
    const y = H * (0.1 + 0.85 * hasard(i + graine + 300)) + 14 * Math.sin(horlogeTempete * 0.8 + i * 2);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.35); // un rond aplati
    const flou = ctx.createRadialGradient(0, 0, 0, 0, 0, rayon);
    flou.addColorStop(0, `rgba(${couleur}, ${opacite * forceTempete})`);
    flou.addColorStop(1, `rgba(${couleur}, 0)`);
    ctx.fillStyle = flou;
    ellipse(0, 0, rayon, rayon);
    ctx.restore();
  }
}

// Juste après le fond (dans l'écran, pas dans le niveau) : le temps se couvre, et les flocons des deux premières couches
// tombent derrière le niveau : le sol, les blocs et les sapins les cachent.
// Le voile gris sert aussi à faire ressortir les flocons : sur les collines blanches, on ne les verrait pas.
function dessinerNeigeLointaine() {
  if (forceNeige === 0) return;
  ctx.fillStyle = `rgba(82, 104, 136, ${0.35 * forceNeige})`;
  ctx.fillRect(0, 0, W, H);
  dessinerFlocons(COUCHES_NEIGE.loin);
  dessinerFlocons(COUCHES_NEIGE.milieu);
}

// Par-dessus tout le niveau (dans l'écran, pas dans le niveau), mais sous le bandeau : les quelques gros flocons proches
function dessinerNeige() {
  if (forceNeige === 0) return;
  dessinerFlocons(COUCHES_NEIGE.pres);
}

// Les flocons ronds d'une couche de COUCHES_NEIGE, qui descendent en se balançant.
// Chaque flocon i a sa place et sa taille, et revient en haut (ou de l'autre côté) quand il sort de l'écran.
// Dans une couche, les plus gros tombent un peu plus vite.
// Quand la neige commence, seuls les premiers flocons de la liste tombent, puis de plus en plus.
function dessinerFlocons({ nombre, rayon, vitesse, parallaxe, opacite, graine }) {
  const marge = 30; // ils sortent entièrement de l'écran, même en se balançant, avant de revenir
  ctx.fillStyle = `rgba(255, 255, 255, ${opacite})`;
  ctx.beginPath(); // tous les flocons d'un coup : c'est plus rapide
  for (let i = 0; i < Math.round(nombre * forceNeige); i++) {
    const taille = 0.8 + 0.4 * hasard(i + graine); // de 80 % à 120 % d'un flocon moyen
    const chute = horlogeNeige * vitesse * taille; // le chemin descendu depuis le début (px)
    const balancement = 4 * rayon * Math.sin(horlogeNeige * (0.8 + 0.8 * hasard(i + graine + 200)) + i);
    const x = modulo(
      hasard(i + graine + 400) * (W + 2 * marge) + chute * VENT_NEIGE - camera.x * parallaxe,
      W + 2 * marge,
    ) - marge + balancement;
    const y = modulo(hasard(i + graine + 600) * (H + 2 * marge) + chute, H + 2 * marge) - marge;
    ajouterEllipse(x, y, rayon * taille, rayon * taille);
  }
  ctx.fill();
}

// Le reste de a divisé par b, toujours entre 0 et b (même quand a est négatif, contrairement à %)
function modulo(a, b) {
  return ((a % b) + b) % b;
}
