// Vérifie les contenus avant la mise en ligne : node outils/verifier.mjs
import { readFileSync, existsSync } from 'node:fs';
import { lireContenu } from '../lecteur.js';

const racine = new URL('../', import.meta.url);
let erreurs = 0;
const signaler = (m) => { erreurs += 1; console.error('ERREUR', m); };

for (const niveau of ['debutants', 'standard', 'expert']) {
  let sujets = [];
  try {
    sujets = lireContenu(readFileSync(new URL(`contenu/${niveau}.txt`, racine), 'utf8'));
  } catch (e) {
    signaler(`${niveau}.txt, ${e.message}`);
    continue;
  }
  sujets.forEach((s, i) => {
    const ou = `${niveau}, sujet ${s.n}`;
    if (s.n !== i + 1) signaler(`${ou} : numéro attendu ${i + 1}`);
    if (!s.regle.length) signaler(`${ou} : pas de règle`);
    if (!s.questions.length) signaler(`${ou} : pas de question`);
    for (const l of s.regle) {
      if (!l.startsWith('@ ')) continue;
      const nom = l.slice(2).split('|')[0].trim();
      if (!existsSync(new URL(`images/${nom}.webp`, racine))) signaler(`${ou} : image ${nom}.webp absente`);
    }
    const textes = new Set();
    for (const q of s.questions) {
      if (q.choix.length < 2 || q.bonne < 0) signaler(`${ou} : « ${q.texte} » n'a pas de bonne réponse`);
      if (new Set(q.choix).size !== q.choix.length) signaler(`${ou} : « ${q.texte} » a deux choix identiques`);
      if (!q.explication) signaler(`${ou} : « ${q.texte} » n'a pas d'explication`);
      if (textes.has(q.texte)) signaler(`${ou} : question en double, « ${q.texte} »`);
      textes.add(q.texte);
    }
  });
  console.log(`${niveau} : ${sujets.length} sujets, ${sujets.reduce((t, s) => t + s.questions.length, 0)} questions`);
}
process.exit(erreurs ? 1 : 0);
