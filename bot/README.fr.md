# Bot Discord optionnel

🇬🇧 [English version](README.md)

**Pas pour de vrais mineurs.** Il faudrait d'abord l'accord des parents et de l'école, une base légale, une analyse d'impact sur la protection des données et l'avis de spécialistes. Ce code est fait pour un serveur de test privé où chaque membre est un adulte informé.

## Ce qu'il fait

- Reste éteint tant que vous ne l'activez pas.
- Publie un avis visible dans un seul salon avant de lire quoi que ce soit.
- Ne lit que les personnes qui appuient sur **Participer**. Elles peuvent appuyer sur **Partir** à tout moment.
- Écrit en privé à la personne visée, si elle participe. Dans le groupe, il publie une seule phrase neutre et ne nomme personne.
- Ne prévient personne.
- Ne garde aucun message. La liste des participants et les indices des messages récents restent en mémoire et disparaissent à l'arrêt.

Discord conserve de son côté les messages, y compris les messages privés du bot, selon ses propres règles.

## Installation

1. Installez Node 22 ou plus récent, puis lancez `npm install` dans ce dossier.
2. Dans le [portail développeur Discord](https://discord.com/developers/applications), créez une application et son bot, et activez **Message Content Intent**.
3. Invitez-le sur votre serveur de test avec seulement : voir le salon, envoyer des messages, lire l'historique.
4. Définissez ces variables d'environnement dans votre terminal. N'écrivez jamais le jeton dans un fichier du projet.

| Variable | Valeur |
|---|---|
| `DECLIC_ENABLED` | `yes` |
| `DECLIC_ADULT_TEST_SERVER` | `yes`, pour confirmer que tout le monde est adulte et informé |
| `DECLIC_TOKEN` | le jeton du bot |
| `DECLIC_GUILD_ID` | l'identifiant du serveur |
| `DECLIC_CHANNEL_ID` | l'identifiant du salon |
| `DECLIC_LANG` | `fr` ou `en` (optionnel) |

5. Lancez `npm start`. `Ctrl + C` arrête le bot et efface sa mémoire.

La logique est couverte par des tests automatiques avec des messages simulés. La connexion à Discord n'a pas été testée sur un vrai serveur.
