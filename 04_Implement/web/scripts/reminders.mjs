/**
 * Sends the reminders of the app on this computer (`npm run dev`), as the database does for the website: every ten
 * seconds it asks whether something is due. Stop it with Ctrl+C.
 *
 *   npm run reminders
 *
 * The first time it makes the keys that .env.local does not have yet, and shows none of them.
 */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import webpush from "web-push";

const file = fileURLToPath(new URL("../.env.local", import.meta.url));
if (!existsSync(file)) {
  console.error("There is no .env.local yet (README, “Run locally”).");
  process.exit(1);
}
const before = readFileSync(file, "utf8");
const lineOf = (name) => new RegExp(`^${name}=(.*)$`, "m");
const valueIn = (text, name) => lineOf(name).exec(text)?.[1].trim().replace(/^"(.*)"$/, "$1") ?? "";

/** Writes values that are missing. One that is there stays as it is. */
function fill(text, values) {
  for (const [name, value] of Object.entries(values)) {
    if (valueIn(text, name)) continue;
    text = lineOf(name).test(text) ? text.replace(lineOf(name), () => `${name}=${value}`) : `${text.trimEnd()}\n${name}=${value}\n`;
  }
  return text;
}

const keys = ["NEXT_PUBLIC_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY"];
const has = keys.filter((name) => valueIn(before, name));
if (has.length === 1) {
  console.error(`.env.local has only ${has[0]}. The two keys belong together: empty it, and both are made anew.`);
  process.exit(1);
}
const pair = webpush.generateVAPIDKeys();
const after = fill(before, {
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: pair.publicKey,
  VAPID_PRIVATE_KEY: pair.privateKey,
  VAPID_SUBJECT: "mailto:you@example.com",
  JOB_SECRET: randomBytes(32).toString("hex"),
});
if (after !== before) {
  writeFileSync(file, after);
  console.log("Made the missing keys in .env.local. If `npm run dev` is running, start it again.");
}

const address = process.argv[2] ?? "http://localhost:3000";
console.log(`Looking for reminders every ten seconds at ${address}.`);
let last = "";
for (;;) {
  const said = await fetch(`${address}/api/jobs/dispatch`, {
    method: "POST",
    headers: { authorization: `Bearer ${valueIn(after, "JOB_SECRET")}` },
  }).then(
    async (answer) => {
      const { data } = await answer.json().catch(() => ({}));
      if (!data) return `The app answers ${answer.status}.`;
      return data.sent + data.failed > 0 ? `${new Date().toLocaleTimeString()}: ${data.sent} sent, ${data.failed} not` : "";
    },
    () => "The app does not answer. Is `npm run dev` running?",
  );
  if (said && said !== last) console.log(said);
  last = said;
  await new Promise((next) => setTimeout(next, 10_000));
}
