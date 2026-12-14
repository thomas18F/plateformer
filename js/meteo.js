// =====================================================
//  La météo : la pluie sur les niveaux qui ont « meteo: "pluie" » (niveau.js),
//  et celle qu'amène une capacité de météo (danse pluie, dans CAPACITES)
// =====================================================

// Le temps qu'il fait vient de deux endroits :
//   - le niveau lui-même (« meteo » dans niveau.js) : sans rien, il fait beau ;
//   - une capacité de météo (danse pluie) : pendant sa « duree », elle remplace celle du niveau (voir changerMeteo).
// La pluie n'arrive pas d'un coup : sa force monte peu à peu de 0 à 1 (le ciel s'assombrit, les gouttes se multiplient),
// et redescend de même quand elle s'arrête.
//
// La pluie est faite de deux couches :
//   - au loin, derrière le décor : des traits fins et pâles qui défilent lentement (comme les collines).
//     Ils ne touchent rien : ils sont calculés à partir de l'heure, sans rien retenir (dessinerPluieLointaine).
//   - tout près, devant le décor et les Pokémon : de vraies gouttes, qui tombent dans le niveau
//     et éclaboussent quand elles touchent une case solide (sol, bloc, brique…). Elles ne font rien aux Pokémon.

const VENT_PLUIE = -90;           // vitesse de côté des gouttes (px/s) : négatif = elles partent vers la gauche
const VITESSE_PLUIE = 750;        // vitesse de chute moyenne des gouttes proches (px/s)
const DENSITE_PLUIE = 0.8;        // gouttes proches qui naissent chaque seconde, pour chaque px de largeur (quand la pluie est à fond)
const DUREE_ECLABOUSSURE = 0.25;  // secondes que dure une éclaboussure
const DUREE_FONDU_PLUIE = 2;      // secondes que met la pluie pour arriver à fond, ou pour s'arrêter
const MARGE_PLUIE = 300;          // les gouttes naissent aussi un peu en dehors de l'écran (px),
                                  // pour qu'il pleuve déjà là où la caméra va arriver

let meteoLancee = null; // la météo amenée par une capacité (danse pluie) : { nom, tempsRestant }, ou null s'il n'y en a pas
let forcePluie = 0;     // de 0 (pas une goutte) à 1 (pluie à fond)
let gouttes = [];       // les gouttes proches : { x, y, vy } (le bas de la goutte, en px dans le niveau)
let eclaboussures = []; // { x, y, t } : là où une goutte s'est écrasée, et le temps qu'il lui reste
let horlogePluie = 0;   // avance seulement quand le jeu avance : en pause, les deux couches s'arrêtent ensemble
let gouttesEnAttente = 0; // les morceaux de goutte pas encore nés (on ne fait naître que des gouttes entières)

// Le temps qu'il fait en ce moment : celui d'une capacité de météo s'il y en a une, sinon celui du niveau
function meteoActuelle() {
  if (meteoLancee) return meteoLancee.nom;
  return NIVEAUX[numeroNiveau].meteo || "beau";
}

function ilPleut() {
  return meteoActuelle() === "pluie";
}

// La pluie renforce les capacités Eau et atténue les capacités Feu.
function multiplicateurMeteo(typeAttaque) {
  if (!ilPleut()) return 1;
  if (typeAttaque === "eau") return 1.1;
  if (typeAttaque === "feu") return 0.9;
  return 1;
}

// En arrivant dans un niveau (chargerNiveau) : on oublie la pluie du niveau d'avant, et la danse pluie s'arrête.
// S'il pleut ici, la pluie est déjà à fond, et on la fait tomber une seconde en avance
// pour que l'écran soit déjà plein de gouttes.
function preparerMeteo() {
  meteoLancee = null;
  gouttes = [];
  eclaboussures = [];
  gouttesEnAttente = 0;
  forcePluie = ilPleut() ? 1 : 0;
  if (forcePluie === 0) return;
  for (let i = 0; i < 60; i++) majMeteo(1 / 60);
}

// Une capacité de météo (« meteo » et « duree » dans CAPACITES) : il fait ce temps-là sur tout le niveau
// pendant « duree » secondes, puis le niveau reprend le sien. Relancée avant la fin, elle repart pour toute sa durée.
// Pour l'instant, la seule météo du jeu est la pluie.
function changerMeteo(utilisateur, capacite) {
  meteoLancee = { nom: capacite.meteo, tempsRestant: capacite.duree };
  ajouterTexte(milieuX(utilisateur), utilisateur.y - 28, "Il pleut !", COULEUR_PLUIE);
  sons.pluie();
}

function majMeteo(dt) {
  // La danse pluie s'use ; à la fin, le niveau reprend sa propre météo
  if (meteoLancee) {
    meteoLancee.tempsRestant -= dt;
    if (meteoLancee.tempsRestant <= 0) meteoLancee = null;
  }

  // La force de la pluie monte vers 1 quand il pleut, et redescend vers 0 sinon
  const pas = dt / DUREE_FONDU_PLUIE;
  forcePluie = ilPleut() ? Math.min(1, forcePluie + pas) : Math.max(0, forcePluie - pas);
  if (forcePluie === 0 && gouttes.length === 0 && eclaboussures.length === 0) return; // il fait beau : rien à faire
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

  // Elles tombent ; celles qui touchent une case solide éclaboussent sur le dessus de la case
  for (const g of gouttes) {
    g.x += VENT_PLUIE * dt;
    g.y += g.vy * dt;
    const r = Math.floor(g.y / TILE);
    const ligne = grille[r]; // rien au-dessus du niveau, ni à côté : pas de murs invisibles pour la pluie
    if (ligne && estSolide(ligne[Math.floor(g.x / TILE)])) {
      g.finie = true;
      // Elle éclabousse si elle arrive par le dessus de la case ;
      // si elle tape le côté d'un mur (poussée par le vent), elle disparaît sans bruit.
      const avant = g.y - g.vy * dt;
      if (avant < r * TILE) eclaboussures.push({ x: g.x, y: r * TILE, t: DUREE_ECLABOUSSURE });
    }
  }
  // On oublie celles qui se sont écrasées, qui sont tombées dans un trou ou que la caméra a laissées loin derrière
  gouttes = gouttes.filter((g) => !g.finie && g.y < hauteurNiveau && Math.abs(g.x - (camera.x + W / 2)) < W / 2 + MARGE_PLUIE * 2);

  for (const e of eclaboussures) e.t -= dt;
  eclaboussures = eclaboussures.filter((e) => e.t > 0);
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

// Le reste de a divisé par b, toujours entre 0 et b (même quand a est négatif, contrairement à %)
function modulo(a, b) {
  return ((a % b) + b) % b;
}
