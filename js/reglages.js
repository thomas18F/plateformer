// =====================================================
//  Réglages du jeu (amuse-toi à les modifier !)
// =====================================================

const TILE = 32;              // taille d'une case en pixels
const GRAVITE = 1800;         // accélération vers le bas (px/s²)
const FORCE_SAUT = 700;       // vitesse au début d'un saut (px/s)
const VITESSE_MARCHE = 320;   // px/s
const ACCEL_SOL = 1500;
const ACCEL_AIR = 900;
const FRICTION_SOL = 1400;
const CHUTE_MAX = 900;
const PART_PV_PICS = 0.125;   // part de ses PV de départ (POKEDEX) qu'un Pokémon perd en touchant des pics, arrondie au-dessus
                              // (Onix 4 PV par piqûre, Salamèche 3, Tiplouf 3)
const DELAI_PICS = 1;         // secondes pendant lesquelles les pics ne blessent plus, après une piqûre
const PART_PV_EAU = PART_PV_PICS; // part de ses PV de départ qu'un Pokémon de type feu perd dans l'eau, arrondie au-dessus
                                  // (comme les pics : Salamèche 3), dès qu'il la touche…
const DELAI_EAU = 1;          // … puis toutes les DELAI_EAU secondes, tant qu'il y reste
const PART_PV_TROU = 0.25;    // part de ses PV de départ (POKEDEX) qu'un Pokémon perd en tombant dans un trou, arrondie au-dessus :
                              // 4 chutes mettent K.O. un Pokémon en pleine forme (Onix 8 PV par chute, Salamèche 5, Tiplouf 6)
const PIECES_BLOC = 3;        // pièces gagnées en frappant un bloc doré
const CASES_ARRIVEE = 1;      // le niveau est gagné quand le Pokémon entre dans les N dernières colonnes de la carte ; les N premières ramènent au niveau précédent
const DUREE_TRANSITION = 0.8; // secondes que met le cercle à se refermer sur le Pokémon entre deux niveaux (puis autant pour se rouvrir)
const TAILLE_CENTRE_POKEMON = { l: 160, h: 112 }; // hitbox d'un centre Pokémon (px) : le passer soigne, mais il ne bloque rien
const DUREE_INVINCIBILITE = 2; // secondes pendant lesquelles rien ne blesse le Pokémon qui vient d'entrer en jeu (après un K.O.) ou de réapparaître (après une chute)

// Le Pokédex : tous les Pokémon du jeu.
// Les ennemis des niveaux (champ « nom » dans niveau.js) et les Pokémon du joueur (POKEMON_JOUABLES, plus bas) en viennent.
//   nom     : le nom affiché dans le jeu (« Vas-y Salamèche ! », l'équipe dans le bandeau…)
//   l, h    : taille de la hitbox en px (une case = 32 px)
//   pv      : points de vie au départ
//   vitesse : vitesse de marche d'un ennemi (px/s) ; le joueur, lui, marche à VITESSE_MARCHE
//   types   : les types du Pokémon (« feu », « poison »…), autant qu'on veut : leurs multiplicateurs se multiplient (types.js).
//             Un ennemi de type vol flotte dans les airs ; s'il perd ce type (anti-air), il tombe (voir estVolant dans types.js).
//   valeur  : pièces gagnées quand on bat un ennemi de cette espèce
//   attaque : s'ajoute à l'attaque de la capacité qu'il utilise
//   defense : se retire des dégâts qu'il reçoit d'une capacité
//             Dégâts = (attaque du Pokémon + attaque de la capacité) × efficacité × météo × 100 / (100 + 5 × défense)
//             (voir calculerDegats dans statuts.js)
// Le dessin de chaque Pokémon est dans dessin-personnages.js.
const POKEDEX = [
  { id: "aspicot", nom: "Aspicot", l: 28, h: 24, pv: 10, vitesse: 60, attaque: 5, defense: 5, types: ["insecte", "poison"], valeur: 1 },    // petite chenille jaune avec deux dards
  { id: "simularbre", nom: "Simularbre", l: 44, h: 60, pv: 20, vitesse: 40, attaque: 5, defense: 5, types: ["roche"], valeur: 3 },             // faux arbre qui marche : presque 2 cases de haut
  { id: "salameche", nom: "Salamèche", l: 22, h: 30, pv: 20, vitesse: 70, attaque: 10, defense: 5, types: ["feu"], valeur: 4 },                // petit lézard orange, flamme au bout de la queue
  { id: "fantominus", nom: "Fantominus", l: 28, h: 28, pv: 16, vitesse: 50, attaque: 5, defense: 5, types: ["spectre", "poison", "vol"], valeur: 2 }, // boule de gaz sombre dans un halo violet : elle flotte
  { id: "arcko", nom: "Arcko", l: 22, h: 28, pv: 18, vitesse: 80, attaque: 10, defense: 5, types: ["plante"], valeur: 4 },                 // petit gecko vert, ventre rouge, grande queue en feuille
  { id: "tiplouf", nom: "Tiplouf", l: 22, h: 26, pv: 22, vitesse: 50, attaque: 10, defense: 7, types: ["eau"], valeur: 4 },                  // petit pingouin bleu, tête bleu foncé : lent mais solide
  { id: "onix", nom: "Onix", l: 64, h: 64, pv: 30, vitesse: 30, attaque: 10, defense: 12, types: ["roche", "sol"], valeur: 6 },          // grand serpent de rochers gris, corne sur la tête : très lent, mais très solide
];

// Les tirs (du Pokémon et des ennemis)
// Capacités disponibles dans le jeu : description indépendante des utilisateurs.
//   nom   : le nom affiché dans le jeu : dans le bandeau et dans le petit texte d'aide sous le jeu (voir interface.js)
//   type  : le type Pokémon de la capacité (« feu », « poison »…), comme les types du POKEDEX
//   effet : ce que fait la capacité : « projectile » (un tir), « ecrasement », « charge », « armure », « baisse-defense » ou « meteo »
//   delai : secondes minimum entre deux lancements de cette capacité par un même Pokémon (le joueur comme les ennemis),
//           comptées dès le lancement : elles englobent la préparation et le dash d'une charge, ou toute une rafale
//           (voir capacitePrete dans tirs.js)
//   attaque : s'ajoute à l'attaque du Pokémon qui l'utilise, pour calculer les dégâts (voir « attaque » dans le POKEDEX)
//   sansDegats (facultatif) : true = la capacité ne fait jamais perdre de PV (elle n'a alors pas besoin d'« attaque »)
//   statut (facultatif) : { nom, chance } : la cible a « chance » d'attraper ce statut (0.1 = 10 %), voir STATUTS plus bas
//   retireType (facultatif) : la cible perd ce type si elle l'a, une fois les dégâts calculés (ils comptent donc encore ce type)
//   contrecoup (facultatif) : celui qui utilise la capacité perd cette part des PV que la cible a vraiment perdus
//               (0.2 = 20 %, au moins 1 PV), seulement quand il la touche (voir subirContrecoup dans statuts.js)
//   ralentissement (facultatif) : { facteur, duree } : la cible marche à « facteur » fois sa vitesse (0.7 = 70 %)
//               pendant « duree » secondes, à chaque fois qu'elle est touchée (voir ralentir dans statuts.js)
//   rafale (facultatif) : { min, max, intervalle } : un lancement tire entre « min » et « max » projectiles (au hasard),
//               le premier tout de suite, puis un toutes les « intervalle » secondes (voir activerCapacite dans tirs.js).
//               Chaque projectile fait ses dégâts à part : garde une petite « attaque ».
// Pour un projectile :
//   forme     : « cercle », « triangle » (la pointe dans le sens du tir), « carre » (de côté 2 × rayon)
//               ou « rectangle » (« longueur » dans le sens du tir, « epaisseur » en travers, au lieu de « rayon »)
//   direction : « avant » (part devant le tireur, dans le sens où il regarde), « haut » (part du haut de sa tête, vers le ciel)
//               « bas » (part de sous ses pieds, vers le sol)
//               ou « ciel » (tombe d'en haut sur l'adversaire le plus proche du tireur en x, s'il est à « visee » px ou moins,
//               sinon sur le tireur lui-même ; il part de la première ligne de cases libre en partant du haut :
//               le haut de l'écran, ou juste sous le plafond dans la grotte. Il blesse ceux qu'il croise en tombant,
//               jamais le tireur ni son camp, et continue jusqu'au sol)
//   visee     : pour « ciel » seulement : distance en x maximale (px, de milieu à milieu) pour viser un adversaire
//   spectral  : true = traverse les blocs
//   vitesse   : en px/s ; portee : distance maximale du tir (px)
//   Un ennemi ne lance son projectile que si ce tir, parti maintenant, toucherait le Pokémon
//   (avant la fin de sa portée et sans être arrêté par un bloc) : voir peutToucher dans ennemis.js.
// Pour une charge (voir charge.js) :
//   preparation  : secondes pendant lesquelles il s'arrête avant de foncer
//   distanceDash : distance du dash (px) ; il s'arrête plus tôt s'il rencontre un mur (il ne s'arrête pas au bord du vide)
//   vitesseDash  : vitesse du dash (px/s)
//   Il ne blesse que pendant le dash, une fois chaque Pokémon qu'il percute.
//   Un ennemi ne charge que si ce dash, lancé maintenant, percuterait le Pokémon.
// Pour une armure (armure, protection : voir proteger dans statuts.js) :
//   facteurDefense : la défense de ceux qu'elle protège est multipliée par ce nombre (1.2 = +20 %)…
//   duree          : … pendant ces secondes. Garde un « delai » plus long que la « duree » :
//                    sinon il la relance avant la fin, et il est protégé tout le temps.
//   portee (facultatif) : sans portée, elle ne protège que celui qui l'utilise ;
//                    avec, elle protège tous les Pokémon de son camp dont le milieu est à « portee » px ou moins
//                    du sien, en cercle, lui compris (pour le joueur, c'est seulement son Pokémon en jeu).
//   Deux armures ne se cumulent pas : la dernière reçue remplace l'autre et repart pour toute sa « duree ».
//   Elle ne touche personne : un ennemi la lance dès qu'elle est prête.
// Pour une baisse de défense (mimi-queue : voir affaiblir dans statuts.js) :
//   facteurDefense : la défense des adversaires touchés est multipliée par ce nombre (0.8 = −20 %)…
//   duree          : … pendant ces secondes
//   portee         : elle touche tous les adversaires dont le milieu est à « portee » px ou moins de celui qui l'utilise (en cercle)
//   Deux baisses de défense ne se cumulent pas : la dernière reçue remplace l'autre et repart pour toute sa « duree ».
//   Une armure et une baisse de défense, elles, se multiplient : ×1,2 puis ×0,8, la défense est à ×0,96.
//   Un ennemi ne la lance que si le Pokémon est dans le cercle.
//   Garde un « delai » plus long que la « duree » : sinon, tant que le Pokémon reste à côté, il est affaibli tout le temps.
// Pour une météo (danse pluie, tempête de sable, chute de neige : voir changerMeteo dans meteo.js) :
//   meteo : le temps qu'il fait ensuite, sur tout le niveau : « pluie », « tempete-sable » ou « neige » (les mêmes que « meteo » dans niveau.js)…
//   duree : … pendant ces secondes ; puis le niveau reprend sa propre météo (« meteo » dans niveau.js).
//   Elle s'arrête aussi quand le Pokémon change de niveau. Relancée avant la fin, elle repart pour toute sa « duree ».
//   Chaque météo renforce un type de capacité et en affaiblit un autre (MULTIPLICATEURS_METEO, plus bas).
//   Une seule météo à la fois : la dernière lancée remplace l'autre, et ses multiplicateurs aussi.
//   Un ennemi ne la lance que s'il ne fait pas déjà ce temps-là.
const CAPACITES = [
  {
    id: "flammeche",
    nom: "Flammèche",
    type: "feu",
    effet: "projectile",
    delai: 0.5,
    attaque: 5,
    statut: { nom: "brulure", chance: 0.1 },
    projectile: { forme: "cercle", couleur: "#e53935", rayon: 5, direction: "avant", spectral: false, vitesse: 480, portee: 320 },
  },
  {
    id: "pistolet-a-eau", // comme la flammèche, mais de type eau et sans brûlure
    nom: "Pistolet à eau",
    type: "eau",
    effet: "projectile",
    delai: 0.5,
    attaque: 5,
    projectile: { forme: "cercle", couleur: "#1e88e5", rayon: 5, direction: "avant", spectral: false, vitesse: 480, portee: 320 },
  },
  {
    id: "dard-venin",
    nom: "Dard venin",
    type: "poison",
    effet: "projectile",
    delai: 4,
    attaque: 5,
    statut: { nom: "poison", chance: 0.1 },
    projectile: { forme: "triangle", couleur: "#6d28d9", rayon: 5, direction: "avant", spectral: false, vitesse: 200, portee: 320 },
  },
  {
    id: "balle-ombre",
    nom: "Balle ombre",
    type: "spectre",
    effet: "projectile",
    delai: 4,
    attaque: 5,
    projectile: { forme: "cercle", couleur: "#6d28d9", rayon: 8, direction: "avant", spectral: true, vitesse: 240, portee: 320 },
  },
  {
    id: "anti-air",
    nom: "Anti-air",
    type: "roche",
    effet: "projectile",
    delai: 4,
    attaque: 5,
    retireType: "vol", // la cible tombe : elle n'est plus de type vol
    projectile: { forme: "triangle", couleur: "#8d6e63", rayon: 6, direction: "haut", spectral: false, vitesse: 420, portee: 320 },
  },
  {
    id: "boule-roc", // un seul gros rocher, lent à recharger mais qui frappe fort
    nom: "Boule roc",
    type: "roche",
    effet: "projectile",
    delai: 8,
    attaque: 8,
    projectile: { forme: "cercle", couleur: "#795548", rayon: 12, direction: "avant", spectral: false, vitesse: 400, portee: 360 },
  },
  {
    id: "jet-pierre", // une pierre de 24 px qui tombe du ciel sur l'adversaire le plus proche (ou sur celui qui la lance, s'il n'y en a pas)
    nom: "Jet-pierre",
    type: "roche",
    effet: "projectile",
    delai: 4,
    attaque: 5,
    // portee 560 : toute la hauteur de l'écran (544 px) ; sans bloc sous lui, il sort par le bas.
    // Pas spectral : il part sous le plafond, mais une plateforme entre ce départ et la cible l'arrête (elle protège).
    // visee 320 : un tiers de l'écran ; la caméra garde le Pokémon près du milieu, la cible est donc à l'écran.
    projectile: { forme: "cercle", couleur: "#9e9e9e", rayon: 12, direction: "ciel", spectral: false, vitesse: 480, portee: 560, visee: 320 },
  },
  {
    id: "bombe-beurk",
    nom: "Bombe beurk",
    type: "poison",
    effet: "projectile",
    delai: 4,
    attaque: 5,
    statut: { nom: "poison", chance: 0.3 },
    projectile: { forme: "carre", couleur: "#6d28d9", rayon: 6, direction: "bas", spectral: false, vitesse: 360, portee: 320 },
  },
  {
    id: "secretion",
    nom: "Sécrétion",
    type: "insecte",
    effet: "projectile",
    delai: 4,
    sansDegats: true,
    ralentissement: { facteur: 0.7, duree: 20 },
    projectile: { forme: "rectangle", couleur: "#ffffff", longueur: 16, epaisseur: 6, direction: "avant", spectral: false, vitesse: 360, portee: 320 },
  },
  {
    id: "balle-graine",
    nom: "Balle graine",
    type: "plante",
    effet: "projectile",
    delai: 1,
    attaque: 2,
    rafale: { min: 2, max: 5, intervalle: 0.12 },
    projectile: { forme: "cercle", couleur: "#8a5a2b", rayon: 4, direction: "avant", spectral: false, vitesse: 520, portee: 320 },
  },
  {
    id: "ecrasement",
    nom: "Écrasement",
    type: "normal",
    effet: "ecrasement",
    delai: 3,
    attaque: 10,
    duree: 3,
  },
  {
    id: "charge",
    nom: "Charge",
    type: "normal",
    effet: "charge",
    delai: 1.5,
    attaque: 10,
    preparation: 0.4,
    distanceDash: 160,
    vitesseDash: 480,
  },
  {
    id: "damocles", // comme la charge, mais plus forte : plus de dégâts, un dash plus long et plus rapide
    nom: "Damoclès",
    type: "normal",
    effet: "charge",
    delai: 2,
    attaque: 20,
    contrecoup: 0.2, // celui qui l'utilise perd 20 % des PV qu'il fait perdre
    preparation: 0.4,
    distanceDash: 256,
    vitesseDash: 640,
  },
  {
    id: "armure", // défense ×1,2 pendant 20 s, puis 10 s sans protection avant de pouvoir la relancer
    nom: "Armure",
    type: "normal",
    effet: "armure",
    delai: 30,
    facteurDefense: 1.2,
    duree: 20,
  },
  {
    id: "protection", // comme l'armure, mais pour tout son camp à 128 px ou moins : 20 s de protection, puis 25 s sans
    nom: "Protection",
    type: "normal",
    effet: "armure",
    delai: 45,
    facteurDefense: 1.2,
    duree: 20,
    portee: 128,
  },
  {
    id: "mimi-queue", // la défense des adversaires à 128 px ou moins baisse de 20 % pendant 20 s
    nom: "Mimi-queue",
    type: "normal",
    effet: "baisse-defense",
    delai: 30,
    facteurDefense: 0.8,
    duree: 20,
    portee: 128,
  },
  {
    id: "danse-pluie", // il pleut pendant 20 s sur tout le niveau, puis 10 s avant de pouvoir la relancer
    nom: "Danse pluie",
    type: "eau",
    effet: "meteo",
    delai: 30,
    meteo: "pluie",
    duree: 20,
  },
  {
    id: "tempete-sable", // comme la danse pluie, mais avec du sable : 20 s sur tout le niveau, puis 10 s avant de pouvoir la relancer
    nom: "Tempête de sable",
    type: "roche",
    effet: "meteo",
    delai: 30,
    meteo: "tempete-sable",
    duree: 20,
  },
  {
    id: "chute-de-neige", // comme la danse pluie, mais avec de la neige : 20 s sur tout le niveau, puis 10 s avant de pouvoir la relancer
    nom: "Chute de neige",
    type: "glace",
    effet: "meteo",
    delai: 30,
    meteo: "neige",
    duree: 20,
  },
];

// Les statuts qu'une capacité peut infliger (champ « statut » d'une capacité, dans CAPACITES).
// Le code est dans statuts.js.
// Un Pokémon qui a un statut perd « degats » PV toutes les « intervalle » secondes, pendant « duree » secondes
// (ces dégâts ne dépendent pas des types). Il n'a qu'un statut à la fois : tant qu'il en a un, il n'en attrape pas d'autre.
//   immunites : les types qui ne l'attrapent jamais (comme dans les jeux : un Pokémon feu ne brûle pas)
//   couleur   : celle des bulles autour du Pokémon et de ses dégâts « -1 »
//   texte     : ce qui s'affiche au-dessus du Pokémon quand il l'attrape
const STATUTS = {
  brulure: { degats: 1, intervalle: 2, duree: 10, immunites: ["feu"], couleur: "#ff7b00", texte: "Brûlé !" },
  poison: { degats: 1, intervalle: 2, duree: 12, immunites: ["poison", "acier"], couleur: "#b04fe0", texte: "Empoisonné !" },
};

// Efficacité des types : EFFICACITES[type de la capacité][type de la cible] = multiplicateur des dégâts.
//   2 : super efficace       0.5 : pas très efficace       0 : aucun effet
// Un type absent de la liste vaut 1 (dégâts normaux).
// Contre un Pokémon à deux types, les deux multiplicateurs se multiplient :
// la flammèche (feu) contre l'aspicot (insecte ×2, poison ×1) fait ×2.
// C'est la table des jeux Pokémon (depuis la 6e génération), avec les 18 types.
// Le calcul est dans types.js.
const EFFICACITES = {
  normal:   { roche: 0.5, acier: 0.5, spectre: 0 },
  feu:      { feu: 0.5, eau: 0.5, plante: 2, glace: 2, insecte: 2, roche: 0.5, dragon: 0.5, acier: 2 },
  eau:      { feu: 2, eau: 0.5, plante: 0.5, sol: 2, roche: 2, dragon: 0.5 },
  electrik: { eau: 2, electrik: 0.5, plante: 0.5, sol: 0, vol: 2, dragon: 0.5 },
  plante:   { feu: 0.5, eau: 2, plante: 0.5, poison: 0.5, sol: 2, vol: 0.5, insecte: 0.5, roche: 2, dragon: 0.5, acier: 0.5 },
  glace:    { feu: 0.5, eau: 0.5, plante: 2, glace: 0.5, sol: 2, vol: 2, dragon: 2, acier: 0.5 },
  combat:   { normal: 2, glace: 2, poison: 0.5, vol: 0.5, psy: 0.5, insecte: 0.5, roche: 2, spectre: 0, tenebres: 2, acier: 2, fee: 0.5 },
  poison:   { plante: 2, poison: 0.5, sol: 0.5, roche: 0.5, spectre: 0.5, acier: 0, fee: 2 },
  sol:      { feu: 2, electrik: 2, plante: 0.5, poison: 2, vol: 0, insecte: 0.5, roche: 2, acier: 2 },
  vol:      { electrik: 0.5, plante: 2, combat: 2, insecte: 2, roche: 0.5, acier: 0.5 },
  psy:      { combat: 2, poison: 2, psy: 0.5, tenebres: 0, acier: 0.5 },
  insecte:  { feu: 0.5, plante: 2, combat: 0.5, poison: 0.5, vol: 0.5, psy: 2, spectre: 0.5, tenebres: 2, acier: 0.5, fee: 0.5 },
  roche:    { feu: 2, glace: 2, combat: 0.5, sol: 0.5, vol: 2, insecte: 2, acier: 0.5 },
  spectre:  { normal: 0, psy: 2, spectre: 2, tenebres: 0.5 },
  dragon:   { dragon: 2, acier: 0.5, fee: 0 },
  tenebres: { combat: 0.5, psy: 2, spectre: 2, tenebres: 0.5, fee: 0.5 },
  acier:    { feu: 0.5, eau: 0.5, electrik: 0.5, glace: 2, roche: 2, acier: 0.5, fee: 2 },
  fee:      { feu: 0.5, combat: 2, poison: 0.5, dragon: 2, tenebres: 2, acier: 0.5 },
};

// Les dégâts selon la météo : MULTIPLICATEURS_METEO[temps qu'il fait][type de la capacité] = multiplicateur des dégâts.
// Il s'ajoute à celui des types (les deux se multiplient), pour le joueur comme pour les ennemis,
// que la météo vienne du niveau ou d'une capacité.
// Un type absent de la liste vaut 1 (dégâts normaux), et quand il fait beau, tout vaut 1.
const MULTIPLICATEURS_METEO = {
  "pluie":         { eau: 1.1, feu: 0.9 },      // l'eau éteint le feu
  "tempete-sable": { roche: 1.1, eau: 0.9 },    // l'air sec absorbe l'eau
  "neige":         { glace: 1.1, plante: 0.9 }, // le gel abîme les plantes
};

// Contrôles du joueur
// Une même touche peut servir à deux actions qui ne se font jamais sur le même écran :
// N lance une nouvelle partie sur l'écran titre, et utilise la baie prine pendant le jeu.
// La pause, elle, est sur Échap (voir actionsDeLaTouche dans clavier.js).
const TOUCHES_JOUEUR = {
  gauche: "arrowleft", droite: "arrowright", saut: "arrowup",
  capacite1: "x", capacite2: "c", capacite3: "v",
  objet1: "b", objet2: "n",
  carte: "m", equipe: "p", entree: "enter", nouvellePartie: "n",
};

// Les Pokémon du joueur : tous ceux qu'il peut mettre dans son équipe.
// Seuls ceux de l'équipe vont dans les niveaux ; les autres attendent en réserve.
// On change l'équipe sur l'écran des Pokémon (touche P), devant un centre Pokémon (voir ecran-equipe.js).
//   pokemon   : un id du POKEDEX : sa taille, ses PV, ses types et son dessin viennent de sa fiche
//   capacites : ses capacités (des id de CAPACITES), chacune attribuée à une touche (une action de TOUCHES_JOUEUR).
//               Autant qu'on veut, de 1 à 3 : un Pokémon qui n'en a qu'une n'a que la touche X.
const POKEMON_JOUABLES = [
  {
    pokemon: "tiplouf",
    capacites: [
      { action: "capacite1", capacite: "pistolet-a-eau" },
      { action: "capacite2", capacite: "danse-pluie" },
      { action: "capacite3", capacite: "chute-de-neige" },
    ],
  },
  {
    pokemon: "onix",
    capacites: [
      { action: "capacite1", capacite: "boule-roc" },
      { action: "capacite2", capacite: "jet-pierre" },
      { action: "capacite3", capacite: "mimi-queue" },
    ],
  },
  {
    pokemon: "salameche",
    capacites: [
      { action: "capacite1", capacite: "flammeche" },
      { action: "capacite2", capacite: "ecrasement" },
      { action: "capacite3", capacite: "charge" },
    ],
  },
  {
    pokemon: "arcko",
    capacites: [
      { action: "capacite1", capacite: "balle-graine" },
    ],
  },
];

// L'équipe au début d'une partie : des id de POKEMON_JOUABLES, dans l'ordre où ils entrent en jeu.
// Les autres Pokémon jouables commencent en réserve. Les échanges gardent toujours ce nombre de Pokémon dans l'équipe.
// Le premier commence. Quand le Pokémon en jeu est K.O., le suivant prend sa place (voir finDeVie dans joueur.js) ;
// la partie est perdue quand ils sont tous K.O. Un centre Pokémon soigne tous les Pokémon, K.O. compris.
// (Pour l'instant, l'équipe n'est pas sauvegardée : recharger la page la remet comme ici.)
const EQUIPE_DE_DEPART = ["tiplouf", "onix", "salameche"];

// Les objets du sac, chacun avec sa touche (une action de TOUCHES_JOUEUR). Le code est dans objets.js.
// Le sac est commun à toute l'équipe : l'objet sert au Pokémon en jeu.
// Un objet qui n'aurait aucun effet (PV déjà au maximum, pas de statut) n'est pas utilisé : il reste dans le sac.
//   quantite     : combien il y en a dans le sac au début de la partie (pour l'instant, recharger la page le remplit de nouveau)
//   soin         : PV rendus, sans dépasser les PV de départ de sa fiche du POKEDEX
//   soigneStatut : guérit le statut (brûlure, poison… : voir STATUTS)
const OBJETS = [
  { id: "baie-oran", nom: "Baie Oran", action: "objet1", quantite: 5, soin: 10 },                // comme dans les jeux : rend 10 PV
  { id: "baie-prine", nom: "Baie Prine", action: "objet2", quantite: 5, soigneStatut: true },    // comme dans les jeux : guérit les statuts
];

// Couleur du texte « -5 » qui s'affiche au-dessus d'un personnage qui perd des PV
const COULEUR_DEGATS_JOUEUR = "#ff5c5c"; // le Pokémon est touché
const COULEUR_DEGATS_ENNEMI = "#ffe27a"; // un ennemi est touché
const COULEUR_SOIN = "#7dff9a";          // le texte « Soigné ! » au centre Pokémon
const COULEUR_RALENTISSEMENT = "#ffffff"; // le texte « Ralenti ! » et les fils collés sur un Pokémon ralenti (sécrétion)
const COULEUR_ARMURE = "#9fd3ff";         // le texte « Défense + » et le cadre autour d'un Pokémon protégé (armure)
const COULEUR_BAISSE_DEFENSE = "#ff9e5e"; // le texte « Défense − » et le cadre en pointillés autour d'un Pokémon affaibli (mimi-queue)
const COULEUR_PLUIE = "#7fc8ff";          // le texte « Il pleut ! » au-dessus du Pokémon qui lance la danse pluie
const COULEUR_SABLE = "#ffd98a";          // le texte « Tempête de sable ! » au-dessus du Pokémon qui la lance
const COULEUR_NEIGE = "#e8f6ff";          // le texte « Il neige ! » au-dessus du Pokémon qui lance la chute de neige
