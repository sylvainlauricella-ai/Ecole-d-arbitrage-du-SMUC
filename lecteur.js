// Transforme un fichier de contenu (contenu/*.txt) en liste de sujets.
// Le format est décrit dans README.md.
export function lireContenu(texte) {
  const sujets = [];
  let s = null;
  texte.split(/\r?\n/).forEach((brut, i) => {
    const l = brut.trimEnd();
    const erreur = (m) => { throw new Error(`ligne ${i + 1} : ${m}`); };
    if (l.startsWith('## ')) {
      const [n, titre, ref] = l.slice(3).split('|').map((x) => x.trim());
      if (!titre) erreur('titre de sujet incomplet');
      s = { n: Number(n), titre, ref: ref || '', objectif: '', regle: [], exemples: [], questions: [] };
      sujets.push(s);
      return;
    }
    if (!l) return;
    if (!s) erreur('texte placé avant le premier sujet');
    const q = s.questions.at(-1);
    if (l.startsWith('> ')) s.objectif = l.slice(2);
    else if (l.startsWith('= ')) {
      const [situation, decision] = l.slice(2).split('||').map((x) => x.trim());
      if (!decision) erreur('exemple sans décision');
      s.exemples.push({ situation, decision });
    } else if (l.startsWith('? ')) s.questions.push({ texte: l.slice(2), choix: [], bonne: -1, explication: '' });
    else if (/^[a-d]\) /.test(l)) {
      if (!q) erreur('réponse sans question');
      q.choix.push(l.slice(3));
    } else if (l.startsWith('* ')) {
      if (!q) erreur('correction sans question');
      const [lettre, ...reste] = l.slice(2).split('|');
      q.bonne = 'abcd'.indexOf(lettre.trim());
      q.explication = reste.join('|').trim();
      if (lettre.trim().length !== 1 || q.bonne < 0 || q.bonne >= q.choix.length) erreur('la bonne réponse doit être une des lettres proposées');
    } else s.regle.push(l);
  });
  return sujets;
}
