// =====================================================
//  Le Pokémon : l'équipe, déplacement, saut, dangers, arrivée
// =====================================================

// La fiche du POKEDEX du Pokémon en jeu
function especeDuJoueur() {
  return joueur.espece;
}

// Les Pokémon d'une nouvelle partie : un par ligne de POKEMON_JOUABLES (reglages.js), tous en pleine forme.
// Chacun garde d'un niveau à l'autre ses PV, son statut et son ralentissement, qu'il soit dans l'équipe ou en réserve ;
// le reste (position, vitesse, charge…) repart à zéro chaque fois qu'il est posé dans un niveau (poserJoueur).
function creerPokemons() {
  return POKEMON_JOUABLES.map(({ pokemon, capacites }) => {
    const espece = POKEDEX.find((p) => p.id === pokemon);
    return {
      espece,    // sa fiche du POKEDEX : taille, PV, types, dessin
      capacites, // ses capacités et leurs touches (POKEMON_JOUABLES)
      pv: espece.pv, // points de vie
      statut: null,  // brûlure, poison… (voir statuts.js)
      ralentissement: null, // sécrétion (voir ralentir dans statuts.js)
    };
  });
}

// L'équipe d'une nouvelle partie : les Pokémon d'EQUIPE_DE_DEPART (reglages.js), pris dans pokemons (creerPokemons), dans cet ordre.
// Ce sont les mêmes objets : un Pokémon blessé dans l'équipe l'est aussi dans pokemons.
function creerEquipe() {
  const liste = EQUIPE_DE_DEPART.map((id) => pokemons.find((p) => p.espece.id === id));
  if (liste.includes(undefined)) {
    console.warn("EQUIPE_DE_DEPART contient un Pokémon qui n'est pas dans POKEMON_JOUABLES (reglages.js) : il est ignoré.");
  }
  return liste.filter(Boolean);
}

// Les Pokémon en réserve : ceux qui ne sont pas dans l'équipe, dans l'ordre de POKEMON_JOUABLES
function reserve() {
  return pokemons.filter((p) => !equipe.includes(p));
}

// La hitbox d'un Pokémon de cette espèce posé sur une case :
// comme un ennemi, il est posé en bas de la case et centré dessus.
// x, y : le coin en haut à gauche de la case (en px).
function hitboxSurCase(x, y, espece) {
  return { x: x + (TILE - espece.l) / 2, y: y + TILE - espece.h, l: espece.l, h: espece.h };
}

// Le Pokémon de l'équipe qui est en jeu (equipe[rangActif]) devient « joueur », posé sur la case (x, y) :
// tout repart à zéro, sauf ses PV, son statut et son ralentissement.
function poserJoueur(x, y) {
  joueur = equipe[rangActif];
  Object.assign(joueur, hitboxSurCase(x, y, joueur.espece), {
    vx: 0, vy: 0, dir: 1,
    auSol: false, coyote: 0, memoSaut: 0, anim: 0,
    dureeEcrasement: 0,
    charge: null, // sa charge en cours (voir charge.js)
    attentes: {}, // secondes à attendre avant de pouvoir relancer chaque capacité (voir capacitePrete dans tirs.js)
    armure: null, // sa défense augmentée (voir proteger dans statuts.js) : elle repart à zéro, comme les délais
    baisseDefense: null, // sa défense baissée (voir affaiblir dans statuts.js) : pareil
    types: [...joueur.espece.types], // une copie, comme pour les ennemis : on peut la changer sans toucher au POKEDEX
    delaiPics: 0,   // tant que c'est > 0, les pics ne blessent pas
    delaiEau: 0,    // pareil pour l'eau, s'il est de type feu
    invincible: 0,  // tant que c'est > 0, rien ne le blesse (voir envoyerPokemon)
    mort: false, timerMort: 0,
  });
  ecrireAideCapacites(); // le petit texte sous le jeu montre les capacités de ce Pokémon
}

// Juste après être entré en jeu, le Pokémon ne peut pas être blessé (il clignote) : voir envoyerPokemon
function estInvincible(j) {
  return j.invincible > 0;
}

function approcher(valeur, cible, pas) {
  return valeur < cible ? Math.min(valeur + pas, cible) : Math.max(valeur - pas, cible);
}

// obeitAuxTouches = false pendant la transition entre deux niveaux (transition.js) :
// le Pokémon continue de tomber et de glisser, mais on fait comme si aucune touche n'était appuyée.
function majJoueur(dt, obeitAuxTouches = true) {
  const j = joueur;
  const tenues = obeitAuxTouches ? touches : {};  // les touches enfoncées
  const pressees = obeitAuxTouches ? appuye : {}; // les touches qui viennent d'être enfoncées

  if (j.mort) {
    appliquerGravite(j, dt);
    j.y += j.vy * dt;
    j.timerMort -= dt;
    if (j.timerMort <= 0) finDeVie();
    return;
  }

  // Déplacement horizontal, sauf pendant une charge : c'est alors elle qui décide de la vitesse
  // (arrêt pendant la préparation, puis le dash : voir charge.js).
  const sens = (tenues.droite ? 1 : 0) - (tenues.gauche ? 1 : 0);
  if (majCharge(j, dt)) {
    // la charge a déjà choisi la vitesse
  } else if (sens !== 0) {
    j.dir = sens;
    let accel = j.auSol ? ACCEL_SOL : ACCEL_AIR;
    if (j.vx * sens < 0) accel *= 2; // demi-tour plus nerveux
    j.vx = approcher(j.vx, sens * VITESSE_MARCHE * facteurVitesse(j), accel * dt); // moins vite s'il est ralenti
  } else {
    j.vx = approcher(j.vx, 0, (j.auSol ? FRICTION_SOL : FRICTION_SOL * 0.25) * dt);
  }

  // Saut
  // - memoSaut : un appui un peu trop tôt avant d'atterrir compte quand même
  // - coyote : on peut encore sauter juste après avoir quitté le bord
  if (pressees.saut) j.memoSaut = 0.12;
  j.memoSaut -= dt;
  j.coyote -= dt;
  if (j.memoSaut > 0 && j.coyote > 0) {
    j.vy = -(FORCE_SAUT + Math.abs(j.vx) * 0.15); // on saute un peu plus haut en marchant
    j.memoSaut = 0;
    j.coyote = 0;
    sons.saut();
  }

  // Une capacité est activée une seule fois par appui sur sa touche, et seulement si son délai est écoulé
  // (sinon l'appui ne fait rien : voir capacitePrete dans tirs.js).
  j.dureeEcrasement = Math.max(0, j.dureeEcrasement - dt);
  majAttentes(j, dt);
  for (const attribution of j.capacites) {
    if (!pressees[attribution.action]) continue;
    const capacite = CAPACITES.find((c) => c.id === attribution.capacite);
    if (capacite) activerCapacite(j, capacite, "joueur"); // un projectile, une charge ou un écrasement
  }
  majObjets(j, pressees); // les baies du sac (objets.js)

  // Gravité : plus forte si on relâche le saut, pour faire des petits sauts
  appliquerGravite(j, dt, j.vy < 0 && !tenues.saut ? 2.5 : 1);

  // Collisions avec le décor
  const basAvant = j.y + j.h;
  const xAvantDeplacement = j.x;
  const res = deplacer(j, dt);
  suivreCharge(j, xAvantDeplacement, res); // le dash s'arrête au bout de sa distance, ou contre un mur
  j.auSol = res.sol;
  if (j.auSol) j.coyote = 0.1;
  if (res.tete.length > 0) frapperBloc(blocLePlusProche(res.tete, j));
  noterPointSur(j); // si le Pokémon suivant doit prendre sa place, il pourra apparaître ici

  j.anim += Math.abs(j.vx) * dt;

  // Dangers
  if (j.y > hauteurNiveau) return tomberDansUnTrou(j);
  j.invincible = Math.max(0, j.invincible - dt);
  j.delaiPics = Math.max(0, j.delaiPics - dt);
  if (j.delaiPics === 0 && touchePics(j)) {
    j.delaiPics = DELAI_PICS;
    j.vy = -FORCE_SAUT * 0.7; // le Pokémon rebondit hors des pics
    blesserJoueur(partDesPV(j, PART_PV_PICS));
    if (j.mort) return;
  }
  majEau(j, dt); // l'eau blesse un Pokémon de type feu (types.js)
  if (j.mort) return;
  majRalentissement(j, dt);
  majDefense(j, dt); // son armure et sa baisse de défense s'usent
  majStatut(j, dt); // la brûlure ou le poison font perdre des PV de temps en temps
  if (j.mort) return;

  // Centre Pokémon : le Pokémon passe devant sans être bloqué, et il est soigné s'il est blessé.
  // Le centre devient aussi le point de sauvegarde (s'il est K.O., c'est là qu'il reprendra),
  // et les niveaux déjà quittés repartent à neuf (sauvegarderAuCentre).
  for (const centre of centresPokemon) {
    if (!chevauche(j, centre)) continue;
    soignerEquipe();
    sauvegarderAuCentre(centre);
  }

  // Pièces
  for (const p of pieces) {
    if (chevauche(j, p)) {
      p.prise = true;
      nbPieces++;
      sons.piece();
    }
  }
  pieces = pieces.filter((p) => !p.prise);

  // Les dégâts de contact ne s'appliquent qu'avec la capacité correspondante.
  const tombait = j.vy > 0;
  for (const e of ennemis) {
    if (e.mort || !chevauche(j, e)) continue;
    const tombeSurLeDessus = tombait && basAvant <= e.y + 12;
    if (tombeSurLeDessus && j.dureeEcrasement > 0) {
      const capaciteEcrasement = CAPACITES.find((c) => c.id === "ecrasement");
      subirCapacite(e, capaciteEcrasement, j);
      j.vy = tenues.saut ? -FORCE_SAUT : -FORCE_SAUT * 0.6;
    } else if (!tombeSurLeDessus) {
      toucherParCharge(j, e); // seulement s'il est en train de foncer, et une fois par ennemi (voir charge.js)
    }
  }

  if (dansLArrivee(j)) finirNiveau();
  else if (dansLeRetour(j)) revenirAuNiveauPrecedent();
}

// Arrivée : les CASES_ARRIVEE dernières colonnes de la carte
function dansLArrivee(zone) {
  return zone.x + zone.l > largeurNiveau - CASES_ARRIVEE * TILE;
}

// Retour en arrière : les CASES_ARRIVEE premières colonnes ramènent au niveau précédent (le niveau 1 n'en a pas)
function dansLeRetour(zone) {
  return zone.x < CASES_ARRIVEE * TILE && numeroNiveau > 0;
}

// ---------- Les points sûrs : où le Pokémon réapparaît après une chute, et où le suivant apparaît après un K.O. ----------
// À chaque image, la case où se tient le Pokémon est notée dans pointsSurs (etat.js) si c'est un endroit sûr :
//  - il est posé sur le sol, sans toucher de pics ;
//  - il a tous les pieds sur du solide : toutes les colonnes sous sa hitbox (sinon il est au bord d'un trou).
// Il y réapparaît après une chute dans un trou (tomberDansUnTrou) : sur le bord d'où il a sauté.
// Après un K.O., le suivant apparaît sur le point sûr le plus récent où il tient (pointDeRetour) :
//  - tué au sol par un ennemi : là où il était, ou presque ;
//  - K.O. en tombant dans un trou, ou tué en plein saut au-dessus : sur le bord d'où il a sauté ;
//  - tué par des pics : juste avant les pics.
function noterPointSur(j) {
  if (!j.auSol || touchePics(j)) return;
  const ligneSol = Math.floor((j.y + j.h + 1) / TILE); // la rangée de cases sous ses pieds
  const c1 = Math.floor(j.x / TILE), c2 = Math.floor((j.x + j.l - 0.01) / TILE);
  for (let c = c1; c <= c2; c++) {
    if (!estSolide(tuileA(c, ligneSol))) return; // un pied dans le vide
  }
  // La case où il se tient : celle sous son milieu, juste au-dessus du sol (son coin en haut à gauche, comme depart)
  const x = Math.floor(milieuX(j) / TILE) * TILE;
  const y = (ligneSol - 1) * TILE;
  const dernier = pointsSurs[pointsSurs.length - 1];
  if (dernier.x === x && dernier.y === y) return; // il n'a pas changé de case
  // Une case déjà notée passe à la fin, au lieu d'être notée deux fois :
  // la liste ne grandit pas quand il fait des allers-retours, elle a au plus une fois chaque case du niveau.
  pointsSurs = pointsSurs.filter((p) => p.x !== x || p.y !== y);
  pointsSurs.push({ x, y });
}

// Un Pokémon de cette espèce peut-il apparaître sur ce point ?
// Les Pokémon n'ont pas tous la même taille : là où Salamèche tenait, Onix (2 × 2 cases) peut toucher le plafond ou un mur.
// Il ne doit pas non plus toucher de pics, ni d'eau s'il est de type feu, ni arriver dans les colonnes qui font changer de niveau.
// (Un point au fond de l'eau reste sûr pour les autres : il a été noté par un Pokémon qui y marchait.)
function pointConvient(point, espece) {
  const zone = hitboxSurCase(point.x, point.y, espece);
  return tuilesTouchees(zone).length === 0 && !touchePics(zone) && !(craintLEau(espece) && toucheEau(zone))
    && !dansLArrivee(zone) && !dansLeRetour(zone);
}

// Le point sûr le plus récent où ce Pokémon peut apparaître.
// La liste commence toujours par la case d'arrivée dans le niveau (chargerNiveau) ;
// si aucun point ne convient, on prend quand même le plus récent.
function pointDeRetour(espece) {
  for (let i = pointsSurs.length - 1; i >= 0; i--) {
    if (pointConvient(pointsSurs[i], espece)) return pointsSurs[i];
  }
  return pointsSurs[pointsSurs.length - 1];
}

function blocLePlusProche(liste, j) {
  const centre = j.x + j.l / 2;
  const distance = (t) => Math.abs((t.c + 0.5) * TILE - centre);
  return liste.reduce((meilleur, t) => (distance(t) < distance(meilleur) ? t : meilleur));
}

function frapperBloc(t) {
  const type = grille[t.r][t.c];
  if (type === "?") {
    grille[t.r][t.c] = "U"; // bloc vide
    gagnerPieces(PIECES_BLOC, t.c * TILE + TILE / 2, t.r * TILE);
  } else if (type === "B" || type === "U") {
    sons.bloc();
  }
  if (type === "B" || type === "?") rebonds[t.c + "," + t.r] = 0;
}

function touchePics(j) {
  const c1 = Math.floor(j.x / TILE), c2 = Math.floor((j.x + j.l - 0.01) / TILE);
  const r1 = Math.floor(j.y / TILE), r2 = Math.floor((j.y + j.h - 0.01) / TILE);
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      const zone = { x: c * TILE + 4, y: r * TILE + 12, l: 24, h: 20 };
      if (tuileA(c, r) === "^" && chevauche(j, zone)) return true;
    }
  }
  return false;
}

// Une part des PV de départ du Pokémon (ceux de sa fiche du POKEDEX), arrondie au-dessus : au moins 1 PV.
// Ce que coûtent les pics (PART_PV_PICS) et les trous (PART_PV_TROU) : chaque Pokémon en supporte autant, quels que soient ses PV.
function partDesPV(j, part) {
  return Math.ceil(j.espece.pv * part);
}

// Le Pokémon est tombé dans un trou : il perd PART_PV_TROU de ses PV de départ (arrondi au-dessus), même s'il est invincible.
//  - S'il lui en reste, il réapparaît sur le dernier point sûr où il tient (le bord d'où il a sauté, voir noterPointSur),
//    et il est invincible un moment (DUREE_INVINCIBILITE) : un ennemi a pu s'approcher de ce point.
//    Sa charge en cours s'arrête (sinon il repartirait dans le trou) ; il garde le reste : délais des capacités, statut…
//  - Sinon, il est K.O. en tombant, et le suivant de l'équipe prend sa place (finDeVie).
// Pendant la transition entre deux niveaux, il ne perd rien, mais il réapparaît quand même (sinon il tomberait pour toujours).
function tomberDansUnTrou(j) {
  const degats = partDesPV(j, PART_PV_TROU);
  if (degats >= j.pv && etat !== "transition") return blesserJoueur(degats, true);
  const point = pointDeRetour(j.espece);
  Object.assign(j, hitboxSurCase(point.x, point.y, j.espece), {
    vx: 0, vy: 0, auSol: false, coyote: 0, memoSaut: 0, charge: null,
  });
  blesserJoueur(degats, true); // une fois replacé : le « -N » s'affiche au-dessus de lui
  j.invincible = DUREE_INVINCIBILITE;
  sons.chute();
}

// Retire des points de vie au Pokémon ; il est K.O. quand il n'en a plus.
// tombeDansLeVide : il est tombé dans un trou. Ça choisit l'animation de K.O. (chute ou petit saut),
// et un trou blesse même s'il est invincible (voir tomberDansUnTrou).
// couleur : celle du « -N » (par exemple la couleur du statut, pour les dégâts de brûlure ou de poison).
function blesserJoueur(degats, tombeDansLeVide = false, couleur = COULEUR_DEGATS_JOUEUR) {
  if (etat === "transition") return; // pendant la transition entre deux niveaux, le Pokémon est invulnérable
  if (estInvincible(joueur) && !tombeDansLeVide) return;
  afficherDegats(joueur, degats, couleur);
  joueur.pv -= degats;
  if (joueur.pv <= 0) mourir(tombeDansLeVide);
}

// Remet un Pokémon de l'équipe en pleine forme, même s'il était K.O. : tous ses PV, plus de brûlure ni de poison, et plus ralenti.
function remettreEnForme(p) {
  p.pv = p.espece.pv;
  p.statut = null;
  p.ralentissement = null;
}

// Au centre Pokémon : tous les Pokémon, ceux de l'équipe et ceux de la réserve, sont remis en pleine forme, K.O. compris.
// S'ils le sont déjà, rien ne se passe : le Pokémon peut rester devant le centre sans être soigné en boucle.
function soignerEquipe() {
  const aSoigner = pokemons.filter((p) => p.pv < p.espece.pv || p.statut || p.ralentissement);
  if (aSoigner.length === 0) return;
  aSoigner.forEach(remettreEnForme);
  ajouterTexte(joueur.x + joueur.l / 2, joueur.y - 10, "Soigné !", COULEUR_SOIN);
  sons.soin();
}

function mourir(tombeDansLeVide) {
  const j = joueur;
  if (j.mort) return;
  j.mort = true;
  j.vx = 0;
  j.vy = tombeDansLeVide ? 0 : -550;
  j.timerMort = tombeDansLeVide ? 1.2 : 2;
  // un peu plus haut que le « -N », et dans l'écran même s'il est tombé dans un trou
  ajouterTexte(j.x + j.l / 2, Math.min(j.y - 28, hauteurNiveau - 40), `${j.espece.nom} est K.O. !`, COULEUR_DEGATS_JOUEUR);
  sons.mort();
}

// L'animation de K.O. est finie : le Pokémon suivant de l'équipe prend sa place.
// S'il n'en reste aucun en forme, la partie est perdue.
function finDeVie() {
  const suivant = rangDuSuivant();
  if (suivant === -1) etat = "gameover";
  else envoyerPokemon(suivant);
}

// Le rang (dans equipe) du prochain Pokémon qui a encore des PV, en suivant l'ordre de l'équipe
// à partir de celui qui est en jeu (après le dernier, on repart du premier). -1 s'ils sont tous K.O.
function rangDuSuivant() {
  for (let i = 1; i < equipe.length; i++) {
    const rang = (rangActif + i) % equipe.length;
    if (equipe[rang].pv > 0) return rang;
  }
  return -1;
}

// Le Pokémon de ce rang entre en jeu à la place de celui qui est K.O. :
//  - il apparaît sur le dernier point sûr où il tient (pointDeRetour), en regardant du même côté ;
//  - les tirs ennemis encore en vol disparaissent (pendant l'animation de K.O., ils étaient arrêtés juste à côté de lui) ;
//  - pendant DUREE_INVINCIBILITE secondes, rien ne le blesse et il clignote : il a le temps de sortir d'un encerclement.
// Les ennemis, eux, sont restés immobiles pendant l'animation de K.O. (majNiveau dans main.js).
function envoyerPokemon(rang) {
  const dir = joueur.dir;
  rangActif = rang;
  const point = pointDeRetour(equipe[rang].espece);
  poserJoueur(point.x, point.y);
  joueur.dir = dir;
  joueur.invincible = DUREE_INVINCIBILITE;
  tirs = tirs.filter((tir) => tir.camp !== "ennemi");
  ajouterTexte(joueur.x + joueur.l / 2, joueur.y - 10, `Vas-y ${joueur.espece.nom} !`);
  sons.envoi();
}

function finirNiveau() {
  if (etat !== "jeu") return; // la transition est déjà lancée : le Pokémon est encore au bout du niveau
  sons.victoire();
  if (estDernierNiveau()) etat = "victoire"; // plus de niveau après : on garde l'écran de fin
  else demarrerTransition(1);                // sinon, la transition emmène au niveau suivant
}

function revenirAuNiveauPrecedent() {
  if (etat !== "jeu") return; // la transition est déjà lancée : le Pokémon est encore au bord gauche
  sons.victoire(); // le même son que pour passer au niveau suivant
  demarrerTransition(-1);
}
