// Docs audit: every DB table must appear in docs/DATA_MODEL.md; every backticked repo path in docs/ must exist.
import { readFileSync, readdirSync, existsSync } from "node:fs";
const types = readFileSync("src/integrations/supabase/types.ts", "utf8");
const tablesBlock = types.split("Tables: {")[1].split("Views: {")[0];
const tables = [...tablesBlock.matchAll(/^      (\w+): \{$/gm)].map((m) => m[1]);
const model = readFileSync("docs/DATA_MODEL.md", "utf8");
const errors: string[] = [];
for (const t of tables) if (!new RegExp(`\\b${t}\\b`).test(model)) errors.push(`table not documented: ${t}`);
for (const f of readdirSync("docs").filter((f) => f.endsWith(".md"))) {
  const txt = readFileSync(`docs/${f}`, "utf8");
  for (const [, p] of txt.matchAll(/`((?:src|supabase|scripts|docs)\/[^`*<>\s]+?\.\w+)`/g))
    if (!existsSync(p)) errors.push(`${f}: missing path ${p}`);
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`docs audit ok: ${tables.length} tables documented`);
