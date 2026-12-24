// What the bot does with a message, without any Discord code, so it can be tested. Author: Youssouf SAOULI
import { createRoom } from "../web/js/engine.js";

// Refuses to start unless everything was switched on by hand.
export function readConfig(env) {
  const missing = ["DECLIC_TOKEN", "DECLIC_GUILD_ID", "DECLIC_CHANNEL_ID"].filter(k => !env[k]);
  if (env.DECLIC_ENABLED !== "yes") return { ok: false, why: "The bot is off. Read bot/README.md, then set DECLIC_ENABLED=yes." };
  if (env.DECLIC_ADULT_TEST_SERVER !== "yes") return { ok: false, why: "Set DECLIC_ADULT_TEST_SERVER=yes to confirm that this is a private test server with informed adults only." };
  if (missing.length) return { ok: false, why: `Missing environment variables: ${missing.join(", ")}.` };
  return { ok: true, token: env.DECLIC_TOKEN, guild: env.DECLIC_GUILD_ID, channel: env.DECLIC_CHANNEL_ID, lang: env.DECLIC_LANG === "fr" ? "fr" : "en" };
}

// Memory only: who opted in, and the cues of recent messages. Never a text, never a file. All gone when the bot stops.
export function createCore({ text, tone, slang, send }) {
  const people = new Map(), quiet = new Set(); let room = null, noticed = false;
  const rebuild = () => { room = createRoom({ members: [...people].map(([id, name]) => ({ id, name })), tone, slang }); quiet.forEach(id => room.settle(id)); };
  return {
    // Nothing is read before the notice is visible in the channel.
    async start() { await send.channel(text["bot.notice"]); noticed = true; },
    join(id, name) { people.set(id, name); rebuild(); },
    leave(id) { people.delete(id); quiet.delete(id); rebuild(); },
    settle(id) { if (people.has(id)) { quiet.add(id); room.settle(id); } },
    has: id => people.has(id),
    async read({ from, to = null, content }) {
      if (!noticed || !room || !people.has(from) || !content) return [];
      const { actions } = room.push({ from, to: people.has(to) ? to : null, text: content });
      for (const a of actions) {
        if (a.type === "nudge") await send.channel(text["bot.nudge"]);
        else if (a.to && people.has(a.to)) await send.private(a.to, a.type === "care" ? "care" : "note", a.type === "care" ? a.kind : a.pattern);
      }
      return actions;
    },
  };
}
