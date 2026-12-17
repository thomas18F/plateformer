// =====================================================
//  La sauvegarde : retrouver sa partie après avoir rafraîchi ou fermé la page
// =====================================================
//
// Elle est rangée dans le localStorage du navigateur, qui ne garde que du texte : JSON.stringify et JSON.parse font la conversion.
// Elle est écrite devant un centre Pokémon et à chaque changement de niveau (etat.js), et relue une seule fois, à l'ouverture de la page.
//
// On ne garde que ces quelques valeurs. Le reste (équipe, ennemis, pièces du niveau…) est recréé à partir des réglages :
// en continuant, l'équipe repart en pleine forme devant le dernier centre Pokémon, comme après un K.O.
//   { version, nbPieces, niveauMaxAtteint, pointDeSauvegarde: { niveau, colonne, ligne } }

const CLE_SAUVEGARDE = "super-pokemon-plateformer"; // le nom sous lequel elle est rangée dans le navigateur
const VERSION_SAUVEGARDE = 1; // à augmenter si le contenu change de forme : les anciennes sauvegardes sont alors ignorées

let derniereEcriture = null; // le dernier texte écrit, pour ne pas réécrire la même chose
const sauvegarde = lireSauvegarde(); // celle trouvée à l'ouverture de la page (null : il n'y en a pas) : l'écran titre propose de la continuer

// Tant que le Pokémon n'est passé devant aucun centre, rien n'est écrit :
// une nouvelle partie ne remplace donc l'ancienne sauvegarde qu'au premier centre Pokémon.
function sauvegarder() {
  if (!pointDeSauvegarde) return;
  const texte = JSON.stringify({ version: VERSION_SAUVEGARDE, nbPieces, niveauMaxAtteint, pointDeSauvegarde });
  if (texte === derniereEcriture) return; // appelée à chaque image tant que le Pokémon est devant un centre
  derniereEcriture = texte;
  try {
    localStorage.setItem(CLE_SAUVEGARDE, texte);
  } catch (erreur) {
    console.warn("La partie n'a pas pu être sauvegardée :", erreur); // stockage bloqué ou plein : on joue quand même
  }
}

// La sauvegarde du navigateur, ou null si elle n'existe pas ou si elle est illisible
function lireSauvegarde() {
  try {
    const lue = JSON.parse(localStorage.getItem(CLE_SAUVEGARDE));
    if (lue?.version !== VERSION_SAUVEGARDE) return null;
    if (!Number.isInteger(lue.nbPieces) || !Number.isInteger(lue.niveauMaxAtteint)) return null;
    // Les niveaux ont pu changer depuis (niveau.js). Si le centre n'est plus là, on continue depuis le début du niveau 1.
    if (!centreExiste(lue.pointDeSauvegarde)) lue.pointDeSauvegarde = null;
    return lue;
  } catch {
    return null;
  }
}

function centreExiste(point) {
  const centres = NIVEAUX[point?.niveau]?.centresPokemon || [];
  return centres.some(({ colonne, ligne }) => colonne === point.colonne && ligne === point.ligne);
}

// Reprend la partie sauvegardée : une partie neuve, à laquelle on rend ce qui avait été gardé
function continuerPartie() {
  nouvellePartie();
  nbPieces = sauvegarde.nbPieces;
  // pas plus loin que le dernier niveau de NIVEAUX : il a pu y en avoir davantage avant
  niveauMaxAtteint = Math.min(sauvegarde.niveauMaxAtteint, NIVEAUX.length - 1);
  pointDeSauvegarde = sauvegarde.pointDeSauvegarde;
  if (pointDeSauvegarde) reprendreAuCentre();
}
