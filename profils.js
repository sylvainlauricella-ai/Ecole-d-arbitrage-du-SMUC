// Profils et progression, gardés uniquement dans le navigateur de l'appareil.
// Pour passer à des comptes en ligne, c'est le seul fichier à remplacer.
const CLE = 'ecole-arbitrage';
let garde = true;
let donnees = { actif: null, profils: [] };
try {
  localStorage.setItem(`${CLE}-test`, '1');
  localStorage.removeItem(`${CLE}-test`);
} catch { garde = false; }
try {
  const lu = garde && JSON.parse(localStorage.getItem(CLE));
  if (lu && Array.isArray(lu.profils)) donnees = lu;
} catch { /* données illisibles : on repart de zéro */ }

export const persistant = () => garde;
export function enregistrer() {
  try { if (garde) localStorage.setItem(CLE, JSON.stringify(donnees)); } catch { garde = false; }
}
export const liste = () => donnees.profils;
export const actif = () => donnees.profils.find((p) => p.id === donnees.actif) || null;
export function choisir(id) { donnees.actif = id; enregistrer(); }
export function creer(nom) {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  donnees.profils.push({ id, nom, progres: {} });
  choisir(id);
}
export function supprimer() {
  donnees.profils = donnees.profils.filter((p) => p.id !== donnees.actif);
  donnees.actif = null;
  enregistrer();
}

export const progres = (cle) => actif()?.progres[cle];
const ouvrir = (cle) => { const { progres: p } = actif(); p[cle] ||= { erreurs: [] }; return p[cle]; };
export function noterLecture(cle) { ouvrir(cle); enregistrer(); }
export function noterReponse(cle, question, juste) {
  const s = ouvrir(cle);
  s.erreurs = s.erreurs.filter((q) => q !== question);
  if (!juste) s.erreurs.push(question);
}
export function noterScore(cle, bons, total) {
  const s = ouvrir(cle);
  if (s.total !== total) s.meilleur = 0;
  s.total = total;
  s.meilleur = Math.max(s.meilleur || 0, bons);
}
