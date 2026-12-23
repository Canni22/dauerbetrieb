---
name: start
description: "Works through a plan file or a task with many steps to the end in the current session: keeps a work list in the project, checks every item and moves on to the next one. Use when the user wants a whole plan or large task finished without check-ins in between."
argument-hint: "[plan file or task]"
---

# Work through a plan to the end

The user's task: $ARGUMENTS

The user started this run and wants the whole task finished without check-ins in between. These instructions apply to this task in this session only. Talk to the user, and write the work list, in the user's language.

## 1. Prepare

1. Find the plan: the file the user named, otherwise a master plan, roadmap, TODO file or the open points in `CLAUDE.md`. If the user described a task instead, break it into items that can each be checked. If there is neither a plan nor a task, ask once what to work on.
2. Establish where things stand: what is already finished according to code, tests and notes? Do not build anything twice.
3. Do not read very large files in one go; search them.
4. Create the work list `DAUERBETRIEB.md` in the main folder of the project you are working on. If it already exists, take it over and set the status to running.

## 2. The work list

```markdown
# Dauerbetrieb

Plan: <file or task in one sentence>
Status: running

## Items
- [ ] open
- [x] done (checked with: what)
- [-] deliberately not built (reason)
- [!] needs the user (question or reason)

## Decisions
- YYYY-MM-DD: question, decision, reason in one sentence
```

- `Status` is `running`, `paused` or `done`.
- Order: first whatever blocks other items, then follow the plan. New findings become new items.
- Update the list after every item. It survives context compaction and a new session; your memory does not.
- History and decisions belong in this list. `CLAUDE.md` only gets lasting project rules, one line each.

## 3. Each item

1. Take the first open item and build it completely, without placeholders.
2. Before larger changes, make a backup the way the project does it, for example a commit or a backup folder.
3. Check with automated tests, a build, logs or a script of your own. Do not wait for a manual test.
4. If something fails, find the cause, fix it and check again. If the same item fails in three different ways, mark it `[!]` with your findings and take the next one.
5. Set `[x]` only after the check passed, and write down what you checked with. What is not checked is not done.

While a long build or test runs in the background, work on an independent item.

## 4. Keep going

- When an item is done, take the next one right away. No interim report, and no question whether to continue.
- Before you end a turn, read the work list again. If an item is still `[ ]`, work on it now.
- End the turn only when no item is open, when the user says stop, or when you are waiting for a build or test and there is nothing else to do.

## 5. Decide on your own

Decide open design and technical questions yourself: the simplest solution that fits the plan and the existing project. Write it under "Decisions" and continue. Do not change fixed requirements of the plan.

If only the user can decide something, mark the item `[!]`, write down the question and take the next item.

## 6. Limits

Unless the user explicitly asked for it:

- do not delete anything you did not create yourself
- do not publish, push, deploy or send anything
- do not buy or pay for anything
- do not touch accounts, credentials, permissions or security settings
- do not work outside the project folder

Mark such items with `[!]` and take the next one. Approval prompts are for the user to answer. If an action is refused, do not try it another way.

## 7. Pause and finish

- If the user says "stop" or "pause": set the status to paused, leave a clean intermediate state, stop.
- When no items are open: check the whole thing once from start to finish, work through any errors you find as new items, then set the status to done.
- Only now comes the final report: what was built, what it was checked with, the most important decisions and all items marked `[!]`.
