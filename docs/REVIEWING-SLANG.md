# Reviewing the slang list

🇫🇷 [Version française](REVIEWING-SLANG.fr.md)

The list is `web/data/slang.json`. Any text editor opens it. **No teenager or educator has reviewed it yet**, and it needs them: words change quickly, and they differ from one school to the next.

## Who and when

Once a term, two or three educators and volunteer teenagers who really use these words. Real pupils' messages are never used.

## How

1. Each person reads the list alone first, then the group compares.
2. For each expression, choose: **friendly**, **hostile**, **depends**, or **no longer used**. Remove the last two from the file. A word that depends on context does more harm than good in a list.
3. Add new expressions, with an invented example.
4. Racist, sexist, homophobic or ableist insults are not written in this file. An adult keeps those gaps in a separate note.

## The file

| Field | Meaning |
|---|---|
| `reading` | `friendly` or `hostile` |
| `use` | `describes`: after "you're" / "t'es". `phrase`: anywhere. `surprise`: friendly only with good news or "?!". `address`: a way to call a friend. `emoji` |
| `forms` | the expressions, in lower case and without accents |
| `weight` | how strong the sign is, from 0 to 1 |
| `spellings` | text-speak and what it stands for |
| `version`, `reviewed_by` | the date, and the roles of the reviewers (no names) |

## After a change

1. Add friendly and hostile examples to `eval/slang-dev.txt`, then run `npm test` and `node eval/slang.mjs dev`.
2. To know whether it's really better, someone who hasn't seen the list writes about fifty new messages. Run them **once**, and write down the result even if it's bad.
