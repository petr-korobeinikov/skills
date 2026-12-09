# skills

Personal collection of agent skills for Claude Code and other compatible agents.

## Install

Claude Code (all skills, non-interactive, copy into project):

```bash
npx skills add petr-korobeinikov/skills --skill '*' --copy --agent claude-code -y
```

All skills:

```bash
npx skills add petr-korobeinikov/skills -a claude-code
```

Single skill — replace `<skill-name>` with the one you want:

```bash
npx skills add petr-korobeinikov/skills --skill <skill-name> -a claude-code
```

For example, [`sembr`](skills/sembr/SKILL.md) or [`mktemp-d`](skills/mktemp-d/SKILL.md):

```bash
npx skills add petr-korobeinikov/skills --skill sembr -a claude-code
npx skills add petr-korobeinikov/skills --skill mktemp-d -a claude-code
```

Add `-g` for global (`~/.claude/skills/`)
instead of project (`.claude/skills/`).

## Update

Re-run the install command —
`--copy -y` overwrites the existing files in `.claude/skills/` in place,
so install and update share one command:

```bash
npx skills add petr-korobeinikov/skills --skill '*' --copy -a claude-code -y
```

Avoid `npx skills update` —
it stages the package under `.agents/` in the host repo,
which clutters `git status`.

## Skills

| Skill                                                      | What it does                                                                                                       |
|------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------|
| [`skill-new`](skills/skill-new/SKILL.md)                   | Scaffolds a new skill in the project's existing layout.                                                            |
| [`npx-skills`](skills/npx-skills/SKILL.md)                 | Documents `npx skills add` for install/update; on start, restores skills listed in `skills-lock.json`.             |
| [`sembr`](skills/sembr/SKILL.md)                           | Reformats prose using [Semantic Line Breaks](https://sembr.org/); auto-applies to `.md` / `.rst` edits.            |
| [`mise`](skills/mise/SKILL.md)                             | Configures [mise](https://mise.jdx.dev/) as sole tool manager; full pins; `pypi:` CLIs isolated on locked graphs.  |
| [`git-flow-next`](skills/git-flow-next/SKILL.md)           | Installs [git-flow-next](https://git-flow.sh/) via mise; Gitflow in `.gitflow`; features land as one commit.       |
| [`roast`](skills/roast/SKILL.md)                           | Direct critical review of an artifact; surfaces problems, stops at findings (no fix proposals).                    |
| [`vcs-commit-msg`](skills/vcs-commit-msg/SKILL.md)         | Writes commit messages matching the project's existing style (git or other VCS); never AI-attributed.              |
| [`vcs-identity-check`](skills/vcs-identity-check/SKILL.md) | Verifies VCS identity (name + email) before committing; recommends commit signing (GPG/SSH) if missing.            |
| [`mktemp-d`](skills/mktemp-d/SKILL.md)                     | Forbids hardcoded `/tmp/...` paths; mandates `mktemp -d` instead.                                                  |
| [`which`](skills/which/SKILL.md)                           | Forbids `which`; mandates POSIX `command -v` instead.                                                              |
| [`shell-snippet-fmt`](skills/shell-snippet-fmt/SKILL.md)   | Wraps shell snippets to ≤120 chars/line with explicit `\` line continuation at safe break points.                  |
| [`jo`](skills/jo/SKILL.md)                                 | Prefers [`jo`](https://github.com/jpmens/jo) for building JSON in shell over hand-written quoted JSON literals.    |
| [`tee`](skills/tee/SKILL.md)                               | Forbids `\| tail -n N` alone; captures full output via `tee` to a `mktemp -d` file, then truncates only for view.  |
| [`fd`](skills/fd/SKILL.md)                                 | Prefers [`fd`](https://github.com/sharkdp/fd) over `find` for filesystem search; falls back to `find` when absent. |
| [`actionlint`](skills/actionlint/SKILL.md)                 | Lints staged GitHub Actions workflows with actionlint before commit; installs it via mise when missing.            |
| [`act`](skills/act/SKILL.md)                               | Second line after actionlint: runs workflows locally via [`act`](https://github.com/nektos/act); never blocks.     |
| [`dependency-audit`](skills/dependency-audit/SKILL.md)     | Hard gate before adopting any dependency, any language: CVE/OSV + Socket + Snyk, then an isolated Docker sandbox.  |
| [`ssh-audit`](skills/ssh-audit/SKILL.md)                   | Audits SSH crypto via jtesta/ssh-audit (isolated `pypi:` tool); reads fail/warn/rec, maps findings to sshd_config. |
| [`dockerfile`](skills/dockerfile/SKILL.md)                 | Composes/optimizes Dockerfiles: deps-before-source cache, multi-stage toward `FROM scratch`, non-root, hadolint.   |
| [`hugo-seo`](skills/hugo-seo/SKILL.md)                     | Audits a Hugo site for Google, Yandex, Bing: sourced rules, Hugo snippets verified by build, a no-deps audit.      |
| [`showcase-project`](skills/showcase-project/SKILL.md)     | Time-boxed showcase repos: brief as the plan, step checks, scope guard, findings in README, fresh-clone check.     |
| [`kanzo`](skills/kanzo/SKILL.md)                           | Kanzo board over MCP for parallel sessions: session-signed comments, resume handoffs, explicit project over HTTP.  |

## Layout

```
skills/
  <skill-name>/
    SKILL.md          # required: frontmatter + instructions
    scripts/          # optional: helper scripts
    references/       # optional: examples, templates
```

## Add a new skill

Easiest: ask the agent to use the `skill-new` skill ("создай новый скилл …") —
it scaffolds the folder and `SKILL.md` for you.

Manually:

1. Create `skills/<skill-name>/SKILL.md`.
2. Fill in frontmatter:
   `name` (matches the folder),
   `description` (what the skill does, 1–2 sentences),
   `when_to_use` (trigger phrases, file types, project shapes).
   Use YAML `>-` block scalar for `description` and `when_to_use`
   so lines stay ≤80 chars.
3. Write the instructions below the frontmatter.
