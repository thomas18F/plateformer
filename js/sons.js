// =====================================================
//  Les sons (générés, pas de fichiers)
// =====================================================

let audio = null;

function initAudio() {
  if (!audio) {
    try { audio = new AudioContext(); } catch { audio = null; }
  }
  if (audio && audio.state === "suspended") audio.resume();
}

function son(freqDebut, freqFin, duree, type = "square", volume = 0.07) {
  if (!audio) return;
  const t = audio.currentTime;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqDebut, t);
  osc.frequency.exponentialRampToValueAtTime(freqFin, t + duree);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duree);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + duree);
}

const sons = {
  saut: () => son(280, 560, 0.15),
  tir: () => son(900, 300, 0.1, "square", 0.05),
  tirEnnemi: () => son(380, 140, 0.18, "triangle", 0.09),
  piece: () => { son(990, 990, 0.07); setTimeout(() => son(1320, 1320, 0.2), 70); },
  ecrase: () => son(420, 90, 0.15, "triangle", 0.15),
  bloc: () => son(160, 80, 0.08, "square", 0.08),
  chute: () => son(700, 120, 0.4, "triangle", 0.12), // tombé dans un trou
  armure: () => { son(600, 600, 0.06, "triangle", 0.1); setTimeout(() => son(1200, 1500, 0.25, "triangle", 0.08), 60); }, // un « ting » métallique
  baisseDefense: () => { son(700, 650, 0.08, "triangle", 0.1); setTimeout(() => son(500, 300, 0.25, "triangle", 0.1), 90); }, // deux notes qui descendent
  pluie: () => [[700, 1500], [500, 1100], [850, 1800]].forEach(([debut, fin], i) => setTimeout(() => son(debut, fin, 0.09, "sine", 0.12), i * 120)), // plic, ploc, plic
  tempeteSable: () => { son(110, 380, 0.4, "sawtooth", 0.04); setTimeout(() => son(380, 90, 0.7, "sawtooth", 0.05), 300); }, // une rafale de vent qui monte, puis retombe
  neige: () => [1568, 1319, 1047].forEach((f, i) => setTimeout(() => son(f, f * 0.98, 0.4, "sine", 0.07), i * 150)), // trois notes douces qui descendent, comme des flocons
  mort: () => son(520, 60, 0.9, "sawtooth", 0.06),
  envoi: () => [440, 660, 880].forEach((f, i) => setTimeout(() => son(f, f * 1.2, 0.12), i * 70)), // un Pokémon entre en jeu
  baie: () => [784, 1047].forEach((f, i) => setTimeout(() => son(f, f * 1.05, 0.1, "triangle", 0.12), i * 80)), // deux petites notes qui montent
  soin: () => [660, 880, 1100, 1320].forEach((f, i) => setTimeout(() => son(f, f, 0.18, "triangle", 0.12), i * 90)),
  victoire: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => son(f, f, 0.25), i * 130)),
  choix: () => son(660, 880, 0.08, "triangle", 0.1), // un Pokémon choisi sur l'écran des Pokémon
  echange: () => [880, 660].forEach((f, i) => setTimeout(() => son(f, f * 1.1, 0.1, "triangle", 0.1), i * 80)), // deux Pokémon échangés
};
