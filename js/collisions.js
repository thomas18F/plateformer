// =====================================================
//  Collisions : qui touche quoi, et le décor qui bloque
// =====================================================

function chevauche(a, b) {
  return a.x < b.x + b.l && a.x + a.l > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function tuileA(c, r) {
  if (c < 0 || c >= grille[0].length) return "X"; // murs invisibles sur les côtés
  if (r < 0 || r >= grille.length) return " ";
  return grille[r][c];
}

function estSolide(t) {
  return t === "#" || t === "R" || t === "S" || t === "N" || t === "X" || t === "B" || t === "?" || t === "U";
}

// L'eau n'est pas solide : on la traverse, et on marche sur ce qu'il y a au fond.
// Elle blesse les Pokémon de type feu (voir craintLEau dans types.js). Son dessin : dessinerEau dans dessin-decor.js.
function estEau(t) {
  return t === "~";
}

// À la surface (une case d'eau sans eau au-dessus), l'eau ne commence que CREUX_SURFACE_EAU px sous le haut de la case :
// c'est là que les vagues ondulent (creuxVague dans dessin-decor.js).
const CREUX_SURFACE_EAU = 5;

// L'entité touche-t-elle de l'eau ? Effleurer le haut d'une case de surface, au-dessus des vagues, ne compte pas.
function toucheEau(ent) {
  const c1 = Math.floor(ent.x / TILE), c2 = Math.floor((ent.x + ent.l - 0.01) / TILE);
  const r1 = Math.floor(ent.y / TILE), r2 = Math.floor((ent.y + ent.h - 0.01) / TILE);
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      if (!estEau(tuileA(c, r))) continue;
      const creux = estEau(tuileA(c, r - 1)) ? 0 : CREUX_SURFACE_EAU;
      if (chevauche(ent, { x: c * TILE, y: r * TILE + creux, l: TILE, h: TILE - creux })) return true;
    }
  }
  return false;
}

// Liste des cases solides qui touchent l'entité
function tuilesTouchees(ent) {
  const c1 = Math.floor(ent.x / TILE);
  const c2 = Math.floor((ent.x + ent.l - 0.01) / TILE);
  const r1 = Math.floor(ent.y / TILE);
  const r2 = Math.floor((ent.y + ent.h - 0.01) / TILE);
  const liste = [];
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      if (estSolide(tuileA(c, r))) liste.push({ c, r });
    }
  }
  return liste;
}

// La gravité, la même pour toutes les entités (Pokémon, ennemis, vivants ou morts).
// facteur : pour la renforcer ou l'affaiblir (ex. 2.5 pour les petits sauts du Pokémon).
function appliquerGravite(ent, dt, facteur = 1) {
  ent.vy = Math.min(ent.vy + GRAVITE * facteur * dt, CHUTE_MAX);
}

// Déplace une entité et la fait buter contre le décor.
// On traite l'axe X puis l'axe Y séparément : c'est plus simple et plus fiable.
function deplacer(ent, dt) {
  const res = { sol: false, mur: false, tete: [] };

  ent.x += ent.vx * dt;
  for (const t of tuilesTouchees(ent)) {
    if (ent.vx > 0) ent.x = t.c * TILE - ent.l;
    else if (ent.vx < 0) ent.x = (t.c + 1) * TILE;
    res.mur = true;
  }
  if (res.mur) ent.vx = 0;

  ent.y += ent.vy * dt;
  for (const t of tuilesTouchees(ent)) {
    if (ent.vy > 0) {
      ent.y = t.r * TILE - ent.h;
      res.sol = true;
    } else if (ent.vy < 0) {
      ent.y = (t.r + 1) * TILE;
      res.tete.push(t);
    }
  }
  if (res.sol || res.tete.length > 0) ent.vy = 0;

  return res;
}
