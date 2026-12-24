// Optional Discord bot for a private test server of informed adults. Off by default: see README.md. Author: Youssouf SAOULI
import { readFileSync } from "node:fs";
import { loadModel } from "../web/js/model.js";
import { compileSlang } from "../web/js/slang.js";
import { readConfig, createCore } from "./core.mjs";

const config = readConfig(process.env);
if (!config.ok) { console.error(config.why); process.exit(1); }

const { Client, Events, GatewayIntentBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = await import("discord.js");
const read = f => JSON.parse(readFileSync(new URL(f, import.meta.url))), text = { ...read(`../web/i18n/${config.lang}.json`), ...read("texts.json")[config.lang] };
const row = (...b) => new ActionRowBuilder().addComponents(b.map(([id, label]) => new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(ButtonStyle.Secondary)));
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });
let channel;

const core = createCore({ text, tone: loadModel(read("../web/data/model.json")), slang: compileSlang(read("../web/data/slang.json")), send: {
  channel: content => channel.send({ content, allowedMentions: { parse: [] }, components: content === text["bot.notice"] ? [row(["join", text["bot.join"]], ["leave", text["bot.leave"]])] : [] }),
  // If the person blocks private messages, the bot does nothing: it never falls back to the group.
  private: async (id, type, kind) => { try {
    const user = await client.users.fetch(id);
    await user.send(type === "care" ? { content: `${text[`care.${kind}`]}\n\n${text["bot.numbers"]}\n${text["care.adult"]}` }
      : { content: `${text[`note.${kind}`]}`, components: [row(["words", text["choice.words"]], ["talk", text["choice.talk"]], ["joke", text["choice.joke"]], ["nothing", text["choice.nothing"]])] });
  } catch { /* private messages closed */ } },
} });

client.once(Events.ClientReady, async () => {
  channel = await client.channels.fetch(config.channel);
  if (channel?.guildId !== config.guild) { console.error("The channel is not on the configured server."); process.exit(1); }
  await core.start(); console.log("Running on one channel. Ctrl+C stops the bot and clears its memory.");
});
client.on(Events.MessageCreate, m => {
  if (m.author.bot || m.guildId !== config.guild || m.channelId !== config.channel || !core.has(m.author.id)) return;
  core.read({ from: m.author.id, to: m.mentions.repliedUser?.id ?? m.mentions.users.first()?.id ?? null, content: m.content }).catch(() => console.error("A message could not be handled."));
});
client.on(Events.InteractionCreate, async i => {
  if (!i.isButton()) return;
  const inChannel = i.guildId === config.guild && i.channelId === config.channel;
  const answer = content => i.reply({ content, ...(inChannel ? { flags: MessageFlags.Ephemeral } : {}) });
  if (i.customId === "join" && inChannel) { core.join(i.user.id, i.member?.displayName ?? i.user.username); return answer(text["bot.joined"]); }
  if (i.customId === "leave" && inChannel) { core.leave(i.user.id); return answer(text["bot.left"]); }
  if (inChannel) return;
  if (i.customId === "words") return answer(`${text["reply.words"]}\n${text["reply.words.list"].join("\n")}`);
  if (i.customId === "talk") return answer(`${text["reply.talk"]}\n${text["bot.numbers"]}`);
  if (["joke", "nothing"].includes(i.customId)) { core.settle(i.user.id); return answer(text[`reply.${i.customId}`]); }
});
client.login(config.token).catch(() => { console.error("Discord refused the connection. Check the token and the settings in README.md."); process.exit(1); });
