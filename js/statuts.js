// =====================================================
//  Un Pokémon touché par une capacité, les statuts (brûlure, poison…), le ralentissement (sécrétion),
//  l'armure (armure, protection) et la baisse de défense (mimi-queue)
//  Les réglages des statuts sont dans STATUTS (reglages.js).
// =====================================================

// La cible (le Pokémon ou un ennemi) est touchée par une capacité de l'attaquant :
// elle perd des PV (calculerDegats, sauf pour une capacité « sansDegats »),
// l'attaquant peut en subir le contrecoup (damoclès),
// puis la capacité peut lui retirer un type, lui donner un statut et la ralentir.
// attaquant : celui qui a utilisé la capacité (pour un tir, celui qui a tiré).
// Le Pokémon du joueur qui vient d'entrer en jeu n'en subit rien du tout (voir envoyerPokemon dans joueur.js).
function subirCapacite(cible, capacite, attaquant) {
  if (cible === joueur && estInvincible(joueur)) return;
  const pvAvant = Math.max(0, cible.pv);
  if (!capacite.sansDegats) blesser(cible, calculerDegats(attaquant, capacite, cible));
  subirContrecoup(attaquant, capacite, pvAvant - Math.max(0, cible.pv));
  retirerType(cible, capacite);
  tenterStatut(cible, capacite);
  ralentir(cible, capacite);
}

// Certaines capacités blessent aussi celui qui les utilise (« contrecoup » dans CAPACITES) : damoclès.
// Il perd cette part des PV que la cible a vraiment perdus (pas plus que ce qui lui restait),
// arrondie, et au moins 1 PV. Rien si la cible n'a rien perdu (une cible immunisée, par exemple).
function subirContrecoup(attaquant, capacite, pvPerdusParLaCible) {
  if (!capacite.contrecoup || pvPerdusParLaCible <= 0) return;
  blesser(attaquant, Math.max(1, Math.round(pvPerdusParLaCible * capacite.contrecoup)));
}

// Les dégâts d'une capacité :
//   (attaque de l'attaquant + attaque de la capacité) × efficacité des types × météo × 100 / (100 + 5 × défense de la cible)
// L'attaque et la défense viennent de leurs fiches du POKEDEX (la défense change avec une armure ou une mimi-queue : defenseDe),
// l'efficacité des types de la cible telle qu'elle est maintenant,
// et la météo du temps qu'il fait quand la capacité touche (multiplicateurMeteo dans meteo.js).
// Arrondis à un nombre entier de PV, et au moins 1 PV (même si la défense est plus forte que l'attaque),
// sauf si la capacité n'a aucun effet sur la cible (×0).
function calculerDegats(attaquant, capacite, cible) {
  const multiplicateur = efficacite(capacite.type, cible) * multiplicateurMeteo(capacite.type);
  if (multiplicateur === 0) return 0;
  const attaque = attaquant.espece.attaque + capacite.attaque;
  const defense = defenseDe(cible);
  const degats = attaque * multiplicateur * 100 / (100 + 5 * defense);
  return Math.max(1, Math.round(degats));
}

// Certaines capacités font perdre un type à la cible (« retireType » dans CAPACITES) :
// anti-air fait tomber un Pokémon de type vol, qui n'est plus de type vol.
// On ne change que la liste de cette cible : le POKEDEX, lui, ne bouge pas (voir creerEnnemi).
// Un Pokémon qui n'avait que ce type n'en a plus aucun : toutes les capacités lui font alors des dégâts normaux.
function retirerType(cible, capacite) {
  const type = capacite.retireType;
  if (!type || cible.mort || !cible.types.includes(type)) return;
  cible.types = cible.types.filter((t) => t !== type);
  ajouterTexte(cible.x + cible.l / 2, cible.y - 28, `Perd le type ${type} !`);
}

// Retire des PV à la cible, que ce soit le Pokémon ou un ennemi
function blesser(cible, degats, couleur) {
  if (cible === joueur) blesserJoueur(degats, false, couleur);
  else blesserEnnemi(cible, degats, couleur);
}

// La cible attrape le statut de la capacité, avec la chance indiquée (0.1 = 1 fois sur 10).
// Rien ne se passe si la capacité n'a pas de statut, si la cible est morte, si elle a déjà un statut
// ou si un de ses types l'en protège.
function tenterStatut(cible, capacite) {
  if (!capacite.statut || cible.mort || cible.statut) return;
  const regle = STATUTS[capacite.statut.nom];
  if (cible.types.some((type) => regle.immunites.includes(type))) return;
  if (Math.random() >= capacite.statut.chance) return;

  cible.statut = {
    nom: capacite.statut.nom,
    coupsRestants: Math.round(regle.duree / regle.intervalle), // nombre de fois où il va perdre des PV
    avantCoup: regle.intervalle,                                // secondes avant la prochaine perte de PV
  };
  // un peu plus haut que le « -5 » de l'attaque, pour ne pas le cacher
  ajouterTexte(cible.x + cible.l / 2, cible.y - 28, regle.texte, regle.couleur);
}

// À chaque image : la cible qui a un statut perd des PV de temps en temps, jusqu'à la fin du statut
function majStatut(cible, dt) {
  const s = cible.statut;
  if (!s) return;
  const regle = STATUTS[s.nom];
  s.avantCoup -= dt;
  if (s.avantCoup > 0) return;
  s.avantCoup += regle.intervalle;
  s.coupsRestants--;
  if (s.coupsRestants <= 0) cible.statut = null; // avant de blesser : s'il en meurt, il n'a plus de statut
  blesser(cible, regle.degats, regle.couleur);
}

// Certaines capacités ralentissent la cible (« ralentissement » dans CAPACITES) : sécrétion.
// Ça marche à chaque fois, quels que soient ses types, et ça ne compte pas comme un statut :
// un Pokémon brûlé ou empoisonné peut aussi être ralenti.
// S'il est touché alors qu'il est déjà ralenti, le ralentissement repart pour toute sa durée (il ne se cumule pas).
function ralentir(cible, capacite) {
  const regle = capacite.ralentissement;
  if (!regle || cible.mort) return;
  cible.ralentissement = { facteur: regle.facteur, tempsRestant: regle.duree };
  ajouterTexte(cible.x + cible.l / 2, cible.y - 28, "Ralenti !", COULEUR_RALENTISSEMENT);
}

// À chaque image : le ralentissement s'use, puis s'arrête au bout de sa durée
function majRalentissement(cible, dt) {
  const r = cible.ralentissement;
  if (!r) return;
  r.tempsRestant -= dt;
  if (r.tempsRestant <= 0) cible.ralentissement = null;
}

// Ce par quoi multiplier la vitesse de marche de la cible : 1 si elle n'est pas ralentie
function facteurVitesse(cible) {
  return cible.ralentissement ? cible.ralentissement.facteur : 1;
}

// Les capacités d'armure (« facteurDefense », « duree » et « portee » dans CAPACITES) protègent celui qui les utilise,
// et avec une portée (protection), ses alliés autour de lui : leur défense est multipliée par « facteurDefense »
// pendant « duree » secondes. Une protection montre sa portée : un cercle part de lui et s'agrandit jusqu'à elle.
// Ce n'est pas un statut : un Pokémon brûlé, empoisonné ou ralenti peut aussi avoir son armure.
// Deux armures ne se cumulent pas (la même deux fois, ou armure et protection) :
// la dernière reçue remplace l'autre, et repart pour toute sa durée.
function proteger(utilisateur, capacite, camp) {
  for (const allie of alliesAPortee(utilisateur, capacite.portee, camp)) {
    allie.armure = { facteur: capacite.facteurDefense, tempsRestant: capacite.duree };
    ajouterTexte(milieuX(allie), allie.y - 28, "Défense +", COULEUR_ARMURE);
  }
  if (capacite.portee) ajouterOnde(milieuX(utilisateur), milieuY(utilisateur), capacite.portee, COULEUR_ARMURE);
  sons.armure();
}

// Ceux que protège une armure : celui qui l'utilise, et s'il y a une « portee », les Pokémon de son camp
// dont le milieu est à « portee » px ou moins du sien (en cercle).
// Son camp : les ennemis encore debout pour un ennemi, même ceux qui ne sont pas encore arrivés à l'écran
// (leur armure ne s'use qu'à partir de là : voir majEnnemis) ; pour le joueur, seulement son Pokémon en jeu.
function alliesAPortee(utilisateur, portee, camp) {
  if (!portee) return [utilisateur];
  const allies = camp === "joueur" ? [joueur] : ennemis.filter((e) => !e.mort);
  return aPortee(utilisateur, allies, portee);
}

// Les capacités de baisse de défense (« facteurDefense », « duree » et « portee » dans CAPACITES) : mimi-queue.
// Tous les adversaires dans le cercle ont leur défense multipliée par « facteurDefense » pendant « duree » secondes ;
// le cercle se voit, comme pour une protection.
// Comme l'armure, ce n'est pas un statut, et deux baisses de défense ne se cumulent pas :
// la dernière reçue remplace l'autre, et repart pour toute sa durée.
// Une armure et une baisse de défense, elles, sont rangées à part et se multiplient (voir defenseDe).
function affaiblir(utilisateur, capacite, camp) {
  for (const cible of adversairesAPortee(utilisateur, capacite.portee, camp)) {
    cible.baisseDefense = { facteur: capacite.facteurDefense, tempsRestant: capacite.duree };
    ajouterTexte(milieuX(cible), cible.y - 28, "Défense −", COULEUR_BAISSE_DEFENSE);
  }
  ajouterOnde(milieuX(utilisateur), milieuY(utilisateur), capacite.portee, COULEUR_BAISSE_DEFENSE);
  sons.baisseDefense();
}

// Ceux qu'atteint une baisse de défense : les adversaires dont le milieu est à « portee » px ou moins
// de celui de l'utilisateur (en cercle). Pour le Pokémon, ce sont les ennemis encore debout ;
// pour un ennemi, c'est le Pokémon, sauf quand il est invulnérable, comme pour un tir
// (pendant la transition ou juste après être entré en jeu : voir majTirs dans tirs.js).
function adversairesAPortee(utilisateur, portee, camp) {
  const adversaires = camp === "joueur"
    ? ennemis.filter((e) => !e.mort)
    : [joueur].filter((j) => etat === "jeu" && !estInvincible(j));
  return aPortee(utilisateur, adversaires, portee);
}

// Ceux de la liste dont le milieu est à « portee » px ou moins de celui du centre (en cercle)
function aPortee(centre, liste, portee) {
  return liste.filter((p) => Math.hypot(milieuX(p) - milieuX(centre), milieuY(p) - milieuY(centre)) <= portee);
}

// À chaque image : l'armure et la baisse de défense s'usent, puis s'arrêtent au bout de leur durée
function majDefense(cible, dt) {
  cible.armure = apresUsure(cible.armure, dt);
  cible.baisseDefense = apresUsure(cible.baisseDefense, dt);
}

// Une armure ou une baisse de défense après « dt » secondes de plus : null quand elle est finie
function apresUsure(changement, dt) {
  if (!changement) return null;
  changement.tempsRestant -= dt;
  return changement.tempsRestant > 0 ? changement : null;
}

// La défense de la cible : celle de sa fiche du POKEDEX, multipliée par le facteur de son armure (plus haute)
// et par celui de sa baisse de défense (plus basse) s'il en a. Les deux se multiplient : ×1,2 et ×0,8 donnent ×0,96.
function defenseDe(cible) {
  return cible.espece.defense * facteurDe(cible.armure) * facteurDe(cible.baisseDefense);
}

// Le facteur d'une armure ou d'une baisse de défense, ou 1 s'il n'y en a pas
function facteurDe(changement) {
  return changement ? changement.facteur : 1;
}

// Des petites bulles de la couleur du statut montent le long des Pokémon qui en ont un
function dessinerStatuts() {
  for (const cible of [joueur, ...ennemis]) {
    if (!cible.statut || cible.mort) continue;
    ctx.fillStyle = STATUTS[cible.statut.nom].couleur;
    for (let i = 0; i < 3; i++) {
      const avance = (temps * 0.8 + i / 3) % 1; // de 0 (en bas) à 1 (en haut), puis ça recommence
      ctx.globalAlpha = 1 - avance;              // elle s'efface en montant
      ellipse(
        cible.x + cible.l * (0.2 + 0.3 * i) + Math.sin(temps * 6 + i * 2) * 2,
        cible.y + cible.h * (1 - avance),
        3, 3,
      );
    }
  }
  ctx.globalAlpha = 1;
}

// Deux fils de sécrétion restent collés en travers des Pokémon ralentis
function dessinerRalentissements() {
  ctx.fillStyle = COULEUR_RALENTISSEMENT;
  ctx.globalAlpha = 0.7;
  for (const cible of [joueur, ...ennemis]) {
    if (!cible.ralentissement || cible.mort) continue;
    ctx.fillRect(cible.x, cible.y + cible.h * 0.4, cible.l, 2);
    ctx.fillRect(cible.x, cible.y + cible.h * 0.7, cible.l, 2);
  }
  ctx.globalAlpha = 1;
}

// Un cadre entoure les Pokémon dont la défense est changée :
//  - plein et bleu pour une armure ;
//  - en pointillés et orange, un peu plus large, pour une baisse de défense (les deux cadres s'il a les deux).
function dessinerDefenses() {
  ctx.lineWidth = 2;
  for (const cible of [joueur, ...ennemis]) {
    if (cible.mort) continue;
    dessinerCadreDefense(cible, cible.armure, COULEUR_ARMURE, 3, []);
    dessinerCadreDefense(cible, cible.baisseDefense, COULEUR_BAISSE_DEFENSE, 6, [4, 3]);
  }
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;
}

// Un de ces cadres, à « ecart » px autour de la hitbox (« tirets » : [] pour un trait plein, [4, 3] pour des pointillés).
// Il pulse doucement, puis clignote vite pendant ses 3 dernières secondes : bientôt, il s'arrête.
function dessinerCadreDefense(cible, changement, couleur, ecart, tirets) {
  if (!changement) return;
  const finProche = changement.tempsRestant < 3;
  if (finProche && Math.floor(temps * 8) % 2 === 0) return;
  ctx.globalAlpha = finProche ? 0.9 : 0.6 + 0.3 * Math.sin(temps * 4);
  ctx.strokeStyle = couleur;
  ctx.setLineDash(tirets);
  ctx.strokeRect(cible.x - ecart, cible.y - ecart, cible.l + ecart * 2, cible.h + ecart * 2);
}
