---
name: npx-skills
description: >-
  Documents the `npx skills` CLI for installing, restoring, and updating
  agent skills, plus the project-level `skills-lock.json` lockfile.
  On start, detects a `skills-lock.json` without installed skills
  under `.claude/skills/` and proposes restoring them with
  `npx skills@1.11.0 install --frozen-lockfile -a claude-code`,
  which checks every skill against its recorded hash.
when_to_use: >-
  Two modes.
  (1) Startup —
  on the first interaction in a project that has `skills-lock.json`
  at the repo root but skills listed in it are missing from
  `.claude/skills/`,
  surface the gap and propose a hash-checked restore from the lockfile.
  (2) On request —
  when the user asks how to install, add, update, or restore agent
  skills via the `npx skills` CLI.
  Triggers: «поставь скиллы», «установи скиллы», «обнови скиллы»,
  «верни скиллы из lockfile», «восстанови скиллы по лок-файлу»,
  «как добавить скилл», «npx skills», «skills-lock»,
  «install skills», «add a skill», «update skills»,
  «restore skills from lockfile».
---

# npx-skills

The `npx skills` CLI
(https://github.com/vercel-labs/skills)
installs agent skills from a Git source
into the host project's `.claude/skills/` directory,
and records them in a project-level `skills-lock.json`.
Behavior below is checked against `skills` 1.11.0.

## Pin the CLI

Bare `npx skills` runs whatever version is `latest` on npm,
so the CLI that checks the lockfile hashes
would be the one unpinned part.
Every command in this skill names the checked version:
`npx skills@1.11.0 …`.

- If the host project uses mise,
  pin the CLI there instead,
  following the mise-strict skill:
  `"npm:skills" = "1.11.0"` under `[tools]`,
  then run `skills …` in place of `npx skills@1.11.0 …`.
- If the host project already pins another version,
  use that one
  and tell the user the behavior below is checked against 1.11.0.
- The pin covers the `skills` package only:
  its dependencies (`tar`, `yaml`, `nostics`) are caret ranges
  and resolve at install time.
- Move the pin only after rechecking this skill's behavior
  against the new version.

## Lock files

| File                           | Scope   | Checked in | Per-skill fields                                                         |
|--------------------------------|---------|------------|--------------------------------------------------------------------------|
| `skills-lock.json` (repo root) | project | yes        | `source`, `sourceType`, `skillPath`, `commit`, `computedHash`, `installMode` |
| `~/.agents/.skill-lock.json`   | global  | no         | written when `-g` is used                                                |

The project lockfile is the source of truth
for which skills the repo expects,
at which source commit,
with which content.
`computedHash` is a SHA-256 over the installed skill's files.

The current lockfile is version 2.
A version 1 lockfile has no `commit`
and no hashes comparable with version 2,
so a hash-checked restore fails on it;
see [Upgrade a version 1 lockfile](#upgrade-a-version-1-lockfile).

## Startup detection

On the first interaction in a project that has `skills-lock.json`
at the repo root,
while skills listed in it are missing from `.claude/skills/`:

1. Read `skills-lock.json`
   and list the skill names under `skills.*`
   that are not present in `.claude/skills/`.
2. Report the missing skills to the user
   and propose one restore command for the whole lockfile:

   ```sh
   npx skills@1.11.0 install --frozen-lockfile -a claude-code
   ```

3. Wait for the user's confirmation before running anything.
4. If the restore fails on a version 1 lockfile,
   propose the upgrade below
   instead of retrying without `--frozen-lockfile` silently.

## Restore from the lockfile

```sh
npx skills@1.11.0 install --frozen-lockfile -a claude-code
```

- Every skill is fetched at the `commit` recorded in the lockfile
  and compared with its `computedHash`.
  Any mismatch fails with exit code `1`
  and changes neither the skills nor the lockfile.
- `--frozen-lockfile` is the default when `CI` is set;
  pass it explicitly anyway,
  so a local run checks hashes too.
- `-a claude-code` is required.
  Without it the restore does not write `.claude/skills/`,
  and Claude Code does not see the skills.
- Entries with `installMode: "copy"` are restored as plain copies.
- `--dry-run` shows the restore plan without installing anything.

Do not propose anything about ignoring or committing
the directories the restore writes;
the host project decides that.

## Upgrade a version 1 lockfile

Run the restore once without `--frozen-lockfile`:

```sh
npx skills@1.11.0 install -a claude-code
```

It refetches the skills,
rewrites `skills-lock.json` as version 2
with `commit` and `computedHash` for each entry,
and the frozen restore works from then on.
Show the user the lockfile diff and let them commit it.

## Install — all skills from a source

```sh
npx skills@1.11.0 add <owner/repo> --skill '*' --copy -a claude-code -y
```

- `--skill '*'` —
  every skill in the source.
  `--skill` takes skill names or name globs (`'vcs-*'`) and repeats;
  it matches names, not the folders a source groups skills in.
- `--copy` —
  write plain file copies,
  not symlinks.
  Symlinks couple the host repo to the source checkout
  and clutter the consumer's `git status`.
- `-a claude-code` —
  target Claude Code's `.claude/skills/` layout.
- `-y` —
  non-interactive
  (skip the per-skill confirmation prompt).

`add` records each skill in `skills-lock.json`
with its commit and hash;
tell the user to commit the lockfile.

## Install — a single skill

```sh
npx skills@1.11.0 add <owner/repo> --skill <skill-name> --copy -a claude-code
```

Drop `-y` when adding a single skill —
the interactive prompt is quick
and confirms the resolved source.

## Update

```sh
npx skills@1.11.0 check
npx skills@1.11.0 update -p -y
```

- `check` is read-only;
  it exits with `1` on available updates, local changes,
  or sources it cannot check,
  so it also works as a CI gate.
- `update -p` updates project skills only:
  it moves them to the latest upstream commit,
  keeps `installMode`,
  and rewrites `commit` and `computedHash` in the lockfile.
  Show the user the lockfile diff and let them commit it.
- A skill moved to another folder upstream
  is found again by its unique name.

## Scope: project vs global

| Mode    | Flag      | Install path        |
|---------|-----------|---------------------|
| Project | (default) | `.claude/skills/`   |
| Global  | `-g`      | `~/.claude/skills/` |

Project is the default and the recommended scope:
only the project scope has a hash-checked restore.

## Verifying against upstream

When the exact behavior of a flag or command is unclear,
read `docs/commands.md` and the source at
https://github.com/vercel-labs/skills
(`src/commands/install.ts`, `src/commands/update/update.ts`,
`src/lock/local.ts`)
rather than guessing.
