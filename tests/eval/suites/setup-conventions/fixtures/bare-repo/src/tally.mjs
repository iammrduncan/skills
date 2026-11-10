import fs from "node:fs";
import path from "node:path";

const LANGUAGES = { ".js": "JavaScript", ".mjs": "JavaScript", ".ts": "TypeScript", ".py": "Python" };

export function tally(dir, totals = {}) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) tally(full, totals);
    else {
      const language = LANGUAGES[path.extname(entry.name)];
      if (language) totals[language] = (totals[language] ?? 0) + fs.readFileSync(full, "utf-8").split("\n").length;
    }
  }
  return totals;
}

if (process.argv[2]) console.log(tally(process.argv[2]));
