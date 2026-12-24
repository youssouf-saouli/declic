# Déclic : prévenir le harcèlement dans les discussions de groupe

🇬🇧 [English version](README.md)

<img src="web/favicon.svg" width="72" alt="">

**[Ouvrir le site](https://youssouf-saouli.github.io/declic/)**, rien à installer.

![Une discussion de groupe, un schéma qui montre qui vise qui, et le message privé à l'élève](docs/screenshots/desktop-fr-home.png)

Une preuve de concept pour les **écoles et les parents**, par **Youssouf SAOULI** : un bot qui repère quand une discussion de groupe se retourne contre un élève, et qui lui demande d'abord si ça va. Français et anglais.

- **Six histoires inventées**, avec trois vues côte à côte : le groupe, qui vise qui, et ce que l'élève reçoit.
- **Ce que le bot a remarqué et pourquoi**, message par message. Vous pouvez aussi essayer votre propre phrase, lue dans votre navigateur et jamais envoyée.
- **Ce qu'il faudrait à une école**, les limites, un quiz pour la classe et les numéros d'aide français, vérifiés sur des pages du gouvernement.

> Conversations inventées uniquement. Ce n'est pas un outil prêt à l'emploi : voir [les limites](#limites). Projet indépendant, sans lien avec l'Éducation nationale, pHARe ou le 3018.

## Lancer sur votre ordinateur

- **Windows :** double-cliquez sur `scripts/run.bat`
- **macOS / Linux :** `./scripts/run.sh`

Le site s'ouvre sur http://localhost:8110. Il faut seulement Python. Guide débutant : [INSTALL.fr.md](docs/INSTALL.fr.md).

## Résultats

Premiers essais sur des conversations écrites une fois chaque version terminée. « Personnes trouvées » : la bonne personne a reçu le message privé.

| Tour | Version | Personnes trouvées | Conversations calmes dérangées |
|---|---|---|---|
| 1 | Règles et classifieur | 3 sur 16 | 0 sur 14 |
| 2 | Plus de règles, plus de messages d'entraînement | 0 sur 16 | 0 sur 14 |
| 3 | Signes faibles additionnés autour d'une personne | 11 sur 16 | 2 sur 22 |
| 4 | Comme au tour 3 | 12 sur 16 | 0 sur 16 |
| 4 | Liste d'argot ajoutée | 14 sur 16 | 0 sur 16 |
| 5 | Comme au tour 3 | 7 sur 16 | 0 sur 16 |
| **5** | **Liste d'argot plus longue, classifieur réentraîné sur l'argot** | **7 sur 16** | **0 sur 16** |

Le résultat change beaucoup selon les mots : **7 sur 16 est le chiffre à retenir**. Après le tour 5, quelques phrases ont été ajoutées pour des appels à l'aide et des menaces ratés et pour les « ferme-la » de joie, et quatre mots offensants ont été retirés. Cette version finale n'a pas été mesurée sur de nouvelles conversations.

**L'argot, message seul et sans contexte :**

| | Tour 4 avant | Tour 4 après | Tour 5 avant | Tour 5 après |
|---|---|---|---|---|
| Messages amicaux signalés à tort | 3 sur 48 | 2 sur 48 | 5 sur 48 | 5 sur 48 |
| Messages hostiles ratés | 38 sur 48 | 33 sur 48 | 44 sur 48 | 35 sur 48 |

La liste repère les mots qu'elle connaît, quelle que soit l'orthographe. Elle ne devine pas les nouveaux.

**Le classifieur seul, sur des phrases publiques mises de côté :**

| Données | Précision | Rappel | Fausses alertes |
|---|---|---|---|
| HateCheck, anglais (470) | 95 % | 62 % | 9 % |
| HateCheck, français (406) | 93 % | 42 % | 7 % |
| Discours de haine rédigés, anglais (4 120) | 81 % | 30 % | 9 % |
| Conversations synthétiques, anglais (360) | 84 % | 18 % | 2 % |

## Limites

- **Ces scores ne prouvent pas que ça marche dans la vraie vie.** Les conversations ont été inventées pour ce projet, en même temps que les règles.
- **La méchanceté discrète lui échappe.** Sur 30 conversations synthétiques d'un autre auteur, il a repéré 9 % des messages étiquetés « harcèlement subtil ».
- **L'argot change vite.** Aucun adolescent ni éducateur n'a encore relu la liste : voir [comment la relire](docs/REVIEWING-SLANG.fr.md).
- **Noms de groupes :** le classifieur se méfiait de mots comme « gay » ou « Jewish » (8 phrases anglaises inoffensives sur 48 signalées). Ces mots lui sont maintenant cachés, et on passe à 0 sur les mêmes phrases.
- **Mots réappropriés :** testés sur 9 phrases anglaises seulement. Les **dialectes** n'ont pas été vraiment mesurés.
- Un usage avec de vrais mineurs demanderait l'accord des parents et de l'école, une base légale, une analyse d'impact sur la protection des données et des spécialistes. Rien de cela n'a été fait.

## Fonctionnement

```
web/js/lexicon.js   indices en français et en anglais
web/js/model.js     petit classifieur : groupes de lettres et de mots hachés, 32 768 poids, 44 Ko
web/js/engine.js    qui est visé, par combien de personnes, combien de fois
web/js/slang.js     défait les mots déguisés, applique la liste d'argot
web/js/map.js       le schéma « qui vise qui »
web/data/slang.json la liste d'argot, ouverte à la relecture
pipeline/           téléchargement des données, entraînement
eval/               conversations, résultats des premiers essais, mesures
bot/                bot Discord optionnel, désactivé par défaut
tests/              node --test
```

Avec Node 22 ou plus récent :

```bash
npm test            # sans téléchargement
npm run data        # environ 13 Mo
npm run train && npm run eval
```

## Bot Discord (optionnel)

Désactivé par défaut, pour un serveur de test privé entre adultes informés. Il affiche un avis, ne lit que les personnes qui appuient sur « Participer » et ne garde aucun message. Il n'a pas été lancé sur un vrai serveur. Voir [bot/README.fr.md](bot/README.fr.md).

## Le mettre en ligne gratuitement

Chaque envoi publie `web/` avec GitHub Pages, après les tests (`.github/workflows/pages.yml`). Dans votre copie, choisissez une fois **Settings > Pages > Source : GitHub Actions**. Vercel marche aussi, sans commande de build.

## Licence

Code : [MIT](LICENSE). Données et polices : [DATA-LICENSES.md](docs/DATA-LICENSES.md).
