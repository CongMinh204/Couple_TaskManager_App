/**
 * Points this computer at another Supabase project: its address and its two keys go into .env.local.
 *
 *   node scripts/use-database.mjs <project ref>
 *
 * The keys come from the Supabase CLI, which must be signed in (`npx supabase login`), and are never shown. The file
 * from before is kept beside it as .env.<ref of the project before>.local, which Next.js does not read and Git ignores.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const REAL = "qlnuasnivpkgypkbjfju"; // the project of the official site (README, "Two databases")
const inWeb = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));

function stop(message) {
  console.error(`${message}\nNothing was changed.`);
  process.exit(1);
}

const ref = process.argv[2];
if (!/^[a-z]{20}$/.test(ref ?? "")) stop("Usage: node scripts/use-database.mjs <project ref: the 20 letters in its address>");

let keys;
try {
  const out = execFileSync(
    process.execPath,
    [inWeb("node_modules/supabase/dist/supabase.js"), "projects", "api-keys", "--project-ref", ref, "--reveal", "--output-format", "json"],
    { cwd: inWeb(""), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  );
  keys = JSON.parse(out.slice(out.indexOf("{"))).keys;
} catch (error) {
  // Only what the CLI said about its failure: its answer can hold keys.
  stop(`The Supabase CLI did not give the keys. Is it signed in?\n${String(error.stderr ?? "").trim().slice(-300)}`);
}

/** The new kind of key, or the old kind for a project that has no other. A hidden key has dots or stars in it. */
function key(type, oldName) {
  const found =
    keys.find((k) => k.type === type && k.name === "default") ??
    keys.find((k) => k.type === type) ??
    keys.find((k) => k.name === oldName);
  if (!/^[\w.-]{30,}$/.test(found?.api_key ?? "")) stop(`The CLI did not give a whole ${type} key.`);
  return found.api_key;
}

const url = `https://${ref}.supabase.co`;
const values = {
  NEXT_PUBLIC_SUPABASE_URL: url,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: key("publishable", "anon"),
  SUPABASE_SERVICE_ROLE_KEY: key("secret", "service_role"),
};

// Before anything is written: is there a database of this app behind these keys?
const answer = await fetch(`${url}/rest/v1/users?select=id&limit=1`, {
  headers: { apikey: values.SUPABASE_SERVICE_ROLE_KEY },
}).catch((error) => stop(`The project does not answer: ${error.message}`));
if (!answer.ok) stop(`The project answers ${answer.status}. Are its tables made (npx supabase db push)?`);

const file = inWeb(".env.local");
let text = existsSync(file) ? readFileSync(file, "utf8") : "";
const before = /^NEXT_PUBLIC_SUPABASE_URL=["']?https:\/\/([a-z]{20})\.supabase\.co/m.exec(text)?.[1];
let kept;
if (text && before !== ref) {
  kept = `.env.${before ?? "before"}.local`;
  writeFileSync(inWeb(kept), text);
}

const newline = text.includes("\r\n") ? "\r\n" : "\n";
for (const [name, value] of Object.entries(values)) {
  const line = new RegExp(`^${name}=.*$`, "m");
  if (line.test(text)) text = text.replace(line, () => `${name}=${value}`);
  else text += `${text && !text.endsWith("\n") ? newline : ""}${name}=${value}${newline}`;
}
writeFileSync(file, text);

console.log(`.env.local now points at ${ref}${ref === REAL ? " — careful, this is the real database" : ""}.`);
if (kept) console.log(`The file from before is kept as ${kept}.`);
console.log('Restart "npm run dev" to use it.');
