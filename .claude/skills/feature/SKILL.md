---
name: feature
description: Build a TYF feature end to end with the planner, coder, tester and reviewer agents.
argument-hint: <feature description>
disable-model-invocation: true
---
Feature request: $ARGUMENTS

Run these steps in order. Keep the user informed with one short line per step.

0. **Pull the prototype.** Follow steps 1 and 2 of `.claude/skills/prototype/SKILL.md` (pull the
   artifact into `docs/prototype/`, report the version and what changed). Do not run its focus step.

1. **Plan.** Use the `planner` agent with the feature request and the prototype path. Show the user the spec path and its
   acceptance criteria, then STOP and wait for approval or changes. Do not continue without approval.
2. **Code.** Use the `coder` agent with the approved spec path.
3. **Test.** Use the `tester` agent with the spec path. If any test fails, send the failure report to
   the `coder` agent, then run the `tester` again. After 3 failed rounds, stop and ask the user.
4. **Review.** Use the `reviewer` agent with the spec path. Send "Must fix" items to the `coder`, then
   re-run the `tester`. After 2 review rounds, stop and ask the user.
5. **Verify.** Run `pnpm check` and `pnpm test` yourself and confirm they pass.
6. **Report.** Tell the user: what was built, files changed by module, migrations, the test table,
   remaining "Nice to have" items, and anything not done. Suggest a commit message, but do not commit
   or push unless the user asks.
