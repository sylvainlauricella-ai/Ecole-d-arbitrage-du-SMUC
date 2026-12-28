// Mode cours : les leçons en diapositives à projeter, derrière l'accès formateur.
//
// Ce que protège l'accès : il masque le mode cours aux utilisateurs du site. Le site et son code sont publics,
// donc ne jamais mettre ici un contenu confidentiel. Le mot de passe n'est ni enregistré ni envoyé :
// acces-cours.json ne contient qu'une empreinte salée, que seul le propriétaire du dépôt peut changer.
import { echapper, typo, TERRAIN, rendreRegle, melanger, ordreFixe } from './rendu.js';

const CLE = 'ecole-arbitrage-cours';
const ITERATIONS = 600000;
const LONGUEUR_MIN = 12;
const FICHIER_GITHUB = 'https://github.com/sylvainlauricella-ai/Ecole-d-arbitrage-du-SMUC/edit/main/acces-cours.json';

let acces = { sel: '', iterations: ITERATIONS, empreinte: '' };
try {
  const r = await fetch('acces-cours.json', { cache: 'no-cache' });
  if (r.ok) acces = await r.json();
} catch { /* sans ce fichier, le mode cours reste fermé */ }

// ---------- Accès ----------
const lire = (s) => { try { return s().getItem(CLE); } catch { return null; } };
const locale = () => localStorage;
const session = () => sessionStorage;
export const connecte = () => Boolean(acces.empreinte) && [lire(locale), lire(session)].includes(acces.empreinte);
function garder(rester) { try { (rester ? localStorage : sessionStorage).setItem(CLE, acces.empreinte); } catch { /* accès valable une seule fois */ } }
function deconnecter() { for (const s of [locale, session]) { try { s().removeItem(CLE); } catch { /* rien à effacer */ } } }

const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const octets = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
async function empreinte(motDePasse, sel, iterations) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(motDePasse.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: octets(sel), iterations }, base, 256));
}

let ctx = null;
let deck = null;
const aller = (h) => { if (location.hash === h) ouvrir(ctx, h.split('-').slice(1)); else location.hash = h; };

function cadre(html, titre) {
  document.body.dataset.niveau = '';
  document.title = `${titre} | École d'arbitrage`;
  ctx.entete.innerHTML = '';
  ctx.page.innerHTML = html;
  window.scrollTo(0, 0);
}

export function ouvrir(contexte, [niveau, sujet, diapo]) {
  ctx = contexte;
  if (!acces.empreinte) return ecranConfiguration();
  if (!connecte()) return ecranConnexion();
  if (niveau === 'motdepasse') return ecranConfiguration();
  const s = Object.hasOwn(ctx.contenus, niveau || '') && ctx.contenus[niveau].find((x) => x.n === Number(sujet));
  return s ? projeter(niveau, s, Number(diapo) || 1) : ecranChoix();
}

function ecranConnexion() {
  cadre(`<section class="accueil marge"><div class="large"><img class="logo" src="images/logo.png" alt="SMUC Handball"><div>
    <h1>Accès formateur</h1><p>Le mode cours projette les leçons pendant tes séances.</p>
    <form id="connexion"><input type="text" name="username" autocomplete="username" value="formateur" hidden><label for="mdp">Mot de passe</label><input id="mdp" type="password" autocomplete="current-password" required>
    <label class="case"><input type="checkbox" id="rester"> Rester connecté sur cet appareil</label>
    <button class="plein">Ouvrir le mode cours</button><p class="note" id="message" role="alert"></p></form>
    <p class="note"><a href="#niveaux">Retour aux leçons</a></p></div></div></section>`, 'Accès formateur');
  const cible = location.hash;
  const f = ctx.page.querySelector('#connexion');
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const b = f.querySelector('button');
    const m = f.querySelector('#message');
    b.disabled = true; m.textContent = 'Vérification…';
    try {
      if (await empreinte(f.mdp.value, acces.sel, acces.iterations) === acces.empreinte) { garder(f.rester.checked); aller(cible); return; }
      m.textContent = 'Mot de passe incorrect.';
    } catch { m.textContent = 'Ce navigateur ne permet pas la vérification. Ouvre le site en https dans un navigateur récent.'; }
    b.disabled = false; f.mdp.select();
  });
}

function ecranConfiguration() {
  cadre(`<section class="accueil marge"><div class="large"><img class="logo" src="images/logo.png" alt="SMUC Handball"><div>
    <h1>${acces.empreinte ? 'Changer le mot de passe' : 'Créer l’accès formateur'}</h1><p>Réservé au propriétaire du dépôt GitHub. Le mot de passe n’est ni enregistré ni envoyé : l’application en tire une empreinte, à coller dans GitHub.</p>
    <form id="config"><input type="text" name="username" autocomplete="username" value="formateur" hidden><label for="mdp1">Mot de passe, ${LONGUEUR_MIN} caractères au minimum</label><input id="mdp1" type="password" autocomplete="new-password" minlength="${LONGUEUR_MIN}" required>
    <label for="mdp2">Le même mot de passe</label><input id="mdp2" type="password" autocomplete="new-password" required>
    <button class="plein">Préparer l’accès</button><p class="note" id="message" role="alert"></p></form>
    <div id="suite" hidden><label for="texte">Texte à coller dans GitHub</label><textarea id="texte" rows="5" readonly></textarea><button type="button" id="copier">Copier le texte</button>
    <ol><li><a href="${FICHIER_GITHUB}" target="_blank" rel="noopener">Ouvre le fichier sur GitHub</a>, connecté à ton compte.</li><li>Remplace tout son contenu par ce texte.</li><li>Clique sur « Commit changes ». L’accès s’ouvre en deux minutes environ, après rechargement de la page.</li></ol></div>
    <p class="note"><a href="${acces.empreinte ? '#cours' : '#niveaux'}">Retour</a></p></div></div></section>`, 'Accès formateur');
  const f = ctx.page.querySelector('#config');
  const m = f.querySelector('#message');
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (f.mdp1.value !== f.mdp2.value) { m.textContent = 'Les deux mots de passe sont différents.'; return; }
    m.textContent = 'Calcul…';
    try {
      const sel = hex(crypto.getRandomValues(new Uint8Array(16)));
      const texte = JSON.stringify({ sel, iterations: ITERATIONS, empreinte: await empreinte(f.mdp1.value, sel, ITERATIONS) }, null, 2);
      ctx.page.querySelector('#texte').value = texte;
      ctx.page.querySelector('#suite').hidden = false;
      m.textContent = 'C’est prêt. Suis les étapes ci-dessous.';
    } catch { m.textContent = 'Ce navigateur ne permet pas le calcul. Ouvre le site en https dans un navigateur récent.'; }
  });
  const c = ctx.page.querySelector('#copier');
  c.addEventListener('click', async () => {
    const t = ctx.page.querySelector('#texte');
    try { await navigator.clipboard.writeText(t.value); c.textContent = 'Texte copié'; } catch { t.focus(); t.select(); c.textContent = 'Texte sélectionné, copie-le'; }
  });
}

function ecranChoix() {
  cadre(`<div class="large marge choixcours"><div class="tete"><h1>Mode cours</h1><p>Choisis une leçon à projeter.</p></div>
    <div class="colonnes">${Object.entries(ctx.niveaux).map(([id, n]) => `<section data-niveau="${id}"><h2>${n.nom}</h2><ol class="sujets">${ctx.contenus[id].map((s) => `<li><a href="#cours-${id}-${s.n}"><i>${s.n}</i><b>${typo(s.titre)}</b></a></li>`).join('')}</ol></section>`).join('')}</div>
    <div class="revision"><a class="bouton" href="#niveaux">Retour aux leçons</a><a class="bouton" href="#cours-motdepasse">Changer le mot de passe</a><button type="button" id="sortir">Me déconnecter</button></div></div>`, 'Mode cours');
  ctx.page.querySelector('#sortir').addEventListener('click', () => { deconnecter(); location.hash = '#niveaux'; });
}

// ---------- Diapositives ----------
// Une diapositive par sous-titre et par image. Un long passage est partagé en parts équilibrées.
const PLEIN = 720;
const poids = (l) => l.length + 45;
function partager(lignes) {
  const total = lignes.reduce((t, l) => t + poids(l), 0);
  const cible = total / Math.ceil(total / PLEIN);
  const parts = [[]];
  let cumul = 0;
  let tete = null;
  lignes.forEach((l, i) => {
    if (!l.startsWith('|')) tete = null;
    else if (!lignes[i - 1]?.startsWith('|')) tete = l;
    if (parts.at(-1).length && cumul + poids(l) / 2 > cible * parts.length) {
      // Un tableau garde son en-tête quand il continue sur la diapositive suivante.
      parts.push(tete && tete !== l ? [tete] : []);
    }
    parts.at(-1).push(l);
    cumul += poids(l);
  });
  return parts;
}
function diaposRegle(lignes) {
  const diapos = [];
  let titre = 'La règle';
  let bloc = [];
  const vider = () => {
    if (bloc.length) partager(bloc).forEach((p, k, t) => diapos.push({ nom: t.length > 1 ? `${titre} (${k + 1}/${t.length})` : titre, titre, html: rendreRegle(p) }));
    bloc = [];
  };
  for (const l of lignes) {
    if (l.startsWith('### ')) { vider(); titre = l.slice(4); } else if (l.startsWith('@ ')) {
      vider();
      const [nom, , legende] = l.slice(2).split('|');
      diapos.push({ nom: legende, image: `images/${nom.trim()}.webp`, legende, credit: !nom.trim().startsWith('d_') });
    } else bloc.push(l);
  }
  vider();
  return diapos;
}

function construire(niveau, s) {
  const d = [{ nom: 'Titre', couverture: true }, ...diaposRegle(s.regle)];
  s.exemples.forEach((e, i) => d.push({ nom: `Situation ${i + 1}`, titre: `Situation ${i + 1}`, etapes: 1, html: `<p class="enonce">${typo(e.situation)}</p><p class="reponse" data-etape>${typo(e.decision)}</p>` }));
  s.questions.forEach((q, i) => {
    const ordre = ordreFixe(q) ? q.choix.map((_, k) => k) : melanger(q.choix.map((_, k) => k));
    d.push({ nom: `Question ${i + 1}`, titre: `Question ${i + 1}`, etapes: 1, html: `<p class="enonce">${typo(q.texte)}</p><ol class="votes">${ordre.map((k, r) => `<li class="${k === q.bonne ? 'bonne' : ''}"><b>${'ABCD'[r]}</b><span>${typo(q.choix[k])}</span></li>`).join('')}</ol><p class="explication" data-etape>${typo(q.explication)}</p>` });
  });
  d.push({ nom: 'Fin', fin: true });
  return d;
}

function projeter(niveau, s, depart) {
  cadre(`<section class="projection"><div id="diapo" aria-live="polite"></div><div class="noir" hidden></div>
    <nav aria-label="Commandes du cours"><a href="#cours">Quitter</a><button type="button" id="plan">Plan</button><span id="position"></span><button type="button" id="plein-ecran">Plein écran</button><button type="button" id="avant">Précédent</button><button type="button" id="apres">Suivant</button></nav>
    <dialog id="liste-plan" aria-label="Plan de la leçon"><h2>${typo(s.titre)}</h2><ol></ol><button type="button">Fermer</button></dialog></section>`, `Cours, ${s.titre}`);
  document.body.dataset.niveau = niveau;
  document.body.classList.add('en-cours');
  const $ = (q) => ctx.page.querySelector(q);
  deck = { niveau, s, d: construire(niveau, s), i: 0, etape: 0 };
  deck.i = Math.min(Math.max(depart, 1), deck.d.length) - 1;
  $('#avant').addEventListener('click', () => bouger(-1));
  $('#apres').addEventListener('click', () => bouger(1));
  $('#diapo').addEventListener('click', (e) => { if (!e.target.closest('a')) bouger(1); });
  $('.noir').addEventListener('click', () => { $('.noir').hidden = true; });
  const pe = $('#plein-ecran');
  if (!document.documentElement.requestFullscreen) pe.hidden = true;
  pe.addEventListener('click', pleinEcran);
  const plan = $('#liste-plan');
  plan.querySelector('ol').innerHTML = deck.d.map((x, k) => `<li><button type="button" data-k="${k}">${typo(x.nom)}</button></li>`).join('');
  $('#plan').addEventListener('click', () => plan.showModal());
  plan.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; plan.close(); if (b.dataset.k) { deck.i = Number(b.dataset.k); deck.etape = 0; montrer(); } });
  montrer();
}

function pleinEcran() {
  if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {});
}

function bouger(sens) {
  const x = deck.d[deck.i];
  if (sens > 0) {
    if (deck.etape < (x.etapes || 0)) { deck.etape += 1; return montrer(); }
    if (deck.i === deck.d.length - 1) return undefined;
    deck.i += 1; deck.etape = 0;
  } else if (deck.etape) deck.etape -= 1;
  else if (deck.i) { deck.i -= 1; deck.etape = deck.d[deck.i].etapes || 0; } else return undefined;
  return montrer();
}

function montrer() {
  const { niveau, s, d, i, etape } = deck;
  const x = d[i];
  const zone = ctx.page.querySelector('#diapo');
  const suivant = ctx.contenus[niveau].find((y) => y.n === s.n + 1);
  zone.className = x.couverture || x.fin ? 'couverture' : x.image ? 'illustration' : 'texte';
  if (etape) zone.classList.add('devoile');
  if (x.couverture) zone.innerHTML = `${TERRAIN}<p>${ctx.niveaux[niveau].nom}, sujet ${s.n}</p><h1>${typo(s.titre)}</h1><p>${typo(s.objectif)}</p>`;
  else if (x.fin) zone.innerHTML = `${TERRAIN}<h1>Fin du sujet</h1>${suivant ? `<p><a class="bouton" href="#cours-${niveau}-${suivant.n}">Sujet suivant : ${typo(suivant.titre)}</a></p>` : ''}<p><a class="bouton" href="#cours">Choisir une autre leçon</a></p>`;
  else if (x.image) zone.innerHTML = `<img src="${echapper(x.image)}" alt=""><p>${typo(x.legende)}${x.credit ? ' <small>Image : livrets d’arbitrage de la FFHandball</small>' : ''}</p>`;
  else zone.innerHTML = `<h1>${typo(x.titre)}</h1><div class="corps">${x.html}</div>`;
  ctx.page.querySelector('#position').textContent = `${i + 1} / ${d.length}`;
  ctx.page.querySelector('#avant').disabled = !i && !etape;
  ctx.page.querySelector('#apres').disabled = i === d.length - 1;
  const h = `#cours-${niveau}-${s.n}-${i + 1}`;
  if (location.hash !== h) history.replaceState(null, '', h);
  ajuster();
}

// Le texte part grand, puis diminue jusqu'à tenir dans la diapositive.
function ajuster() {
  const zone = deck && ctx.page.querySelector('#diapo');
  if (!zone) return;
  zone.style.fontSize = '';
  const base = parseFloat(getComputedStyle(zone).fontSize);
  let t = base * (zone.classList.contains('texte') ? 1.35 : 1);
  zone.style.fontSize = `${t}px`;
  while (t > 15 && zone.scrollHeight > zone.clientHeight + 1) { t *= 0.95; zone.style.fontSize = `${t}px`; }
}

export function quitter() {
  deck = null;
  document.body.classList.remove('en-cours');
}

window.addEventListener('resize', ajuster);
document.fonts?.ready.then(ajuster);
document.addEventListener('keydown', (e) => {
  if (!deck || e.ctrlKey || e.metaKey || e.altKey || ctx.page.querySelector('#liste-plan')?.open) return;
  const surCommande = e.target.closest?.('button, a');
  const noir = ctx.page.querySelector('.noir');
  if (['b', 'B', '.'].includes(e.key)) noir.hidden = !noir.hidden;
  else if (['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key) || (e.key === ' ' && !surCommande)) { if (noir.hidden) bouger(1); noir.hidden = true; }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) { if (noir.hidden) bouger(-1); noir.hidden = true; }
  else if (e.key === 'Home') { deck.i = 0; deck.etape = 0; montrer(); }
  else if (e.key === 'f' || e.key === 'F') pleinEcran();
  else return;
  e.preventDefault();
});
