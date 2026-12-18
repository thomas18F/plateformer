// =====================================================
//  Les cartes des niveaux, dans l'ordre où on les joue
// =====================================================

// Chaque caractère est une case de 32×32 px :
//   #  sol            X  bloc de pierre     B  brique
//   ?  bloc bonus     o  pièce              ^  pics
//   P  départ du joueur
//   R  roche de grotte (sol, murs, plafond : comme # mais sans herbe)
//   S  sable du désert (sol et dunes : comme # mais sans herbe)
//   N  neige (sol, marches et plateformes : comme # mais sans herbe)
//   ~  eau : pas solide, on la traverse et on marche sur ce qu'il y a au fond (mets du sol dessous).
//      Elle blesse les Pokémon de type feu, le joueur comme les ennemis, autant que les pics (PART_PV_EAU dans reglages.js),
//      et tant qu'ils y restent. Les ennemis font demi-tour au bord de l'eau, comme au bord d'un trou :
//      un ennemi n'y va que si tu le poses dedans, ou s'il y tombe (pendant une charge, par exemple).
//      Une case n'a qu'un seul caractère : une pièce (o) ou le départ (P) dans l'eau y feraient un trou.
// Une carte fait 17 lignes de haut : le sol commence à la ligne 15.
// Le niveau est gagné quand le Pokémon atteint les dernières colonnes de la carte
// (CASES_ARRIVEE dans reglages.js) : la largeur de la carte, c'est celle de sa plus longue ligne.
// Les premières colonnes (autant) ramènent au niveau précédent : garde P en dehors.
// En revenant du niveau suivant, le Pokémon apparaît à la même distance du bord droit que P du bord gauche,
// sur le sol de cette colonne.
//
// Les ennemis ne sont pas dans la carte : ils sont dans la liste « ennemis » de chaque niveau.
// Chaque ennemi apparaît dans la case indiquée, avec les mêmes numéros que la carte :
// colonne 0 = tout à gauche, ligne 0 = tout en haut.
// Il est posé en bas de sa case ; si la case est en l'air, il tombe jusqu'au sol (sauf s'il est de type vol).
//
// « nom » choisit l'ennemi (la liste complète est POKEDEX, dans reglages.js) :
//   "aspicot"    : petite chenille jaune, tient dans sa case.
//   "simularbre" : faux arbre, presque 2 cases de haut et un peu plus d'une case de large.
//                  Il est centré sur sa case et déborde sur la case du dessus
//                  et un peu sur celles de gauche et de droite : laisse ces cases vides.
//   "salameche"  : petit lézard orange, tient dans sa case (comme le joueur). Il va bien avec la capacité "flammeche".
//   "fantominus" : boule de gaz, tient dans sa case. Il est de type vol, donc il flotte : il reste à la hauteur de sa case,
//                  passe au-dessus des trous et ne fait demi-tour que contre un mur.
//                  Touché par anti-air, il perd son type vol et tombe : il marche alors comme les autres.
//                  Il va bien avec la capacité "balle-ombre".
//   "arcko"      : petit gecko vert, tient dans sa case (comme le joueur). Rapide : il marche plus vite que les autres.
//   "onix"       : grand serpent de rochers, 2 cases de haut et 2 de large. Il est centré sur sa case et déborde
//                  sur la case du dessus et d'une demi-case à gauche et à droite : laisse ces cases vides.
//                  Très lent et très solide (grosse défense), mais l'eau lui fait très mal : ×4, car il est roche et sol.
//                  Il va bien avec la capacité "charge", ou "armure" (il est alors encore plus solide, mais n'attaque pas).
//   "tiplouf"    : petit pingouin bleu, tient dans sa case (comme le joueur). Lent mais solide.
//                  Il va bien avec la capacité "pistolet-a-eau".
// « capacite » choisit sa capacité : un tir, une charge, une armure… (voir CAPACITES dans reglages.js).
// Un ennemi n'en a qu'une : avec "armure", il ne fait que se protéger ; avec "protection", il protège aussi ses voisins.
//
// « fond » choisit le paysage qui défile derrière (voir dessinerFond dans dessin-decor.js) :
//   "plaine" : des collines (c'est le fond par défaut si on ne met rien).
//   "foret"  : les mêmes collines, avec deux rangées d'arbres en plus.
//   "grotte" : pas de ciel, de la roche brune avec des stalactites et des stalagmites.
//   "desert" : un ciel chaud et un grand soleil, des plateaux rocheux au loin, des dunes et des cactus.
//   "neige"  : un ciel d'hiver pâle, des montagnes aux sommets blancs, des collines enneigées et des sapins.
//   "plage"  : un ciel d'été, la mer jusqu'à l'horizon avec des îles au loin, des palmiers et le sable de la plage.
//
// « meteo » (facultatif) change le temps qu'il fait (voir meteo.js) :
//   "pluie" : le fond devient gris et sombre, et il pleut. Les gouttes éclaboussent sur le sol et les blocs,
//             mais ne font rien aux Pokémon. Sans « meteo », il fait beau.
//   "tempete-sable" : le vent soulève le sable : il cache presque le fond, et des grains et de la poussière passent devant le niveau.
//   "neige" : le temps se couvre, et des flocons tombent doucement au loin et devant le niveau.
// Chaque météo renforce un type de capacité et en affaiblit un autre (MULTIPLICATEURS_METEO dans reglages.js).
// Une capacité de météo (danse pluie, tempête de sable ou chute de neige, dans CAPACITES) peut aussi changer le temps un moment sur n'importe quel niveau.
//
// « nom » (facultatif) s'affiche en haut de la carte du monde quand le Pokémon est sur le niveau.
// Les niveaux sont posés sur la carte dans l'ordre de cette liste : villes et morceaux de chemin
// à la suite (voir carte-monde.js).
//
// La liste « decorations » (facultative) marche pareil, mais ce sont des dessins sans hitbox :
// le joueur, les ennemis et les tirs passent à travers.
//   "arbre" : environ 3 cases de haut, posé en bas de sa case, centré dessus.
//             Mets-le sur une case juste au-dessus du sol (ligne 14 pour le sol de base).
//   "cactus" : un cactus à bras, de 2,5 à 3 cases de haut et environ 1,5 case de large, posé et centré comme l'arbre.
//   "sapin" : un sapin couvert de neige, de 3 à 4 cases de haut et environ 2 cases de large, posé et centré comme l'arbre.
//   "palmier" : un palmier penché, avec des noix de coco, de 3 à 4 cases de haut et environ 4 cases de large (ses palmes).
//               Son pied est posé et centré comme l'arbre ; il penche d'un côté ou de l'autre, au hasard.
//
// La liste « centresPokemon » (facultative) marche pareil : chaque centre est un bâtiment
// de 5 cases de large et 3,5 de haut (TAILLE_CENTRE_POKEMON dans reglages.js), posé en bas de sa case et centré dessus.
// Il ne bloque rien : le Pokémon passe devant, et s'il est blessé, il est soigné entièrement
// (tous ses PV, et plus de brûlure ni de poison).
// Passer devant enregistre aussi le point de sauvegarde (là où il reprend s'il est K.O.),
// et remet à neuf les niveaux déjà quittés : leurs ennemis, leurs pièces et leurs blocs bonus reviennent.
const NIVEAUX = [
  // ---------- Niveau 1 : une petite pause, sans danger, avec un centre Pokémon pour se soigner ----------
  {
    nom: "Le centre Pokémon",
    fond: "plaine",
    carte: [
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "   P",
      "########################################",
      "########################################",
    ],
    ennemis: [],
    centresPokemon: [
      { colonne: 20, ligne: 14 },
    ],
  },

  // ---------- Niveau 2 ----------
  {
    nom: "La plaine",
    fond: "plaine",
    carte: [
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "                   ?                                          ooo",
      "                                               oooo           B?B",
      "",
      "                                                                                             oooo",
      "        ooo   ?  B?B?B                        BBBBBB         ?B?B?     oo                   BBBBBB",
      "                                   X                                  o  o",
      "                           X       X",
      "   P                       X       X                                            ^^",
      "########################################   ###########################    ###########################   ######################",
      "########################################   ###########################    ###########################   ######################",
    ],
    ennemis: [
      { colonne: 18, ligne: 14, nom: "salameche", capacite: "flammeche" },
      { colonne: 24, ligne: 11, nom: "aspicot", capacite: "secretion" },
      { colonne: 31, ligne: 9, nom: "fantominus", capacite: "bombe-beurk" },
      { colonne: 49, ligne: 10, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 55, ligne: 14, nom: "aspicot", capacite: "anti-air" },
      { colonne: 57, ligne: 14, nom: "aspicot", capacite: "anti-air" },
      { colonne: 86, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 95, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 105, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
    ],
  },

  // ---------- Niveau 3 : plus de trous, plus de pics, et des ennemis qui tirent à travers les murs ----------
  {
    nom: "La forêt",
    fond: "foret",
    meteo: "pluie",
    carte: [
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "                                                                        oooo                             ooo",
      "                                                 oooo          oo",
      "      ooo  ?        B?B                   ?                           BBBBBBBB      ?B?                       B?B?B",
      "                                                XXXXXX         BB                                         X",
      "                                               XXXXXXX                                                X   X",
      "   P                         ^^               XXXXXXXX                         ^^                     X^^^X",
      "################   #################    #####################      #########################    #####################   ####################",
      "################   #################    #####################      #########################    #####################   ####################",
    ],
    ennemis: [
      { colonne: 33, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 51, ligne: 11, nom: "aspicot", capacite: "dard-venin" },  // sur le plateau de pierre
      { colonne: 57, ligne: 14, nom: "aspicot", capacite: "balle-ombre" },
      { colonne: 74, ligne: 10, nom: "aspicot", capacite: "dard-venin" },  // sur la plateforme en briques
      { colonne: 82, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 88, ligne: 14, nom: "aspicot", capacite: "balle-ombre" },
      { colonne: 110, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 114, ligne: 14, nom: "aspicot", capacite: "balle-ombre" },
    ],
    decorations: [
      { colonne: 9, ligne: 14, type: "arbre" },
      { colonne: 24, ligne: 14, type: "arbre" },
      { colonne: 43, ligne: 14, type: "arbre" },
      { colonne: 69, ligne: 14, type: "arbre" },
      { colonne: 98, ligne: 14, type: "arbre" },
      { colonne: 131, ligne: 14, type: "arbre" },
    ],
  },

  // ---------- Niveau 4 : une petite pause, sans danger, avec un centre Pokémon pour se soigner ----------
  {
    nom: "Le centre Pokémon",
    fond: "plaine",
    carte: [
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "   P",
      "########################################",
      "########################################",
    ],
    ennemis: [],
    centresPokemon: [
      { colonne: 20, ligne: 14 },
    ],
  },

  // ---------- Niveau 5 : dans une grotte, avec des passages où le plafond est bas ----------
  {
    nom: "La grotte",
    fond: "grotte",
    carte: [
      "RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR",
      "RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR",
      "                       RRRRRRRRRRRRRRR            R            RR             RRRRRRRRRRRRRRR            R         R",
      "                       RRRRRRRRRRRRRRR            R            RR             RRRRRRRRRRRRRRR            R         R",
      "                       RRRRRRRRRRRRRRR            R            RR             RRRRRRRRRRRRRRR            R         R",
      "                        RRRRRRRRRRRRRR            R            RR             RRRRRRRRRRRRRRR                      R",
      "                        RRRRRRRRRRRRRR                         RR              RRRRRRRRRRRRRR",
      "                        RRRRRRRRRRRRR                                          RRRRRRRRRRRRR",
      "                         RRRRRRRRRRRR                 oo?oo                    RRRRRRRRRRRRR",
      "                         RRRRRRRRRRRR",
      "                                                                                                 ooo",
      "       ooo  ?                                        RRRRRRR                       ?R?",
      "                            oooooo                                                     oooo      RRR            RR",
      "                                               RR                                                               RR",
      "   P                                           RR      ^^^                                                  ^^  RR",
      "RRRRRRRRRRRRRRRR   RRRRRRRRRRRRRRRRRRRRRR    RRRRRRRRRRRRRRRRRRRRRRRRRR   RRRRRRRRRRRRRRRRRRRRRR     RRRRRRRRRRRRRRR   RRRRRRRRRRRRRRRRRRRRR",
      "RRRRRRRRRRRRRRRR   RRRRRRRRRRRRRRRRRRRRRR    RRRRRRRRRRRRRRRRRRRRRRRRRR   RRRRRRRRRRRRRRRRRRRRRR     RRRRRRRRRRRRRRR   RRRRRRRRRRRRRRRRRRRRR",
    ],
    ennemis: [
      { colonne: 13, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 33, ligne: 14, nom: "aspicot", capacite: "dard-venin" },  // dans le premier tunnel
      { colonne: 56, ligne: 10, nom: "aspicot", capacite: "dard-venin" },  // sur la roche au-dessus des pics
      { colonne: 66, ligne: 14, nom: "aspicot", capacite: "balle-ombre" },
      { colonne: 80, ligne: 14, nom: "aspicot", capacite: "balle-ombre" }, // dans le deuxième tunnel
      { colonne: 89, ligne: 14, nom: "simularbre", capacite: "dard-venin" },
      { colonne: 106, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 121, ligne: 14, nom: "aspicot", capacite: "balle-ombre" },
    ],
  },

  // ---------- Niveau 6 : retour dans la plaine, avec des escaliers et un fantominus dans un bac en briques ----------
  {
    nom: "Les collines",
    fond: "plaine",
    carte: [
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "                                         ooo                ooooo                                    ooo",
      "                                                                                      oo",
      "                                                 ooo",
      "       ooo   ?                          BB?BB             B       B    oooo          X  X           B?B?B",
      "                      ooo           X            BBB      BBBB?BBBB                 XX  XX                            ooo",
      "                              X     X                                              XXX  XXX",
      "   P                          X     X                                   ^^        XXXX  XXXX",
      "######################   #######################     #################################  ##############################   ####################",
      "######################   #######################     #################################  ##############################   ####################",
    ],
    ennemis: [
      { colonne: 17, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 33, ligne: 14, nom: "salameche", capacite: "flammeche" },   // coincé entre les deux colonnes de pierre
      { colonne: 42, ligne: 10, nom: "aspicot", capacite: "dard-venin" },    // sur les briques
      { colonne: 55, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 62, ligne: 11, nom: "fantominus", capacite: "balle-ombre" }, // dans le bac : il va et vient entre les deux briques du bord
      { colonne: 77, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 96, ligne: 14, nom: "salameche", capacite: "flammeche" },
      { colonne: 108, ligne: 14, nom: "simularbre", capacite: "dard-venin" },
      { colonne: 114, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
    ],
  },

  // ---------- Niveau 7 : une petite pause, sans danger, avec un centre Pokémon pour se soigner ----------
  {
    nom: "Le centre Pokémon",
    fond: "plaine",
    carte: [
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "   P",
      "########################################",
      "########################################",
    ],
    ennemis: [],
    centresPokemon: [
      { colonne: 20, ligne: 14 },
    ],
  },

  // ---------- Niveau 8 : la grande plaine, avec une grande fosse à traverser sur des plateformes ----------
  {
    nom: "La grande plaine",
    fond: "plaine",
    carte: [
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "                                                  ooo                     ooo",
      "                                                                                                                ooo                ooo",
      "",
      "                                   ooo            B?B  oo                B?B?B",
      "       ooo  ?B?          oooo                                                                 ooo              X   X              BB?BB",
      "                                              BB       BB             X         X                             XX   XX                         ooo",
      "                                  X   X                               X         X                            XXX   XXX",
      "   P                              X^^^X                               X         X                           XXXX   XXXX                  ^^",
      "#########################    ###############               ##################################     ##############   ###########################   ####################",
      "#########################    ###############               ##################################     ##############   ###########################   ####################",
    ],
    ennemis: [
      { colonne: 18, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 21, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 51, ligne: 9, nom: "aspicot", capacite: "dard-venin" },      // sur la plateforme du milieu de la fosse
      { colonne: 63, ligne: 14, nom: "salameche", capacite: "flammeche" },
      { colonne: 75, ligne: 14, nom: "fantominus", capacite: "balle-ombre" }, // dans l'enclos, à la hauteur du Pokémon
      { colonne: 86, ligne: 14, nom: "aspicot", capacite: "balle-ombre" },
      { colonne: 89, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 103, ligne: 14, nom: "simularbre", capacite: "dard-venin" },
      { colonne: 123, ligne: 14, nom: "salameche", capacite: "flammeche" },
      { colonne: 132, ligne: 10, nom: "aspicot", capacite: "dard-venin" },    // sur les briques
      { colonne: 135, ligne: 14, nom: "aspicot", capacite: "balle-ombre" },
    ],
  },

  // ---------- Niveau 9 : une petite pause, sans danger, avec un centre Pokémon pour se soigner ----------
  {
    nom: "Le centre Pokémon",
    fond: "plaine",
    carte: [
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "   P",
      "########################################",
      "########################################",
    ],
    ennemis: [],
    centresPokemon: [
      { colonne: 20, ligne: 14 },
    ],
  },

  // ---------- Niveau 10 : le désert, avec des dunes, des ruines en briques, une cuvette de pics et des Onix ----------
  {
    nom: "Le désert",
    fond: "desert",
    meteo: "tempete-sable",
    carte: [
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "                                                                                 ooo",
      "                                             ooo                                                  ooo           ooo",
      "                         ooo                                                                 ooo                                         ooo",
      "                                                                oooo             ?B?",
      "       ooo  ?                      ooo      B?B?B                                                 B?B          BB?BB",
      "                         SSS                                  SS    SS       B         B     BBB                                         SSS    ooo",
      "                        SSSSS                                SSS    SSS      B         B                                                SSSSS",
      "   P                   SSSSSSS                              SSSS^^^^SSSS     B         B                                ^^             SSSSSSS",
      "SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS   SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS            SSSSSSSSSSSSSSSSSSSSS   SSSSSSSSSSSSSSSSSSSSSSS",
      "SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS   SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS            SSSSSSSSSSSSSSSSSSSSS   SSSSSSSSSSSSSSSSSSSSSSS",
    ],
    ennemis: [
      { colonne: 10, ligne: 14, nom: "onix", capacite: "armure" },            // il ne fait que se protéger
      { colonne: 13, ligne: 14, nom: "simularbre", capacite: "protection" },  // il protège l'onix et l'aspicot, à 3 cases de lui
      { colonne: 16, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 26, ligne: 11, nom: "salameche", capacite: "flammeche" },    // en haut de la première dune
      { colonne: 41, ligne: 14, nom: "aspicot", capacite: "anti-air" },       // sous les ruines : il vise ceux qui sautent
      { colonne: 52, ligne: 14, nom: "onix", capacite: "charge" },
      { colonne: 69, ligne: 11, nom: "aspicot", capacite: "dard-venin" },     // sur la dune, de l'autre côté des pics
      { colonne: 82, ligne: 14, nom: "fantominus", capacite: "balle-ombre" }, // dans l'enclos en briques, à la hauteur du Pokémon
      { colonne: 99, ligne: 10, nom: "aspicot", capacite: "dard-venin" },     // sur la plateforme au-dessus de la fosse
      { colonne: 107, ligne: 14, nom: "salameche", capacite: "flammeche" },
      { colonne: 117, ligne: 14, nom: "arcko", capacite: "balle-graine" },
      { colonne: 130, ligne: 14, nom: "onix", capacite: "charge" },           // il garde l'autre bord du trou
      { colonne: 138, ligne: 11, nom: "salameche", capacite: "flammeche" },   // en haut de la dernière dune
    ],
    decorations: [
      { colonne: 20, ligne: 14, type: "cactus" },
      { colonne: 32, ligne: 14, type: "cactus" },
      { colonne: 56, ligne: 14, type: "cactus" },
      { colonne: 74, ligne: 14, type: "cactus" },
      { colonne: 89, ligne: 14, type: "cactus" },
      { colonne: 104, ligne: 14, type: "cactus" },
      { colonne: 145, ligne: 14, type: "cactus" },
    ],
  },

  // ---------- Niveau 11 : la neige, avec une montagne à escalader, une crevasse et des Tiplouf ----------
  {
    nom: "La montagne enneigée",
    fond: "neige",
    meteo: "neige",
    carte: [
      "",
      "",
      "",
      "                                                  oo ? oo",
      "",
      "",
      "",
      "                                                NNNNNNNNNNN",
      "                               ooo              NNNNNNNNNNN                                           ooo",
      "                                     NNNNNNNNNNNNNNNNNNNNNN",
      "                                     NNNNNNNNNNNNNNNNNNNNNNNNNNNNN                              oooo",
      "       ooo  ?                        NNNNNNNNNNNNNNNNNNNNNNNNNNNNN         B?B                        NNN           ooooo                   B?B?B",
      "                            NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN                                                                       X         X",
      "                            NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN                        NNNN                                     X         X",
      "   P                        NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN                                             ^^^                 X         X",
      "NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN   NNNNNNNNN               NNNNNNNNNNNNNNNNNNNN    NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN",
      "NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN   NNNNNNNNN               NNNNNNNNNNNNNNNNNNNN    NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN",
    ],
    ennemis: [
      { colonne: 17, ligne: 14, nom: "tiplouf", capacite: "pistolet-a-eau" },
      { colonne: 24, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 33, ligne: 11, nom: "arcko", capacite: "balle-graine" },       // sur la première marche de la montagne
      { colonne: 43, ligne: 8, nom: "tiplouf", capacite: "pistolet-a-eau" },    // sur la deuxième
      { colonne: 54, ligne: 6, nom: "onix", capacite: "boule-roc" },            // il garde le sommet
      { colonne: 63, ligne: 9, nom: "aspicot", capacite: "secretion" },         // dans la descente : il ralentit
      { colonne: 78, ligne: 14, nom: "simularbre", capacite: "jet-pierre" },    // au pied de la montagne : ses pierres tombent du ciel
      { colonne: 87, ligne: 14, nom: "aspicot", capacite: "mimi-queue" },       // il baisse la défense du Pokémon…
      { colonne: 91, ligne: 14, nom: "tiplouf", capacite: "pistolet-a-eau" },   // … et celui-ci en profite
      { colonne: 100, ligne: 15, nom: "fantominus", capacite: "anti-air" },     // au fond de la crevasse : il vise ceux qui sautent au-dessus
      { colonne: 112, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 124, ligne: 14, nom: "arcko", capacite: "balle-graine" },      // de l'autre côté des pics
      { colonne: 142, ligne: 14, nom: "onix", capacite: "charge" },             // coincé entre les deux colonnes de pierre
      { colonne: 153, ligne: 14, nom: "tiplouf", capacite: "pistolet-a-eau" },
    ],
    decorations: [
      { colonne: 6, ligne: 14, type: "sapin" },
      { colonne: 21, ligne: 14, type: "sapin" },
      { colonne: 35, ligne: 11, type: "sapin" },
      { colonne: 40, ligne: 8, type: "sapin" },
      { colonne: 61, ligne: 9, type: "sapin" },
      { colonne: 70, ligne: 12, type: "sapin" },
      { colonne: 85, ligne: 14, type: "sapin" },
      { colonne: 109, ligne: 14, type: "sapin" },
      { colonne: 122, ligne: 14, type: "sapin" },
      { colonne: 134, ligne: 14, type: "sapin" },
      { colonne: 150, ligne: 14, type: "sapin" },
      { colonne: 158, ligne: 14, type: "sapin" },
    ],
  },

  // ---------- Niveau 12 : au fond de la grotte, avec deux galeries l'une au-dessus de l'autre, un gouffre, un tunnel à stalactites et une montée ----------
  {
    nom: "La grotte profonde",
    fond: "grotte",
    carte: [
      "RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR",
      "RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR",
      "         RRR       RR           RR             RR        RR              RRRR    RRRRRRRRRRRRRRRRRRRRRRR     RR                    RRR        RRRRRRRRRRRR",
      "         RRR       RR           RR             RR        RR              RRRR    RRRRRRRRRRRRRRRRRRRRRRR     RR         ooooo      RRR        RRRRRRRRRRRR",
      "         RRR       RR                          RR        RR              RRRR    RRRRRRRRRRRRRRRRRRRRRRR     RR                    RRR        RRRRRRRRRRRR",
      "          RR       RR                oo?oo               RR              RR      RRRRRRRRRRRRRRRRRRRRRRR     RR                    RRR        RRRRRRRRRRRR",
      "          RR                                             RR              RR      RRRRRRRRRRRRRRRRRRRRRRR                           RRR        RRRRRRRRRRRR",
      "                                                         RR              RR      RRRRRRRRRRRRRRRRRRRRRRR              RRRRRRRRR    RRR         RRRRRRRRRR",
      "                                                                    ooo           RRRRRRRRRRRRRRRRRRRRR               RRRRRRRRR                RRRRRRRRRR",
      "                              RRRRRRRRRRRRRRRRRRRRR                               RRRRRRRRRRRRRRRRRRRRR          RRRRRRRRRRRRRRRR",
      "                              RRRRRRRRRRRRRRRRRRRRR                                   RR        RR               RRRRRRRRRRRRRR",
      "       ooo  ?                                                       RRR               RR  oooo  RR               RRRRRRRRRRRRRR       oooo        ?R?",
      "                        RRR                                                                                 RRRRRRRRRRRRRRRRRRR  RRR",
      "                        RRR                 ooo              RRR                                            RRRRRRRRRRRRRRRRRRR",
      "   P                    RRR                                                                ^^        ^^     RRRRRRRRRRRRRRRRRRRooo",
      "RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR                  RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR    RRRRRRRRRRRRRRRRRRRRRR",
      "RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR                  RRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRR    RRRRRRRRRRRRRRRRRRRRRR",
    ],
    ennemis: [
      { colonne: 15, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 21, ligne: 14, nom: "arcko", capacite: "balle-graine" },
      { colonne: 37, ligne: 8, nom: "aspicot", capacite: "secretion" },         // dans la galerie du haut : il ralentit…
      { colonne: 45, ligne: 8, nom: "tiplouf", capacite: "pistolet-a-eau" },    // … et celui-ci en profite
      { colonne: 42, ligne: 14, nom: "onix", capacite: "charge" },              // dans la galerie du bas
      { colonne: 66, ligne: 6, nom: "fantominus", capacite: "bombe-beurk" },    // au-dessus du gouffre, entre les deux stalactites : ses bombes tombent sur ceux qui traversent
      { colonne: 79, ligne: 14, nom: "salameche", capacite: "flammeche" },      // il garde l'autre bord du gouffre
      { colonne: 89, ligne: 14, nom: "simularbre", capacite: "jet-pierre" },    // dans le tunnel : ses pierres tombent du plafond
      { colonne: 99, ligne: 14, nom: "aspicot", capacite: "balle-ombre" },
      { colonne: 106, ligne: 14, nom: "aspicot", capacite: "mimi-queue" },      // au pied de la montée
      { colonne: 115, ligne: 8, nom: "arcko", capacite: "balle-graine" },       // sur la deuxième marche
      { colonne: 123, ligne: 6, nom: "onix", capacite: "boule-roc" },           // il garde le sommet
      { colonne: 144, ligne: 14, nom: "onix", capacite: "charge" },             // de l'autre côté du trou
      { colonne: 147, ligne: 14, nom: "simularbre", capacite: "protection" },   // il protège l'onix et la salamèche, à 3 cases de lui
      { colonne: 150, ligne: 14, nom: "salameche", capacite: "flammeche" },
    ],
  },

  // ---------- Niveau 13 : une petite pause, sans danger, avec un centre Pokémon pour se soigner ----------
  {
    nom: "Le centre Pokémon",
    fond: "plaine",
    carte: [
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "   P",
      "########################################",
      "########################################",
    ],
    ennemis: [],
    centresPokemon: [
      { colonne: 20, ligne: 14 },
    ],
  },

  // ---------- Niveau 14: la plage, avec des flaques, la mer à traverser (en sautant sur les briques ou en marchant au fond) et des Tiplouf ----------
  {
    nom: "La plage",
    fond: "plage",
    carte: [
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "                                                          oooo     ooo          oooo                      ooo",
      "                                ooo                                                       ooo                                       ?",
      "       ooo  ?                          B?B                BBBB            B?B   BBBB                     B?B?B              oooo             ?B?B?",
      "                    ooooo                                          XXX                                                               SS",
      "                                SSS            SSSSSSS~~~~~~~~~~~~~XXX~~~~~~~~~~~~~~~~~~SSSSSSSSS                                   SSSS",
      "   P                           SSSSS          SSSSSSSS~~~~~~~~~~~~~XXX~~~~~~~~~~~~~~~~~~SSSSSSSSSS                  ^^             SSSSSS",
      "SSSSSSSSSSSSSSSSSS~~~~~~~~~SSSSSSSSSSSSSSSSSSSSSSSSSSS~~~~~~~~~~~~~XXX~~~~~~~~~~~~~~~~~~SSSSSSSSSSSSSSSS~~~~~~~~~SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS",
      "SSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSSS",
    ],
    ennemis: [
      { colonne: 14, ligne: 14, nom: "aspicot", capacite: "dard-venin" },
      { colonne: 22, ligne: 15, nom: "tiplouf", capacite: "pistolet-a-eau" },   // dans la première flaque
      { colonne: 33, ligne: 12, nom: "salameche", capacite: "flammeche" },      // en haut de la petite dune
      { colonne: 42, ligne: 14, nom: "simularbre", capacite: "dard-venin" },    // un faux arbre caché parmi les palmiers
      { colonne: 50, ligne: 12, nom: "arcko", capacite: "balle-graine" },       // sur la rive, avant la mer
      { colonne: 60, ligne: 10, nom: "aspicot", capacite: "dard-venin" },       // sur les premières briques au-dessus de la mer
      { colonne: 64, ligne: 15, nom: "tiplouf", capacite: "pistolet-a-eau" },   // au fond de la mer, avant le rocher
      { colonne: 78, ligne: 15, nom: "tiplouf", capacite: "pistolet-a-eau" },   // au fond de la mer, après le rocher
      { colonne: 81, ligne: 10, nom: "aspicot", capacite: "secretion" },        // sur les dernières briques : il ralentit ceux qui passent
      { colonne: 92, ligne: 12, nom: "onix", capacite: "charge" },              // il garde l'autre rive
      { colonne: 101, ligne: 14, nom: "salameche", capacite: "flammeche" },
      { colonne: 108, ligne: 15, nom: "tiplouf", capacite: "pistolet-a-eau" },  // dans la deuxième flaque, sous les briques
      { colonne: 114, ligne: 14, nom: "aspicot", capacite: "anti-air" },        // avant les pics : il vise ceux qui sautent
      { colonne: 122, ligne: 14, nom: "arcko", capacite: "balle-graine" },
      { colonne: 128, ligne: 14, nom: "aspicot", capacite: "mimi-queue" },      // il baisse la défense du Pokémon…
      { colonne: 133, ligne: 11, nom: "salameche", capacite: "flammeche" },     // … et celui-ci en profite, en haut de la dernière dune
      { colonne: 139, ligne: 14, nom: "onix", capacite: "charge" },
      { colonne: 142, ligne: 14, nom: "simularbre", capacite: "protection" },   // il protège l'onix et le tiplouf, à 3 cases de lui
      { colonne: 145, ligne: 14, nom: "tiplouf", capacite: "pistolet-a-eau" },
    ],
    decorations: [
      { colonne: 7, ligne: 14, type: "palmier" },
      { colonne: 15, ligne: 14, type: "palmier" },
      { colonne: 29, ligne: 14, type: "palmier" },
      { colonne: 37, ligne: 14, type: "palmier" },
      { colonne: 44, ligne: 14, type: "palmier" },
      { colonne: 51, ligne: 12, type: "palmier" },
      { colonne: 94, ligne: 12, type: "palmier" },
      { colonne: 100, ligne: 14, type: "palmier" },
      { colonne: 119, ligne: 14, type: "palmier" },
      { colonne: 126, ligne: 14, type: "palmier" },
      { colonne: 149, ligne: 14, type: "palmier" },
      { colonne: 153, ligne: 14, type: "palmier" },
    ],
  },
];
