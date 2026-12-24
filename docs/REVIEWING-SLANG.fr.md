# Relire la liste d'argot

🇬🇧 [English version](REVIEWING-SLANG.md)

La liste est dans `web/data/slang.json`. N'importe quel éditeur de texte l'ouvre. **Aucun adolescent ni éducateur ne l'a encore relue**, et elle en a besoin : les mots changent vite, et d'un établissement à l'autre.

## Qui et quand

Une fois par trimestre, deux ou trois éducateurs et des adolescents volontaires qui emploient vraiment ces mots. Les vrais messages d'élèves ne sont jamais utilisés.

## Comment

1. Chacun lit d'abord la liste seul, puis le groupe compare.
2. Pour chaque expression, choisir : **amicale**, **hostile**, **ça dépend** ou **plus utilisée**. Retirer les deux dernières du fichier. Un mot qui dépend du contexte fait plus de mal que de bien dans une liste.
3. Ajouter les nouvelles expressions, avec un exemple inventé.
4. Les insultes racistes, sexistes, homophobes ou validistes ne sont pas écrites dans ce fichier. Un adulte garde ces manques dans une note à part.

## Le fichier

| Champ | Sens |
|---|---|
| `reading` | `friendly` (amical) ou `hostile` |
| `use` | `describes` : après « t'es ». `phrase` : n'importe où. `surprise` : amical seulement avec une bonne nouvelle ou « ?! ». `address` : façon d'appeler un ami. `emoji` |
| `forms` | les expressions, en minuscules et sans accents |
| `weight` | la force du signe, de 0 à 1 |
| `spellings` | le langage SMS et ce qu'il veut dire |
| `version`, `reviewed_by` | la date, et le rôle des relecteurs (sans noms) |

## Après une modification

1. Ajouter des exemples amicaux et hostiles dans `eval/slang-dev.txt`, puis lancer `npm test` et `node eval/slang.mjs dev`.
2. Pour savoir si c'est vraiment mieux, une personne qui n'a pas vu la liste écrit une cinquantaine de nouveaux messages. Les lancer **une seule fois**, et noter le résultat même s'il est mauvais.
