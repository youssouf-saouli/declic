# Déclic: preventing harassment in group chats

🇫🇷 [Version française](README.fr.md)

<img src="web/favicon.svg" width="72" alt="">

**[Open the site](https://youssouf-saouli.github.io/declic/)**, nothing to install.

![A group chat, a diagram of who aims at whom, and the private message to the pupil](docs/screenshots/desktop-en-home.png)

A proof of concept for **schools and parents**, by **Youssouf SAOULI**: a bot that spots when a group chat turns against one pupil, and asks that pupil first if they're all right. English and French.

- **Six invented stories**, with three views side by side: the group, who aims at whom, and what the pupil receives.
- **What the bot noticed and why**, message by message. You can also try your own sentence, read in your browser and never sent.
- **What a school would need**, the limits, a quiz for class, and the French help numbers, checked on government pages.

> Invented conversations only. Not a ready-made tool: see [the limits](#limits). Independent project, not linked to the French Ministry of Education, pHARe or 3018.

## Run it on your computer

- **Windows:** double-click `scripts/run.bat`
- **macOS / Linux:** `./scripts/run.sh`

It opens http://localhost:8110. Only Python is needed. Beginner guide: [INSTALL.md](docs/INSTALL.md).

## How well it works

First runs on chats written after each version was finished. "People found" means the right person got the private message.

| Round | Version | People found | Calm chats disturbed |
|---|---|---|---|
| 1 | Rules and a classifier | 3 of 16 | 0 of 14 |
| 2 | More rules, more training messages | 0 of 16 | 0 of 14 |
| 3 | Weak signs added up around one person | 11 of 16 | 2 of 22 |
| 4 | Same as round 3 | 12 of 16 | 0 of 16 |
| 4 | Slang list added | 14 of 16 | 0 of 16 |
| 5 | Same as round 3 | 7 of 16 | 0 of 16 |
| **5** | **Longer slang list, classifier retrained on slang** | **7 of 16** | **0 of 16** |

Results move a lot with the wording, so **7 of 16 is the figure to remember**. After round 5, a few phrases were added for missed calls for help, threats and joyful "shut up", and four offensive words were removed. That final version hasn't been measured on new chats.

**Slang, single messages without context:**

| | Round 4 before | Round 4 after | Round 5 before | Round 5 after |
|---|---|---|---|---|
| Friendly messages wrongly flagged | 3 of 48 | 2 of 48 | 5 of 48 | 5 of 48 |
| Hostile messages missed | 38 of 48 | 33 of 48 | 44 of 48 | 35 of 48 |

The list catches the words it knows, whatever the spelling. It doesn't guess new ones.

**The classifier alone, on held-out public sentences:**

| Data | Precision | Recall | False alarms |
|---|---|---|---|
| HateCheck, English (470) | 95% | 62% | 9% |
| HateCheck, French (406) | 93% | 42% | 7% |
| Written hate speech, English (4,120) | 81% | 30% | 9% |
| Synthetic chats, English (360) | 84% | 18% | 2% |

## Limits

- **These scores don't prove that it works in real life.** The chats were made up for this project, alongside the rules.
- **It misses subtle meanness.** On 30 synthetic chats by another author, it flagged 9% of the messages labelled "subtle bullying".
- **Slang changes fast.** No teenager or educator has reviewed the list yet: see [how to review it](docs/REVIEWING-SLANG.md).
- **Group names:** the classifier distrusted words like "gay" or "Jewish" (8 of 48 harmless English sentences flagged). These words are now hidden from it, and the count is 0 on the same sentences.
- **Reclaimed words** were tested on 9 English sentences only. **Dialects** were not properly measured.
- Real use with minors would need parents and the school, a legal basis, a data protection impact assessment and specialists. None of that has been done.

## How it works

```
web/js/lexicon.js   cues in French and English
web/js/model.js     small classifier: hashed letter and word groups, 32,768 weights, 44 KB
web/js/engine.js    who is aimed at, by how many people, how often
web/js/slang.js     undoes disguised spellings, applies the slang list
web/js/map.js       the "who aims at whom" diagram
web/data/slang.json the slang list, open to review
pipeline/           data download, training
eval/               conversations, first-run results, measurements
bot/                optional Discord bot, off by default
tests/              node --test
```

With Node 22 or newer:

```bash
npm test            # no download needed
npm run data        # about 13 MB
npm run train && npm run eval
```

## Discord bot (optional)

Off by default, for a private test server of informed adults. It shows a notice, reads only people who press "Take part", and keeps no message. It has not been run on a real server. See [bot/README.md](bot/README.md).

## Put it online for free

Every push publishes `web/` with GitHub Pages, after the tests (`.github/workflows/pages.yml`). In your copy, choose **Settings > Pages > Source: GitHub Actions** once. Vercel also works, with no build command.

## Licence

Code: [MIT](LICENSE). Data and fonts: [DATA-LICENSES.md](docs/DATA-LICENSES.md).
