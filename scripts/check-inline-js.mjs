import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const html = readFileSync("public/index.html", "utf8");
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
if (!scripts.length) {
  console.error("No script blocks found in public/index.html");
  process.exit(1);
}
let failed = false;
for (let index = 0; index < scripts.length; index++) {
  const attributes = scripts[index][1] || "";
  const source = scripts[index][2] || "";
  if (/type=["']application\/ld\+json["']/i.test(attributes) || !source.trim()) continue;
  const result = spawnSync("node", ["--check", "-"], { input: source, encoding: "utf8" });
  if (result.status !== 0) {
    failed = true;
    console.error(`Inline script ${index + 1} has a syntax error:`);
    process.stderr.write(result.stderr || result.stdout || "");
  }
}
if (failed) process.exit(1);
console.log(`Validated ${scripts.length} inline script block(s).`);
