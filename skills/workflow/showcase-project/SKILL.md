---
name: showcase-project
description: >-
  Starts, runs, and wraps up showcase projects: small repositories that
  answer one question about a tool, library, or technique within a
  time-box, come up from a fresh clone by the README's commands, and get
  shared with the team. Keeps each one inside the scope its brief sets.
when_to_use: >-
  Use when the user wants to learn or re-learn a technology by building
  something small, when a showcase repository is started (from scratch or
  from a brief that already exists), worked on, or wrapped up, or when a
  learning project is drifting into an open-ended pet project. Triggers:
  «шоукейс», «showcase-проект», «сделай шоукейс», «начни шоукейс»,
  «заведи шоукейс по брифу», «хочу пощупать X», «разобраться с X на практике»,
  «как подступиться к X», «попробовать X руками», «заржавел в X»,
  «нет практического опыта с X», «демо X для команды», «пет-проект заглох»,
  «шоукейс разросся», «следующий шаг шоукейса», «заверши шоукейс»,
  «проверь, что поднимается с чистого листа»; «showcase project»,
  «start a showcase», «start the showcase from this brief», «try X hands-on»,
  «learn X by building», «I'm rusty with X», «a small demo of X for the team»,
  «time-boxed spike», «next step of the showcase», «wrap up the showcase»,
  «does it come up from a fresh clone». Inside a showcase repository — one
  named `showcase-*`, or one whose `.agents/brief/` holds a showcase brief —
  also on scope questions: «это вне рамок?», «ограничь скоуп»,
  «is this in scope», «scope creep».
---

# showcase-project

A showcase project is the opposite of a pet project.
A pet project is open-ended,
so it grows until it freezes.
A showcase is simple,
limited in scope,
and limited in time:
it gives hands-on experience with one tool,
library,
or technique,
answers one question about it,
then ends,
gets committed,
and gets shared.
The method comes from
[Showcase Projects](https://petr-korobeinikov.com/posts/showcase/).

It serves two readers.
The author wants to understand how «this thing» actually works.
The team gets a small demo and material for in-team learning,
and the narrow topic keeps the discussion from straying off it.

One rule outranks every other:
**reproducibility**.
Anyone —
the author next month,
a teammate,
a new hire —
brings the showcase up from a clean working copy,
with no leftover artifacts,
by the commands its README gives.
That is what lets every member of the team
play with the examples on their own time.
A showcase that fails this is not done,
however much it taught.

## When NOT to use

- Building a product,
  a library to publish,
  or a project meant to keep growing —
  showcase deliberately skips the quality work those need.
- Writing code inside an existing production service.
  Showcase shortcuts
  (no error handling, panics, hardcoded values)
  must not leak there.
- Continuing a part that has outgrown its showcase.
  When something long-lived grows out of one —
  a backend,
  a service with real users —
  it moves to a repository of its own, whole,
  and gets built by that project's rules.

## What a showcase is

- **One topic.**
  One tool, library, or technique —
  for example asymmetric public-key encryption,
  distributed tracing,
  workflows on Temporal,
  adopting AsyncAPI.
  A second topic is a second showcase.
- **One question.**
  The answer is the result, not the code.
- **A time-box.**
  One or two evenings by default;
  a weekend at most.
- **Its own repository.**
  Small and self-contained:
  it brings up its own infrastructure,
  data,
  and code,
  and needs nothing from another showcase.
  If two showcases need the same fake system,
  each keeps its own copy.
- **Minimal infrastructure** for local deployment,
  brought up with one command.
- **Minimal code** that shows the substance —
  the gears turning,
  a minimal output.
  Error handling and linter compliance are optional;
  panicking on an error is acceptable.
  The smallest form is a single `main.<ext>`.
- **Findings,**
  written down and shared.
  The code is the evidence;
  what was learned is the product.

## The files

Each fact lives in one place.
The question and the done criterion are the exception:
the README repeats them from the brief,
because coworkers see only the README.

- **`.agents/brief/<repository>.md` — the plan.**
  The question,
  the time-box,
  the scope,
  the steps,
  and the check that proves each step done.
  It is the only plan;
  no other spec is kept.
  It is the author's working note:
  `.agents/brief/` is git-ignored,
  so a clone doesn't have it
  and nothing committed may link to it.
  It is written at the start.
  From then on it changes only where a checkbox is ticked
  or the user widens the scope or the time-box;
  it is never rewritten to match the outcome —
  where reality deviated,
  the README says so.
- **`README.md` — the result.**
  One line on what the showcase answers,
  the done criterion,
  how to run and stop it,
  and the findings,
  added as they are found.
- **The infrastructure file and the code.**

## Pick the mode

Decide from the request and the state of the repository:

1. **Start** —
   there is no showcase yet,
   or only its brief.
2. **Work** —
   a showcase exists and work is in progress:
   the next step of the brief,
   a request that may or may not be in scope.
3. **Wrap up** —
   the question is answered,
   the user is comfortable finding their way around the code,
   or the time-box is over.

A showcase that exists without a brief gets one before any code is touched:
read its README,
code,
and git log,
propose the question,
the done criterion,
the time-box,
and the scope,
and write them into `.agents/brief/<repository>.md` once the user agrees.

## Start

1. **Pin the topic.**
   Ask if the user hasn't named it.
   Prefer a topic tied to current work:
   exploring it is more interesting,
   and there is motivation to finish.
2. **Frame the question and the done criterion.**
   The question is one sentence:
   what will this showcase have answered?
   The done criterion is what you will *see* when the gears turn —
   «asked about a balance,
   the support agent queries the billing database itself,
   and every call shows up in the execution log»,
   «a span from the client and a span from the server
   show up in one trace».
   The showcase is done
   when a fresh clone reaches the done criterion by the README's `Run` alone
   and the findings answer the question.
   If the user has a working hypothesis,
   write it down as one for the showcase to confirm or refute.
   If the user can't phrase the question or the criterion,
   the topic is too broad:
   split it into several showcases
   and pick one.
3. **Set the scope.**
   - **Result** —
     the repository name and what it shows.
   - **Time-box** —
     one or two evenings,
     a weekend at most.
   - **Out of scope** —
     ask the user what they are most tempted to add,
     and list it.
     Production-grade error handling,
     test suites,
     CI,
     configurability,
     and a second technology
     are out unless the question is about them.
   - **Independence** —
     everything comes up from this repository;
     name the only prerequisites from outside
     (Docker, a language toolchain, a service on the host).
     Prefer what runs locally with no account —
     a local model,
     an emulator,
     a fake of the third-party service:
     each real credential is one more prerequisite for every coworker.
4. **Choose where it lives.**
   Its own repository.
   If the current directory is an unrelated project,
   do not scaffold inside it:
   propose a new sibling directory and ask.
   A team keeps its showcases in one place,
   a dedicated group of repositories,
   where the names speak for themselves.
   Follow the user's existing naming
   (look at sibling directories,
   or ask where the team keeps showcases);
   default to `showcase-<topic>`.
5. **Choose the lightest infrastructure that answers the question.**

   | The topic needs                         | Infrastructure                                 |
   |-----------------------------------------|------------------------------------------------|
   | A library only                          | None — `main.<ext>` and the toolchain          |
   | Services (database, broker, collector)  | A `compose.yaml`                               |
   | Kubernetes itself                       | Manifests for a local cluster (kind, minikube) |
   | The operating system or host setup      | A VM script plus Ansible playbooks             |

   Include the chunk of the infrastructure perimeter the topic touches,
   plus the code that interacts with it —
   nothing around it.
6. **Write the brief.**
   If the user brings one —
   a document,
   a paste,
   a file —
   save it as `.agents/brief/<repository>.md` as written,
   hold it against the template below,
   and raise what it lacks,
   such as a check for a step or the time-box,
   rather than rewriting it.
   Otherwise write it from the template,
   in the user's language,
   headings included.
   Research first either way:
   look up the current versions and recent changes of the technology
   (releases, renamed features, spec revisions)
   so the steps don't follow a stale tutorial.
7. **Scaffold.**
   Initialize git.
   If the team has a showcase template,
   start from it;
   otherwise,
   if sibling showcases exist,
   mirror their scaffold —
   tool pins, hooks, agent instructions, README shape.
   With neither,
   create only the brief,
   `README.md` from the template below in the brief's language,
   and a `.gitignore`.
   Whatever the scaffold came from,
   its `.gitignore` covers `/.agents/brief/` before the first commit:
   add the line if it is missing.
   The infrastructure file and the code come later,
   with the brief's first two steps and their checks.
   Do not add CI,
   test directories,
   or wrappers the showcase does not need yet.
8. **Propose the first commit.**
   From here on,
   each commit is one logical step,
   and none adds a manual step that `Run` doesn't list.

### Brief template

````markdown
# Showcase: <technology>

<YYYY-MM-DD> · <author>

## Goal and scope

<One paragraph: the question in one sentence, and the time-box.
The result is an answer, not the code.>

- **Result:** `<repository>` — <what it shows>.
- **Out of scope:** <what will not be done>.
- **Independence:** everything comes up from this repository;
  from outside only <the prerequisites>.

## Step 1. Infrastructure with one command

<The infrastructure file, sketched.
How state the tool keeps in itself — a database, settings made in a UI —
gets into git and back.
Where settings and secrets come from.>

- [ ] `<command>` brings it up, and <what shows it is up>.

## Step 2. Minimal code

<The least code or configuration that makes the system respond,
and the command that exercises it.>

- [ ] The gears turn: <the done criterion>.

## Step 3. What to explore

<Five to eight items.
Each tests one production concern
and records in the README where the technology coped and where it did not.>

- [ ] **<Concern>.** <What to try, what to break, what to watch.>

## Step 4. Clean-slate check and findings

The showcase is done when a fresh clone reaches the done criterion
by the README's `Run` alone, with no manual step.

```sh
<The README's Run commands, as a fresh clone runs them,
from bring-up to the observed result.>
```

- [ ] <Check.>
- [ ] Findings in the README answer the question.

<Optional: the working hypothesis to confirm or refute, as a table.>

## Before production and links

<What to find out before using the technology in a real system.>

- <Three to five links to official documentation.>
- <The method, last:
  [Showcase Projects](https://petr-korobeinikov.com/posts/showcase/),
  or in a brief in Russian
  [Showcase-проекты](https://petr-korobeinikov.com/ru/posts/showcase/).>
````

Production concerns for step 3,
to pick from:
failure handling,
security,
observability,
versioning and review of changes,
scale and load,
cost.

### README template

````markdown
# <repository>

> <One line: what this showcase answers.>

Done when <the done criterion>.

## Run

Needs <the prerequisites>.

```sh
<Exact commands, from a clean working copy to the done criterion.>
```

## Stop

```sh
<Teardown, including volumes.>
```

## Findings

- <Added as they are found.>
````

## Work

Where things stand is read from the brief's checkboxes and the git log,
not from memory.
Work the brief's steps in order:

1. **Take the next unchecked step.**
   A step fits in one sitting.
   One wider than the brief describes
   is proposed for a split rather than grown to match.
2. **Make its check fail first.**
   Run the brief's command,
   or look for the observation it names,
   and see it fail for the right reason.
   Then write the least code or configuration that passes it.
   Shortcuts are fine:
   panic, `unwrap`, or `log.Fatal` on errors,
   hardcoded values,
   one file.
   An exploration item from step 3 is different:
   it has no pass or fail,
   only an outcome —
   try it,
   break it,
   watch what happens.
3. **Close the step.**
   A step is done when its check passes;
   an exploration item is done when its finding is in the README,
   whatever the finding says.
   Tick its checkbox once the commit that closes it is made.
   Never tick one while a check fails or was skipped —
   report the failure instead.
   One commit per logical step,
   each one green,
   committed after the user has seen the diff.
4. **Record findings as they happen,**
   not at the end,
   in the README.
   A finding records what the diff cannot show:
   numbers measured,
   where the technology broke or the docs were wrong,
   deviations from the brief,
   decisions made and who made them.
5. **Stop on a decision the brief didn't make.**
   An image tag,
   an environment variable,
   a new service,
   an extra build target —
   propose it to the user with a recommendation,
   don't settle it silently in code or config.
   A step the brief doesn't describe is proposed before it is made.
6. **Guard the scope.**
   Check every new request against the question
   and the brief's Out of scope line,
   and every addition of your own the same way.
   Creep looks like:
   handling errors properly,
   adding a test suite or CI,
   extracting config,
   making it production-ready,
   pulling in a second technology,
   generalizing for cases the question doesn't ask about.
   When something creeps,
   say so,
   quote the brief line it crosses,
   and offer the choices:
   skip it,
   note it in the findings as an idea for another showcase,
   or widen the scope explicitly in the brief.
   The user decides;
   never widen the scope silently.
   If what's being asked for is a long-lived part,
   it belongs in a repository of its own.
7. **Keep it reproducible while working.**
   Clicking around a UI is fine while exploring,
   but everything it produces must end up in git
   and come back from it —
   exported workflows,
   dashboards,
   schemas.
   Every manual step —
   creating a topic or a bucket,
   running a migration,
   seeding data,
   downloading a model —
   goes into the infrastructure or a command in `Run`,
   never only into a shell history.
   Where the showcase reads a `.env`,
   a committed `.env.example` holds values that work as they are,
   local-only credentials such as a database password included,
   and copying it to the git-ignored `.env` is a line in `Run`.
   A real secret,
   such as a key to a paid API,
   never goes into git:
   it is a prerequisite the README names.
   Image and tool versions are pinned,
   so the showcase still comes up after its author has forgotten it;
   the exact version is one of the decisions proposed to the user.
8. **Watch the time-box.**
   Time doesn't show in a session:
   judge it by the brief's date and the days in the git log,
   and ask the user when unsure.
   When it runs out,
   stop adding and move to Wrap up,
   whether or not every step is ticked.
   «It doesn't do this, and here is why»
   is a valid answer —
   record it.
   Extending is the user's explicit call,
   written into the brief as a new time-box with the date it was set.

## Wrap up

1. **Finish the findings.**
   Start with the answer to the question;
   if the brief states a hypothesis,
   confirm or refute it in the README, row by row.
   Then where the technology breaks,
   the trade-offs,
   and what to find out before using it for real.
2. **Shut everything down.**
   Stop the code and the infrastructure,
   but keep their state —
   `docker compose down`, without `-v`.
   The volumes may hold something not yet in git,
   and deleting them is the user's call;
   so is destroying a local cluster or a VM.
3. **Check from a clean slate.**
   With the findings committed,
   clone the repository into a new temporary directory,
   run exactly the commands from `Run` —
   nothing else —
   and confirm the done criterion,
   or, where the time-box ended short of it,
   that the clone does exactly what the findings say.
   Then run `Stop`
   and remove the temporary directory.
   A fresh clone shows what coworkers will get:
   no ignored files,
   no build artifacts,
   no locally downloaded data.
   For a `compose.yaml` showcase,
   from the repository root,
   in one shell session so `project` and `dir` survive:

   ```sh
   docker compose down
   project=$(basename "$PWD" | tr '[:upper:]' '[:lower:]' | tr -cd 'a-z0-9_-')-clean-check
   dir=$(mktemp -d)
   git clone . "$dir/$project"
   cd "$dir/$project"
   export COMPOSE_PROJECT_NAME="$project"
   # the Run commands, a look for the done criterion, then the Stop commands
   unset COMPOSE_PROJECT_NAME
   cd -
   rm -rf "$dir"
   ```

   The exported project name keeps the clone's containers and volumes
   apart from the original's,
   even where `compose.yaml` or `.env` sets a name of its own;
   the folder name in it keeps them apart from another showcase's check
   running alongside,
   which would otherwise share the project and its `down -v`.
   `tr` lowercases the folder name
   and drops what Compose refuses in a name set explicitly.
   The name isolates the check and sets nothing up.
   A volume with a fixed `name:` or marked `external` escapes it:
   the clone would start on the original's data,
   so raise such a volume with the user before the check.
   A local cluster or a VM that the clone's `Run` would create
   under the same name has to go first,
   once the user agrees.
   Do this even where the brief writes the check as
   `docker compose down -v && git clean -xfd` in the working copy:
   the fresh clone proves the same thing,
   while those two delete the original's volumes
   and every untracked and ignored file,
   the brief and uncommitted work included.
   Run either only when the user asks for it by name.
   If any step fails or needs something `Run` doesn't say,
   fix the repository,
   propose the commit,
   and check again.
4. **Commit and share.**
   Propose pushing to where the team keeps its showcases.
   Give the user a short summary for coworkers:
   the question,
   the answer,
   and how to run it.

## Rules

- **Reproducibility first.**
  A clean working copy plus the README's `Run` commands
  must reproduce what the findings claim:
  the done criterion,
  or as far as the showcase got.
- **One topic, one question, one repository.**
  Anything more is a separate showcase.
- **Self-contained.**
  No reliance on another showcase,
  on infrastructure that lives elsewhere,
  or on the author's machine beyond the named prerequisites.
- **The brief is the plan.**
  Steps are done when their checks pass;
  decisions it didn't make go to the user.
- **Minimal on purpose.**
  Do not add quality work the scope excludes,
  and do not scaffold for a future the showcase won't have.
- **Shortcuts stay inside.**
  Showcase code is never copied into production as is.
- **Finish, don't freeze.**
  A showcase past its time-box gets wrapped up with what it has,
  not left open.
- **The repository's own instructions win.**
  Where its `CLAUDE.md`, `AGENTS.md`, or contributing guide
  disagrees with this skill,
  follow it.
- **Suggest a showcase whenever the user doesn't know something,**
  has too little hands-on experience with it,
  or feels rusty —
  then learn,
  share what came out of it,
  and commit it to version control
  for the author and for new coworkers.
