// Creates GitHub issues from scripts/github/backlog.json and adds them to a GitHub Project.
// Usage: node scripts/github/create-backlog.mjs --project <number> [--dry-run]
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const project = args[args.indexOf("--project") + 1];
if (!args.includes("--project") || !project) {
  console.error("Usage: node scripts/github/create-backlog.mjs --project <number> [--dry-run]");
  process.exit(1);
}

const items = JSON.parse(readFileSync(new URL("./backlog.json", import.meta.url), "utf8"));

/** Runs the GitHub CLI and returns its trimmed output. */
function gh(...ghArgs) {
  return execFileSync("gh", ghArgs, { encoding: "utf8" }).trim();
}

const repo = gh("repo", "view", "--json", "nameWithOwner", "-q", ".nameWithOwner");
const owner = repo.split("/")[0];
const existing = new Set(
  JSON.parse(gh("issue", "list", "--state", "all", "--limit", "500", "--json", "title")).map((i) => i.title),
);

const labels = new Set(items.flatMap((i) => [...i.labels, i.milestone]));
for (const label of labels) {
  if (!dryRun)
    gh("label", "create", label, "--force", "--color", label.startsWith("M") ? "C2410C" : "57534E");
}

let created = 0;
for (const item of items) {
  if (existing.has(item.title)) {
    console.log(`skip     ${item.title} (already exists)`);
    continue;
  }
  const body = [
    item.body,
    "",
    `**Milestone:** ${item.milestone} (see \`docs/plan.md\`)`,
    item.feature ? `\n**Build it with Claude Code:**\n\`\`\`\n/feature ${item.feature}\n\`\`\`` : "",
  ].join("\n");

  if (dryRun) {
    console.log(`would add ${item.title} [${[item.milestone, ...item.labels].join(", ")}]`);
    continue;
  }
  const labelArgs = [item.milestone, ...item.labels].flatMap((l) => ["--label", l]);
  const url = gh("issue", "create", "--title", item.title, "--body", body, ...labelArgs);
  gh("project", "item-add", project, "--owner", owner, "--url", url);
  created++;
  console.log(`added    ${item.title} -> ${url}`);
}

console.log(`\nDone: ${created} issues created in ${repo} and added to project ${project}.`);
