import { lireContenu } from './lecteur.js';
import * as profils from './profils.js';

const NIVEAUX = {
  debutants: { nom: 'Débutants', texte: 'Tes premiers matchs : les fautes courantes, les reprises et les gestes.' },
  standard: { nom: 'Standard', texte: 'Le match en solo ou en binôme, les situations courantes et les sanctions.' },
  expert: { nom: 'Expert', texte: 'Le livret de l\'arbitrage règle par règle, les cas rares et les interprétations.' },
};
const SEUIL = 0.75; // 3 bonnes réponses sur 4 pour qu'un sujet soit acquis

const page = document.getElementById('page');
const entete = document.getElementById('entete');
const zoom = document.getElementById('zoom');
const contenus = {};
let quiz = null;

// ---------- Texte ----------
const echapper = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function typo(t) {
  return echapper(t)
    .replace(/'/g, '’')
    .replace(/ ([:;!?»])/g, '\u00a0$1')
    .replace(/« /g, '«\u00a0')
    .replace(/(\d) (m|cm|min|minutes?|secondes?|pas|mètres?|joueurs)(?![\wà-ÿ])/g, '$1\u00a0$2')
    .replace(/(?<![\d.])(\d+)(re|e)(?![\wà-ÿ])/g, '$1<sup>$2</sup>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

// ---------- Progression ----------
const cle = (niveau, n) => `${niveau}-${n}`;
function etat(niveau, sujet) {
  const p = profils.progres(cle(niveau, sujet.n));
  if (!p) return { code: '', texte: 'À lire' };
  if (!p.total) return { code: 'lu', texte: 'Lu' };
  if (p.meilleur / p.total >= SEUIL) return { code: 'acquis', texte: `Acquis ${p.meilleur}/${p.total}` };
  return { code: 'revoir', texte: `À revoir ${p.meilleur}/${p.total}` };
}
const acquis = (niveau) => contenus[niveau].filter((s) => etat(niveau, s).code === 'acquis').length;
const erreurs = (niveau) => contenus[niveau].flatMap((s) => {
  const e = profils.progres(cle(niveau, s.n))?.erreurs || [];
  return s.questions.filter((q) => e.includes(q.texte)).map((q) => ({ q, s }));
});

// ---------- Dessin : demi-terrain aux proportions réelles (en mètres) ----------
const TERRAIN = `<svg class="terrain" viewBox="-.2 -1.2 20.4 14" aria-hidden="true"><path d="M0 0H20V14M0 0V14M8.5 0V-1H11.5V0"/><path d="M2.5 0A6 6 0 0 0 8.5 6H11.5A6 6 0 0 0 17.5 0"/><path stroke-dasharray=".45 .45" d="M0 2.96A9 9 0 0 0 8.5 9H11.5A9 9 0 0 0 20 2.96"/><path d="M9.5 7H10.5M9.92 4H10.08"/></svg>`;

// ---------- Écrans ----------
function afficher(html, { niveau = '', titre = '', nav = true } = {}) {
  document.body.dataset.niveau = niveau;
  document.title = titre ? `${titre} | École d'arbitrage` : 'École d\'arbitrage';
  const p = profils.actif();
  entete.innerHTML = nav && p ? `<nav class="large marge" aria-label="Navigation"><a class="marque" href="#niveaux"><img src="images/logo.png" alt="SMUC Handball"><span>Niveaux</span></a>${niveau ? `<a href="#${niveau}">Sujets</a>` : ''}<a href="#profil">${echapper(p.nom)}</a></nav>` : '';
  page.innerHTML = html;
  window.scrollTo(0, 0);
  page.focus({ preventScroll: true });
}

function ecranProfil() {
  const liste = profils.liste();
  afficher(`<section class="accueil marge"><div class="large"><img class="logo" src="images/logo.png" alt="SMUC Handball"><div>
    <h1>École d’arbitrage</h1><p>Lis la leçon, réponds aux questions, puis vérifie avec la correction.</p>
    ${liste.length ? `<label>Reprendre avec</label><div class="profils">${liste.map((p) => `<button type="button" data-profil="${p.id}">${echapper(p.nom)}</button>`).join('')}</div>` : ''}
    <form id="nouveau"><label for="prenom">${liste.length ? 'Ou ajouter un prénom' : 'Ton prénom'}</label><input id="prenom" name="prenom" maxlength="30" autocomplete="given-name" required><button class="plein">Commencer</button></form>
    <p class="note">${profils.persistant() ? 'Ton prénom et ta progression restent sur cet appareil. Rien n’est envoyé en ligne.' : 'Ce navigateur ne garde pas les données : ta progression sera perdue à la fermeture de la page.'}</p>
    ${profils.actif() ? `<button type="button" id="supprimer">Supprimer le profil ${echapper(profils.actif().nom)}</button>` : ''}
  </div></div></section>`, { nav: false, titre: 'Connexion' });
  page.querySelectorAll('[data-profil]').forEach((b) => b.addEventListener('click', () => { profils.choisir(b.dataset.profil); aller('#niveaux'); }));
  page.querySelector('#nouveau').addEventListener('submit', (e) => {
    e.preventDefault();
    const nom = e.target.prenom.value.trim();
    if (nom) { profils.creer(nom); aller('#niveaux'); }
  });
  const suppr = page.querySelector('#supprimer');
  suppr?.addEventListener('click', () => {
    if (suppr.dataset.sur) { profils.supprimer(); ecranProfil(); } else { suppr.dataset.sur = '1'; suppr.textContent = 'Appuie encore pour effacer ce profil et sa progression'; }
  });
}

function ecranNiveaux() {
  afficher(`<div class="titre large marge"><h1>Choisis ton niveau</h1></div><div class="niveaux">${Object.entries(NIVEAUX).map(([id, n]) => {
    const total = contenus[id].length;
    const a = acquis(id);
    return `<a class="niveau marge" data-niveau="${id}" href="#${id}">${TERRAIN}<div class="large"><h2>${n.nom}</h2><p>${typo(n.texte)}</p><div class="barre"><i style="width:${(100 * a) / total}%"></i></div><p>${a} sur ${total} sujets acquis</p></div></a>`;
  }).join('')}</div><footer class="credits large marge"><p>Sources : Mémento Pré-JAJ (2019), Livret Initiation (2022) et Livret de l’arbitrage (octobre 2025) de la FFHandball. Les illustrations de ces livrets appartiennent à la FFHandball.</p><p>Application du SMUC Handball. En cas de doute, seul le livret officiel en vigueur fait foi.</p></footer>`, { titre: 'Niveaux' });
}

function ecranSujets(niveau) {
  const sujets = contenus[niveau];
  const err = erreurs(niveau);
  const suivant = sujets.find((s) => etat(niveau, s).code !== 'acquis');
  const a = acquis(niveau);
  afficher(`<header class="niveau marge">${TERRAIN}<div class="large"><h1>${NIVEAUX[niveau].nom}</h1><div class="barre"><i style="width:${(100 * a) / sujets.length}%"></i></div><p>${a} sur ${sujets.length} sujets acquis</p></div></header>
  <div class="large marge"><div class="revision">${suivant ? `<a class="bouton plein" href="#${niveau}-${suivant.n}">${sujets.some((s) => etat(niveau, s).code) ? 'Continuer' : 'Commencer'} : sujet ${suivant.n}</a>` : ''}
  <a class="bouton" href="#${niveau}-hasard">10 questions au hasard</a>${err.length ? `<a class="bouton" href="#${niveau}-erreurs">Revoir mes erreurs (${err.length})</a>` : ''}</div>
  <ol class="sujets">${sujets.map((s) => { const e = etat(niveau, s); return `<li><a href="#${niveau}-${s.n}"><i>${s.n}</i><b>${typo(s.titre)}</b><span class="etat ${e.code}">${e.texte}</span></a></li>`; }).join('')}</ol></div>`, { niveau, titre: NIVEAUX[niveau].nom });
}

function rendreRegle(lignes) {
  let html = '';
  for (let i = 0; i < lignes.length; i += 1) {
    const l = lignes[i];
    const groupe = (test, retirer) => { const g = []; while (i < lignes.length && test.test(lignes[i])) { g.push(lignes[i].replace(retirer, '')); i += 1; } i -= 1; return g; };
    if (l.startsWith('### ')) html += `<h3>${typo(l.slice(4))}</h3>`;
    else if (l.startsWith('- ')) html += `<ul>${groupe(/^- /, /^- /).map((x) => `<li>${typo(x)}</li>`).join('')}</ul>`;
    else if (/^\d\. /.test(l)) html += `<ol>${groupe(/^\d\. /, /^\d\. /).map((x) => `<li>${typo(x)}</li>`).join('')}</ol>`;
    else if (l.startsWith('|')) {
      const [tete, ...corps] = groupe(/^\|/, /^\|/).map((x) => x.replace(/\|$/, '').split('|').map((c) => typo(c.trim())));
      html += `<div class="defile"><table class="c${tete.length}"><thead><tr>${tete.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${corps.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    } else if (l.startsWith('! ')) html += `<p class="encadre alerte"><strong>Attention.</strong> ${typo(l.slice(2))}</p>`;
    else if (l.startsWith('~ ')) html += `<p class="encadre"><strong>Mise à jour.</strong> ${typo(l.slice(2))}</p>`;
    else if (l.startsWith('@ ')) {
      const [nom, , legende] = l.slice(2).split('|');
      html += `<figure><button type="button" data-zoom aria-label="Agrandir l’illustration"><img src="images/${echapper(nom.trim())}.webp" alt="${typo(legende)}"></button><figcaption>${typo(legende)}${nom.trim().startsWith('d_') ? '' : '<small>Image : livrets d’arbitrage de la FFHandball</small>'}</figcaption></figure>`;
    } else html += `<p>${typo(l)}</p>`;
  }
  return html;
}

function ecranLecon(niveau, s) {
  afficher(`<article class="lecon colonne marge"><h1>${s.n}. ${typo(s.titre)}</h1><p class="ref">Référence : ${typo(s.ref)}</p>
  ${s.objectif ? `<p class="objectif"><strong>Objectif.</strong> ${typo(s.objectif)}</p>` : ''}
  <h2>La règle</h2>${rendreRegle(s.regle)}
  ${s.exemples.length ? `<h2>Exemples</h2>${s.exemples.map((e) => `<div class="exemple"><p>${typo(e.situation)}</p><p>${typo(e.decision)}</p></div>`).join('')}` : ''}
  <section class="suite"><h2>À toi de décider</h2><p>${pluriel(s.questions.length, 'question')} sur cette leçon, puis la correction.</p><a class="bouton" href="#${niveau}-${s.n}-questions">M’entraîner</a></section></article>`, { niveau, titre: s.titre });
  page.querySelectorAll('[data-zoom]').forEach((b) => b.addEventListener('click', () => {
    const img = zoom.querySelector('img');
    img.src = b.firstElementChild.src; img.alt = b.firstElementChild.alt;
    zoom.showModal();
  }));
}

// ---------- Questions ----------
const melanger = (t) => { const r = [...t]; for (let i = r.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
// Les nombres, « Oui / Non », « Vrai / Faux » et « Les deux » gardent leur ordre naturel.
const ordreFixe = (q) => q.choix.some((c) => /^(À )?\d/.test(c) || /^(Oui|Non|Vrai|Faux|Les deux|Aucun|Aucune)$/.test(c));

function lancer(niveau, questions, options) {
  quiz = {
    niveau, ...options, i: 0, reponses: [],
    questions: questions.map(({ q, s }) => ({ q, s, ordre: ordreFixe(q) ? q.choix.map((_, k) => k) : melanger(q.choix.map((_, k) => k)) })),
  };
  ecranQuestion();
}

function ecranQuestion() {
  const { questions, i, reponses, niveau } = quiz;
  const { q, s, ordre } = questions[i];
  const dernier = i === questions.length - 1;
  afficher(`<form class="quiz colonne marge"><div class="etapes" aria-hidden="true">${questions.map((_, k) => `<i class="${k <= i ? 'fait' : ''}"></i>`).join('')}</div>
  <p class="compte">Question ${i + 1} sur ${questions.length}, ${typo(s.titre)}</p>
  <fieldset><legend>${typo(q.texte)}</legend>${ordre.map((k) => `<label class="choix"><input type="radio" name="choix" value="${k}" ${reponses[i] === k ? 'checked' : ''}><span>${typo(q.choix[k])}</span></label>`).join('')}</fieldset>
  <div class="actions">${i ? '<button type="button" id="precedente">Précédente</button>' : ''}<button class="plein" ${reponses[i] === undefined ? 'disabled' : ''}>${dernier ? 'Voir la correction' : 'Suivante'}</button></div></form>`, { niveau, titre: quiz.titre });
  const form = page.querySelector('form');
  form.addEventListener('change', () => { quiz.reponses[i] = Number(form.choix.value); form.querySelector('.plein').disabled = false; });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (quiz.reponses[i] === undefined) return;
    if (dernier) terminer(); else { quiz.i += 1; ecranQuestion(); }
  });
  page.querySelector('#precedente')?.addEventListener('click', () => { quiz.i -= 1; ecranQuestion(); });
}

function terminer() {
  const { niveau, questions, reponses, sujet, titre } = quiz;
  const juste = questions.map(({ q }, i) => reponses[i] === q.bonne);
  const bons = juste.filter(Boolean).length;
  const total = questions.length;
  questions.forEach(({ q, s }, i) => profils.noterReponse(cle(niveau, s.n), q.texte, juste[i]));
  if (sujet) profils.noterScore(cle(niveau, sujet.n), bons, total);
  profils.enregistrer();
  const rates = questions.filter((_, i) => !juste[i]).map(({ q, s }) => ({ q, s }));
  const suivant = sujet && contenus[niveau].find((s) => s.n === sujet.n + 1);
  const ok = bons / total >= SEUIL;
  const mot = bons === total ? 'Sans faute' : ok ? 'C’est acquis' : 'À revoir';
  const conseil = bons === total ? 'Toutes tes réponses sont bonnes.' : ok ? 'Lis quand même la correction de tes erreurs.' : 'Relis la leçon, puis recommence. Vise 3 bonnes réponses sur 4.';
  afficher(`<header class="score marge"><div class="colonne"><div class="note">${bons}/${total}</div><div><h1>${mot}</h1><p>${conseil}</p></div></div></header>
  <div class="colonne marge"><h2>Correction</h2>${questions.map(({ q, s }, i) => `<section class="corrige"><h3>${i + 1}. ${typo(q.texte)}</h3>
    ${juste[i] ? `<p class="juste">Juste : ${typo(q.choix[q.bonne])}</p>` : `<p class="faux">Ta réponse : ${typo(q.choix[reponses[i]])}</p><p class="juste">Bonne réponse : ${typo(q.choix[q.bonne])}</p>`}
    <p>${typo(q.explication)}</p>${sujet ? '' : `<p><a href="#${niveau}-${s.n}">Relire : ${typo(s.titre)}</a></p>`}</section>`).join('')}
  <div class="actions fin">${rates.length ? '<button type="button" class="plein" id="reprendre">Reprendre mes erreurs</button>' : ''}
    ${suivant ? `<a class="bouton ${rates.length ? '' : 'plein'}" href="#${niveau}-${suivant.n}">Sujet suivant</a>` : ''}
    ${sujet ? `<a class="bouton" href="#${niveau}-${sujet.n}">Relire la leçon</a>` : ''}<a class="bouton" href="#${niveau}">Tous les sujets</a></div><p>&nbsp;</p></div>`, { niveau, titre: `Correction, ${titre}` });
  page.querySelector('#reprendre')?.addEventListener('click', () => lancer(niveau, rates, { titre: 'Mes erreurs' }));
}

// ---------- Navigation ----------
function aller(h) { if (location.hash === h) router(); else location.hash = h; }

function router() {
  quiz = null;
  if (zoom.open) zoom.close();
  const [niveau, sujet, mode] = location.hash.slice(1).split('-');
  if (!profils.actif() || niveau === 'profil') return ecranProfil();
  if (!Object.hasOwn(NIVEAUX, niveau)) return ecranNiveaux();
  const tous = contenus[niveau];
  if (sujet === 'hasard') return lancer(niveau, melanger(tous.flatMap((s) => s.questions.map((q) => ({ q, s })))).slice(0, 10), { titre: 'Questions au hasard' });
  if (sujet === 'erreurs') {
    const e = erreurs(niveau);
    return e.length ? lancer(niveau, melanger(e).slice(0, 10), { titre: 'Mes erreurs' }) : ecranSujets(niveau);
  }
  const s = tous.find((x) => x.n === Number(sujet));
  if (!s) return ecranSujets(niveau);
  if (mode === 'questions') {
    profils.noterLecture(cle(niveau, s.n));
    return lancer(niveau, s.questions.map((q) => ({ q, s })), { titre: s.titre, sujet: s });
  }
  return ecranLecon(niveau, s);
}

document.getElementById('fermer-zoom').addEventListener('click', () => zoom.close());
window.addEventListener('hashchange', router);

try {
  await Promise.all(Object.keys(NIVEAUX).map(async (n) => {
    const r = await fetch(`contenu/${n}.txt`);
    if (!r.ok) throw new Error(`${n}.txt : ${r.status}`);
    contenus[n] = lireContenu(await r.text());
  }));
  router();
} catch (e) {
  console.error(e);
  page.innerHTML = '<p class="attente">Les leçons n’ont pas pu être chargées. Vérifie ta connexion, puis recharge la page.</p>';
}
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
