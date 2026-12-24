// Downloads the training data (about 13 MB) and checks each file's SHA-256. Author: Youssouf SAOULI
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
const root = new URL("../data/", import.meta.url);
mkdirSync(new URL("raw/", root), { recursive: true });
for (const { file, url, sha256 } of JSON.parse(readFileSync(new URL("sources.json", root)))) {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${file}: HTTP ${answer.status}`);
  const bytes = Buffer.from(await answer.arrayBuffer());
  if (createHash("sha256").update(bytes).digest("hex") !== sha256) throw new Error(`${file}: the content has changed, check it before training`);
  writeFileSync(new URL(`raw/${file}`, root), bytes);
  console.log(file, "ok");
}
