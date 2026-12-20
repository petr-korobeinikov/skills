---
name: git-flow-next
description: >-
  Installs git-flow-next (the actively maintained Tower / gittower fork
  documented at https://git-flow.sh/) via mise's aqua backend, shares the
  classic Gitflow preset in a committed `.gitflow`, and runs the feature /
  release / hotfix flow with `git flow …` commands. Feature and bugfix
  branches keep their commits for review and land as one squashed commit
  with a hand-written message, by the finish or a platform squash merge.
when_to_use: >-
  Use whenever Gitflow tooling is involved: starting / finishing
  feature, release, or hotfix branches; setting up `git flow` in a new
  repo or a fresh clone; migrating off the abandoned nvie git-flow or
  gitflow-avh forks, or off a git-flow config kept only in `.git/config`.
  Triggers: «настрой git-flow», «поставь git-flow», «начни фичу»,
  «заверши фичу одним коммитом», «схлопни фичу в один коммит»,
  «git flow init», «git flow config sync», «set up gitflow»,
  «start a feature branch», «finish feature as one commit»,
  «collapse feature into one commit», «squash feature on finish»,
  «release branch», «hotfix branch». Also triggers when the repo
  already carries a `.gitflow` file, `gitflow.*` git config keys,
  or branches under `feature/`, `release/`, `hotfix/` prefixes.
---

# git-flow-next

git-flow-next (https://git-flow.sh/, repo `gittower/git-flow-next`)
is the Gitflow CLI this skill applies to —
no other git-flow forks.

## Do not confuse with the abandoned forks

Both legacy tools ship a `git-flow` binary too,
which makes mix-ups easy.

- `nvie/gitflow` —
  the original 2010-era shell script,
  unmaintained for over a decade.
- `petervanderdoes/gitflow-avh` —
  the AVH fork,
  no longer actively developed.

If `command -v git-flow` resolves outside mise's shim directory,
or `brew list` shows `git-flow` / `git-flow-avh`,
follow the **migrate from old git-flow / gitflow-avh** procedure
below before installing git-flow-next.
The binary name (`git-flow`) is the same;
only one can win on `$PATH`.

## Hard rules

1. **Only git-flow-next is allowed.**
   No `nvie/gitflow`, no `gitflow-avh`, no shell-script forks.
2. **Install through mise's aqua backend**, per the `mise-strict` skill —
   pinned in `mise.toml` as `aqua:gittower/git-flow-next`,
   2.0.0 or later,
   recorded in `mise.lock`.
   The explicit `aqua:` prefix is required here,
   overriding the `mise-strict` skill's preference for bare names:
   the bare name `git-flow` is ambiguous in mise's registry
   (legacy `nvie/gitflow` and `gitflow-avh` claim it too),
   so naming the aqua package directly is the only way to be sure
   git-flow-next wins.
   No `brew install git-flow-next`,
   no manual binary downloads,
   no `go install`.
3. **Feature and bugfix branches land on `develop` as one squashed commit.**
   On the branch,
   commits stay as the work made them —
   logical,
   self-contained,
   and in the order a reviewer reads them.
   Nothing collapses them by hand,
   for the review or before the landing:
   no `git rebase -i`,
   no `git reset --soft`.
   The branch is pushed for the team's review
   and lands one way, never both:
   by the finish,
   or by merging its pull or merge request on the platform,
   where the platform is set to squash it into one commit.
   - The shared `.gitflow` carries `upstreamStrategy = squash`
     under `[gitflow "branch.feature"]` and `[gitflow "branch.bugfix"]`,
     so it survives cloning;
     `git flow config sync` copies it into `.git/config`.
     `--squash` and `--no-squash` override it for one finish,
     and `gitflow.<type>.finish.squash` is the layer between.
   - Every finish passes the message:
     `git flow feature finish <name> --squash-message "<subject>"`.
     The flag is CLI-only,
     with no git config key,
     so it is never left out:
     without it the commit reads `Squashed commit of branch 'feature/<name>'`,
     which says nothing of the change
     and fails a Conventional Commits commit-msg hook.
   - The squash commit's author is whoever finishes.
     When that is not the branch's author,
     a `Co-Authored-By:` trailer in the message credits them.
   - The review comes before the landing,
     on the pushed branch:
     `git diff develop...feature/<name>`,
     read against the subject.
   - A platform squash merge takes the hand-written subject too.

   Release and hotfix branches keep the `merge` strategy and the tag.
4. **Feature and bugfix branches take updates by rebase;
   release and hotfix branches by merge.**
   `git flow <type> update <name>` brings in the parent's new commits
   by the type's `downstreamStrategy`.
   Feature and bugfix branches rebase onto `develop`,
   and force-pushing them afterwards is fine
   (`git push --force-with-lease`).
   Release and hotfix branches merge from `main`
   and are never force-pushed,
   so `.gitflow` sets hotfix's `downstreamStrategy` to `merge`,
   where the classic preset has `rebase`.
5. **Use the `classic` preset, shared in a committed `.gitflow`.**
   `main` and `develop` are the long-lived branches;
   topic prefixes are `feature/`, `release/`, `hotfix/`, `bugfix/`.
   The model lives in `.gitflow` at the repository root
   and reaches each working copy's `.git/config`
   through `git flow config sync`.
   Change it with `git flow config edit … --shared`,
   never with `git config` alone:
   the next sync overwrites a key set only in `.git/config`,
   and `git flow config status` reports the drift (exit 6).
   Other presets (`github`, `gitlab`) are out of scope for this skill —
   if a project explicitly requires one,
   fall back to git-flow-next's upstream docs
   and do not apply the rest of this skill.

## Verifying memory against docs

git-flow-next is young and changes flag names, config keys, and
preset behavior between releases.
If anything below — command flags, config keys, preset contents,
binary names, version availability — looks unfamiliar or stale,
verify at https://git-flow.sh/docs before writing config or running
commands.
Do not guess.

The man pages in `docs/` of `gittower/git-flow-next`,
at the tag of the pinned release,
are the most precise source:
`git-flow-finish.1.md` for strategy precedence,
the CLI-only `--squash-message`,
and the remote sync check;
`gitflow-config.5.md` for `.gitflow` and every key.

## Procedure: install via mise

This skill specifies *what* to install;
the `mise-strict` skill governs *how* —
creating `mise.toml` with the required `[settings]` block,
`mise trust` / `mise install` / `mise ls`,
the lockfile,
the commit.
If the project isn't on mise yet,
run the `mise-strict` skill's setup procedure first;
do not duplicate its steps here.

git-flow-next-specific steps:

1. Pick a pinned version,
   2.0.0 or later
   (releases:
   https://github.com/gittower/git-flow-next/releases).
   2.0.0 is the floor this skill's procedures need:
   1.x has no `git flow config sync`,
   so a committed `.gitflow` cannot reach `.git/config` with it.
2. Add the entry under `[tools]` in `mise.toml`
   via the explicit `aqua:` backend —
   the `pkgs/gittower/git-flow-next` aqua package ships a `git-flow`
   binary,
   and Hard rule 2 explains why the bare name is unsafe here:

   ```toml
   [tools]
   "aqua:gittower/git-flow-next" = "2.1.0"
   ```

3. After running the install per the `mise-strict` skill,
   verify git-flow-next specifically:

   ```sh
   git flow version
   ```

   It should print the pinned version,
   as `2.1.0 (git-flow-next)` —
   the format since 2.0.0.
   If it prints something else,
   another `git-flow` binary is shadowing the mise-managed one on
   `$PATH` —
   locate it with `command -v git-flow` and remove it
   (the typical culprit is a Homebrew install of the old
   `git-flow` or `git-flow-avh`).

   On a bump to a version this machine already has installed,
   `mise install` leaves the tool's `platforms.*` entries
   in `mise.lock` empty.
   Restore the checksums with
   `mise lock "aqua:gittower/git-flow-next"`,
   and check that the entry lists its platforms again.

## Procedure: initialize a repository

The branch model is authored once into `.gitflow`,
committed,
and synced into every working copy (Hard rule 5).
Run from the repo root;
which part applies depends on what the repository already has.

### A new repository without `.gitflow`

Author the file from the `classic` preset,
then set the strategies Hard rules 3 and 4 require:

```sh
git flow init --shared --preset=classic --defaults
git flow config edit topic feature --upstream-strategy=squash --shared
git flow config edit topic bugfix --upstream-strategy=squash --shared
git flow config edit topic hotfix --downstream-strategy=merge --shared
```

`init --shared` writes the preset to `.gitflow`,
copies it into `.git/config`,
and creates `main` and `develop`
(on an empty initial commit in a repository that has none);
each `config edit … --shared` changes `.gitflow`
and syncs `.git/config` again.
If the production branch isn't `main`,
or any branch, prefix, or tag prefix needs a different name,
keep `--defaults` and add the documented overrides
(`--main=master`, `--develop=…`, `--feature=feat/`, `--tag=v`, etc.).

Commit `.gitflow` on `develop`;
it reaches `main` with the first release.

### A new repository that came with a `.gitflow`

When `.gitflow` is already there —
from a project template,
or copied in before the first `git flow` command —
lay down the branches,
then copy the shipped model into `.git/config`:

```sh
git flow init --force --preset=classic --defaults
git flow config sync
```

`init --force` creates `main` and `develop`
and leaves `.gitflow` untouched;
`--force`,
because `init` refuses (exit 6)
wherever git-flow config is already set.
`config sync` then replaces the preset in `.git/config`
with what `.gitflow` says.
If `.gitflow` is not committed yet,
commit it on `develop`.
Run `init` in a new repository only:
a working copy of one with history needs `config sync` alone,
as a fresh clone does.

### A fresh clone

A clone needs no `git flow init`:

```sh
git switch main
git switch develop
git flow config sync
```

`git switch` creates the local `main` and `develop` from `origin`
where the clone lacks them.
Without a local `develop`,
`git flow feature start` fails with
`start point branch 'develop' does not exist`;
without a local `main`,
so do `hotfix start` and `release finish`.
Sync on `develop`:
`.gitflow` lives there until the first release carries it to `main`,
and on a branch without it
`config sync` finds nothing to sync and still exits 0.

### Verify

```sh
git flow config status
git config --get-regexp '^gitflow\.branch\.(feature|bugfix|hotfix)\..*strategy$'
```

`config status` exits 0 when `.git/config` matches `.gitflow`,
and 6 on drift.
The strategies must read
`squash` upstream and `rebase` downstream for feature and bugfix,
and `merge` both ways for hotfix.

## Procedure: feature branch lifecycle

Start:

```sh
git flow feature start <name>
```

This fetches first (the default since 1.2.0),
creates `feature/<name>` from `develop`,
and checks it out.
Commit as the work goes (Hard rule 3):
each commit logical and self-contained,
in the order a reviewer reads them.

Publish it for the review:

```sh
git flow feature publish <name>
```

Take in new commits from `develop` by rebase,
then force-push (Hard rule 4):

```sh
git flow feature update <name>
git push --force-with-lease origin feature/<name>
```

Before it lands,
the branch is reviewed against the subject it will land under:

```sh
git diff develop...feature/<name>
```

Finish:

```sh
git flow feature finish <name> --squash-message "<subject>"
```

This:

1. fetches,
   and aborts, touching nothing,
   when `develop` or `feature/<name>` is behind or diverged from its remote;
2. switches to `develop`
   and squashes the branch into one commit with the given message,
   authored by whoever finishes;
3. deletes `feature/<name>`,
   locally and, by default, on the remote
   (`gitflow.feature.finish.keepremote` is false),
   and in 2.1.0 frees its linked worktree:
   one `git flow feature start --worktree` made is removed,
   a hand-made one is detached;
4. leaves you on `develop`.

Nothing is pushed:
push `develop` afterwards,
or opt in with `--push`
(or `gitflow.feature.finish.push`).
The shorthand works on the current branch:

```sh
git flow finish --squash-message "<subject>"
```

A body or a trailer goes into the same flag.
When the finisher is not the branch's author,
the trailer credits them (Hard rule 3):

```sh
git flow feature finish <name> --squash-message "<subject>

Co-Authored-By: Alice Author <alice@example.com>"
```

### When the finish fails

- **`develop` or the branch is behind its remote** (exit 6,
  "Finishing now would merge onto a stale base").
  Update it —
  `git switch develop && git pull --ff-only` for `develop`,
  `git pull --rebase` on `feature/<name>` —
  and finish again.
  `--no-fetch` skips only the fetch,
  not the check against the tracking refs already there;
  a branch without an upstream is not checked.
  `--force` skips the check;
  do not use it to get past a stale base.
- **A hook refused the squash commit** (exit 3).
  Pre-commit and commit-msg hooks both run on it,
  and a refusal leaves the squash staged on `develop`:
  `git status` shows it,
  and no conflict.
  git-flow-next reports the refusal with the hook's output,
  or, when that output holds the word "conflict" —
  as prek's `check for merge conflicts` line does —
  as "Merge conflict detected",
  with the output swallowed.
  Fix the cause —
  `git add` what a fixing hook rewrote,
  or give a valid message —
  then continue:

  ```sh
  git flow feature finish --continue <name>
  ```

  The message persists across `--continue`;
  `--squash-message` given there replaces it.
  Do not reach for `--abort`:
  after a squash it fails itself
  (`failed to abort merge: exit status 128`, in 2.0.0 and 2.1.0),
  since a squash leaves no `MERGE_HEAD` to abort.
- **`--ff-only` is rejected with a squash** (exit 2):
  a squash always makes a new commit,
  so never pass it to a feature or bugfix finish.
- **`develop` is checked out in another worktree** (exit 3).
  The finish switches to `develop` in the worktree it runs from,
  and fails, touching nothing,
  while `develop` is checked out somewhere else.
  Run it from `develop`'s worktree,
  or from inside the feature's own linked worktree:
  from there it merges in `develop`'s worktree.

### Landing through the platform instead

Where the platform is set to squash a pull or merge request
into one commit (Hard rule 3),
merging the reviewed request there replaces the finish,
with the hand-written subject as its commit message.
Then, locally:

```sh
git switch develop
git pull --ff-only
git flow feature delete <name> --force
```

`--force`,
because the squash leaves the branch's own commits off `develop`,
and git-flow refuses to delete it as not fully merged.
Do not run `git flow feature finish` on that branch:
it has landed already.

## Procedure: release branches

Releases keep the `merge` strategy and the tag (Hard rule 3).

```sh
git flow release start 1.4.0
# bump version files, update changelog, commit
git flow release finish 1.4.0 --tag --message "release 1.4.0"
```

`release finish` merges into `main`,
tags it,
merges `main` back into `develop`,
deletes the release branch,
and leaves you on `develop` —
in 2.1.0;
earlier versions ended on `main`,
so a script that ends with `git checkout develop` now does nothing.
Nothing is pushed:
push `main`, `develop`, and the tag afterwards,
or opt in with `--push`,
which pushes all three
(or `gitflow.release.finish.push`).
A release branch takes updates from `main` by merge
(`git flow release update 1.4.0`)
and is never force-pushed (Hard rule 4).

## Procedure: hotfix branches

```sh
git flow hotfix start 1.4.1
# fix, commit
git flow hotfix finish 1.4.1 --tag --message "hotfix 1.4.1"
```

`hotfix finish` mirrors `release finish`:
merge to `main`,
tag,
merge `main` back into `develop`,
delete the hotfix branch,
end on `develop`,
push nothing without `--push`.
A hotfix branch takes updates from `main` by merge —
`.gitflow` sets its `downstreamStrategy` to `merge` —
and is never force-pushed (Hard rule 4).

## Procedure: bugfix branches

Bugfix branches target `develop` like features
but are reserved for non-feature defects;
production fixes go through `hotfix`.
They squash like features (Hard rule 3) —
`.gitflow` sets `upstreamStrategy = squash`
under `[gitflow "branch.bugfix"]` —
and follow the same lifecycle,
from the review to the landing,
by the finish with `--squash-message`
or by the platform's squash merge:

```sh
git flow bugfix start <name>
# fix, commit
git flow bugfix finish <name> --squash-message "<subject>"
```

## Procedure: migrate a repository configured without `.gitflow`

Trigger when `git config --get-regexp '^gitflow\.'` lists keys
but the repository has no `.gitflow` —
typically one set up by an earlier version of this skill:
config in `.git/config` only,
`gitflow.branch.feature.upstreamstrategy rebase`,
and git-flow-next 1.x.

1. Pin git-flow-next 2.0.0 or later
   via the install procedure above.
2. Note the branch names and prefixes in use,
   wherever they differ from the classic defaults:

   ```sh
   git config --get-regexp '^gitflow\.branch\.'
   ```

3. Author `.gitflow` as for a new repository
   (see **initialize a repository**),
   passing those names as overrides.
   `init --shared` needs no `--force` while `.gitflow` does not exist,
   and it replaces `.git/config`'s git-flow keys with what it writes.
   If the repository is to share a `.gitflow` made elsewhere,
   such as a project template's,
   copy it in and run `git flow config sync` instead.
4. Commit `.gitflow` on `develop` and push it.
5. In every other working copy,
   pull `develop` and run `git flow config sync`.
   The sync overwrites what the old procedure left in `.git/config` —
   feature `upstreamstrategy` rebase → squash,
   bugfix merge → squash,
   hotfix `downstreamstrategy` rebase → merge —
   and adds the keys 2.x writes explicitly:
   `tag false` on each type that does not tag,
   from 2.1.0 `worktree false` on each topic type,
   and whatever else `.gitflow` sets,
   such as a `tagprefix`.
6. In the repository's contributor docs,
   replace `git config gitflow.branch.feature.upstreamstrategy rebase`
   with `git flow config sync`,
   and the collapse before the finish
   with `--squash-message` on it.
   Where the platform merged requests by rebase,
   set it to squash them into one commit instead.
7. Verify with `git flow config status` in each working copy:
   exit 0 means it matches `.gitflow`.

## Procedure: migrate from old git-flow / gitflow-avh

Trigger when `command -v git-flow` resolves to a Homebrew or manual
install of `nvie/gitflow` or `petervanderdoes/gitflow-avh`,
or when `brew list` / `apt list --installed` shows `git-flow` or
`gitflow-avh`.

1. Confirm the existing setup is a legacy fork:
   `command -v git-flow`,
   then `git-flow version` —
   the legacy AVH fork prints `AVH Edition`,
   nvie's prints a version like `0.4.x` with no Go/Tower attribution,
   and git-flow-next prints `2.1.0 (git-flow-next)`.
2. Read the legacy Gitflow config —
   only to extract the **branch and prefix names**,
   not to reapply verbatim.
   The legacy forks and git-flow-next use different key schemas
   (legacy: `gitflow.branch.master`, `gitflow.prefix.feature`;
   git-flow-next: `gitflow.branch.<type>.parent`,
   `gitflow.branch.<type>.prefix`),
   so the captured keys can't be replayed —
   they're a source for `git flow init` flag values:

   ```sh
   git config --get-regexp '^gitflow\.'
   ```

   Note the values for `gitflow.branch.master`,
   `gitflow.branch.develop`,
   `gitflow.prefix.feature`,
   `gitflow.prefix.release`,
   `gitflow.prefix.hotfix`,
   and `gitflow.prefix.bugfix`.
3. Remove the old binary:
   - Homebrew: `brew uninstall git-flow` or `brew uninstall git-flow-avh`.
   - Manual install: delete the binary from its `$PATH` location.
4. Install git-flow-next via the procedure above.
5. Author `.gitflow` as for a new repository
   (see **initialize a repository**),
   passing the names captured in step 2 as overrides
   (omit any flag whose value already matches the classic-preset default):

   ```sh
   git flow init --shared --preset=classic \
     --main=<captured master/main> \
     --develop=<captured develop> \
     --feature=<captured feature prefix> \
     --release=<captured release prefix> \
     --hotfix=<captured hotfix prefix> \
     --bugfix=<captured bugfix prefix>
   ```

   If every captured value matches the classic defaults,
   `git flow init --shared --preset=classic --defaults` is enough.
   Then set the strategies with the three `git flow config edit … --shared`
   commands from there,
   and commit `.gitflow` on `develop`.
6. Verify `git flow version` reports the git-flow-next version
   from `mise.toml`,
   and `command -v git-flow` resolves into `~/.local/share/mise/`
   (or wherever mise materializes shims).

## Reporting

After changes,
state which `mise.toml` entry was added or updated
(tool, backend, version),
whether `.gitflow` was created, changed, or synced,
and what `git flow config status` reports,
which legacy binaries were removed,
and the next commands the user should run
(`git flow version`,
`git flow config sync` in the other working copies,
`git flow feature start <name>`,
`git flow feature finish <name> --squash-message "<subject>"`,
or whatever fits the current task).
