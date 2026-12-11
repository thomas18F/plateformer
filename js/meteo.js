// =====================================================
//  La météo : la pluie sur les niveaux qui ont « meteo: "pluie" » (niveau.js)
// =====================================================

// La pluie est faite de deux couches :
//   - au loin, derrière le décor : des traits fins et pâles qui défilent lentement (comme les collines).
//     Ils ne touchent rien : ils sont calculés à partir de l'heure, sans rien retenir (dessinerPluieLointaine).
//   - tout près, devant le décor et les Pokémon : de vraies gouttes, qui tombent dans le niveau
//     et éclaboussent quand elles touchent une case solide (sol, bloc, brique…). Elles ne font rien aux Pokémon.

const VENT_PLUIE = -90;           // vitesse de côté des gouttes (px/s) : négatif = elles partent vers la gauche
const VITESSE_PLUIE = 750;        // vitesse de chute moyenne des gouttes proches (px/s)
const DENSITE_PLUIE = 0.8;        // gouttes proches qui naissent chaque seconde, pour chaque px de largeur
const DUREE_ECLABOUSSURE = 0.25;  // secondes que dure une éclaboussure
const MARGE_PLUIE = 300;          // les gouttes naissent aussi un peu en dehors de l'écran (px),
                                  // pour qu'il pleuve déjà là où la caméra va arriver

let gouttes = [];       // les gouttes proches : { x, y, vy } (le bas de la goutte, en px dans le niveau)
let eclaboussures = []; // { x, y, t } : là où une goutte s'est écrasée, et le temps qu'il lui reste
let horlogePluie = 0;   // avance seulement quand la pluie tombe : en pause, les deux couches s'arrêtent ensemble
let gouttesEnAttente = 0; // les morceaux de goutte pas encore nés (on ne fait naître que des gouttes entières)

function ilPleut() {
  return NIVEAUX[numeroNiveau].meteo === "pluie";
}

// En arrivant dans un niveau (chargerNiveau) : on oublie la pluie du niveau d'avant.
// S'il pleut ici, on la fait tomber une seconde en avance, pour que l'écran soit déjà plein de gouttes.
function preparerMeteo() {
  gouttes = [];
  eclaboussures = [];
  gouttesEnAttente = 0;
  if (!ilPleut()) return;
  for (let i = 0; i < 60; i++) majPluie(1 / 60);
}

function majPluie(dt) {
  if (!ilPleut()) return;
  horlogePluie += dt;

  // De nouvelles gouttes naissent juste au-dessus du haut de l'écran
  const gauche = camera.x - MARGE_PLUIE;
  const largeur = W + 2 * MARGE_PLUIE;
  gouttesEnAttente += DENSITE_PLUIE * largeur * dt;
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

// Juste après le fond (dans l'écran, pas dans le niveau) : le ciel s'assombrit et il pleut au loin
function dessinerPluieLointaine() {
  if (!ilPleut()) return;

  // Un temps gris : les couleurs du fond perdent leur éclat, puis s'assombrissent un peu
  ctx.save();
  ctx.globalCompositeOperation = "saturation"; // garde la lumière de chaque couleur, mais lui retire sa vivacité
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  ctx.fillStyle = "rgba(35, 45, 70, 0.35)";
  ctx.fillRect(0, 0, W, H);

  // Des traits fins qui tombent moins vite et défilent moins vite que le niveau : ils ont l'air plus loin.
  // Chaque trait i a sa place et sa vitesse, tirées au hasard une fois pour toutes (hasard dans dessin-decor.js) ;
  // quand il sort de l'écran par le bas ou par un côté, il revient de l'autre côté.
  ctx.strokeStyle = "rgba(200, 215, 240, 0.3)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 160; i++) {
    const vitesse = VITESSE_PLUIE * (0.45 + 0.15 * hasard(i + 2000));
    const x = modulo(hasard(i + 1000) * W + horlogePluie * VENT_PLUIE * 0.5 - camera.x * 0.3, W);
    const y = modulo(hasard(i + 3000) * H + horlogePluie * vitesse, H + 20) - 10;
    ctx.moveTo(x, y);
    ctx.lineTo(x - VENT_PLUIE * 0.5 * 0.03, y - vitesse * 0.03); // un trait dans le sens de la chute
  }
  ctx.stroke();
}

// Par-dessus tout le niveau (dans le niveau : la caméra est déjà appliquée) : les gouttes proches et leurs éclaboussures
function dessinerPluie() {
  if (!ilPleut()) return;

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
