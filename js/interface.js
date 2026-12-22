// =====================================================
//  Bandeau en haut de l'écran et écrans (titre, pause, victoire…)
// =====================================================

function dessinerHUD() {
  ctx.font = "bold 20px system-ui, sans-serif";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  texteContour(`PV  ${Math.max(0, joueur.pv)} / ${joueur.espece.pv}`, 20, 26);
  dessinerPiece(172, 26, 0);
  texteContour(`× ${String(nbPieces).padStart(2, "0")}`, 186, 26);
  ctx.textAlign = "right";
  texteContour(`NIVEAU  ${numeroNiveau + 1}`, W - 20, 26);
  dessinerEquipe();
  dessinerCapacites();
  dessinerObjets();
}

// L'équipe, sous les PV : le nom de chaque Pokémon avec une petite barre de PV en dessous.
// Celui qui est en jeu est en jaune, ceux qui sont K.O. en gris.
function dessinerEquipe() {
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.textAlign = "left";
  let x = 20;
  equipe.forEach((p, rang) => {
    const nom = p.espece.nom;
    const largeur = ctx.measureText(nom).width;
    const couleur = p.pv <= 0 ? "#8a8f9c" : rang === rangActif ? "#ffe27a" : "#fff";
    texteContour(nom, x, 52, couleur, 3);
    ctx.fillStyle = "rgba(20, 25, 40, 0.9)";
    ctx.fillRect(x, 61, largeur, 5);
    ctx.fillStyle = "#5bd46b";
    ctx.fillRect(x, 61, (largeur * Math.max(0, p.pv)) / p.espece.pv, 5);
    x += largeur + 14;
  });
}

// Les capacités d'un Pokémon du joueur, dans l'ordre de POKEMON_JOUABLES : pour chacune, sa fiche de CAPACITES et sa touche.
// Sert aussi à l'écran des Pokémon (ecran-equipe.js), pour ceux qui ne sont pas en jeu.
function capacitesDe(p) {
  return p.capacites
    .map((attribution) => ({
      capacite: CAPACITES.find((c) => c.id === attribution.capacite),
      touche: TOUCHES_JOUEUR[attribution.action],
    }))
    .filter((a) => a.capacite);
}

// Les capacités du Pokémon en jeu
function capacitesDuJoueur() {
  return capacitesDe(joueur);
}

// « X : Pistolet à eau », « C : Sécrétion »… : chaque capacité du Pokémon avec sa touche et son nom de CAPACITES.
// Sert à l'écran titre et au petit texte d'aide sous le jeu.
function touchesDesCapacites() {
  return capacitesDuJoueur().map(({ capacite, touche }) => `${touche.toUpperCase()} : ${capacite.nom}`);
}

// « B : Baie Oran », « N : Baie Prine » : chaque objet d'OBJETS avec sa touche
function touchesDesObjets() {
  return OBJETS.map((objet) => `${TOUCHES_JOUEUR[objet.action].toUpperCase()} : ${objet.nom}`);
}

// Le petit texte d'aide sous le jeu (index.html) : « X : Pistolet à eau · C : Sécrétion · … · B : Baie Oran · … ».
// Il est réécrit chaque fois qu'un Pokémon est posé dans un niveau (poserJoueur dans joueur.js) : ce sont les capacités de celui qui est en jeu.
function ecrireAideCapacites() {
  document.getElementById("aide-capacites").textContent = [...touchesDesCapacites(), ...touchesDesObjets()].join(" · ");
}

// Pour l'écran titre : comment se servir de l'écrasement, seulement si le Pokémon l'a parmi ses capacités (sinon null)
function astuceEcrasement() {
  const ecrasement = capacitesDuJoueur().find(({ capacite }) => capacite.effet === "ecrasement");
  if (!ecrasement) return null;
  const { capacite, touche } = ecrasement;
  return `Active ${capacite.nom} avec ${touche.toUpperCase()}, puis saute sur un aspicot dans les ${capacite.duree} secondes`;
}

// En haut au milieu du bandeau : une case par capacité du Pokémon, avec sa touche et son nom,
// puis juste à droite une case par objet du sac (OBJETS), avec sa touche, son nom et combien il en reste.
const TAILLE_CASE_CAPACITE = 28;    // px
const ECART_CASES_CAPACITES = 90;   // px d'un centre de case au suivant : laisse la place aux noms
const DECALAGE_CASES_CAPACITES = -50; // px : les cases des capacités sont centrées un peu à gauche du milieu de l'écran
const ECART_CAPACITES_OBJETS = 20;  // px en plus entre la dernière capacité et le premier objet : on voit que ce sont deux groupes
const HAUT_CASES = 9;               // px : le haut des cases dans le bandeau

// Le centre horizontal de la case n° i du bandeau, quand le Pokémon a nbCapacites capacités :
// d'abord les capacités (i de 0 à nbCapacites - 1), puis les objets (i = nbCapacites pour le premier).
function milieuCase(i, nbCapacites) {
  const premiere = W / 2 + DECALAGE_CASES_CAPACITES - ((nbCapacites - 1) / 2) * ECART_CASES_CAPACITES;
  return premiere + i * ECART_CASES_CAPACITES + (i >= nbCapacites ? ECART_CAPACITES_OBJETS : 0);
}

function dessinerCapacites() {
  const liste = capacitesDuJoueur();
  liste.forEach(({ capacite, touche }, i) => dessinerCaseCapacite(capacite, touche, milieuCase(i, liste.length), HAUT_CASES));
}

// Une case d'objet : blanche tant qu'il en reste, grisée quand le sac n'en a plus.
// Son fond est vert, pour la distinguer des capacités.
function dessinerObjets() {
  const nbCapacites = capacitesDuJoueur().length;
  OBJETS.forEach((objet, i) => {
    const reste = sac[objet.id];
    const couleur = reste > 0 ? "#fff" : "#b4bac8";
    dessinerCase(milieuCase(nbCapacites + i, nbCapacites), HAUT_CASES, TOUCHES_JOUEUR[objet.action], `${objet.nom} ×${reste}`, {
      fond: "rgba(40, 85, 60, 0.85)", couleurTexte: couleur, couleurCadre: couleur,
    });
  });
}

// Une case de capacité, de centre horizontal « milieu » et de haut « y » :
//  - prête : cadre et texte blancs ;
//  - pendant son délai : grisée, et la case se remplit par le bas à mesure que le délai passe ;
//  - en cours (l'écrasement est actif, le Pokémon fonce avec cette charge, il a une armure,
//    ou la météo de cette capacité est là parce qu'un Pokémon l'a lancée) : cadre doré.
//    Armure et protection donnent la même armure : si le Pokémon a les deux capacités, leurs deux cases sont dorées.
//    Pareil pour la météo : la case est dorée même si c'est un ennemi qui l'a lancée.
function dessinerCaseCapacite(capacite, touche, milieu, y) {
  const prete = capacitePrete(joueur, capacite);
  const enCours = (capacite.effet === "ecrasement" && joueur.dureeEcrasement > 0)
    || (capacite.effet === "armure" && Boolean(joueur.armure))
    || (capacite.effet === "meteo" && meteoLancee?.nom === capacite.meteo)
    || joueur.charge?.capacite === capacite;
  const reste = capacite.delai > 0 ? (joueur.attentes[capacite.id] || 0) / capacite.delai : 0; // part du délai qui reste : de 1 à 0
  const couleurTexte = prete ? "#fff" : "#b4bac8";
  dessinerCase(milieu, y, touche, capacite.nom, {
    fond: "rgba(45, 60, 95, 0.85)", couleurTexte, couleurCadre: enCours ? "#ffe27a" : couleurTexte, reste,
  });
}

// Une case du bandeau (capacité ou objet), de centre horizontal « milieu » et de haut « y » :
// la touche au milieu de la case, le nom en dessous.
//   reste : la part de la case assombrie depuis le haut, de 0 à 1 (ce qui reste du délai d'une capacité)
function dessinerCase(milieu, y, touche, nom, { fond, couleurTexte, couleurCadre, reste = 0 }) {
  const taille = TAILLE_CASE_CAPACITE;
  const x = milieu - taille / 2;

  // Le fond
  ctx.beginPath();
  ctx.roundRect(x, y, taille, taille, 6);
  ctx.fillStyle = fond;
  ctx.fill();

  // Pendant le délai : la partie pas encore rechargée est assombrie (le haut de la case)
  if (reste > 0) {
    ctx.save();
    ctx.clip(); // on ne déborde pas des coins arrondis
    ctx.fillStyle = "rgba(10, 12, 20, 0.75)";
    ctx.fillRect(x, y, taille, taille * reste);
    ctx.restore();
  }

  // Le cadre
  ctx.lineWidth = 2;
  ctx.strokeStyle = couleurCadre;
  ctx.stroke();

  // La touche au milieu de la case, le nom en dessous
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 15px system-ui, sans-serif";
  texteContour(touche.toUpperCase(), milieu, y + taille / 2, couleurTexte);
  ctx.font = "bold 11px system-ui, sans-serif";
  texteContour(nom, milieu, y + taille + 9, couleurTexte, 3);
}

function dessinerEcran() {
  if (etat === "jeu" || etat === "transition") return;

  ctx.fillStyle = "rgba(15, 20, 35, 0.6)";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const clignote = Math.floor(temps * 2) % 2 === 0;

  const titre = (texte, couleur) => {
    ctx.font = "bold 60px system-ui, sans-serif";
    texteContour(texte, W / 2, 150, couleur, 8);
  };
  const lignes = (liste, y) => {
    ctx.font = "20px system-ui, sans-serif";
    liste.forEach((l, i) => texteContour(l, W / 2, y + i * 34));
  };
  const invite = (texte) => {
    ctx.font = "bold 26px system-ui, sans-serif";
    if (clignote) texteContour(texte, W / 2, 450, "#ffe27a");
  };

  if (etat === "titre") {
    titre("Super Pokémon Plateformer", "#ffb347");
    lignes([
      "← → : se déplacer       Espace ou ↑ : sauter (reste appuyé pour sauter plus haut)",
      [...touchesDesCapacites(), "M : voir la carte"].join("     "),
      [...touchesDesObjets(), `${TOUCHES_JOUEUR.equipe.toUpperCase()} : tes Pokémon`].join("     "),
      astuceEcrasement(), // rien si le Pokémon n'a pas l'écrasement
      `Ton équipe : ${equipe.map((p) => p.espece.nom).join(", ")}. Quand l'un est K.O., le suivant prend sa place.`,
      `Tape les blocs dorés par en dessous et va jusqu'au bout des ${NIVEAUX.length} niveaux !`,
    ].filter(Boolean), 240);
    if (sauvegarde) {
      const niveau = (sauvegarde.pointDeSauvegarde?.niveau ?? 0) + 1; // celui où il va reprendre
      invite(`Entrée pour continuer (niveau ${niveau}, pièces : ${sauvegarde.nbPieces})`);
      lignes([`${TOUCHES_JOUEUR.nouvellePartie.toUpperCase()} : nouvelle partie`], 490);
    } else invite("Appuie sur Entrée pour jouer");
  } else if (etat === "pause") {
    titre("Pause", "#fff");
    lignes(["Échap ou Entrée pour reprendre"], 250);
  } else if (etat === "victoire") {
    // Seulement après le dernier niveau : entre deux niveaux, c'est la transition (transition.js)
    titre("Bravo, tu as fini le jeu !", "#7dff9a");
    lignes([
      `Pièces : ${nbPieces}`,
      `Temps : ${Math.floor(chrono)} s`,
    ], 240);
    invite(pointDeSauvegarde ? "Entrée pour retourner au centre Pokémon" : "Entrée pour rejouer");
  } else if (etat === "gameover" && pointDeSauvegarde) {
    titre("K.O. !", "#ff7d7d");
    invite("Entrée pour retourner au centre Pokémon");
  } else if (etat === "gameover") {
    titre("Partie terminée", "#ff7d7d");
    invite("Entrée pour recommencer");
  }
}
