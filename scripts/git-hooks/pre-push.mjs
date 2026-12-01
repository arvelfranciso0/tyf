// Git pre-push hook: blocks direct pushes and deletes on main. GitHub rulesets enforce this on the server too.
import { readFileSync } from "node:fs";

const PROTECTED = ["refs/heads/main", "refs/heads/master"];
const ZERO = /^0+$/;

const lines = readFileSync(0, "utf8").trim().split("\n").filter(Boolean);

for (const line of lines) {
  const [, localSha, remoteRef] = line.split(" ");
  if (!PROTECTED.includes(remoteRef ?? "")) continue;

  const action = ZERO.test(localSha ?? "") ? "delete" : "push directly to";
  console.error(`\n✖ Not allowed to ${action} ${remoteRef?.replace("refs/heads/", "")}.`);
  console.error("  Create a branch, push it, and open a pull request:");
  console.error("    git switch -c feature/<name>");
  console.error("    git push -u origin feature/<name>\n");
  process.exit(1);
}
