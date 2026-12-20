# skills

Personal collection of agent skills for Claude Code and other compatible agents.

## Install

Each `add` records the skill in the project's `skills-lock.json`
together with the source commit and a hash of the installed files.
Commit `skills-lock.json`.

Commands pin the `skills` CLI to 1.11.0,
the version they are checked against;
bare `npx skills` runs whatever is `latest` on npm.
In a project that uses mise,
pin `"npm:skills" = "1.11.0"` under `[tools]` instead
and run `skills` in place of `npx skills@1.11.0`.

All skills:

```bash
npx skills@1.11.0 add petr-korobeinikov/skills --skill '*' --copy -a claude-code -y
```

One skill — replace `<skill-name>` with the one you want:

```bash
npx skills@1.11.0 add petr-korobeinikov/skills --skill <skill-name> --copy -a claude-code
```

Several skills by name or name pattern
(patterns match skill names, not category folders):

```bash
npx skills@1.11.0 add petr-korobeinikov/skills --skill sembr --skill mktemp-d --copy -a claude-code -y
npx skills@1.11.0 add petr-korobeinikov/skills --skill 'vcs-*' --copy -a claude-code -y
```

Add `-g` for global (`~/.claude/skills/`)
instead of project (`.claude/skills/`).

## Restore from `skills-lock.json`

After a clone,
or whenever installed skills are missing,
restore exactly what the lockfile records:

```bash
npx skills@1.11.0 install --frozen-lockfile -a claude-code
```

- Every skill is fetched at the commit recorded in the lockfile
  and checked against its `computedHash`.
  Any mismatch fails with exit code `1`
  and leaves both the skills and the lockfile untouched.
- `--frozen-lockfile` is the default when `CI` is set.
- `-a claude-code` is required:
  without it the restore does not reach `.claude/skills/`.
- A version 1 lockfile has no commits or comparable hashes,
  so a frozen restore fails on it.
  Upgrade it once with
  `npx skills@1.11.0 install -a claude-code`
  and commit the rewritten `skills-lock.json`.

## Update

```bash
npx skills@1.11.0 check
npx skills@1.11.0 update -p -y
```

`check` is read-only and exits with `1`
when an update or a local change is found.
`update -p` moves the project skills to the latest upstream commit
and rewrites their commits and hashes in `skills-lock.json` —
review that diff and commit it.

## Skills

### authoring — writing and installing skills

| Skill                                                | What it does                                                                                                   |
|------------------------------------------------------|----------------------------------------------------------------------------------------------------------------|
| [`skill-new`](skills/authoring/skill-new/SKILL.md)   | Scaffolds a new skill in the project's existing layout, category folders included.                             |
| [`npx-skills`](skills/authoring/npx-skills/SKILL.md) | Documents `npx skills` add/install/update; on start, restores skills from `skills-lock.json` with hash checks. |

### ci — GitHub Actions

| Skill                                         | What it does                                                                                                   |
|-----------------------------------------------|----------------------------------------------------------------------------------------------------------------|
| [`actionlint`](skills/ci/actionlint/SKILL.md) | Lints staged GitHub Actions workflows with actionlint before commit; installs it via mise when missing.        |
| [`act`](skills/ci/act/SKILL.md)               | Second line after actionlint: runs workflows locally via [`act`](https://github.com/nektos/act); never blocks. |

### security

| Skill                                                           | What it does                                                                                                       |
|-----------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------|
| [`dependency-audit`](skills/security/dependency-audit/SKILL.md) | Hard gate before adopting any dependency, any language: CVE/OSV + Socket + Snyk, then an isolated Docker sandbox.  |
| [`ssh-audit`](skills/security/ssh-audit/SKILL.md)               | Audits SSH crypto via jtesta/ssh-audit (isolated `pypi:` tool); reads fail/warn/rec, maps findings to sshd_config. |

### shell — habits for shell commands and snippets

| Skill                                                          | What it does                                                                                                       |
|----------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------|
| [`mktemp-d`](skills/shell/mktemp-d/SKILL.md)                   | Forbids hardcoded `/tmp/...` paths; mandates `mktemp -d` instead.                                                  |
| [`which`](skills/shell/which/SKILL.md)                         | Forbids `which`; mandates POSIX `command -v` instead.                                                              |
| [`shell-snippet-fmt`](skills/shell/shell-snippet-fmt/SKILL.md) | Wraps shell snippets to ≤120 chars/line with explicit `\` line continuation at safe break points.                  |
| [`jo`](skills/shell/jo/SKILL.md)                               | Prefers [`jo`](https://github.com/jpmens/jo) for building JSON in shell over hand-written quoted JSON literals.    |
| [`tee`](skills/shell/tee/SKILL.md)                             | Forbids `\| tail -n N` alone; captures full output via `tee` to a `mktemp -d` file, then truncates only for view.  |
| [`fd`](skills/shell/fd/SKILL.md)                               | Prefers [`fd`](https://github.com/sharkdp/fd) over `find` for filesystem search; falls back to `find` when absent. |

### tooling — runtimes, tools, images

| Skill                                                | What it does                                                                                                      |
|------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------|
| [`mise-strict`](skills/tooling/mise-strict/SKILL.md) | Configures [mise](https://mise.jdx.dev/) as sole tool manager; full pins; `pypi:` CLIs isolated on locked graphs. |
| [`dockerfile`](skills/tooling/dockerfile/SKILL.md)   | Composes/optimizes Dockerfiles: deps-before-source cache, multi-stage toward `FROM scratch`, non-root, hadolint.  |

### vcs — commits and branching

| Skill                                                          | What it does                                                                                                 |
|----------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------|
| [`vcs-commit-msg`](skills/vcs/vcs-commit-msg/SKILL.md)         | Writes commit messages matching the project's existing style (git or other VCS); never AI-attributed.        |
| [`vcs-identity-check`](skills/vcs/vcs-identity-check/SKILL.md) | Verifies VCS identity (name + email) before committing; recommends commit signing (GPG/SSH) if missing.      |
| [`git-flow-next`](skills/vcs/git-flow-next/SKILL.md)           | Installs [git-flow-next](https://git-flow.sh/) via mise; Gitflow in `.gitflow`; features land as one commit. |

### web

| Skill                                      | What it does                                                                                                  |
|--------------------------------------------|---------------------------------------------------------------------------------------------------------------|
| [`hugo-seo`](skills/web/hugo-seo/SKILL.md) | Audits a Hugo site for Google, Yandex, Bing: sourced rules, Hugo snippets verified by build, a no-deps audit. |

### workflow — running sessions and projects

| Skill                                                           | What it does                                                                                                      |
|-----------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------|
| [`kanzo`](skills/workflow/kanzo/SKILL.md)                       | Kanzo board over MCP for parallel sessions: session-signed comments, resume handoffs, explicit project over HTTP. |
| [`showcase-project`](skills/workflow/showcase-project/SKILL.md) | Time-boxed showcase repos: brief as the plan, step checks, scope guard, findings in README, fresh-clone check.    |

### writing — prose and review

| Skill                                    | What it does                                                                                            |
|------------------------------------------|---------------------------------------------------------------------------------------------------------|
| [`sembr`](skills/writing/sembr/SKILL.md) | Reformats prose using [Semantic Line Breaks](https://sembr.org/); auto-applies to `.md` / `.rst` edits. |
| [`roast`](skills/writing/roast/SKILL.md) | Direct critical review of an artifact; surfaces problems, stops at findings (no fix proposals).         |

## Layout

```
skills/
  <category>/
    <skill-name>/
      SKILL.md        # required: frontmatter + instructions
      scripts/        # optional: helper scripts
      references/     # optional: examples, templates
```

`npx skills` finds skills up to three levels below `skills/`
and selects them by name only,
so a skill's name must be unique across all categories.
Moving a skill between categories does not change how it is installed.

## Add a new skill

Easiest: ask the agent to use the `skill-new` skill ("создай новый скилл …") —
it picks the category and scaffolds the folder and `SKILL.md` for you.

Manually:

1. Pick a category from the list above
   and create `skills/<category>/<skill-name>/SKILL.md`.
2. Fill in frontmatter:
   `name` (matches the folder),
   `description` (what the skill does, 1–2 sentences),
   `when_to_use` (trigger phrases, file types, project shapes).
   Use YAML `>-` block scalar for `description` and `when_to_use`
   so lines stay ≤80 chars.
3. Write the instructions below the frontmatter.
4. Add the skill to its category table in this README.
