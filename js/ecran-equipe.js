// =====================================================
//  L'écran des Pokémon : l'équipe et la réserve.
//  On l'ouvre avec P pendant un niveau (main.js) ; le niveau attend derrière, comme pour la carte.
//  Partout, il montre les Pokémon du joueur : PV, statut, capacités.
//  Devant un centre Pokémon, on peut aussi changer l'équipe : un clic sur deux Pokémon les échange.
// =====================================================

// Les fiches : une par Pokémon, l'équipe sur la première rangée, la réserve sur la deuxième.
// Ce sont aussi leurs hitboxes : c'est là qu'on clique pour choisir un Pokémon.
const LARGEUR_FICHE = 260;  // px (moins s'il y a trop de Pokémon dans une rangée pour tenir dans l'écran)
const HAUTEUR_FICHE = 170;  // px
const ECART_FICHES = 30;    // px entre deux fiches d'une rangée
const MARGE_FICHES = 40;    // px au moins entre les fiches et les bords de l'écran
const HAUT_EQUIPE = 92;     // px : le haut des fiches de l'équipe
const HAUT_RESERVE = 318;   // px : le haut des fiches de la réserve

let centreOuvert = null;    // le centre Pokémon devant lequel l'écran a été ouvert (null : on ne peut que regarder)
let equipeALOuverture = []; // l'équipe telle qu'elle était à l'ouverture : en refermant, on voit si elle a changé
let selection = null;       // le Pokémon choisi par un premier clic, qui attend le second (null : aucun)
let clicEquipe = null;      // l'endroit d'un clic sur l'écran, que majEcranEquipe n'a pas encore traité

canvas.addEventListener("click", (e) => {
  if (etat === "equipe") clicEquipe = positionSouris(e); // positionSouris et souris sont dans carte-monde.js
});

// ---------- Où peut-on changer d'équipe ? ----------
// Seulement à certains endroits : pour l'instant, devant un centre Pokémon.
// Renvoie le centre que touche le Pokémon en jeu, ou null s'il n'est devant aucun.
// (Comme il est devant, toute l'équipe vient d'être soignée : voir soignerEquipe dans joueur.js.)
function endroitPourChanger() {
  return centresPokemon.find((centre) => chevauche(joueur, centre)) || null;
}

// ---------- Ouvrir et fermer l'écran ----------
function ouvrirEcranEquipe() {
  etat = "equipe";
  centreOuvert = endroitPourChanger();
  equipeALOuverture = [...equipe];
  selection = null;
  clicEquipe = null;
}

// En refermant : si l'équipe a changé (sa composition ou son ordre), c'est le premier de l'équipe qui entre en jeu
// (le premier qui n'est pas K.O., s'il y en a un). Il apparaît sur la case du centre, comme en reprenant au centre
// après un K.O. : elle convient à tous les Pokémon, même à Onix.
// Si l'équipe n'a pas changé, ou si le premier est déjà en jeu, rien ne bouge : il garde les délais de ses capacités.
function fermerEcranEquipe() {
  etat = "jeu";
  selection = null;
  const aChange = equipe.some((p, rang) => p !== equipeALOuverture[rang]);
  if (!aChange) return;
  rangActif = Math.max(0, equipe.findIndex((p) => p.pv > 0));
  if (equipe[rangActif] === joueur) return;
  const dir = joueur.dir;
  poserJoueur(centreOuvert.colonne * TILE, centreOuvert.ligne * TILE);
  joueur.dir = dir;
  rafales = rafales.filter((r) => r.camp !== "joueur"); // sinon la rafale de l'ancien Pokémon continuerait de tirer (balle graine)
  ajouterTexte(joueur.x + joueur.l / 2, joueur.y - 10, `Vas-y ${joueur.espece.nom} !`);
  sons.envoi();
}

// ---------- L'écran ouvert ----------
function majEcranEquipe() {
  if (clicEquipe) cliquerSurFiche(ficheSous(clicEquipe));
  clicEquipe = null;
  if (appuye.equipe || appuye.entree || appuye.pause) fermerEcranEquipe();

  // La petite main sur un Pokémon qu'on peut choisir ; la flèche normale ailleurs, et en quittant l'écran
  const surUneFiche = etat === "equipe" && souris && ficheCliquable(ficheSous(souris));
  canvas.style.cursor = surUneFiche ? "pointer" : "";
}

// Toutes les fiches de l'écran : { pokemon, zone ("equipe" ou "reserve"), rang dans sa rangée, x, y, l, h }
function fichesEcranEquipe() {
  return [...rangeeDeFiches(equipe, "equipe", HAUT_EQUIPE), ...rangeeDeFiches(reserve(), "reserve", HAUT_RESERVE)];
}

// Une rangée de fiches, centrée dans l'écran, de haut y
function rangeeDeFiches(liste, zone, y) {
  const n = liste.length;
  const l = Math.min(LARGEUR_FICHE, (W - 2 * MARGE_FICHES - (n - 1) * ECART_FICHES) / n);
  const debut = (W - n * l - (n - 1) * ECART_FICHES) / 2;
  return liste.map((pokemon, rang) => ({ pokemon, zone, rang, x: debut + rang * (l + ECART_FICHES), y, l, h: HAUTEUR_FICHE }));
}

// La fiche sous ce point, ou undefined s'il n'y en a pas
function ficheSous(point) {
  const clic = { ...point, l: 0, h: 0 }; // un point : une hitbox sans largeur ni hauteur
  return fichesEcranEquipe().find((f) => chevauche(clic, f));
}

// On ne peut choisir un Pokémon que devant un centre ; ailleurs, l'écran sert seulement à regarder
function ficheCliquable(fiche) {
  return Boolean(fiche && centreOuvert);
}

// Un clic sur une fiche :
//  - le premier choisit ce Pokémon ; un clic sur le même le laisse ;
//  - le second l'échange avec le premier : deux Pokémon de l'équipe changent de place,
//    un Pokémon de la réserve prend la place de celui de l'équipe ;
//  - deux Pokémon de la réserve ne s'échangent pas (la réserve n'a pas d'ordre) : c'est le second qui est choisi.
function cliquerSurFiche(fiche) {
  if (!ficheCliquable(fiche)) return;
  const p = fiche.pokemon;
  if (p === selection) {
    selection = null;
  } else if (!selection || (!equipe.includes(selection) && !equipe.includes(p))) {
    selection = p;
    sons.choix();
  } else {
    echangerPokemon(selection, p);
    selection = null;
    sons.echange();
  }
}

// Échange deux Pokémon, dont au moins un est dans l'équipe : l'équipe garde toujours le même nombre de Pokémon
function echangerPokemon(a, b) {
  const rangA = equipe.indexOf(a);
  const rangB = equipe.indexOf(b);
  if (rangA >= 0) equipe[rangA] = b;
  if (rangB >= 0) equipe[rangB] = a;
}

// ---------- Dessin de l'écran ----------
function dessinerEcranEquipe() {
  const fond = ctx.createLinearGradient(0, 0, 0, H);
  fond.addColorStop(0, "#3b5a8c");
  fond.addColorStop(1, "#1d2840");
  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 30px system-ui, sans-serif";
  texteContour("Tes Pokémon", W / 2, 34, "#ffe27a", 6);
  ctx.font = "bold 18px system-ui, sans-serif";
  texteContour("Équipe", W / 2, HAUT_EQUIPE - 16);
  texteContour("Réserve", W / 2, HAUT_RESERVE - 16);
  if (reserve().length === 0) texteContour("Personne", W / 2, HAUT_RESERVE + HAUTEUR_FICHE / 2, "#b4bac8");

  const survolee = souris && ficheCliquable(ficheSous(souris)) ? ficheSous(souris).pokemon : null;
  for (const fiche of fichesEcranEquipe()) {
    dessinerFiche(fiche, {
      choisie: fiche.pokemon === selection,
      survolee: fiche.pokemon === survolee,
      grisee: fiche.zone === "reserve" && !centreOuvert, // loin d'un centre, on ne peut pas les faire entrer dans l'équipe
    });
  }

  ctx.textAlign = "center";
  ctx.font = "bold 18px system-ui, sans-serif";
  if (centreOuvert) texteContour("Clique sur deux Pokémon pour les échanger : le premier de l'équipe entre en jeu", W / 2, 508, "#7dff9a");
  else texteContour("Va devant un centre Pokémon pour changer ton équipe", W / 2, 508, "#ffb347");
  ctx.font = "18px system-ui, sans-serif";
  texteContour(`${TOUCHES_JOUEUR.equipe.toUpperCase()} ou Entrée : reprendre le niveau`, W / 2, H - 14);
}

// La fiche d'un Pokémon : son dessin dans un rond, son nom, ses types, ses PV, son état, et ses capacités avec leurs touches.
// Dans l'équipe, sa place (1, 2, 3) en haut à droite ; celui qui est en jeu a son nom en jaune, comme dans le bandeau.
//   choisie  : choisi par un premier clic (cadre doré épais, et il marche sur place)
//   survolee : la souris est dessus et on peut cliquer (cadre blanc)
//   grisee   : on ne peut rien en faire ici (à moitié transparente)
function dessinerFiche(fiche, { choisie, survolee, grisee }) {
  const { pokemon: p, x, y, l, h } = fiche;
  const ko = p.pv <= 0;
  ctx.save();
  if (grisee) ctx.globalAlpha = 0.45;

  ctx.beginPath();
  ctx.roundRect(x, y, l, h, 10);
  ctx.fillStyle = "rgba(20, 28, 48, 0.85)";
  ctx.fill();
  ctx.lineWidth = choisie ? 4 : 2;
  ctx.strokeStyle = choisie ? "#ffe27a" : survolee ? "#fff" : "#6f7a96";
  ctx.stroke();

  // Le dessin du Pokémon
  ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
  ellipse(x + 52, y + 54, 40, 40);
  dessinerPokemonDeFiche(p, x + 52, y + 54, choisie);

  // Nom, types, PV et état, à droite du dessin
  const gauche = x + 104;
  const largeur = l - 104 - 14;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = "bold 18px system-ui, sans-serif";
  texteContour(p.espece.nom, gauche, y + 22, ko ? "#8a8f9c" : p === joueur ? "#ffe27a" : "#fff");
  ctx.font = "13px system-ui, sans-serif";
  texteContour(p.espece.types.map((t) => t[0].toUpperCase() + t.slice(1)).join(" · "), gauche, y + 44, "#cfd6e6", 3);
  ctx.fillStyle = "rgba(10, 12, 20, 0.8)";
  ctx.fillRect(gauche, y + 58, largeur, 8);
  ctx.fillStyle = "#5bd46b";
  ctx.fillRect(gauche, y + 58, (largeur * Math.max(0, p.pv)) / p.espece.pv, 8);
  ctx.font = "bold 13px system-ui, sans-serif";
  texteContour(`PV ${Math.max(0, p.pv)} / ${p.espece.pv}`, gauche, y + 79, "#fff", 3);
  let xEtat = gauche;
  for (const { texte, couleur } of etatsDuPokemon(p)) {
    texteContour(texte, xEtat, y + 97, couleur, 3);
    xEtat += ctx.measureText(texte).width + 10;
  }

  // Les capacités, sous le dessin : la touche en jaune, puis le nom
  capacitesDe(p).forEach(({ capacite, touche }, i) => {
    const ligne = y + 122 + i * 17;
    ctx.font = "bold 13px system-ui, sans-serif";
    texteContour(touche.toUpperCase(), x + 18, ligne, "#ffe27a", 3);
    ctx.font = "13px system-ui, sans-serif";
    texteContour(capacite.nom, x + 36, ligne, "#fff", 3);
  });

  // Sa place dans l'équipe
  if (fiche.zone === "equipe") {
    ctx.textAlign = "center";
    ctx.fillStyle = "#e53935";
    ellipse(x + l - 20, y + 20, 12, 12);
    ctx.font = "bold 14px system-ui, sans-serif";
    texteContour(String(fiche.rang + 1), x + l - 20, y + 21, "#fff", 3);
  }
  ctx.restore();
}

// Ce qui ne va pas chez ce Pokémon, à écrire sur sa fiche : K.O., ou bien son statut et son ralentissement
function etatsDuPokemon(p) {
  if (p.pv <= 0) return [{ texte: "K.O.", couleur: "#8a8f9c" }];
  const etats = [];
  if (p.statut) {
    const regle = STATUTS[p.statut.nom];
    etats.push({ texte: regle.texte.replace(" !", ""), couleur: regle.couleur }); // « Brûlé ! » → « Brûlé »
  }
  if (p.ralentissement) etats.push({ texte: "Ralenti", couleur: COULEUR_RALENTISSEMENT });
  return etats;
}

// Le Pokémon (le même dessin que dans les niveaux), centré sur (cx, cy) et agrandi pour bien remplir son rond :
// jusqu'à 2 fois sa taille, mais pas plus de 60 px de large ou de haut (Onix, lui, est un peu réduit).
// Choisi, il marche sur place ; K.O., il est à l'envers, comme quand il tombe K.O. dans un niveau.
function dessinerPokemonDeFiche(p, cx, cy, enMarche) {
  const espece = p.espece;
  const echelle = Math.min(2, 60 / Math.max(espece.l, espece.h));
  ctx.save();
  ctx.translate(cx, cy + (espece.h * echelle) / 2); // entre ses pattes
  ctx.scale(echelle, echelle);
  dessinerJoueur({
    espece, x: -espece.l / 2, y: -espece.h, l: espece.l, h: espece.h,
    dir: 1, auSol: true, mort: p.pv <= 0,
    vx: enMarche ? VITESSE_MARCHE : 0,
    anim: temps * espece.vitesse, // dessinerJoueur le redivise par la vitesse : ça fait « temps » secondes de marche
  });
  ctx.restore();
}
