// Stop/SubagentStop hook: runs lint + typecheck when code changed; exit 2 makes Claude fix errors first.
import { spawnSync } from "node:child_process";

const input = JSON.parse((await new Response(process.stdin).text()) || "{}");

const status = spawnSync("git status --porcelain", { encoding: "utf8", shell: true }).stdout ?? "";
const codeChanged = status.split("\n").some((line) => /\.(ts|tsx|mjs|json|css|prisma)$/.test(line.trim()));
if (!codeChanged) process.exit(0);

const r = spawnSync("node scripts/check.mjs", { encoding: "utf8", shell: true });
if (r.status === 0) process.exit(0);

process.stderr.write(r.stderr);
// Block once; on a repeat stop let it through so the agent can report the problem instead of looping.
process.exit(input.stop_hook_active ? 0 : 2);
