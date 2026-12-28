// Mise en forme partagée par l'application et le mode cours.
// ---------- Texte ----------
export const echapper = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function typo(t) {
  return echapper(t)
    .replace(/'/g, '’')
    .replace(/ ([:;!?»])/g, '\u00a0$1')
    .replace(/« /g, '«\u00a0')
    .replace(/(\d) (m|cm|min|minutes?|secondes?|pas|mètres?|joueurs)(?![\wà-ÿ])/g, '$1\u00a0$2')
    .replace(/(?<![\d.])(\d+)(re|e)(?![\wà-ÿ])/g, '$1<sup>$2</sup>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

// ---------- Dessin : demi-terrain aux proportions réelles (en mètres) ----------
export const TERRAIN = `<svg class="terrain" viewBox="-.2 -1.2 20.4 14" aria-hidden="true"><path d="M0 0H20V14M0 0V14M8.5 0V-1H11.5V0"/><path d="M2.5 0A6 6 0 0 0 8.5 6H11.5A6 6 0 0 0 17.5 0"/><path stroke-dasharray=".45 .45" d="M0 2.96A9 9 0 0 0 8.5 9H11.5A9 9 0 0 0 20 2.96"/><path d="M9.5 7H10.5M9.92 4H10.08"/></svg>`;

export function rendreRegle(lignes) {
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

export const melanger = (t) => { const r = [...t]; for (let i = r.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
// Les nombres, « Oui / Non », « Vrai / Faux » et « Les deux » gardent leur ordre naturel.
export const ordreFixe = (q) => q.choix.some((c) => /^(À )?\d/.test(c) || /^(Oui|Non|Vrai|Faux|Les deux|Aucun|Aucune)$/.test(c));
