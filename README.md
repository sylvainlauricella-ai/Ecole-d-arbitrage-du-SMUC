# École d'arbitrage

Application d'entraînement des arbitres de handball du SMUC. On choisit un niveau, on lit la leçon, on répond aux questions, puis on lit la correction.

- Trois niveaux : Débutants (19 sujets), Standard (19 sujets), Expert (30 sujets).
- 287 questions corrigées. Un sujet est acquis à partir de 3 bonnes réponses sur 4.
- 10 questions au hasard et reprise des erreurs, pour chaque niveau.
- Utilisable sans réseau après une première ouverture, et installable sur l'écran d'accueil du téléphone.

## Profils

L'arbitre entre un prénom, sans mot de passe. Le prénom et la progression restent dans le navigateur de l'appareil : rien n'est envoyé en ligne, et la progression ne suit pas d'un appareil à l'autre. Effacer les données du navigateur efface la progression.

## Accès formateur et mode cours

« Accès formateur », sur l'écran de connexion, ouvre un mode cours protégé par un mot de passe : chaque leçon devient une suite de diapositives, avec les images en grand, les situations et les questions dont la réponse se dévoile au clic.

- Commandes : flèches, Espace ou télécommande pour avancer et reculer, F pour le plein écran, B pour un écran noir.
- Créer ou changer le mot de passe : l'application calcule une empreinte à coller dans `acces-cours.json`. Le mot de passe lui-même n'est jamais enregistré ni envoyé.
- Limite : le site et son code sont publics. L'accès masque le mode cours aux utilisateurs, mais une personne qui sait modifier du code peut le contourner sur son appareil. Ne rien mettre de confidentiel dans ce dépôt.

## Modifier une leçon ou une question

Les textes sont dans `contenu/debutants.txt`, `contenu/standard.txt` et `contenu/expert.txt`. Chaque ligne commence par un signe :

| Début de ligne | Rôle |
|---|---|
| `## 4\|Titre\|Référence` | Nouveau sujet, numéroté dans l'ordre |
| `> ` | Objectif |
| `### ` | Sous-titre |
| `- ` ou `1. ` | Liste |
| `\| a \| b` | Ligne de tableau, la première sert d'en-tête |
| `! ` | Encadré « Attention » |
| `~ ` | Encadré « Mise à jour » |
| `@ image\|largeur\|légende` | Illustration `images/image.webp` (la largeur ne sert qu'aux livrets) |
| `= situation \|\| décision` | Exemple |
| `? ` | Question |
| `a) `, `b) `, `c) ` | Réponses proposées |
| `* b \| explication` | Lettre de la bonne réponse et explication |

L'application mélange les réponses, sauf les nombres et les choix du type « Oui / Non ».

`node outils/verifier.mjs` contrôle les contenus. Une erreur bloque la mise en ligne, donc le site garde la version précédente.

## Mettre en ligne

Tant que le dépôt est privé, les contenus sont vérifiés mais rien n'est publié. Une fois le dépôt public, choisir dans GitHub : Settings, Pages, Source : « GitHub Actions ». Ensuite, chaque modification de la branche `main` est vérifiée puis publiée.

Pour l'ouvrir sur un ordinateur : `python3 -m http.server`, puis http://localhost:8000.

## Sources et droits

Contenus rédigés d'après le Mémento Pré-JAJ (2019), le Livret Initiation (2022) et le Livret de l'arbitrage (octobre 2025) de la FFHandball. La plupart des illustrations viennent de ces livrets et appartiennent à la FFHandball. Elles sont créditées dans l'application et ne sont couvertes par aucune licence de ce dépôt. Seul le livret officiel en vigueur fait foi.

Police Barlow, licence SIL Open Font.
