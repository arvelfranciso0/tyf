# Working on the project board

All work is tracked on the **TYF Project Tracker** board on GitHub. Each card is a GitHub issue. The
board is the source of truth for what's planned, who's doing what, and what's finished.

## Columns

| Column | Meaning | Limit |
|---|---|---|
| **Backlog** | Planned but not ready to start. May still need details or decisions. | 5 |
| **Ready** | Clear enough to start: description written, questions answered, prototype screens exist. | none |
| **In progress** | Someone is building it right now. | 3 |
| **In review** | A pull request is open and waiting for review or CI. | 5 |
| **Done** | Merged into `main`. | none |

The limits stop work piling up. If a column is full, finish or review something before pulling in
more. Backlog holds many more items in total; the limit applies to what the team is actively grooming.

## Moving a card

Drag the card to the next column, or open it and change **Status** in the right-hand panel.

| Move | When | What to do |
|---|---|---|
| Backlog → Ready | The item is clear enough to build | Check the description and the `/feature` command in the issue. Add an **Estimate** and a **Priority**. |
| Ready → In progress | You start working on it | **Assign yourself** first, then move it. Create the branch (below). Take the top item from Ready. |
| In progress → In review | Your pull request is open | Put `Closes #<issue number>` in the PR description. |
| In review → Done | The PR is merged | Usually automatic: merging closes the issue and moves the card. |
| Any → Backlog | Blocked or no longer a priority | Add a comment explaining why, and unassign yourself. |

Only move your own cards, except when grooming Backlog and Ready as a team.

## From card to merged code

1. Take the top card from **Ready**, assign yourself, move it to **In progress**.
2. Create a branch named after the issue:
   ```bash
   git switch develop && git pull
   git switch -c feature/<issue-number>-<short-name>     # e.g. feature/19-walk-in-registration
   ```
   Or use **Create a branch** in the issue's right-hand panel ("Development").
3. Build it. The issue has the command to run in Claude Code, for example:
   ```
   /feature Walk-in registration at the door
   ```
4. Push and open a pull request. In the description write `Closes #19`, and set **Projects →
   TYF Project Tracker** on the right. Move the card to **In review**.
5. After review and green CI, squash-merge. The issue closes and the card moves to **Done**.

If you can't finish, push what you have, comment on the issue with where you stopped, and move it back
to **Ready** (or **Backlog** if it's blocked).

## Fields

- **Estimate:** rough size in days (1, 2, 3, 5). If it's bigger than 5, split it into smaller issues.
- **Priority:** decides the order in Ready (top = next). Use the **Priority board** view to sort.
- **Labels:** the milestone (`M4 Events`) and the area (`api`, `web`, `infra`, `content`). Filter the
  board with `label:"M4 Events"` or `label:web`.
- **Assignee:** whoever is doing the work. One person per card in progress.

## Views

| View | Use it for |
|---|---|
| **Backlog** (board) | Day-to-day: move cards across columns |
| **Priority board** | Deciding what goes into Ready next |
| **Team items** (table) | Seeing everything at once, bulk-editing fields |
| **Roadmap** | Milestones over time |
| **My items** | Your assigned cards only |

## Automatic moves

The project's **Workflows** (top right of the board) move cards for you. Check these are on:

- **Item added to project** → Status: Backlog
- **Item closed** → Status: Done
- **Pull request merged** → Status: Done
- **Auto-add to project** for new issues in this repository (optional)

## Adding new work

- **One item:** create a new issue in the repository (or click **+** at the bottom of a column). Write
  what it should do, add the milestone and area labels, and the `/feature` command to build it.
- **Many items:** add them to `scripts/github/backlog.json` and run
  `node scripts/github/create-backlog.mjs --project <number>`. Existing titles are skipped.
- **Bugs:** create an issue with the label `bug`, what happened and how to reproduce it. Bugs go
  straight to **Ready** if they block users.

## Weekly check (10 minutes)

1. Anything in **In progress** or **In review** for more than a week? Ask if help is needed.
2. Move the next few items from **Backlog** to **Ready**, with estimates and priority.
3. Close or archive cards nobody needs any more.
