// =====================================================
//  Les objets du sac : les baies (leurs réglages sont dans OBJETS, reglages.js)
// =====================================================

// Le sac d'une nouvelle partie : pour chaque objet d'OBJETS, combien il y en a au départ (id → nombre).
// Il n'est pas sauvegardé : recharger la page le remplit de nouveau.
function creerSac() {
  return Object.fromEntries(OBJETS.map((objet) => [objet.id, objet.quantite]));
}

// À chaque image (majJoueur) : chaque objet dont la touche vient d'être enfoncée est utilisé
function majObjets(j, pressees) {
  for (const objet of OBJETS) {
    if (pressees[objet.action]) utiliserObjet(j, objet);
  }
}

// Le Pokémon j utilise un objet du sac.
// S'il n'en reste plus, ou s'il n'aurait aucun effet, rien ne se passe (un petit bruit sourd) et il reste dans le sac.
function utiliserObjet(j, objet) {
  if (sac[objet.id] <= 0 || !objetUtile(j, objet)) return sons.bloc();
  sac[objet.id]--;
  if (objet.soin && j.pv < j.espece.pv) {
    const pvRendus = Math.min(objet.soin, j.espece.pv - j.pv);
    j.pv += pvRendus;
    ajouterTexte(milieuX(j), j.y - 10, `+${pvRendus}`, COULEUR_SOIN);
  }
  if (objet.soigneStatut && j.statut) {
    j.statut = null;
    ajouterTexte(milieuX(j), j.y - 28, "Guéri !", COULEUR_SOIN); // un peu plus haut que le « +N », pour ne pas le cacher
  }
  sons.baie();
}

// L'objet ferait-il quelque chose au Pokémon j ? Rendre des PV à un Pokémon blessé, ou guérir un Pokémon qui a un statut.
function objetUtile(j, objet) {
  return Boolean((objet.soin && j.pv < j.espece.pv) || (objet.soigneStatut && j.statut));
}
