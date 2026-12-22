// =====================================================
//  L'état du jeu : niveau en cours, pièces, chargement du niveau, caméra
// =====================================================

let etat = "titre";   // titre | carte | equipe | jeu | transition | pause | victoire | gameover
let numeroNiveau = 0; // le niveau où est le Pokémon : sa position dans NIVEAUX (0 = niveau 1)
let niveauMaxAtteint = 0; // le niveau le plus loin où il est allé : ceux d'après sont fermés sur la carte
let niveauxVisites = {}; // numéro d'un niveau déjà quitté → { grille, pieces, ennemis } tels qu'on les a laissés
                         // (vidé à chaque passage devant un centre Pokémon : voir sauvegarderAuCentre)
let pointDeSauvegarde = null; // le dernier centre Pokémon devant lequel le Pokémon est passé : { niveau, colonne, ligne }
                              // (null tant qu'il n'en a croisé aucun). S'il est K.O., il reprend là (reprendreAuCentre).
let nbPieces = 0;
let chrono = 0;       // temps passé dans le niveau
let temps = 0;        // horloge générale pour les animations

let pokemons = [];    // tous les Pokémon du joueur (creerPokemons dans joueur.js), dans l'ordre de POKEMON_JOUABLES
let equipe = [];      // ceux de son équipe (creerEquipe), dans l'ordre où ils entrent en jeu ; les autres sont en réserve.
                      // Ce sont les mêmes objets que dans pokemons. On la change sur l'écran des Pokémon (ecran-equipe.js).
let rangActif = 0;    // la place dans equipe du Pokémon en jeu : c'est lui, « joueur »
let sac = {};         // les objets du joueur (creerSac dans objets.js) : id d'un objet d'OBJETS → combien il en reste
let pointsSurs = [];  // les cases sûres du niveau où le Pokémon s'est tenu, la plus récente à la fin : { x, y } (coin en haut à gauche, en px).
                      // Après un K.O., le suivant apparaît sur l'une d'elles (voir noterPointSur dans joueur.js).

let grille, pieces, ennemis, decorations, centresPokemon, effets, rebonds, tirs, rafales, joueur, depart;
let largeurNiveau, hauteurNiveau;
const camera = { x: 0 };

// entree : par où le Pokémon arrive.
//   "gauche" : au départ P (début de partie, ou en venant du niveau précédent)
//   "droite" : au bout du niveau, en revenant du niveau suivant (voir arriveeParLaDroite)
//   "centre" : devant le centre Pokémon du point de sauvegarde, après un K.O. (voir reprendreAuCentre)
function chargerNiveau(entree = "gauche") {
  const niveau = NIVEAUX[numeroNiveau];
  const carte = niveau.carte;
  const colonnes = Math.max(...carte.map((ligne) => ligne.length));
  largeurNiveau = colonnes * TILE;
  hauteurNiveau = carte.length * TILE;
  grille = [];
  pieces = [];
  ennemis = [];
  effets = [];
  rebonds = {};
  tirs = [];
  rafales = [];

  for (let r = 0; r < carte.length; r++) {
    const ligne = carte[r].padEnd(colonnes, " ");
    const rangee = [];
    for (let c = 0; c < colonnes; c++) {
      const ch = ligne[c];
      const x = c * TILE;
      const y = r * TILE;
      let tuile = " ";
      if ("#RSNXB?^~".includes(ch)) tuile = ch;
      else if (ch === "o") pieces.push({ x: x + 8, y: y + 6, l: 16, h: 20 });
      else if (ch === "P") depart = { x, y }; // le coin de la case : poserJoueur pose le Pokémon en bas, au milieu
      rangee.push(tuile);
    }
    grille.push(rangee);
  }

  // Les ennemis sont déclarés à part, dans la liste « ennemis » du niveau (niveau.js)
  for (const { colonne, ligne, nom, capacite } of niveau.ennemis) {
    ennemis.push(creerEnnemi(colonne * TILE, ligne * TILE, nom, capacite));
  }

  // Un niveau déjà visité reprend tel qu'on l'a laissé : les pièces ramassées, les blocs bonus vidés
  // et les ennemis battus ne reviennent pas, et les autres ennemis sont là où on les a quittés.
  const memoire = niveauxVisites[numeroNiveau];
  if (memoire) ({ grille, pieces, ennemis } = memoire);

  // Pareil pour les décorations (arbres…), dans la liste « decorations » du niveau.
  // Elles sont seulement dessinées : pas de hitbox, rien ne les touche.
  decorations = (niveau.decorations || []).map(({ colonne, ligne, type }) => ({
    x: colonne * TILE + TILE / 2, // milieu de la case
    y: (ligne + 1) * TILE,        // bas de la case : posée sur le sol
    type,
    graine: colonne,              // pour que chaque arbre soit un peu différent
  }));

  // Les centres Pokémon, dans la liste « centresPokemon » du niveau.
  // Leur hitbox ne bloque personne : elle sert seulement à soigner le Pokémon qui passe devant (joueur.js).
  centresPokemon = (niveau.centresPokemon || []).map(({ colonne, ligne }) => ({
    colonne, ligne, // sa case : c'est elle que retient le point de sauvegarde
    x: colonne * TILE + TILE / 2 - TAILLE_CENTRE_POKEMON.l / 2, // centré sur sa case
    y: (ligne + 1) * TILE - TAILLE_CENTRE_POKEMON.h,            // posé en bas de sa case
    l: TAILLE_CENTRE_POKEMON.l,
    h: TAILLE_CENTRE_POKEMON.h,
  }));

  // La case où le Pokémon arrive (son coin en haut à gauche, en px)
  let arrivee = depart;
  if (entree === "droite") arrivee = arriveeParLaDroite();
  // devant le centre : posé sur la case du centre, comme sur un départ : au milieu du bâtiment, sur le sol
  else if (entree === "centre") arrivee = { x: pointDeSauvegarde.colonne * TILE, y: pointDeSauvegarde.ligne * TILE };
  poserJoueur(arrivee.x, arrivee.y);
  if (entree === "droite") joueur.dir = -1; // il regarde vers la gauche : il vient de la droite
  pointsSurs = [arrivee]; // le premier point sûr du niveau : là où il arrive
  majCamera(0, true); // la caméra commence directement sur le Pokémon
  preparerMeteo();    // après la caméra : s'il pleut, l'écran se remplit de gouttes autour d'elle (meteo.js)
  chrono = 0;
}

// Où le Pokémon apparaît quand il revient du niveau suivant : à la même distance du bord droit
// que le départ P l'est du bord gauche, posé sur le sol de cette colonne
// (la case vide la plus basse qui a un bloc solide juste en dessous).
// Renvoie le coin en haut à gauche de cette case, comme depart.
function arriveeParLaDroite() {
  const c = grille[0].length - 1 - depart.x / TILE;
  for (let r = grille.length - 2; r >= 0; r--) {
    if (!estSolide(grille[r][c]) && estSolide(grille[r + 1][c])) return { x: c * TILE, y: r * TILE };
  }
  return { x: c * TILE, y: depart.y }; // pas de sol dans cette colonne : à la même hauteur que P
}

// Une nouvelle partie commence directement dans le niveau 1, sans pièces, avec tous les Pokémon en pleine forme,
// l'équipe de départ (EQUIPE_DE_DEPART), le sac plein, et tous les niveaux repartent à neuf
function nouvellePartie() {
  pokemons = creerPokemons();
  equipe = creerEquipe();
  sac = creerSac();
  rangActif = 0;
  numeroNiveau = 0;
  niveauMaxAtteint = 0;
  niveauxVisites = {};
  pointDeSauvegarde = null;
  nbPieces = 0;
  chargerNiveau();
  etat = "jeu";
}

// Change de niveau : appelé par la transition (transition.js), quand l'écran est tout noir.
//   sens = 1  : le Pokémon est sorti par la droite : il va au niveau suivant et arrive au départ P
//   sens = -1 : il est sorti par la gauche : il revient au niveau précédent et arrive au bout, à droite
// Le niveau qu'il quitte est mémorisé tel quel (niveauxVisites) : rien n'y réapparaîtra,
// jusqu'à ce qu'il passe devant un centre Pokémon (sauvegarderAuCentre).
// L'équipe n'est pas soignée : le joueur garde ses pièces, et chaque Pokémon ses PV, son statut (brûlure, poison…)
// et son ralentissement (poserJoueur n'y touche pas). Un Pokémon K.O. le reste.
function changerDeNiveau(sens) {
  allerAuNiveau(numeroNiveau + sens, sens === 1 ? "gauche" : "droite");
}

// Va au niveau n, en arrivant par « entree » (voir chargerNiveau).
// Sert aussi à voyager depuis la carte du monde, en cliquant sur une ville (carte-monde.js) :
// comme avec changerDeNiveau, le niveau quitté est mémorisé tel quel et l'équipe n'est pas soignée.
function allerAuNiveau(n, entree = "gauche") {
  niveauxVisites[numeroNiveau] = { grille, pieces, ennemis };
  numeroNiveau = n;
  niveauMaxAtteint = Math.max(niveauMaxAtteint, numeroNiveau);
  chargerNiveau(entree);
  sauvegarder(); // dans le navigateur (sauvegarde.js)
}

// Le Pokémon passe devant un centre Pokémon (joueur.js) : ce centre devient le point de sauvegarde,
// et tous les niveaux qu'il a quittés repartent à neuf : leurs ennemis, leurs pièces et leurs blocs bonus reviennent.
// Le niveau où il est, lui, ne change pas : rien ne réapparaît sous ses yeux.
function sauvegarderAuCentre(centre) {
  pointDeSauvegarde = { niveau: numeroNiveau, colonne: centre.colonne, ligne: centre.ligne };
  niveauxVisites = {};
  sauvegarder(); // dans le navigateur (sauvegarde.js)
}

// Toute l'équipe est K.O., ou elle a fini le dernier niveau : elle repart en pleine forme
// devant le dernier centre Pokémon où elle est passée, en commençant par le premier Pokémon de l'équipe.
// Comme à chaque passage devant un centre, tous les niveaux repartent à neuf, y compris celui où elle était.
// Le joueur garde ses pièces, et son équipe telle qu'il l'a composée ; la réserve est soignée aussi.
function reprendreAuCentre() {
  pokemons.forEach(remettreEnForme);
  rangActif = 0;
  numeroNiveau = pointDeSauvegarde.niveau;
  niveauxVisites = {};
  chargerNiveau("centre");
  etat = "jeu";
}

function estDernierNiveau() {
  return numeroNiveau === NIVEAUX.length - 1;
}

// ---------- Caméra ----------
// immediat = true : la caméra saute d'un coup sur le Pokémon (en arrivant dans un niveau), au lieu de glisser jusqu'à lui
function majCamera(dt, immediat = false) {
  const cible = joueur.x + joueur.l / 2 - W / 2 + joueur.dir * 60; // regarde un peu devant
  camera.x = immediat ? cible : camera.x + (cible - camera.x) * Math.min(1, 6 * dt);
  camera.x = Math.max(0, Math.min(camera.x, largeurNiveau - W));
}
