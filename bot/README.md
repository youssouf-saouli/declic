# Optional Discord bot

🇫🇷 [Version française](README.fr.md)

**Not for real minors.** Using it with them would first need parents and the school, a legal basis, a data protection impact assessment, and advice from specialists. This code is for a private test server where every member is an informed adult.

## What it does

- Stays off until you switch it on.
- Posts a visible notice in one channel before reading anything.
- Reads only people who press **Take part**. They can press **Leave** at any time.
- Writes privately to the person aimed at, if that person takes part. In the group, it posts one neutral sentence and names nobody.
- Reports to nobody.
- Keeps no message. The list of participants and the cues of recent messages stay in memory and vanish when it stops.

Discord itself keeps messages, including the bot's private ones, under its own rules.

## Set it up

1. Install Node 22 or newer, then run `npm install` in this folder.
2. In the [Discord developer portal](https://discord.com/developers/applications), create an application and its bot, and turn on **Message Content Intent**.
3. Invite it to your test server with only: View Channel, Send Messages, Read Message History.
4. Set these environment variables in your terminal. Never write the token in a file of the project.

| Variable | Value |
|---|---|
| `DECLIC_ENABLED` | `yes` |
| `DECLIC_ADULT_TEST_SERVER` | `yes`, to confirm that everyone is an informed adult |
| `DECLIC_TOKEN` | the bot's token |
| `DECLIC_GUILD_ID` | the server's ID |
| `DECLIC_CHANNEL_ID` | the channel's ID |
| `DECLIC_LANG` | `en` or `fr` (optional) |

5. Run `npm start`. `Ctrl + C` stops the bot and clears its memory.

The logic is covered by automated tests with simulated messages. The connection to Discord has not been tested on a real server.
