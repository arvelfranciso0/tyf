// Runs lint and typecheck; exits 2 with errors on stderr so Claude Code hooks feed them back to the agent.
import { spawnSync } from "node:child_process";

const steps = ["pnpm exec biome check .", "pnpm exec turbo run typecheck --output-logs=errors-only"];

for (const step of steps) {
  const r = spawnSync(step, { encoding: "utf8", shell: true });
  if (r.status !== 0) {
    process.stderr.write(`${step} failed:\n${r.stdout}${r.stderr}`.slice(-6000));
    process.exit(2);
  }
}
