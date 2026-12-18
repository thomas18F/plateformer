// =====================================================
//  Les types : une capacité fait plus ou moins de dégâts
//  selon les types de sa cible (table EFFICACITES, dans reglages.js)
// =====================================================

// Le multiplicateur d'une capacité de type « typeAttaque » contre une cible (joueur ou ennemi).
// Contre une cible à deux types, les deux multiplicateurs se multiplient (×2 et ×2 = ×4).
function efficacite(typeAttaque, cible) {
  let multiplicateur = 1;
  for (const typeCible of cible.types) {
    multiplicateur *= EFFICACITES[typeAttaque]?.[typeCible] ?? 1; // absent de la table : ×1
  }
  return multiplicateur;
}

// Un Pokémon de type vol flotte dans les airs : la gravité ne l'attire pas.
// On regarde ses types tels qu'ils sont maintenant : s'il perd son type vol (anti-air), il tombe.
// Ça ne vaut que pour les ennemis : le Pokémon du joueur tombe toujours, sinon il ne redescendrait pas de ses sauts.
function estVolant(pokemon) {
  return pokemon.types.includes("vol");
}

// Un Pokémon de type feu se blesse dans l'eau (voir majEau), que ce soit le Pokémon du joueur ou un ennemi.
// « pokemon » peut aussi être une espèce du POKEDEX : elle a ses types, elle aussi.
function craintLEau(pokemon) {
  return pokemon.types.includes("feu");
}

// À chaque image, pour le Pokémon du joueur (majJoueur) et pour chaque ennemi (majEnnemis) :
// l'eau blesse celui qui la craint, comme les pics, mais sans le faire rebondir.
// Il perd PART_PV_EAU de ses PV de départ dès qu'il la touche, puis toutes les DELAI_EAU secondes tant qu'il y reste.
// Un ennemi qui en meurt compte comme battu : le Pokémon gagne ses pièces (blesserEnnemi).
function majEau(pokemon, dt) {
  pokemon.delaiEau = Math.max(0, pokemon.delaiEau - dt);
  if (pokemon.delaiEau > 0 || !craintLEau(pokemon) || !toucheEau(pokemon)) return;
  pokemon.delaiEau = DELAI_EAU;
  blesser(pokemon, partDesPV(pokemon, PART_PV_EAU));
}
