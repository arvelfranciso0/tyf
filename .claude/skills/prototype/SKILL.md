---
name: prototype
description: Pull the latest TYF design prototype from claude.ai, report what changed, and optionally explain how a screen or flow behaves. No code changes.
argument-hint: [screen or flow to check, e.g. "walk-in check-in"]
disable-model-invocation: true
---
Prototype check. Optional focus: $ARGUMENTS

The prototype is the design reference for how the system looks and behaves:
https://claude.ai/artifact/RRTJdvjiAhvCXtsPQgwkLU
Local copy: `docs/prototype/prototype.html` (git-ignored; it embeds the logo, never commit it).
This command only reads and reports. Do not edit application code, specs or the prototype itself.

1. **Pull.** Read the artifact with the Artifact tool (`action: "read"`, `path: "index.html"`).
   - Full HTML returned: compare its sha256 with `docs/prototype/VERSION` (if present). Copy the file to
     `docs/prototype/prototype.html` and write the artifact version id and sha256 to `docs/prototype/VERSION`.
     Keep the previous copy as `docs/prototype/previous.html` when the content changed.
   - Only a summary returned (artifact owned by someone else): keep the local HTML, save the summary to
     `docs/prototype/summary.md`, and say the full file must be sent to you directly.
   - Not readable (no access, no Artifact tool): say so and use the existing local copy, if any.
2. **What changed.** If there is a `previous.html`, compare the visible text of both files (headings,
   buttons, labels, form fields, messages) and list what was added, removed or reworded, grouped by
   screen. Skip styling-only changes. If nothing changed, say "Prototype unchanged since <version>".
3. **Focus (only if a screen or flow was given).** Search the prototype for it and explain, in plain
   language: what the user sees, the fields and which are required, buttons and what they do, the
   success, error and empty states with their exact wording, and the phone layout notes.
4. **Gaps.** List anything in that area of the prototype that `docs/plan.md` or the current code does not
   cover yet (check `apps/*/src/modules/` and `docs/specs/`). Keep it short.

Report in this order: version pulled (and whether it changed), changes, focus explanation, gaps.
Suggest `/feature <description>` for any gap the user may want built next.
