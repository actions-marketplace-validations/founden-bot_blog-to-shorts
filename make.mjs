// One run of the action: the npm package `genmagic` films the new posts, and this hands the result to the workflow.
import { spawn } from "node:child_process";
import { appendFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

const PACKAGE = "genmagic@0.7.1";
const { env } = process;
const estimate = env.IN_ESTIMATE_ONLY === "true";
if (!env.GENMAGIC_API_KEY) {
  console.log("::error::No key. Create one at https://genmagic.co/get-api-key and save it as the repository secret GENMAGIC_API_KEY.");
  process.exit(1);
}

const args = ["--yes", env.GENMAGIC_PACKAGE || PACKAGE, "feed", env.IN_FEED, "--json", "--dir", env.IN_DIR || "shorts", ...(estimate ? ["--estimate"] : [])];
for (const [flag, value] of Object.entries({ seconds: env.IN_SECONDS, limit: env.IN_LIMIT, "max-cents": env.IN_MAX_CENTS, language: env.IN_LANGUAGE, resolution: env.IN_RESOLUTION, aspect: env.IN_ASPECT, voice: env.IN_VOICE, music: env.IN_MUSIC })) {
  if (value) args.push(`--${flag}`, value);
}

const child = spawn("npx", args, { stdio: ["ignore", "pipe", "inherit"] });
let said = "";
child.stdout.setEncoding("utf8").on("data", (part) => (said += part));
const code = await new Promise((resolve, reject) => child.on("error", reject).on("close", resolve));
const made = said.split("\n").filter((line) => line.startsWith("{")).map((line) => JSON.parse(line));

const dollars = (cents) => (typeof cents === "number" ? `$${(cents / 100).toFixed(2)}` : "");
const cell = (text) => String(text ?? "").replace(/[\r\n]+/g, " ").replace(/[|<>[\]`\\]/g, "\\$&");
const link = (text, url) => (/^https?:\/\/[^\s()<>|]+$/.test(url ?? "") ? `[${cell(text)}](${url})` : cell(text));
const total = made.reduce((sum, one) => sum + (one.cost_cents ?? one.estimated_cost_cents ?? 0), 0);
const table = !made.length
  ? code ? "No short was made. The log says why." : "No new posts."
  : estimate
    ? ["| Post | About |", "| --- | --- |", ...made.map((one) => `| ${link(one.post, one.link)} | ${dollars(one.estimated_cost_cents)} |`), "", "Nothing was made."]
    : ["| Post | Short | Cost |", "| --- | --- | --- |", ...made.map((one) => `| ${link(one.post, one.link)} | ${link(one.title || "Watch", one.url)} | ${dollars(one.cost_cents)} |`), "", `Total: ${dollars(total)}`];
const words = [table].flat().join("\n");
console.log(words);
if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, `## Shorts from ${cell(env.IN_FEED)}\n\n${words}\n`);

if (env.GITHUB_OUTPUT) {
  const first = estimate ? {} : made[0] ?? {};
  const results = { shorts: JSON.stringify(estimate ? [] : made), count: estimate ? 0 : made.length, url: first.url, file: first.file, title: first.title };
  // A title comes from outside, so each value stands between marks nobody can guess.
  for (const [name, value] of Object.entries(results)) {
    const mark = randomUUID();
    appendFileSync(env.GITHUB_OUTPUT, `${name}<<${mark}\n${value ?? ""}\n${mark}\n`);
  }
}
if (code) console.log("::error::Not every new post was made into a short. The reason is above; posts that were made are not charged again.");
process.exit(code ?? 1);
