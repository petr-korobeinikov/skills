---
name: kanzo
description: >-
  Rules for working a Kanzo board over MCP when several agent sessions
  share it: sign every move with the session, hand off with a resume
  command, pass the project explicitly over HTTP.
when_to_use: >-
  Use when one MCP server, under any name, exposes both
  `mcp__<server>__next_task` and `mcp__<server>__list_projects` — the
  Kanzo tool set — or is configured as `kanzo mcp` or a Kanzo board's
  `/mcp` URL, and the task touches the board: before the first call to
  any of its tools (`list_projects`, `next_task`, `get_task`,
  `create_task`, `update_task`, `add_comment`). Triggers:
  «возьми задачу из kanzo», «следующая задача», «заведи задачу»,
  «перенеси в review», «прокомментируй задачу», «take the next task»,
  «create a task in kanzo», «move it to review», «hand off the task».
user-invocable: false
---

# kanzo

Adds to the instructions the Kanzo server sends over MCP;
where they conflict, the server wins.

## Session

- Session id: `printenv CLAUDE_CODE_SESSION_ID`.
- Resume command: `cd <cwd> && claude --resume <session-id>`;
  `--resume` finds a session only from its own project directory.
- A task id in the prompt is the task:
  `get_task` it, never `next_task`.

## Project

- Over stdio (`kanzo mcp`) the server finds the project from the git remote.
- Over HTTP (`/mcp`) it cannot see the agent's directory:
  call `list_projects` once,
  pass `project` in every call.
- No project matches the repo:
  ask the user;
  never `create_project` unasked.

## Moves

| From    | To       | Call                                                   |
|---------|----------|--------------------------------------------------------|
| `todo`  | `doing`  | `next_task`, or `update_task` for a task named         |
| `doing` | `review` | `update_task` with a handoff `comment`;                |
|         |          | `escalated: true` when the user decides                |
| `doing` | `todo`   | `update_task` with a handoff `comment`, for an agent   |

Never `done`,
never a task marked `human`.

## Comments

- `add_comment`: `author: claude-code@<first 8 chars of session-id>`.
- `update_task.comment` has no author:
  its first line is `Session: <session-id>`.
- Handoff body:

  ```text
  Session: <session-id>
  Completed: …
  Remaining: …
  Verified: …
  Next step: …
  Resume: cd <cwd> && claude --resume <session-id>
  ```

## Parallel sessions

Whether `next_task` is atomic across sessions is not verified,
so a task is claimed by comment:

1. Right after taking it,
   `add_comment` with the body `Taken`.
2. `get_task` it.
3. The earliest `Taken` since the move to `doing` holds the task.
   Another session's came first:
   leave the task untouched and take the next one.
