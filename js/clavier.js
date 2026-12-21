// =====================================================
//  Le clavier
// =====================================================

const touches = {};   // touches actuellement enfoncées
let appuye = {};      // touches qui viennent juste d'être enfoncées

// Les actions de cette touche : souvent une seule, mais N en a deux (voir TOUCHES_JOUEUR dans reglages.js)
function actionsDeLaTouche(e) {
  const touche = e.key.toLowerCase();
  if (touche === " ") return ["saut"];
  if (touche === "escape") return ["pause"];
  return Object.keys(TOUCHES_JOUEUR).filter((action) => TOUCHES_JOUEUR[action] === touche);
}

window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const actions = actionsDeLaTouche(e);
  if (actions.length === 0) return;
  e.preventDefault();
  for (const action of actions) {
    if (!touches[action]) appuye[action] = true;
    touches[action] = true;
  }
  initAudio();
});

window.addEventListener("keyup", (e) => {
  for (const action of actionsDeLaTouche(e)) touches[action] = false;
});

// Si la fenêtre perd le focus : on relâche tout et on met en pause
window.addEventListener("blur", () => {
  for (const k in touches) touches[k] = false;
  if (etat === "jeu") etat = "pause";
});
