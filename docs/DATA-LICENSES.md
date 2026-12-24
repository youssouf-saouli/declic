# Data licences / Licences des données

The MIT licence covers the code and the invented messages. / La licence MIT couvre le code et les messages inventés.

| Source | Used for | Licence |
|---|---|---|
| [HateCheck](https://github.com/paul-rottger/hatecheck-data), Röttger et al., ACL 2021 | training, test | CC BY 4.0 |
| [Multilingual HateCheck](https://github.com/rewire-online/multilingual-hatecheck), French part, Röttger et al., WOAH 2022 | training, test | CC BY 4.0 |
| [Dynamically Generated Hate Speech Dataset v0.2.3](https://github.com/bvidgen/Dynamically-Generated-Hate-Speech-Dataset), Vidgen et al., ACL 2021 | training, test | CC BY 4.0 |
| [synthetic-subtle-cyberbullying](https://huggingface.co/datasets/ameyaj22/synthetic-subtle-cyberbullying), ameyaj22, 2025 | training, test | MIT, as declared by its author. Its page doesn't say how it was generated |
| `pipeline/*-messages.txt`, `eval/*.txt`, `eval/fairness*.json`, `web/data/slang.json`, `web/data/scenarios.json` | training, test, demo | invented for this project, MIT |
| Literata, Source Sans 3 (`web/fonts/`) | site | SIL OFL 1.1 |

`web/data/model.json` holds weights learned from these sources, with one change to the labels: in HateCheck, an attack on one person counts as hostile, and attacks on non-protected groups are left out. The raw files are not included. `data/sources.json` gives their addresses and SHA-256.

Looked at and not used: CyberAgressionAdo (non-commercial licence), and tweet collections (real messages from real people).
