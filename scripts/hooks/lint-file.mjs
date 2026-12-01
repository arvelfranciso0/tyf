// PostToolUse hook: formats and lints the file Claude just edited; exit 2 sends problems back to Claude.
import { spawnSync } from "node:child_process";

const input = JSON.parse((await new Response(process.stdin).text()) || "{}");
const file = input.tool_input?.file_path;

if (!file || !/\.(ts|tsx|js|mjs|json|css)$/.test(file) || /[\\/](generated|node_modules)[\\/]/.test(file)) {
  process.exit(0);
}

const r = spawnSync(`pnpm exec biome check --write "${file}"`, { encoding: "utf8", shell: true });
if (r.status !== 0) {
  process.stderr.write(`Biome found problems in ${file}:\n${r.stdout}${r.stderr}`.slice(-4000));
  process.exit(2);
}
